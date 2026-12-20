"""
Export an anatomy atlas from Blender for `npm run import:atlas`.

Made for Z-Anatomy (https://github.com/Z-Anatomy/Models-of-human-anatomy, CC BY-SA 4.0) but works
with any .blend / .fbx / .glb whose objects carry anatomical names.

    blender -b path/to/startup.blend --python tools/atlas/export_blend.py -- --out atlas-export
    blender -b --python tools/atlas/export_blend.py -- --fbx path/to/model.fbx --out atlas-export

Options (after the `--`):
    --out DIR        output folder (objects.json + geometry.bin)            [atlas-export]
    --budget N       total triangles after simplification                   [450000]
    --min-tris N     never simplify an object below this many triangles     [300]
    --all            export every mesh (default: muscles, tendons, bones, joints/ligaments only)
    --fbx / --glb    import this file first (when not opening a .blend)

Writes cm, Y up, the body facing +Z (the importer double-checks and fixes orientation anyway).
Nothing in the source file is modified on disk.
"""

import argparse
import json
import os
import re
import sys
import time
from array import array

import bpy  # type: ignore

KEEP = re.compile(r"muscl|myolog|muscul|skelet|bone|osseous|joint|ligament|articul|cartilag|fasci|tendon|aponeur", re.I)
DROP = re.compile(r"nerv|vascul|arter|vein|venous|lymph|viscer|organ|digest|respir|urin|genital|reproduct|brain|cardio|circul|sense|endocrin|skin|integument|label|text|insertion|origin", re.I)
NAME_KEEP = re.compile(
    r"muscle|musculus|tendon|aponeurosis|fascia|bone|vertebra|skull|cranium|mandible|humerus|radius|ulna|femur|tibia|fibula|patella|"
    r"clavicle|scapula|sternum|rib|sacrum|coccyx|ilium|ischium|pubis|coxa|calcaneus|talus|navicular|cuboid|cuneiform|metatars|metacarp|"
    r"phalan|carp|scaphoid|lunate|triquetr|pisiform|trapezoid|capitate|hamate|hyoid|ligament|capsule|cartilage|disc|joint|diaphragm",
    re.I,
)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--out", default="atlas-export")
    p.add_argument("--budget", type=int, default=450000)
    p.add_argument("--min-tris", type=int, default=300)
    p.add_argument("--all", action="store_true")
    p.add_argument("--fbx")
    p.add_argument("--glb")
    return p.parse_args(argv)


def collection_paths():
    """object name -> list of collection names, outermost first (first collection it is in)."""
    parent = {}
    for col in bpy.data.collections:
        for child in col.children:
            parent[child.name] = col.name
    paths = {}
    for obj in bpy.data.objects:
        if not obj.users_collection:
            paths[obj.name] = []
            continue
        names = []
        col = obj.users_collection[0].name
        guard = 0
        while col and guard < 32:
            names.append(col)
            col = parent.get(col)
            guard += 1
        paths[obj.name] = list(reversed(names))
    return paths


def wanted(obj, path, export_all):
    if export_all:
        return True
    joined = " / ".join(path)
    if DROP.search(joined) and not KEEP.search(joined):
        return False
    if KEEP.search(joined):
        return True
    return bool(NAME_KEEP.search(obj.name))


def triangle_count(mesh):
    return sum(max(0, len(p.vertices) - 2) for p in mesh.polygons)


def main():
    args = parse_args()
    t0 = time.time()
    if args.fbx:
        bpy.ops.import_scene.fbx(filepath=os.path.abspath(args.fbx))
    if args.glb:
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(args.glb))

    scene = bpy.context.scene
    unit = (scene.unit_settings.scale_length or 1.0) * 100.0  # Blender units -> cm
    paths = collection_paths()
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.data and len(o.data.polygons)]
    chosen = [o for o in meshes if wanted(o, paths.get(o.name, []), args.all)]
    if not chosen:
        sys.exit("No matching mesh objects — try --all, or check the collection names.")

    # Every chosen object must be in the view layer to be evaluated (modifiers applied): link the
    # hidden / excluded ones into a temporary visible collection.
    temp = bpy.data.collections.new("__atlas_export__")
    scene.collection.children.link(temp)
    in_layer = set(o.name for o in bpy.context.view_layer.objects)
    for o in chosen:
        if o.name not in in_layer:
            temp.objects.link(o)
    for o in chosen:
        try:
            o.hide_viewport = False
            o.hide_set(False)
        except Exception:  # objects outside the view layer can't be un-hidden; they are linked above
            pass

    total = sum(triangle_count(o.data) for o in chosen)
    ratio = min(1.0, args.budget / max(1, total))
    print(f"[atlas] {len(chosen)} of {len(meshes)} mesh objects · {total:,} triangles → ratio {ratio:.3f}")

    decimators = []
    if ratio < 1.0:
        for o in chosen:
            tris = triangle_count(o.data)
            r = max(ratio, min(1.0, args.min_tris / max(1, tris)))
            if r < 0.999:
                mod = o.modifiers.new(name="__atlas_decimate__", type="DECIMATE")
                mod.decimate_type = "COLLAPSE"
                mod.ratio = r
                decimators.append((o, mod))

    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()

    os.makedirs(args.out, exist_ok=True)
    positions = array("f")
    indices = array("I") if array("I").itemsize == 4 else array("L")
    entries = []
    written = 0
    for i, o in enumerate(chosen):
        ev = o.evaluated_get(depsgraph)
        try:
            mesh = ev.to_mesh()
        except RuntimeError:
            continue
        mesh.calc_loop_triangles()
        mw = ev.matrix_world
        flip = mw.determinant() < 0  # mirrored instances turn their faces inside out
        start = len(positions)
        for v in mesh.vertices:
            w = mw @ v.co
            # Blender: Z up, front −Y  →  app: Y up, front +Z, centimetres.
            positions.extend((w.x * unit, w.z * unit, -w.y * unit))
        istart = len(indices)
        for tri in mesh.loop_triangles:
            a, b, c = tri.vertices
            if flip:
                indices.extend((a, c, b))
            else:
                indices.extend((a, b, c))
        vcount = len(mesh.vertices)
        tcount = len(mesh.loop_triangles)
        ev.to_mesh_clear()
        if tcount == 0:
            del positions[start:]
            del indices[istart:]
            continue
        entries.append(
            {
                "name": o.name,
                "collections": paths.get(o.name, []),
                "vertexCount": vcount,
                "triangleCount": tcount,
                "positionOffset": start * 4,
                "indexOffset": istart * 4,  # relative to the index block; fixed below
            }
        )
        written += tcount
        if (i + 1) % 200 == 0:
            print(f"[atlas] {i + 1}/{len(chosen)} objects · {written:,} triangles")

    # Clean up: nothing in the .blend changes on disk, but leave the session as found.
    for o, mod in decimators:
        o.modifiers.remove(mod)
    for o in list(temp.objects):
        temp.objects.unlink(o)
    bpy.data.collections.remove(temp)

    pos_bytes = positions.tobytes()
    if sys.byteorder != "little":
        positions.byteswap()
        indices.byteswap()
        pos_bytes = positions.tobytes()
    for e in entries:
        e["indexOffset"] += len(pos_bytes)
    with open(os.path.join(args.out, "geometry.bin"), "wb") as f:
        f.write(pos_bytes)
        f.write(indices.tobytes())
    source = bpy.data.filepath or args.fbx or args.glb or "unsaved"
    with open(os.path.join(args.out, "objects.json"), "w", encoding="utf-8") as f:
        json.dump({"format": 1, "source": os.path.basename(source), "units": "cm", "up": "y", "front": "+z", "objects": entries}, f)
    size = (len(pos_bytes) + len(indices) * 4) / 1048576
    print(f"[atlas] wrote {len(entries)} objects · {written:,} triangles · {size:.1f} MB to {args.out} in {time.time() - t0:.0f} s")
    print("[atlas] next: npm run import:atlas -- " + args.out)


main()

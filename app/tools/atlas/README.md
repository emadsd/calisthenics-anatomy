# Importing a realistic anatomy atlas (Z-Anatomy)

The app ships with a built-in, procedurally generated body. For scan-quality anatomy you can import
**Z-Anatomy**, an open 3D atlas built from BodyParts3D: every muscle, bone and joint as a real
anatomical mesh. Trigger points, pain zones, picking, x-ray depth, "Under it here", the referral heat
and the realistic shading all carry over to it automatically.

It takes about 15 minutes, once. Nothing in the app needs to be edited by hand.

## 1. Get the tools and the atlas

1. Install **Blender** (3.6 LTS or 4.x) from blender.org.
2. Download **Z-Anatomy** from <https://github.com/Z-Anatomy/Models-of-human-anatomy>
   (`Z-Anatomy.zip`, the Blender template). Unzip a **copy** of it: the atlas is the `.blend` file
   inside (`startup.blend`).
   - Alternative: install the template in Blender (Blender logo ▸ Install Application Template ▸
     `Z-Anatomy.zip`), then File ▸ New ▸ Z-Anatomy and File ▸ Save As `z-anatomy.blend`.
   - The FBX download from <https://github.com/LluisV/Z-Anatomy> works too (use `--fbx`, below).

## 2. Export from Blender (from the app folder)

```bash
blender -b path/to/startup.blend --python tools/atlas/export_blend.py -- --out atlas-export
# or, from an FBX:
blender -b --python tools/atlas/export_blend.py -- --fbx path/to/z-anatomy.fbx --out atlas-export
```

This writes `atlas-export/objects.json` and `atlas-export/geometry.bin`: muscles, tendons, bones and
joints only (no nerves, vessels, organs or skin), simplified to a phone-friendly budget.

| Option | Default | |
|---|---|---|
| `--budget N` | 450000 | total triangles. ~250000 for older phones, ~800000 for tablets |
| `--min-tris N` | 300 | never simplify a single object below this |
| `--all` | off | export every mesh (much bigger; the importer still skips non-musculoskeletal tissue) |

## 3. Import into the app

```bash
npm run import:atlas -- atlas-export
npx expo start -c
```

The importer normalises orientation and units, matches objects to the app's 89 structures by their
anatomical names, rebuilds the body segments from the skeleton, re-places all 110 trigger points
and 58 pain zones on the new body, bakes the shading, and writes:

- `assets/anatomy/atlas.bin` — the model (≈ 6 MB at the default budget)
- `src/anatomy3d/generated/atlas.ts` — tells the app to use it
- `atlas-export/import-report.md` — what matched, what didn't, how each segment was placed

**Read the report.** If a structure is listed as missing, its object in the atlas has a name the rules
don't know yet: add the words to its entry in `src/anatomy3d/atlas/names.ts` and import again.
Anything unmatched still appears in the body as non-interactive context.

To go back to the built-in body: `npm run import:atlas -- --remove`.

Re-run the import after changing trigger points or pain zones (`npm run validate:data` tells you when
the imported atlas is out of date).

## Licence — read before you publish

Z-Anatomy is **CC BY-SA 4.0** (and BodyParts3D, which it is built from, CC BY-SA 2.1 JP):

- **Attribution:** the app shows the credit line from the import under the Body Map title. Keep it,
  and credit Z-Anatomy and BodyParts3D in your store listing / about screen too.
- **Share-alike:** `assets/anatomy/atlas.bin` is a modified version of the atlas, so it must be
  shared under CC BY-SA 4.0 (for example, publish the file and say so). Whether this reaches the rest
  of your app is a legal question — this is not legal advice; check with someone qualified before a
  commercial release, or license a commercial atlas instead (the importer works with any atlas whose
  objects carry anatomical names).

## Checking the pipeline without Z-Anatomy

`npm run check:atlas` exports the app's own body in the same file format (Blender axes and units,
Z-Anatomy-style names, a stand-in skeleton, nerves and vessels to skip), imports it and checks that
every structure matches and every trigger point and pain zone lands where it should.

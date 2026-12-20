import { useMemo } from 'react';
import { anatomy } from '@/data';
import { isStructureId } from '@/domain/schema';

/** Everything the detail screen needs, resolved once per structure id (data is static). */
export function useStructureDetail(rawId: string | undefined) {
  return useMemo(() => {
    if (!isStructureId(rawId)) return null;
    const structure = anatomy.structure(rawId);
    const region = structure ? anatomy.region(structure.regionId) : undefined;
    if (!structure || !region) return null;
    return {
      structure,
      region,
      triggerPoints: anatomy.triggerPointsFor(structure.id),
      chain: anatomy.kineticChain(structure.id),
      redFlags: anatomy.redFlagsFor(structure.id),
      skills: anatomy.skillsInvolving(structure.id),
      exercises: anatomy.exercisesFor(structure.id),
      assessments: anatomy.assessmentsFor(structure.id),
    };
  }, [rawId]);
}

export type StructureDetail = NonNullable<ReturnType<typeof useStructureDetail>>;

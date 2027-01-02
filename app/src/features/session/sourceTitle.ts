/**
 * What a session source (a session route's ID) is called today — for sessions logged before their name was
 * stored with them, and to name a source across its sessions ("Pike & Hamstrings", whatever the level was).
 */
import { GEAR, TRACK_KINDS, anatomy, gearTitle } from '../../data'; // relative: the check scripts run this in Node, without the @ alias
import { readOneExercise } from '../exercise/context';
import type { Routine } from '@/store/useUserStore';

export function sourceTitle(id: string, routines: readonly Routine[]): string {
  // "st_mus_deltoid~bands.barbell": with the equipment that was at hand.
  const [rest = '', chosen = ''] = id.slice(3).split('~');
  const gear = gearTitle(GEAR.filter((g) => chosen.split('.').includes(g)));
  const subject = () => anatomy.structure(rest as never)?.name ?? anatomy.painZone(rest as never)?.name ?? 'pain';
  switch (id.slice(0, 3)) {
    case 'sk_': {
      const skill = anatomy.skill(id as never);
      return skill ? `${skill.name} prehab` : 'Skill prehab';
    }
    case 'ex_':
      return anatomy.exercise(readOneExercise(id).id)?.name ?? 'Exercise';
    case 'st_':
      return `Strengthen · ${subject()}${gear ? ` · ${gear}` : ''}`;
    case 'ck_':
      return `Your plan · ${subject()}`;
    case 'tr_':
      return anatomy.track(id as never)?.name ?? 'Train track';
    case 'tk_':
      return `Today’s ${TRACK_KINDS.find((k) => k.kind === rest)?.label.toLowerCase() ?? 'training'}`;
    default:
      return routines.find((r) => r.id === id)?.name ?? 'Deleted routine';
  }
}

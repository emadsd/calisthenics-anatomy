/** Prints the demo rig's rest pose (all angles 0) as JSON, for tools/human/build_human.py. */
import { fk, SK } from '../../src/demo/rig';

const b = fk({});
console.log(JSON.stringify({ SK, p: b.p }, null, 1));

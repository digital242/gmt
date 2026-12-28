// The sun's shadows in two pieces, as Three.js has them, except that the wide piece leaves out what is too small to be missed from there.
import { Sphere } from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { lite } from '../core/lite.js';
const ball = new Sphere(), SMALL = 1.3;
export class Sun extends SunLight {
  constructor(color, intensity) {
    super(color, intensity); const wide = this.shadow.getFrustum(1), test = wide.intersectsObject.bind(wide);
    wide.intersectsObject = (o) => { if (o.isSkinnedMesh || (lite.on && o.isInstancedMesh)) return false; const b = o.boundingSphere ?? o.geometry?.boundingSphere; if (b && !o.isInstancedMesh && !o.isBatchedMesh && ball.copy(b).applyMatrix4(o.matrixWorld).radius < SMALL) return false; return test(o); };
  }
}

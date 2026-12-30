// What people swing in Dheradhun. Each stands on its butt with its length up +y; see arms-look.js for where the shapes come from.
import * as THREE from 'three';
import { makeArm } from './arms-look.js';
export const makeGear = (kind) => makeArm(kind);
export const AXIS = new THREE.Vector3(0, 1, 0);

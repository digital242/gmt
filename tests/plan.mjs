// Houses stand at angles of their own: this says where the front of one is, in the world.
const FACE = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
/** l: a plot. Returns { n: out of the front, wide: how long the front is, front(u, d): u metres along it from its lower end, d metres before it, middle, turn(x, z): a direction of the plan }. */
export function stand(l) {
  const a = l.at ?? { x: (l.x0 + l.x1) / 2, z: (l.z0 + l.z1) / 2, yaw: 0, w: l.x1 - l.x0, d: l.z1 - l.z0 }, s = Math.sin(a.yaw), c = Math.cos(a.yaw), [fx, fz] = FACE[l.face], turn = (x, z) => [x * c + z * s, -x * s + z * c], put = (x, z) => { const [p, q] = turn(x, z); return [a.x + p, a.z + q]; }, wide = fx ? a.d : a.w;
  return { n: turn(fx, fz), wide, turn, put, w: a.w, d: a.d, x: a.x, z: a.z, front: (u, d) => (fx ? put(fx * (a.w / 2 + d), -a.d / 2 + u) : put(-a.w / 2 + u, fz * (a.d / 2 + d))), local: (x, z) => { const X = x - a.x, Z = z - a.z; return [X * c - Z * s, X * s + Z * c]; } };
}

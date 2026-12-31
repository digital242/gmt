// The fire station and the hospital, after the two floor plans the user gave. Each is a list of rooms, measured on the drawing; the walls between them, the
// windows, the roofs, the furniture and what one bumps into all follow from that list, and scripts/blender/civic.py builds the same numbers into the model.
// x: to the left of whoever comes out, z: the street is ahead, metres, on the ground of the plot. Pure numbers.
const r5 = (v) => Math.round(v * 20) / 20;

// ------------------------------------------------------------------ the drawings
/** The fire station: 0.096 metres to a dot of the drawing. Its right side, where the engines come out, is the street. */
const F = (u0, u1, v0, v1) => [r5(-(v1 - 258) * 0.096), r5(-(v0 - 258) * 0.096), r5((u0 - 297) * 0.096), r5((u1 - 297) * 0.096)], f = (u, v) => [r5(-(v - 258) * 0.096), r5((u - 297) * 0.096)];
/** The hospital: 0.0385 metres to a dot. a: the upper half of the drawing, b: the lower half. Its front door is at the bottom, and so is the street. */
const HX = (x) => r5((x - 1120) * 0.0385), A = (y) => r5((y - 1120) * 0.0385 - 5), B = (y) => r5((y - 80) * 0.0385 - 5);
const Ha = (x0, x1, y0, y1) => [HX(x0), HX(x1), A(y0), A(y1)], Hb = (x0, x1, y0, y1) => [HX(x0), HX(x1), B(y0), B(y1)], a = (x, y) => [HX(x), A(y)], b = (x, y) => [HX(x), B(y)];
/** at: x0, x1, z0, z1. g: rooms of one group have no wall between them. t: what is in it. s: the side its beds or its desk stand at. n: what is written over the door. */
const room = (n, t, at, o = {}) => ({ n, t, x0: at[0], x1: at[1], z0: at[2], z1: at[3], ...o });
const U = [58, 92, 126, 160, 194, 240];
const FIRE_ROOMS = [
  ...[0, 1, 2, 3, 4].flatMap((i) => [room(i === 4 ? 'CAPTAIN' : `DORM ${i + 1}`, 'dorm', F(U[i], U[i + 1], 131, 164), { s: 'x1' }), room(i === 4 ? 'CAPTAIN' : `DORM ${i + 6}`, 'dorm', F(U[i], U[i + 1], 180, 214), { s: 'x0' })]),
  room('', 'hall', F(58, 400, 164, 180), { g: 'hall' }), room('', 'hall', F(240, 253, 78, 164), { g: 'hall' }), room('', 'hall', F(240, 268, 180, 256), { g: 'hall' }), room('', 'hall', F(400, 418, 164, 256), { g: 'hall' }), room('', 'hall', F(418, 452, 164, 180), { g: 'hall' }),
  room('LAUNDRY', 'laundry', F(205, 240, 57, 100), { s: 'z0' }), room('STORE', 'store', F(205, 240, 100, 131), { s: 'z0' }), room('WATER', 'store', F(240, 286, 57, 78), { s: 'x1' }), room('WC 1', 'wc', F(253, 286, 78, 107), { s: 'z1' }), room('WC 2', 'wc', F(253, 286, 107, 136), { s: 'z1' }), room('WC 3', 'wc', F(253, 286, 136, 164), { s: 'z1' }),
  room('', 'kitchen', F(286, 345, 100, 164), { g: 'live', s: 'x1' }), room('', 'dining', F(345, 400, 100, 164), { g: 'live' }), room('', 'lounge', F(400, 480, 100, 164), { g: 'live', s: 'x1' }), room('RADIO', 'server', F(417, 447, 62, 100), { s: 'x1' }), room('POWER', 'server', F(447, 480, 62, 100), { s: 'x1' }),
  room('GYM', 'gym', F(268, 362, 180, 256), { s: 'z0' }), room('WC 4', 'wc', F(362, 400, 180, 214), { s: 'z0' }), room('FIRST AID', 'consult', F(362, 400, 214, 256), { s: 'z0' }), room('WC 5', 'wc', F(418, 452, 180, 214), { s: 'z0' }), room('STATION OFFICER', 'office', F(418, 480, 214, 256), { s: 'z1' }), room('LOBBY', 'lobby', F(452, 480, 164, 214), { s: 'x1' }),
  room('', 'bays', F(240, 452, 256, 432), { h: 6 }), room('AIR AND MASKS', 'store', F(258, 298, 432, 462), { s: 'x0' }), room('WC 6', 'wc', F(298, 322, 432, 462), { s: 'x0' }), room('TURNOUT', 'turnout', F(322, 430, 432, 462), { s: 'x0' }),
];
const LANES = [285.5, 344, 402.5];
const FIRE_DOORS = [
  ...[0, 1, 2, 3, 4].flatMap((i) => [[...f((U[i] + U[i + 1]) / 2 + 6, 164), 1.1], [...f((U[i] + U[i + 1]) / 2 + 6, 180), 1.1]]), [...f(240, 90), 1.1], [...f(240, 116), 1.1], [...f(246, 78), 1.1], [...f(253, 92), 1.1], [...f(253, 121), 1.1], [...f(253, 150), 1.1],
  [...f(316, 164), 2], [...f(372, 164), 3.4], [...f(434, 164), 2], [...f(432, 100), 1.1], [...f(463, 100), 1.1], [...f(315, 180), 1.6], [...f(380, 180), 1.1], [...f(400, 235), 1.2], [...f(434, 180), 1.1], [...f(418, 235), 1.1], [...f(452, 172), 1.4],
  [...f(480, 186), 2.2, 'glass'], [...f(254, 256), 1.8], [...f(409, 256), 1.4], [...f(240, 235), 1.2], [...f(58, 172), 1.2], [...f(278, 432), 1.2], [...f(310, 432), 1.1], [...f(376, 432), 3], [...f(372, 100), 2.2, 'glass'],
  ...LANES.flatMap((v) => [[...f(452, v), 4.7, 'bay'], [...f(240, v), 4.7, 'back']]),
];
const H1 = 'main', TH = 'theatre', EM = 'emergency', WE = 'west', EA = 'east';
const HOSPITAL_ROOMS = [
  // the surgery, at the back
  room('STERILE STORE', 'store', Ha(822, 952, 55, 265), { s: 'x0' }), room('', 'hall', Ha(952, 1283, 55, 107), { g: 'north' }), room('CHANGING, MEN', 'locker', Ha(952, 1118, 107, 265), { s: 'x0' }), room('CHANGING, WOMEN', 'locker', Ha(1118, 1283, 107, 265), { s: 'x1' }), room('DOCTORS', 'lounge', Ha(1283, 1418, 55, 160), { s: 'x1' }),
  room('', 'hall', Ha(822, 1283, 265, 312), { g: TH }), room('RECOVERY', 'ward', Ha(822, 1005, 312, 473), { s: 'z0' }), room('', 'hall', Ha(1005, 1098, 312, 473), { g: TH }), room('THEATRE 1', 'ot', Ha(1098, 1283, 312, 473)), room('SISTER', 'office', Ha(822, 900, 473, 548), { s: 'x0' }), room('', 'hall', Ha(900, 1005, 473, 548), { g: TH }), room('BEFORE SURGERY', 'ward', Ha(822, 1005, 548, 685), { s: 'z1' }),
  room('', 'hall', Ha(1005, 1200, 473, 685), { g: TH }), room('THEATRE 2', 'ot', Ha(1200, 1418, 473, 580)), room('THEATRE 3', 'ot', Ha(1200, 1418, 580, 685)),
  // the band before it: services, laboratory, emergency
  room('MACHINES', 'server', Ha(558, 732, 685, 817), { s: 'x0' }), room('GENERAL STORE', 'store', Ha(732, 902, 685, 817), { s: 'z0' }), room('POWER', 'server', Ha(558, 732, 817, 893), { s: 'x0' }), room('LAUNDRY', 'laundry', Ha(732, 902, 817, 893), { s: 'z0' }),
  room('', 'hall', Ha(902, 1335, 685, 765), { g: TH }), room('', 'hall', Ha(902, 980, 765, 893), { g: TH }), room('', 'hall', Ha(1258, 1335, 765, 893), { g: TH }), room('LABORATORY', 'lab', Ha(980, 1150, 765, 893), { s: 'x0' }), room('SAMPLES', 'lab', Ha(1150, 1258, 765, 893), { s: 'x1' }),
  room('', 'hall', Ha(1335, 1505, 685, 765), { g: EM }), room('DRESSINGS', 'consult', Ha(1335, 1415, 765, 893), { s: 'x0' }), room('EMERGENCY DOCTOR', 'consult', Ha(1415, 1505, 765, 893), { s: 'x0' }), room('OBSERVATION', 'consult', Ha(1505, 1600, 765, 893), { s: 'x0' }), room('', 'wait', Ha(1505, 1678, 685, 765), { g: EM, s: 'z0' }), room('', 'wait', Ha(1600, 1678, 765, 893), { g: EM, s: 'x1' }),
  // the west wing: the wards
  room('ISOLATION 1', 'ward', Hb(35, 245, 42, 157), { s: 'x0' }), room('ISOLATION 2', 'ward', Hb(35, 245, 157, 270), { s: 'x0' }), room('', 'hall', Hb(245, 297, 42, 270), { g: WE }), room('', 'hall', Hb(297, 830, 42, 80), { g: WE }), room('', 'hall', Hb(297, 830, 232, 270), { g: WE }), room('', 'station', Hb(560, 685, 80, 232), { g: WE }),
  room('WARD 1', 'ward', Hb(297, 560, 80, 232), { s: 'x0' }), room('WARD OFFICE', 'office', Hb(685, 830, 80, 157), { s: 'x1' }), room('NURSES', 'locker', Hb(685, 830, 157, 232), { s: 'x1' }),
  ...[[-55, 42, 'z0', 0], [270, 367, 'z1', 4]].flatMap(([y0, y1, s, n]) => [room(`ROOM ${n + 1}`, 'ward', Hb(297, 380, y0, y1), { s }), room('BATH', 'wc', Hb(380, 478, y0, y1), { s }), room(`ROOM ${n + 2}`, 'ward', Hb(478, 610, y0, y1), { s }), room(`WARD ${n ? 3 : 2}`, 'ward', Hb(610, 830, y0, y1), { s })]),
  // the east wing: staff, kitchen, cafeteria
  room('STAFF, MEN', 'locker', Hb(1412, 1540, -55, 157), { s: 'x0' }), room('STAFF, WOMEN', 'locker', Hb(1540, 1678, -55, 157), { s: 'x1' }), room('', 'hall', Hb(1412, 1678, 157, 200), { g: EA }), room('STAFF DINING', 'dining', Hb(1412, 1540, 200, 367)), room('KITCHEN', 'kitchen', Hb(1540, 1678, 200, 367), { s: 'z1' }), room('WC, MEN', 'wc', Hb(1678, 1810, -55, 78), { s: 'z0' }), room('WC, WOMEN', 'wc', Hb(1810, 1942, -55, 78), { s: 'z0' }), room('CAFETERIA', 'cafe', Hb(1678, 1942, 78, 367)),
  // the south band: consulting rooms along one long hall
  room('', 'hall', Hb(560, 1678, 608, 670), { g: H1, seats: 'z1' }), room('ADMINISTRATION', 'office', Hb(297, 440, 458, 608), { s: 'x0' }), room('MEETINGS', 'meet', Hb(440, 560, 458, 608)), room('WC', 'wc', Hb(297, 355, 608, 718), { s: 'x0' }), room('FILES', 'store', Hb(355, 440, 608, 718), { s: 'x0' }), room('DIRECTOR', 'office', Hb(297, 440, 718, 880), { s: 'x0' }), room('', 'wait', Hb(440, 560, 608, 880), { g: H1, s: 'x1' }),
  ...[[560, 690, 'BONES'], [690, 822, 'CHILDREN'], [822, 917, 'EYES'], [917, 1008, 'HEART'], [1228, 1318, 'NURSING'], [1318, 1415, 'SKIN'], [1415, 1508, 'TEETH']].map(([x0, x1, n]) => room(n, 'consult', Hb(x0, x1, 458, 608), { s: 'z0' })), room('CLASSROOM', 'class', Hb(1508, 1678, 458, 608), { s: 'z0' }),
  room('', 'hall', Hb(1008, 1228, 458, 608), { g: H1 }), room('', 'reception', Hb(1008, 1228, 670, 880), { g: H1 }), room('RECORDS', 'store', Hb(822, 1008, 670, 740), { s: 'z0' }), room('SOCIAL WORK', 'office', Hb(822, 1008, 740, 818), { s: 'x0' }), room('SUPPLIES', 'store', Hb(1228, 1415, 670, 818), { s: 'x1' }), room('', 'hall', Hb(560, 1008, 818, 880), { g: H1 }), room('', 'hall', Hb(1228, 1678, 818, 880), { g: H1 }),
  room('PHARMACY', 'pharmacy', Hb(1678, 1810, 458, 880), { s: 'x1' }), room('INSURANCE', 'office', Hb(1810, 1942, 458, 605), { s: 'x1' }), room('LINEN', 'store', Hb(1810, 1942, 605, 737), { s: 'x1' }), room('CASH DESK', 'office', Hb(1810, 1942, 737, 880), { s: 'x1' }),
  // the way in
  room('', 'entry', Hb(1050, 1187, 880, 1092), { g: H1 }), room('MATRON', 'office', Hb(822, 1008, 880, 960), { s: 'x0' }), room('LECTURE HALL', 'class', Hb(822, 1008, 960, 1092), { s: 'x0' }), room('WC, WOMEN', 'wc', Hb(1228, 1318, 880, 1092), { s: 'x0' }), room('WC, MEN', 'wc', Hb(1318, 1415, 880, 1092), { s: 'x1' }),
];
const HOSPITAL_DOORS = [
  [...a(1040, 55), 1.6], [...a(887, 265), 1.2], [...a(1075, 107), 1.1], [...a(1160, 107), 1.1], [...a(1075, 265), 1.1], [...a(1160, 265), 1.1], [...a(1283, 85), 1.1], [...a(1350, 160), 1.6, 'glass'], [...a(822, 288), 1.4], [...a(960, 312), 1.4], [...a(1240, 312), 1.4], [...a(900, 510), 1.1], [...a(1005, 610), 1.5], [...a(1200, 527), 1.6], [...a(1200, 633), 1.6],
  [...a(902, 740), 1.3], [...a(732, 700), 1.3], [...a(558, 850), 1.3], [...a(902, 850), 1.3], [...a(980, 800), 1.2], [...a(1258, 800), 1.2], [...a(1335, 725), 2], [...a(1375, 765), 1.2], [...a(1460, 765), 1.2], [...a(1552, 765), 1.2], [...a(1678, 725), 2.4, 'glass'], [...a(1639, 893), 1.6, 'glass'], [...a(941, 893), 2.2, 'glass'], [...a(1296, 893), 2.2, 'glass'],
  [...b(245, 62), 1.3], [...b(245, 250), 1.3], [...b(271, 42), 1.4, 'glass'], [...b(271, 270), 1.4, 'glass'], [...b(530, 80), 1.3], [...b(530, 232), 1.3], [...b(760, 80), 1.2], [...b(760, 232), 1.2], [...b(830, 61), 1.4], [...b(830, 251), 1.4], ...[42, 270].flatMap((y) => [[...b(360, y), 1.2], [...b(430, y), 1.1], [...b(585, y), 1.2], [...b(800, y), 1.3]]),
  [...b(1412, 178), 1.6, 'glass'], [...b(1470, 157), 1.2], [...b(1600, 157), 1.2], [...b(1480, 200), 1.4], [...b(1610, 200), 1.3], [...b(1678, 178), 1.6], [...b(1790, 78), 1.1], [...b(1830, 78), 1.1], [...b(1942, 120), 2, 'glass'], [...b(1942, 290), 2, 'glass'], [...b(1810, 367), 2.2, 'glass'],
  [...b(400, 608), 1.2], [...b(500, 608), 1.4], [...b(440, 640), 1.2], [...b(355, 700), 1], [...b(440, 760), 1.3], [...b(480, 880), 2.2, 'glass'], ...[[665, 0], [715, 0], [900, 0], [935, 0], [1300, 0], [1335, 0], [1490, 0], [1650, 0]].map(([x]) => [...b(x, 608), 1.2]), [...b(1118, 458), 4, 'glass'], [...b(1008, 705), 1.2], [...b(1008, 780), 1.2], [...b(1228, 780), 1.4], [...b(1678, 640), 2], [...b(1678, 850), 1.6], [...b(1745, 880), 2, 'glass'], [...b(1810, 580), 1.2], [...b(1810, 640), 1.2], [...b(1810, 760), 1.2],
  [...b(985, 880), 1.2], [...b(990, 960), 1.4], [...b(1118, 1092), 3.4, 'glass'], [...b(1250, 880), 1.1], [...b(1395, 880), 1.1],
];
/** The round garden in the middle, with the walk round it: where, how wide the grass is, how far the roof of the walk reaches. */
export const COURT = { x: 0, z: B(157), in: 8.1, out: 10.9, posts: 16 };

// ------------------------------------------------------------------ from rooms to walls
const TOPS = { fire: 3.4, hospital: 3.6 }, SILL = 1.0, LINTEL = 2.35, EPS = 0.026;
function walls(rooms, doors, top) {
  const out = [];
  for (const [p, q] of [['x', 'z'], ['z', 'x']]) {
    const lines = [...new Set(rooms.flatMap((r) => [r[`${p}0`], r[`${p}1`]]))].sort((m, n) => m - n), runs = [];
    for (const c of lines) {
      const lo = rooms.filter((r) => r[`${p}1`] === c), hi = rooms.filter((r) => r[`${p}0`] === c), cut = [...new Set([...lo, ...hi].flatMap((r) => [r[`${q}0`], r[`${q}1`]]))].sort((m, n) => m - n); let run = null;
      for (let i = 0; i < cut.length - 1; i++) {
        const m = (cut[i] + cut[i + 1]) / 2, l = lo.find((r) => r[`${q}0`] < m && r[`${q}1`] > m), h = hi.find((r) => r[`${q}0`] < m && r[`${q}1`] > m); if ((!l && !h) || (l && h && l.g && l.g === h.g)) { run = null; continue; }
        const k = `${l ? (l.g ?? rooms.indexOf(l)) : '-'} ${h ? (h.g ?? rooms.indexOf(h)) : '-'}`; if (run && run.k === k && run.u1 === cut[i]) run.u1 = cut[i + 1]; else runs.push((run = { k, axis: p, c, u0: cut[i], u1: cut[i + 1], out: !l || !h, side: !l ? -1 : !h ? 1 : 0, top: Math.max(l?.h ?? top, h?.h ?? top), low: Math.min(l?.h ?? top, h?.h ?? top), rooms: [l, h].map((r) => (r ? rooms.indexOf(r) : -1)) }));
      }
    }
    for (const w of runs) {
      const t = w.out ? 0.3 : 0.16, near = doors.filter((d) => Math.abs(d[p === 'x' ? 0 : 1] - w.c) < EPS && d[p === 'x' ? 1 : 0] > w.u0 && d[p === 'x' ? 1 : 0] < w.u1); near.forEach((d) => { d.used = true; });
      const ops = near.map((d) => ({ u: d[p === 'x' ? 1 : 0], w: d[2], y0: 0, y1: d[3] === 'bay' || d[3] === 'back' ? 4.7 : d[3] === 'glass' ? 2.7 : 2.25, kind: d[3] ?? 'door' }));
      if (w.out && !w.rooms.some((i) => rooms[i] && ['server', 'ot'].includes(rooms[i].t))) { const small = w.rooms.some((i) => rooms[i]?.t === 'wc'), n = Math.floor((w.u1 - w.u0) / 2.9) || (w.u1 - w.u0 > 1.9 ? 1 : 0); for (let i = 0; i < n; i++) { const u = r5(w.u0 + ((i + 0.5) * (w.u1 - w.u0)) / n), wd = small ? 0.8 : Math.min(1.7, (w.u1 - w.u0) / n - 0.9), y0 = small ? 1.75 : SILL, y1 = small ? 2.45 : LINTEL; if (wd > 0.5 && ops.every((o) => Math.abs(o.u - u) > (o.w + wd) / 2 + 0.3)) ops.push({ u, w: wd, y0, y1, kind: 'window' }); if (w.top > 5 && ops.every((o) => o.u === u || Math.abs(o.u - u) > (o.w + 1.7) / 2 + 0.3)) ops.push({ u, w: 1.7, y0: 5.0, y1: 5.7, kind: 'high' }); } }
      ops.sort((m, n) => m.u - n.u); out.push({ ...w, t, ops, y1: w.out ? w.top + 0.95 : w.low === w.top ? w.top : w.top + 0.5 });
    }
  }
  /* where walls meet: one goes through and the others stop at its face, so that no two of them fill the same place */
  const meets = (w, u) => out.filter((q) => q !== w && (q.axis === w.axis ? Math.abs(q.c - w.c) < EPS && (Math.abs(q.u0 - u) < EPS || Math.abs(q.u1 - u) < EPS) : Math.abs(q.c - u) < EPS && q.u0 < w.c + EPS && q.u1 > w.c - EPS));
  const end = (w, u) => { const L = meets(w, u); if (L.some((q) => q.axis === w.axis)) return 0; const X = L.filter((q) => q.axis !== w.axis); if (!X.length) return 0; const t = Math.max(...X.map((q) => q.t)) / 2, through = X.length > 1 || (X[0].u0 < w.c - EPS && X[0].u1 > w.c + EPS); return through ? -t : w.axis === 'x' ? t : -t; };
  for (const w of out) { w.e0 = end(w, w.u0); w.e1 = end(w, w.u1); }
  return out;
}
/** The solid parts of a wall: [x0, y0, z0, x1, y1, z1]. The ends reach into each other at the corners. */
export function pieces(w) {
  const h = w.t / 2, box = (u0, u1, y0, y1) => (w.axis === 'x' ? [w.c - h, y0, u0, w.c + h, y1, u1] : [u0, y0, w.c - h, u1, y1, w.c + h]), out = [], ends = [w.u0 - w.e0, w.u1 + w.e1], cols = [...new Set(w.ops.map((o) => `${o.u}`))].map((k) => w.ops.filter((o) => `${o.u}` === k)).map((L) => ({ L: [...L].sort((m, n) => m.y0 - n.y0), a: Math.min(...L.map((o) => o.u - o.w / 2)), b: Math.max(...L.map((o) => o.u + o.w / 2)) })); let u = ends[0];
  for (const c of cols) { if (c.a > u) out.push(box(u, c.a, -0.4, w.y1)); let y = -0.4; for (const o of c.L) { if (o.y0 > y + 0.4 || (o.y0 > 0 && y < 0)) out.push(box(c.a, c.b, y, o.y0)); y = o.y1; if (o.w < c.b - c.a - 0.01) for (const [m, n] of [[c.a, o.u - o.w / 2], [o.u + o.w / 2, c.b]]) out.push(box(m, n, o.y0, o.y1)); } if (y < w.y1) out.push(box(c.a, c.b, y, w.y1)); u = c.b; }
  if (u < ends[1]) out.push(box(u, ends[1], -0.4, w.y1)); return out;
}

// ------------------------------------------------------------------ what stands in the rooms
/** How wide, high and deep each thing is, for whoever walks into it; no size: one walks past or over it. It looks along +z, its back at -z. */
export const SIZE = { bed: [0.95, 0.75, 2.1], bunk: [0.95, 0.6, 2.0], cabinet: [0.45, 0.8, 0.45], drip: null, curtain: null, optable: [0.7, 1, 2], oplamp: null, trolley: [0.9, 0.95, 0.5], desk: [1.5, 0.76, 0.75], chair: null, exam: [0.7, 0.75, 1.9], screen: null, seats: [2.2, 0.5, 0.6], shelf: [1.1, 2.1, 0.45], locker: [1.2, 1.9, 0.5], bench: [1.6, 0.46, 0.4], wc: [0.5, 0.75, 0.7], basin: [0.7, 0.85, 0.5], stall: [0.06, 2, 1.4], counter: [1.8, 0.92, 0.65], stove: [0.9, 0.92, 0.65], fridge: [0.9, 1.95, 0.75], table: [0.9, 0.76, 0.9], tablelong: [3.2, 0.76, 1.1], sofa: [2, 0.45, 0.85], tv: null, board: null, lectern: [0.6, 1.1, 0.45], pupils: [2.4, 0.45, 0.5], reception: [3.6, 1.1, 1.4], pharmacy: [3.4, 1.1, 0.6], washer: [0.75, 0.9, 0.7], rack: [0.8, 2, 0.7], treadmill: [0.85, 0.5, 1.9], press: [1.3, 0.5, 1.6], dumbbells: [1.6, 0.8, 0.5], turnout: [1.2, 2, 0.5], hoses: [1.6, 1.8, 0.5], plant: [0.45, 0.8, 0.45], extinguisher: null, bulletin: null, microscope: [1.8, 0.92, 0.65], pole: null, xray: null };
function furnish(rooms, doors, kind) {
  const all = []; let n = 0;
  for (const [ri, R] of rooms.entries()) {
    const W = R.x1 - R.x0, D = R.z1 - R.z0, mx = (R.x0 + R.x1) / 2, mz = (R.z0 + R.z1) / 2, g = 0.2, mine = [], near = doors.filter((d) => d[0] > R.x0 - 0.1 && d[0] < R.x1 + 0.1 && d[1] > R.z0 - 0.1 && d[1] < R.z1 + 0.1);
    /** A thing at a place, if there is room for it: not before a door, not in another. q: 0 looks along +z, 1 along +x, 2 and 3 the other ways. */
    const put = (k, x, z, q = 0, o = {}) => { const s = SIZE[k], w = s ? (q % 2 ? s[2] : s[0]) / 2 : 0.05, d = s ? (q % 2 ? s[0] : s[2]) / 2 : 0.05, bx = [x - w, z - d, x + w, z + d]; if (s) { if (bx[0] < R.x0 + 0.02 || bx[2] > R.x1 - 0.02 || bx[1] < R.z0 + 0.02 || bx[3] > R.z1 - 0.02) return false; if (near.some((p) => { const e = Math.max(0.85, p[2] / 2 + 0.15); return p[0] > bx[0] - e && p[0] < bx[2] + e && p[1] > bx[1] - e && p[1] < bx[3] + e; })) return false; if (mine.some((m) => m.bx && bx[0] < m.bx[2] - 0.01 && bx[2] > m.bx[0] + 0.01 && bx[1] < m.bx[3] - 0.01 && bx[3] > m.bx[1] + 0.01)) return false; } mine.push({ k, x: r5(x), z: r5(z), q, r: ri, v: n++ % 7, bx: s && bx, ...o }); return true; };
    /** Against one wall, u along it from its middle, d away from it. */
    const wall = (side, k, u, d = 0, o = {}) => { const s = SIZE[k] ?? [0.1, 1, 0.1], e = 0.12 + s[2] / 2 + d; return side === 'z0' ? put(k, mx + u, R.z0 + e, 0, o) : side === 'z1' ? put(k, mx + u, R.z1 - e, 2, o) : side === 'x0' ? put(k, R.x0 + e, mz + u, 1, o) : put(k, R.x1 - e, mz + u, 3, o); };
    const far = { z0: 'z1', z1: 'z0', x0: 'x1', x1: 'x0' }, S = R.s ?? 'z0', len = (s) => (s[0] === 'z' ? W : D), deep = (s) => (s[0] === 'z' ? D : W), turn = { z0: 'x0', z1: 'x1', x0: 'z0', x1: 'z1' }, line = (s, k, step, d = 0, room = 0.1, o = {}) => { const L = len(s) - room * 2, m = Math.max(1, Math.floor(L / step)); for (let i = 0; i < m; i++) wall(s, k, (i - (m - 1) / 2) * step, d, o); };
    void g;
    if (R.t === 'ward') { const m = Math.max(1, Math.floor((len(S) - 0.3) / 2.25)), st = len(S) / m; for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * st; if (wall(S, 'bed', u)) { wall(S, 'cabinet', u + 0.78); wall(S, 'drip', u - 0.66, 0.35); if (m > 1 && i) wall(S, 'curtain', u - st / 2, 1.0); } } if (len(far[S]) > 5 && deep(S) > 5) { for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * st; if (wall(far[S], 'bed', u)) wall(far[S], 'cabinet', u + 0.78); } } wall(turn[S], 'basin', 0.6) || wall(far[turn[S]], 'basin', 0.6); wall(far[S], 'tv', 0); }
    else if (R.t === 'dorm') { const q = turn[S]; wall(q, 'bunk', 0) || wall(q, 'bunk', S === 'x1' ? 0.4 : -0.4); wall(S, 'locker', len(S) / 2 - 0.75) ; wall(far[q], 'desk', S === 'x1' ? 0.7 : -0.7, 0) ; wall(S, 'cabinet', -0.1); }
    else if (R.t === 'ot') { put('optable', mx, mz, W > D ? 1 : 0); put('oplamp', mx, mz); put('trolley', mx - 1.6, mz - 1.0, 0); put('screen', mx + 1.2, mz + 0.9, 2); wall('x1', 'counter', 0) || wall('x0', 'counter', 0.6); wall('x1', 'shelf', 1.6); wall('z0', 'screen', 0); wall('z1', 'basin', 1.4) || wall('z1', 'basin', -1.4); wall('z1', 'xray', 0); }
    else if (R.t === 'consult') { wall(far[turn[S]], 'desk', -0.9, 0.85, { who: 1 }) || wall(turn[S], 'desk', -0.9, 0.85) || wall(S, 'desk', 0, 0.85); wall(turn[S], 'exam', 0) || wall(S, 'exam', 0.8) || wall(far[turn[S]], 'exam', 0.8); wall(S, 'cabinet', len(S) / 2 - 0.5); wall(S, 'basin', -len(S) / 2 + 0.6) || wall(S, 'basin', 0); wall(S, 'xray', 0.3); }
    else if (R.t === 'office') { wall(S, 'desk', 0, 0.95, { who: 1 }) || wall(S, 'desk', 0.8, 0.95, { who: 1 }) || wall(S, 'desk', -0.8, 0.95, { who: 1 }); wall(S, 'shelf', 1.5) ; wall(S, 'shelf', -1.5); wall(far[S], 'sofa', 0.8) || wall(far[S], 'sofa', -1); wall(S, 'plant', -len(S) / 2 + 0.5); wall(S, 'bulletin', 0); }
    else if (R.t === 'store') { line(S, 'shelf', 1.15); if (deep(S) > 3.4) line(far[S], 'shelf', 1.15); else if (deep(S) > 2.6) line(turn[S], 'shelf', 1.15); }
    else if (R.t === 'wc') { const q = len('x0') > len('z0') ? (S[0] === 'x' ? S : 'x0') : S[0] === 'z' ? S : 'z0', m = Math.max(1, Math.floor((len(q) - 0.2) / 1.15)); for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * 1.15; if (wall(q, 'wc', u) && m > 1 && i < m - 1) wall(q, 'stall', u + 0.575); } line(far[q], 'basin', 1.0, 0, 0.3) ; }
    else if (R.t === 'locker') { line(S, 'locker', 1.25); line(far[S], 'locker', 1.25); if (D > 3) { put('bench', mx, mz - 0.9, 1); put('bench', mx, mz + 0.9, 1); } wall('z0', 'basin', 0.2) || wall('z0', 'basin', -1); wall('z0', 'wc', 1.4) || wall('z0', 'wc', -1.6); }
    else if (R.t === 'server') { line(S, 'rack', 1.0); if (deep(S) > 3) line(far[S], 'rack', 1.0); }
    else if (R.t === 'laundry') { line(S, 'washer', 0.85); line(far[S], 'shelf', 1.15); }
    else if (R.t === 'lab') { line(S, 'microscope', 1.85); line('z1', 'counter', 1.85); put('table', mx, mz); wall(far[S], 'fridge', 0.4) || wall(far[S], 'fridge', -1.2); }
    else if (R.t === 'kitchen') { wall(S, 'stove', 0); wall(S, 'counter', 1.4); wall(S, 'counter', -1.4); wall(turn[S], 'fridge', -len(turn[S]) / 2 + 0.6); wall(turn[S], 'fridge', -len(turn[S]) / 2 + 1.6); wall(turn[S], 'counter', 1.2); wall(far[turn[S]], 'counter', 0) ; put('counter', mx, mz, S[0] === 'x' ? 1 : 0); put('counter', mx + (S[0] === 'x' ? 0.65 : 0), mz + (S[0] === 'x' ? 0 : 0.65), S[0] === 'x' ? 3 : 2); }
    else if (R.t === 'dining' && kind === 'fire') { put('tablelong', mx, mz, 1); }
    else if (['dining', 'cafe'].includes(R.t)) { const nx = Math.max(1, Math.floor((W - 1) / 2.4)), nz = Math.max(1, Math.floor((D - 1) / 2.4)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) put('table', mx + (i - (nx - 1) / 2) * 2.4, mz + (j - (nz - 1) / 2) * 2.4, 0, { chairs: 4 }); if (R.t === 'cafe') wall('x0', 'pharmacy', -2) ; }
    else if (R.t === 'lounge') { wall(S, 'tv', 0); for (const u of [-1.3, 1.3]) { wall(far[S], 'sofa', u, kind === 'fire' ? 0.6 : 0); if (deep(S) > 5) wall(far[S], 'sofa', u, 2.4); } put('table', mx, mz, 0); wall(turn[S], 'plant', 1.6); }
    else if (R.t === 'gym') { for (const u of [-2.6, -1.2, 0.2]) wall('x0', 'treadmill', u, 0.3); wall('z1', 'press', 1.6); wall('z1', 'press', -1.4); wall('x1', 'dumbbells', -2.6); wall('x1', 'dumbbells', 2.4); put('bench', mx, mz + 0.4, 1); wall('z0', 'bulletin', 0); }
    else if (R.t === 'lobby') { wall('x1', 'seats', 0) ; wall('z0', 'reception', -0.4) || wall('x0', 'desk', 0, 0.8, { who: 1 }); wall('x0', 'plant', 0.8); wall('x0', 'bulletin', 0); }
    else if (R.t === 'wait') { for (const u of [-2.4, 0, 2.4]) wall(S, 'seats', u); if (len(S) > 8) for (const u of [-4.6, 4.6]) wall(S, 'seats', u); wall(far[S], 'plant', len(S) / 2 - 0.6); wall(far[S], 'bulletin', 0.6); }
    else if (R.t === 'reception') { put('reception', mx, mz - 1.4, 0); for (const u of [-2.8, 2.8]) wall(u < 0 ? 'x0' : 'x1', 'seats', 0.2); put('plant', R.x0 + 0.5, R.z1 - 0.5); put('plant', R.x1 - 0.5, R.z1 - 0.5); }
    else if (R.t === 'entry') { for (const u of [-1.6, 1.4]) { wall('x0', 'seats', u); wall('x1', 'seats', u); } }
    else if (R.t === 'meet') { put('tablelong', mx, mz, D > W ? 1 : 0); wall('z0', 'board', 0); }
    else if (R.t === 'class') { wall(S, 'board', 0); wall(S, 'lectern', len(S) / 2 - 1, 0.5); const m = Math.floor((deep(S) - 2.4) / 1.05); for (let i = 0; i < m; i++) for (const e of [-1, 1]) { const u = e * Math.min(1.35, len(S) / 4), d = 1.9 + i * 1.05; S[0] === 'z' ? put('pupils', mx + u, S === 'z0' ? R.z0 + d : R.z1 - d, S === 'z0' ? 2 : 0) : put('pupils', S === 'x0' ? R.x0 + d : R.x1 - d, mz + u, S === 'x0' ? 3 : 1); } }
    else if (R.t === 'station') { put('reception', mx, mz, 2); wall('x0', 'shelf', -2.0); wall('x0', 'shelf', 2.0); wall('x1', 'shelf', 0); wall('x1', 'bulletin', 1.6); }
    else if (R.t === 'pharmacy') { put('pharmacy', mx, R.z1 - 3.4, 0, { who: 1 }); for (let z = R.z0 + 1.6; z < R.z1 - 5; z += 1.7) for (const e of [-1, 1]) put('shelf', mx + e * 0.62, z, 0); line('x1', 'shelf', 1.15, 0, 1); wall('x0', 'seats', 5.2); }
    else if (R.t === 'turnout') { line('x0', 'turnout', 1.25); }
    else if (R.t === 'bays') { for (const u of [-8.2, -6.4, 6.8, 8.4]) wall('x1', 'hoses', u); for (const u of [-7.6, -5.8]) wall('x0', 'dumbbells', u) ; wall('x0', 'shelf', 6.4); wall('x0', 'shelf', 7.6); wall('x1', 'bulletin', 1); wall('x1', 'extinguisher', 4); wall('x0', 'extinguisher', -4); }
    else if (R.t === 'hall' && Math.min(W, D) > 1.4) { const s = R.seats ?? (W > D ? 'z1' : 'x1'); if (Math.min(W, D) > 2.2) { line(s, 'seats', 4.6, 0, 1.4); } wall(far[s], 'extinguisher', 0.9); wall(far[s], 'bulletin', -1.5); }
    all.push(...mine);
  }
  return all;
}

// ------------------------------------------------------------------ the two of them
function build(kind, w, d, rooms, doors) {
  const top = TOPS[kind], W = walls(rooms, doors, top), things = furnish(rooms, doors, kind), lamps = rooms.flatMap((r) => { const nx = Math.max(1, Math.round((r.x1 - r.x0) / 6.5)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 6.5)), L = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.push([r5(r.x0 + ((i + 0.5) * (r.x1 - r.x0)) / nx), (r.h ?? top) - 0.12, r5(r.z0 + ((j + 0.5) * (r.z1 - r.z0)) / nz), r.h ? 3.2 : 2.5, false]); return L; });
  const roofs = rooms.map((r) => [r.x0, r.h ?? top, r.z0, r.x1, (r.h ?? top) + 0.3, r.z1]), glass = W.flatMap((q) => q.ops.filter((o) => o.kind === 'window' || o.kind === 'high').map((o) => (q.axis === 'x' ? [q.c - 0.03, o.y0, o.u - o.w / 2, q.c + 0.03, o.y1, o.u + o.w / 2] : [o.u - o.w / 2, o.y0, q.c - 0.03, o.u + o.w / 2, o.y1, q.c + 0.03])));
  const solid = things.filter((t) => SIZE[t.k]).map((t) => [t.bx[0], -0.4, t.bx[1], t.bx[2], SIZE[t.k][1], t.bx[3]]);
  return { kind, w, d, top, rooms, doors, walls: W, things, lamps, roofs, glass, solids: [...W.flatMap(pieces), ...glass, ...roofs, ...solid] };
}
export const FIRE = build('fire', 42, 48, FIRE_ROOMS, FIRE_DOORS), HOSPITAL = build('hospital', 88, 98, HOSPITAL_ROOMS, HOSPITAL_DOORS);
/** Where the engines wait, nose to the street, and where the ambulances do. */
export const BAYS = LANES.map((v) => { const [x] = f(0, v); return { x, z: f(352, 0)[1], yaw: 0 }; }), STANDS = [0, 1, 2].map((i) => ({ x: 33.5 + (i % 2) * 5, z: A(560) + Math.floor(i / 2) * 7.5 + (i % 2) * 1.5, yaw: Math.PI / 2 }));
/** The posts of the round walk are solid too, and so is the rim of the fountain in the garden. */
HOSPITAL.solids.push(...Array.from({ length: COURT.posts }, (_, i) => { const t = ((i + 0.5) / COURT.posts) * Math.PI * 2, x = COURT.x + Math.sin(t) * (COURT.in + 0.25), z = COURT.z + Math.cos(t) * (COURT.in + 0.25); return [x - 0.16, -0.4, z - 0.16, x + 0.16, 3.1, z + 0.16]; }), [33.5 - 11.5 - 3, -0.4, A(430) - 3, 33.5 - 11.5 + 3, 0.55, A(430) + 3]);
export const FOUNTAIN = { x: 22, z: A(430), r: 3 };
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('civic-plan.js')) console.log(JSON.stringify({ fire: { ...FIRE, pieces: FIRE.walls.map(pieces) }, hospital: { ...HOSPITAL, pieces: HOSPITAL.walls.map(pieces) }, BAYS, STANDS, COURT, FOUNTAIN, SIZE }));

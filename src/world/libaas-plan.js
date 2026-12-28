// Libaas, across the lane from Rahim's garage: ordinary clothes, and suits for a man who intends to be taken seriously. Where its room is,
// what stands in it and what it costs. Pure data: no rendering, no DOM.
import { LOTS, groundHeight } from './layout.js';

const lot = LOTS.find((l) => l.wear), HI = Math.max(...[lot.x0, lot.cx, lot.x1].flatMap((x) => [lot.z0, lot.cz, lot.z1].map((z) => groundHeight(x, z)))), Y = HI + 0.15, mid = lot.cz;
export const LIBAAS = { id: 'libaas', name: 'Libaas', lot, y: Y, high: 3.05, top: Y + 3, x0: lot.x0 + 0.42, x1: lot.x0 + 10.6, z0: lot.z0 + 0.42, z1: lot.z1 - 0.42, door: { z0: mid - 1.2, z1: mid + 1.2, h: 2.55 }, panes: [{ z0: lot.z0 + 0.8, z1: mid - 1.65 }, { z0: mid + 1.65, z1: lot.z1 - 0.8 }], seller: { x: lot.x0 + 9.7, z: mid, yaw: -Math.PI / 2 }, counter: { x: lot.x0 + 8.75, z: mid } };
const L = LIBAAS, spot = (i) => ({ x: L.x0 + 1.35 + (i % 5) * 1.72, z: i < 5 ? L.z0 + 0.95 : L.z1 - 0.95, yaw: i < 5 ? 0 : Math.PI });
export const STREET = [['tee', 'White tee and jeans', 150], ['check', 'Checked shirt and chinos', 220], ['denim', 'Denim jacket', 320], ['knit', 'Burgundy sweater', 260], ['linen', 'Blue linen shirt', 280], ['kurta', 'Cream kurta', 300], ['grey', 'Charcoal suit', 900], ['navy', 'Navy suit', 1000], ['ivory', 'Ivory suit', 950], ['black', 'Black dinner suit', 1400]].map(([id, name, price], i) => ({ id, name, price, suit: i > 5, ...spot(i), y: Y }));

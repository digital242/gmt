// The clothes shop on the first avenue of Kharghar: fifteen outfits and five pieces of gear, where each one stands and what it
// costs. Pure data: no rendering, no DOM.
import { ROOMS } from './showroom-plan.js';
import { LIBAAS, STREET } from './libaas-plan.js';

const R = ROOMS.wear, L = [2483.2, 2487.2, 2491], G = [2497.6, 2501.4, 2505.4], at = (i) => (i < 9 ? { x: L[i % 3], z: 54.6 + Math.floor(i / 3) * 3.7, yaw: Math.PI } : { x: G[(i - 9) % 3], z: 54.6 + Math.floor((i - 9) / 3) * 3.7, yaw: Math.PI });
export const LOOKS = [['shadow', 'Shadow Strike', 700], ['raven', 'Midnight Raven', 900], ['stealth', 'Stealth Operator', 1300], ['dragon', 'Dragon’s Wrath', 1900], ['assassin', 'Silent Assassin', 1000], ['lotus', 'Black Lotus', 1400], ['fox', 'Crimson Fox', 1400], ['vanguard', 'Iron Vanguard', 2200], ['wind', 'Wind Walker', 1100], ['hunter', 'Night Hunter', 1800], ['desert', 'Desert Phantom', 900], ['frost', 'Frost Guard', 1300], ['viper', 'Viper’s Claw', 1500], ['omen', 'Omen Seeker', 1200], ['serpent', 'Silver Serpent', 1700]].map(([id, name, price], i) => ({ id, name, price, ...at(i), y: R.y }));
/** Gear goes on over anything. does: what it is good for. */
export const GEAR = [['hood', 'Ninja hood', 300, 'nobody can describe your face, so the police forget a stolen bike sooner'], ['katana', 'Katana set', 1200, 'he draws one when a fight begins, and hits with the flat of it'], ['stars', 'Throwing weapons', 600, 'press X to throw a star. Six of them'], ['armor', 'Armor set', 1500, 'a quarter of every blow stays in the plates'], ['gears', 'Ninja gears', 500, 'pouches: twelve stars instead of six, and your breath comes back sooner']].map(([id, name, price, does], i) => ({ id, name, price, does, x: 2497.4 + i * 2.3, z: 65.4, yaw: Math.PI, y: R.y }));
/** Everything there is to put on, from either shop. */
export const ALL = [...LOOKS, ...STREET], SHOPS = [{ id: 'raat', room: ROOMS.wear, items: [...LOOKS, ...GEAR], who: 'The tailor' }, { id: 'libaas', room: LIBAAS, items: STREET, who: 'Masterji' }];
export const lookOf = (id) => ALL.find((q) => q.id === id), gearOf = (id) => GEAR.find((q) => q.id === id);

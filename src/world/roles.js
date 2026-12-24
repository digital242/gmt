// Who lives here: every kind of person, what they wear and carry, when they are about, and what they say if you stop to talk.
// Pure data and sums: no rendering, no DOM.
import { hash2, smooth } from '../core/math.js';

/** The bodies the crowd is made of. See crowd-view.js. */
export const BODY = { elder: 0, sari: 1, man: 2, granny: 3, kurta: 4, sari2: 5, boy: 6, girl: 7, young: 8, lad: 9 };
export const WHO = ['town_a', 'town_b', 'town_c', 'town_d', 'town_e', 'town_f', 'kabir', 'munni', 'pari', 'kabir_man'];
const B = BODY, SHIRTS = [0xe8eef4, 0xa8c4dc, 0xd8c8a8, 0xc4d8c0, 0xe0b8b0, 0x6a8ab0, 0xb8453a, 0x4a7a6a, 0xd89a3a], DARKS = [0x2a2e38, 0x3a3630, 0x2c3a4a, 0x4a4038, 0x5a5a5e], BRIGHT = [0xe85a4a, 0x3a9ad0, 0xf0c040, 0x4ab87a, 0xd05aa0, 0xf08a3a, 0x7a5ac8];
/**
 * body: which bodies. top, low: colours to choose from, or nothing to keep their own cloth in one of the dyes. hat, hand, back:
 * what goes with them. pose: what they do when they stand still. hold: how they walk with it. from, to: the hours they are
 * about when they are only passing by. n: how common they are in a street. say: what they tell you.
 */
export const ROLES = {
  // the ordinary people of the street
  neighbour: { name: 'A neighbour', body: [B.elder, B.kurta, B.man], n: 9, from: 6, to: 22, say: ['Good to see you walking about, beta.', 'Everything costs more, and nothing works longer.', 'If it rains, I am blaming the radio.'] },
  lady: { name: 'A lady', body: [B.sari, B.sari2], n: 11, from: 6, to: 22, bag: 0.4, say: ['The tomatoes are good today. The price is not.', 'My son drives like you do. That is not praise.', 'Walk on the shady side. You will thank me.'] },
  grandpa: { name: 'An old man', body: [B.elder], n: 4, from: 5, to: 20, hand: 'cane', pace: 0.75, say: ['I have walked this road for sixty years. It has walked back.', 'In my day the sea was closer.', 'Slowly, slowly. Where is it going to run to?'] },
  granny: { name: 'An old lady', body: [B.granny], n: 4, from: 6, to: 20, pace: 0.7, say: ['You are too thin. Everybody is too thin.', 'I had your hair once. Longer.', 'Bless you. Now carry something heavy for someone.'] },
  clerk: { name: 'An office worker', body: [B.man], top: [0xe8eef4, 0xa8c4dc, 0xd8dce4, 0xc8d8c8], low: DARKS, hand: 'case', n: 8, from: 8, to: 20, pace: 1.7, rush: true, say: ['Late. I am late. I have been late since March.', 'Nine to six, they said. Six of which day, they did not say.', 'If my boss asks, the train was slow.'] },
  officer2: { name: 'An office worker', body: [B.young], top: SHIRTS, low: DARKS, hand: 'purse', n: 6, from: 8, to: 20, pace: 1.6, rush: true, say: ['One meeting about the next meeting, and then I am free.', 'The lift is broken again. Eleven floors.', 'Tea first. Then the world.'] },
  student: { name: 'A student', body: [B.lad, B.young], top: BRIGHT, low: [0x3a5070, 0x2c3a4a, 0x5a5a5e], back: 'pack', n: 6, from: 9, to: 22, say: ['Exams next week. I have decided to be calm about it.', 'I study engines. You repair them? Can I watch?', 'The library shuts at eight. So do I.'] },
  boy: { name: 'A schoolboy', body: [B.boy], top: [0xf0f0ec], low: [0x2a3a6a], back: 'satchel', n: 5, from: 7, to: 15, child: true, say: ['We have sports today! Only sports! I did not do the homework.', 'Is that your bike? How fast?', 'My bag is heavier than me. We weighed it.'] },
  girl: { name: 'A schoolgirl', body: [B.girl], top: [0xf0f0ec], low: [0x2a3a6a], back: 'satchel', n: 5, from: 7, to: 15, child: true, say: ['I came first in sums. Ask me one. Ask me a hard one.', 'We are not supposed to talk to strangers. Bye!', 'I am going to be a pilot.'] },
  jogger: { name: 'A runner', body: [B.lad, B.young], top: BRIGHT, low: [0x1a1a22, 0x2c3a4a], n: 3, from: 5, to: 9, pace: 3, say: ['Five more. Then breakfast. Then five more.', 'Cannot. Stop. Talking. Bye.'] },
  tourist: { name: 'A tourist', body: [B.man, B.young, B.lad], top: BRIGHT, low: [0xd8c8a0, 0xb8a888, 0x8a9a7a], hat: 'sunhat', back: 'pack', hand: 'camera', pose: 'photo', n: 2, from: 9, to: 19, say: ['Which way is the sea gate? The map says here. This is a bakery.', 'Everybody has been so kind. And so quick at taxi prices.', 'I have taken four hundred pictures. Of pigeons, mostly.'] },
  shopper: { name: 'A shopper', body: [B.sari, B.sari2, B.young], hand: 'bags', n: 5, from: 10, to: 21, say: ['Two bags out, five bags home. Every time.', 'They said the last price. It was not the last price.'] },
  // the ones who keep the place going
  milkman: { name: 'The milkman', body: [B.man, B.elder], top: [0xf0ece0], low: [0xe4dcc8], hat: 'topi', hand: 'cans', n: 5, from: 4, to: 10, say: ['First the milk, then the sun. That is the right order.', 'Forty houses before seven. Then I sleep like a cow.', 'Water in it? Never. Only the rain, and that is God’s doing.'] },
  paper: { name: 'The paper man', body: [B.lad, B.man], top: [0x7a8a6a, 0x8a6a4a], low: DARKS, hand: 'papers', n: 3, from: 5, to: 9, say: ['Herald! All of yesterday, only slightly late!', 'Good news is on page nine. It is always page nine.'] },
  sweeper: { name: 'A street sweeper', body: [B.man, B.sari], top: [0xf08a28], low: [0x4a5a4a], hat: 'capg', hand: 'broom', pose: 'sweep', n: 3, from: 4, to: 11, say: ['I clean it at five. By nine it is a street again.', 'Look at that. You can see the road. Beautiful.'] },
  postman: { name: 'The postman', body: [B.man], top: [0xb08a50], low: [0xa07c44], hat: 'capk', back: 'satchel', hand: 'papers', n: 2, from: 9, to: 17, say: ['Three letters, two bills, and a dog that knows my name.', 'I know everybody’s address and nobody’s secrets. Officially.'] },
  police: { name: 'A policeman', body: [B.man], top: [0xb8955c], low: [0xa8854e], hat: 'capp', hand: 'stick', n: 3, from: 0, to: 24, say: ['All quiet. I like all quiet.', 'Helmet on, licence in the pocket, and we will stay friends.', 'Night duty next week. The street is a different street then.'] },
  policewoman: { name: 'A policewoman', body: [B.young], top: [0xb8955c], low: [0xa8854e], hat: 'capp', n: 2, from: 0, to: 24, say: ['If somebody troubles you, you come to us. That is the whole idea.', 'I have run down three thieves this month. In these shoes.'] },
  soldier: { name: 'A soldier', body: [B.man, B.lad], top: [0x5c6a3c], low: [0x4e5a34], hat: 'beret', n: 1, from: 6, to: 21, back: 'packo', say: ['Two days’ leave. I am going to sleep for one of them.', 'Up at five, bed at ten. My mother cannot believe it.', 'The base is that way. The gate is where you stop.'] },
  fireman: { name: 'A firefighter', body: [B.man, B.lad], top: [0x24304a], low: [0x24304a], hat: 'fire', n: 1, from: 0, to: 24, say: ['We polish the engine every morning. It is happier.', 'A quiet day is the best day there is.', 'It is nearly always somebody’s stove. Turn off your stove.'] },
  nurse: { name: 'A nurse', body: [B.young, B.sari], top: [0xf2f6f6], low: [0xe8eef0], hat: 'nurse', n: 1, from: 6, to: 22, say: ['Twelve hours. My feet have resigned.', 'Drink water. That is free advice. The rest is at the counter.'] },
  doctor: { name: 'A doctor', body: [B.man, B.young], top: [0xf4f8f8], low: DARKS, hand: 'case', n: 1, from: 7, to: 21, say: ['Those knuckles. Whatever you hit, stop hitting it.', 'I tell them to walk. They come by taxi to tell me that they walk.'] },
  builder: { name: 'A builder', body: [B.man, B.lad], top: [0xe8862a, 0xe0c040], low: [0x4a4a4e, 0x5a4a3a], hat: 'hard', n: 3, from: 7, to: 18, say: ['See that tower? Fourth floor, left window. That one is straight. That is mine.', 'We build them. Others buy them. Pass the tea.'] },
  binman: { name: 'A garbage worker', body: [B.man, B.lad], top: [0x4a8a3a], low: [0x3a4a34], hat: 'capg', hand: 'sack', n: 2, from: 5, to: 13, say: ['If I stay home three days, the whole city knows my name.', 'You would not believe what people throw away. This watch, for one.'] },
  porter: { name: 'A porter', body: [B.man, B.elder], top: [0xc0281e], low: [0xe4dcc8], hat: 'trunk', hold: 'head', n: 0, from: 5, to: 23, say: ['Two bags on the head, one in each hand. It is all in the neck.', 'Platform one! The other platform is a rumour.'] },
  driver: { name: 'A taxi driver', body: [B.man, B.elder], top: [0xb8a070], low: [0x5a5040], hat: 'capk', n: 2, from: 5, to: 24, say: ['Meter is broken. For you, it is working.', 'I know a short way. It is longer, but you see the sea.'] },
  vendor: { name: 'A seller', body: [B.man, B.elder, B.sari2], apron: true, n: 2, from: 7, to: 22, pose: 'sell', say: ['Fresh! This morning fresh! Yesterday also it was fresh!', 'Taste first. Pay later. Pay, though.', 'My father stood on this spot. He was shorter.'] },
  waiter: { name: 'A doorman', body: [B.man, B.kurta], top: [0x7a1c28], low: [0xf0ece0], hat: 'turban', n: 0, from: 6, to: 24, say: ['Welcome to the Samrat. The carpet is new. Please admire the carpet.', 'I have held this door for a king and for a man selling brushes. The man tipped.'] },
  watchman: { name: 'A night watchman', body: [B.man, B.elder], top: [0x3a4458], low: [0x2e3648], hat: 'capn', hand: 'torch', n: 4, from: 21, to: 6, say: ['All is well! That is what I shout. Mostly it is.', 'The dogs and I have an understanding.', 'Everybody else is asleep. You should try it.'] },
  sailor: { name: 'A boatman', body: [B.man, B.elder], top: [0xe8e8e4], low: [0x2a4a6a], hat: 'capn', n: 0, from: 6, to: 20, say: ['Flat water till noon. After that, hold your hat.', 'Round the harbour, twenty rupees. Fish extra.'] },
  fisher: { name: 'A fisherman', body: [B.elder, B.man], top: [0x5a8a9a, 0xb8a888], low: [0x7a5a48], hat: 'basket', hold: 'head', n: 0, from: 4, to: 12, say: ['They were biting at four. At five they went to school.', 'If it smells of fish, it is not fresh. Smell. Nothing!'] },
  cook: { name: 'A cook', body: [B.man, B.lad], top: [0xf4f4f0], low: DARKS, hat: 'chef', n: 1, from: 8, to: 23, say: ['Too much salt is a mistake. Too little is a crime.', 'Two hundred plates a night. I go home and eat toast.'] },
  lawyer: { name: 'A lawyer', body: [B.man, B.young], top: [0x17181c], low: [0x24262c], hand: 'papers', n: 1, from: 9, to: 19, say: ['I could answer that. It would cost you.', 'The case is in its nineteenth year. We are hopeful.'] },
  teacher: { name: 'A teacher', body: [B.sari2, B.man], hand: 'papers', n: 1, from: 7, to: 17, say: ['Forty children. Thirty-nine excuses. One honest one.', 'The one who asks questions, that is the one to watch.'] },
  painter: { name: 'A kite maker', body: [B.elder, B.lad], top: BRIGHT, low: [0xe4dcc8], hand: 'kites', n: 1, from: 9, to: 19, say: ['Paper, bamboo, and patience. The wind does the rest.', 'A boy bought one from me once and never came back for the string. Strange.'] },
  // the ones who look after the quiet places
  priest: { name: 'The temple priest', body: [B.elder], top: [0xf09028], low: [0xf0e8d4], n: 0, from: 4, to: 22, pose: 'greet', say: ['Come in as you are. Go out a little lighter.', 'Ring the bell once. It is not to wake God. It is to wake you.'] },
  imam: { name: 'The imam', body: [B.kurta, B.elder], top: [0xf2f0ea], low: [0xf2f0ea], hat: 'topi', n: 0, from: 4, to: 23, pose: 'greet', say: ['Peace be with you. There is water by the pool, and room inside.', 'The door has no lock. We never found a reason for one.'] },
  father: { name: 'The priest of the church', body: [B.man], top: [0x16161a], low: [0x16161a], n: 0, from: 6, to: 22, pose: 'greet', say: ['Sit wherever you like. Nobody owns a bench here.', 'You do not have to say anything. Quiet counts.'] },
  faithful: { name: 'Somebody at prayer', body: [B.sari, B.granny, B.kurta, B.elder, B.man, B.young], n: 0, from: 5, to: 21, pose: 'kneel', quiet: true, say: ['...'] },
  // the night: grown-ups only
  dancer: { name: 'Somebody dancing', body: [B.lad, B.young, B.man], top: [0xe8407a, 0x3a5aff, 0x1a1a22, 0xf0f0f4, 0x7a3aff, 0x20c0a0, 0xd8a030], low: [0x15151c, 0x24304a, 0x3a3a44], n: 0, from: 20, to: 4, pose: 'dance', say: ['What? WHAT? I cannot hear you!', 'This is my song! They are all my song!', 'My feet hurt. Do not tell my feet.'] },
  guest: { name: 'A guest', body: [B.lad, B.young, B.man], top: [0x2a3a5a, 0xf0f0f4, 0x7a2438, 0x3a5a4a, 0x1a1a22, 0xc8a870], low: DARKS, n: 0, from: 16, to: 4, say: ['Lime soda. I am driving. Somebody has to.', 'I come for the music and stay for the peanuts.', 'He has been telling that story since nine.'] },
  barman: { name: 'The barman', body: [B.man, B.lad], top: [0xf4f4f0], low: [0x15151c], n: 0, from: 12, to: 4, pose: 'sell', say: ['What will it be? The lime soda is on the house if you have a key in your pocket.', 'I listen to four hundred problems a week. I have solved one.', 'Two is plenty. After that I call you a cab.'] },
  bouncer: { name: 'The man at the door', body: [B.man], top: [0x121216], low: [0x121216], n: 0, from: 18, to: 5, tall: 1.08, say: ['Twenty-one and over. You are fine. Your moustache is fine.', 'No trouble inside. I like my evenings boring.'] },
  dj: { name: 'The DJ', body: [B.lad], top: [0x7a3aff], low: [0x15151c], hat: 'capn', n: 0, from: 20, to: 4, pose: 'sell', say: ['Requests? One request: dance.', 'I put a stepwell in that beat. Listen. Hear it drip?'] },
  // on the land
  farmer: { name: 'A farmer', body: [B.elder, B.kurta], top: [0xf0ece0, 0xd8d0b8, 0xb8c8a8], low: [0xe4dcc8], hat: 'turban', hand: 'hoe', n: 0, from: 5, to: 19, pose: 'sweep', say: ['Rain on Tuesday. The ants told me.', 'The city eats three times a day. Ask it who sent the bread.', 'My grandfather dug this channel. I only argue with it.'] },
  farmhand: { name: 'Somebody from the fields', body: [B.sari, B.sari2, B.granny], n: 0, from: 5, to: 19, say: ['One row, then tea. One more row, then more tea.', 'Mind the mustard! Walk between the rows, not on them.', 'You have city shoes. The mud will like those.'] },
  herdsman: { name: 'A herdsman', body: [B.elder, B.man], top: [0xe8d8b0, 0xa8683a], low: [0xe4dcc8], hat: 'turban', hand: 'stick', n: 0, from: 4, to: 20, say: ['That one is Lakshmi. She does not move for anybody. Drive round.', 'Horses? Take one, bring it back, and let him drink.', 'Count them for me. My eyes stop at eleven.'] },
  // at the water
  guard: { name: 'A lifeguard', body: [B.lad], top: [0xe8402a], low: [0xf0c030], hat: 'capg', n: 0, from: 7, to: 19, say: ['Up to the waist, no further. The current here has opinions.', 'I pulled out a man last week. He was looking for his slipper.'] },
};
for (const [id, r] of Object.entries(ROLES)) r.id = id;
export const KIDS = new Set([B.boy, B.girl]);
/** The hour, 0 to 24, from the one number the sky keeps. */
export const hourOf = (t) => (6 + (((t % 2) + 2) % 2) * 12) % 24;
export const about = (from, to, h) => (from <= to ? h >= from && h < to : h >= from || h < to);
const BUSY = [[0, 0.16], [3, 0.1], [5, 0.3], [7, 0.8], [9, 1], [13, 0.9], [16, 1], [19.5, 1], [21, 0.66], [22.5, 0.36], [24, 0.16]];
/** How full the streets are at this hour, compared with the fullest. */
export function pulse(h) { for (let i = 1; i < BUSY.length; i++) if (h <= BUSY[i][0]) { const [a, x] = BUSY[i - 1], [b, y] = BUSY[i]; return x + ((y - x) * (h - a)) / (b - a); } return BUSY[0][1]; }
/** How many of each there are in a street at this hour. More at the edges of a day for those who hurry to work and home again. */
export function mix(h, wet = 0) { const out = []; let sum = 0; for (const r of Object.values(ROLES)) { if (!r.n || !about(r.from, r.to, h)) continue; let w = r.n; if (r.rush) w *= 1 + 1.6 * (smooth(7, 8.5, h) * smooth(10.5, 9.5, h) + smooth(17, 18, h) * smooth(20, 19, h)); if (r.child) w *= 0.5 + 1.6 * (smooth(7, 7.6, h) * smooth(9, 8.4, h) + smooth(13, 13.8, h) * smooth(15, 14.6, h)); if (r.id === 'milkman') w *= smooth(10, 7, h) * 2 + 0.3; if (r.id === 'watchman') w *= 1.5; if (wet > 0.4 && ['tourist', 'jogger', 'grandpa', 'granny', 'painter'].includes(r.id)) w *= 0.2; sum += w; out.push([r, sum]); } return { list: out, sum }; }
const HATS = { sunhat: 1 };
/** One person of this kind, dressed. rnd: 0..1 on demand. */
export function dress(role, rnd) {
  const pick = (L) => (L ? L[Math.floor(rnd() * L.length)] : null), kind = pick(role.body), own = kind !== B.man && kind !== B.lad && kind !== B.young && kind !== B.boy && kind !== B.girl; const top = pick(role.top) ?? (own ? null : pick(KIDS.has(kind) ? BRIGHT : SHIRTS)), low = pick(role.low) ?? (own ? null : pick(DARKS));
  return { role: role.id, kind, top: top ?? null, low: low ?? null, hat: role.hat ?? (kind === B.elder || kind === B.kurta ? null : null), hand: role.hand ?? (role.bag && rnd() < role.bag ? 'purse' : null), back: role.back ?? null, pose: role.pose ?? null, hold: role.hold ?? null, dye: own ? Math.floor(rnd() * 9) : 0 };
}
void HATS;
/** Somebody in particular, always the same one for the same place. */
export const known = (role, seed) => { let i = 0; return dress(role, () => hash2(seed, ++i, 409)); };

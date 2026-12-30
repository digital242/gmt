"""How a face moves, taken from Google's GNM head model (Apache 2.0, github.com/google/gnm) and baked into one small file for every head in the game.
Usage: python scripts/blender/face_moves.py gnm_head.npz expression_decoder_model.npz   (both from the GNM release) -> public/models/faces.bin
The file: a JSON header of fixed length, then points of the model's face (place, which way they look, how far each expression takes them),
then its teeth, gums and tongue, thinned out in Blender, with the same movements."""
import sys, os, json, numpy as np, bpy
Z = np.load(sys.argv[1], allow_pickle=False); D = np.load(sys.argv[2], allow_pickle=False); V, B, T = Z['template_vertex_positions'], Z['expression_basis'], Z['triangles']
G = {str(n): Z['vertex_groups'][i] > .5 for i, n in enumerate(Z['vertex_group_names'])}; NAMES = [str(n) for n in Z['expression_names']]
KINDS = ['surprise', 'disgust', 'suck', 'compress', 'stretch', 'happy', 'squint', 'platysma', 'blow', 'funnel', 'smilewide', 'cornersdown', 'pucker', 'winkL', 'winkR', 'mouthL', 'mouthR', 'lipsin', 'snarl', 'tongue']
def said(name):
    """What the model's own decoder makes of a word: the middle of all the faces it would draw for it."""
    x = np.concatenate([np.zeros(int(D['latent_dim'])), np.eye(20)[KINDS.index(name)]]).astype('f4')
    for i in range(5):
        x = x @ D[f'kernel_{i}'] + D[f'bias_{i}']
        if str(D['activations'][i]) == 'relu': x = np.maximum(x, 0)
    return x
E = np.array(['eye_region' in n for n in NAMES]); eyes = lambda n: np.where(E, said(n), 0); mouth = lambda n: np.where(E, 0, said(n))
MOVES = dict(blink=eyes('winkL') + eyes('winkR'), up=eyes('surprise') * 1.5 + eyes('stretch') * .4, down=(eyes('snarl') + eyes('disgust')) * .9, squint=eyes('squint'), smile=mouth('happy'), grin=mouth('smilewide'), sad=mouth('cornersdown') * 1.3, snarl=mouth('snarl'), aa=mouth('stretch'), oh=mouth('funnel'), oo=mouth('pucker'), ee=mouth('platysma') * .8, mm=mouth('lipsin') * .5)
M = np.stack([np.tensordot(w, B, 1) for w in MOVES.values()], 1)                                     # points, expressions, 3
def normals(V, F):
    n = np.zeros_like(V); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(n, F[:, i], f) for i in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
N = normals(V, T); e = V[G['left_eye']]; up, lo = V[G['upper_lip']], V[G['lower_lip']]; mid = lambda p: p[np.abs(p[:, 0]) < .004]; ex, ey, ez = np.abs(e.mean(0)[0]), e.mean(0)[1], e.mean(0)[2]; R = np.ptp(e[:, 1]) / 2
S = V[G['skin_exterior']]; k = (np.abs(np.abs(S[:, 0]) - ex) < .22 * ex) & (np.abs(S[:, 1] - ey) < .6 * ex) & (S[:, 2] > ez + .55 * R); y = S[k][:, 1]; lid = [float(y[y > ey - .02 * ex].min() - ey), float(y[y < ey].max() - ey)]
MARKS = dict(ex=float(ex), ey=float(ey), ez=float(ez), my=float((mid(up)[:, 1].min() + mid(lo)[:, 1].max()) / 2), mz=float(max(mid(up)[:, 2].max(), mid(lo)[:, 2].max())), R=float(R), lid=lid)
# points: thick round the lips and the lids, thin elsewhere
c = np.where(G['skin_exterior'] & (V[:, 2] > .0) & (V[:, 1] > .165))[0]; rng = np.random.default_rng(3); fine = (np.hypot(V[c, 0] / 1.5, V[c, 1] - MARKS['my']) < .021) | (np.hypot(np.abs(V[c, 0]) - ex, (V[c, 1] - ey) * 1.4) < .02); keep = []; cell = {}
for i in c[np.argsort(~fine)]:
    r = .0011 if fine[np.searchsorted(c, i)] else .0042; q = tuple((V[i] / r).astype(int)) + tuple(np.round(N[i]).astype(int))
    if q not in cell: cell[q] = 1; keep.append(i)
P = np.array(keep)
# teeth, gums and tongue
def thin(mask, faces, colour):
    F = T[np.all(mask[T], 1)]; u, inv = np.unique(F, return_inverse=True); me = bpy.data.meshes.new('m'); me.from_pydata(V[u].tolist(), [], inv.reshape(-1, 3).tolist()); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces / len(F)); q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q.calc_loop_triangles(); v = np.array([x.co[:] for x in q.vertices], 'f4'); f = np.array([t.vertices[:] for t in q.loop_triangles], 'i4'); near = np.array([u[np.argmin(((V[u] - x) ** 2).sum(1))] for x in v]); return v, f, M[near], np.tile(np.array(colour, 'f4'), (len(v), 1)), normals(v, f)
L = []; 
for side in ('upper', 'lower'):
    g = G[f'{side}_teeth_and_gums']; L += [thin(g & ~G['gums'], 620, (.80, .74, .62)), thin(g & G['gums'], 260, (.30, .07, .06))]
L.append(thin(G['tongue'], 260, (.36, .09, .08))); tv, tf, tm, tc, tn = [], [], [], [], []; n = 0
for v, f, m, col, nn in L: tv.append(v); tf.append(f + n); tm.append(m); tc.append(col); tn.append(nn); n += len(v)
tv, tf, tm, tc, tn = map(np.concatenate, (tv, tf, tm, tc, tn))
span = [float(max(np.abs(M[P, i]).max(), np.abs(tm[:, i]).max())) for i in range(len(MOVES))]; pack = lambda m: np.round(m / np.array(span)[None, :, None] * 127).astype('i1'); LO, HI = -.2, .45; place = lambda v: np.round((v - LO) / (HI - LO) * 65535).astype('<u2')
parts = [place(V[P]), place(tv), tf.astype('<u2'), np.round(N[P] * 127).astype('i1'), pack(M[P]), np.round(tn * 127).astype('i1'), pack(tm), np.round(tc * 255).astype('u1')]
head = json.dumps(dict(moves=list(MOVES), span=span, marks=MARKS, lo=LO, hi=HI, points=len(P), teeth=len(tv), faces=len(tf), note='Movements, teeth and tongue derived from GNM Head v4.0, Copyright Google LLC, Apache License 2.0')).encode().ljust(1536)
assert len(head) == 1536; open('public/models/faces.bin', 'wb').write(head + b''.join(p.tobytes() for p in parts)); print(len(P), 'points', len(tv), len(tf), 'teeth', os.path.getsize('public/models/faces.bin') // 1024, 'KB', MARKS)

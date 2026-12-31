"""The tailor. The clothes that scripts/build-cast.mjs cuts lie on a body like paint; here they are made of cloth. The body stands as it stands in the
game, every garment is cut a little too large, falls, folds and settles on it (Blender's cloth), gets edges with a thickness, zips, pockets and seams,
and goes back on the bones.
Usage: python scripts/blender/tailor.py WORK NAME IN.glb OUT.glb      WORK/NAME.json: the whole body (DUMP=WORK node scripts/build-cast.mjs NAME)
                                                                      WORK/NAME.pose.json: how each bone stands"""
import bpy, sys, json, struct, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
WORK, NAME, IN, OUT = sys.argv[1:5]; WHO = NAME.replace('_fit', '').replace('_buff', ''); rng = np.random.default_rng(4)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
# ---- the file as it came
raw = open(IN, 'rb').read(); n0 = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + n0]); BIN = raw[28 + n0:]
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; K = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
def get(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t, k = T[a['componentType']], K[a['type']]; s = v.get('byteStride') or t().nbytes * k; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.ndarray((a['count'], k), t, BIN, o, (s, t().nbytes)).copy()
prims = J['meshes'][0]['primitives']; joints = [J['nodes'][i]['name'] for i in J['skins'][0]['joints']]; body = json.load(open(f'{WORK}/{NAME}.json')); pose = json.load(open(f'{WORK}/{NAME}.pose.json')); M = np.array([np.array(pose[n]).reshape(4, 4).T for n in joints]); L = body['t']; H = L['H']
class Cloth:
    def __init__(s, k):
        p = prims[k]; a = p['attributes']; s.k = k; s.mat = J['materials'][p['material']]['name']; s.P = get(a['POSITION']).astype(float); s.C = get(a['COLOR_0'])[:, :3] / 65535.; s.UV = get(a['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in a else np.zeros((len(s.P), 2)); s.F = get(p['indices']).reshape(-1, 3).astype(int); j, w = get(a['JOINTS_0']), get(a['WEIGHTS_0']) / 255.; s.W = np.zeros((len(s.P), len(joints))); [np.add.at(s.W, (np.arange(len(s.P)), j[:, q]), w[:, q]) for q in range(4)]
    def tight(s): u, inv = np.unique(s.F, return_inverse=True); s.F = inv.reshape(-1, 3); s.P, s.C, s.UV, s.W = s.P[u], s.C[u], s.UV[u], s.W[u]
    def join(s, reach=0.0045):
        """Pieces that lie edge to edge become one piece of cloth."""
        n = len(s.first); par = np.arange(n)
        for _ in range(300):
            q = par.copy(); [np.minimum.at(q, s.f[:, a], par[s.f[:, b]]) for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))]
            if (q == par).all(): break
            par = q
        P = s.P[s.first]; big = np.bincount(par).argmax(); main = np.where(par == big)[0]; to = np.arange(n)
        for i in np.where(par != big)[0]:
            d = ((P[main] - P[i]) ** 2).sum(1); j = d.argmin()
            if d[j] < reach ** 2: to[i] = main[j]
        s.of = to[s.of]; u, inv = np.unique(s.of, return_inverse=True); s.first = np.array([s.first[k] for k in u]); s.of = inv.ravel(); f = s.of[s.F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); s.F = s.F[ok]; s.f = f[ok]
    def finer(s):
        """Every triangle becomes four."""
        E = np.sort(np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.reshape(3, -1) + len(s.P); half = lambda A: np.concatenate([A, (A[u[:, 0]] + A[u[:, 1]]) / 2]); s.P, s.C, s.UV, s.W = map(half, (s.P, s.C, s.UV, s.W)); a, b, c = s.F.T; x, y, z = inv; s.F = np.concatenate([np.stack(q, 1) for q in ((a, x, z), (x, b, y), (z, y, c), (x, y, z))])
    def weld(s, fine=5000): q = np.round(s.P * fine).astype(int); _, s.first, s.of = np.unique(q, axis=0, return_index=True, return_inverse=True); s.of = s.of.ravel(); f = s.of[s.F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); s.F = s.F[ok]; s.f = f[ok]
def skin(P, W): A = np.einsum('ij,jkl->ikl', W, M); return np.einsum('ikl,il->ik', A[:, :3, :3], P) + A[:, :3, 3]
def unskin(X, W): A = np.einsum('ij,jkl->ikl', W, M); return np.einsum('ikl,il->ik', np.linalg.inv(A[:, :3, :3]), X - A[:, :3, 3])
def unturn(N, W): A = np.einsum('ij,jkl->ikl', W, M)[:, :3, :3]; v = np.einsum('ikl,ik->il', A, N); return v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-12)
def normals(P, F): n = np.zeros_like(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(n, F[:, i], f) for i in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def near(F, n):
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); return np.concatenate([E, E[:, ::-1]])
def smooth(X, E, k, keep=None, times=1):
    d = np.bincount(E[:, 0], minlength=len(X))[:, None]
    for _ in range(times): a = np.zeros_like(X); np.add.at(a, E[:, 0], X[E[:, 1]]); Y = X + (a / np.maximum(1, d) - X) * k; X = Y if keep is None else np.where(keep[:, None], X, Y)
    return X
up = lambda P: [(x, -z, y) for x, y, z in P]; down = lambda A: np.stack([A[:, 0], A[:, 2], -A[:, 1]], 1)
def obj(name, P, F): me = bpy.data.meshes.new(name); me.from_pydata(up(P), [], [tuple(map(int, f)) for f in F]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
# ---- the body, standing
bpy.ops.wm.read_factory_settings(use_empty=True); BP = np.array(body['P']); BW = np.zeros((len(BP), len(joints)))
for i, l in enumerate(body['W']):
    for j, w in l: BW[i, j] += w
BW /= np.maximum(1e-9, BW.sum(1, keepdims=True)); used = np.unique([i for f in body['F'] for i in f]); at = -np.ones(len(BP), int); at[used] = np.arange(len(used)); BX = skin(BP, BW)[used]; flesh = obj('body', BX, [[at[i] for i in f] for f in body['F'] if BW[f][:, [joints.index(n) for n in ('handL', 'fingersL', 'handR', 'fingersR')]].sum(1).min() < 0.5])          # hands would catch in the coat
def solid(o, d=0.003): bpy.context.view_layer.objects.active = o; m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = d; o.collision.thickness_inner = 0.02; o.collision.cloth_friction = 8; return o
solid(flesh)
def settle(c, big, stiff, pin, frames=46, name='x', weight=0.3, air=1.0):
    """Lay a garment on the body and let it fall. big: how much too large it is cut."""
    W = c.W[c.first]; bind = c.P[c.first]; X = skin(bind, W); X = X + normals(X, c.f) * ((0.03 * sm(0.24, 0.1, X[:, 1])) if name == 'trousers' and SHOE else 0 * X[:, 1])[:, None]; Ec = near(c.f, len(X))
    for _ in range(6):                                                # clear of everything under it before it falls
        for tr_ in under_:
            for i, x in enumerate(X):
                q_, n_, _i, d_ = tr_.find_nearest(Vector(x), 0.05)
                if q_ is not None:
                    e_ = (x - np.array(q_)) @ np.array(n_)
                    if e_ < 0.007: X[i] = x + np.array(n_) * (0.0085 - e_)
        X = smooth(X, Ec, 0.25)
    o = obj(name, X, c.f); o.shape_key_add(name='Basis'); r = o.shape_key_add(name='cut'); r.data.foreach_set('co', np.array(up(bind)).ravel()); r.value = 0; g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(v), 'REPLACE') for i, v in enumerate(pin(bind, W)) if v > 0]
    m = o.modifiers.new('cloth', 'CLOTH'); q = m.settings; q.quality = 7; q.mass = weight; q.air_damping = air; q.tension_stiffness = q.compression_stiffness = stiff[0]; q.shear_stiffness = stiff[0] * 0.4; q.bending_stiffness = stiff[1]; q.tension_damping = q.compression_damping = 8; q.bending_damping = 0.6; q.vertex_group_mass = 'pin'; q.pin_stiffness = 1.0; q.shrink_min = -big; q.shrink_max = -big; q.rest_shape_key = r; k = m.collision_settings; k.distance_min = 0.003; k.collision_quality = 4; k.use_self_collision = True; k.self_distance_min = 0.0025; m.point_cache.frame_end = frames; sc = bpy.context.scene; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); A = np.empty(len(X) * 3); e.vertices.foreach_get('co', A); Y = down(A.reshape(-1, 3)); bad = ~np.isfinite(Y).all(1) | (np.linalg.norm(Y - X, axis=1) > 0.2); Y[bad] = X[bad]; E = near(c.f, len(X)); D_ = Y - X
    for _ in range(40 if bad.any() else 0): D_ = np.where(bad[:, None], smooth(D_, E, 1.0), D_)
    Y = X + D_; print(name, len(X), 'points', 'moved', round(float(np.linalg.norm(Y - X, axis=1).mean() * 1000), 1), 'mm', int(bad.sum()), 'lost', flush=True); bpy.data.objects.remove(o); return Y
# ---- what each of them wears, from the skin outwards: which part of the file, how it is cut, how it hangs
hold = lambda lo, k=1.0: (lambda P, W: np.where(P[:, 1] > lo, k, 0.0)); arm = [joints.index(n) for n in ('upperArmL', 'foreArmL', 'handL', 'fingersL', 'upperArmR', 'foreArmR', 'handR', 'fingersR')]
def sleeves(lo, k): return lambda P, W: np.where((P[:, 1] > lo) & (W[:, arm].sum(1) < 0.2), k, 0.0)
PIC = lambda k: (lambda t: J['images'][J['textures'][t['index']]['source']].get('name', '') if t else '')(J['materials'][prims[k]['material']].get('pbrMetallicRoughness', {}).get('baseColorTexture')); at_j = lambda *n: [i for i, q in enumerate(joints) if q.startswith(n)]
def pieces():
    """Look at everything somebody wears and say what it is."""
    out = []
    for k, p in enumerate(prims):
        m = J['materials'][p['material']]['name']
        if m not in ('cloth', 'leather'): continue
        c = Cloth(k); c.weld(); n = len(c.first); par = np.arange(n)
        for _ in range(400):
            q = par.copy(); [np.minimum.at(q, c.f[:, a], par[c.f[:, b]]) for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))]
            q = q[q]
            if (q == par).all(): break
            par = q
        P, W = c.P[c.first], c.W[c.first]; groups = {}
        for g in np.unique(par[c.f[:, 0]]):
            v = par == g; w = W[v].mean(0); lo, hi = P[v, 1].min(), P[v, 1].max(); A, G, T = w[arm].sum(), w[at_j('thigh', 'shin')].sum(), w[at_j('foot')].sum()
            kind = 'shoe' if T > 0.3 and hi < 0.5 else 'band' if hi - lo < 0.13 and A < 0.1 else ('skirt' if (v & (np.abs(P[:, 1] - L['knee'] - 0.08) < 0.05) & (np.abs(P[:, 0]) < 0.02)).any() else 'trousers') if A < 0.02 and G > 0.3 and hi < L['waist'] + 0.12 else 'gown' if lo < L['hip'] - 0.12 and hi > L['waist'] + 0.1 else 'top' if hi > L['chest'] else 'trousers' if G > 0.3 else 'band'; groups.setdefault(kind, []).append(g)
        for kind, gs in groups.items():
            v = np.isin(par, gs); X = P[v]; d = np.median([near_body(x) for x in X[:: max(1, len(X) // 150)]]); out.append(dict(k=k, kind=kind, faces=v[c.f[:, 0]], lo=X[:, 1].min(), hi=X[:, 1].max(), off=float(d), leather=m == 'leather', pic=PIC(k), many=len(gs)))
    return out
_bt = BVHTree.FromPolygons([tuple(p) for p in BP], [tuple(f) for f in body['F']]); near_body = lambda x: _bt.find_nearest(Vector(x))[3]
LIST = pieces(); belt = any(q['kind'] == 'band' for q in LIST); SUIT = NAME.startswith(('suit_', 'kesari', 'rich_')) and any(q['kind'] == 'top' and not q['leather'] for q in LIST)
def is_open(q):
    c = Cloth(q['k']); c.weld(); f = c.f[q['faces']]; E = {(a, b) for t in f for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; P = c.P[c.first]; e = [a for a, b in E if (b, a) not in E]; return bool(e) and ((np.abs(P[e, 1] - (L['chest'] + 0.03)) < 0.05) & (np.abs(P[e, 0]) < 0.13) & (P[e, 2] > 0.02)).sum() > 4
WEAR = []; tr = next((q for q in LIST if q['kind'] == 'trousers'), None)
for q in sorted((q for q in LIST if q['kind'] in ('trousers', 'skirt', 'top', 'gown')), key=lambda q: (q['kind'] != 'trousers', q['off'])):
    hi, lo = q['hi'], q['lo']; tops = sorted((z for z in LIST if z['kind'] == 'top'), key=lambda z: z['off']); opened = q['kind'] == 'top' and ((len(tops) > 1 and q is tops[-1] and (q['leather'] or is_open(q))) or (len(tops) == 1 and q['leather']))
    if q['kind'] == 'trousers': WEAR.append((q, 'trousers', 0.03 if WHO == 'raghu' else 0.045 if WHO == 'veer' else 0.032, (9, 0.9) if 'denim' in q['pic'] else (8, 0.5), (lambda hi, b: lambda P, W: np.where((P[:, 1] > hi - 0.016) | (P[:, 1] < b), 1.0, 0.0))(hi, next((z['hi'] + 0.01 for z in LIST if z['kind'] == 'shoe' and z['hi'] > 0.3), 0))))
    elif q['kind'] == 'skirt': WEAR.append((q, 'skirt', 0.03, (7, 0.4), hold(hi - 0.02)))
    elif q['kind'] == 'gown': WEAR.append((q, 'gown', 0.03, (7, 0.35), (lambda hi: lambda P, W: np.maximum(np.where((P[:, 1] > hi - 0.05) & (W[:, arm].sum(1) < 0.25), 0.9, 0), np.where(np.abs(P[:, 1] - L['waist']) < 0.022, 0.75 if WHO == 'rane' or NAME.startswith(('rich_', 'town_b', 'town_d', 'moti', 'mother', 'asha')) else 0, 0)))(hi)))
    elif opened: WEAR.append((q, 'jacket', 0.03 if q['leather'] else 0.022, (22, 7.0) if q['leather'] else (18, 5.0), sleeves(hi - 0.06, 0.85)))
    else: tuck = belt and tr and lo > L['hip'] - 0.02 and WHO not in ('raghu',); WEAR.append((q, 'shirt', 0.07 if WHO == 'raghu' else 0.045, (6, 0.18), (lambda hi, lo, tuck: lambda P, W: np.maximum(sleeves(hi - 0.03, 0.9)(P, W), np.where((P[:, 1] < lo + 0.05) & (W[:, arm].sum(1) < 0.2), 0.95, 0.0) if tuck else 0))(hi, lo, tuck)))
print(NAME, [(q[1], q[0]['k'], round(q[0]['off'] * 1000), q[0]['many']) for q in WEAR], 'suit' if SUIT else '', flush=True)
def mine(c, q): d = Cloth(q['k']); d.weld(); q3 = np.round(c.P * 5000).astype(int); f = d.of[c.F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); m = np.zeros(len(c.F), bool); m[np.where(ok)[0][q['faces']]] = True; return m
done = {}; layers = []; under_ = []; sh = next((q for q in LIST if q['kind'] == 'shoe'), None); SHOE = None if sh is None or sh['hi'] > 0.3 or not sh['faces'].all() else (sh['k'], {'veer': 'boot', 'raghu': 'trainer', 'anaya': 'trainer'}.get(WHO, 'boot' if sh['hi'] > 0.12 else 'low')); FT = {}; FX = {}
# ---- shoes: a last, an upper drawn over it, a sole with a heel, a tongue and laces
def shoes(kind):
    boot = kind != 'trainer'; low = kind == 'low'; V, Nn, Wt, C, F = [], [], [], [], []; tone = dict(up=(0.085, 0.036, 0.016), sole=(0.012, 0.009, 0.007), mid=(0.05, 0.022, 0.011), lace=(0.03, 0.015, 0.008), trim=(0.05, 0.02, 0.01)) if boot else dict(up=(0.80, 0.78, 0.72), sole=(0.55, 0.43, 0.27), mid=(0.86, 0.85, 0.8), lace=(0.9, 0.9, 0.88), trim=(0.03, 0.12, 0.07))
    if WHO not in ('veer', 'raghu'):                                  # the colours they have always had
        c0 = Cloth(SHOE[0]); hi_ = (c0.P[:, 1] > 0.026) & (c0.P[:, 1] < max(0.034, c0.P[:, 1].max() * 0.6)); u0 = np.median(c0.C[hi_], 0); s0 = np.median(c0.C[c0.P[:, 1] < 0.02], 0) if (c0.P[:, 1] < 0.02).any() else u0 * 0.4; tone = dict(up=tuple(u0), sole=tuple(s0), mid=tuple(s0 * 0.8 + u0 * 0.2), lace=tuple(u0 * 0.45), trim=tuple(u0 * 0.7))
    def add(P, faces, col, j): base = sum(len(v) for v in V); P = np.array(P); f = np.array(faces); V.append(P); Nn.append(normals(P, f)); w = np.zeros((len(P), len(joints))); w[:, j] = 1; Wt.append(w); C.append(np.broadcast_to(np.array(col, float), (len(P), 3)).copy() if np.ndim(col) == 1 else np.array(col)); F.append(f + base)
    grid = lambda m, n, wrap: [t for i in range(m - 1) for j in range(n if wrap else n - 1) for t in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))]
    for q, name in ((1, 'footL'), (-1, 'footR')):
        jn = joints.index(name); foot = BX[(BW[used][:, jn] > 0.6)]; flat = foot[foot[:, 1] < foot[:, 1].min() + 0.05][:, [0, 2]]; c = flat.mean(0); u = np.linalg.svd(flat - c, full_matrices=False)[2][0]; u = u * np.sign(u[1]); r = np.array([u[1], -u[0]]); a = (flat - c) @ u; b = (flat - c) @ r; l0, l1 = a.min() - 0.013, a.max() + 0.02; LL = l1 - l0; hw = np.ptp(b) / 2 + 0.006; bc = (b.max() + b.min()) / 2; Y0 = 0.0
        at_ = lambda t, v, y: np.array([c[0] + u[0] * (l0 + t * LL) + r[0] * (v + bc), Y0 + y, c[1] + u[1] * (l0 + t * LL) + r[1] * (v + bc)])
        ip = lambda t, X_, Y_: float(np.interp(t, X_, Y_)); half = lambda t: hw * ip(t, [0, 0.03, 0.1, 0.22, 0.42, 0.62, 0.74, 0.86, 0.94, 0.98, 1], [0.12, 0.42, 0.66, 0.74, 0.78, 0.96, 1.0, 0.86, 0.6, 0.36, 0.08]); mid_ = lambda t: -q * hw * 0.12 * math.sin(math.pi * t) + q * hw * 0.10 * t
        hs = 0.018 if low else 0.026 if boot else 0.03; top = lambda t: ip(t, [0, 0.04, 0.12, 0.3, 0.42, 0.55, 0.68, 0.8, 0.92, 1], [0.05, 0.10, 0.125, 0.128, 0.112, 0.085, 0.064, 0.052, 0.043, 0.014] if boot and not low else [0.04, 0.066, 0.072, 0.06, 0.05, 0.05, 0.05, 0.046, 0.04, 0.012] if low else [0.045, 0.082, 0.09, 0.088, 0.09, 0.078, 0.062, 0.05, 0.043, 0.014]); m, n = 34, 22; P = []; col = []
        for i in range(m):
            t = i / (m - 1); h = top(t); w = half(t)
            for k in range(n): th = math.pi * k / (n - 1); cs, sn = math.cos(th), math.sin(th); v = w * np.sign(cs) * abs(cs) ** (0.62 if t > 0.5 else 0.5); y = hs - 0.004 + h * sn ** (0.75 if t > 0.5 else 0.85); P.append(at_(t, v + mid_(t), y)); cap = t > 0.83 or t < 0.13; edge = abs(t - 0.83) < 0.012 or abs(t - 0.13) < 0.012; col.append(np.array(tone['up']) * (0.55 if edge else 0.88 if cap else 1) if not (not boot and 0.3 < t < 0.62 and 0.12 < sn < 0.55 and (t * 9) % 1 < 0.4) else tone['trim'])
        add(P, grid(m, n, False), col, jn); ring = lambda k, y, grow: [at_(t, s_ * (half(t) * grow + 0.002) + mid_(t), y) for t, s_ in [(i / 29, 1) for i in range(30)] + [(1 - i / 29, -1) for i in range(30)]]
        lev = [(0.0, 1.0), (0.006, 1.05), (hs * 0.55, 1.06), (hs * 0.6, 1.03), (hs, 1.05), (hs + 0.004, 1.02), (hs + 0.004, 0.9)]; S_ = [p for y, g in lev for p in ring(0, y, g)]
        if boot: S_ = [p if not (0.42 < i % 60 / 29 < 0.6 or 0.42 < (59 - i % 60) / 29 < 0.6) or i >= 180 else p + np.array([0, 0.012, 0]) for i, p in enumerate(S_)]
        cs_ = [np.array(tone['sole'] if i < 120 else tone['mid']) * (0.7 if 120 <= i < 180 or i >= 360 else 1) for i in range(len(S_))]; add(S_, grid(len(lev), 60, True), cs_, jn)
        for k in range(0 if low else 6 if boot else 5):                              # laces, from side to side and crossing
            t0 = 0.44 + k * 0.045
            for d in (1, -1):
                pts = []
                for i in range(9): e = i / 8 * 2 - 1; t = t0 + d * e * 0.02; w = half(t); x = e * w * 0.42; sn = max(0, 1 - (abs(x) / w) ** (1 / 0.62) ** 1) ** 0.5; pts.append(at_(t, x + mid_(t), hs - 0.004 + top(t) * sn ** 0.75 + 0.0025))
                pts = np.array(pts); Pp = []
                for i, p in enumerate(pts):
                    tg = pts[min(8, i + 1)] - pts[max(0, i - 1)]; tg /= np.linalg.norm(tg); o = np.cross([0, 1, 0], tg); o /= np.linalg.norm(o); up_ = np.cross(tg, o); Pp += [p + (o * math.cos(g) * 0.0026 + up_ * math.sin(g) * 0.0015) for g in np.arange(6) / 6 * 2 * math.pi]
                add(Pp, grid(9, 6, True), tone['lace'], jn)
        FT[q] = (c, u, r)
    V, Nn, Wt, C, F = map(np.concatenate, (V, Nn, Wt, C, F)); cen = np.where(V[:, :1] > 0, 1, -1) ; out = V.copy()
    for q in (1, -1): sel = V[:, 0] * q > 0; out[sel] -= np.array([V[sel, 0].mean(), 0.03, V[sel, 2].mean()])
    flip = (Nn * out).sum(1) < 0; fl = flip[F].sum(1) > 1; F[fl] = F[fl][:, ::-1]; Nn[flip] *= -1; return V, Nn, Wt, C, V[:, [0, 2]] * 7 + V[:, [1, 1]] * 5, F
if SHOE: FX = shoes(SHOE[1]); solid(obj('worn shoes', FX[0], FX[5]), 0.003)
for q, kind, big, stiff, pin in WEAR:
    c = Cloth(q['k']); c.F = c.F[q['faces_raw']] if 'faces_raw' in q else c.F[mine(c, q)]; c.tight(); c.kind = kind; c.pic = q['pic']; c.leather = q['leather']; c.prim = q['k']; c.kind_of = q; k = (q['k'], kind); c.finer(); c.weld(450 if kind == 'shirt' and WHO == 'veer' else 5000);
    if q['many'] > 1 and kind == 'shirt': c.join()
    E = near(c.f, len(c.first)); W0 = c.W[c.first]; c.P = c.P[c.first][c.of]
    c.W = smooth(W0, E, 0.6, times=3)[c.of]; Y = settle(c, big, stiff, pin, name=kind); Y = smooth(Y, E, 0.35, times=1)
    if kind == 'shirt' and belt and WHO != 'raghu': Y[:, 1] -= 0.06 * sm(q['lo'] + 0.13, q['lo'], c.P[c.first][:, 1]) * (c.W[c.first][:, arm].sum(1) < 0.2)          # tucked in properly
    for _ in range(2):                                                # never inside what is worn under it
        for tr_ in under_:
            for i, x in enumerate(Y):
                q_, n_, _i, d_ = tr_.find_nearest(Vector(x), 0.03)
                if q_ is not None and (x - np.array(q_)) @ np.array(n_) < 0.0035: Y[i] = np.array(q_) + np.array(n_) * 0.0045
        Y = smooth(Y, E, 0.12)
    under_.append(BVHTree.FromPolygons([tuple(p) for p in Y], [tuple(map(int, f)) for f in c.f])); c.X = Y; done[k] = c; layers.append(kind); solid(obj('worn ' + kind, Y, c.f), 0.002)
# ---- sewing
class Sewn:
    """A garment as it hangs, and what is sewn on it. Everything new is given where it is while he stands."""
    def __init__(s, c): s.c = c; s.N = normals(c.X, c.f); s.tree = BVHTree.FromPolygons([tuple(p) for p in c.X], [tuple(map(int, f)) for f in c.f]); s.E = near(c.f, len(c.X)); s.W = c.W[c.first]; s.col = c.C[c.first]; s.uv = c.UV[c.first]; s.new = []; s.metal = []; b_ = [tuple(map(int, f)) for f in c.f if s.W[f][:, arm].sum(1).max() < 0.35]; s.trunk = BVHTree.FromPolygons([tuple(p) for p in c.X], b_) if b_ else s.tree
    def snap(s, p, lift=0.0):
        q, n, i, d = s.tree.find_nearest(Vector(p)); f = s.c.f[i]; m = s.N[f].mean(0); m /= np.linalg.norm(m) + 1e-9; return np.array(q) + m * lift, m, f
    def shoot(s, x, y, back=False, lift=0.0):
        h = s.trunk.ray_cast(Vector((x, y, -2 if back else 2)), Vector((0, 0, 1 if back else -1))); return None if h[0] is None else s.snap(h[0], lift)
    def ribbon(s, line, w, lift, tone, side=None, metal=False, closed=False):
        """A strip along points that lie on the cloth. tone: times the cloth's own colour, or a colour for metal."""
        Q = [s.snap(p) for p in line]; V, NN, Wt, C, U = [], [], [], [], []
        for i, (p, n, f) in enumerate(Q):
            a, b = Q[max(0, i - 1)][0], Q[min(len(Q) - 1, i + 1)][0]; t = b - a; t = t / (np.linalg.norm(t) + 1e-9); o = np.cross(n, t); o /= np.linalg.norm(o) + 1e-9
            for e in (-0.5, 0.5): V.append((s.snap(p + o * e * w)[0] if not metal else p + o * e * w) + n * lift); NN.append(n); Wt.append(s.W[f].mean(0)); C.append(np.array(tone(i) if callable(tone) else tone, float) * (1 if metal else s.col[f].mean(0))); U.append(s.uv[f[0]] + np.array([i * 0.05, e * 0.05]))
        n = len(Q); go = [i for i in range(n - 1) if np.linalg.norm(Q[i + 1][0] - Q[i][0]) < 0.03]; F = [(2 * i, 2 * i + 1, 2 * i + 3) for i in go] + [(2 * i, 2 * i + 3, 2 * i + 2) for i in go]
        if not F: return
        Va = np.array(V); F = [f for f in F if max(np.linalg.norm(Va[f[a]] - Va[f[b]]) for a, b in ((0, 1), (1, 2), (2, 0))) < max(0.032, w * 1.6)]
        if not F: return
        (s.metal if metal else s.new).append((Va, np.array(NN), np.array(Wt), np.array(C), np.array(U), np.array(F)))
    def seam(s, field, level, where, w=0.0028, lift=0.0007, tone=(0.5,) * 3):
        """Along a line on which a number that every point has is the same."""
        d = field - level; segs = []
        for f in s.c.f:
            if not where[f].all(): continue
            c = [s.c.X[a] + (s.c.X[b] - s.c.X[a]) * d[a] / (d[a] - d[b]) for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])) if d[a] * d[b] < 0]
            if len(c) == 2: segs.append(c)
        key = lambda p: tuple(np.round(p * 20000).astype(int)); ends = {}
        for i, c in enumerate(segs): [ends.setdefault(key(p), []).append(i) for p in c]
        left = set(range(len(segs)))
        while left:
            i = left.pop(); line = list(segs[i])
            for turn in range(2):
                while True:
                    nxt = [j for j in ends.get(key(line[-1]), []) if j in left]
                    if not nxt: break
                    j = nxt[0]; left.discard(j); a, b = segs[j]; line.append(b if key(a) == key(line[-1]) else a)
                line.reverse()
            if len(line) > 5: s.ribbon(line[::1], w, lift, tone)
    def edges(s):
        """The open edges, as loops of points."""
        f = s.c.f; E = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); k = {}
        for a, b in E: k[(a, b)] = 1
        nx = {}; [nx.setdefault(a, []).append(b) for a, b in k if (b, a) not in k]; out = []
        while nx:
            a = next(iter(nx)); loop = [a]
            while loop[-1] in nx:
                b = nx[loop[-1]].pop(); (nx.pop(loop[-1]) if not nx[loop[-1]] else 0)
                if b == loop[0]: break
                loop.append(b)
            if len(loop) > 8: out.append(np.array(loop))
        return out
    def hem(s, thick, deep, stitch=None, at=0.012, tone=0.85):
        """Give every open edge a thickness and a turned-in side, and a line of stitches beside it."""
        L_ = s.edges(); X = s.c.X
        for l in L_:                                                  # an edge that has been cut is a clean line
            q = np.arange(len(l)); ring = np.concatenate([np.stack([q, np.roll(q, -1)], 1), np.stack([np.roll(q, -1), q], 1)]); X[l] = smooth(X[l], ring, 0.5, times=14)
        X[:] = smooth(X, s.E, 0.4, keep=np.isin(np.arange(len(X)), np.concatenate(L_)), times=2); s.N = N = normals(X, s.c.f); s.tree = BVHTree.FromPolygons([tuple(p) for p in X], [tuple(map(int, f)) for f in s.c.f]); mark = np.zeros(len(X), bool); [mark.__setitem__(l, True) for l in L_]; inn = np.zeros_like(X); e = s.E[~mark[s.E[:, 1]]]; np.add.at(inn, e[:, 0], X[e[:, 1]] - X[e[:, 0]]); inn /= np.linalg.norm(inn, axis=1, keepdims=True) + 1e-9; s.inn = inn
        for l in L_:
            n = len(l); I = smooth(inn[l], np.concatenate([np.stack([np.arange(n), (np.arange(n) + 1) % n], 1), np.stack([(np.arange(n) + 1) % n, np.arange(n)], 1)]), 0.6, times=12); I /= np.linalg.norm(I, axis=1, keepdims=True) + 1e-9; Nl = smooth(N[l], np.concatenate([np.stack([np.arange(n), (np.arange(n) + 1) % n], 1), np.stack([(np.arange(n) + 1) % n, np.arange(n)], 1)]), 0.6, times=8); Nl /= np.linalg.norm(Nl, axis=1, keepdims=True) + 1e-9; V = np.concatenate([X[l], X[l] - I * thick * 0.35 - Nl * thick * 0.5, X[l] - Nl * thick, X[l] - Nl * thick + I * min(deep, 0.012)]); NN = np.concatenate([Nl, -I, -Nl, -Nl]); q = np.arange(n); r = (q + 1) % n; F = np.concatenate([np.concatenate([np.stack([j * n + q, j * n + r, (j + 1) * n + r], 1), np.stack([j * n + q, (j + 1) * n + r, (j + 1) * n + q], 1)]) for j in range(3)]); s.new.append((V, NN, np.tile(s.W[l], (4, 1)), np.concatenate([s.col[l] * k for k in (1.05, tone, 0.74, 0.6)]), np.tile(s.uv[l], (4, 1)), F))
            if stitch is not None: s.ribbon([X[i] + v * at for i, v in zip([*l, l[0]], [*I, I[0]])], 0.0021, 0.0009, stitch)
        return L_
    def outline(s, pts, back, w, lift, tone, closed=True, step=0.012):
        """A line drawn on him from the front or from behind."""
        P = [np.array(p, float) for p in (pts + [pts[0]] if closed else pts)]; Q = []
        for a, b in zip(P, P[1:]): m = max(1, int(np.linalg.norm(b - a) / step)); Q += [a + (b - a) * i / m for i in range(m)]
        Q.append(P[-1]); R = [s.shoot(x, y, back) for x, y in Q]; R = [r[0] for r in R if r]; (s.ribbon(R, w, lift, tone) if len(R) > 2 else None)
    def button(s, x, y, r):
        q = s.shoot(x, y)
        if q is None: return
        p, n, f = q; a = np.cross(n, [0, 1, 0]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(n, a); m = 10; V = [p + n * 0.0034]; NN = [n]; C = [s.col[f].mean(0) * 0.55]
        for rr, h, k in ((r * 0.75, 0.0036, 0.75), (r, 0.0026, 0.5), (r, 0.0, 0.3)): V += [p + (a * math.cos(g) + b * math.sin(g)) * rr + n * h for g in np.arange(m) / m * 2 * math.pi]; NN += [n + (a * math.cos(g) + b * math.sin(g)) * (0.0 if k > 0.7 else 1.0) for g in np.arange(m) / m * 2 * math.pi]; C += [s.col[f].mean(0) * k] * m
        F = [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)] + [t for j in range(2) for i in range(m) for t in ((1 + j * m + i, 1 + (j + 1) * m + i, 1 + (j + 1) * m + (i + 1) % m), (1 + j * m + i, 1 + (j + 1) * m + (i + 1) % m, 1 + j * m + (i + 1) % m))]; NN = np.array(NN); NN /= np.linalg.norm(NN, axis=1, keepdims=True); s.new.append((np.array(V), NN, np.tile(s.W[f].mean(0), (len(V), 1)), np.array(C), np.tile(s.uv[f[0]], (len(V), 1)), np.array(F)))
    def folds(s, k):
        """Folds are darker inside, and their backs are rubbed lighter."""
        a = np.zeros_like(s.c.X); d = np.bincount(s.E[:, 0], minlength=len(a))[:, None]; np.add.at(a, s.E[:, 0], s.c.X[s.E[:, 1]]); v = ((a / np.maximum(1, d) - s.c.X) * s.N).sum(1); v = smooth(v[:, None], s.E, 0.7, times=2)[:, 0]; s.col = s.col * np.clip(1 - v * k, 0.45, 1.3)[:, None]
sew = {k: Sewn(c) for k, c in done.items()}; W_, HIP, NK, KN = L['waist'], L['hip'], L['neck'], L['knee']; xs = lambda q: (-q, q)
for k, t in sew.items():
    c = t.c; X = c.X; aw = t.W[:, arm].sum(1); kind = c.kind; denim = 'denim' in c.pic
    t.folds({'trousers': 260, 'shirt': 240, 'jacket': 200, 'gown': 230, 'skirt': 230}[kind])
    if kind == 'trousers':
        stitch = None if SUIT else (2.6, 1.7, 0.75) if WHO == 'veer' else (1.7,) * 3 if denim else (0.72,) * 3; WT = X[:, 1].max(); W_ = WT + 0.004; thin = (0.72,) * 3 if stitch is None else stitch
        if denim: t.col = t.col * (1 + 0.9 * sm(0.0, 0.8, t.N[:, 2]) * (np.exp(-((X[:, 1] - KN - 0.02) / 0.09) ** 2) + 0.75 * np.exp(-((X[:, 1] - HIP + 0.12) / 0.13) ** 2)))[:, None]
        t.hem(0.0035, 0.03, stitch, 0.016)
        for q in (-1, 1):
            leg = np.sign(X[:, 0]) == q; mid = np.interp(X[:, 1], *(lambda b: (b[:, 0], b[:, 1]))(np.array([[y, X[leg & (np.abs(X[:, 1] - y) < 0.03), 2].mean()] for y in np.linspace(X[:, 1].min() + 0.02, X[:, 1].max() - 0.02, 14)]))); out = np.interp(X[:, 1], *(lambda b: (b[:, 0], b[:, 1]))(np.array([[y, np.abs(X[leg & (np.abs(X[:, 1] - y) < 0.03), 0]).mean()] for y in np.linspace(X[:, 1].min() + 0.02, X[:, 1].max() - 0.02, 14)])))
            t.seam(X[:, 2] - mid, 0, leg & (np.abs(X[:, 0]) > out) & (X[:, 1] < W_ - 0.03), 0.003, 0.0008, (0.55,) * 3); t.outline([(q * 0.075, W_ - 0.035), (q * 0.088, W_ - 0.095), (q * 0.135, W_ - 0.15)], False, 0.0032, 0.001, (0.45,) * 3, False); t.outline([(q * 0.069, W_ - 0.035), (q * 0.083, W_ - 0.1), (q * 0.13, W_ - 0.157)], False, 0.002, 0.001, thin, False)
            t.outline([(q * 0.035, W_ - 0.085), (q * 0.135, W_ - 0.08), (q * 0.13, W_ - 0.2), (q * 0.085, W_ - 0.225), (q * 0.04, W_ - 0.205)], True, 0.0026, 0.0012, thin); t.outline([(q * 0.035, W_ - 0.085), (q * 0.135, W_ - 0.08)], True, 0.005, 0.0016, (0.6,) * 3, False)
        t.outline([(0.004, W_ - 0.03), (0.003, W_ - 0.18)], False, 0.0034, 0.001, (0.45,) * 3, False); t.outline([(0.032, W_ - 0.03), (0.031, W_ - 0.12), (0.018, W_ - 0.165), (0.004, W_ - 0.18)], False, 0.002, 0.001, thin, False)
    if kind == 'shirt':
        t.hem(0.0025, 0.02, (0.78,) * 3, 0.013); t.seam(aw, 0.5, X[:, 1] > NK - 0.25, 0.0022, 0.0006, (0.72,) * 3)
        if c.pic in ('plaid', 'stripe', 'check') or NAME in ('cop', 'rich_vivaan', 'rich_reyansh'):            # a shirt that opens: a placket and its buttons
            lo, hi = X[:, 1].min() + 0.02, X[:, 1].max() - 0.05; [t.outline([(q * 0.014, lo), (q * 0.014, hi)], False, 0.0022, 0.001, (0.6,) * 3, False) for q in (-1, 1)]; [t.button(0.0, y, 0.0052) for y in np.linspace(lo + 0.03, hi - 0.01, 7)]; [t.outline([(q * 0.055, NK - 0.12), (q * 0.125, NK - 0.12), (q * 0.12, NK - 0.225), (q * 0.09, NK - 0.24), (q * 0.06, NK - 0.225)], False, 0.0024, 0.001, (0.62,) * 3) for q in ((-1, 1) if NAME == 'cop' else (1,))]
        if WHO == 'veer': t.outline([(0.0, NK + 0.0), (0.0, NK - 0.19)], False, 0.027, 0.0014, (0.95,) * 3, False); [t.outline([(q * 0.0125, NK + 0.0), (q * 0.0125, NK - 0.19)], False, 0.0018, 0.0022, (0.6,) * 3, False) for q in (-1, 1)]; t.outline([(-0.0125, NK - 0.19), (0.0125, NK - 0.19)], False, 0.0022, 0.0022, (0.6,) * 3, False, 0.004); [t.button(0.0, NK - 0.03 - i * 0.045, 0.0062) for i in range(4)]
        if WHO == 'raghu':                                           # two woven stripes round the chest, one on each sleeve, and ribs at the neck
            green = np.array([0.0137, 0.0685, 0.0423]); t.col[:] = green * np.clip(t.col.sum(1) / np.median(t.col.sum(1)), 0.6, 1.25)[:, None] * 0 + green; t.folds(240); bind = c.P[c.first]; cream = tuple(np.array([0.80, 0.72, 0.56]) / green); chest = NK - 0.2
            [t.seam(X[:, 1], chest - i * 0.034, aw < 0.5, 0.02, 0.0022, cream) for i in (0, 1)]; [t.seam(X[:, 1], NK - 0.004 - i * 0.007, aw < 0.3, 0.0018, 0.0012, (0.55,) * 3) for i in range(-1, 3)]
    if kind == 'skirt': t.hem(0.003, 0.02, (0.8,) * 3, 0.014)
    if kind == 'gown':
        t.hem(0.003, 0.02, (0.8,) * 3, 0.014); t.seam(aw, 0.5, X[:, 1] > NK - 0.25, 0.0022, 0.0006, (0.72,) * 3)
        if NAME in ('town_a', 'town_e', 'rane', 'meera', 'town_f'): [t.outline([(q * 0.013, NK - 0.03), (q * 0.013, NK - 0.3)], False, 0.002, 0.001, (0.6,) * 3, False) for q in (-1, 1)]; [t.button(0.0, y, 0.005) for y in np.linspace(NK - 0.05, NK - 0.28, 5)]
    if kind == 'jacket' and not c.leather:                            # cut like a suit: lapels, two buttons, flaps, a pocket on the chest
        L_ = t.hem(0.004, 0.05, None); main = max(L_, key=len); y = X[main, 1]; lo = X[:, 1].min(); bt = L['waist'] + 0.05
        for q in (-1, 1):
            e = np.array([i for i in main if np.sign(X[i, 0]) == q and X[i, 2] > 0.02 and abs(X[i, 0]) < 0.17 and bt < X[i, 1] < NK + 0.03]); e = e[np.argsort(X[e, 1])]
            if len(e) > 6:
                h = (X[e, 1] - bt) / (X[e, 1].max() - bt); wd = 0.078 * np.clip(h * 1.5, 0, 1) ** 0.8 * np.where(h > 0.8, 0.62, 1.0) * sm(1.04, 0.95, h); R = []
                for i, w in zip(e, wd):
                    row = []
                    for u in np.linspace(0, 1, 5): p, n, f = t.snap(X[i] + np.array([q * w * u, 0.10 * w * u * 3, -0.25 * w * u])); row.append((p + n * (0.002 + 0.006 * math.sin(math.pi * min(1, 0.2 + u * 0.7))), n, t.W[f].mean(0), t.col[f].mean(0) * (1.12 if u < 0.95 else 0.6), t.uv[f[0]] + np.array([u * 0.4, 0.0])))
                    R.append(row)
                n = 5; V, NN, Wt, C, U = (np.array([r_[z] for row in R for r_ in row]) for z in range(5)); g = [(a * n + b, a * n + b + 1, (a + 1) * n + b + 1) for a in range(len(R) - 1) for b in range(n - 1)] + [(a * n + b, (a + 1) * n + b + 1, (a + 1) * n + b) for a in range(len(R) - 1) for b in range(n - 1)]; t.new.append((V, NN, Wt, C, U, np.array(g)))
            t.outline([(q * 0.075, lo + 0.115), (q * 0.15, lo + 0.12)], False, 0.04, 0.0032, (0.94,) * 3, False); t.outline([(q * 0.072, lo + 0.135), (q * 0.152, lo + 0.14)], False, 0.003, 0.0045, (0.45,) * 3, False)
        t.outline([(0.085, NK - 0.15), (0.145, NK - 0.143)], False, 0.017, 0.0028, (0.9,) * 3, False); t.seam(aw, 0.5, X[:, 1] > NK - 0.3, 0.002, 0.0007, (0.7,) * 3); t.seam(X[:, 0], 0.0, (X[:, 2] < 0), 0.002, 0.0007, (0.7,) * 3)
        r_ = [X[i] for i in main if X[i, 0] > 0 and X[i, 2] > 0.02 and lo + 0.06 < X[i, 1] < bt]
        if r_: [t.button(float(np.interp(yy, *zip(*sorted((p[1], p[0]) for p in r_)))) + 0.02, yy, 0.0085) for yy in (bt - 0.02, bt - 0.1)]
    if kind == 'jacket' and c.leather:
        L_ = t.hem(0.006, 0.05, (0.42,) * 3, 0.014); main = max(L_, key=len); y = X[main, 1]; run = []; front = (X[main, 2] > 0.02) & (np.abs(X[main, 0]) < 0.17) & (y > y.min() + 0.035) & (y < NK - 0.02)
        for i in np.where(front)[0]:
            if run and (i - run[-1][-1] == 1): run[-1].append(i)
            else: run.append([i])
        for g in run:
            if len(g) > 12: pts = X[main[g]]; t.ribbon([pts[j] + (pts[j + 1] - pts[j]) * u for j in range(len(pts) - 1) for u in (0, 0.34, 0.67)], 0.007, 0.0008, lambda i: (0.62, 0.5, 0.3) if i % 2 else (0.16, 0.12, 0.07), metal=True)
        t.seam(aw, 0.5, X[:, 1] > NK - 0.3, 0.0024, 0.0008, (0.6,) * 3); lo = X[:, 1].min()
        for q in (-1, 1): t.outline([(q * 0.135, lo + 0.19), (q * 0.115, lo + 0.075)], False, 0.02, 0.003, (0.8,) * 3, False); t.outline([(q * 0.135, lo + 0.19), (q * 0.115, lo + 0.075)], False, 0.004, 0.0042, (0.18,) * 3, False); t.outline([(q * 0.148, lo + 0.197), (q * 0.124, lo + 0.197), (q * 0.102, lo + 0.066), (q * 0.126, lo + 0.066)], False, 0.002, 0.0012, (0.42,) * 3)
        back = X[:, 2] < 0; t.seam(X[:, 1], NK - 0.13, back & (aw < 0.6), 0.0022, 0.0008, (0.6,) * 3); t.seam(X[:, 0], 0.0, back & (X[:, 1] < NK - 0.13), 0.0022, 0.0008, (0.6,) * 3)
# ---- back on the bones, and into the file
def boned(V, N, Wt): return unskin(V, Wt), unturn(N, Wt)
new = {}; metal = []
if SHOE: a, b = boned(FX[0], FX[1], FX[2]); new[SHOE[0]] = (a, b, *FX[2:])
RES = {}
for k, t in sew.items():
    c = t.c; P, N, W, C, U, F = c.X[c.of], t.N[c.of], t.W[c.of], t.col[c.of], c.UV, c.F
    for V, n, w, q, u, f in t.new:
        g = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); back = (g * n[f].mean(1)).sum(1) < 0; f = np.where(back[:, None], f[:, ::-1], f); F = np.concatenate([F, f + len(P)]); P = np.concatenate([P, V]); N = np.concatenate([N, n]); W = np.concatenate([W, w]); C = np.concatenate([C, q]); U = np.concatenate([U, u])
    P, N = boned(P, N, W); RES[k] = (P, N, W, C, U, F); metal += t.metal
def under(X, N, t, A=None, edge=0.03):
    """Which points lie under a garment, well inside its edges."""
    rim = t.c.X[np.concatenate(t.edges())]; out = np.zeros(len(X), bool)
    for i, (x, n) in enumerate(zip(X, N)):
        if np.min(((rim - x) ** 2).sum(1)) < edge ** 2: continue
        h = t.tree.ray_cast(Vector(x - n * 0.006), Vector(n), 0.06); out[i] = h[0] is not None and h[1].dot(Vector(n)) > 0.2 and (A is None or abs(A[i] - t.W[t.c.f[h[2]]][:, arm].sum(1).mean()) < 0.45)
    return out
KEPT = {}
if {'shirt', 'jacket'} <= {t.c.kind for t in sew.values()}:                                 # nor does the shirt show through the jacket
    a, b = (next((k, t) for k, t in sew.items() if t.c.kind == q) for q in ('shirt', 'jacket')); P, N, W, C, U, F = RES[a[0]]; X = skin(P, W); n = normals(X, F); full = b[1].W[:, arm].sum(1).max() > 0.9; h = under(X, n, b[1], W[:, arm].sum(1), 0.075) | (((W[:, arm].sum(1) > 0.45) | (X[:, 2] < 0.0) | (np.abs(X[:, 0]) > 0.2)) & full & (X[:, 1] > b[1].c.X[:, 1].min() + 0.03)); RES[a[0]] = (P, N, W, C, U, F[~h[F].all(1)])
for (k, kind), v in RES.items(): new.setdefault(k, []).append(v)
coat = next((t for t in sew.values() if t.c.kind == 'jacket'), None); worn = [BVHTree.FromPolygons([tuple(p) for p in t.c.X], [tuple(map(int, f)) for f in t.c.f if t.W[f][:, arm].sum(1).max() < 0.15]) for t in sew.values() if t.c.kind in ('trousers', 'shirt', 'skirt', 'gown')]
for q in (q for q in LIST if q['kind'] == 'band' and abs((q['lo'] + q['hi']) / 2 - L['waist']) < 0.12):                    # a belt lies on top of what it holds, all the way round, and stops where the coat covers it
    b = Cloth(q['k']); b.F = b.F[mine(b, q)]; b.tight(); X = skin(b.P, b.W); mid = np.array([X[:, 0].mean(), 0, X[:, 2].mean()]); d = X - mid; d[:, 1] = 0; rad = np.linalg.norm(d, axis=1); d /= rad[:, None]; an = np.arctan2(d[:, 0], d[:, 2]); bins = np.linspace(-math.pi, math.pi, 73); need = np.zeros(72); y0, y1 = X[:, 1].min(), X[:, 1].max()
    for i in range(72):
        a = (bins[i] + bins[i + 1]) / 2; v = Vector((math.sin(a), 0, math.cos(a)))
        for y in np.linspace(y0, y1, 4):
            o = Vector((mid[0], y, mid[2])) + v * 0.4
            for tr_ in worn:
                h = tr_.ray_cast(o, -v, 0.4)
                if h[0] is not None: need[i] = max(need[i], 0.4 - h[3])
    for _ in range(4): need = np.maximum(need, (np.roll(need, 1) + need + np.roll(need, -1)) / 3)
    have = np.array([np.median(rad[np.abs((an - (bins[i] + bins[i + 1]) / 2 + math.pi) % (2 * math.pi) - math.pi) < 0.12]) if (np.abs((an - (bins[i] + bins[i + 1]) / 2 + math.pi) % (2 * math.pi) - math.pi) < 0.12).any() else 0 for i in range(72)]); cen = (bins[1:] + bins[:-1]) / 2; w = lambda t: np.interp(an, np.concatenate([cen - 2 * math.pi, cen, cen + 2 * math.pi]), np.tile(t, 3)); X = X + d * np.where(w(need) > 0, w(need) + 0.004 - w(have), 0)[:, None]; N = normals(X, b.F)
    N[(N * d).sum(1) < -0.3] *= -1; F = b.F
    if coat:
        ct = BVHTree.FromPolygons([tuple(p) for p in coat.c.X], [tuple(map(int, f)) for f in coat.c.f if coat.W[f][:, arm].sum(1).max() < 0.3]); h = np.array([ct.ray_cast(Vector(x + v * 0.3), Vector(-v), 0.45)[0] is not None for x, v in zip(X, d)]); F = F[~h[F].any(1)]
    P, N = boned(X, N, b.W); new.setdefault(q['k'], []).append((P, N, b.W, b.C, b.UV, F)); q['done'] = True
for k, v in list(new.items()):
    if not isinstance(v, list): continue
    rest = Cloth(k); took = np.zeros(len(rest.F), bool)
    for q in LIST:
        if q['k'] == k and (q.get('done') or any(d.prim == k and d.kind_of is q for d in done.values())): took |= mine(rest, q)
    if (~took).any(): raw_n = get(prims[k]['attributes']['NORMAL'])[:, :3]; rest.F = rest.F[~took]; u, inv = np.unique(rest.F, return_inverse=True); v.append((rest.P[u], raw_n[u] / 127., rest.W[u], rest.C[u], rest.UV[u], inv.reshape(-1, 3)))
    off = np.cumsum([0] + [len(x[0]) for x in v]); new[k] = tuple(np.concatenate([x[z] for x in v]) for z in range(5)) + (np.concatenate([x[5] + o for x, o in zip(v, off)]),)
mk = next((i for i, p in enumerate(prims) if J['materials'][p['material']]['name'] == 'metal'), None)
if metal and mk is not None:
    m = Cloth(mk); P, W, C, F = m.P, m.W, m.C, m.F; N = get(prims[mk]['attributes']['NORMAL'])[:, :3] / 127.
    for V, n, w, q, u, f in metal: a, b = boned(V, n, w); F = np.concatenate([F, f + len(P), f[:, ::-1] + len(P) + len(V)]); P = np.concatenate([P, a, a]); N = np.concatenate([N, b, -b]); W = np.concatenate([W, w, w]); C = np.concatenate([C, q, q])
    new[mk] = (P, N, W, C, np.zeros((len(P), 2)), F)
for k, p in enumerate(prims):
    if J['materials'][p['material']]['name'] != 'skin' or 'TEXCOORD_0' in p['attributes']: continue
    m = Cloth(k); X = skin(m.P, m.W); N = normals(X, m.F); hid = np.zeros(len(X), bool)
    for t in sew.values():
        hid |= under(X, N, t, m.W[:, arm].sum(1), 0.045)
    keep = ~hid[m.F].all(1); print('skin under cloth', int((~keep).sum()), 'of', len(keep), flush=True); KEPT[k] = m.F[keep]
blob = bytearray(); views, accs = [], []
def view(b, **k):
    while len(blob) % 4: blob.append(0)
    views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b), **k)); blob.extend(b); return len(views) - 1
def put(a, comp, typ, norm=False, idx=False): a = np.ascontiguousarray(a); d = dict(bufferView=view(a.tobytes(), target=34963 if idx else 34962), componentType=comp, count=len(a), type=typ); norm and d.update(normalized=True); typ == 'VEC3' and comp == 5126 and d.update(min=[float(v) for v in a.min(0)], max=[float(v) for v in a.max(0)]); accs.append(d); return len(accs) - 1
def same(i): a = dict(J['accessors'][i]); v = get(i); a['bufferView'] = view(v.tobytes()); a.pop('byteOffset', 0); accs.append(a); return len(accs) - 1
for k, p in enumerate(prims):
    if k not in new: p['attributes'] = {n: same(i) for n, i in p['attributes'].items()}; p['indices'] = put(KEPT[k].astype(np.uint32).ravel()[:, None], 5125, 'SCALAR', idx=True) if k in KEPT else same(p['indices']); continue
    P, N, W, C, U, F = new[k]; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); pad = lambda a: np.concatenate([a, np.zeros((len(a), 1), a.dtype)], 1); had = 'TEXCOORD_0' in p['attributes']
    p['attributes'] = dict(POSITION=put(P.astype(np.float32), 5126, 'VEC3'), NORMAL=put(np.round(np.clip(N, -1, 1) * 32767).astype(np.int16)[:, [0, 1, 2]].copy() if 0 else N.astype(np.float32), 5126, 'VEC3'), COLOR_0=put(np.concatenate([np.round(np.clip(C, 0, 1) * 65535), np.full((len(C), 1), 65535)], 1).astype(np.uint16), 5123, 'VEC4', True), JOINTS_0=put(o.astype(np.uint8), 5121, 'VEC4'), WEIGHTS_0=put(q.clip(0, 255).astype(np.uint8), 5121, 'VEC4', True), **({'TEXCOORD_0': put(U.astype(np.float32), 5126, 'VEC2')} if had else {})); p['indices'] = put(F.astype(np.uint32).ravel()[:, None], 5125, 'SCALAR', idx=True)
for s_ in J['skins']: s_['inverseBindMatrices'] = same(s_['inverseBindMatrices'])
for im in J.get('images', []): v = J['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); im['bufferView'] = view(BIN[o:o + v['byteLength']])
J['bufferViews'] = views; J['accessors'] = accs; J['buffers'] = [dict(byteLength=len(blob) + (-len(blob) % 4))]; blob += b'\0' * (-len(blob) % 4); t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(blob)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob)); print(NAME, sum(len(v[5]) for v in new.values()), 'triangles of cloth', len(blob) // 1024, 'KB', flush=True)
if 'LOOK' in __import__('os').environ:
    sc = bpy.context.scene; mt = lambda n, col, r: (lambda m: (setattr(m, 'use_nodes', True), m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].__setattr__('default_value', (*col, 1)), m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].__setattr__('default_value', r), m)[-1])(bpy.data.materials.new(n))
    for o in sc.objects:
        if o.type == 'MESH': o.data.materials.append(mt(o.name, {'body': (.5, .3, .2), 'worn trousers': (.03, .045, .09) if WHO == 'veer' else (.42, .33, .2), 'worn shirt': (.75, .7, .58) if WHO == 'veer' else (.03, .16, .09), 'worn jacket': (.17, .07, .035), 'worn shoes': (.1, .05, .03)}[o.name], .45 if 'jacket' in o.name else .8)); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .56, .64, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6; sc.world = w; l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.5; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (0.9, 0.25, 0.7); sc.collection.objects.link(lo); c0 = bpy.data.cameras.new('c'); c0.lens = 60; co = bpy.data.objects.new('c', c0); sc.collection.objects.link(co); sc.camera = co; tgt = Vector((0, 0, H * 0.56)); co.location = (1.1, -3.6, H * 0.62); co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.render.resolution_x, sc.render.resolution_y = 620, 900; sc.render.filepath = __import__('os').environ['LOOK']; bpy.ops.render.render(write_still=True)

"""Puts the baked weapons and the baked base into two files, the weapons' icons into one picture, and where each shot leaves its gun into src/combat/arms-data.js.
Usage: python scripts/blender/join_arms.py GUNS BASE   (folders; after arms.py and base.py)"""
import sys, os, pickle, glob
sys.path.insert(0, os.path.dirname(__file__)); from kit import write
g, b = sys.argv[1:3]; ids = sorted(os.path.basename(p)[:-4] for p in glob.glob(g + '/*.pkl')); L = {i: pickle.load(open(f'{g}/{i}.pkl', 'rb')) for i in ids}
write('public/models/arms.glb', {f'{i}-{k}': v for i in ids for k, v in L[i]['parts'].items()})
write('public/models/base.glb', {f"{'mahish' if n == 'tank4' else n}-{k}": v for n in ('shelter', 'tower', 'radar', 'barrack', 'bunker', 'crate', 'guardhouse', 'missile', 'truck', 'tank4', 'helmet', 'vest', 'pad', 'mast', 'fence', 'bags', 'fueltank') for k, v in pickle.load(open(f'{b}/{n}.pkl', 'rb')).items()})
tips = {i: [round(float(v), 4) for v in L[i]['tip']] for i in ids if L[i]['tip']}
open('src/combat/arms-data.js', 'w').write("// Written by scripts/blender/join_arms.py. TIPS: where the shot leaves each gun, from the hand that holds it. ICONS: the order of the pictures in public/pictures/arms.webp, eight in a row.\nexport const TIPS = {" + ', '.join(f"{k}: {v}" for k, v in tips.items()) + "};\nexport const ICONS = " + str(ids).replace('"', "'") + ";\n")

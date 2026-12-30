"""Puts the baked parts together: all aircraft in one file, all cockpits in another, and the places of the screens in src/vehicles/cabin-data.js.
Usage: python scripts/blender/join_air.py FOLDER   (after aircraft.py and flightdeck.py have written there)"""
import sys, os, json, pickle
sys.path.insert(0, os.path.dirname(__file__)); from kit import write
f = sys.argv[1]; load = lambda n: pickle.load(open(os.path.join(f, n + '.pkl'), 'rb'))
write('public/models/aircraft.glb', {f'{n}-{k}': v for n in ('sampati', 'pushpak', 'vimana', 'gajraj', 'trishul', 'shyen', 'ulka', 'vetaal', 'rakshak', 'chhaya', 'bhramar', 'hansa', 'rudra') for k, v in load(n).items() if not (k.endswith('_lo') and k[:4] in ('gear', 'step', 'spin'))})
write('public/models/cabins.glb', {f'{n}-{k}': v for n in ('deck', 'jet', 'pod', 'small') for k, v in load('cab_' + n).items()})
open('src/vehicles/cabin-data.js', 'w').write('// Written by scripts/blender/join_air.py: where the screens of every cockpit are, and where its handles stand. Measured from the pilot\'s eyes.\nexport const CABINS = {\n' + ''.join(f"  {n}: {json.dumps(json.load(open(os.path.join(f, 'cab_' + n + '.json'))))},\n" for n in ('deck', 'jet', 'pod', 'small')) + '};\n')

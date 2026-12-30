"""Puts the baked shrine into one file. Usage: python scripts/blender/join_shrine.py FOLDER   (after shrine.py)"""
import sys, os, pickle
sys.path.insert(0, os.path.dirname(__file__)); from kit import write
f = sys.argv[1]; write('public/models/shrine.glb', {f'{n}-{k}': v for n in ('lakshmi', 'ganesha', 'mouse', 'lamp', 'offer', 'lights', 'mat', 'stand', 'arch') for k, v in pickle.load(open(f'{f}/{n}.pkl', 'rb')).items()})

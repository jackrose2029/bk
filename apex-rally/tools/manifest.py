#!/usr/bin/env python3
# Writes offline.json: every file the game needs, with sizes, and a version that changes whenever any of them does.
# Run it after changing the game or adding stages:  python3 tools/manifest.py
import os, json, hashlib
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CDN = 'https://cdn.jsdelivr.net/npm/three@0.187.0/'
cdn = [CDN + p for p in ('build/three.webgpu.js', 'build/three.tsl.js', 'examples/jsm/objects/SkyMesh.js', 'examples/jsm/tsl/display/BloomNode.js',
       'examples/jsm/tsl/display/FXAANode.js', 'examples/jsm/tsl/display/GTAONode.js', 'examples/jsm/utils/BufferGeometryUtils.js', 'examples/jsm/loaders/GLTFLoader.js')]
files, h, total = [], hashlib.sha1(), 0
for root in ('.', 'src', 'data', 'models'):
    for dp, _, fs in os.walk(os.path.join(here, root)):
        if root == '.' and dp != here: continue
        for f in sorted(fs):
            if not (f.endswith('.html') or f.endswith('.js') or f.endswith('.json') or f.endswith('.glb')) or f in ('offline.json', 'sw.js') or f.startswith('_'): continue
            p = os.path.join(dp, f); rel = os.path.relpath(p, here).replace(os.sep, '/'); n = os.path.getsize(p)
            files.append([rel, n]); total += n; h.update(rel.encode()); h.update(open(p, 'rb').read())
files.sort()
json.dump({'version': h.hexdigest()[:12], 'bytes': total, 'files': files, 'cdn': cdn}, open(os.path.join(here, 'offline.json'), 'w'), separators=(',', ':'))
print('offline.json:', len(files), 'files,', round(total / 1e6, 1), 'MB, version', h.hexdigest()[:12])

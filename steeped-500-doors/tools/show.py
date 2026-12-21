import json,sys
import os;H=os.path.dirname(os.path.abspath(__file__))+'/';C=json.load(open(H+'cat.json')); S=json.load(open(H+'specs.json'))
p=int(sys.argv[1]); full=len(sys.argv)>2
for e,s in zip(C,S):
    if e['part']!=p: continue
    i=s['inh']
    print(f"#{e['n']} {e['name']} [{s['a']} h{s['h']} out{s['out']} lux{s['lux']} K{s['K']} fp{s['fw']}x{s['fd']} w{s['w']} rm{s['room']} fm{s['fm']}/{s['fc']} wm{s['wm']}/{s['wc']} pr{s['props']} n{s['night']}] INH {i['kind']}:{i['name']} h{i['h']} {i['col']}")
    print('  L:',e['layout'][:170])
    if full: print('  D:',e['dims'][:220]); print('  I:',e['inh'][:130])

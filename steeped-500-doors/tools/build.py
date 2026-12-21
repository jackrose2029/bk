# Builds ../index.html: the original game (source.html) plus the level engine (engine.js) and, for every
# catalog part up to the one given, each level's text and spec. Run: python3 parse.py; python3 spec.py; python3 build.py [last part]
import json,re,sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/'
upto=int(sys.argv[1]) if len(sys.argv)>1 else 20; out=sys.argv[2] if len(sys.argv)>2 else H+'../index.html'
src=open(H+'source.html.txt').read()
C=json.load(open(H+'cat.json')); S=json.load(open(H+'specs.json'))
HAND={1,2,3,10,15,17,24,126,326,494,500}
d=json.loads(re.search(r'const DATA = (\{.*?\});\n',src).group(1))
for e in C:
    if d['names'][e['n']-1]!=e['name']: print('NAME MISMATCH',e['n'],d['names'][e['n']-1],'|',e['name'])
cat={}; spec={}
keep=lambda sp:{k:v for k,v in sp.items() if v not in (None,[],'',0) or k in('a',)}
for e,sp in zip(C,S):
    if e['part']>upto: continue
    cat[e['n']]=[e['layout'],e['feel'],e['dims'],e['inh']]
    if e['n'] not in HAND: spec[e['n']]=keep(sp)
eng=open(H+'engine.js').read()
eng=eng.replace('/*CAT*/{}',json.dumps(cat,ensure_ascii=False,separators=(',',':'))).replace('/*SPEC*/{}',json.dumps(spec,ensure_ascii=False,separators=(',',':')))
b0=src.index('/* ================= BOOT ================= */'); b1=src.index('\n',src.index('window.__game = {',b0))+1
boot=src[b0:b1]; src=src[:b0]+src[b1:]
end=src.rindex('</script>')
src=src[:end]+eng+'\n'+boot+src[end:]
# hub scripts
src=src.replace('<head>\n','<head>\n<script src="../hub/pad.js"></script><script src="../hub/back.js"></script>\n',1)
open(out,'w').write(src)
print('built',len(spec),'generated +',len(HAND),'hand; size',len(src))

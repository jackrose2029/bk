import os
H=os.path.dirname(os.path.abspath(__file__))+'/'
import re,json,sys
t=open(sys.argv[1] if len(sys.argv)>1 else H+'catalog.md').read()
parts=re.split(r'^## Part \d+: (.*)$',t,flags=re.M)
out=[]
for pi in range(1,len(parts),2):
    pname=parts[pi]; body=parts[pi+1]
    for m in re.finditer(r'^\*\*(\d+)\. (.+?)\.\*\* (.*?)(?=^\*\*\d+\. |\Z)',body,flags=re.M|re.S):
        n=int(m.group(1)); name=m.group(2); rest=m.group(3)
        def g(lbl):
            mm=re.search(r'\*'+lbl+r':\*\s*(.*?)(?=\*[A-Z][a-z]+:\*|\Z)',rest,re.S)
            return mm.group(1).strip() if mm else ''
        out.append(dict(n=n,name=name,part=(pi+1)//2,partName=pname,layout=g('Layout'),feel=g('Feel'),dims=g('Dimensions'),inh=g('Inhabitants')))
out.sort(key=lambda e:e['n'])
print(len(out),[e['n'] for e in out][:5],out[-1]['n'],file=sys.stderr)
missing=[i for i in range(1,501) if i not in {e['n'] for e in out}]
print('missing',missing,file=sys.stderr)
json.dump(out,open(sys.argv[2] if len(sys.argv)>2 else H+'cat.json','w'),indent=0)

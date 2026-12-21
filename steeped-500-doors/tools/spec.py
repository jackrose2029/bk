import re,json,sys,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
H=os.path.dirname(os.path.abspath(__file__))+'/'
C=json.load(open(H+'cat.json'))
def num(s): return float(s.replace(',',''))
def ftin(m):
    v=num(m.group(1)); 
    if m.lastindex and m.lastindex>=2 and m.group(2): v+=num(m.group(2))/12
    return v
def first(rx,s,f=lambda m:num(m.group(1))):
    m=re.search(rx,s,re.I); return f(m) if m else None
ARCH=[ # (archetype, regex on name+layout), first match wins
 ('stair', r'stair|escalator|steps down|switchback'),
 ('car', r'train car|subway car|bus\b|carriage|tram|cabin of|airplane|aircraft|ferry deck|railcar|sleeper car|bus interior|coach'),
 ('pool', r'pool|bath|spa\b|flooded|water park|lazy river|fountain|tub|shower|aquarium|reservoir|cistern|natatorium|lake|canal|sewer'),
 ('seats', r'rows of (seats|chairs|pews|benches)|pews|bleachers|auditorium|theater|theatre|cinema|lecture hall|waiting room|grandstand|stadium|chapel|church|courtroom|gate area|terminal seating'),
 ('aisle', r'aisles?|shelves|shelving|racks|stacks|server|warehouse|archive|library|store|supermarket|grocery|laundromat|storage units|lockers in rows'),
 ('hall', r'hallway|single corridor|long corridor|one corridor|corridor lined|doors on both sides|hotel corridor|endless corridor|hall of doors|corridor that'),
 ('corridor', r'corridors|tunnels?|ducts?|passages|maze|crawl|branch|catwalk|service'),
 ('plain', r'open floor|vast|endless|atrium|garage|hangar|pillars|columns|ballroom|gym|rink|arena|hall\b|concourse|lobby|food court|floor with no'),
 ('out', r'parking lot|field\b|road|highway|beach|sky|outdoor|open-air|courtyard|park\b|backyard|street|cul-de-sac|campground|meadow|forest|desert|shore|pier|boardwalk|rooftop|lot\b|drive-in|golf|orchard|marina|trail|plaza|bridge|island|snow'),
]
COLORS={'mustard':'#c8ad5a','tan':'#b9a57a','olive':'#6b6a3e','beige':'#cdbf9f','cream':'#e6dcc0','white':'#e8e8e2','off-white':'#dedbd0','gray':'#8a8a86','grey':'#8a8a86','black':'#1c1c1e','green':'#5f7f56','mint':'#a8d4b8','teal':'#3f7f7a','blue':'#4a6a9a','navy':'#2a3550','baby blue':'#9cc4e4','turquoise':'#40b0b0','red':'#9a3028','maroon':'#5a2028','pink':'#e0a0b0','salmon':'#e09080','peach':'#e8b898','orange':'#d07a30','yellow':'#d8c040','brown':'#6a4a30','purple':'#6a4a8a','lavender':'#b8a8d8','lilac':'#c0a8d0','gold':'#c0a040','silver':'#b0b0b4','avocado':'#7a8a40','harvest gold':'#c89a30','burgundy':'#6a2030','rust':'#8a4a28','sage':'#9aaa88','chrome':'#c8c8cc','pastel':'#e8d0e0','magenta':'#c040a0','violet':'#8050c0','amber':'#d09030','copper':'#a86a40','ivory':'#ece6d0','khaki':'#b0a070','charcoal':'#3a3a3c','seafoam':'#a0d8c0','lime':'#a0c840','cyan':'#40c0d0','crimson':'#a01828','wood':'#8a6238','oak':'#a07848','maple':'#c09a68','walnut':'#5a3a22','pine':'#b89060','mahogany':'#5a2a1a'}
CK=sorted(COLORS,key=len,reverse=True)
def colors(s):
    out=[];low=s.lower()
    for m in re.finditer(r'\b('+'|'.join(map(re.escape,CK))+r')\b',low): out.append((m.start(),m.group(1)))
    return [c for _,c in sorted(out)]
def near(s,words,span=60):
    low=s.lower()
    for w in words:
        for m in re.finditer(w,low):
            seg=low[max(0,m.start()-span):m.end()+15]
            cs=colors(seg)
            if cs: return COLORS[cs[-1]] if m.start()-span>0 else COLORS[cs[-1]]
    return None
FLOOR=[('water',r'water|flooded|wet floor|ankle-deep|knee-deep'),('carpet',r'carpet'),('tile',r'tile|terrazzo|porcelain|ceramic|mosaic'),('wood',r'hardwood|wood floor|plank|parquet|boards|deck'),('lino',r'linoleum|vinyl|lino|vct'),('grass',r'grass|lawn|turf|meadow|field'),('asphalt',r'asphalt|blacktop|road|parking'),('sand',r'sand|beach|dune'),('snow',r'snow|ice\b'),('checker',r'checker'),('concrete',r'concrete|cement|epoxy|slab')]
WALL=[('tile',r'tiled walls|tile walls|walls? (?:of |in )?(?:white |green |blue )?tile|tiled'),('paper',r'wallpaper'),('wood',r'panel|paneling|wood'),('brick',r'brick'),('block',r'cinder ?block|cmu|block walls'),('glass',r'glass walls|glass'),('metal',r'steel|metal|sheet'),('concrete',r'concrete'),('plywood',r'plywood'),('paint',r'paint|drywall|plaster')]
PROPS=[('chair',r'chairs?\b|stools?'),('desk',r'desks?|cubicles?|workstations?'),('table',r'tables?'),('bed',r'beds?\b|cots?|bunks?|mattress'),('sofa',r'sofas?|couch|loveseat|armchairs?'),('shelf',r'shelves|shelving|bookcases?|racks?'),('locker',r'lockers?'),('vending',r'vending|claw machine|kiosks?|atm'),('plant',r'plants?|ficus|fern|palms?|planters?|trees?'),('tv',r'tvs?\b|televisions?|monitors?|screens?|crts?'),('counter',r'counters?|reception desk|front desk|bar\b|registers?'),('bench',r'benches|bench\b'),('booth',r'booths?'),('car',r'\bcars?\b|vehicles?|sedans?|trucks?'),('cart',r'carts?|trolleys?|gurneys?|wheelchairs?'),('box',r'boxes|crates?|pallets?|cardboard'),('barrel',r'barrels?|drums?|tanks?'),('washer',r'washers?|dryers?|machines'),('tub',r'tubs?|bathtubs?'),('sink',r'sinks?|toilets?|stalls?|urinals?'),('door',r'doors'),('arcade',r'arcade|cabinets?|pinball'),('play',r'slides?|ball pit|jungle gym|playground|tubes'),('lamp',r'lamp posts?|streetlights?|street lamps?|light poles?'),('pillar',r'pillars?|columns?'),('pipe',r'pipes?|conduit'),('clock',r'clocks?'),('phone',r'phones?|payphones?'),('pump',r'pumps?'),('bin',r'bins?|trash|dumpsters?|cans\b')]
CREATURE=r'spider|moth|rat\b|rats\b|dog|cat\b|cats\b|fish|bird|bug|insect|worm|eel|crab|snail|jelly|slug|lizard|deer|beetle|roach|frog|mice|mouse|creature|animal|crawl|herd|swarm|flock|eels|moths|spiders|dogs|birds|gulls|pigeons|bats?\b|snake|beast|hound|grazers'
def inh(e):
    t=e['inh']; m=re.search(r'\*\*(.+?)\*\*',t); name=m.group(1) if m else ''
    low=t.lower()
    rest=re.sub(r'\*\*','',t)
    sents=re.split(r'(?<=[.!?])\s+',rest)
    kind='watch'
    if re.search(r'swarm|flock|cloud of|tiny|dozens|hundreds',low) and re.search(CREATURE,low): kind='swarm'
    elif re.search(r'herds?|packs?|groups of|crowds?|\d+ (?:to|or) \d+',low) and re.search(CREATURE,low): kind='herd'
    elif re.search(CREATURE,low) and not re.search(r'figure|man\b|woman|person|people|child',low): kind='herd'
    elif re.search(r'follow|chase|hunt|stalk|closer|approach|creep|pursu|drag|grab|run\b|runs\b|charges|lunge|behind you',low): kind='stalk'
    elif re.search(r'voice|voices|sound of|only heard|never seen|unseen|invisible|whisper|footsteps|knock|laugh|singing|hum(s|ming)?\b',low) and not re.search(r'figure|stands|standing|tall|wears|dressed|appears',low): kind='voice'
    elif re.search(r'harmless|waves|hands out|offers|serves|sells|attendant|clerk|janitor|guard|cashier|greets|polite|friendly|helps|sweeps|mops|reads|asks|says|tells|nods|smiles|eating|plays',low): kind='npc'
    elif re.search(r'shadow|silhouette',low): kind='shadow'
    h=6
    if re.search(r'\btall|towering|giant|huge|long-limbed|stretched',low): h=8.5
    if re.search(r'child|small|short|little|kid|toddler|doll|knee-high',low): h=3.6
    col=near(t,[r'skin',r'coat',r'suit',r'uniform',r'dress',r'colou?red',r'figures?'],70)
    faceless=bool(re.search(r'faceless|no face|without (?:a )?face|blank face|smooth face',low))
    cnt=first(r'(\d+) (?:to|or) (\d+)',low) or (12 if kind in('herd',) else 1)
    return dict(name=name,kind=kind,h=h,col=col,faceless=faceless,n=int(min(cnt,40)))
def spec(e):
    n=e['n']; d=e['dims']; L=e['layout']; nl=(e['name']+' '+L).lower(); allt=(nl+' '+e['feel']+' '+d).lower()
    a='rooms'
    for k,rx in ARCH:
        if re.search(rx,nl): a=k;break
    if e['part']==20 and a in('rooms','plain','out'): a='void'
    ceil=first(r'ceilings? (?:height )?(?:of )?(?:about )?(\d+) ft(?: (\d+) in)?',d,ftin) or first(r'(\d+) ft(?: (\d+) in)? ceiling',d,ftin) or first(r'(?:vault|dome|roof|canopy|headroom)\w* (?:at |height )?(\d+) ft',d)
    crawl=first(r'(?:crawl|clear) height (\d+) in',d)
    if crawl: ceil=crawl/12
    if ceil is None and re.search(r'ceiling (\d+)–(\d+) ft',d): ceil=first(r'ceiling (\d+)–(\d+) ft',d)
    outdoor = a=='out' or bool(re.search(r'open sky|no ceiling|night sky|open to the sky|overcast sky',allt))
    if a=='out': outdoor=True
    if ceil is None: ceil= 0 if outdoor else (9 if a not in('plain','seats','aisle','pool') else 16)
    lux=first(r'([\d,]+(?:\.\d+)?) lux',d); K=first(r'(\d{4,5}) K\b',d); F=first(r'(-?\d+) °F',d); hum=first(r'(\d+)% humidity',d)
    db=first(r'(\d+) dB',d); hz=first(r'(\d+) Hz',d)
    fps=[(num(m.group(1)),num(m.group(2))) for m in re.finditer(r'([\d,]+) × ([\d,]+) ft',d)]
    fps=[p for p in fps if min(p)>=16] or []
    fp=max(fps,key=lambda p:p[0]*p[1]) if fps else None
    fpw=fp[0] if fp else None; fpd=fp[1] if fp else None
    if not fp:
        v=first(r'(?:at least|about|over|visible area[^\d]*)?([\d,]+) ft (?:across|long|deep|square)',d)
        if v and v>=40: fpw=fpd=v
    width=first(r'(\d+(?:\.\d+)?) ft wide',d) or first(r'width (\d+) ft',d)
    room=first(r'rooms? (\d+)(?:–\d+)? ft',d) or first(r'(\d+) ft square',d)
    cl=[c.strip() for c in d.split('·')]
    grid=None; every=None; sh=None
    for c in cl:
        lc=c.lower()
        if grid is None and re.search(r'pillar|column|post\b|piers?\b',lc):
            grid=first(r'(?:every|on an? |grid of |apart|centers? )\D{0,12}(\d+) ft',lc) or first(r'(\d+) ft (?:grid|apart|on center|centers)',lc)
        if every is None and re.search(r'troffer|fixture|light|lamp|bulb|\bcans?\b|fluorescent|tube|sconce|pendant|chandelier|strip|globe|lantern',lc):
            every=first(r'every (\d+) ft',lc) or first(r'on an? (\d+) ft grid',lc)
        if sh is None and re.search(r'shel|rack|stack',lc):
            sh=first(r'(\d+) ft (?:tall|high)',lc)
    echo=first(r'echo (?:of )?(?:about )?(\d+(?:\.\d+)?) s',d) or first(r'reverb(?:eration)? (?:of )?(?:about )?(\d+(?:\.\d+)?) s',d)
    fog=first(r'(?:haze|fog|mist|white-out|visibility)[^·]*?(\d[\d,]*) ft',d) if re.search(r'haze|fog|mist|white-out|visibility',d.lower()) else None
    fm=None
    for k,rx in FLOOR:
        if re.search(rx,allt): fm=k;break
    if outdoor and fm in (None,'carpet','tile','lino'): fm='asphalt' if re.search('lot|road|parking|street|highway',nl) else ('grass' if re.search('field|park|yard|lawn|golf|meadow|orchard',nl) else (fm or 'concrete'))
    wm=None
    for k,rx in WALL:
        if re.search(rx,allt): wm=k;break
    props=[k for k,rx in PROPS if re.search(rx,nl)][:6]
    fcol=near(L+' '+d,[r'carpet',r'floor',r'tiles?',r'linoleum'])
    wcol=near(L+' '+d,[r'wallpaper',r'walls?',r'paint',r'panel'])
    cs=colors(e['name']+' '+L)
    accent=COLORS[cs[0]] if cs else None
    night = bool(re.search(r'night|3 a\.m|midnight|dark|after hours|closed|dusk|evening',allt)) and not re.search(r'noon|daylight|sunlit|midday|bright sun',allt)
    rain = bool(re.search(r'\brain|drizzle|downpour|storm',allt))
    snow = bool(re.search(r'snow',allt))
    return dict(n=n,a=a,h=round(ceil,2),out=int(outdoor),lux=lux,K=K,F=F,hum=hum,db=db,hz=hz,fw=fpw,fd=fpd,w=width,room=room,grid=grid,every=every,sh=sh,echo=echo,fog=fog,fm=fm,wm=wm,props=props,fc=fcol,wc=wcol,acc=accent,night=int(night),rain=int(rain),snow=int(snow),inh=inh(e))
import importlib.util
S=[spec(e) for e in C]
try:
    from overrides import FIX
except Exception as ex:
    print('no overrides',ex); FIX={}
for sp in S:
    f=FIX.get(sp['n'])
    if f:
        f=dict(f); inh=f.pop('inh',None); sp.update(f)
        if inh: sp['inh'].update(inh)
        if sp.get('a')=='out': sp['out']=1

json.dump(S,open(H+'specs.json','w'))
import collections
print(collections.Counter(s['a'] for s in S))
part=int(sys.argv[1]) if len(sys.argv)>1 else 1
for s,e in zip(S,C):
    if e['part']!=part: continue
    i=s['inh']
    print(f"{s['n']:3} {e['name'][:34]:34} {s['a']:8} h{s['h']} out{s['out']} lux{s['lux']} K{s['K']} fm={s['fm']} wm={s['wm']} fp={s['fw']}x{s['fd']} w={s['w']} rm={s['room']} pr={','.join(s['props'])} | {i['kind']} {i['name'][:22]} h{i['h']} n{i['n']}")

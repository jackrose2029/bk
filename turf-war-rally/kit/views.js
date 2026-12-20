// AllTurfRally: 300 extra camera views for every engine, every vehicle and both games. Each is a line in a table: where the
// camera sits, what it looks at, how it moves and how wide the lens is, measured in vehicle lengths and heights so a hoverboard
// and a tank are both framed properly. Produced by Jack Orville Rose Jr
(function (G) {
  'use strict';
  const Kit = G.RallyKit = G.RallyKit || {}, cl = (v, a, b) => v < a ? a : v > b ? b : v, R = Math.PI / 180, V = [];
  const add = (g, t, rows) => { for (const r of rows.trim().split('\n')) { const [n, ...f] = r.split('|').map((s) => s.trim()), p = {}; for (const q of (f[0] || '').split(' ')) { const i = q.indexOf('='); if (i > 0) p[q.slice(0, i)] = +q.slice(i + 1); } V.push(Object.assign({ n, g, t, id: n.toLowerCase().replace(/[^a-z0-9]+/g, '-') }, p)); } };
  // following from outside. az = degrees round from directly behind (90 = its right side), d = lengths away, h = heights up, k = how tightly it follows, f = lens, up/ahead = where it looks, lag = swings wide in corners
  add('Chase', 'rig', `
Chase, close|d=1.1 h=1.25 f=72 k=9 ahead=2
Chase, very close|d=0.8 h=1.1 f=80 k=12 ahead=2
Chase, medium|d=1.9 h=1.6 f=64 k=8 ahead=2
Chase, long|d=3.2 h=2.1 f=56 k=7 ahead=2
Chase, longest|d=5 h=2.8 f=48 k=6 ahead=2
Chase, wide lens|d=1 h=1.5 f=98 k=9 ahead=3
Chase, long lens|d=6.5 h=1.9 f=24 k=9 ahead=1
Chase, low and close|d=1.2 h=0.55 f=74 k=10 ahead=2 up=0.7
Chase, low and long|d=2.8 h=0.5 f=52 k=8 ahead=2 up=0.6
Chase, high|d=2.2 h=3.4 f=60 k=7 ahead=3
Chase, very high|d=2.6 h=5.2 f=58 k=6 ahead=4
Chase, loose|d=2.2 h=1.7 f=62 k=2.4 lag=1.6 ahead=1
Chase, very loose|d=2.8 h=2 f=60 k=1.5 lag=0.9 ahead=0.5
Chase, rigid|d=1.7 h=1.4 f=66 k=60 lag=60 ahead=2
Chase, left shoulder|az=-16 d=1.5 h=1.5 f=66 k=9 ahead=4
Chase, right shoulder|az=16 d=1.5 h=1.5 f=66 k=9 ahead=4
Chase, leaning into corners|d=1.9 h=1.5 f=68 k=7 lag=3 roll=0.55 ahead=2
Chase, speed stretch|d=1.4 h=1.4 f=62 k=8 stretch=1 ahead=3
Chase, looking far ahead|d=1.6 h=2.1 f=66 k=8 ahead=14
Chase, looking down|d=1.2 h=3 f=66 k=9 ahead=1`);
  add('Angles', 'rig', `
Left rear corner|az=-38 d=2 h=1.3 f=56 k=8
Right rear corner|az=38 d=2 h=1.3 f=56 k=8
Left rear corner, low|az=-38 d=1.7 h=0.45 f=60 k=9 up=0.6
Right rear corner, low|az=38 d=1.7 h=0.45 f=60 k=9 up=0.6
Left rear corner, high|az=-42 d=2.2 h=3 f=56 k=7
Right rear corner, high|az=42 d=2.2 h=3 f=56 k=7
Left side, close|az=-90 d=1.4 h=0.9 f=56 k=12
Right side, close|az=90 d=1.4 h=0.9 f=56 k=12
Left side, far|az=-90 d=4.2 h=1.3 f=34 k=9
Right side, far|az=90 d=4.2 h=1.3 f=34 k=9
Left side, high|az=-90 d=2.4 h=3.2 f=50 k=8
Right side, high|az=90 d=2.4 h=3.2 f=50 k=8
Left front corner|az=-140 d=2 h=1.1 f=54 k=9
Right front corner|az=140 d=2 h=1.1 f=54 k=9
Left front corner, low|az=-142 d=1.7 h=0.4 f=60 k=10 up=0.6
Right front corner, low|az=142 d=1.7 h=0.4 f=60 k=10 up=0.6
Left front corner, long lens|az=-150 d=6 h=1.1 f=22 k=9
Right front corner, long lens|az=150 d=6 h=1.1 f=22 k=9
Left profile, long lens|az=-90 d=8 h=1 f=18 k=9
Right profile, long lens|az=90 d=8 h=1 f=18 k=9`);
  add('Looking back', 'rig', `
Leading, close|az=180 d=1.4 h=1 f=62 k=10
Leading, medium|az=180 d=2.4 h=1.3 f=54 k=9
Leading, far|az=180 d=4.5 h=1.8 f=42 k=8
Leading, low|az=180 d=1.8 h=0.35 f=60 k=10 up=0.6
Leading, high|az=180 d=2.6 h=3.4 f=54 k=8
Leading, long lens|az=180 d=9 h=1.4 f=15 k=9
Leading, from the left|az=-165 d=2.6 h=1.2 f=50 k=8
Leading, from the right|az=165 d=2.6 h=1.2 f=50 k=8
Leading, loose|az=180 d=3 h=1.5 f=54 k=2.2 lag=1.3`);
  add('Looking back', 'mount', `
Tail, looking back|z=-0.56 y=0.75 yaw=180 pitch=-6 f=78
Tail, low, looking back|z=-0.58 y=0.28 yaw=180 f=84
Roof, looking back|z=-0.1 y=1.14 yaw=180 pitch=-8 f=76
Nose, facing the vehicle|z=1.15 y=0.8 yaw=180 f=62
Roof edge, facing the tail|z=0.55 y=1.35 yaw=180 pitch=-14 f=66
Left mirror, looking back|x=-0.66 z=0.2 y=0.82 yaw=180 f=64
Right mirror, looking back|x=0.66 z=0.2 y=0.82 yaw=180 f=64`);
  // bolted to the vehicle: x = widths to its right, y = heights up, z = lengths forward, yaw and pitch = where it points. It tilts with the ground.
  add('On board', 'mount', `
Front bumper|z=0.54 y=0.32 f=78
Front bumper, left|x=-0.42 z=0.53 y=0.32 f=78
Front bumper, right|x=0.42 z=0.53 y=0.32 f=78
Front bumper, wide lens|z=0.54 y=0.34 f=104
Nose tip, high|z=0.5 y=0.62 pitch=-4 f=74
Hood, centre|z=0.34 y=0.74 pitch=-4 f=72
Hood, left|x=-0.4 z=0.3 y=0.72 pitch=-4 yaw=3 f=72
Hood, right|x=0.4 z=0.3 y=0.72 pitch=-4 yaw=-3 f=72
Roof, front edge|z=0.12 y=1.12 pitch=-4 f=70
Roof, rear edge|z=-0.36 y=1.2 pitch=-7 f=70
Roof, wide lens|z=-0.2 y=1.22 pitch=-8 f=102
Roof, left edge|x=-0.46 z=0 y=1.14 pitch=-5 f=70
Roof, right edge|x=0.46 z=0 y=1.14 pitch=-5 f=70
Roof rack mast|z=-0.1 y=1.9 pitch=-12 f=72
Tail, looking forward|z=-0.75 y=1.25 pitch=-9 f=76
Left door|x=-0.72 z=0.05 y=0.7 yaw=-4 f=74
Right door|x=0.72 z=0.05 y=0.7 yaw=4 f=74
Left side, looking out|x=-0.6 z=0.05 y=0.85 yaw=-78 f=72
Right side, looking out|x=0.6 z=0.05 y=0.85 yaw=78 f=72
Left front wheel|x=-0.95 z=-0.02 y=0.34 yaw=11 f=62
Right front wheel|x=0.95 z=-0.02 y=0.34 yaw=-11 f=62
Left rear wheel|x=-0.95 z=-0.62 y=0.34 yaw=12 f=62
Right rear wheel|x=0.95 z=-0.62 y=0.34 yaw=-12 f=62
Left wheels, from the front|x=-1 z=0.66 y=0.36 yaw=190 f=60
Right wheels, from the front|x=1 z=0.66 y=0.36 yaw=170 f=60
Left outrigger|x=-1.5 z=0.1 y=0.9 yaw=20 pitch=-6 f=76
Right outrigger|x=1.5 z=0.1 y=0.9 yaw=-20 pitch=-6 f=76
Left outrigger, back to front|x=-1.4 z=-0.7 y=0.8 yaw=14 f=70
Right outrigger, back to front|x=1.4 z=-0.7 y=0.8 yaw=-14 f=70
Over the left fender|x=-0.64 z=-0.2 y=0.92 yaw=4 pitch=-7 f=68
Over the right fender|x=0.64 z=-0.2 y=0.92 yaw=-4 pitch=-7 f=68
Helmet height, behind the cab|z=-0.3 y=1.42 pitch=-8 f=64
Ahead of the nose|z=0.85 y=0.6 f=70
Far ahead of the nose|z=1.6 y=0.7 f=64`);
  add('Low to the ground', 'mount', `
Skid plate|z=0.5 y=0.14 f=86
Skid plate, wide lens|z=0.5 y=0.14 f=112
Road skimmer, left|x=-0.62 z=0.35 y=0.12 f=82
Road skimmer, right|x=0.62 z=0.35 y=0.12 f=82
Tail skimmer|z=-1.15 y=0.16 pitch=3 f=72
Tail skimmer, left|x=-0.7 z=-1 y=0.16 yaw=14 pitch=3 f=72
Tail skimmer, right|x=0.7 z=-1 y=0.16 yaw=-14 pitch=3 f=72`);
  add('Low to the ground', 'rig', `
Ground chase|d=1.5 h=0.22 f=78 k=12 ahead=3 up=0.8
Ground chase, wide lens|d=0.95 h=0.22 f=104 k=14 ahead=3 up=0.8
Ground chase, long lens|d=5.5 h=0.26 f=26 k=10 up=0.55
Ground chase, left|az=-28 d=1.6 h=0.22 f=76 k=12 ahead=2 up=0.8
Ground chase, right|az=28 d=1.6 h=0.22 f=76 k=12 ahead=2 up=0.8
Snake, left side|az=-74 d=1.1 h=0.2 f=80 k=13 up=0.7
Snake, right side|az=74 d=1.1 h=0.2 f=80 k=13 up=0.7
Snake, ahead|az=180 d=1.3 h=0.2 f=80 k=13 up=0.8
Ground chase, loose|d=2.1 h=0.24 f=74 k=2.2 lag=1.4 up=0.8
Snake, circling|spin=24 d=1.4 h=0.2 f=78 k=14 up=0.75`);
  // at the roadside. side = metres off the middle of the road, h = metres up, ahead = how far down the road each camera is, size = how big the vehicle fills the picture, rise/drift = the camera moves as you pass
  add('Roadside TV', 'post', `
Marshal, left|side=-5.5 h=1.6 ahead=1.5 size=3.6
Marshal, right|side=5.5 h=1.6 ahead=1.5 size=3.6
Marshal, both sides|side=5.5 alt=1 h=1.6 ahead=1.6 size=3.4
Ditch, left|side=-4.6 h=0.35 ahead=1.4 size=3.2
Ditch, right|side=4.6 h=0.35 ahead=1.4 size=3.2
Ditch, both sides|side=4.6 alt=1 h=0.35 ahead=1.5 size=3.2
Kerb, very close|side=3.7 alt=1 h=0.7 ahead=1.2 size=2.6
Field camera, left|side=-16 h=2.4 ahead=1.9 size=4.4
Field camera, right|side=16 h=2.4 ahead=1.9 size=4.4
Far field, long lens|side=34 alt=1 h=4 ahead=2.2 size=4.2
Grandstand, left|side=-13 h=7 ahead=1.9 size=5
Grandstand, right|side=13 h=7 ahead=1.9 size=5
Tower, left|side=-9 h=13 ahead=2 size=6
Tower, right|side=9 h=13 ahead=2 size=6
Tower, wide shot|side=12 alt=1 h=16 ahead=2.2 size=14
Bridge over the road|side=0 h=7 ahead=2 size=4.5
Gantry, straight down the road|side=0 h=4.6 ahead=2.6 size=3.6
Hillside, wide shot|side=26 alt=1 h=12 ahead=2.2 size=16
Hillside, close shot|side=26 alt=1 h=12 ahead=2.2 size=4.4
Crane, rising|side=7 alt=1 h=1 rise=2.4 ahead=1.8 size=5.5
Crane, dropping|side=7 alt=1 h=15 rise=-2 ahead=1.8 size=5.5
Slider, left|side=-6 h=1.1 drift=3.4 ahead=1.5 size=3.6
Slider, right|side=6 h=1.1 drift=3.4 ahead=1.5 size=3.6
Running beside the road|side=7.5 alt=1 h=1.7 drift=7 ahead=1.2 size=4
Spectator with shaky hands|side=6.5 alt=1 h=1.75 ahead=1.6 size=3 shake=1
Photographer, frozen framing|side=6 alt=1 h=1.2 ahead=1.3 size=0 f=58
Photographer, fisheye|side=4.2 alt=1 h=0.9 ahead=1.2 size=0 f=104
Finish-line lens|side=2.6 alt=1 h=1.5 ahead=3.4 size=3`);
  add('Drone', 'rig', `
Drone, low chase|d=3 h=2.4 f=62 k=3 lag=1.6 bob=0.4 roll=0.5
Drone, high chase|d=4.5 h=6 f=56 k=2.6 lag=1.3 bob=0.8 roll=0.4
Drone, racing|d=1.6 h=1.5 f=92 k=6 lag=3 roll=1
Drone, lazy|d=5 h=4 f=54 k=1.4 lag=0.7 bob=1.2
Drone, left wing|az=-58 d=3.2 h=2.6 f=56 k=3 lag=1.8 bob=0.5 roll=0.4
Drone, right wing|az=58 d=3.2 h=2.6 f=56 k=3 lag=1.8 bob=0.5 roll=0.4
Drone, backing away|az=180 d=4 h=2.6 f=56 k=3 lag=1.4 bob=0.6
Drone, backing away high|az=180 d=5 h=6.5 f=54 k=2.6 lag=1.2 bob=0.8
Drone, weaving|d=3 h=2.4 f=66 k=4 lag=2 weave=34
Drone, wide weave|d=4.4 h=4 f=60 k=3 lag=1.6 weave=70
Drone, treetops|d=5.5 h=11 f=52 k=2.4 lag=1.1 bob=1 ahead=4
Drone, dive and climb|d=3.4 h=3.6 f=62 k=3.4 lag=1.8 surge=0.75
Drone, in and out|d=3.4 h=2.4 f=60 k=4 lag=2 breathe=0.6
Drone, over the shoulder left|az=-24 d=2.2 h=2 f=64 k=4 lag=2 bob=0.3 roll=0.5 ahead=5
Drone, over the shoulder right|az=24 d=2.2 h=2 f=64 k=4 lag=2 bob=0.3 roll=0.5 ahead=5
Drone, scouting the next corner|d=4 h=5 f=60 k=3 lag=1.6 ahead=18`);
  add('Orbit', 'rig', `
Orbit, slow|spin=12 d=2.2 h=1.5 f=54 k=12
Orbit, slow the other way|spin=-12 d=2.2 h=1.5 f=54 k=12
Orbit, fast|spin=42 d=2 h=1.3 f=58 k=14
Orbit, low|spin=16 d=1.7 h=0.35 f=64 k=13 up=0.6
Orbit, high|spin=14 d=2.8 h=3.6 f=52 k=10
Orbit, far|spin=9 d=5.5 h=2.6 f=40 k=9
Orbit, long lens|spin=8 d=9 h=1.8 f=17 k=10
Orbit, tight|spin=20 d=1.15 h=1 f=78 k=14
Orbit, rising and falling|spin=18 d=2.6 h=2.6 f=56 k=10 surge=0.85
Swing behind, side to side|weave=48 wrate=0.4 d=2 h=1.4 f=62 k=10
Orbit, wide lens|spin=15 d=1.2 h=1.2 f=102 k=14
Orbit, in and out|spin=14 d=2.8 h=1.7 f=54 k=11 breathe=0.8
Swing across the front|az=180 weave=48 wrate=0.4 d=2.2 h=1.2 f=58 k=10`);
  add('Helicopter', 'rig', `
Helicopter, behind|d=9 h=16 f=34 k=1.8 lag=0.8 bob=1.5 m=1
Helicopter, left|az=-80 d=10 h=14 f=34 k=1.8 lag=0.8 bob=1.5 m=1
Helicopter, right|az=80 d=10 h=14 f=34 k=1.8 lag=0.8 bob=1.5 m=1
Helicopter, ahead|az=180 d=11 h=14 f=34 k=1.8 lag=0.8 bob=1.5 m=1
Helicopter, close|d=6 h=9 f=46 k=2.2 lag=1 bob=1 m=1
Helicopter, high and wide|d=14 h=34 f=44 k=1.4 lag=0.6 bob=2 m=1
Helicopter, long lens|d=22 h=26 f=13 k=1.6 lag=0.6 bob=1 m=1
Helicopter, circling|spin=7 d=11 h=15 f=36 k=2 bob=1.5 m=1
Helicopter, circling high|spin=5 d=16 h=32 f=36 k=1.6 bob=2 m=1
Helicopter, skimming|d=12 h=5 f=40 k=2 lag=0.9 bob=1 m=1`);
  // straight down. h = metres up, turn = 1 keeps your direction at the top, 0 keeps north at the top, lead = looks down the road, tilt = degrees off vertical
  add('Overhead', 'top', `
Overhead, close|h=14 turn=1 f=46
Overhead, medium|h=26 turn=1 f=46
Overhead, high|h=48 turn=1 f=46
Overhead, satellite|h=110 turn=1 f=40
Overhead, seeing ahead|h=34 turn=1 lead=12 f=50
Overhead, seeing far ahead|h=70 turn=1 lead=26 f=48
Overhead, tilted|h=22 turn=1 tilt=24 f=50
Overhead, tilted more|h=20 turn=1 tilt=42 f=52
Overhead, north up, close|h=16 turn=0 f=46
Overhead, north up, medium|h=32 turn=0 f=46
Overhead, north up, high|h=64 turn=0 f=46
Overhead, north up, satellite|h=140 turn=0 f=40
Overhead, turning slowly|h=30 turn=1 spin=8 f=46
Corner of the sky|h=26 turn=0 tilt=45 f=40
Corner of the sky, far|h=52 turn=0 tilt=45 f=36
Corner of the sky, long lens|h=90 turn=0 tilt=50 f=12
Toy box|h=44 turn=0 tilt=38 f=20
Toy box, following|h=44 turn=1 tilt=38 f=20`);
  // 100 more: cinematic chase, cockpit, more helicopters and drones, roadside spots and overheads
  add('Cinematic', 'rig', `
Cinematic, right shoulder|az=22 d=1.7 h=1.3 f=58 k=7 lag=2.4 ahead=5
Cinematic, left shoulder|az=-22 d=1.7 h=1.3 f=58 k=7 lag=2.4 ahead=5
Cinematic, low right|az=30 d=1.3 h=0.4 f=70 k=10 up=0.6 ahead=3
Cinematic, low left|az=-30 d=1.3 h=0.4 f=70 k=10 up=0.6 ahead=3
Cinematic, wide right|az=48 d=3 h=1.8 f=48 k=6 lag=1.8
Cinematic, wide left|az=-48 d=3 h=1.8 f=48 k=6 lag=1.8
Cinematic, telephoto chase|d=9 h=2 f=18 k=8 ahead=2
Cinematic, telephoto low|d=8 h=0.5 f=20 k=8 up=0.6
Cinematic, wide angle|d=0.9 h=1.2 f=100 k=11 ahead=3
Cinematic, banking|d=2 h=1.5 f=64 k=7 lag=2.6 roll=0.9 ahead=3
Cinematic, swing out|d=2.2 h=1.4 f=60 k=4 lag=1 ahead=2
Cinematic, hard follow|d=1.5 h=1.2 f=70 k=30 lag=30 ahead=3
Cinematic, floating|d=2.6 h=2.2 f=56 k=2 lag=1.1 bob=0.5
Cinematic, breathing|d=2 h=1.6 f=62 k=8 breathe=0.7
Cinematic, rising|d=2.2 h=2 f=60 k=7 surge=0.6
Cinematic, side swing|weave=30 wrate=0.5 d=2 h=1.3 f=60 k=8
Cinematic, three quarter front left|az=-150 d=2.4 h=1.2 f=52 k=8
Cinematic, three quarter front right|az=150 d=2.4 h=1.2 f=52 k=8
Cinematic, chase from above|d=2.4 h=4.4 f=58 k=7 ahead=6
Cinematic, speed stretch wide|d=1.2 h=1.3 f=72 k=9 stretch=1 ahead=4`);
  add('Cockpit', 'mount', `
Driver's eyes|x=-0.18 z=0.02 y=0.82 pitch=-3 f=70
Driver's eyes, wide|x=-0.18 z=0.02 y=0.82 pitch=-3 f=95
Driver's eyes, narrow|x=-0.18 z=0.02 y=0.82 pitch=-2 f=52
Co-driver's eyes|x=0.18 z=0.02 y=0.82 pitch=-3 f=72
Helmet cam|x=-0.18 z=-0.02 y=0.88 pitch=-6 f=84
Co-driver helmet cam|x=0.18 z=-0.02 y=0.88 yaw=8 pitch=-14 f=84
Behind the seats|z=-0.22 y=0.86 pitch=-4 f=88
Dash cam, facing the crew|z=0.22 y=0.78 yaw=180 pitch=-6 f=86
Steering column|x=-0.18 z=0.12 y=0.62 yaw=180 pitch=12 f=78
Footwell|x=-0.18 z=0.1 y=0.38 pitch=-8 f=90
Left pillar, across the cabin|x=-0.4 z=0.16 y=0.9 yaw=140 pitch=-12 f=84
Right pillar, across the cabin|x=0.4 z=0.16 y=0.9 yaw=-140 pitch=-12 f=84
Rear window, looking forward|z=-0.32 y=0.95 pitch=-6 f=80
Roof camera mast|z=0 y=1.7 pitch=-14 f=92
Roof camera mast, looking back|z=0 y=1.7 yaw=180 pitch=-16 f=92
Gear lever|z=-0.02 y=0.55 yaw=200 pitch=-30 f=88
Mirror, inside|z=0.2 y=0.92 yaw=180 pitch=-4 f=70
Left B-pillar, looking out|x=-0.45 z=-0.05 y=0.85 yaw=-70 f=76
Right B-pillar, looking out|x=0.45 z=-0.05 y=0.85 yaw=70 f=76
Bonnet badge|z=0.48 y=0.55 pitch=-2 f=76`);
  add('Helicopter', 'rig', `
Helicopter, behind and low|d=8 h=9 f=38 k=1.9 lag=0.8 bob=1.2 m=1
Helicopter, behind and high|d=10 h=24 f=36 k=1.6 lag=0.7 bob=1.6 m=1
Helicopter, left and high|az=-80 d=12 h=24 f=34 k=1.6 lag=0.7 bob=1.6 m=1
Helicopter, right and high|az=80 d=12 h=24 f=34 k=1.6 lag=0.7 bob=1.6 m=1
Helicopter, ahead and high|az=180 d=13 h=24 f=34 k=1.6 lag=0.7 bob=1.6 m=1
Helicopter, rear left|az=-40 d=10 h=15 f=36 k=1.8 lag=0.8 bob=1.4 m=1
Helicopter, rear right|az=40 d=10 h=15 f=36 k=1.8 lag=0.8 bob=1.4 m=1
Helicopter, news chopper|d=20 h=46 f=22 k=1.3 lag=0.5 bob=2 m=1
Helicopter, circling slow|spin=4 d=13 h=20 f=36 k=1.8 bob=1.6 m=1
Helicopter, tight follow|d=5 h=7 f=50 k=2.6 lag=1.2 bob=0.8 m=1`);
  add('Drone', 'rig', `
Drone, low and fast|d=2 h=1.2 f=86 k=6 lag=3 roll=0.8
Drone, chase high and wide|d=5.5 h=7 f=60 k=2.6 lag=1.2 bob=0.6
Drone, left orbit|spin=10 d=4 h=3 f=58 k=6 bob=0.4
Drone, right orbit|spin=-10 d=4 h=3 f=58 k=6 bob=0.4
Drone, hovering ahead|az=180 d=5 h=3.2 f=56 k=3 lag=1.4 bob=0.5
Drone, scouting ahead high|d=5 h=9 f=58 k=2.6 lag=1.2 ahead=24
Drone, side by side left|az=-90 d=3 h=1.6 f=60 k=5 lag=2 bob=0.3
Drone, side by side right|az=90 d=3 h=1.6 f=60 k=5 lag=2 bob=0.3
Drone, pull back|d=4 h=3 f=56 k=3 breathe=1 bob=0.5
Drone, treetop weave|d=5 h=10 f=54 k=2.6 lag=1.2 weave=40`);
  add('Roadside TV', 'post', `
Corner marshal|side=6.2 alt=1 h=1.7 ahead=1.4 size=3.4
Photographer, crouching|side=4.8 alt=1 h=0.6 ahead=1.3 size=2.8
Fans on the bank, left|side=-11 h=4 ahead=1.8 size=4.4
Fans on the bank, right|side=11 h=4 ahead=1.8 size=4.4
Long lens across the valley|side=40 alt=1 h=8 ahead=2.4 size=4
Hedge, very close|side=3.4 alt=1 h=1 ahead=1.1 size=2.4
Tree house|side=8 alt=1 h=9 ahead=1.8 size=4.6
Water splash camera|side=4 alt=1 h=0.25 ahead=1.2 size=2.6
Jump landing|side=7 alt=1 h=0.5 ahead=1.4 size=3.2
Cable cam over the road|side=0 h=11 drift=6 ahead=2 size=5`);
  add('Overhead', 'top', `
Overhead, very close|h=9 turn=1 f=50
Overhead, chase tilt|h=18 turn=1 tilt=30 lead=4 f=50
Overhead, high tilt|h=40 turn=1 tilt=30 f=44
Overhead, north up, tilted|h=28 turn=0 tilt=30 f=44
Overhead, map view|h=200 turn=0 f=36
Overhead, map view following|h=200 turn=1 f=36
Overhead, seeing very far ahead|h=110 turn=1 lead=45 f=46
Toy box, close|h=30 turn=0 tilt=38 f=20
Toy box, chase|h=30 turn=1 tilt=38 f=20
Overhead, slow spin|h=40 turn=1 spin=4 f=46`);
  add('Chase', 'rig', `
Chase, bumper height|d=1.3 h=0.7 f=70 k=10 ahead=2 up=0.7
Chase, tall and close|d=1 h=2 f=72 k=10 ahead=2
Chase, far and low|d=4 h=0.9 f=44 k=7 ahead=2
Chase, medium wide|d=1.8 h=1.6 f=84 k=8 ahead=2
Chase, medium narrow|d=3.6 h=1.8 f=38 k=8 ahead=2
Chase, swinging|d=2 h=1.5 f=64 k=3 lag=1.2 ahead=2
Chase, tight rigid|d=1.2 h=1.2 f=72 k=60 lag=60 ahead=2
Chase, over the roof|d=1.4 h=2.4 f=66 k=9 ahead=8
Chase, high and far|d=4 h=4.5 f=52 k=6 ahead=4
Chase, lazy|d=2.4 h=1.8 f=60 k=1.8 lag=0.8 ahead=1`);
  add('Angles', 'rig', `
Left quarter, mid height|az=-60 d=2.2 h=1.6 f=54 k=8
Right quarter, mid height|az=60 d=2.2 h=1.6 f=54 k=8
Left quarter, long lens|az=-55 d=7 h=1.4 f=22 k=8
Right quarter, long lens|az=55 d=7 h=1.4 f=22 k=8
Left front, high|az=-130 d=2.4 h=3 f=52 k=8
Right front, high|az=130 d=2.4 h=3 f=52 k=8
Left side, wheel height|az=-90 d=1.8 h=0.3 f=62 k=11 up=0.5
Right side, wheel height|az=90 d=1.8 h=0.3 f=62 k=11 up=0.5
Head-on, low|az=180 d=2.2 h=0.5 f=56 k=9 up=0.6
Head-on, long lens|az=180 d=12 h=1.2 f=12 k=9`);
  add('Film', 'cut', `
Film, on board|set=1
Film, roadside|set=2
Film, from the air|set=3
Film, low and fast|set=4
Film, quick cuts|set=5 len=2
Film, long takes|set=5 len=10
Film, portraits|set=6
Film, anything goes|set=7`);
  Kit.VIEWS = V; Kit.viewById = Object.fromEntries(V.map((v) => [v.id, v])); Kit.VIEW_GROUPS = [...new Set(V.map((v) => v.g))];
  const SETS = { 1: (v) => v.g === 'On board', 2: (v) => v.g === 'Roadside TV', 3: (v) => ['Drone', 'Helicopter'].includes(v.g), 8: (v) => ['Cinematic', 'Cockpit'].includes(v.g), 4: (v) => v.g === 'Low to the ground', 5: (v) => v.t === 'rig' || v.t === 'post', 6: (v) => ['Looking back', 'Orbit', 'Angles'].includes(v.g), 7: (v) => v.t !== 'cut' };

  // ------------------------------------------------------------------ flying them. s: {x,y,z,yaw,v,L,W,H} on the ground; ground(x,z); road(metres ahead, sideways) -> [x,y,z]. Gives back the lens angle.
  const st = { id: '', t: 0, yaw: 0, p: null, post: null, side: 1, cut: null, cutT: 0, r: 0, dy: 0 };
  Kit.view = null; Kit.viewDims = () => null;
  const fly = (v, cam, s, dt, ground, road, jump) => {
    const L = Math.max(1.3, s.L || 2), W = Math.max(0.5, s.W || 1), H = Math.max(0.6, s.H || 1.4), sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), place = (x, y, z, m = 0.25) => cam.position.set(x, Math.max(y, ground(x, z) + m), z); cam.up.set(0, 1, 0); cam.rotation.order = 'XYZ';
    const fresh = jump || st.id !== v.id; if (fresh) { st.id = v.id; st.t = 0; st.yaw = s.yaw; st.p = null; st.post = null; st.r = 0; } st.t += dt;
    let e = s.yaw - st.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const turn = e; st.yaw += e * Math.min(1, dt * (v.lag || 6)); if (fresh) st.yaw = s.yaw;
    if (v.t === 'rig') { const w = v.weave ? v.weave * Math.sin(st.t * (v.wrate || 0.7)) : 0, a = st.yaw + Math.PI + ((v.az || 0) + w + (v.spin || 0) * st.t) * -R, big = v.m ? 1 : Math.max(L, H * 1.15), d = (v.m ? v.d * 2.2 + L : 0.9 + v.d * big) * (1 + (v.stretch ? cl(s.v / 60, 0, 0.8) : 0) + (v.breathe ? v.breathe * 0.5 * Math.sin(st.t * 0.6) : 0)), h = (v.m ? v.h * 1.6 : v.h * Math.max(H, 1.05)) * (v.surge ? 1 + v.surge * Math.sin(st.t * 0.55) : 1) + (v.bob ? Math.sin(st.t * 0.9) * v.bob * 0.35 : 0);
      const tx = s.x + Math.sin(a) * d, ty = s.y + h, tz = s.z + Math.cos(a) * d, k = v.spin ? 1 : Math.min(1, dt * (v.k || 8)); if (!st.p) st.p = [tx, ty, tz]; // carried along with the vehicle, so speed never leaves the camera behind
      if (st.o && !fresh) { st.p[0] += s.x - st.o[0]; st.p[1] += (s.y - st.o[1]) * 0.85; st.p[2] += s.z - st.o[2]; } st.o = [s.x, s.y, s.z]; st.p[0] += (tx - st.p[0]) * k; st.p[1] += (ty - st.p[1]) * Math.min(1, k * 1.2); st.p[2] += (tz - st.p[2]) * k; place(st.p[0], st.p[1], st.p[2], 0.22); const ah = v.ahead || 0, q = ah > 6 ? road(ah + s.v * 0.5, 0) : null, up = (v.up == null ? 0.55 : v.up) * H; if (q) cam.lookAt((s.x + q[0]) / 2, (s.y + up + q[1]) / 2, (s.z + q[2]) / 2); else cam.lookAt(s.x + sy * ah * 0.5, s.y + up, s.z + cy * ah * 0.5);
      if (v.roll) { st.r += (cl(-turn * v.roll, -0.35, 0.35) - st.r) * Math.min(1, dt * 4); cam.rotateZ(st.r); } return cl((v.f || 60) + (v.stretch ? cl(s.v * 0.45, 0, 26) : 0), 10, 115); }
    if (v.t === 'mount') { const lx = (v.x || 0) * W, ly = (v.y || 1) * H, lz = (v.z || 0) * L, ax = L * 0.5, gf = ground(s.x + sy * ax, s.z + cy * ax), gb = ground(s.x - sy * ax, s.z - cy * ax), gr = ground(s.x - cy * W, s.z + sy * W), gl = ground(s.x + cy * W, s.z - sy * W), P = Math.abs(gf - gb) < L ? Math.atan2(gf - gb, L) : 0, Q = Math.abs(gr - gl) < W * 1.5 ? Math.atan2(gr - gl, W * 2) : 0; if (fresh) { st.pt = P; st.rl = Q; } st.pt += (P - st.pt) * Math.min(1, dt * 9); st.rl += (Q - st.rl) * Math.min(1, dt * 9);
      place(s.x + sy * lz - cy * lx, s.y + ly * Math.cos(st.pt) + lz * Math.sin(st.pt) + lx * Math.sin(st.rl), s.z + cy * lz + sy * lx, 0.1); const a = s.yaw - (v.yaw || 0) * R, c = Math.cos((v.yaw || 0) * R), p = (v.pitch || 0) * R + st.pt * c, jig = Math.min(1, s.v / 26) * 0.0032; cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(p), cam.position.y + Math.sin(p) + Math.sin(st.t * 43) * jig, cam.position.z + Math.cos(a) * Math.cos(p)); cam.rotateZ(-st.rl * c); return v.f; }
    if (v.t === 'post') { const lead = (14 + s.v * v.ahead), q = st.post; let next = !q; if (q) { const dx = s.x - q[0], dz = s.z - q[2], past = dx * sy + dz * cy, far = Math.hypot(dx, dz); next = past > 10 + s.v * 0.55 + Math.abs(v.side) * 0.5 || far > lead * 2.1 + 70 || st.pt2 > 15; } st.pt2 = (st.pt2 || 0) + dt; if (next) { if (v.alt) st.side = -st.side; else st.side = 1; const m0 = road(lead, 0), m1 = road(lead, 1), hand = (m1[0] - m0[0]) * -cy + (m1[2] - m0[2]) * sy < 0 ? -1 : 1, /* which way this engine counts sideways */ sd = v.side * st.side * hand, a = road(lead, sd), b = road(lead + 4, sd); st.post = [a[0], Math.max(a[1], ground(a[0], a[2])), a[2], b[0] - a[0], b[2] - a[2]]; st.pt2 = 0; }
      const p = st.post, l = Math.hypot(p[3], p[4]) || 1, m = (v.drift || 0) * (st.pt2 - 1), j = v.shake ? 0.05 : 0; place(p[0] + p[3] / l * m, p[1] + v.h + cl((v.rise || 0) * st.pt2, -v.h + 0.8, 20) + Math.sin(st.t * 7.3) * j, p[2] + p[4] / l * m, 0.35); const D = Math.hypot(s.x - cam.position.x, s.y - cam.position.y, s.z - cam.position.z); cam.lookAt(s.x + Math.sin(st.t * 2.7) * j * 3, s.y + H * 0.5 + Math.sin(st.t * 3.9) * j * 3, s.z); return v.size ? cl(2 * Math.atan(v.size * Math.max(L, H) / 2.1 / Math.max(3, D)) / R, 7, 74) : v.f; }
    if (v.t === 'top') { const a = (v.turn ? st.yaw : 0) + (v.spin || 0) * st.t * R, f = [Math.sin(a), Math.cos(a)], ti = (v.tilt || 0) * R, b = Math.sin(ti) * v.h, ld = v.lead || 0, cx = s.x + f[0] * ld, cz = s.z + f[1] * ld; place(cx - f[0] * b, s.y + Math.cos(ti) * v.h + H, cz - f[1] * b, 4); if (!v.tilt) cam.up.set(f[0], 0, f[1]); cam.lookAt(cx, s.y + (v.tilt ? H * 0.5 : 0), cz); return v.f; }
    return 60;
  };
  // changes between shots for the Film views, then flies whichever is current
  const run = (v, cam, s, dt, ground, road) => { const D = Kit.viewDims() || [], q = Object.assign({}, s, D[0] ? { W: D[0], L: D[1], H: D[2] } : {}), jump = dt > 0.5 || (st.o && Math.hypot(st.o[0] - s.x, st.o[2] - s.z) > 60); if (jump) { st.o = null; st.post = null; } let k = v;
    if (v.t === 'cut') { st.cutT -= dt; if (!st.cut || st.cutOf !== v.id || st.cutT <= 0 || jump) { const pool = V.filter((o) => o.t !== 'cut' && SETS[v.set](o)); let n; do n = pool[Math.random() * pool.length | 0]; while (n === st.cut); st.cut = n; st.cutOf = v.id; st.cutT = (v.len || 4.5) * (0.8 + Math.random() * 0.5); } k = st.cut; }
    const f = fly(k, cam, q, Math.min(dt, 0.1), ground, road, jump); st.o = st.o && k.t === 'rig' ? st.o : [s.x, s.y, s.z]; return f; };
  const cam0 = Kit.camera; Kit.camera = (name, cam, s, dt, ground, road) => name === 'From the views list' || (Kit.view && name === Kit.view.n) ? run(Kit.view || V[0], cam, s, dt, ground, road) : cam0(name, cam, s, dt, ground, road);
  if (Kit.CAMS) Kit.CAMS.push('From the views list'); Kit.flyView = run; Kit.viewState = st;
})(typeof globalThis !== 'undefined' ? globalThis : window);

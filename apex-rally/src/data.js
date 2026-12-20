// Rallies, cars, times of day and quality tiers.

export const LOCATIONS = [
  { id: 'fin', name: 'Finland', title: 'Lakeland gravel', surface: 'gravel', roadW: 7.4, len: [4200, 6200],
    amp: 30, scale: 700, ridgeAmp: 8, detail: 2.2, smoothM: 22, maxGrade: 0.12, crests: 2.8, crestH: 1.5,
    curves: { rmin: 45, rmax: 320, straight: 0.32, slen: 1.2, hairpin: 0 }, water: 0.2,
    trees: { types: ['pine', 'pine', 'spruce', 'birch'], density: 1.0, far: 0.45 }, rocks: 0.25,
    grass: { density: 0.75, base: '#2c4318', tip: '#9aa94a' },
    col: { g1: '#4a6a2a', g2: '#6f7d36', rock: '#76705f', verge: '#8f7a58', bed: '#5d5a48' },
    road: { base: '#a38a66', dark: '#77624a', light: '#c9b38e' }, dust: '#c2a985',
    mu: 0.82, B: 6.5, offMu: 0.6, rough: 0.05, bankK: 0, snowBank: 0, mountains: 380, fog: 0.6,
    sky: { t: 5, r: 1.4 }, time: 'sunset',
    stages: ['Kivijärvi', 'Ylämaa Crest', 'Peltola', 'Mustalahti', 'Rautaharju', 'Koivumäki'] },
  { id: 'swe', name: 'Sweden', title: 'Arctic snow', surface: 'snow', roadW: 7.0, len: [4000, 6000],
    amp: 22, scale: 600, ridgeAmp: 6, detail: 1.6, smoothM: 22, maxGrade: 0.11, crests: 1.6, crestH: 1.2,
    curves: { rmin: 50, rmax: 280, straight: 0.35, slen: 1.1, hairpin: 0 }, water: 0.14, ice: true,
    trees: { types: ['spruce', 'pine', 'spruce'], density: 1.0, far: 0.5, snowy: true }, rocks: 0.12,
    grass: { density: 0 },
    col: { g1: '#e8edf2', g2: '#d3dbe3', rock: '#55585c', verge: '#d8dde2', bed: '#cfdce5' },
    road: { base: '#dfe5ea', dark: '#8a8178', light: '#f6f8fa' }, dust: '#f2f6fb',
    mu: 0.72, B: 5.2, offMu: 0.42, rough: 0.03, bankK: 0, snowBank: 0.9, mountains: 300, fog: 0.75,
    sky: { t: 2, r: 1.0 }, time: 'morning', snowfall: true,
    stages: ['Frostvallen', 'Björkberget', 'Isvägen', 'Norrskog', 'Älgsjön', 'Vinterby'] },
  { id: 'mon', name: 'Monte Carlo', title: 'Alpine tarmac', surface: 'tarmac', roadW: 6.8, len: [3800, 5600],
    amp: 140, scale: 1100, ridgeAmp: 60, detail: 3.0, smoothM: 28, maxGrade: 0.11, crests: 0, crestH: 0,
    curves: { rmin: 22, rmax: 160, straight: 0.2, slen: 0.8, hairpin: 0.12 }, water: 0,
    trees: { types: ['pine', 'spruce'], density: 0.35, far: 0.5 }, rocks: 0.8,
    grass: { density: 0.35, base: '#38481f', tip: '#a3a36a' },
    col: { g1: '#5e6b3e', g2: '#8a8a5c', rock: '#8a857b', verge: '#6a6458', bed: '#6a6458', snow: '#eef2f5' }, snowLine: 150,
    road: { base: '#3b3c3f', dark: '#242528', light: '#56575a', lines: 'edge' }, dust: '#9a9a9a',
    mu: 1.12, B: 11, offMu: 0.55, rough: 0.012, bankK: 4, snowBank: 0, mountains: 1400, fog: 0.5,
    sky: { t: 3, r: 1.3 }, time: 'sunset',
    stages: ["Col de l'Aigle", 'Sisteron Hairpins', 'Pré-Haut', 'Les Clues', 'Col de Vence', 'Saint-Arnoux'] },
  { id: 'wal', name: 'Wales', title: 'Forest mud', surface: 'gravel', roadW: 6.6, len: [3800, 5800],
    amp: 40, scale: 650, ridgeAmp: 10, detail: 2.4, smoothM: 20, maxGrade: 0.13, crests: 1.5, crestH: 1.1,
    curves: { rmin: 30, rmax: 220, straight: 0.25, slen: 0.9, hairpin: 0.02 }, water: 0,
    trees: { types: ['spruce', 'spruce', 'pine', 'oak'], density: 1.0, far: 0.7 }, rocks: 0.3,
    grass: { density: 0.9, base: '#22351a', tip: '#6c8a3a' },
    col: { g1: '#3e5a2a', g2: '#55693a', rock: '#5e5d58', verge: '#5a4a38', bed: '#4a4438' },
    road: { base: '#6f5f4d', dark: '#46392d', light: '#8f7d67' }, dust: '#7d6c58', wet: true,
    mu: 0.7, B: 5.5, offMu: 0.5, rough: 0.07, bankK: 0, snowBank: 0, mountains: 300, fog: 2.2,
    sky: { t: 10, r: 3 }, time: 'noon', overcast: true,
    stages: ['Coed Ddu', 'Llyn Garw', 'Cwm Haf', 'Bryn Mawr', 'Pant Gwyn', 'Nant Uchaf'] },
  { id: 'ken', name: 'Kenya', title: 'Savanna safari', surface: 'gravel', roadW: 7.8, len: [4500, 6500],
    amp: 25, scale: 1200, ridgeAmp: 6, detail: 1.6, smoothM: 30, maxGrade: 0.1, crests: 1.2, crestH: 1.2,
    curves: { rmin: 60, rmax: 420, straight: 0.45, slen: 1.6, hairpin: 0 }, water: 0,
    trees: { types: ['acacia'], density: 0.2, far: 0.6 }, rocks: 0.4,
    grass: { density: 1.0, base: '#6b5a2a', tip: '#dcc57c' },
    col: { g1: '#9c8450', g2: '#b59a5e', rock: '#7a5a44', verge: '#a5583a', bed: '#7a5a44' },
    road: { base: '#b0603c', dark: '#844126', light: '#d28658' }, dust: '#c97a52',
    mu: 0.74, B: 6, offMu: 0.6, rough: 0.09, bankK: 0, snowBank: 0, mountains: 700, fog: 0.5,
    sky: { t: 8, r: 1.2 }, time: 'morning',
    stages: ['Olkaria Flats', 'Kedong Valley', 'Elmenteita Shore', 'Malewa Gorge', "Hell's Gate Run", 'Soysambu Dust'] },
  { id: 'gre', name: 'Greece', title: 'Rocky mountains', surface: 'gravel', roadW: 6.8, len: [3800, 5600],
    amp: 90, scale: 900, ridgeAmp: 30, detail: 2.8, smoothM: 24, maxGrade: 0.12, crests: 0.8, crestH: 1.0,
    curves: { rmin: 28, rmax: 200, straight: 0.22, slen: 0.9, hairpin: 0.05 }, water: 0,
    trees: { types: ['olive', 'pine', 'bush'], density: 0.35, far: 0.5 }, rocks: 1.0,
    grass: { density: 0.5, base: '#5a582a', tip: '#bcb06c' },
    col: { g1: '#8e8456', g2: '#a89d6c', rock: '#b9b2a3', verge: '#c2b59a', bed: '#9d917b' },
    road: { base: '#c9bea7', dark: '#9a8e78', light: '#e6ddc9' }, dust: '#d9ceb5',
    mu: 0.76, B: 6, offMu: 0.55, rough: 0.1, bankK: 0, snowBank: 0, mountains: 900, fog: 0.45,
    sky: { t: 3, r: 1.0 }, time: 'noon',
    stages: ['Kalyvia', 'Elatia Ridge', 'Pyrgos Climb', 'Agia Sotira', 'Loutraki Hills', 'Mount Gerania'] },
  { id: 'jap', name: 'Japan', title: 'Forest tarmac', surface: 'tarmac', roadW: 6.2, len: [3600, 5400],
    amp: 70, scale: 800, ridgeAmp: 25, detail: 2.4, smoothM: 24, maxGrade: 0.11, crests: 0.4, crestH: 0.6,
    curves: { rmin: 25, rmax: 170, straight: 0.2, slen: 0.8, hairpin: 0.06 }, water: 0,
    trees: { types: ['cedar', 'cedar', 'oak'], density: 1.0, far: 0.7 }, rocks: 0.2,
    grass: { density: 0.8, base: '#284a1c', tip: '#7fa84a' },
    col: { g1: '#3f6a2c', g2: '#5a7d34', rock: '#6a6a62', verge: '#4e5a3a', bed: '#4e5a3a' },
    road: { base: '#47494c', dark: '#2e3033', light: '#606265', lines: 'center' }, dust: '#a0a0a0',
    mu: 1.08, B: 11, offMu: 0.5, rough: 0.012, bankK: 3, snowBank: 0, mountains: 900, fog: 1.4,
    sky: { t: 4, r: 1.6 }, time: 'morning',
    stages: ['Isegami Pass', 'Shitara Mist', 'Nukata Ridge', 'Inabu Forest', 'Kounoyama', 'Mikawa Coast'] },
  { id: 'chl', name: 'Chile', title: 'Andes gravel', surface: 'gravel', roadW: 7.2, len: [4000, 6000],
    amp: 60, scale: 900, ridgeAmp: 20, detail: 2.2, smoothM: 24, maxGrade: 0.12, crests: 1.4, crestH: 1.2,
    curves: { rmin: 35, rmax: 260, straight: 0.3, slen: 1.0, hairpin: 0.02 }, water: 0,
    trees: { types: ['eucalyptus', 'pine', 'pine'], density: 0.6, far: 0.5 }, rocks: 0.4,
    grass: { density: 0.7, base: '#485126', tip: '#a8a660' },
    col: { g1: '#68703a', g2: '#857f4a', rock: '#6e655c', verge: '#5c4b3c', bed: '#5c4b3c', snow: '#f1f4f7' }, snowLine: 9999,
    road: { base: '#5d5047', dark: '#3d332c', light: '#7d6e62' }, dust: '#8a7a6a',
    mu: 0.78, B: 6, offMu: 0.55, rough: 0.06, bankK: 0, snowBank: 0, mountains: 2200, fog: 0.4,
    sky: { t: 4, r: 1.5 }, time: 'sunset',
    stages: ['Bío Bío Run', 'Lircay Pines', 'Rere Valley', 'Pulpería Climb', 'Santa Juana', 'Laja Ridge'] },
  { id: 'sar', name: 'Sardinia', title: 'Coastal sand', surface: 'gravel', roadW: 6.4, len: [3600, 5400],
    amp: 45, scale: 600, ridgeAmp: 14, detail: 2.0, smoothM: 22, maxGrade: 0.12, crests: 1.2, crestH: 1.0,
    curves: { rmin: 25, rmax: 180, straight: 0.22, slen: 0.8, hairpin: 0.03 }, water: 0.26,
    trees: { types: ['bush', 'olive', 'pine', 'bush'], density: 0.55, far: 0.5 }, rocks: 0.6,
    grass: { density: 0.6, base: '#4c582a', tip: '#bdb26c' },
    col: { g1: '#7a7a44', g2: '#9a9254', rock: '#a39a88', verge: '#d1b88a', bed: '#c8b48a' },
    road: { base: '#d6bf8f', dark: '#b0986a', light: '#efe0bb' }, dust: '#e2cfa3',
    mu: 0.7, B: 5.5, offMu: 0.55, rough: 0.06, bankK: 0, snowBank: 0, mountains: 500, fog: 0.4,
    sky: { t: 3, r: 1.0 }, time: 'noon',
    stages: ['Tergu Dunes', 'Osilo Hills', 'Monte Lerno', 'Coiluna Pass', 'Aglientu Coast', 'Sedini Rocks'] },
  { id: 'isl', name: 'Iceland', title: 'Volcanic black', surface: 'gravel', roadW: 7.0, len: [4200, 6200],
    amp: 50, scale: 800, ridgeAmp: 25, detail: 2.4, smoothM: 24, maxGrade: 0.12, crests: 2.0, crestH: 1.4,
    curves: { rmin: 40, rmax: 300, straight: 0.38, slen: 1.2, hairpin: 0 }, water: 0.15,
    trees: { types: [], density: 0, far: 0 }, rocks: 1.3,
    grass: { density: 0.9, base: '#36512a', tip: '#a2b85e' },
    col: { g1: '#4f6a3a', g2: '#6c7a46', rock: '#2b2a2a', verge: '#2e2c2b', bed: '#2b2a2a', snow: '#f2f5f8' }, snowLine: 9999,
    road: { base: '#3a3634', dark: '#242120', light: '#5a5452' }, dust: '#57504c',
    mu: 0.76, B: 6, offMu: 0.55, rough: 0.06, bankK: 0, snowBank: 0, mountains: 1200, fog: 0.5,
    sky: { t: 2, r: 1.2 }, time: 'sunset',
    stages: ['Hekla Black', 'Laki Fields', 'Kaldidalur', 'Dettifoss Run', 'Mývatn Lava', 'Hvalfjörður'] },
];

LOCATIONS.push({ id: 'wva', name: 'West Virginia', title: 'Real roads · 55 counties', real: true, dir: 'wv', surface: 'gravel', roadW: 6.2, len: [0, 0],
  amp: 75, scale: 650, ridgeAmp: 40, detail: 2.6, smoothM: 24, maxGrade: 0.13, crests: 0.8, crestH: 1.0,
  curves: { rmin: 30, rmax: 200, straight: 0.25, slen: 1, hairpin: 0 }, water: 0,
  trees: { types: ['oak', 'oak', 'spruce', 'birch', 'pine'], density: 1.0, far: 0.75 }, rocks: 0.35,
  grass: { density: 0.85, base: '#26391a', tip: '#7f9a42' },
  col: { g1: '#466b2c', g2: '#5f7a36', rock: '#6c665c', verge: '#7a6a50', bed: '#5a5246' },
  road: { base: '#8f7b62', dark: '#5f5040', light: '#b3a088' }, dust: '#a8957a',
  mu: 0.76, B: 6, offMu: 0.52, rough: 0.06, bankK: 0, snowBank: 0, mountains: 650, fog: 0.9,
  sky: { t: 4, r: 1.4 }, time: 'morning', stages: [] });
// Ohio: real county roads from OpenStreetMap; flat farmland in the north and west, wooded Appalachian hills in the south-east
LOCATIONS.push({ id: 'oh', name: 'Ohio', title: 'Real roads · 88 counties', real: true, dir: 'oh', surface: 'gravel', roadW: 6.0, len: [0, 0],
  amp: 38, scale: 900, ridgeAmp: 16, detail: 2.0, smoothM: 26, maxGrade: 0.1, crests: 1.2, crestH: 1.1,
  curves: { rmin: 30, rmax: 220, straight: 0.3, slen: 1, hairpin: 0 }, water: 0,
  trees: { types: ['oak', 'oak', 'birch', 'oak', 'pine'], density: 0.85, far: 0.6 }, rocks: 0.12,
  grass: { density: 0.95, base: '#2c4a1c', tip: '#8fae4c' },
  col: { g1: '#4e7a2e', g2: '#6f8a3a', rock: '#77705f', verge: '#7f7452', bed: '#5c5446' },
  road: { base: '#968268', dark: '#655544', light: '#b9a68c' }, dust: '#ac9a80',
  mu: 0.78, B: 6, offMu: 0.55, rough: 0.05, bankK: 0, snowBank: 0, mountains: 260, fog: 0.85,
  sky: { t: 4, r: 1.35 }, time: 'noon', stages: [] });
// Rhode Island: real county roads from OpenStreetMap; low wooded hills, stone walls and the bay
LOCATIONS.push({ id: 'ri', name: 'Rhode Island', title: 'Real roads · 5 counties', real: true, dir: 'ri', surface: 'gravel', roadW: 6.0, len: [0, 0],
  amp: 30, scale: 800, ridgeAmp: 12, detail: 2.0, smoothM: 24, maxGrade: 0.1, crests: 1.0, crestH: 1.0,
  curves: { rmin: 30, rmax: 220, straight: 0.3, slen: 1, hairpin: 0 }, water: 0.15,
  trees: { types: ['oak', 'oak', 'birch', 'pine', 'oak'], density: 0.95, far: 0.65 }, rocks: 0.3,
  grass: { density: 0.9, base: '#2c4a1c', tip: '#8aa84a' },
  col: { g1: '#4a742c', g2: '#6a8638', rock: '#7a756a', verge: '#7a7052', bed: '#5c5446' },
  road: { base: '#968268', dark: '#655544', light: '#b9a68c' }, dust: '#ac9a80',
  mu: 0.78, B: 6, offMu: 0.55, rough: 0.05, bankK: 0, snowBank: 0, mountains: 180, fog: 0.9,
  sky: { t: 4, r: 1.35 }, time: 'morning', stages: [] });
// Vermont: real county roads from OpenStreetMap; the Green Mountains, maple and birch woods, plenty of dirt roads
LOCATIONS.push({ id: 'vt', name: 'Vermont', title: 'Real roads · 14 counties', real: true, dir: 'vt', surface: 'gravel', roadW: 5.6, len: [0, 0],
  amp: 90, scale: 850, ridgeAmp: 40, detail: 2.6, smoothM: 22, maxGrade: 0.13, crests: 1.2, crestH: 1.1,
  curves: { rmin: 25, rmax: 180, straight: 0.25, slen: 1, hairpin: 0.05 }, water: 0.12,
  trees: { types: ['birch', 'oak', 'spruce', 'birch', 'pine', 'spruce'], density: 1.1, far: 0.8 }, rocks: 0.4,
  grass: { density: 0.9, base: '#2a4a1c', tip: '#86a648' },
  col: { g1: '#456e2a', g2: '#64823a', rock: '#74706a', verge: '#7a6e50', bed: '#5a5244' },
  road: { base: '#94806a', dark: '#635444', light: '#b7a48a' }, dust: '#aa9880',
  mu: 0.76, B: 6, offMu: 0.52, rough: 0.06, bankK: 0, snowBank: 0, mountains: 700, fog: 0.85,
  sky: { t: 3, r: 1.3 }, time: 'morning', stages: [] });
// South Dakota: real county roads from OpenStreetMap; open prairie, the Badlands and the pine-covered Black Hills, mostly gravel
LOCATIONS.push({ id: 'sd', name: 'South Dakota', title: 'Real roads · 66 counties', real: true, dir: 'sd', surface: 'gravel', roadW: 6.2, len: [0, 0],
  amp: 45, scale: 1400, ridgeAmp: 18, detail: 1.8, smoothM: 28, maxGrade: 0.1, crests: 1.4, crestH: 1.2,
  curves: { rmin: 40, rmax: 300, straight: 0.4, slen: 1.3, hairpin: 0 }, water: 0.05,
  trees: { types: ['pine', 'oak', 'pine'], density: 0.22, far: 0.25 }, rocks: 0.35,
  grass: { density: 1.0, base: '#5a5a2c', tip: '#c8b86a' },
  col: { g1: '#8a8a4a', g2: '#a89a5a', rock: '#a08a6a', verge: '#9a8a62', bed: '#6a5c48' },
  road: { base: '#a08a6c', dark: '#6c5c48', light: '#c4ae8e' }, dust: '#b8a284',
  mu: 0.76, B: 6, offMu: 0.55, rough: 0.05, bankK: 0, snowBank: 0, mountains: 300, fog: 0.75,
  sky: { t: 3, r: 1.2 }, time: 'noon', stages: [] });
// Wyoming: real county roads from OpenStreetMap; high plains, sagebrush and the Rockies, almost all gravel
LOCATIONS.push({ id: 'wy', name: 'Wyoming', title: 'Real roads · 23 counties', real: true, dir: 'wy', surface: 'gravel', roadW: 6.0, len: [0, 0],
  amp: 110, scale: 1300, ridgeAmp: 50, detail: 2.6, smoothM: 26, maxGrade: 0.12, crests: 1.2, crestH: 1.2,
  curves: { rmin: 30, rmax: 260, straight: 0.35, slen: 1.2, hairpin: 0.04 }, water: 0.04,
  trees: { types: ['pine', 'spruce', 'pine'], density: 0.3, far: 0.35 }, rocks: 0.9,
  grass: { density: 0.75, base: '#4e5434', tip: '#a8a878' },
  col: { g1: '#7c7e56', g2: '#9a946c', rock: '#8e7e6a', verge: '#958a6a', bed: '#6a5e4c', snow: '#eef2f5' }, snowLine: 160,
  road: { base: '#a49278', dark: '#6e604e', light: '#c6b498' }, dust: '#baa88c',
  mu: 0.75, B: 6, offMu: 0.52, rough: 0.06, bankK: 0, snowBank: 0, mountains: 1200, fog: 0.7,
  sky: { t: 2.4, r: 1.1 }, time: 'morning', stages: [] });
// Hawaii: real county roads from OpenStreetMap; volcanic slopes, red earth and lush green, the ocean all round
LOCATIONS.push({ id: 'hi', name: 'Hawaii', title: 'Real roads · 5 counties', real: true, dir: 'hi', surface: 'gravel', roadW: 5.8, len: [0, 0],
  amp: 120, scale: 900, ridgeAmp: 55, detail: 2.8, smoothM: 22, maxGrade: 0.13, crests: 1.1, crestH: 1.1,
  curves: { rmin: 22, rmax: 180, straight: 0.25, slen: 1, hairpin: 0.08 }, water: 0.3,
  trees: { types: ['eucalyptus', 'acacia', 'bush', 'eucalyptus'], density: 0.9, far: 0.7 }, rocks: 0.7,
  grass: { density: 1.1, base: '#2c5a1c', tip: '#9ac650' },
  col: { g1: '#3f7a2a', g2: '#6a8c3a', rock: '#3a3632', verge: '#8a4e32', bed: '#5a3428' },
  road: { base: '#8e5a3e', dark: '#5e3a28', light: '#b2765a' }, dust: '#a86a4a',
  mu: 0.77, B: 6, offMu: 0.52, rough: 0.06, bankK: 0, snowBank: 0, mountains: 1400, fog: 0.8,
  sky: { t: 3, r: 1.4 }, time: 'morning', stages: [] });
// Delaware: real county roads from OpenStreetMap; flat farmland, woods and marsh along the bay
LOCATIONS.push({ id: 'de', name: 'Delaware', title: 'Real roads · 3 counties', real: true, dir: 'de', surface: 'gravel', roadW: 6.2, len: [0, 0],
  amp: 14, scale: 1100, ridgeAmp: 5, detail: 1.4, smoothM: 30, maxGrade: 0.06, crests: 0.6, crestH: 0.8,
  curves: { rmin: 40, rmax: 300, straight: 0.4, slen: 1.3, hairpin: 0 }, water: 0.2,
  trees: { types: ['oak', 'pine', 'oak', 'birch'], density: 0.8, far: 0.6 }, rocks: 0.05,
  grass: { density: 1.0, base: '#3a5420', tip: '#a8b25a' },
  col: { g1: '#5a7a30', g2: '#7a8a40', rock: '#7a7266', verge: '#8a7e58', bed: '#5c5446' },
  road: { base: '#968268', dark: '#655544', light: '#b9a68c' }, dust: '#ac9a80',
  mu: 0.78, B: 6, offMu: 0.55, rough: 0.04, bankK: 0, snowBank: 0, mountains: 60, fog: 0.85,
  sky: { t: 3.5, r: 1.35 }, time: 'noon', stages: [] });
// Washington, D.C.: real streets from OpenStreetMap, by ward; city avenues, Rock Creek's woods and the river
LOCATIONS.push({ id: 'dc', name: 'Washington, D.C.', title: 'Real streets · 8 wards', real: true, dir: 'dc', unit: 'Ward', surface: 'gravel', roadW: 7.0, len: [0, 0],
  amp: 22, scale: 900, ridgeAmp: 8, detail: 1.6, smoothM: 24, maxGrade: 0.08, crests: 0.6, crestH: 0.8,
  curves: { rmin: 30, rmax: 240, straight: 0.4, slen: 1.2, hairpin: 0 }, water: 0.08,
  trees: { types: ['oak', 'oak', 'birch'], density: 0.7, far: 0.5 }, rocks: 0.05,
  grass: { density: 0.8, base: '#2e4c1e', tip: '#8aa84a' },
  col: { g1: '#4e742e', g2: '#6a843a', rock: '#7a7468', verge: '#8a8a84', bed: '#5c5850' },
  road: { base: '#968268', dark: '#655544', light: '#b9a68c' }, dust: '#a09888',
  mu: 0.8, B: 6, offMu: 0.55, rough: 0.03, bankK: 0, snowBank: 0, mountains: 40, fog: 0.85,
  sky: { t: 3.5, r: 1.35 }, time: 'noon', stages: [] });
// Greenland: the roads in and around its towns, by municipality; rocky tundra, no trees, snow on the hills
LOCATIONS.push({ id: 'gl', name: 'Greenland', title: 'Real roads · 6 municipalities', real: true, dir: 'gl', unit: 'Municipality', surface: 'gravel', roadW: 5.6, len: [0, 0],
  amp: 60, scale: 600, ridgeAmp: 34, detail: 3.0, smoothM: 20, maxGrade: 0.14, crests: 1.0, crestH: 1.0,
  curves: { rmin: 25, rmax: 160, straight: 0.25, slen: 1, hairpin: 0 }, water: 0.25,
  trees: { types: [], density: 0, far: 0 }, rocks: 1.2,
  grass: { density: 0.35, base: '#3a4426', tip: '#9a9a62' },
  col: { g1: '#6a6e52', g2: '#8a8a6a', rock: '#6e6a62', verge: '#7a7466', bed: '#5c5a52', snow: '#eef2f5' }, snowLine: 90,
  road: { base: '#8a8274', dark: '#5a554c', light: '#aaa294' }, dust: '#a49c8c',
  mu: 0.74, B: 5.8, offMu: 0.5, rough: 0.07, bankK: 0, snowBank: 0, mountains: 900, fog: 0.7,
  sky: { t: 2, r: 1.1 }, time: 'morning', stages: [] });
// Antarctica: ice roads and the long traverses, grouped by the nearest research station; snow and ice all the way
LOCATIONS.push({ id: 'aq', name: 'Antarctica', title: 'Real ice roads · 26 stations', real: true, dir: 'aq', unit: 'Station', surface: 'snow', roadW: 7.0, len: [0, 0],
  amp: 30, scale: 900, ridgeAmp: 12, detail: 1.4, smoothM: 26, maxGrade: 0.08, crests: 0.8, crestH: 1.0,
  curves: { rmin: 50, rmax: 400, straight: 0.4, slen: 1.2, hairpin: 0 }, water: 0, ice: true,
  trees: { types: [], density: 0, far: 0 }, rocks: 0.1,
  grass: { density: 0 },
  col: { g1: '#eef3f8', g2: '#dfe8f0', rock: '#4c4f54', verge: '#e4ebf1', bed: '#d8e4ec' },
  road: { base: '#e4eaef', dark: '#9aa2a8', light: '#f8fafc' }, dust: '#f4f8fc',
  mu: 0.66, B: 5.0, offMu: 0.4, rough: 0.025, bankK: 0, snowBank: 1.0, mountains: 700, fog: 0.9,
  sky: { t: 1.6, r: 0.9 }, time: 'noon', snowfall: true, stages: [] });
// ---- more real states (generated by pbfx/publish.py) ----
// New Hampshire: real county roads from OpenStreetMap; the White Mountains, birch woods and dirt roads
LOCATIONS.push({ id: 'nh', name: 'New Hampshire', title: 'Real roads · 10 counties', real: true, dir: 'nh', surface: 'gravel', roadW: 6.0, len: [0, 0],
  amp: 80, scale: 850, ridgeAmp: 34, detail: 2.6, smoothM: 22, maxGrade: 0.13, crests: 1.2, crestH: 1.1,
  curves: { rmin: 25, rmax: 190, straight: 0.25, slen: 1, hairpin: 0.04 }, water: 0.14,
  trees: { types: ['birch', 'oak', 'spruce', 'birch', 'pine', 'spruce'], density: 1.1, far: 0.8 }, rocks: 0.45,
  grass: { density: 0.9, base: '#2a4a1c', tip: '#86a648' },
  col: { g1: '#456e2a', g2: '#64823a', rock: '#74706a', verge: '#7a6e50', bed: '#5a5244' },
  road: { base: '#94806a', dark: '#635444', light: '#b7a48a' }, dust: '#aa9880',
  mu: 0.76, B: 6, offMu: 0.52, rough: 0.06, bankK: 0, snowBank: 0, mountains: 600, fog: 0.85,
  sky: { t: 3, r: 1.3 }, time: 'morning', stages: [] });
// ---- end of more real states ----
LOCATIONS.push({ id: 'wvi', name: 'WV Interstates', title: '20 real runs · no speed limit', real: 'interstate', surface: 'tarmac', roadW: 11, dual: 12, topMul: 1.75, len: [0, 0],
  amp: 70, scale: 700, ridgeAmp: 35, detail: 2.4, smoothM: 140, maxGrade: 0.05, crests: 0, crestH: 0,
  curves: { rmin: 300, rmax: 900, straight: 0.5, slen: 1, hairpin: 0 }, water: 0,
  trees: { types: ['oak', 'oak', 'spruce', 'pine', 'birch'], density: 1.0, far: 0.85 }, rocks: 0.08,
  grass: { density: 0.7, base: '#2f4a1d', tip: '#86a04a' },
  col: { g1: '#4f7430', g2: '#668338', rock: '#6c665c', verge: '#5f7a3a', bed: '#5a5246' },
  road: { base: '#4a4b4e', dark: '#2f3033', light: '#636467', lines: 'interstate' }, dust: '#a0a0a0',
  mu: 1.1, B: 11, offMu: 0.5, rough: 0.008, bankK: 0, snowBank: 0, mountains: 650, fog: 0.6,
  sky: { t: 3, r: 1.3 }, time: 'noon', stages: [] });
// paved West Virginia stages swap in tarmac grip and colours
// Charleston and Clendenin, West Virginia: real roads in the Kanawha valley from OpenStreetMap (same hills, trees and soil as West Virginia)
{ const wv = LOCATIONS.find(l => l.id === 'wva');
  LOCATIONS.push({ ...wv, id: 'chs', name: 'Charleston, WV', title: 'Real roads · up Hillcrest Drive East', dir: 'chs', unit: 'Area', surface: 'tarmac', time: 'morning', stages: [] });
  LOCATIONS.push({ ...wv, id: 'cln', name: 'Clendenin, WV', title: 'Real roads · 25 courses', dir: 'cln', unit: 'Area', time: 'morning', stages: [] }); }
export const WV_TARMAC = { surface: 'tarmac', road: { base: '#3f4043', dark: '#26272a', light: '#58595c', lines: 'center' }, dust: '#a0a0a0', mu: 1.08, B: 11, rough: 0.014, bankK: 3 };

export const TIMES = {
  morning: { label: 'Morning', el: 13, az: 105, sun: '#ffd8ae', sunI: 2.7, hemi: '#bcd3ee', hemiI: 0.5, fog: '#c9d4dc', exp: 0.95, mie: 0.78, moonSky: { el: 24, az: 282 } },
  noon: { label: 'Midday', el: 58, az: 195, sun: '#fff5e6', sunI: 3.2, hemi: '#c8dcf2', hemiI: 0.55, fog: '#bdd0e2', exp: 0.82, mie: 0.8 },
  sunset: { label: 'Sunset', el: 4.5, az: 252, sun: '#ffa868', sunI: 2.4, hemi: '#c7a89a', hemiI: 0.42, fog: '#e2b598', exp: 1.05, mie: 0.72, moonSky: { el: 9, az: 76 } },
  night: { label: 'Night', el: -14, az: 230, sun: '#9db4ff', sunI: 0.32, hemi: '#1b2438', hemiI: 0.1, fog: '#0a0e17', exp: 1.25, mie: 0.8, moon: { el: 32, az: 120 } },
};
// 20 more: times of day with a season and the weather. base: which of the four above it builds on.
// wx: rain and snow (0-1), fog (multiplier), overcast, grip (multiplier); season tints the ground when the stage is built.
const T0 = { ...TIMES };
const tod = (id, label, base, season, wx, o = {}) => { TIMES[id] = { ...T0[base], ...o, label, base, season, wx }; };
tod('spring_dawn', 'Spring dawn', 'morning', 'spring', {}, { el: 6, sun: '#ffc999', sunI: 2.3, fog: '#d4d8dc', exp: 1.0 });
tod('spring_showers', 'Spring showers', 'noon', 'spring', { rain: 0.55, overcast: true, fog: 1.6, grip: 0.86 }, { el: 46 });
tod('spring_mist', 'Spring morning mist', 'morning', 'spring', { fog: 4.5, clouds: 0.5 }, { sunI: 2.0, fog: '#d8dde0' });
tod('spring_evening', 'Spring evening', 'sunset', 'spring', {}, { el: 9, sunI: 2.6 });
tod('summer_sunrise', 'Summer sunrise', 'morning', 'summer', {}, { el: 4, az: 70, sun: '#ffbe85', sunI: 2.4 });
tod('summer_heat', 'Summer heat haze', 'noon', 'summer', { fog: 1.8, clouds: 0.12 }, { el: 68, sunI: 3.5, fog: '#d9d4c2', exp: 0.78, mie: 0.86 });
tod('summer_storm', 'Summer thunderstorm', 'sunset', 'summer', { rain: 1, overcast: true, fog: 2.6, grip: 0.78 }, { el: 18, sun: '#c7c3bb', sunI: 1.4, fog: '#5c6266', exp: 1.15 });
tod('summer_night', 'Summer night', 'night', 'summer', { clouds: 0.08 }, { moon: { el: 40, az: 150 }, exp: 1.3 });
tod('autumn_mist', 'Autumn morning mist', 'morning', 'autumn', { fog: 5, clouds: 0.55, grip: 0.95 }, { el: 9, sunI: 1.9, fog: '#d6d2c8' });
tod('autumn_afternoon', 'Autumn afternoon', 'noon', 'autumn', { clouds: 0.5 }, { el: 30, az: 215, sun: '#ffe2bd', sunI: 2.8 });
tod('autumn_drizzle', 'Autumn drizzle', 'noon', 'autumn', { rain: 0.3, overcast: true, fog: 2, grip: 0.9 }, { el: 28 });
tod('autumn_golden', 'Autumn golden hour', 'sunset', 'autumn', { clouds: 0.3 }, { el: 7, sun: '#ff9f55', sunI: 2.6, fog: '#e6b088' });
tod('autumn_night_rain', 'Autumn night rain', 'night', 'autumn', { rain: 0.7, overcast: true, fog: 1.8, grip: 0.82 }, {});
tod('winter_frost', 'Winter frosty sunrise', 'morning', 'winter', { grip: 0.82, clouds: 0.1 }, { el: 5, az: 130, sun: '#ffcfa6', sunI: 2.2, fog: '#dfe6ee', exp: 0.9 });
tod('winter_overcast', 'Winter overcast', 'noon', 'winter', { overcast: true, fog: 1.6, grip: 0.8 }, { el: 16 });
tod('winter_snow', 'Winter snowfall', 'noon', 'winter', { snow: 0.6, overcast: true, fog: 2.4, grip: 0.7 }, { el: 14 });
tod('winter_blizzard', 'Winter blizzard', 'noon', 'winter', { snow: 1, overcast: true, fog: 6, grip: 0.62 }, { el: 12, exp: 0.9 });
tod('winter_night_snow', 'Winter night snow', 'night', 'winter', { snow: 0.5, overcast: true, fog: 1.6, grip: 0.7 }, {});
tod('winter_sunset', 'Winter sunset', 'sunset', 'winter', { grip: 0.8, clouds: 0.2 }, { el: 3, az: 235, sun: '#ff9a70', fog: '#e7c2b4' });
tod('blue_hour', 'Twilight after rain', 'sunset', 'summer', { fog: 1.4, grip: 0.88, clouds: 0.6 }, { el: -3, sun: '#8ea0d8', sunI: 0.9, hemi: '#56628a', hemiI: 0.3, fog: '#4f5872', exp: 1.25 });

export const CLASSES = {
  r1: { name: 'Rally1', era: 'Hybrid era', drive: 'AWD', mass: 1260, kw: 390, grip: 1.06, top: 57, aero: 0.42, steer: 1.0, antilag: true, gears: 6, sound: 'race' },
  r2: { name: 'Rally2', era: 'Modern', drive: 'AWD', mass: 1230, kw: 215, grip: 1.0, top: 52, aero: 0.18, steer: 1.0, antilag: true, gears: 5, sound: 'fast' },
  gb: { name: 'Group B', era: '1980s monsters', drive: 'AWD', mass: 1100, kw: 370, grip: 0.94, top: 58, aero: 0.06, steer: 0.95, antilag: true, gears: 5, sound: 'audi' },
  ga: { name: 'Group A', era: '1990s icons', drive: 'AWD', mass: 1230, kw: 225, grip: 0.98, top: 53, aero: 0.12, steer: 1.0, antilag: true, gears: 6, sound: 'racing' },
  cl: { name: 'Classic', era: '1970s RWD', drive: 'RWD', mass: 980, kw: 175, grip: 0.92, top: 50, aero: 0, steer: 1.05, antilag: false, gears: 5, sound: 'drag' },
  r4: { name: 'Rally4', era: 'Front-drive', drive: 'FWD', mass: 1080, kw: 155, grip: 0.98, top: 48, aero: 0.05, steer: 1.05, antilag: false, gears: 5, sound: 'hatch' },
  rv: { name: 'Motorhome', era: '1980s camper', drive: 'RWD', mass: 4600, kw: 165, grip: 0.82, top: 36, aero: 0, steer: 0.8, antilag: false, gears: 4, sound: 'drag', pitch: 0.62, engine: 'i6d' },
  // ten more categories
  tt: { name: 'Trophy Truck', era: 'Desert racers', drive: 'RWD', mass: 2050, kw: 520, grip: 0.96, top: 52, aero: 0.04, steer: 0.95, antilag: false, gears: 6, sound: 'drag', pitch: 0.85, engine: 'v8' },
  pk: { name: 'Pickup', era: 'Work trucks', drive: 'AWD', mass: 2150, kw: 260, grip: 0.9, top: 44, aero: 0.03, steer: 0.9, antilag: false, gears: 6, sound: 'drag', pitch: 0.72, engine: 'v6t' },
  sv: { name: 'SUV', era: 'Off-roaders', drive: 'AWD', mass: 1950, kw: 235, grip: 0.9, top: 46, aero: 0.04, steer: 0.92, antilag: false, gears: 6, sound: 'racing', pitch: 0.8, engine: 'v6t' },
  wg: { name: 'Estate', era: 'Wagon legends', drive: 'AWD', mass: 1500, kw: 245, grip: 0.97, top: 53, aero: 0.1, steer: 1.0, antilag: true, gears: 6, sound: 'racing', engine: 'i5t' },
  sc: { name: 'Supercar', era: 'Road rockets', drive: 'AWD', mass: 1550, kw: 560, grip: 1.1, top: 80, aero: 0.5, steer: 0.95, antilag: false, gears: 7, sound: 'race', pitch: 1.1, engine: 'v10' },
  mc: { name: 'Muscle', era: 'V8 thunder', drive: 'RWD', mass: 1700, kw: 330, grip: 0.9, top: 62, aero: 0.02, steer: 1.0, antilag: false, gears: 5, sound: 'drag', engine: 'v8' },
  kc: { name: 'Kei Car', era: 'Tiny tearaways', drive: 'FWD', mass: 780, kw: 64, grip: 0.95, top: 38, aero: 0, steer: 1.1, antilag: false, gears: 5, sound: 'hatch', pitch: 1.3, engine: 'i3' },
  bg: { name: 'Buggy', era: 'Dune & desert', drive: 'RWD', mass: 900, kw: 190, grip: 1.0, top: 50, aero: 0.02, steer: 1.05, antilag: false, gears: 5, sound: 'fast', pitch: 1.1, engine: 'f4' },
  vn: { name: 'Van', era: 'Delivery heroes', drive: 'FWD', mass: 2300, kw: 140, grip: 0.86, top: 40, aero: 0, steer: 0.85, antilag: false, gears: 5, sound: 'hatch', pitch: 0.75, engine: 'i4d' },
  ev: { name: 'Electric', era: 'Silent rockets', drive: 'AWD', mass: 1850, kw: 480, grip: 1.04, top: 66, aero: 0.2, steer: 1.0, antilag: false, gears: 1, sound: 'fast', pitch: 1.9, redline: 12000, engine: 'ev' },
  // nine categories of cars built from ready-made models
  ct: { name: 'Street', era: 'Everyday cars', drive: 'FWD', mass: 1250, kw: 115, grip: 0.92, top: 48, aero: 0, steer: 1.0, antilag: false, gears: 5, sound: 'hatch', engine: 'i4' },
  sp: { name: 'Sports', era: 'Street racers', drive: 'RWD', mass: 1420, kw: 300, grip: 1.04, top: 70, aero: 0.25, steer: 1.0, antilag: false, gears: 6, sound: 'racing', engine: 'v6t' },
  ow: { name: 'Open-wheel', era: 'Single seaters', drive: 'RWD', mass: 720, kw: 420, grip: 1.16, top: 82, aero: 0.9, steer: 1.0, antilag: false, gears: 7, sound: 'race', pitch: 1.25, redline: 11000, engine: 'v10' },
  ka: { name: 'Kart', era: 'Go-karts', drive: 'RWD', mass: 230, kw: 24, grip: 1.02, top: 32, aero: 0, steer: 1.15, antilag: false, gears: 4, sound: 'hatch', pitch: 1.7, redline: 11000, engine: 'i3' },
  mb: { name: 'Motorbike', era: 'Two wheels', drive: 'RWD', mass: 330, kw: 105, grip: 0.98, top: 62, aero: 0, steer: 1.0, antilag: false, gears: 6, sound: 'fast', pitch: 1.55, redline: 11500, engine: 'i4' },
  wk: { name: 'Service', era: 'Trucks at work', drive: 'RWD', mass: 3200, kw: 175, grip: 0.84, top: 36, aero: 0, steer: 0.82, antilag: false, gears: 5, sound: 'drag', pitch: 0.6, engine: 'i6d' },
  st: { name: 'Stadium Truck', era: 'Big air', drive: 'AWD', mass: 1650, kw: 390, grip: 0.97, top: 50, aero: 0.02, steer: 0.98, antilag: false, gears: 5, sound: 'drag', pitch: 0.92, engine: 'v8' },
  fm: { name: 'Farm', era: 'Tractors', drive: 'AWD', mass: 3400, kw: 105, grip: 0.92, top: 18, aero: 0, steer: 0.85, antilag: false, gears: 4, sound: 'drag', pitch: 0.5, engine: 'i6d' },
  sf: { name: 'Sci-fi', era: 'Space haulers', drive: 'AWD', mass: 2300, kw: 300, grip: 1.0, top: 48, aero: 0, steer: 0.95, antilag: false, gears: 1, sound: 'fast', pitch: 1.6, redline: 12000, engine: 'ev' },
};
for (const [k, c] of Object.entries(CLASSES)) { c.key = k; c.engine = c.engine || ({ r1: 'i4t', r2: 'i4t', gb: 'i5t', ga: 'i4t', cl: 'i4', r4: 'i4' })[k] || 'i4'; }

// name, class, body style, livery colours, livery pattern, number, rim colour, small stat tweaks
const C = (name, cls, style, colors, pattern, num, rim, tweak = {}) => ({ name, cls, style, colors, pattern, num, rim, ...tweak });
// a car built from a baked 3D model: id is its file in models/, style picks its aerodynamics
const G = (name, cls, id, style, colors, num, tweak = {}) => ({ name, cls, style, colors, pattern: 'classic', num, rim: '#222222', model: 'models/' + id + '.glb', ...tweak });
export const CARS = [
  C('Kestrel R1', 'r1', 'hatch', ['#f4f4f4', '#d1192a', '#121212'], 'swoosh', 17, '#1a1a1a'),
  C('Vanta R1', 'r1', 'hatch', ['#0d1f3c', '#e0263f', '#ffffff'], 'chevron', 8, '#e8e8e8', { kw: 1.02, grip: 0.99 }),
  C('Nordlys R1', 'r1', 'hatch', ['#f2f2f2', '#1d4fd8', '#f5c400'], 'split', 4, '#f5c400', { mass: 0.98 }),
  C('Sakura R1', 'r1', 'hatch', ['#141414', '#e8e8e8', '#e60039'], 'stripes', 33, '#cfcfcf', { grip: 1.02, kw: 0.98 }),
  C('Monarch R1', 'r1', 'hatch', ['#16784a', '#f2f2f2', '#111111'], 'swoosh', 11, '#111111'),
  C('Falco R2', 'r2', 'hatch', ['#ff6a13', '#141414', '#ffffff'], 'swoosh', 21, '#141414'),
  C('Lynx R2', 'r2', 'smallhatch', ['#2b2f36', '#8be04e', '#ffffff'], 'chevron', 27, '#8be04e', { mass: 0.97 }),
  C('Corvo R2', 'r2', 'hatch', ['#b5121b', '#f2f2f2', '#141414'], 'stripes', 31, '#f2f2f2'),
  C('Taiga R2', 'r2', 'smallhatch', ['#e9e4d6', '#26323f', '#d64b1f'], 'split', 24, '#26323f', { grip: 1.02 }),
  C('Mistral R2', 'r2', 'hatch', ['#3a6bd6', '#ffffff', '#ffd22e'], 'classic', 36, '#ffffff', { kw: 1.03, grip: 0.98 }),
  C('Typhoon S1', 'gb', 'boxy', ['#f2f2f2', '#c8102e', '#f5c400'], 'stripes', 1, '#c9c9c9', { wing: 'big' }),
  C('Pulse 205', 'gb', 'smallhatch', ['#f4f4f4', '#2d6cdf', '#e2231a'], 'stripes', 2, '#f4f4f4', { wing: 'small', mass: 0.93 }),
  C('Fury 037', 'gb', 'wedge', ['#d3121b', '#f2f2f2', '#111111'], 'classic', 3, '#d9d9d9', { drive: 'RWD', kw: 0.82, grip: 1.03 }),
  C('Mirage S4', 'gb', 'boxy', ['#e8e8e8', '#00418f', '#e2231a'], 'chevron', 5, '#e8e8e8', { kw: 1.05 }),
  C('Comet 6R', 'gb', 'smallhatch', ['#f3f3f3', '#11366b', '#d71920'], 'split', 6, '#f3f3f3', { wing: 'big' }),
  C('Kaze Evo', 'ga', 'sedan', ['#f2f2f2', '#d0102a', '#111111'], 'swoosh', 7, '#f2f2f2'),
  C('Pleiad STI', 'ga', 'sedan', ['#123c8c', '#f5c400', '#ffffff'], 'classic', 55, '#f5c400', { grip: 1.02 }),
  C('Corona GT4', 'ga', 'boxy', ['#f2f2f2', '#d7261e', '#111111'], 'split', 9, '#e9e9e9', { mass: 0.98 }),
  C('Integra HF', 'ga', 'boxy', ['#f2f2f2', '#d81e2a', '#173f8a'], 'stripes', 10, '#f2f2f2', { kw: 1.02 }),
  C('Sirocco RS', 'ga', 'sedan', ['#151515', '#f2f2f2', '#e2231a'], 'chevron', 12, '#d0d0d0'),
  C('Strato HF', 'cl', 'wedge', ['#00843d', '#f2f2f2', '#d3121b'], 'stripes', 14, '#d6b24c', { mass: 0.94, kw: 1.05 }),
  C('Escarpa Mk2', 'cl', 'boxy', ['#f2f2f2', '#163f8f', '#e2231a'], 'classic', 15, '#cfcfcf'),
  C('Kadette GT', 'cl', 'boxy', ['#ffcf00', '#111111', '#ffffff'], 'stripes', 16, '#111111'),
  C('Alpina 110', 'cl', 'wedge', ['#1b5fd1', '#ffffff', '#f5c400'], 'split', 18, '#ffffff', { mass: 0.9, kw: 0.88 }),
  C('Fulgor 131', 'cl', 'sedan', ['#f2f2f2', '#cf142b', '#0c2d7a'], 'swoosh', 19, '#e3e3e3'),
  C('Zest R4', 'r4', 'smallhatch', ['#ff2a6d', '#1e1e1e', '#ffffff'], 'chevron', 41, '#1e1e1e'),
  C('Pico R4', 'r4', 'smallhatch', ['#f7f7f7', '#00a19a', '#141414'], 'swoosh', 42, '#00a19a'),
  C('Volt R4', 'r4', 'smallhatch', ['#ffd800', '#141414', '#ffffff'], 'split', 43, '#141414', { kw: 1.04, grip: 0.98 }),
  C('Tango R4', 'r4', 'smallhatch', ['#6a2fc9', '#ffffff', '#ffb800'], 'stripes', 44, '#ffffff'),
  C('Brisa R4', 'r4', 'hatch', ['#e9eef2', '#e2231a', '#1d1d1d'], 'classic', 45, '#d0d0d0', { mass: 1.02, grip: 1.02 }),
  C('Roamhaus 84', 'rv', 'motorhome', ['#f1efe8', '#1f4e8c', '#2bb3a3'], 'rv', 84, '#c9ccd1'),
  // Trophy Trucks
  C('Baja Brute', 'tt', 'trophy', ['#f2f2f2', '#e2231a', '#111111'], 'swoosh', 101, '#111111'),
  C('Mesa Hammer', 'tt', 'trophy', ['#1b1b1b', '#ffb000', '#ffffff'], 'stripes', 102, '#ffb000', { kw: 1.04, mass: 1.02 }),
  C('Dune Ranger', 'tt', 'trophy', ['#e8d9b5', '#8a3b12', '#1e1e1e'], 'split', 103, '#1e1e1e', { grip: 1.02 }),
  C('Sidewinder TT', 'tt', 'trophy', ['#0f5a9c', '#f2f2f2', '#f5c400'], 'chevron', 104, '#f2f2f2', { mass: 0.97, kw: 0.96 }),
  C('Coyote Six', 'tt', 'trophy', ['#5b6b2f', '#f2f2f2', '#d64b1f'], 'classic', 105, '#c9c9c9'),
  // Pickups
  C('Ridgeback T1', 'pk', 'pickup', ['#c0392b', '#f2f2f2', '#1b1b1b'], 'stripes', 111, '#d0d0d0'),
  C('Haulmark 250', 'pk', 'pickup', ['#f2f2f2', '#1d4fd8', '#111111'], 'swoosh', 112, '#1d1d1d', { kw: 1.05, mass: 1.03 }),
  C('Prairie Dog', 'pk', 'pickup', ['#d9b13b', '#3b2a14', '#ffffff'], 'classic', 113, '#3b2a14', { drive: 'RWD', mass: 0.95 }),
  C('Granite HD', 'pk', 'pickup', ['#4a4f55', '#ff6a13', '#ffffff'], 'split', 114, '#ff6a13', { mass: 1.08, kw: 1.08 }),
  C('Tundra Fox', 'pk', 'pickup', ['#2c5e3f', '#f2f2f2', '#e8c547'], 'chevron', 115, '#e8c547', { grip: 1.02 }),
  // SUVs
  C('Atlas Trek', 'sv', 'suv', ['#2b2f36', '#e0263f', '#ffffff'], 'swoosh', 121, '#e8e8e8'),
  C('Summit XR', 'sv', 'suv', ['#f2f2f2', '#16784a', '#111111'], 'split', 122, '#111111', { kw: 1.05 }),
  C('Nomad 4x4', 'sv', 'suv', ['#c8b48a', '#5a4632', '#ffffff'], 'stripes', 123, '#5a4632', { mass: 1.04, grip: 1.02 }),
  C('Glacier Sport', 'sv', 'suv', ['#cfe3f2', '#1b3a6b', '#ff5a1f'], 'chevron', 124, '#1b3a6b', { mass: 0.96, kw: 1.03 }),
  C('Canyon RS', 'sv', 'suv', ['#a0281e', '#1b1b1b', '#f5c400'], 'classic', 125, '#1b1b1b'),
  // Estates
  C('Longroof 850', 'wg', 'wagon', ['#f2f2f2', '#1d4fd8', '#f5c400'], 'stripes', 131, '#d0d0d0'),
  C('Avant Quattro', 'wg', 'wagon', ['#1b1b1b', '#e2231a', '#ffffff'], 'swoosh', 132, '#e8e8e8', { kw: 1.05 }),
  C('Touring RS', 'wg', 'wagon', ['#0d1f3c', '#ffd22e', '#ffffff'], 'chevron', 133, '#ffd22e', { grip: 1.02, mass: 0.98 }),
  C('Kombi GT', 'wg', 'wagon', ['#8be04e', '#141414', '#ffffff'], 'split', 134, '#141414', { mass: 0.97 }),
  C('Shootbrake 5', 'wg', 'wagon', ['#7a1d2b', '#f2f2f2', '#c9a24a'], 'classic', 135, '#c9a24a', { kw: 1.03, grip: 0.99 }),
  // Supercars
  C('Vortice V10', 'sc', 'super', ['#f5c400', '#111111', '#ffffff'], 'stripes', 141, '#111111'),
  C('Scorpio GT', 'sc', 'super', ['#d3121b', '#f2f2f2', '#111111'], 'swoosh', 142, '#d9d9d9', { drive: 'RWD', grip: 1.02 }),
  C('Aurelia Zero', 'sc', 'super', ['#f2f2f2', '#00418f', '#ff5a1f'], 'chevron', 143, '#00418f', { kw: 1.05, mass: 1.02 }),
  C('Nightjar R', 'sc', 'super', ['#121212', '#2dd4bf', '#ffffff'], 'split', 144, '#2dd4bf', { mass: 0.96 }),
  C('Tempesta S', 'sc', 'super', ['#ff6a13', '#141414', '#ffffff'], 'classic', 145, '#141414', { kw: 0.95, grip: 1.04 }),
  // Muscle
  C('Stallion 428', 'mc', 'coupe', ['#1d4fd8', '#ffffff', '#111111'], 'stripes', 151, '#cfcfcf'),
  C('Charger Max', 'mc', 'coupe', ['#ff6a13', '#111111', '#ffffff'], 'classic', 152, '#111111', { kw: 1.06, mass: 1.03 }),
  C('Barracuda Six', 'mc', 'coupe', ['#6a2fc9', '#f5c400', '#ffffff'], 'swoosh', 153, '#f5c400', { mass: 0.97 }),
  C('Thunderbolt', 'mc', 'coupe', ['#111111', '#e2231a', '#ffffff'], 'split', 154, '#e2231a', { kw: 1.03, grip: 1.02 }),
  C('Roadhog 69', 'mc', 'coupe', ['#16784a', '#f2f2f2', '#d6b24c'], 'chevron', 155, '#d6b24c'),
  // Kei cars
  C('Mochi K', 'kc', 'kei', ['#ff9ec7', '#ffffff', '#1e1e1e'], 'classic', 161, '#ffffff'),
  C('Tanuki Turbo', 'kc', 'kei', ['#ffd800', '#141414', '#ffffff'], 'stripes', 162, '#141414', { kw: 1.25, mass: 1.02 }),
  C('Hoppa 660', 'kc', 'kei', ['#00a19a', '#f7f7f7', '#141414'], 'swoosh', 163, '#f7f7f7'),
  C('Zippy Box', 'kc', 'kei', ['#e8e8e8', '#e2231a', '#1d1d1d'], 'split', 164, '#1d1d1d', { mass: 0.95 }),
  C('Kappa Rally', 'kc', 'kei', ['#1b5fd1', '#ffffff', '#f5c400'], 'chevron', 165, '#ffffff', { drive: 'AWD', kw: 1.1, mass: 1.05 }),
  // Buggies
  C('Sandviper', 'bg', 'buggy', ['#ff2a6d', '#1e1e1e', '#ffffff'], 'swoosh', 171, '#1e1e1e'),
  C('Dustdevil', 'bg', 'buggy', ['#f5c400', '#1e1e1e', '#ffffff'], 'stripes', 172, '#1e1e1e', { kw: 1.05 }),
  C('Scarab 4', 'bg', 'buggy', ['#3a6bd6', '#ffffff', '#ffd22e'], 'chevron', 173, '#ffffff', { drive: 'AWD', mass: 1.06 }),
  C('Jackrabbit', 'bg', 'buggy', ['#8a8a5c', '#111111', '#ff6a13'], 'split', 174, '#111111', { mass: 0.94, kw: 0.94 }),
  C('Mojave Spec', 'bg', 'buggy', ['#e9e4d6', '#d64b1f', '#26323f'], 'classic', 175, '#26323f', { grip: 1.03 }),
  // Vans
  C('Courier Max', 'vn', 'van', ['#f2f2f2', '#e2231a', '#1b1b1b'], 'stripes', 181, '#cfcfcf'),
  C('Transit Rocket', 'vn', 'van', ['#1d4fd8', '#ffffff', '#f5c400'], 'swoosh', 182, '#ffffff', { kw: 1.15, drive: 'RWD' }),
  C('Parcel Pro', 'vn', 'van', ['#6b3e1f', '#f5c400', '#ffffff'], 'classic', 183, '#f5c400', { mass: 1.05 }),
  C('Sprinter 4M', 'vn', 'van', ['#3a3f45', '#8be04e', '#ffffff'], 'chevron', 184, '#8be04e', { drive: 'AWD', mass: 1.04 }),
  C('Hippie Bus', 'vn', 'van', ['#ff8c1a', '#f7f2e6', '#2bb3a3'], 'split', 185, '#f7f2e6', { mass: 0.92, kw: 0.8, drive: 'RWD' }),
  // Electric
  C('Volta E1', 'ev', 'hatch', ['#f2f2f2', '#2dd4bf', '#111111'], 'swoosh', 191, '#111111'),
  C('Ampere GT', 'ev', 'coupe', ['#0d1f3c', '#2dd4bf', '#ffffff'], 'chevron', 192, '#2dd4bf', { kw: 1.08, mass: 1.03 }),
  C('Ion Storm', 'ev', 'super', ['#e8e8e8', '#6a2fc9', '#ffd22e'], 'split', 193, '#6a2fc9', { kw: 1.12, mass: 0.98 }),
  C('Watt Wagon', 'ev', 'wagon', ['#2b2f36', '#8be04e', '#ffffff'], 'stripes', 194, '#8be04e', { mass: 1.05 }),
  C('Spark Coil', 'ev', 'smallhatch', ['#ff2a6d', '#141414', '#ffffff'], 'classic', 195, '#141414', { mass: 0.92, kw: 0.85 }),
  // ---- cars built from ready-made models (models/*.glb, credits in models/CREDITS.txt), loaded when chosen
  // Street
  G('Kenney Sedan', 'ct', 'kenney-sedan', 'sedan', ['#e76048', '#66677c', '#ffffff'], 201),
  G('Kenney Taxi', 'ct', 'kenney-taxi', 'sedan', ['#ffb74c', '#66677b', '#ffffff'], 202),
  G('Kenney Police', 'ct', 'kenney-police', 'sedan', ['#72758a', '#d0d0e1', '#ffffff'], 203, { drive: 'RWD', kw: 1.45 }),
  G('Kenney SUV', 'ct', 'kenney-suv', 'suv', ['#66667b', '#42ab7b', '#ffffff'], 204, { drive: 'AWD', mass: 1.3, kw: 1.3 }),
  G('Kenney SUV Luxury', 'ct', 'kenney-suv-luxury', 'suv', ['#ffb54a', '#67687d', '#ffffff'], 205, { drive: 'AWD', mass: 1.35, kw: 1.5 }),
  G('Kenney Van', 'ct', 'kenney-van', 'van', ['#658ed6', '#65657a', '#ffffff'], 206, { mass: 1.4, kw: 1.1 }),
  G('KayKit Hatchback', 'ct', 'kaykit-hatchback', 'smallhatch', ['#292929', '#ce2229', '#ffffff'], 207, { mass: 0.9 }),
  G('KayKit Sedan', 'ct', 'kaykit-sedan', 'sedan', ['#292929', '#52728a', '#ffffff'], 208),
  G('KayKit Station Wagon', 'ct', 'kaykit-stationwagon', 'wagon', ['#008c55', '#292929', '#ffffff'], 209, { mass: 1.08 }),
  G('KayKit Taxi', 'ct', 'kaykit-taxi', 'sedan', ['#b26d2f', '#e5b555', '#ffffff'], 210),
  G('KayKit Police', 'ct', 'kaykit-police', 'sedan', ['#232628', '#898474', '#ffffff'], 211, { drive: 'RWD', kw: 1.45 }),
  G('Quaternius Normal Car', 'ct', 'quaternius-normalcar1', 'sedan', ['#90b0d1', '#2f2f2f', '#ffffff'], 212),
  G('Quaternius Normal Car 2', 'ct', 'quaternius-normalcar2', 'hatch', ['#b4c3d1', '#2f2f2f', '#ffffff'], 213, { mass: 0.95 }),
  G('Quaternius Cop', 'ct', 'quaternius-cop', 'sedan', ['#c3c3c3', '#2a2a2a', '#ffffff'], 214, { drive: 'RWD', kw: 1.45 }),
  G('Quaternius Taxi', 'ct', 'quaternius-taxi', 'sedan', ['#d1b63c', '#2f2f2f', '#ffffff'], 215),
  G('Quaternius SUV', 'ct', 'quaternius-suv', 'suv', ['#c5c5c5', '#2d2d2d', '#ffffff'], 216, { drive: 'AWD', mass: 1.3, kw: 1.3 }),
  G('Godot Minivan', 'ct', 'godot-minivan', 'van', ['#e72222', '#a3a3a3', '#ffffff'], 217, { mass: 1.3, kw: 1.15 }),
  G('Khronos Toy Car', 'ct', 'khronos-toy-car', 'coupe', ['#007829', '#fafafa', '#ffffff'], 218, { drive: 'RWD', kw: 1.6, mass: 1.15 }),
  // Sports
  G('Kenney Sedan Sports', 'sp', 'kenney-sedan-sports', 'sedan', ['#f46843', '#67677c', '#ffffff'], 219, { cogH: 0.42 }),
  G('Kenney Hatchback Sports', 'sp', 'kenney-hatchback-sports', 'hatch', ['#42ab7c', '#67687d', '#ffffff'], 220, { cogH: 0.42, drive: 'AWD', mass: 0.92, kw: 0.9 }),
  G('Quaternius Sports Car', 'sp', 'quaternius-sportscar', 'coupe', ['#d18d53', '#2f2f2f', '#ffffff'], 221, { cogH: 0.42 }),
  G('Quaternius Sports Car 2', 'sp', 'quaternius-sportscar2', 'super', ['#c3c3c3', '#2f2f2f', '#ffffff'], 222, { cogH: 0.42, kw: 1.15 }),
  G('Khronos Car Concept', 'sp', 'khronos-car-concept', 'super', ['#d50000', '#3e3e3e', '#ffffff'], 223, { cogH: 0.42, drive: 'AWD', kw: 1.35, grip: 1.04 }),
  // Open-wheel
  G('Kenney Race', 'ow', 'kenney-race', 'super', ['#e66048', '#66667b', '#ffffff'], 224, { cogH: 0.34 }),
  G('Kenney Race Future', 'ow', 'kenney-race-future', 'super', ['#6078cc', '#66667b', '#ffffff'], 225, { cogH: 0.34, kw: 1.05, grip: 1.02 }),
  G('Kenney Race Car Green', 'ow', 'kenney-racecar-green', 'super', ['#95c4b0', '#1a1a1a', '#ffffff'], 226, { cogH: 0.34 }),
  G('Kenney Race Car Orange', 'ow', 'kenney-racecar-orange', 'super', ['#fbdd8b', '#8d8d8d', '#ffffff'], 227, { cogH: 0.34, kw: 1.03 }),
  G('Kenney Race Car Red', 'ow', 'kenney-racecar-red', 'super', ['#f59c9b', '#8d8d8d', '#ffffff'], 228, { cogH: 0.34, grip: 1.03 }),
  G('Kenney Race Car White', 'ow', 'kenney-racecar-white', 'super', ['#f9f9fb', '#8d8d8d', '#ffffff'], 229, { cogH: 0.34, mass: 0.97 }),
  // Kart
  G('Kenney Kart Oobi', 'ka', 'kenney-kart-oobi', 'buggy', ['#8679dc', '#bcbdf2', '#ffffff'], 230, { cogH: 0.3 }),
  G('Kenney Kart Oodi', 'ka', 'kenney-kart-oodi', 'buggy', ['#d9718c', '#7d829c', '#ffffff'], 231, { cogH: 0.3, kw: 1.05 }),
  G('Kenney Kart Ooli', 'ka', 'kenney-kart-ooli', 'buggy', ['#d49a3a', '#7d829c', '#ffffff'], 232, { cogH: 0.3, grip: 1.03 }),
  G('Kenney Kart Oopi', 'ka', 'kenney-kart-oopi', 'buggy', ['#459587', '#bdc6ee', '#ffffff'], 233, { cogH: 0.3, mass: 0.96 }),
  G('Kenney Kart Oozi', 'ka', 'kenney-kart-oozi', 'buggy', ['#c29c8a', '#bdc6ee', '#ffffff'], 234, { cogH: 0.3, kw: 0.95, grip: 1.05 }),
  // Motorbike
  G('Kenney Motorcycle', 'mb', 'kenney-motorcycle', 'buggy', ['#348a65', '#b4bce1', '#ffffff'], 235, { minTrack: 1.2, cogH: 0.45 }),
  // Service
  G('Kenney Delivery', 'wk', 'kenney-delivery', 'van', ['#58c286', '#6e6f84', '#ffffff'], 236),
  G('Kenney Delivery Flatbed', 'wk', 'kenney-delivery-flat', 'van', ['#67687d', '#e55f48', '#ffffff'], 237, { mass: 0.95 }),
  G('Kenney Truck', 'wk', 'kenney-truck', 'pickup', ['#3ea87a', '#39393e', '#ffffff'], 238, { mass: 0.9, kw: 1.1 }),
  G('Kenney Truck Flatbed', 'wk', 'kenney-truck-flat', 'pickup', ['#dddde9', '#66677c', '#ffffff'], 239, { mass: 0.88, kw: 1.1 }),
  G('Kenney Garbage Truck', 'wk', 'kenney-garbage-truck', 'van', ['#54bd84', '#67677c', '#ffffff'], 240, { mass: 1.45, kw: 1.3 }),
  G('Kenney Fire Truck', 'wk', 'kenney-firetruck', 'van', ['#f86a42', '#66667b', '#ffffff'], 241, { mass: 1.4, kw: 1.4 }),
  G('Kenney Ambulance', 'wk', 'kenney-ambulance', 'van', ['#67677c', '#f4f4f9', '#ffffff'], 242, { kw: 1.15 }),
  G('Godot Truck Cab', 'wk', 'godot-truck-cab', 'van', ['#a3a3a3', '#0a0041', '#ffffff'], 243, { mass: 1.15, kw: 1.3 }),
  G('Godot Tow Truck', 'wk', 'godot-tow-truck', 'van', ['#958630', '#a3a3a3', '#ffffff'], 244, { mass: 1.2, kw: 1.3 }),
  G('Cesium Milk Truck', 'wk', 'khronos-milk-truck', 'van', ['#fefefe', '#414141', '#ffffff'], 245, { mass: 1.1 }),
  // Stadium Truck
  G('Kenney Stadium Green', 'st', 'kenney-truck-green', 'trophy', ['#399b70', '#3c3c42', '#ffffff'], 246),
  G('Kenney Stadium Purple', 'st', 'kenney-truck-purple', 'trophy', ['#9e70e1', '#3c3c42', '#ffffff'], 247, { kw: 1.04 }),
  G('Kenney Stadium Red', 'st', 'kenney-truck-red', 'trophy', ['#f86a42', '#3c3c43', '#ffffff'], 248, { grip: 1.03 }),
  G('Kenney Stadium Yellow', 'st', 'kenney-truck-yellow', 'trophy', ['#ffcf60', '#3c3c42', '#ffffff'], 249, { mass: 0.96 }),
  // Farm
  G('Kenney Tractor', 'fm', 'kenney-tractor', 'pickup', ['#65657a', '#ff9832', '#ffffff'], 250),
  G('Kenney Police Tractor', 'fm', 'kenney-tractor-police', 'pickup', ['#74768b', '#f8f9fc', '#ffffff'], 251, { kw: 1.2 }),
  G('Kenney Shovel Tractor', 'fm', 'kenney-tractor-shovel', 'pickup', ['#717388', '#2b9470', '#ffffff'], 252, { mass: 1.3, kw: 1.15 }),
  // Sci-fi
  G('KayKit Space Truck', 'sf', 'kaykit-spacetruck', 'van', ['#7c868b', '#d1d8db', '#ffffff'], 253),
  G('KayKit Space Truck Large', 'sf', 'kaykit-spacetruck-large', 'van', ['#d2dadd', '#7c868b', '#ffffff'], 254, { mass: 1.3, kw: 1.25 }),
];

export const QUALITY = {
  lowest: { label: 'Lowest', pr: 0.8, shadow: 1024, shadowR: 26, msaa: 0, ao: false, fxaa: true, bloom: false, grass: 6000, field: 44, trees: 2600, rocks: 350, terrainVerts: 150000, particles: 500, treeShadow: false, extras: 'light' },
  low: { label: 'Low', pr: 0.75, shadow: 1024, shadowR: 32, msaa: 0, ao: false, fxaa: true, bloom: false, grass: 10000, field: 56, trees: 6000, rocks: 900, terrainVerts: 220000, particles: 900, treeShadow: false },
  medium: { label: 'Medium', pr: 1.0, shadow: 2048, shadowR: 42, msaa: 4, ao: false, fxaa: false, bloom: true, grass: 22000, field: 80, trees: 13000, rocks: 1800, terrainVerts: 340000, particles: 1500, treeShadow: true },
  high: { label: 'High', pr: 1.25, shadow: 2048, shadowR: 48, msaa: 0, ao: true, aoScale: 0.5, fxaa: true, bloom: true, grass: 46000, field: 104, trees: 21000, rocks: 2600, terrainVerts: 450000, particles: 2400, treeShadow: true },
  ultra: { label: 'Ultra', pr: 2.0, shadow: 4096, shadowR: 56, msaa: 0, ao: true, aoScale: 0.75, fxaa: true, bloom: true, grass: 80000, field: 136, trees: 32000, rocks: 3600, terrainVerts: 620000, particles: 3400, treeShadow: true },
};

/* Songbook: the tunes (all public domain, or written for Fretly) and the arranger that turns them into guitar parts.
 * mel: note:beats, "r" = rest. chords: one per bar, "G_D" splits a bar evenly. lyr: one syllable per note ("_" holds the last one, "-" at the end joins to the next).
 * tab: string:fret notes joined with "+", then /beats, for pieces with their own fingering. pick: beats before bar 1. */
(function () {
  const rep = (s, n) => Array(n).fill(s).join(' ');
  const S = [];
  const add = (o) => S.push(Object.assign({ beats: 4, pick: 0, voice: null }, o));

  add({ id: 'mary', title: 'Mary Had a Little Lamb', by: 'Lowell Mason, 1831', level: 1, key: 'G', bpm: 96, style: 'folk', tip: 'Three strings, four notes. The perfect first tune.',
    chords: 'G G D G G G D G',
    mel: 'B3:1 A3:1 G3:1 A3:1 B3:1 B3:1 B3:2 A3:1 A3:1 A3:2 B3:1 D4:1 D4:2 B3:1 A3:1 G3:1 A3:1 B3:1 B3:1 B3:1 B3:1 A3:1 A3:1 B3:1 A3:1 G3:4',
    lyr: 'Ma- ry had a lit- tle lamb, lit- tle lamb, lit- tle lamb, Ma- ry had a lit- tle lamb, its fleece was white as snow.' });
  const tw = 'G3:1 G3:1 D4:1 D4:1 E4:1 E4:1 D4:2 C4:1 C4:1 B3:1 B3:1 A3:1 A3:1 G3:2', twm = 'D4:1 D4:1 C4:1 C4:1 B3:1 B3:1 A3:2';
  add({ id: 'twinkle', title: 'Twinkle, Twinkle, Little Star', by: 'French melody, 1761', level: 1, key: 'G', bpm: 92, style: 'folk', tip: 'Keep each note ringing until the next one starts.',
    chords: 'G C_G C_G D_G G_C G_D G_C G_D G C_G C_G D_G', mel: `${tw} ${twm} ${twm} ${tw}`,
    lyr: 'Twin- kle, twin- kle, lit- tle star, how I won- der what you are. Up a- bove the world so high, like a dia- mond in the sky. Twin- kle, twin- kle, lit- tle star, how I won- der what you are.' });
  add({ id: 'jacques', title: 'Frère Jacques', by: 'French round, 1780s', level: 1, key: 'G', bpm: 104, style: 'folk', tip: 'Every bar is played twice, so you get a second try at everything.',
    chords: 'G G G G G G G_D G_D', mel: 'G3:1 A3:1 B3:1 G3:1 G3:1 A3:1 B3:1 G3:1 B3:1 C4:1 D4:2 B3:1 C4:1 D4:2 D4:.5 E4:.5 D4:.5 C4:.5 B3:1 G3:1 D4:.5 E4:.5 D4:.5 C4:.5 B3:1 G3:1 G3:1 D3:1 G3:2 G3:1 D3:1 G3:2',
    lyr: 'Frè- re Jac- ques, Frè- re Jac- ques, dor- mez- vous? Dor- mez- vous? Son- nez les ma- ti- nes, son- nez les ma- ti- nes, din, dan, don. Din, dan, don.' });
  const od = 'B3:1 B3:1 C4:1 D4:1 D4:1 C4:1 B3:1 A3:1 G3:1 G3:1 A3:1 B3:1';
  add({ id: 'ode', title: 'Ode to Joy', by: 'Ludwig van Beethoven, 1824', level: 1, key: 'G', bpm: 104, style: 'march', tip: 'Mostly steps: each note is next door to the last.',
    chords: 'G D G D G D G D_G D_G D_G D_G A7_D G D G D_G', mel: `${od} B3:1.5 A3:.5 A3:2 ${od} A3:1.5 G3:.5 G3:2 A3:1 A3:1 B3:1 G3:1 A3:1 B3:.5 C4:.5 B3:1 G3:1 A3:1 B3:.5 C4:.5 B3:1 A3:1 G3:1 A3:1 D3:2 ${od} A3:1.5 G3:.5 G3:2` });
  add({ id: 'row', title: 'Row, Row, Row Your Boat', by: 'Traditional, 1852', level: 1, key: 'G', beats: 6, bpm: 210, style: 'six8', tip: 'Six quick beats in a bar. Feel two big pulses: ONE two three FOUR five six.',
    chords: 'G G G G G G D7 G', mel: 'G3:3 G3:3 G3:2 A3:1 B3:3 B3:2 A3:1 B3:2 C4:1 D4:6 G4:1 G4:1 G4:1 D4:1 D4:1 D4:1 B3:1 B3:1 B3:1 G3:1 G3:1 G3:1 D4:2 C4:1 B3:2 A3:1 G3:6',
    lyr: 'Row, row, row your boat gent- ly down the stream. Mer- ri- ly, mer- ri- ly, mer- ri- ly, mer- ri- ly, life is but a dream.' });
  add({ id: 'birthday', title: 'Happy Birthday to You', by: 'Patty and Mildred Hill, 1893', level: 1, key: 'G', beats: 3, pick: 1, bpm: 100, style: 'waltz', tip: 'Learn this one and you’ll be asked to play it several times a year.',
    chords: 'G D7 D7 G G C G_G_D7 G', mel: 'D3:.75 D3:.25 E3:1 D3:1 G3:1 F#3:2 D3:.75 D3:.25 E3:1 D3:1 A3:1 G3:2 D3:.75 D3:.25 D4:1 B3:1 G3:1 F#3:1 E3:1 C4:.75 C4:.25 B3:1 G3:1 A3:1 G3:2',
    lyr: 'Hap- py birth- day to you, hap- py birth- day to you, hap- py birth- day, dear _ friend, hap- py birth- day to you.' });
  add({ id: 'saints', title: 'When the Saints Go Marching In', by: 'American spiritual', level: 1, key: 'G', pick: 3, bpm: 138, style: 'folk', tip: 'Don’t play on beat one. Wait for it, then come in.',
    chords: 'G G G G G G D D7 G G7 C C G G_D7 G G', mel: 'G3:1 B3:1 C4:1 D4:5 G3:1 B3:1 C4:1 D4:5 G3:1 B3:1 C4:1 D4:2 B3:2 G3:2 B3:2 A3:5 B3:1 B3:1 A3:1 G3:3 G3:1 B3:2 D4:1 D4:1 D4:1 C4:5 B3:1 C4:1 D4:2 B3:2 G3:2 A3:2 G3:5',
    lyr: 'Oh, when the saints go march- ing in, oh, when the saints go march- ing in, oh Lord, I want to be in that num- ber when the saints go march- ing in.' });
  const jb = 'B3:1 B3:1 B3:2 B3:1 B3:1 B3:2 B3:1 D4:1 G3:1.5 A3:.5 B3:4 C4:1 C4:1 C4:1.5 C4:.5 C4:1 B3:1 B3:1 B3:.5 B3:.5';
  add({ id: 'jingle', title: 'Jingle Bells', by: 'James Lord Pierpont, 1857', level: 1, key: 'G', bpm: 160, style: 'country', tip: 'Start at 60% speed. It should bounce, not hurry.',
    chords: 'G G G G C G A7 D7 G G G G C G D7 G', mel: `${jb} B3:1 A3:1 A3:1 B3:1 A3:2 D4:2 ${jb} D4:1 D4:1 C4:1 A3:1 G3:4`,
    lyr: 'Jin- gle bells, jin- gle bells, jin- gle all the way. Oh, what fun it is to ride in a one- horse o- pen sleigh, hey! Jin- gle bells, jin- gle bells, jin- gle all the way. Oh, what fun it is to ride in a one- horse o- pen sleigh.' });
  add({ id: 'grace', title: 'Amazing Grace', by: '“New Britain” hymn tune, 1829', level: 1, key: 'G', beats: 3, pick: 1, bpm: 84, style: 'waltz', tip: 'Slow and singing. Let the long notes breathe.',
    chords: 'G G C G G G D D7 G G7 C G Em D7 G G', mel: 'D3:1 G3:2 B3:.5 G3:.5 B3:2 A3:1 G3:2 E3:1 D3:2 D3:1 G3:2 B3:.5 G3:.5 B3:2 A3:1 D4:5 B3:1 D4:2 B3:.5 G3:.5 B3:2 A3:1 G3:2 E3:1 D3:2 D3:1 G3:2 B3:.5 G3:.5 B3:2 A3:1 G3:5',
    lyr: 'A- maz- ing _ grace! How sweet the sound that saved a _ wretch like me. I once was _ lost, but now am found, was blind, but _ now I see.' });
  const s1 = 'G3:.5 A3:.5 B3:1 D4:1 D4:1.5 E4:.5 D4:1 B3:1 G3:1.5 A3:.5 B3:1 B3:1 A3:1 G3:1 A3:3', s2 = 'G3:.5 A3:.5 B3:1 D4:1 D4:1.5 E4:.5 D4:1 B3:1 G3:1.5 A3:.5 B3:1 B3:1 A3:1 A3:1 G3:3';
  add({ id: 'susanna', title: 'Oh! Susanna', by: 'Stephen Foster, 1848', level: 2, key: 'G', pick: 1, bpm: 126, style: 'country', tip: 'The two pickup notes lead you into beat one.',
    chords: 'G G G D G G G_D G C C G D G G G_D G', mel: `${s1} ${s2} r:1 C4:2 C4:2 E4:1 E4:2 E4:1 D4:1 D4:1 B3:1 G3:1 A3:3 ${s2}`,
    lyr: 'Oh, I come from Al- a- ba- ma with a ban- jo on my knee. I’m _ goin’ to Lou’- si- an- a, _ my true love for to see. Oh! Su- san- na, oh, don’t you cry for me, for I come from Al- a- ba- ma with a ban- jo on my knee.' });
  add({ id: 'silent', title: 'Silent Night', by: 'Franz Xaver Gruber, 1818', level: 2, key: 'C', beats: 3, bpm: 88, style: 'waltz', tip: 'A long, lilting three. Lean on beat one.',
    chords: 'C C C C G G C C F F C C F F C C G7 G7 C C C G7 C C', mel: 'G3:1.5 A3:.5 G3:1 E3:3 G3:1.5 A3:.5 G3:1 E3:3 D4:2 D4:1 B3:3 C4:2 C4:1 G3:3 A3:2 A3:1 C4:1.5 B3:.5 A3:1 G3:1.5 A3:.5 G3:1 E3:3 A3:2 A3:1 C4:1.5 B3:.5 A3:1 G3:1.5 A3:.5 G3:1 E3:3 D4:2 D4:1 F4:1.5 D4:.5 B3:1 C4:3 E4:3 C4:1 G3:1 E3:1 G3:1.5 F3:.5 D3:1 C3:6',
    lyr: 'Si- _ lent night, ho- _ ly night, all is calm, all is bright. Round yon vir- _ gin, moth- er and child, ho- ly in- fant, so ten- der and mild, sleep in heav- en- ly peace, _ sleep _ in heav- en- ly peace.' });
  const dh = 'D4:1.5 C4:.5 B3:1 A3:1 G3:1 A3:1 B3:1 G3:1 A3:.5 B3:.5 C4:.5 A3:.5 B3:1.5 A3:.5 G3:1 F#3:1 G3:2';
  add({ id: 'deck', title: 'Deck the Halls', by: 'Welsh carol, 1500s', level: 2, key: 'G', bpm: 132, style: 'march', tip: 'Try the high notes in the third line with your ring finger and pinky.',
    chords: 'G G D7_G D7_G G G D7_G D7_G D7 G_D G A7_D G G C_G D7_G', mel: `${dh} ${dh} A3:1.5 B3:.5 C4:1 A3:1 B3:1.5 C4:.5 D4:1 A3:1 B3:.5 C#4:.5 D4:1 E4:.5 F#4:.5 G4:1 F#4:1 E4:1 D4:2 D4:1.5 C4:.5 B3:1 A3:1 G3:1 A3:1 B3:1 G3:1 E4:.5 E4:.5 E4:.5 E4:.5 D4:1.5 C4:.5 B3:1 A3:1 G3:2`,
    lyr: 'Deck the halls with boughs of hol- ly, fa la la la la, la la la la. ’Tis the sea- son to be jol- ly, fa la la la la, la la la la. Don we now our gay ap- par- el, fa la la, la la la, la la la. Troll the an- cient Yule- tide car- ol, fa la la la la, la la la la.' });
  add({ id: 'auld', title: 'Auld Lang Syne', by: 'Scots melody, words by Robert Burns, 1788', level: 2, key: 'G', pick: 1, bpm: 100, style: 'folk', tip: 'Long-short, long-short: the dotted rhythm is the whole song.',
    chords: 'G D G C G D C_D G G D G C G D C_D G', mel: 'D3:1 G3:1.5 G3:.5 G3:1 B3:1 A3:1.5 G3:.5 A3:1 B3:1 G3:1.5 G3:.5 B3:1 D4:1 E4:3 E4:1 D4:1.5 B3:.5 B3:1 G3:1 A3:1.5 G3:.5 A3:1 B3:1 G3:1.5 E3:.5 E3:1 D3:1 G3:3 E4:1 D4:1.5 B3:.5 B3:1 G3:1 A3:1.5 G3:.5 A3:1 E4:1 D4:1.5 B3:.5 B3:1 D4:1 E4:3 E4:1 D4:1.5 B3:.5 B3:1 G3:1 A3:1.5 G3:.5 A3:1 B3:1 G3:1.5 E3:.5 E3:1 D3:1 G3:3',
    lyr: 'Should auld ac- quain- tance be for- got, and nev- er brought to mind? Should auld ac- quain- tance be for- got, and days of auld lang syne? For auld _ lang _ syne, my dear, for auld _ lang _ syne, we’ll take a cup o’ kind- ness yet, for auld _ lang _ syne.' });
  add({ id: 'aura', title: 'Aura Lee', by: 'George Poulton, 1861', level: 2, key: 'G', bpm: 88, style: 'ballad', tip: 'You may know this melody from a much later love song.',
    chords: 'G A7 D7 G G A7 D7 G G B7 Em G7 C A7 D7 G', mel: `${rep('D3:1 G3:1 F#3:1 G3:1 A3:1 E3:1 A3:2 G3:1 F#3:1 E3:1 F#3:1 G3:4', 2)} B3:1 B3:1 B3:2 B3:1 B3:1 B3:2 B3:1 A3:1 G3:1 A3:1 B3:4 B3:1 B3:1 C4:1 B3:1 A3:1 E3:1 A3:2 G3:1 F#3:1 E3:1 F#3:1 G3:4`,
    lyr: 'When the black- bird in the spring, on the wil- low tree, sat and rocked, I heard him sing, sing- ing Au- ra Lee. Au- ra Lee, Au- ra Lee, maid with gold- en hair, sun- shine came a- long with thee, swal- lows in the air.' });
  const dsA = 'B3:1 B3:.5 B3:.5 B3:1 B3:.5 B3:.5 B3:1 E3:1 G3:1 B3:1 A3:1 A3:.5 A3:.5 A3:1 A3:.5 A3:.5 A3:1 D3:1 F#3:1 A3:1', dsB = 'B3:1 C#4:1 D4:1 E4:1 D4:1 B3:1 A3:1 F#3:1 E3:2 E3:2';
  add({ id: 'sailor', title: 'Drunken Sailor', by: 'Sea shanty, 1830s', level: 2, key: 'Em', bpm: 126, style: 'stomp', tip: 'Two chords, one bar shape each. Great for loud, steady strumming.',
    chords: 'Em Em D D Em Em D Em Em Em D D Em Em D Em', mel: `${dsA} B3:1 B3:.5 B3:.5 B3:1 B3:.5 B3:.5 ${dsB} B3:2 B3:1 B3:1 B3:1 E3:1 G3:1 B3:1 A3:2 A3:1 A3:1 A3:1 D3:1 F#3:1 A3:1 B3:2 B3:1 B3:1 ${dsB}`,
    lyr: 'What shall we do with a drunk- en sail- or, what shall we do with a drunk- en sail- or, what shall we do with a drunk- en sail- or, ear- ly in the morn- ing? Way, hay, and up she ris- es, way, hay, and up she ris- es, way, hay, and up she ris- es, ear- ly in the morn- ing.' });
  const gr1 = 'C4:2 D4:1 E4:1.5 F4:.5 E4:1 D4:2 B3:1 G3:1.5 A3:.5 B3:1', gr2 = 'C4:2 A3:1 A3:1.5 G#3:.5 A3:1 B3:2 G#3:1', gr3 = 'C4:1.5 B3:.5 A3:1 G#3:1.5 F#3:.5 G#3:1', gr4 = 'G4:3 G4:1.5 F#4:.5 E4:1 D4:2 B3:1 G3:1.5 A3:.5 B3:1';
  add({ id: 'greensleeves', title: 'Greensleeves', by: 'English ballad, 1580', level: 2, key: 'Am', beats: 3, pick: 1, bpm: 116, style: 'waltz', tip: 'Written when Elizabeth I was queen, and still a guitar favourite.',
    chords: 'Am Am G G Am Am E E Am Am G G Am E Am Am C C G G Am Am E E C C G G Am E Am Am', mel: `A3:1 ${gr1} ${gr2} E3:2 A3:1 ${gr1} ${gr3} A3:3 A3:3 ${gr4} ${gr2} E3:3 ${gr4} ${gr3} A3:3 A3:2`,
    lyr: 'A- las, my love, _ you do me wrong _ to cast me off _ dis- cour- teous- ly, for I have loved _ you well and long, _ de- light- ing in your com- pa- ny, _ Green- sleeves _ was all my joy, _ _ Green- sleeves was _ my de- _ light, Green- sleeves _ was my heart of _ gold, and who but my la- dy Green- sleeves.' });
  add({ id: 'minuet', title: 'Minuet in G', by: 'Christian Petzold, 1725', level: 2, key: 'G', beats: 3, bpm: 108, style: 'classical', tip: 'From Anna Magdalena Bach’s notebook. Keep the eighth notes even.',
    chords: 'G G C G Am G D D G G C G Am G D7 G', mel: (() => { const a = 'D4:1 G3:.5 A3:.5 B3:.5 C4:.5 D4:1 G3:1 G3:1 E4:1 C4:.5 D4:.5 E4:.5 F#4:.5 G4:1 G3:1 G3:1 C4:1 D4:.5 C4:.5 B3:.5 A3:.5 B3:1 C4:.5 B3:.5 A3:.5 G3:.5'; return `${a} F#3:1 G3:.5 A3:.5 B3:.5 G3:.5 A3:3 ${a} A3:1 B3:.5 A3:.5 G3:.5 F#3:.5 G3:3`; })() });
  add({ id: 'canon', title: 'Canon in D (in G)', by: 'Johann Pachelbel, about 1690', level: 2, key: 'G', bpm: 92, style: 'classical', tip: 'Eight chords round and round. The melody gets busier each time.',
    chords: rep('G_D Em_Bm C_G C_D', 3) + ' G', mel: 'B3:2 A3:2 G3:2 F#3:2 E3:2 D3:2 E3:2 F#3:2 G4:2 F#4:2 E4:2 D4:2 C4:2 B3:2 C4:2 A3:2 G3:1 B3:1 D4:1 C4:1 B3:1 G3:1 B3:1 A3:1 G3:1 E3:1 G3:1 D4:1 C4:1 E4:1 D4:1 C4:1 B3:4' });
  const cc = 'A3:.5 C4:.5 B3:.5 A3:.5 D4:1 D4:1 D4:.5 E4:.5 B3:.5 C4:.5 A3:1 A3:1 A3:.5 C4:.5 B3:.5 A3:.5';
  add({ id: 'cancan', title: 'Can-Can', by: 'Jacques Offenbach, 1858', level: 3, key: 'G', bpm: 112, style: 'march', tip: 'Learn it at half speed. The fun is in getting it fast.',
    chords: 'G_D G_D7 D7 G_D7 G_D G_D7 D7 G', mel: `G3:2 ${cc} G3:.5 G4:.5 F#4:.5 E4:.5 D4:.5 C4:.5 B3:.5 A3:.5 G3:2 ${cc} G3:.5 D4:.5 A3:.5 B3:.5 G3:1 r:1` });
  const mk = 'E3:.5 F#3:.5 G3:.5 A3:.5 B3:.5 G3:.5 B3:1 A#3:.5 F#3:.5 A#3:1 A3:.5 F3:.5 A3:1 E3:.5 F#3:.5 G3:.5 A3:.5 B3:.5 G3:.5 B3:.5 E4:.5 D4:.5 B3:.5 G3:.5 B3:.5 D4:2', mk2 = 'B3:.5 C#4:.5 D#4:.5 E4:.5 F#4:.5 D#4:.5 F#4:1 G4:.5 D#4:.5 G4:1 F#4:.5 D#4:.5 F#4:1';
  add({ id: 'mountain', title: 'In the Hall of the Mountain King', by: 'Edvard Grieg, 1875', level: 3, key: 'Em', bpm: 92, style: 'metal', voice: 'crunch', tip: 'It creeps in slowly. Turn the speed up each time round and it becomes a monster.',
    chords: 'E5 E5 E5 G5 B5 B5 B5 B5 E5 E5 E5 E5', mel: `${mk} ${mk2} B3:.5 C#4:.5 D#4:.5 E4:.5 F#4:.5 D#4:.5 F#4:1 G4:.5 D#4:.5 G4:1 F#4:2 ${mk.replace(/D4:2$/, 'E4:2')}` });
  const el = 'E4:.5 D#4:.5 E4:.5 B3:.5 D4:.5 C4:.5 A3:1 r:.5 C3:.5 E3:.5 A3:.5 B3:1 r:.5';
  add({ id: 'elise', title: 'Für Elise', by: 'Ludwig van Beethoven, 1810', level: 3, key: 'Am', beats: 3, pick: 1, bpm: 124, style: 'classical', tip: 'The opening wobble is just frets 0 and 4 on strings one and two.',
    chords: 'Am Am E Am Am Am E Am', mel: `E4:.5 D#4:.5 ${el} E3:.5 G#3:.5 B3:.5 C4:1 r:.5 E3:.5 E4:.5 D#4:.5 ${el} E3:.5 C4:.5 B3:.5 A3:2` });
  // Romance: melody on string 1 over open strings, with its own fingering
  const T = (f, b, x, y) => f.map((n, i) => `1:${n}${i ? '' : '+' + b}/.34 2:${x}/.33 3:${y}/.33`).join(' ');
  const em = (f) => T(f, '6:0', 0, 0);
  add({ id: 'romance', title: 'Spanish Romance', by: 'Anonymous, 1800s', level: 3, key: 'Em', beats: 3, bpm: 72, style: 'solo', voice: 'nylon', tip: 'Ring finger sings the tune on string 1. Middle and index just roll underneath.',
    chords: 'Em Em Em Em Em Em Am Am B7 B7 Em Em B7 B7 Em Em',
    tab: [em([7, 7, 7]), em([7, 5, 3]), em([3, 2, 0]), em([0, 3, 7]), em([12, 12, 12]), em([12, 10, 8]), T([8, 7, 5], '5:0', 5, 5), T([5, 7, 8], '5:0', 5, 5), T([7, 8, 7], '6:7', 7, 8), T([11, 8, 7], '6:7', 7, 8), em([7, 5, 3]), em([3, 2, 0]), T([2, 2, 2], '5:2', 0, 2), T([2, 3, 2], '5:2', 0, 2), em([0, 0, 0]), '6:0+4:2+3:0+2:0+1:0/3'].join(' ') });
  // Written for Fretly
  add({ id: 'porch', title: 'Porch Light', by: 'Written for Fretly', level: 2, key: 'C', bpm: 84, style: 'solo', voice: 'steel', tip: 'Hold each chord shape and let your thumb rock between the bass strings.',
    chords: 'C C Am Am F F C G C Am F C',
    tab: ['5:3+1:0/.5 3:0/.5 4:2+2:1/.5 3:0/.5 5:3/.5 2:1/.5 4:2/.5 3:0/.5', '5:3+2:1/.5 3:0/.5 4:2+2:3/.5 3:0/.5 5:3+1:0/.5 2:1/.5 4:2/.5 3:0/.5', '5:0+1:0/.5 3:2/.5 4:2+2:1/.5 3:2/.5 5:0/.5 2:1/.5 4:2/.5 3:2/.5', '5:0+1:3/.5 3:2/.5 4:2+1:0/.5 3:2/.5 5:0+2:1/.5 3:2/.5 4:2/.5 3:2/.5',
      '4:3+1:1/.5 3:2/.5 2:1/.5 3:2/.5 4:3+1:3/.5 3:2/.5 1:1/.5 3:2/.5', '4:3+2:1/.5 3:2/.5 1:1/.5 3:2/.5 4:3+2:3/.5 3:2/.5 2:1/.5 3:2/.5', '5:3+1:0/.5 3:0/.5 4:2+2:1/.5 3:0/.5 5:3/.5 2:1/.5 4:2/.5 3:0/.5', '6:3+2:3/.5 3:0/.5 4:0+2:0/.5 3:0/.5 6:3+1:3/.5 2:0/.5 4:0/.5 3:0/.5',
      '5:3+1:0/.5 3:0/.5 4:2+2:1/.5 3:0/.5 5:3/.5 1:3/.5 4:2/.5 1:0/.5', '5:0+2:1/.5 3:2/.5 4:2+1:0/.5 3:2/.5 5:0/.5 2:1/.5 4:2/.5 3:2/.5', '4:3+1:1/.5 3:2/.5 2:1/.5 3:2/.5 6:3+2:0/.5 3:0/.5 2:3/.5 3:0/.5', '5:3+4:2+3:0+2:1+1:0/4'].join(' ') });
  const rf = (a, b, s) => `${a}/.5 ${a}/.5 ${s}/.5 ${a}/.5 ${b}/1 r/.5 ${a}/.5`;
  add({ id: 'copper', title: 'Copperhead Boogie', by: 'Written for Fretly', level: 3, key: 'E', bpm: 132, style: 'shuffle', voice: 'crunch', tip: 'A twelve-bar blues riff. Mute with the edge of your picking hand between the notes.',
    chords: 'E7 E7 E7 E7 A7 A7 E7 E7 B7 A7 E7 B7',
    tab: [rf('6:0', '6:3', '5:2'), '6:0/.5 6:0/.5 5:2/.5 5:4/.5 4:0/.5 5:4/.5 5:2/1', rf('6:0', '6:3', '5:2'), '3:0/.5 4:2/.5 4:0/.5 5:2/.5 6:3/.5 6:0/.5 6:0/1', rf('5:0', '5:3', '4:2'), '5:0/.5 5:0/.5 4:2/.5 4:4/.5 3:0/.5 4:4/.5 4:2/1', rf('6:0', '6:3', '5:2'), '3:0/.5 4:2/.5 4:0/.5 5:2/.5 6:3/.5 6:0/.5 6:0/1',
      '5:2/.5 5:2/.5 4:4/.5 5:2/.5 3:2/1 4:4/.5 5:2/.5', '5:0/.5 5:0/.5 4:2/.5 5:0/.5 3:0/1 4:2/.5 5:0/.5', '6:0/.5 6:0/.5 5:2/.5 6:0/.5 6:3/.5 6:4/.5 5:2/1', '5:2/.5 5:2/.5 5:1/.5 5:2/.5 6:2/1 6:0/1'].join(' ') });

  // ---------- arranger ----------
  const STD = [40, 45, 50, 55, 59, 64];
  const toMidi = (n) => { const m = n.match(/^([A-G])([#b]?)(\d)$/); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
  /** the easiest place to play a note: lowest fret, staying out of the way of strings already in use */
  function place(m, avoid) { let best = null; for (let s = 5; s >= 0; s--) { const f = m - STD[s]; if (f < 0 || f > 12 || (avoid && avoid.includes(s))) continue; const cost = f > 4 ? f * 3 : f; if (!best || cost < best.c) best = { s, f, m, c: cost }; } return best && { s: best.s, f: best.f, m }; }
  const STRUM = { // [beat, direction, strength] for one bar
    folk: [[0, 'D', 0.85], [1, 'D', 0.6], [1.5, 'U', 0.45], [2.5, 'U', 0.5], [3, 'D', 0.6], [3.5, 'U', 0.45]], country: [[0, 'B', 0.8], [1, 'D', 0.65], [2, 'B', 0.75], [3, 'D', 0.65]], march: [[0, 'D', 0.8], [2, 'D', 0.65]],
    ballad: [[0, 'D', 0.75], [2, 'D', 0.6], [3, 'U', 0.45]], stomp: [[0, 'D', 0.9], [1, 'D', 0.6], [2, 'D', 0.8], [3, 'D', 0.55], [3.5, 'U', 0.45]], waltz: [[0, 'B', 0.8], [1, 'D', 0.55], [2, 'D', 0.55]], six8: [[0, 'D', 0.8], [3, 'D', 0.65]],
    metal: [[0, 'D', 0.85], [1, 'D', 0.6], [2, 'D', 0.8], [3, 'D', 0.6]], shuffle: [[0, 'D', 0.8], [1, 'D', 0.6], [2, 'D', 0.8], [3, 'D', 0.6]], classical: [[0, 'D', 0.6]], solo: [[0, 'D', 0.6]],
  };
  const EASY = [[0, 'D', 0.8]];
  const cache = {};
  const Songs = {
    all: S, STD, toMidi, place,
    get(id) { return S.find((x) => x.id === id); },
    parts(s) { return s.tab ? [['tab', 'Solo guitar'], ['easy', 'Easy chords'], ['chords', 'Chords']] : [['melody', 'Melody'], ['easy', 'Easy chords'], ['chords', 'Strum'], ['finger', 'Fingerstyle']]; },
    /** chords with their beat positions: [{ t, d, name }] */
    chordsOf(s) { const out = []; s.chords.split(/\s+/).forEach((b, i) => { const c = b.split('_'), d = s.beats / c.length; c.forEach((n, k) => out.push({ t: s.pick + i * s.beats + k * d, d, name: n, bar: i })); }); return out; },
    bars(s) { return s.chords.split(/\s+/).length; },
    length(s) { return s.pick + Songs.bars(s) * s.beats; },
    voicing(name) { const p = ChordGen.parse(name); return p && p.qid ? ChordGen.best(p.root, p.qid) : null; },
    melody(s) {
      let t = 0; const ly = s.lyr ? s.lyr.split(/\s+/) : null; let li = 0; const out = [];
      (s.mel || '').split(/\s+/).filter(Boolean).forEach((k) => { const [n, d] = k.split(':'); if (n !== 'r') out.push({ t, d: +d, m: toMidi(n), lyr: ly ? ly[li++] : null }); t += +d; });
      return { notes: out, end: t, left: ly ? ly.length - li : 0 };
    },
    /** One playable part: [{ t, d, notes: [{ s, f, m }], lyr, name, dir, vel }] sorted by time */
    part(s, id) {
      const key = s.id + id; if (cache[key]) return cache[key];
      let ev = [];
      if (id === 'melody') ev = Songs.melody(s).notes.map((n) => ({ t: n.t, d: n.d, notes: [place(n.m)], lyr: n.lyr, vel: 0.85 }));
      else if (id === 'tab') { let t = 0; s.tab.split(/\s+/).forEach((k) => { const [n, d] = k.split('/'); if (n !== 'r') ev.push({ t, d: +d, vel: 0.8, notes: n.split('+').map((x) => { const [st, f] = x.split(':').map(Number); return { s: 6 - st, f, m: STD[6 - st] + f }; }) }); t += +d; }); }
      else if (id === 'finger') {
        const ch = Songs.chordsOf(s), at = (t) => ch.filter((c) => c.t <= t + 0.01).pop(); const mel = Songs.melody(s).notes, slots = new Map();
        mel.forEach((n) => slots.set(n.t.toFixed(2), { t: n.t, d: n.d, notes: [place(n.m)], lyr: n.lyr, vel: 0.85 }));
        ch.forEach((c) => {
          const v = Songs.voicing(c.name); if (!v) return; const low = v.frets.findIndex((f) => f >= 0); if (low < 0 || low > 2) return;
          const hits = c.d >= 4 && s.style !== 'classical' ? [0, 2] : [0];
          hits.forEach((h, i) => {
            const t = c.t + h, k = t.toFixed(2); let bs = low; if (i && v.frets[low + 1] >= 0 && low + 1 < 3) bs = low + 1;
            const b = { s: bs, f: v.frets[bs], m: STD[bs] + v.frets[bs], bass: true }, e = slots.get(k), ringing = mel.find((n) => n.t < t && n.t + n.d > t + 0.01);
            if (e) { if (e.notes[0].s > bs) e.notes.unshift(b); } else if (!ringing || place(ringing.m).s > bs) slots.set(k, { t, d: Math.min(2, c.d - h), notes: [b], lyr: null, vel: 0.7 });
          });
        });
        ev = [...slots.values()].sort((a, b) => a.t - b.t);
      } else {
        Songs.chordsOf(s).forEach((c) => {
          const v = Songs.voicing(c.name); if (!v) return; const all = v.frets.map((f, i) => (f >= 0 ? { s: i, f, m: STD[i] + f } : null)).filter(Boolean);
          (id === 'easy' ? EASY : STRUM[s.style] || EASY).forEach(([b, dir, vel], i, P) => {
            if (b >= c.d - 0.01) return; const nx = P[i + 1] && P[i + 1][0] < c.d ? P[i + 1][0] : c.d;
            ev.push({ t: c.t + b, d: nx - b, notes: dir === 'B' ? all.slice(0, 1) : dir === 'U' ? all.slice(-4) : all, name: c.name, dir, vel, chord: v });
          });
        });
      }
      return (cache[key] = ev);
    },
    maxFret(ev) { return ev.reduce((a, e) => Math.max(a, ...e.notes.map((n) => n.f)), 0); },
  };
  window.Songs = Songs;
})();

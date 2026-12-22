/* Course part three: lessons 21 to 30. Added to the same list, so everyone's progress in lessons 1 to 20 carries on. */
(function () {
  const L = window.LESSONS, set = (k, o) => () => Store.set(k, Object.assign(Store.get(k, {}), o)), T = (h) => ({ t: 'text', h });
  const song = (id, opt) => () => Store.set('songOpen', { id, opt }), ex = (id) => () => Store.set('tabEx', id), jam = (id) => () => Store.set('jamDraft', (window.JAM_SONGS || []).find((x) => x.id === id) || null);
  const A = [
    { id: 'l21', title: 'Triads up the neck', mins: 20,
      body: [T('<p>A <b>triad</b> is a chord cut down to its three notes: root, 3rd and 5th. Played on three neighbouring strings they are small, clear and quick to move, which is why they fill so many soul, reggae and funk records.</p><p>Every triad has three <b>inversions</b>, named by which note is lowest. Learn all three for C on the top three strings and you can play a C chord in three places without a big stretch.</p>'),
        { t: 'gen', items: [{ pc: 0, q: 'maj', src: 'A-shape', pos: 3 }, { pc: 0, q: 'maj', src: 'E-shape', pos: 8 }] }, T('<p>Play only the top three strings of each big shape above. Those are two of your three inversions. The Theory page shows the third.</p>')],
      check: ['I can play three C triads on the top three strings', 'I can do the same for G and F', 'I comped through Sugar and Salt using only small chords'],
      links: [{ label: 'Theory: triads', go: 'theory', setup: set('theory', { tab: 'triads', tRoot: 0, tQ: 'maj' }) }, { label: 'Jam: Sugar and Salt', go: 'jam', setup: jam('b11') }] },
    { id: 'l22', title: 'The CAGED map', mins: 25,
      body: [T('<p>The open shapes C, A, G, E and D, in that order, tile the whole neck for <b>any</b> chord. Find one shape and you know where the next begins, because neighbours share a root note.</p><p>Don’t learn it as theory. Pick C, play the five shapes going up, and say the shape’s name each time. Then do it for G, starting from the shape under your hand.</p>'), { t: 'chords', names: ['C', 'A', 'G', 'E', 'D'] }],
      check: ['I can play C major in five places', 'I can find the nearest G chord from any fret', 'I know which two shapes sit either side of the E-shape'],
      links: [{ label: 'Theory: CAGED', go: 'theory', setup: set('theory', { tab: 'caged' }) }, { label: 'C major shapes in the finder', go: 'finder', setup: set('finder', { root: 0, q: 'maj', vi: 0 }) }] },
    { id: 'l23', title: 'The major scale, end to end', mins: 20,
      body: [T('<p>The pentatonic is five notes. Add two more and you have the <b>major scale</b>, where nearly every melody lives. Start with one octave of G on the low strings, then stretch it across all six.</p><p>Say the numbers as you play: 1 2 3 4 5 6 7 1. The gaps between 3–4 and 7–8 are one fret, and all the others are two.</p>')],
      check: ['I can play G major up and down in one position without looking', 'I can stop on any number when asked', 'I played “Twinkle, Twinkle” by ear, starting on G'],
      links: [{ label: 'G major on the neck', go: 'scales', setup: () => Store.set('scaleState', { scale: 'major', root: 7, labels: 'intervals', pos: 0 }) }, { label: 'Tab: G major scale', go: 'tabs', setup: ex('gmajor') }, { label: 'Song: Minuet in G', go: 'songs', setup: song('minuet', { part: 'melody', mode: 'wait' }) }] },
    { id: 'l24', title: 'Harmonic minor and the pull home', mins: 20,
      body: [T('<p>In a minor key the V chord is often <b>major</b>, because its 3rd leans hard into the root. Raise the 7th of the minor scale to match it and you have the <b>harmonic minor</b>, with that dramatic, Spanish-sounding gap.</p><p>Use it only while the V chord plays. In A minor, that means G♯ over E7, then back to plain A minor.</p>')],
      check: ['I can hear the G♯ pulling up to A', 'I switched scales over the E7 in Low Tide', 'I played the melody of Greensleeves'],
      links: [{ label: 'A harmonic minor', go: 'scales', setup: () => Store.set('scaleState', { scale: 'harmmin', root: 9, labels: 'notes', pos: 0 }) }, { label: 'Jam: Low Tide', go: 'jam', setup: jam('b12') }, { label: 'Song: Greensleeves', go: 'songs', setup: song('greensleeves', { part: 'melody' }) }] },
    { id: 'l25', title: 'Shell chords and swinging time', mins: 20,
      body: [T('<p>Jazz rhythm players rarely strum six strings. A <b>shell</b> is three notes: root, 3rd and 7th. The bass player has the rest covered.</p><p>Play each shell short, right on the beat, and lift your fretting hand to stop it. Four even chops in a bar with a slight lean on 2 and 4 is the sound of a big band.</p>'), { t: 'gen', items: [{ pc: 2, q: 'm7', src: 'A-shape', pos: 5 }, { pc: 7, q: '7', src: 'E-shape', pos: 3 }, { pc: 0, q: 'maj7', src: 'A-shape', pos: 3 }] }],
      check: ['I can play ii–V–I in C with small shapes', 'My chords stop cleanly between beats', 'I made it through all four lines of Two-Five Diner'],
      links: [{ label: 'Jam: Two-Five Diner', go: 'jam', setup: jam('b13') }, { label: 'Metronome', go: 'rhythm' }] },
    { id: 'l26', title: 'Melody and bass together', mins: 25,
      body: [T('<p>This is where one guitar starts to sound like two. Your <b>thumb</b> plays a bass note on beat one while your fingers carry the tune on the thin strings.</p><p>Learn the tune first, alone. Then add only the first bass note of each bar. Every song in the Songbook has a fingerstyle part built this way.</p>')],
      check: ['I can play the melody of Amazing Grace from memory', 'I added a bass note at the start of each bar', 'I scored 80% on its fingerstyle part'],
      links: [{ label: 'Amazing Grace: melody', go: 'songs', setup: song('grace', { part: 'melody', mode: 'play' }) }, { label: 'Amazing Grace: fingerstyle', go: 'songs', setup: song('grace', { part: 'finger', mode: 'wait' }) }] },
    { id: 'l27', title: 'Follow the chords when you solo', mins: 25,
      body: [T('<p>One scale over a whole song sounds fine. Landing on a note from <b>the chord playing right now</b> sounds like you meant it.</p><p>Turn on the solo map in the Jam station. The red dots move as the chords change. Play whatever you like in between, but be on a red dot when each new chord arrives.</p>')],
      check: ['I landed on a red dot at every change for a whole verse', 'I found one note that fits two chords in a row', 'I left at least one bar of silence'],
      links: [{ label: 'Jam: First Light with the solo map', go: 'jam', setup: () => { jam('b2')(); Store.set('jamOpts', Object.assign(Store.get('jamOpts', {}), { solo: true })); } }, { label: 'Jam: Slow Burn Blues', go: 'jam', setup: jam('b15') }] },
    { id: 'l28', title: 'Building speed that stays clean', mins: 20,
      body: [T('<p>Speed is accuracy you no longer have to think about. Find the tempo where a passage is <b>perfect</b>, play it three times, then go up by 5. The moment it gets untidy, drop back 10.</p><p>Keep your pick shallow and your fingers close to the strings. Tension is the real speed limit, so shake your hands out often.</p>')],
      check: ['I moved one exercise up by 20 BPM this week', 'My shoulders stayed loose at the top speed', 'I looped the hardest bars of Can-Can until they were clean'],
      links: [{ label: 'Song: Can-Can, slowed down', go: 'songs', setup: song('cancan', { part: 'melody', speed: 60 }) }, { label: 'Tab: legato run', go: 'tabs', setup: ex('legato') }, { label: 'Metronome with speed trainer', go: 'rhythm' }] },
    { id: 'l29', title: 'A classical showpiece', mins: 30,
      body: [T('<p><b>Spanish Romance</b> is the piece everyone recognises and almost everyone can learn. The tune stays on string 1 while the open strings roll underneath, so most bars need only one or two fingers.</p><p>Learn it four bars at a time with Wait for me and the loop button. The barre at fret 7 is the hard part. Give it its own five minutes a day.</p>')],
      check: ['I can play bars 1 to 8', 'I can hold the fret 7 barre for two bars', 'I played it from start to finish, at any speed'],
      links: [{ label: 'Spanish Romance, wait for me', go: 'songs', setup: song('romance', { part: 'tab', mode: 'wait' }) }] },
    { id: 'l30', title: 'Your first set', mins: 30,
      body: [T('<p>Choose <b>three songs</b>: one you can’t get wrong, one that shows you off, and one people can sing. Play them in a row without stopping, mistakes and all. That is the skill a performance needs, and it’s different from practising.</p><p>Do it once for yourself, once recorded on your phone, and once for a person. Then you’re a guitarist with a set.</p>')],
      check: ['I chose my three songs', 'I played all three in a row without stopping', 'I played them for somebody'],
      links: [{ label: 'Choose from the Songbook', go: 'songs' }, { label: 'My progress', go: 'progress' }] },
  ];
  A.forEach((l) => { l.course = 'Advanced'; L.push(l); });
  // earlier lessons now point at the new tools too
  const by = (id) => L.find((l) => l.id === id);
  by('l1').links.push({ label: 'Play your first tune: four notes', go: 'songs', setup: song('mary', { part: 'melody', mode: 'wait' }) });
  by('l2').body[0] = T('<p>Even perfect playing sounds wrong on an out-of-tune guitar, so tune <b>every time</b> you pick it up.</p><p>Open the Tuner, turn on the microphone and pluck one string. If the needle leans left you are too low, so tighten the peg. If it leans right, loosen it. Always finish by tuning <i>up</i> to the note.</p><p>No microphone? The same page plays each note for you to match by ear.</p>');
  by('l4').links.push({ label: 'Play Amazing Grace with these chords', go: 'songs', setup: song('grace', { part: 'easy', mode: 'play' }) });
  by('l6').links.unshift({ label: 'Strum Oh! Susanna on stage', go: 'songs', setup: song('susanna', { part: 'easy', mode: 'play' }) });
  by('l14').links.push({ label: 'Song: Porch Light', go: 'songs', setup: song('porch', { part: 'tab', mode: 'wait' }) });
  by('l20').title = 'Halfway review: your playing check-up';
  by('l20').body[0] = T('<p>Time to see how far you\'ve come. Work through this check-up over a few days. Each item uses a tool you already know. Don\'t rush: the goal is clean, relaxed playing.</p><p>When you\'re done, the advanced lessons take you up the neck, into jazz chords and fingerstyle, and on to a set of your own.</p>');
})();

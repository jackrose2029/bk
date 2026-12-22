# Inkbound changelog

## v4.0.0 (Dec 21, 2026)

### Moves
1. Ink dash (Shift / C / gamepad B / touch arrows), learned by beating the first boss: costs ink, passes through enemies and pops them
2. Ink surfing: your own lines are slick, so running along them builds speed, faster downhill
3. Air focus: drawing in mid-air slows time for up to 1.7 seconds; it recharges on the ground
4. Combos: pop enemies in a row for bigger ink refunds and lettered call-outs
5. Hit pauses, splats that stay on the page, shock rings and controller vibration

### Look
6. Seven papers, one per chapter: ruled, parchment, smudged pink, blueprint, legal pad, neon scratchboard and a burning sunset
7. Painted parallax horizons and watercolour skies (shader-drawn)
8. Ink ground with organic edges, depth shading, soft shadows and buried doodles
9. Grass, flowers, brambles, dandelions, crystals, embers and desk clutter that sway
10. 35 pencil scenery sketches that ink and colour themselves in as you pass
11. New logo and lettering, title screen, HUD, menus, results, map and story pages
12. Boss entrances on a brush stroke; ink-blot scene changes

### Sound
13. Original 11-song soundtrack: one per chapter, plus title, map, boss and runaway
14. Eight new sound effects

### Replay
15. Runaway: an endless chase, new pages every run. Daily run: the same pages for everyone that day
16. Grades D to S on every page, from four marks: no splats, all golden drops, beads, quick
17. Race the pencil ghost of your best run
18. Ink beads on every page: small refills that also hint at good lines
19. Sticky notes and paper planes: optional high roads on 10 story pages

### Under the hood
20. Levels run faster in the browser than v3 (batched drawing, off-screen culling, adaptive resolution)
21. A controller's A and B work in every menu
22. Windows: a real Inkbound.exe with its own icon and window; no download during install
23. v3 progress, golden drops and settings carry over

## v3.0.0 (Dec 2026)

Everything below is a separate change, numbered so you can refer to it.
39 changes in this release.



### Pages and chapters

1. 42 pages (was 21): 7 chapters of 6 pages, each chapter now three pages longer
2. 21 new pages: Doodle Bridge, Margin Notes, Ghost Lines, Footnote Thicket, Spatter Falls, Fog Bank, Tortillon Tunnels, Grid Lock, Scumble Shafts, Burnished Road, Washout, Mixed Signals, Rubbed Out, Ink Runs Dry, plus 7 boss arenas
3. Every chapter ends on a boss page; the notebook is chained shut with a padlock until the boss is beaten
4. All 100 drawing techniques now spread over 42 pages (2-3 per page)
5. 28 block-shading styles (was 21): added line weight, woven hatching, burnishing, embossing, powdered graphite, calligraphic line and sfumato

### Enemies and bosses

6. Ghost (Ghosting): faint until you're close, drifts at you through walls, only hittable while visible
7. Spatterer (Spattering): lobs three ink droplets in arcs
8. Burnisher (Burnishing): fast polished roller; stomps slide off; three hits
9. Tortillon (blending stump): smears away any ink line it touches
10. Scumbler (Scumbling): hangs from ceilings and drops when you pass underneath
11. Washling (Ink Wash): splits into two faster little washlings
12. Gridder (Grid Method): hops exactly one square at a time toward you
13. 7 bosses with their own art, attacks and health bars: The Big Smudge, Thorn Quill, The Featherstorm, The Hatch General, Crosshatch Colossus, The Scribble Storm and THE SMUDGE
14. Boss attacks: charges, hops with landing splashes, dives, swoops, thorn rain, hatch volleys, ink sprays, minion summons and erase waves that wipe your lines
15. Bosses get faster below half health, flash and shake the page when hit, and burst into crumbs when beaten
16. Boss health bar with square pips at the bottom of the screen
17. Ink droplet and thorn projectiles (with gravity) alongside hatch lines
18. Soft ground shadows under every walking enemy

### Story

19. 15 story scenes and 37 panels (was 8 and 21): a mid-chapter story page in every chapter, plus a longer ending
20. New story art: a doodled map, the boss's looming shadow, and a campfire where Scribbles draws marshmallows
21. Square, hand-lettered speech bubbles: about 50 lines of in-level dialogue from Naught, Scribbles and the Smudge across 30 pages
22. The Smudge taunts you at every boss and sulks when beaten

### Pen case

23. 12 brushes (was 6), two new per chapter: Fineliner, Chalk (crumbles after you stand on it), Brush Pen (strokes swell and taper), Arrow Pen (carries Naught along), Glitter Pen (pulls golden drops to you) and Quill (lasts over twice as long)
24. 18 ink colours (was 9): Ultramarine, Magenta, Cadmium Orange, Olive, Silverpoint, Copper, Neon Green, Midnight and Pastel Rainbow
25. 34 line techniques (was 22), with new looks: line weight, woven links, burnished glow, embossed outline, powdered graphite, calligraphic, back-and-forth zigzag
26. Arrow-pen lines show chevrons, glitter lines sparkle, chalk lines crack before they give way

### Art and animation

27. Parallax pencil scenery behind every page, themed per chapter: hills and trees, brambles and birds, windmills and fog swirls, castles with flags, towers and rulers, paint splats and storms, half-erased ruins
28. Floating paper-dust motes
29. Page art split into paper and ink layers so the scenery sits between them
30. Naught has little feet that step as he runs
31. Naught's pointed tip sways on a spring as he moves
32. Naught glances around when you leave him standing, then falls asleep with floating z's
33. Overworld maps show six pages per chapter, three on each side of the spine, with crowned boss nodes and a looming smudge
34. New map landmarks: bridges, ghosts, spatter, grids, tunnels, a rolling burnisher, erasers

### Fixes and tools

35. Summoned minions and washling halves no longer vanish the moment they appear
36. v2.0 saves carry over to the new 42-page order (v1 saves still do too)
37. Install Inkbound.bat: one double-click Windows installer (downloads Godot, makes a desktop shortcut)
38. Smoke test grew from 150 to 296 checks (42 pages, every enemy, all 7 bosses, dialogue, brushes, story page)
39. Version 3.0.0

## v2.0.0 (Dec 2026)

78 changes in this release.

Everything below is a separate change, numbered so you can refer to it.


### Fixes

1. Menus, HUD, pause and results screens now use the Inkbound theme (Godot doesn't pass themes through CanvasLayers, so they showed default grey buttons and near-invisible cream text)
2. Level music no longer throws a script error when you start a level before its track has finished generating
3. Pausing mid-stroke on a phone no longer leaves a "phantom" line drawing itself after you resume
4. A jump pressed just before dying no longer fires by itself on respawn
5. The last few drops of ink (under 14) are now drawn as a short final piece instead of being unusable
6. Right-click "clear ink" never worked (the line-starting code swallowed it); right-click is now the eraser (v1.1)
7. Hero renamed from Blot to Naught (credits, hints, docs, store text, code)

### Naught (the hero)

8. Thin blue rim around Naught so he reads against dark ink blocks
9. Glossy curved highlight and a sparkle on Naught's body
10. Glints in Naught's pupils
11. A mouth that changes with mood: smile, determined line when jumping, "o!" when falling fast or launched
12. Worried wavy mouth when the ink tank drops below 15 %
13. Big grin and happy squinting eyes at the goal
14. Eyes widen when a bounce pad launches him
15. Eyes look up while rising and down while falling when you're not drawing
16. Blinks at random intervals instead of every 3.2 s like clockwork
17. Gentle breathing bob after standing still for a moment
18. Soft contact shadow on the ground under Naught
19. Running leaves a light trail of ink drops
20. Ink splash when jumping
21. Ink splash on landing that scales with how hard he lands
22. Ink splash when launched by a bounce pad
23. Bigger burst of ink when he splats
24. Dazed X-eyes on the puddle after a splat
25. Respawn animation: Naught re-forms from a small drop with a springy overshoot
26. Victory hop with a burst of golden drops at the notebook

### Story and overworlds

27. Inkbound is now a story platformer: a writer abandoned their notebook story and the Smudge is rubbing the pages blank; Naught sets out to write the ending
28. Animated, hand-drawn story pages with handwritten text that writes itself out (prologue, six chapter openings, ending), skippable
29. 7 overworlds (chapters), each an open two-page notebook spread with a spiral spine down the middle
30. Naught walks a dotted pencil path between each chapter's pages on the map; Scribbles floats along from chapter 2
31. Pencil landmarks on the map for each page (tower, mill, fortress, fog, spikes, spring, well, cave, "END")
32. Map nodes are square page boxes: dashed when locked, inked when finished, with the golden drops you've earned
33. Map info card: best time, drops, the page's drawing techniques and any new foe
34. Chapter divider tabs and page-flip transitions between chapters
35. After a page: carry straight on within a chapter; at the end of a chapter the story continues, then the next map
36. Title "Play" shows the prologue the first time, then opens the map where you left off

### Maps

37. 21 pages (was 12): 9 new levels - Smudgelings, Flutter Pages, Footnote Fortress, Narrow Ruling, Margin of Error, Ink Storm, Crumb Caverns, The Smudge's Trail, Last Lines
38. Chapters 5-7 are on college-ruled paper with tighter lines
39. Enemies added to 8 of the original pages so every chapter uses them
40. Your 100 drawing techniques spread across the 21 pages in order (about 5 per page), named in each page's intro
41. Each page's ink blocks are shaded in its own technique - 21 different styles (hatching, crosshatching, circulism, tonal scale, pattern fill, contour hatching, subtractive eraser, grid, perspective, ink wash, scribble, stipple, frottage, isometric, feather-edge, tenebrism, silverpoint, guilloche, fumage, scratchboard, kinetic)
42. Spiral-bound page edge with metal coils on every level
43. Paper grain and fibres
44. A coffee ring stain somewhere on each page
45. Faint pencil doodles in empty spots (stars, spirals, smileys, hearts, clouds, houses, flowers, arrows, tiny Naught sketches), different on every page
46. Handwritten page title and page number on each level
47. Torn paper edges with the desk showing through over every pit, plus red "!" warnings
48. Ink blocks: bevel highlight under walkable edges, ink bristle tufts, pooled ink at outer corners, inner shadow on open sides
49. Two-tone shaded spikes with a glint on each tip
50. Level builder checks more: enemies/goals/checkpoints/wells/pads must stand on blocks, drops can't be inside blocks, ink tanks must be sensible

### Enemies (named after drawing techniques)

51. Smudge (Finger Smudging): rubbed-out pink blob that patrols and turns at walls, ledges, spikes and fog
52. Featherling (Feathering): swoops through the air in waves on tapered feather-stroke wings
53. Hatcher (Parallel Hatching): turret that fires hatch lines that kill and cut your ink; spiked, so no stomping
54. Crosshatch (Crosshatching): armoured in two layers of lines; the first hit strips one layer
55. Stipple (Stippling): a ball of dots that fades in and out; only solid (and hittable) half the time, with a warning ring before it returns
56. Scrawl (Scribbling): a tangle of loops that hops along in arcs
57. Gesture (Gesture Drawing): a single sweeping stroke that charges when it sees you level with it
58. Stomp any enemy except the Hatcher; enemies pop into eraser crumbs; they come back when you respawn
59. Each new foe is introduced with its technique and a tip in the page intro and on the map

### Scribbles (sidekick)

60. Scribbles, a living ball of pencil scribbles with a stubby pencil, joins Naught in chapter 2
61. Press F / LB / middle-click / the star touch button: he sketches a doodle (star, heart, paper plane, spiral, sun or bolt) and throws it at the nearest enemy, or straight ahead
62. Doodles home in gently, spin, leave a trail, and can knock Hatcher shots out of the air
63. Scribbles bobs over Naught's shoulder, recoils when he throws, and cheers at the goal

### Pen case

64. 6 brushes, one new per chapter: Fountain Pen, Pencil (cheap, fades fast), Marker (thick, lasting, costly), Crayon (bouncy), Charcoal (can't be cut by saws or hatch lines), Highlighter (one-way: jump up through it)
65. 9 ink colours unlocked by golden drops, including Gold Leaf and Rainbow
66. 22 line techniques for your drawn lines, unlocked by finishing pages
67. Pen case menu from the map and the pause menu; switch brushes in-game with Q / D-pad up / the HUD brush button / a touch button
68. Results screen lists the techniques you learned and anything newly unlocked

### UI, controls and polish

69. Square edges on every button, panel and touch button
70. "Last updated" date and time in the bottom-right corner of every screen (8 pt); the GitHub build stamps it from the commit time
71. Spiral binding on menu pages instead of binder holes
72. New sounds: pop, throw, hatch shot, gesture dash, page turn, unlock jingle, eraser rub
73. New controls: throw (F / LB / LT / middle mouse), next brush (Q / D-pad up), both rebindable
74. Pause menu: Pen case and Map
75. Old saves carry over: v1 progress is moved onto the new page order by name
76. Screenshot tool (tools/screenshot.tscn) for checking art and making store screenshots
77. Smoke test grew from 83 to 150 checks (story structure, enemies, Scribbles, stomping, brushes, save migration)
78. Version 2.0.0

## v1.1.0

- Pink rubber eraser: hold right-click, or turn on eraser mode (HUD button / X / gamepad X)

## v1.0.0

- First release: 12 pages, drawing with draining ink, saws, fog, springs, wells.

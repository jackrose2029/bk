# Jack’s Projects

A library of browser apps on one site: guitar and music apps, games, 3D simulators, creative studios and everyday tools. No build step and no server code.

**Live site:** <https://jackrose2029.github.io/bk/>

## How it fits together

- `index.html` and `hub/`: the library page. Everything in it comes from `hub/apps.js`; to add an app, copy an entry there and put its 800 x 450 pictures in `hub/shots/`.
- `hub/pad.js`: controller support, loaded first on every page. Games that read a controller themselves are left alone. Other pages get Menus, Pointer and Keys modes: hold View to change, View + Menu to return to the library.
- PIN: without the Key button the library shows only the apps marked `"free"` in `hub/apps.js`, and they open without the PIN (their folders are listed in `FREE` in `hub/pad.js`; keep the two lists the same). Every other app asks for the PIN first. The gate is at the top of `hub/pad.js`; pages without controller support load `pad.js` with `data-gate-only` for the gate alone. A new page needs one of the two.
- `hub/back.js`: the "All apps" link inside apps.
- `hub/remote.js`: loads an app's large files from the `app-data` branch, or from [jackrose2029/bkbk](https://github.com/jackrose2029/bkbk) when the page says `data-repo="bkbk"`.

GitHub Pages allows 1 GB for a site, so large files are on other branches, and those branches have to stay:

| Branch | Holds |
|---|---|
| `app-data` | Music, maps, books and game data. Ridgeline Roads' 191,859 map tiles are packed 4 x 4 into bundles |
| `shape-models` | 2,000 models for the 3D print simulators |
| `windows-downloads` | Windows programs and phone projects, in parts of up to 45 MB that the download buttons join and check |

The `bkbk` repository is extra storage (emulator cores, some game engines and music). It has to stay public, with the same folder names.

## Apps

### 3D simulators

- [Layer Shift](3d-sims/layershift/): A first-person 3D print shop and farm with 155 machines and more than 285 materials. Build a printer piece by piece, or just print.
- [PrintLab](3d-sims/printlab/): Build an Ender-style printer step by step, then slice and print your own models in the print studio.
- [PrintFarm](3d-sims/printfarm/): Run a farm of 3D printers with several cameras and walk-up service.
- [HomeFix 3D](3d-sims/homefix3d/): A walkable home-repair simulator. Diagnose and fix plumbing, electrical, car and building jobs. It’s for learning, so get a professional for real electrical, gas or structural work.
- [Offcut Workshop](3d-sims/offcut-workshop/): A walkable 3D woodshop. Mark, saw, drill, plane, sand and finish real projects from 525 plans.
- [Manufacturing Point](manufacturing-point/): A 3D industrial campus with 257 plants. Run production lines, answer alarms, build a company in Tycoon mode, or take quality courses.
- [Library](hollowbrook-library/): Walk through a nine-floor library and 40 libraries from around the world.
- [LabSim](biosim-3d/): Five interactive labs for biology, chemistry, physics, electricity and Earth science, with 576 topics.
- [Calculator Museum](calculator-museum/): Walk a 3D hall of calculators inspired by TI, HP and Casio models, and use them, from four-function to ones that solve algebra.

### Games

- [StreetIllegalRally](street-illegal-rally/): 400 vehicles on 145 maps in 25 places, 20 off-road and 20 fantasy.
- [TurfWarRally](turf-war-rally/): 400 vehicles through 190 maps in 20 countries and off-road.
- [OffCourseRally](off-course-rally/): 400 vehicles on 190 maps in 15 countries, off-road and fantasy.
- [Wild & Wonderful!](wild-and-wonderful/): real West Virginia roads in all 55 counties and on the interstates.
- [AllTurfRally](all-turf-rally/): the four games above under one menu (kept for old links).
- [OffCourseRally](turfburner/): Rally 253 vehicles, from golf carts and 1900s cars to tanks and hoverboards, on 170 maps in 15 countries and off-road.
- [TurfWarRally](world-rough-championship/): Rally 255 vehicles, from golf carts and 1900s cars to tanks and hoverboards, through 170 maps in 20 countries and off-road.
- [StreetIllegalRally](turf-rally/): Race 291 vehicles, from golf carts and 1900s cars to tanks and hoverboards, on 125 maps.
- [Omni Race](omni-race/): Every kind of race in one game: circuits, rally, drift, drag, karts, combat, boats, planes, horses, career and story modes, a track builder, split-screen and more.
- [Splitline Rally](splitline-rally/): A WRC-style rally where your co-driver calls every bend. Three made-up stages plus 15 real West Virginia roads from OpenStreetMap, on gravel, tarmac and snow.
- [Apex Rally](apex-rally/): A WRC-style rally on WebGPU, in 3D or flat 2D, with endless generated stages, 657 real West Virginia roads (11–12 in every county) and 20 real interstate runs with oncoming traffic, from OpenStreetMap.
- [Ridgeline Roads](ridgeline-roads/): Drive, walk or fly across six states on real map data: West Virginia, Kentucky, Maryland, Ohio, Pennsylvania and Virginia.
- [Sunday Driver](sunday-driver/): An open-world rideshare and racing sandbox with 115 vehicles and a real West Virginia map.
- [Elk River Harvest](elk-river-harvest/): A farm game on a real map of the Elk River Valley in West Virginia. Explore on foot, by car or in the air, or play the story.
- [Living Rough](living-rough/): A 3D survival and life simulator about being homeless in a modern city.
- [LockDown](lockdown/): A survival drama about neighbors sharing one landing through a long winter siege, with a second game, The Long Walk, inside.
- [DoingTime](doing-time/): Serve a one-year sentence across five jails in 3D, with 100 inmates to do it with. Trade, craft 1,000 kinds of contraband, and think twice before you bump into anyone. Built from LockDown’s source with `doing-time/build.py`.
- [Threadbare](threadbare/): A silhouette adventure in a moonlit house. Enter the House and see who you meet.
- [Hollow Woods](hollow-woods/): A silhouette platformer: sneak, run and swing on vines through 10 worlds and 75 levels.
- [Hollow Woods II](hollow-woods-2/): A silhouette puzzle platformer with 50 levels in five worlds, ropes, levers and weather.
- [Night and Day](night-and-day/): Switch the world between night and day to find the way through 24 worlds.
- [FreePlay - ArcadeSim](freeplay/): Walk a 15-story building of games: 359 consoles on TV walls, one room for every brand, a giant floor of 50 science, nature and fantasy attractions, 100 arcade machines, 200 midway and stop-the-light games, 120 computers you can use, movie theaters with free classic films, a planetarium, a Christmas village, laser tag, a haunted basement and go-karts outside.
- [Pew!-Pew!](pew-pew/): A neon arena shooter with quick matches, tournaments and a wardrobe. Plug in two controllers for 2-player games.
- [Plush Valley](plush-valley/): A cozy felt-and-thread farming story.
- [Stuffing Showdown](stuffing-showdown/): Chaos in the kitchen: a cartoon cooking party game.
- [PlaySomething!](play-something/): More than 260 card, casino, puzzle, word and arcade games in one app, with no sign-up or ads.
- [Lantern Woods](weird-games/games/lanternwoods/): A farm sim about having too many jobs: a two-and-a-half-year story, missions, mazes and an almanac.
- [Wildroot](weird-games/games/wildroot/): 2D survival with story, sandbox and farming modes, crafting and a guided demo.
- [The Listening Dark](weird-games/games/listening-dark/): Play a blind bat and see the cave by sound.
- [Neon Borough](weird-games/games/neon-borough/): Taxi jobs, friends and city activities in the neon harbor city of Baybell, 1993.
- [Liberty ’95](weird-games/games/liberty-95/): Retro taxi and delivery jobs around Charleston, West Virginia, with police heat.
- [Time Served](weird-games/games/timeserved/): A first-person prison simulator demo: live a day in a cell block.
- [Inkbound](inkbound/): Draw your own platforms with ink that drips away. 42 painted pages in 7 chapters, 7 bosses and an endless Runaway mode, in the browser or as a Windows install.
- [Dab and the Colourless Book](dab/): A pen-and-watercolor platformer. Stomp smudges through 20 levels and watch the color bloom back into the pages.
- [Lantern Run](lantern-run/): A 16-bit platformer. Play Wick the lamplighter through 20 levels, 5 bosses and animated cutscenes, in any of 99 art styles.
- [Cat Quest](cat-quest/): A cat platformer and endless runner with 3D mini-games, a farm sim, a paint app and a shelf of homebrew 16-bit games.
- [Elk River Bandit](elk-river-bandit/): Run, jump and spin through the valley as a trash-loving raccoon, with 28 music tracks.
- [! platformer: 62 styles](platformer-62/): One platformer drawn in 62 visual styles, with 30 levels in each and 26 characters.
- [The Hundred Nodes](hundred-nodes/): A glowing text-screen platformer with 100 worlds, 1,000 levels, bosses and cutscenes.
- [Paint Runner](paint-runner/): A platformer where you paint the world to change its rules.
- [Lanternwake](lanternwake/): Guide a small skiff through a drowned archive, find the voices and follow the light home.
- [Card Arcade](card-arcade/): Solitaire, board games, word games and puzzles, plus two collectible card games with thousands of cards.
- [Chess Coach](chess-coach/): Play the computer, ask for hints and learn from every move.
- [Cafe Corner](cafe-corner/): Run a cozy cafe: set the menu, hire staff, decorate and keep the guests happy.
- [Gran’s Study Time](gran-study/): Math and typing practice with Gran, and Elk River Bandit as the reward.
- [Frostbound](frostbound/): Five Christmas games starring snowmen: snowball fights, building, platforming, tower defense and sleigh flights.
- [Frostbite Frenzy](frostbite-frenzy/): A 3D corridor platformer with Sir Flurry, a snowman in a top hat who wants Christmas back.
- [Jingle Jungle Jam](jingle-jungle-jam/): A Christmas 3D platformer with a claymation look.
- [The Grumble of Jollywobble Hollow](jollywobble-hollow/): An open-world Christmas adventure as Grumble Grizzlethorpe, who is not in the mood.
- [Tis the Season](tis-the-season/): Tour 101 Christmas light displays, with mini-games, collectibles and light shows.
- [A Walk in the Woods](walk-in-the-woods/): A first-person walk through hundreds of places in 355 art styles, from photoreal daylight to cross-stitch. Change the look of the whole world as you go. Starts on Default (no style). The 3D button (or the 3 key) shows every map in real 3D with light and shadows, using three.js on WebGPU (WebGL 2 where a browser has no WebGPU). Every house has a trail out the back that leads into the woods, and the sheds, garages, barns and neighbouring buildings on each property can be walked into.
- [Kart Kingdom](kart-kingdom/): A kart racer with drifting, items and eight tracks.
- [Cardboard Hero](cardboard-hero/): A platformer about a cardboard character who folds into shapes to get past obstacles.
- [Desert Drift](desert-drift/): Slide a car across the dunes, earn Sand Dollars and spend them in the garage.
- [Grapple Cat](grapple-cat/): Swing across the city on a string of yarn.
- [Melody Steps](melody-steps/): A rhythm platformer where the platforms appear in time with the music.
- [Hawaiʻi Trails](hawaii-trails/): A survival hike across every island, with more than 3,000 expeditions on real trails. Keep your water up and watch the weather.
- [Where the River Turns](river-turns/): A quiet adventure through a changing valley, with 162 levels, gardens to tend and guides to meet.
- [OneShotE](random-gift/): Christmas Eve mission: Santa’s sleigh is grounded and twelve glowing gifts are scattered across the land.
- [The Quiet Within](quiet-within/): A story adventure in 60 chapters, one ordinary choice at a time.
- [The Deep Archive](deep-archive/): Guide a drifting light through three drowned maze halls and bring the stars home.
- [Deep Current](deep-current/): Pilot a small vessel through four dives. Recover three signals on each, watch your oxygen and avoid the hunter.
- [Deep Signal](deep-signal/): Explore a drowned city by sonar. Every ping shows you the way, and shows the hunter where you are.
- [Pelagic](pelagic/): A deepwater expedition: find the fragments in the dark with short bursts of sonar.
- [Steeped · 500 Doors](steeped-500-doors/): A first-person liminal-space horror game: a hall of 500 doors, each opening onto a backrooms-style space from a catalog of 500 levels. The levels are built from `steeped-500-doors/tools/` (see `build.py`).
- [Glimmer Tide](glimmer-tide/): Carry a lantern over a dark sea. Your light draws in the good things and burns your oil.
- [Tidewright](tidewright/): Keep a lighthouse lamp burning through the night, wave after wave.
- [Tide of Cinders](tide-of-cinders/): Lead stranded colonists on an ocean world. Plan expeditions, then fight turn-based operations.
- [Verdigris](verdigris/): Restore a soot-covered valley for the Restoration Office in 1894, one planting at a time.
- [Verdigris Elsewhere](verdigris-elsewhere/): Run a frontier field office: follow traces, weigh the evidence and decide what the colony passes on.
- [Nobody’s Purrfect](nobodys-purrfect/): A card and board game arcade with a cat mode full of cats and a plain Dad mode.
- [EmulatorJS](emulator/): Play your homemade Super Nintendo and Game Boy Advance games, or open your own game files.

### Pet simulators

- [Critter Haven](petsim/games/critter-haven/): A hands-on 3D pet simulator with 394 breeds.
- [PetVerse](petsim/games/petverse3d/): Every animal here is generated in code.
- [Zoo Garden](petsim/games/zoogarden/): Look after 301 animals from 36 exotic species.
- [Pocket Paws Island](petsim/games/pocket-paws/): A cozy, cartoon-style pet life sim.
- [PawPrint](petsim/games/pawprint2026/): A hands-on 3D virtual pet for desktop and phone.
- [Hollow Paws](petsim/games/hollow-paws/): Every creature here is a little bit cursed.
- [Night Keeper](petsim/games/nightkeeper/): First-person horror: look after your animals through the night.
- [KEPT](petsim/games/kept/): First-person horror pet care in an old house on Hollow Lane.

### Guitar and music

- [ManicRules FretLab](fretlab/): Version 4.0. Play guitar along with a band, and see which notes to land on as the chords change. Behind it is the full workshop: scales, chords, lessons, a jam studio and a 9,720-song library.
- [Fretly](fretly/): A 30-lesson guitar course with 24 songs to play on a full-screen stage, a tuner that hears your guitar, and a jam band in 12 styles. A good place to start if you’re new.
- [TabForge X](tabforge/): Write, edit and play guitar tab. Opens Guitar Pro, MIDI and MusicXML files, and comes with 7,721 songs.
- [Music Toolkit](music-toolkit/): 157 small tools on one page: drum machine, looper, tuner, metronome and ear trainers.
- [Fretboard](fretboard/): A quieter, dark fretboard explorer with fifty guided lessons, drills and quizzes.
- [Guitar Practice Suite](guitar-practice/): Ten practice tools: finger drills, pattern generators and a fretboard trainer.
- [String Shapes](string-shapes/): One finger pattern at a time, on every string.
- [Musician Training Center](training-center/): Ten courses, from the basics of theory, piano and guitar up to advanced harmony.
- [Multicart](multicart/): Watch piano MIDI files on a falling-note roll and an 88-key keyboard. Comes with classical pieces, or import your own.
- [Chord Progression Practice](chord-practice/): A searchable set of chord progressions to play along with.
- [Chord Progression Pro](chord-progression-pro/): Type a progression to hear it, see its key and Roman numerals, and get variations.

### Play-along videos

- [Play-Along Studio 2](play-along-2/): Shows the chord now and next, where both sit on the neck, and every part in the song. You can also write songs on a timeline, with 79 bands and 1,000 drum loops.
- [ChalkTab](chalktab/): Scrolling guitar and bass tab on one board with fretboards, pianos and chord shapes, plus a song builder.
- [Chalk Band](chalk-band/): Draws every track as its real instrument, even trumpet valves and sax fingerings.
- [Backing Track Video Studio](backing-tracks/): A theory board for soloing: the chord, its shape, the scale that fits it and what comes next.
- [Chord Chart Studio](chord-charts/): A bar-by-bar chart in the style of a 1920s newsreel, with voicings you can swap.
- [Play-Along Studio](play-along/): The melody on one big fretboard, with the next notes shown early. Can follow your own recording.

### Create

- [EasyMix Studio](easymix/): The audio editor and player, running in your browser: one-click fixes, effects, MIDI tools and visualizers. The first visit downloads about 75 MB.
- [ClayStudioMax](animation/apps/claystudiomax/): A 3D claymation studio: build a scene, pose clay models, snap pictures and save the movie.
- [ClayStudio](animation/apps/claystudio/): Claymation on a phone: build clay friends, pick a world, add sounds and save a video.
- [OrigamiStudio](animation/apps/origamistudio/): Fold paper, make friends, pick a world and share a stop-motion movie.
- [Clay Studio](clay-studio/): Pick or shape clay models, choose a place, and save a stop-motion movie. Models can go to and from Blender.
- [Paint 3D](paint-3d/): Draw with brushes, shapes and text, on flat and 3D canvases.
- [locatube](localtube/): Your own videos and music, arranged like a video site. Nothing is uploaded.
- [Paper Cutout Cartoon Studio](paper-cutout/): Build paper-cutout characters, record a scene with voices and effects, and save it as video.
- [Web Site Studio](web-site-studio/): A drag-and-drop website builder, with a Kids mode and a Pro mode.
- [MultiPiP](multipip/): Watch several of your own videos together in one floating window.

### Books and everyday

- [PopStudio03 Storybooks](popstudio-3/): 245 animated pop-up books, read aloud. Pull the tabs, turn the wheels and lift the flaps.
- [PopFold Studio](popstudio-4/): 200 pop-up stories with real paper folds: classics, fun, spooky and learning.
- [PopStudio05 Storybooks](popstudio-5/): 200 pop-up storybooks. Tap the glowing part to make it move.
- [Pocket Technical Reference](pocket-ref/): Instant answers, a slide rule and working instruments, with 47 chapters of trades, math, science and everyday facts, 637 calculators and 38 downloadable textbooks.
- [Polyglot](polyglot/): Study Spanish, French, Italian, German, Portuguese and Dutch side by side: 50 lessons and 20 games.
- [Bible Verses](bible-verses/): A quiet King James Bible reader with notes, highlights, devotionals and prayers.
- [0h $hit](budget/): A household budget built around one number: what’s safe to spend until payday.
- [Quiet Corner](quiet-corner/): Two notebooks and a guided personal reset. Your writing stays in this browser.
- [Recipe Book](recipe-book/): Keep recipes, plan the week’s meals and save favorites.

### Quality

- [Offline QMS](qms/qms/): A quality management system that runs in the browser.
- [ISO 9001 Audit Kit](iso-9001/): Internal audits, checklists, onboarding and dashboards for ISO 9001. The standard’s own text isn’t included; you can buy it from ISO.
- [Site Ready](site-ready/): Assess a new location’s readiness, capture the evidence and plan the gaps.
- [Get Stuff Done!](gsd/): An office suite and life organizer: docs, sheets, slides, tasks, budget, meals, notes and more, kept on your device.
- [NewStart](newstart/): A day-by-day plan for rebuilding mind, body, money, work, people and home.
- [Tidewatch](tidewatch/): A market-signals simulator with paper trading, backtests and a course. The prices are saved data, not live, and nothing in it is financial advice.
- [Forge ERP](forge-erp/): An ERP for a small manufacturer: orders, stock, purchasing and reports. It’s a download that runs on your own computer and needs Python 3.10 or newer.

### Windows programs

- TabForge X: The desktop tab editor, with EasyMix Studio’s source files included.
- EasyMix Studio 2.11: Audio editor and player with 186 effects, MIDI tools and visualizers. Nothing to install.
- GrooveForge Guitar Studio 1.4: Record your guitar, then add drums, bass, piano, pedals and mastering.
- StrumDrum Studio 1.4: Drums, bass and keys that follow your chords. Installer and portable version.
- RiffBacker Studio 1.3: Finds the tempo in your playing and lines up 45,000 drum loops with it.
- FretLab 3.1: The full fretboard app in its own window, with no internet needed.
- ManicRulesGuitar 1.0: The earlier release of the fretboard app.
- Fretboard: The Fretboard explorer in its own window.
- String Shapes: The finger-pattern trainer in its own window.

### Android and iPhone

- FretLab 3.1: The FretLab 3.1 app as Android and iPhone projects.
- ManicRulesGuitar 1.0: The ManicRulesGuitar 1.0 app as Android and iPhone projects.
- Fretboard: The Fretboard app as Android and iPhone projects.
- String Shapes: The String Shapes app as Android and iPhone projects.

## Publish on GitHub Pages

**Settings → Pages → Deploy from a branch**, branch `main`, folder `/ (root)`.

## Run locally

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Changes made when combining the apps

All the apps share one web address, so they also share browser storage and offline caches. These edits keep them apart:

- `chalk-band/sw.js`, `tabforge/sw.js`: clear only their own old caches. They used to delete every cache on the site.
- `fretlab/sw.js`, `guitar/sw.js`: each clears only its own version's caches, so 3.1 and 1.0 can both be saved offline.
- `fretlab/theta/`, `guitar/theta/` and `guitar/downloads/ManicRulesGuitar-Theta.html`: "Reset Theta" clears only that app's caches and service workers.
- `fretlab/original/app-events-core.js`, `guitar/original/app-events-core.js`: the reset button skips the other apps' saved settings.
- `guitar-practice/index.html`: its tools can't see or clear the other apps' caches.
- `.github/` was removed from the app folders (workflows only run from the repository root), along with the entry for it in each `sw.js`.
- `fretlab/downloads.html`: links to the 3.1 packages on the hub.
- `fretboard/index.html`: keeps its saved data under `fbapp:`, because it uses the same setting names as ManicRulesGuitar's Original site.
- `play-along/styles.css`: the top bar wraps on phones.
- Every app links back to the hub: "All apps" at the top, Menu › Site in FretLab and ManicRulesGuitar, or Help in TabForge.

FretLab, ManicRulesGuitar 1.0 and TabForge's ScaleApp are versions of the same app and use the same saved settings.

To update an app, replace the files in its folder and make the matching edit above again.
- `bible-verses/sw.js`, `clay-studio/sw.js`: clear only their own old caches.
- `play-something/index.html`: it and its games keep their saved data under `play:`, so "erase all" can't clear the other apps. A credit snippet that had been pasted into the middle of a script (here and in `budget/`) was moved to the end of the page; it stopped Budget from opening.
- `iso-9001/requirements.html`: the full text of ISO 9001:2026 was replaced by a note, because ISO owns and sells it.
- `weird-games/games/`: Hollow Woods, Hollow Woods II and Living Rough open the full versions with music.
- Left out: developer tests and raw map sources (`lockdown/test`, `sunday-driver/project`), and an unused trailer.

## Licenses

The apps keep their own licenses; there is no single license for the whole repository. `guitar/` and `fretlab/` are GPL-3.0-or-later, except their `theta/` folders, which are all rights reserved (see `AUTHORS.md` in each). See each folder's README, credits and notices for third-party parts. The hub's fonts, Titan One and Barlow Semi Condensed, are under the SIL Open Font License (`hub/*.LICENSE.txt`).

Produced by Jack Orville Rose Jr.

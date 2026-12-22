# TabForge X

Tablature editor, player and visualizer that runs entirely in the browser. Produced by Jack Orville Rose Jr.

**Run it:** once GitHub Pages is on, open `https://<your-user>.github.io/<this-repo>/`

## Put it on GitHub Pages

1. Create a new repository (for example `TabForge`) and upload every file from this folder to its root — including `.nojekyll`.
2. Repository **Settings > Pages > Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder = `/ (root)`. Save.
3. Wait about a minute, then open the address shown on that page.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app (single file, no build step) |
| `ScaleApp.html` | ManicRulesGuitar 3.0, opened from the ScaleApp menu |
| `TimGM6mb.sf2.js` | Bundled SoundFont, loaded after start-up. Without it the built-in synthesizer is used |
| `SOUNDFONT-LICENSE.txt` | GPL-2 licence and credits for the SoundFont |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `tests/` | Automated smoke test (not needed to run the app) |
| `.github/workflows/test.yml` | Runs the smoke test on every push |

## Play along

| Key | Opens | What it does |
|---|---|---|
| `G` | Stage | The current track full screen, running past a tape head: as a highway or as flat tab. Loop a section, change speed, mute your part, see chords and lyrics |
| `K` in Stage | Listen | Uses the microphone to mark each note hit or missed, then names the hardest bars. Pitched tracks only; use headphones |
| `J` | Practice | Loops chosen bars and speeds up step by step. With Listen on, it only speeds up after a pass of 85% or better |
| `U` | Tuner | Follows the current track's tuning and capo |
| `F` | Find | Reaches any menu command, section, track or library song by typing |

File > Share as a Link puts the whole song (Guitar Pro 5, compressed) after the `#` in the address, so nothing is uploaded. File > Open Recent keeps the last 12 songs in the browser. The code is the `TFP` module at the end of `index.html`. The microphone needs an `https:` address (or `localhost`).

## Phones and tablets

Once the site is on GitHub Pages, open it on the phone and choose **Add to Home Screen** (Safari: Share menu; Chrome: ⋮ menu). It installs with its own icon and works offline after the first visit. `manifest.webmanifest`, `sw.js` and the `icon-*.png` files make this work.

## Formats

Opens Guitar Pro 3/4/5 (`.gp3 .gp4 .gp5`), Guitar Pro 6 (`.gpx`), Guitar Pro 7/8 (`.gp`), MIDI, MusicXML (`.musicxml .xml .mxl`), ASCII tab (`.txt .tab`) and `.sf2` SoundFonts.
Saves Guitar Pro 5; exports Guitar Pro 7 (`.gp`), 4 and 3, MusicXML, ASCII tab, MIDI, WAV and JSON.
Power Tab (`.ptb`) is not supported yet.

## Tests

`tests/smoke.mjs` opens `index.html` in headless Chromium, writes every built-in song in each export format and checks with an independent reader ([alphaTab](https://github.com/CoderLine/alphaTab)) that the notes match the original.

```
cd tests
npm install
npx playwright install chromium
npm test
```

`tests/playalong.mjs` (`node playalong.mjs`) checks loop timing, the practice speed ramp, share links and microphone scoring with a simulated player.

`.github/workflows/test.yml` runs the smoke test on every push. The workflow file itself has not been run on GitHub yet.


## Neural amps

`TabForgeNAM.js` holds the Neural Amp Modeler engine (MIT, Steven Atkinson / TONE3000) and seven amp captures and four cabinet IRs from the open neural-amp-modeler-wasm library. It is loaded only when a song has electric guitars or a track uses a neural amp. Licences: `NEURAL-AMP-LICENSES.txt`.


## Song Library

`library/` holds 7,721 songs in 32 collections, each as a Guitar Pro file (written tab) and a MIDI file (full performance). `library/index.js` lists them; each collection's files load only when one of its songs is opened (Library menu, Ctrl+L / Ctrl+Shift+L).

/* Settings: left-handed mode, custom tuning, backup/restore. Also registers the custom tuning at startup. */
(function () {
  const STD = [40, 45, 50, 55, 59, 64];
  function registerCustom() {
    const m = Store.get('customTuning', null);
    const midi = Array.isArray(m) && m.length === 6 ? m : STD.slice();
    Theory.TUNINGS.custom = { name: 'Custom: ' + midi.map((x) => Theory.noteName(x)).join(' '), midi };
  }
  registerCustom();

  App.register({
    id: 'settings', title: 'Settings', icon: '', order: 9,
    blurb: 'Guitar sound, looks, left-handed mode, tuning and backups.',
    mount(host) {
      host.appendChild(App.h(`<div>
        <div class="card">
          <h2>Settings</h2>
          <div class="set-row">
            <div><h3>Left-handed mode</h3><p>Mirrors every fretboard and chord diagram so the neck points the way you hold your guitar.</p></div>
            <label class="switch"><input type="checkbox" id="lefty"><span></span></label>
          </div>
        </div>
        <div class="card">
          <h3>Guitar sound</h3>
          <p>Used everywhere you play a note. Backing styles such as rock and jazz bring their own guitar.</p>
          <div class="controls"><span id="voiceSeg"></span></div>
          <div class="controls"><label>Room <input type="range" id="room" min="0" max="0.6" step="0.02" aria-label="Room sound"> <b id="roomVal"></b></label></div>
        </div>
        <div class="card">
          <h3>Look</h3>
          <p>Four amps to choose from.</p>
          <div class="looks" id="looks" role="radiogroup" aria-label="Look"></div>
        </div>
        <div class="card">
          <h3>Custom tuning</h3>
          <p>Set each string's note. Your tuning appears as "Custom" in the Fretboard explorer and the Tuner. Tap a string to hear it.</p>
          <div class="controls"><label>Start from <select id="preset"></select></label></div>
          <div class="tune-grid" id="tgrid"></div>
          <div class="btn-row"><button class="btn primary" id="saveT">Save custom tuning</button><button class="btn" id="strumT">Strum it</button><button class="btn" id="tryT">Open in fretboard →</button><span class="hint" id="tMsg" role="status"></span></div>
        </div>
        <div class="card">
          <h3>Back up &amp; restore progress</h3>
          <p>Your progress lives in this browser only. To move it to another device or keep it safe, copy your backup code and paste it into Fretly on the other device.</p>
          <div class="btn-row"><button class="btn primary" id="copy">Copy backup code</button><span class="hint" id="cMsg" role="status"></span></div>
          <textarea id="code" class="code" rows="3" readonly aria-label="Your backup code"></textarea>
          <h3 style="margin-top:16px">Restore from a code</h3>
          <textarea id="paste" class="code" rows="3" placeholder="Paste a backup code here" aria-label="Paste a backup code"></textarea>
          <div class="btn-row"><button class="btn" id="restore">Restore</button><span class="hint" id="rMsg" role="status"></span></div>
        </div>
        <div class="card">
          <h3>Replay the welcome tour</h3>
          <p>See the short introduction from your first visit again.</p>
          <button class="btn" id="tour">Show the tour</button>
        </div>
      </div>`));
      const $ = (s) => host.querySelector(s);

      // left-handed
      const lefty = $('#lefty');
      lefty.checked = !!Store.get('lefty', false);
      lefty.addEventListener('change', () => { Store.set('lefty', lefty.checked); document.body.classList.toggle('lefty', lefty.checked); refresh(); });

      // sound and look
      App.voiceSeg($('#voiceSeg'), () => Audio2.strum([43, 47, 50, 55, 59, 67]));
      const room = $('#room'), rv = () => { $('#roomVal').textContent = +room.value === 0 ? 'Dry' : Math.round((room.value / 0.6) * 100) + '%'; }; room.value = Store.get('room', 0.22); rv();
      room.addEventListener('input', () => { Audio2.setRoom(+room.value); Store.set('room', +room.value); rv(); }); room.addEventListener('change', () => Audio2.strum([43, 47, 50, 55, 59, 67], { vel: 0.7 }));
      const looks = $('#looks'), now = Store.get('look', 'auto');
      App.LOOKS.forEach(([id, name]) => { const b = App.h(`<button class="look" role="radio" aria-checked="${id === now}"><span class="look-p"${id === 'auto' ? '' : ` data-look="${id}"`}><i></i><b></b><u></u></span>${name}</button>`); b.addEventListener('click', () => { Store.set('look', id); App.look(id); looks.querySelectorAll('.look').forEach((x) => x.setAttribute('aria-checked', x === b)); }); looks.appendChild(b); });

      // custom tuning
      let cur = (Theory.TUNINGS.custom.midi || STD).slice();
      const preset = $('#preset');
      Object.keys(Theory.TUNINGS).filter((k) => k !== 'custom').forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = Theory.TUNINGS[k].name; preset.appendChild(o); });
      preset.value = '';
      preset.addEventListener('change', () => { cur = Theory.TUNINGS[preset.value].midi.slice(); drawT(); });
      function drawT() {
        const g = $('#tgrid'); g.innerHTML = '';
        for (let s = 5; s >= 0; s--) {
          const row = App.h(`<div class="tune-row"><button class="tnum" aria-label="Play string ${6 - s}">${6 - s}</button><select aria-label="String ${6 - s} note"></select></div>`);
          const sel = row.querySelector('select');
          for (let m = STD[s] - 7; m <= STD[s] + 5; m++) { const o = document.createElement('option'); o.value = m; o.textContent = Theory.noteWithOctave(m) + (m === STD[s] ? ' (standard)' : ''); sel.appendChild(o); }
          sel.value = cur[s];
          sel.addEventListener('change', () => { cur[s] = +sel.value; Audio2.pluck(cur[s]); });
          row.querySelector('.tnum').addEventListener('click', () => Audio2.pluck(cur[s]));
          g.appendChild(row);
        }
      }
      $('#saveT').addEventListener('click', () => { Store.set('customTuning', cur); registerCustom(); $('#tMsg').textContent = 'Saved: ' + Theory.TUNINGS.custom.name.replace('Custom: ', ''); refresh(); });
      $('#strumT').addEventListener('click', () => Audio2.strum(cur.slice()));
      $('#tryT').addEventListener('click', () => { Store.set('customTuning', cur); registerCustom(); Store.set('tuning', 'custom'); App.go('fretboard'); });

      // backup
      const PREFIX = 'FRETLY1:';
      const encode = (obj) => PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
      const refresh = () => { const data = Store.dump(); delete data.volume; $('#code').value = encode(data); };
      refresh();
      $('#code').addEventListener('focus', (e) => { refresh(); e.target.select(); });
      $('#copy').addEventListener('click', async () => {
        refresh();
        const ta = $('#code');
        try { await navigator.clipboard.writeText(ta.value); $('#cMsg').textContent = '✓ Copied. Paste it somewhere safe.'; }
        catch (e) { ta.focus(); ta.select(); $('#cMsg').textContent = 'Copying was blocked here. The code is selected: press Ctrl+C (⌘C on Mac) to copy it.'; }
      });
      let pending = null;
      $('#restore').addEventListener('click', () => {
        const msg = $('#rMsg');
        if (pending) {
          Store.load(pending); pending = null;
          msg.textContent = '✓ Restored. Reloading…';
          setTimeout(() => location.reload(), 600); return;
        }
        const raw = $('#paste').value.trim();
        try {
          if (!raw.startsWith(PREFIX)) throw new Error('prefix');
          const obj = JSON.parse(decodeURIComponent(escape(atob(raw.slice(PREFIX.length)))));
          if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('shape');
          pending = obj;
          const n = (obj.lessonsDone || []).length;
          msg.textContent = `Code OK (${n} lessons done, ${(obj.learnedChords || []).length} chords learned). This replaces matching progress on this device. Press Restore again to confirm.`;
          $('#restore').textContent = 'Confirm restore';
          $('#restore').classList.add('primary');
        } catch (e) {
          msg.textContent = "That doesn't look like a Fretly backup code. Check that you copied the whole thing.";
        }
      });
      $('#paste').addEventListener('input', () => { pending = null; $('#restore').textContent = 'Restore'; $('#restore').classList.remove('primary'); $('#rMsg').textContent = ''; });

      $('#tour').addEventListener('click', () => { Store.set('toured', false); App.go('home'); });
      drawT();
    },
  });
})();

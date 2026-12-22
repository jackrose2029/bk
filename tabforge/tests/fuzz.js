// fuzz: call every action, auto-confirm dialogs, hammer keys, and check invariants after each step
const { chromium } = require('/opt/node22/lib/node_modules/playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1500,height:900}});const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' @ '+((e.stack||'').split('\n')[1]||'').trim().slice(0,120)));p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_FILE/.test(m.text()))errs.push('CONSOLE '+m.text().slice(0,200))});
await p.goto('file://'+path.resolve('dist/index.html'));await p.waitForTimeout(900);
const files=process.argv.slice(2);const skip=new Set(['open','save','saveAs','expGp3','expGp4','expGp7','expXml','expTxtAll','expTxt','expJson','expMidi','expWav','print','loadSf','copyTxt','close','new','fullscreen','about','help','allApps']);
const inv=`(()=>{const s=TF.S.song,o=[];if(!s||!s.tracks.length)return ['no song'];if(TF.S.ti<0||TF.S.ti>=s.tracks.length)o.push('ti out of range');s.tracks.forEach((t,ti)=>{if(t.measures.length!==s.headers.length)o.push('track '+ti+' bars '+t.measures.length+' vs '+s.headers.length);t.measures.forEach((m,mi)=>{if(!m.beats||!m.beats.length)o.push('empty bar t'+ti+' m'+mi);(m.beats||[]).forEach(b=>{if(![1,2,4,8,16,32,64].includes(b.dur))o.push('bad dur '+b.dur);b.notes.forEach(n=>{if(!(n.string>=1&&n.string<=Math.max(7,t.strings.length))||!(n.fret>=0)||n.fret!==n.fret)o.push('bad note t'+ti+' m'+mi+' '+JSON.stringify(n));});const st=b.notes.map(n=>n.string);if(new Set(st).size!==st.length)o.push('dup string t'+ti+' m'+mi)})})});if(TF.S.mi>=s.headers.length)o.push('mi out of range');try{GPCore.buildEvents(s);GPCore.writeGP5(TF.exportSong())}catch(e){o.push('write/events: '+e.message)}return [...new Set(o)].slice(0,4)})()`;
const found=new Map();const note=(k,v)=>{if(!found.has(k))found.set(k,v)};
for(const f of files){ await p.setInputFiles('#fileInput',f);await p.waitForTimeout(1200);
 const names=await p.evaluate(()=>Object.keys(TF.A));
 for(const nm of names){ if(skip.has(nm))continue; for(const pos of [0,1]){ const before=errs.length;
   const r=await p.evaluate(async([nm,pos,inv])=>{try{const s=TF.S.song;if(pos){TF.S.mi=Math.min(s.headers.length-1,3);TF.S.bi=0;TF.S.ti=Math.min(s.tracks.length-1,1);}else{TF.S.mi=0;TF.S.bi=0;}
     const r=TF.A[nm]();if(r&&r.then)await Promise.race([r,new Promise(z=>setTimeout(z,400))]);
     const m=document.querySelector('#modal');if(m.className==='on'){const ok=m.querySelector('.btn.pri');if(ok)ok.click();}
     await new Promise(z=>setTimeout(z,30));if(TF.S.playing)TF.stop();document.querySelectorAll('.float').forEach(f=>{const x=f.querySelector('.x');if(x)x.click()});const m2=document.querySelector('#modal');if(m2.className==='on'){m2.className='';m2.textContent='';}
     return eval(inv)}catch(e){return ['THROW '+e.message+' @ '+((e.stack||'').split('\n')[1]||'').trim().slice(0,110)]}},[nm,pos,inv]);
   if(r.length)note(nm+': '+r[0],path.basename(f).slice(0,24)); for(const e of errs.slice(before))note(nm+': '+e,path.basename(f).slice(0,24)); } }
 // undo everything, redo some
 const u=await p.evaluate(async(inv)=>{try{let n=0;while(TF.S.undo.length&&n<400){TF.A.undo();n++}for(let i=0;i<20&&TF.S.redo.length;i++)TF.A.redo();return [n].concat(eval(inv))}catch(e){return ['THROW undo '+e.message]}},inv); if(u.length>1||typeof u[0]==='string')note('undo/redo: '+u.slice(1).join('; ')+u[0],path.basename(f).slice(0,24));
 // random keys
 const keys=['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','1','2','3','5','7','0','Delete','Insert','+','-','.','r','l','h','s','v','p','x','Control+z','Control+y','Shift+ArrowRight','Control+c','Control+v','Control+ArrowRight','Control+Insert','Control+Delete','/','i','n','Alt+ArrowUp','Alt+ArrowDown','Control+x','Shift+Delete',']','['];
 let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
 for(let i=0;i<350;i++){const k=keys[Math.floor(rnd()*keys.length)];const before=errs.length;await p.keyboard.press(k);if(i%25===24){const r=await p.evaluate(async(inv)=>{const m=document.querySelector('#modal');if(m.className==='on'){m.className='';m.textContent='';}return eval(inv)},inv);if(r.length)note('keys('+k+'): '+r[0],path.basename(f).slice(0,24));}for(const e of errs.slice(before))note('key '+k+': '+e,path.basename(f).slice(0,24));}
}
console.log(found.size+' distinct problem(s)');for(const [k,v] of found)console.log(' -',k.slice(0,230),'['+v+']');await b.close();})();

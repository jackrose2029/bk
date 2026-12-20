/* FreePlay - ArcadeSim: picks what draws the picture, WebGPU or WebGL, before anything else loads. Automatic is WebGL for
   now, as in Manufacturing Point. To make WebGPU automatic, set AUTO below to 'webgpu'. If WebGPU will not start, or stops,
   the page opens again with WebGL and remembers that until WebGPU is picked again or the browser is updated. Add ?engine=webgl or ?engine=webgpu to the address to choose for one visit.
   Produced by Jack Orville Rose Jr */
'use strict';
const AUTO = 'webgl';
const ENGINE = (() => {
  let want = 'auto', bad = ''; try { want = JSON.parse(localStorage.getItem('console-museum-settings') || '{}').engine || 'auto'; bad = localStorage.getItem('console-museum-nogpu') || ''; } catch (e) {}
  const ask = /[?&]engine=(webgpu|webgl)\b/.exec(location.search); const pick = ask ? ask[1] : want === 'webgpu' || want === 'webgl' ? want : AUTO;
  const on = pick === 'webgpu' && !!navigator.gpu && (!!ask || bad !== navigator.userAgent);
  document.write(on ? '<script src="js/three.webgpu.min.js?v=gpu1"><\/script><script src="js/gpu.js?v=gpu1"><\/script>' : '<script src="js/three.min.js"><\/script>');
  return { on, want, r: null, name: on ? 'WebGPU' : 'WebGL' };
})();
/* back to WebGL, once and for all in this browser version */
function engineBack(why) { if (ENGINE.gone) return new Promise(() => {}); ENGINE.gone = 1; console.warn('WebGPU is not usable here, so FreePlay opens with WebGL: ' + why); try { localStorage.setItem('console-museum-nogpu', navigator.userAgent); } catch (e) {} const u = new URL(location.href); u.searchParams.set('engine', 'webgl'); location.replace(u); return new Promise(() => {}); }
async function engineUp() {
  if (!ENGINE.on) return; try {
    const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!a) return engineBack('no graphics adapter'); if ((a.info && a.info.isFallbackAdapter || a.isFallbackAdapter) && !/[?&]engine=webgpu\b/.test(location.search)) return engineBack('only a software adapter');
    const r = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, alpha: true }); await r.init(); if (!r.backend.isWebGPUBackend) return engineBack('it did not start'); r.capabilities.maxTextureSize = r.backend.device.limits.maxTextureDimension2D;
    r.onDeviceLost = i => { if (i.reason !== 'destroyed') engineBack('the graphics card stopped: ' + i.message); }; ENGINE.r = r; try { localStorage.removeItem('console-museum-nogpu'); } catch (e) {}
  } catch (e) { return engineBack(e.message); }
}

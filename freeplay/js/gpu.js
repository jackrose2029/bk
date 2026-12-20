/* FreePlay - ArcadeSim: the WebGPU engine. engine.js loads this in place of plain WebGL when the browser has WebGPU.
   Everything the building draws is written for Three.js with WebGL. This file gives the same names (ShaderMaterial, Points,
   WebGLRenderTarget, WebGLRenderer) to WebGPU, so no other file has to know which engine is running:
     1. Glsl      turns the GLSL pictures in the other files into WGSL, the language WebGPU reads
     2. GlMat     a ShaderMaterial made from that
     3. Points    WebGPU can only draw one-pixel points, so each point becomes a small square
     4. Output    tone, color and fog are put on in the same order as WebGL, so both engines look alike
     5. Renderer  fog, background, shadows and counts, the way the rest of the code expects them
   Produced by Jack Orville Rose Jr */
'use strict';
(() => {
const T = THREE, L = T.TSL;

/* ---------- 1. GLSL to WGSL ---------- */
const VT = { float: 'f32', int: 'i32', bool: 'bool', vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', ivec2: 'vec2i', ivec3: 'vec3i', ivec4: 'vec4i', bvec2: 'vec2<bool>', bvec3: 'vec3<bool>', bvec4: 'vec4<bool>', mat2: 'mat2x2f', mat3: 'mat3x3f', mat4: 'mat4x4f' };
const dimOf = t => +(/^[ib]?vec(\d)$/.exec(t) || [0, 1])[1], isV = t => /^vec\d$/.test(t), isM = t => /^mat\d$/.test(t), TYPE = /^(void|float|int|bool|[ib]?vec[234]|mat[234]|sampler2D)$/;
const SAME = new Set('sin cos tan asin acos sinh cosh tanh exp exp2 log log2 sqrt abs sign floor ceil fract normalize radians degrees fwidth round trunc reflect refract faceForward'.split(' ')), BUILT = { modelMatrix: 'mat4', viewMatrix: 'mat4', projectionMatrix: 'mat4', modelViewMatrix: 'mat4', normalMatrix: 'mat3', cameraPosition: 'vec3' };
const GLV = { gl_Position: 'vec4', gl_PointSize: 'float', gl_FragColor: 'vec4', gl_FragCoord: 'vec4', gl_PointCoord: 'vec2' };

function preprocess(src, defs) {
  const out = [], st = []; for (const line of src.split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(line), live = st.every(Boolean);
    if (!m) { if (live) out.push(line); continue; } const [, k, a] = m;
    if (k === 'ifdef') st.push(a.trim() in defs); else if (k === 'ifndef') st.push(!(a.trim() in defs)); else if (k === 'else') st.push(!st.pop()); else if (k === 'endif') st.pop();
    else if (k === 'include' && live) { if (/colorspace_fragment/.test(a)) out.push('colorspace_();'); else throw new Error('GLSL: cannot include ' + a); } else if (live) throw new Error('GLSL: cannot read #' + k);
  } return out.join('\n');
}
class Glsl {
  constructor(src, stage, defs) {
    this.stage = stage; this.uni = {}; this.att = {}; this.vary = {}; this.samp = {}; this.fns = {}; this.need = new Set(); this.gl = new Set(); this.out = []; this.scope = [{}]; this.tmp = 0;
    const s = preprocess(src, defs).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '); this.k = []; const re = /\s*(?:(\d+\.\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?|\d+[eE][-+]?\d+)f?|(\d+)|([A-Za-z_]\w*)|(\+\+|--|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||\^\^|[-+*\/%<>=!?:;,.(){}\[\]]))/y;
    const end = s.trimEnd().length; while (re.lastIndex < end) { const at = re.lastIndex, m = re.exec(s); if (!m) throw new Error('GLSL: cannot read "' + s.slice(at, at + 30) + '"'); this.k.push(m[1] ? ['f', m[1]] : m[2] ? ['i', m[2]] : m[3] ? ['n', m[3]] : ['p', m[4]]); } this.k.push(['e', '']); this.i = 0; this.top();
  }
  get t() { return this.k[this.i][1]; } peek(n) { return this.k[Math.min(this.i + n, this.k.length - 1)][1]; } next() { return this.k[this.i++][1]; }
  is(v) { if (this.t === v && this.k[this.i][0] !== 'e') { this.i++; return true; } return false; } want(v) { if (!this.is(v)) throw new Error(`GLSL: wanted "${v}" but found "${this.k.slice(this.i, this.i + 8).map(q => q[1]).join(' ')}"`); }
  look(n) { for (let i = this.scope.length - 1; i >= 0; i--) if (n in this.scope[i]) return this.scope[i][n]; return null; }
  top() {
    while (this.k[this.i][0] !== 'e') {
      if (this.is(';')) continue; if (this.is('precision')) { while (!this.is(';')) this.i++; continue; }
      const q = /^(uniform|varying|attribute|const|in|out)$/.test(this.t) ? this.next() : ''; while (/^(highp|mediump|lowp)$/.test(this.t)) this.i++; const ty = this.next(); if (!TYPE.test(ty)) throw new Error('GLSL: no such type ' + ty);
      if (!q && this.peek(1) === '(') { this.func(ty); continue; }
      do { const n = this.next(); let ar = 0; if (this.is('[')) { ar = +this.next(); this.want(']'); } const full = ar ? ty + '[]' : ty; this.scope[0][n] = full;
        if (q === 'uniform') { if (ty === 'sampler2D') this.samp[n] = 1; else this.uni[n] = { ty, ar }; } else if (q === 'varying') this.vary[n] = ty; else if (q === 'attribute') this.att[n] = ty;
        if (q === 'const') { this.want('='); this.out.push(`const ${n}_ : ${VT[ty]} = ${this.as(this.assign(), ty)};`); } else if (ty !== 'sampler2D') this.out.push(`var<private> ${n}_ : ${ar ? `array<${VT[ty]}, ${ar}>` : VT[ty]}${this.is('=') ? ' = ' + this.as(this.assign(), ty) : ''};`);
      } while (this.is(',')); this.want(';');
    }
  }
  func(ret) {
    const n = this.next(), ps = []; this.want('('); if (!this.is(')')) { if (!(this.t === 'void' && this.is('void'))) do { const ty = this.next(); if (/^(in|out|inout)$/.test(ty)) throw new Error('GLSL: ' + ty + ' is not handled'); ps.push([this.next(), ty]); } while (this.is(',')); this.want(')'); }
    const F = this.fns[n] || (this.fns[n] = []), nm = `f_${n}${F.length ? '_' + F.length : ''}`; F.push({ nm, ret, ps: ps.map(p => p[1]) }); if (this.is(';')) { F.pop(); return; }
    if (ps.some(p => p[1] === 'sampler2D')) { F[F.length - 1].copy = { at: this.i, ps, done: new Set() }; let d = 0; do { const t = this.next(); d += t === '{' ? 1 : t === '}' ? -1 : 0; } while (d); return; } // WGSL functions cannot be handed a picture this way, so one copy is made for each picture it is called with
    this.emit(nm, ret, ps);
  }
  emit(nm, ret, ps) {
    this.ret = ret; this.scope.push(Object.fromEntries(ps)); const body = this.block(); this.scope.pop();
    this.out.push(`fn ${nm}(${ps.map(([p, ty]) => `${p}_in : ${VT[ty]}`).join(', ')})${ret === 'void' ? '' : ' -> ' + VT[ret]} {\n${ps.map(([p]) => `var ${p}_ = ${p}_in;`).join(' ')}\n${body}}`);
  }
  copyFor(F, a) {
    const pic = F.copy.ps.map((p, i) => p[1] === 'sampler2D' ? [p[0], a[i].c.slice(0, -1)] : null).filter(Boolean), nm = F.nm + pic.map(q => '_' + q[1]).join(''), rest = a.filter((x, i) => F.ps[i] !== 'sampler2D'), ps = F.copy.ps.filter(p => p[1] !== 'sampler2D');
    if (!F.copy.done.has(nm)) { F.copy.done.add(nm); const keep = [this.i, this.scope, this.ret, this.pic]; this.i = F.copy.at; this.pic = Object.fromEntries(pic); this.scope = [this.scope[0], Object.fromEntries(pic.map(q => [q[0], 'sampler2D']))]; this.emit(nm, F.ret, ps); [this.i, this.scope, this.ret, this.pic] = keep; }
    return { t: F.ret, c: `${nm}(${rest.map((x, i) => this.as(x, ps[i][1])).join(', ')})` };
  }
  block() { this.want('{'); this.scope.push({}); let s = ''; while (!this.is('}')) s += this.stat(); this.scope.pop(); return s; }
  body() { return this.t === '{' ? `{\n${this.block()}}` : (() => { this.scope.push({}); const s = this.stat(); this.scope.pop(); return `{ ${s}}`; })(); }
  decl() { this.is('const'); const ty = this.next(); let s = ''; do { const n = this.next(); let ar = 0; if (this.is('[')) { ar = +this.next(); this.want(']'); } const v = this.is('=') ? ' = ' + this.as(this.assign(), ty) : ''; s += `var ${n}_ : ${ar ? `array<${VT[ty]}, ${ar}>` : VT[ty]}${v}; `; this.scope[this.scope.length - 1][n] = ar ? ty + '[]' : ty; } while (this.is(',')); return s; }
  stat() {
    const t = this.t; if (t === '{') return `{\n${this.block()}}\n`; if (this.is(';')) return '';
    if (this.is('if')) { this.want('('); const c = this.expr(); this.want(')'); let s = `if (${c.c}) ${this.body()}`; if (this.is('else')) s += ` else ${this.body()}`; return s + '\n'; }
    if (this.is('for')) { this.want('('); this.scope.push({}); const a = this.is(';') ? '' : (() => { const s = TYPE.test(this.t) || this.t === 'const' ? this.decl() : this.simple(); this.want(';'); return s; })(), c = this.t === ';' ? 'true' : this.expr().c; this.want(';'); const u = this.t === ')' ? '' : this.simple(); this.want(')'); const b = this.body(); this.scope.pop(); return `{ ${a} loop { if (!(${c})) { break; } ${b} continuing { ${u} } } }\n`; }
    if (this.is('while')) { this.want('('); const c = this.expr(); this.want(')'); return `while (${c.c}) ${this.body()}\n`; }
    if (this.is('return')) { if (this.is(';')) return 'return;\n'; const e = this.expr(); this.want(';'); return `return ${this.as(e, this.ret)};\n`; }
    for (const w of ['break', 'continue', 'discard']) if (this.is(w)) { this.want(';'); return w + ';\n'; }
    const s = (TYPE.test(t) && this.peek(1) !== '(') || t === 'const' ? this.decl() : this.simple(); this.want(';'); return s + '\n';
  }
  simple() { let s = ''; do s += this.set1(); while (this.is(',')); return s; }
  set1() { // one assignment, or a call made for what it does
    if (this.t === '++' || this.t === '--') { const o = this.next(), v = this.post(); return `${v.c} ${o[0]}= ${v.t === 'int' ? '1' : '1.0'}; `; }
    if (this.t === 'colorspace_') { this.i++; this.want('('); this.want(')'); this.need.add('toOut'); this.gl.add('gl_FragColor'); return 'gl_FragColor_ = vec4f(toOut_(gl_FragColor_.rgb), gl_FragColor_.a); '; }
    const v = this.post(), o = this.t; if (/^(=|\+=|-=|\*=|\/=)$/.test(o)) { this.i++; const r = this.assign(), q = o[0];
      if (v.sw && v.sw.length > 1) { const x = 'tmp' + this.tmp++; const R = q === '=' ? { c: this.as(r, v.t) } : this.bin(q, v, r); return `{ let ${x} = ${R.c}; ${[...v.sw].map((s, i) => `${v.base}.${s} = ${x}.${'xyzw'[i]};`).join(' ')} } `; }
      return `${v.c} = ${q === '=' ? this.as(r, v.t) : this.bin(q, v, r).c}; `; }
    if (o === '++' || o === '--') { this.i++; return `${v.c} ${o[0]}= ${v.t === 'int' ? '1' : '1.0'}; `; } return v.t === 'void' ? v.c + '; ' : `_ = ${v.c}; `;
  }
  expr() { const e = this.assign(); if (this.t === ',' && this.k[this.i][0] === 'p') throw new Error('GLSL: a comma here is not handled'); return e; }
  assign() { const c = this.or(0); if (this.is('?')) { const a = this.assign(); this.want(':'); const b = this.assign(), ty = a.t === 'int' && b.t === 'float' ? 'float' : a.t; return { t: ty, c: `select(${this.as(b, ty)}, ${this.as(a, ty)}, ${c.c})` }; } return c; }
  or(l) { const LV = [['||'], ['^^'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']]; if (l === LV.length) return this.un(); let a = this.or(l + 1); while (this.k[this.i][0] === 'p' && LV[l].includes(this.t)) { const o = this.next(); a = this.bin(o, a, this.or(l + 1)); } return a; }
  bin(o, a, b) {
    if (o === '&&' || o === '||') return { t: 'bool', c: `(${a.c} ${o} ${b.c})` }; if (o === '^^') return { t: 'bool', c: `(${a.c} != ${b.c})` };
    if (/^(==|!=|<|>|<=|>=)$/.test(o)) { const v = dimOf(a.t) > 1; return { t: 'bool', c: v ? (o === '==' ? `all(${a.c} == ${b.c})` : `any(${a.c} != ${b.c})`) : `(${a.c} ${o} ${b.c})` }; }
    const t = isM(a.t) && isV(b.t) ? b.t : isM(b.t) && isV(a.t) ? a.t : isM(a.t) ? a.t : isM(b.t) ? b.t : dimOf(a.t) > 1 ? a.t : dimOf(b.t) > 1 ? b.t : a.t === 'float' || b.t === 'float' ? 'float' : a.t;
    const A = t === 'float' ? this.as(a, 'float') : a.c, B = t === 'float' ? this.as(b, 'float') : b.c; return { t, c: `(${A} ${o} ${B})` };
  }
  un() { if (this.is('-')) { const e = this.un(); return { t: e.t, c: `(-${e.c})` }; } if (this.is('+')) return this.un(); if (this.is('!')) { const e = this.un(); return { t: 'bool', c: `(!${e.c})` }; } return this.post(); }
  post() {
    let e = this.prim(); for (;;) {
      if (this.is('.')) { const s = this.next().replace(/[rgbastpq]/g, c => ({ r: 'x', g: 'y', b: 'z', a: 'w', s: 'x', t: 'y', p: 'z', q: 'w' })[c]), el = e.t[0] === 'i' ? ['int', 'ivec'] : e.t[0] === 'b' ? ['bool', 'bvec'] : ['float', 'vec']; e = { t: s.length > 1 ? el[1] + s.length : el[0], c: `${e.c}.${s}`, sw: s, base: e.c }; }
      else if (this.is('[')) { const i = this.expr(); this.want(']'); e = { t: e.t.endsWith('[]') ? e.t.slice(0, -2) : isM(e.t) ? 'vec' + e.t[3] : e.t[0] === 'i' ? 'int' : 'float', c: `${e.c}[${i.c}]` }; } else return e;
    }
  }
  as(e, t) { if (e.t === t) return e.c; if (t === 'float' && e.t === 'int') return /^\d+$/.test(e.c) ? e.c + '.0' : `f32(${e.c})`; if (t === 'int' && e.t === 'float') return `i32(${e.c})`; if (isV(t) && dimOf(e.t) === 1) return `${VT[t]}(${this.as(e, 'float')})`; throw new Error(`GLSL: ${e.t} given where ${t} belongs: ${e.c}`); }
  prim() {
    const [k, v] = this.k[this.i++]; if (k === 'f') { let s = v; if (s[0] === '.') s = '0' + s; s = s.replace(/\.(?=$|[eE])/, '.0'); return { t: 'float', c: s }; } if (k === 'i') return { t: 'int', c: v };
    if (v === '(') { const e = this.expr(); this.want(')'); return { t: e.t, c: `(${e.c})` }; } if (v === 'true' || v === 'false') return { t: 'bool', c: v };
    if (k !== 'n') throw new Error('GLSL: did not expect "' + v + '" before ' + this.k.slice(this.i, this.i + 8).map(q => q[1]).join(' '));
    if (this.t === '(' && this.k[this.i][0] === 'p') { this.i++; const a = []; if (!this.is(')')) { do a.push(this.assign()); while (this.is(',')); this.want(')'); } return this.call(v, a); }
    const t = this.look(v); if (t) return { t, c: (t === 'sampler2D' && this.pic && this.pic[v] || v) + '_' }; if (GLV[v]) { this.gl.add(v); return { t: GLV[v], c: v + '_' }; }
    if (BUILT[v]) { this.uni[v] = { ty: BUILT[v], ar: 0, own: 1 }; return { t: BUILT[v], c: v + '_' }; } if (this.stage === 'vertex' && /^(position|normal|uv|instanceMatrix)$/.test(v)) { this.att[v] = { uv: 'vec2', instanceMatrix: 'mat4' }[v] || 'vec3'; return { t: this.att[v], c: v + '_' }; }
    throw new Error('GLSL: what is ' + v + '?');
  }
  call(n, a) {
    if (this.fns[n]) { const F = this.fns[n].find(f => f.ps.length === a.length && f.ps.every((p, i) => p === a[i].t)) || this.fns[n].find(f => f.ps.length === a.length); if (F && F.copy) return this.copyFor(F, a); if (F) return { t: F.ret, c: `${F.nm}(${a.map((x, i) => this.as(x, F.ps[i])).join(', ')})` }; }
    if (TYPE.test(n)) {
      if (dimOf(n) === 1 && !isM(n)) return { t: n, c: `${VT[n]}(${dimOf(a[0].t) > 1 ? a[0].c + '.x' : a[0].c})` };
      if (isM(n)) { const d = +n[3]; if (a.length === 1 && isM(a[0].t)) { const s = 'xyzw'.slice(0, d); if (a[0].t === n) return a[0]; this.need.add(`m${a[0].t[3]}to${d}`); return { t: n, c: `m${a[0].t[3]}to${d}_(${a[0].c})`, s }; } if (a.length === 1) return { t: n, c: `${VT[n]}(${Array.from({ length: d * d }, (_, i) => i % (d + 1) ? '0.0' : this.as(a[0], 'float')).join(', ')})` }; return { t: n, c: `${VT[n]}(${a.map(x => dimOf(x.t) > 1 ? x.c : this.as(x, 'float')).join(', ')})` }; }
      const fl = isV(n), d = dimOf(n); if (a.length === 1 && dimOf(a[0].t) > d) return { t: n, c: `${a[0].c}.${'xyzw'.slice(0, d)}` }; return { t: n, c: `${VT[n]}(${a.map(x => fl && dimOf(x.t) === 1 && !/^\d+$/.test(x.c) ? this.as(x, 'float') : fl && /^ivec/.test(x.t) ? `vec${dimOf(x.t)}f(${x.c})` : x.c).join(', ')})` };
    }
    if (/^texture(2D|Lod|2DLodEXT)?$/.test(n)) { const s = a[0].c.slice(0, -1); return { t: 'vec4', c: /Lod/.test(n) ? `T_${s}_lod(${a[1].c}, ${this.as(a[2], 'float')})` : `T_${s}(${a[1].c})` }; }
    const big = a.reduce((t, x) => dimOf(x.t) > dimOf(t) ? x.t : t, a.some(x => x.t === 'float') ? 'float' : a[0].t), ft = big === 'int' ? 'float' : big, al = t => a.map(x => this.as(x, t)).join(', '), S = VT[ft];
    if (n === 'mod' || n === 'smoothstep') { const nm = `${n === 'mod' ? 'md' : 'ss'}_${ft}`; this.need.add(nm); return { t: ft, c: `${nm}(${al(ft)})` }; }
    if (n === 'mix') { const b3 = this.as(a[2], dimOf(a[2].t) > 1 ? ft : 'float'); return { t: ft, c: `mix(${this.as(a[0], ft)}, ${this.as(a[1], ft)}, ${b3})` }; }
    if (/^(min|max|clamp|pow|step)$/.test(n)) return /^(min|max|clamp)$/.test(n) && big === 'int' ? { t: 'int', c: `${n}(${a.map(x => x.c).join(', ')})` } : { t: ft, c: `${n}(${al(ft)})` };
    if (n === 'atan') return { t: ft, c: a.length > 1 ? `atan2(${al(ft)})` : `atan(${al(ft)})` }; if (n === 'inversesqrt') return { t: ft, c: `inverseSqrt(${al(ft)})` };
    if (n === 'length' || n === 'distance' || n === 'dot') return { t: 'float', c: `${n}(${al(ft)})` }; if (n === 'cross') return { t: 'vec3', c: `cross(${al('vec3')})` }; if (n === 'dFdx') return { t: ft, c: `dpdx(${al(ft)})` }; if (n === 'dFdy') return { t: ft, c: `(-dpdy(${al(ft)}))` };
    if (n === 'transpose') return { t: a[0].t, c: `transpose(${a[0].c})` }; if (n === 'refract') return { t: a[0].t, c: `refract(${a[0].c}, ${a[1].c}, ${this.as(a[2], 'float')})` };
    if (SAME.has(n)) return { t: ft, c: `${n}(${al(ft)})` }; throw new Error('GLSL: no function called ' + n);
  }
  helpers() { return [...this.need].map(h => { let m; if ((m = /^md_(\w+)$/.exec(h))) return `fn ${h}(x : ${VT[m[1]]}, y : ${VT[m[1]]}) -> ${VT[m[1]]} { return x - y * floor(x / y); }`; if ((m = /^ss_(\w+)$/.exec(h))) { const t = VT[m[1]]; return `fn ${h}(a : ${t}, b : ${t}, x : ${t}) -> ${t} { let q = clamp((x - a) / (b - a), ${t}(0.0), ${t}(1.0)); return q * q * (3.0 - 2.0 * q); }`; } if ((m = /^m(\d)to(\d)$/.exec(h))) { const s = 'xyzw'.slice(0, m[2]); return `fn ${h}_(m : mat${m[1]}x${m[1]}f) -> mat${m[2]}x${m[2]}f { return mat${m[2]}x${m[2]}f(${[...Array(+m[2]).keys()].map(i => `m[${i}].${s}`).join(', ')}); }`; } return ''; }).join('\n'); }
}

/* ---------- 2. a ShaderMaterial for WebGPU ---------- */
const finalOut = r => { const t = r.getRenderTarget(); return t === null || t.asScreen === true; }; // true where the picture goes to the screen, or to the copy that the finishing pass reads
const EMPTY = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); EMPTY.needsUpdate = true;
const flips = t => t && (t.isRenderTargetTexture || t.isFramebufferTexture || t.isDepthTexture) ? 1 : 0;
const MAKE = { float: () => 0, int: () => 0, bool: () => 0, vec2: () => new T.Vector2(), vec3: () => new T.Vector3(), vec4: () => new T.Vector4(), mat3: () => new T.Matrix3(), mat4: () => new T.Matrix4() };
function copyInto(q, ty, v) { if (v == null) return q; if (typeof v === 'boolean') return +v; if (typeof v === 'number') return isV(ty) ? q.setScalar(v) : v; if (v.isColor) return q.set(v.r, v.g, v.b, 1); if (Array.isArray(v)) return q.fromArray(v); return q.copy(v); }
const OWN = { modelMatrix: f => f.object.matrixWorld, viewMatrix: f => f.camera.matrixWorldInverse, projectionMatrix: f => f.camera.projectionMatrix, modelViewMatrix: f => f.object.modelViewMatrix.multiplyMatrices(f.camera.matrixWorldInverse, f.object.matrixWorld), normalMatrix: f => f.object.normalMatrix.getNormalMatrix(OWN.modelViewMatrix(f)), cameraPosition: (f => { const v = new T.Vector3(); return g => v.setFromMatrixPosition(g.camera.matrixWorld); })() };
class GlStage extends T.Node { // one half of a ShaderMaterial, put into Three's own shader as a function
  static get type() { return 'GlStage'; }
  constructor(prog, stage) { super('vec4'); this.prog = prog; this.stage = stage; this.parts = []; const G = this.half = prog[stage]; this.uniList = [];
    const bind = (n, ty, get) => { const q = MAKE[ty](), u = L.uniform(q, ty).onObjectUpdate(f => copyInto(q, ty, get(f))); this.parts.push(u); return u; };
    for (const n in G.uni) { const { ty, ar, own } = G.uni[n]; if (ar) for (let i = 0; i < ar; i++) this.uniList.push([`${n}_[${i}]`, ty, bind(n, ty, f => f.material.uniforms[n].value[i])]); else this.uniList.push([n + '_', ty, bind(n, ty, own ? OWN[n] : f => f.material.uniforms[n] && f.material.uniforms[n].value)]); }
    this.smpList = Object.keys(G.samp).map(n => { const now = prog.mat.uniforms[n] && prog.mat.uniforms[n].value, tn = L.texture(now || EMPTY); tn.onObjectUpdate(f => { const v = f.material.uniforms[n]; return (v && v.value) || EMPTY; }); const fl = L.uniform(0, 'float').onObjectUpdate(f => flips(f.material.uniforms[n] && f.material.uniforms[n].value)); this.parts.push(tn, fl); return [n, tn, fl]; });
    if (stage === 'vertex') { this.attList = Object.entries(G.att).map(([n, ty]) => { const nd = n === 'instanceMatrix' ? L.referenceAttribute('instanceMatrix', 'mat4') : prog.geo.hasAttribute(n) ? L.attribute(n, ty) : null; if (nd) this.parts.push(nd); return [n, ty, nd]; }); if (prog.points) this.parts.push(this.scrNode = L.vec2(L.screenSize)); }
  }
  setup(b) { const p = b.getNodeProperties(this); this.parts.forEach((n, i) => { p['node' + i] = n; }); return null; }
  generateNodeType() { return 'vec4'; }
  varyings(b) { const P = this.prog; if (P.vb !== b) { P.vb = b; P.vv = {}; const v = { ...P.fragment.vary, ...(P.fragment.gl.has('gl_PointCoord') ? { pc: 'vec2' } : {}) }; for (const n in v) { const q = P.vv[n] = b.getVaryingFromNode(new T.Node(v[n]), 'gv_' + n, v[n]); q.needsInterpolation = true; } } return P.vv; }
  generate(b) {
    const G = this.half, vs = this.stage === 'vertex', vv = this.varyings(b), set = this.uniList.map(([n, ty, u]) => `${n} = ${ty === 'int' ? `i32(${u.build(b, 'float')})` : ty === 'bool' ? `(${u.build(b, 'float')} > 0.5)` : u.build(b, ty)};`).join('\n'); let c = G.helpers() + '\n', arg = [], par = [], pre = '', post = '';
    if (G.need.has('toOut')) c += finalOut(b.renderer) ? 'fn toOut_(c : vec3f) -> vec3f { let q = max(c, vec3f(0.0)); return select(1.055 * pow(q, vec3f(0.41666)) - 0.055, q * 12.92, q <= vec3f(0.0031308)); }\n' : 'fn toOut_(c : vec3f) -> vec3f { return c; }\n';
    for (const [n, tn, fl] of this.smpList) { const t = tn.build(b, 'property'), f = fl.build(b, 'float'), uv = `vec2f(q.x, mix(q.y, 1.0 - q.y, ${f}))`; if (tn.value.isDepthTexture) c += `fn T_${n}(q : vec2f) -> vec4f { let d = vec2i(textureDimensions(${t})); return vec4f(textureLoad(${t}, clamp(vec2i(${uv} * vec2f(d)), vec2i(0), d - 1), 0), 0.0, 0.0, 1.0); }\n`; else c += `fn T_${n}(q : vec2f) -> vec4f { return ${vs ? `textureSampleLevel(${t}, ${t}_sampler, ${uv}, 0.0)` : `textureSample(${t}, ${t}_sampler, ${uv})`}; }\nfn T_${n}_lod(q : vec2f, l : f32) -> vec4f { return textureSampleLevel(${t}, ${t}_sampler, ${uv}, l); }\n`; }
    const give = (n, ty, s) => { par.push(`${n}in : ${VT[ty]}`); arg.push(s); pre += `${n} = ${n}in;\n`; };
    if (vs) {
      for (const [n, ty, nd] of this.attList) { if (!(n in G.scope[0])) c += `var<private> ${n}_ : ${VT[ty]};\n`; if (nd) give(n + '_', ty, nd.build(b, ty)); }
      for (const n in vv) if (n !== 'pc' && n in G.vary) post += `${b.getPropertyName(vv[n], 'vertex')} = ${n}_;\n`;
      if (this.prog.points) { par.push('corner : u32', 'scr : vec2f'); arg.push(b.getVertexIndex(), this.scrNode.build(b, 'vec2')); post += `let cn = vec2f(f32(corner & 1u), f32(corner >> 1u)) - 0.5; ${vv.pc ? `${b.getPropertyName(vv.pc, 'vertex')} = vec2f(cn.x, -cn.y) + 0.5;` : ''} gl_Position_ = vec4f(gl_Position_.xy + cn * 2.0 * gl_PointSize_ / scr * gl_Position_.w, gl_Position_.zw);\n`; }
      c += 'var<private> gl_Position_ : vec4f;\nvar<private> gl_PointSize_ : f32 = 1.0;\n';
    } else {
      for (const n in vv) if (n === 'pc') give('gl_PointCoord_', 'vec2', b.getPropertyName(vv.pc, 'fragment')); else give(n + '_', G.vary[n], b.getPropertyName(vv[n], 'fragment'));
      c += 'var<private> gl_FragColor_ : vec4f;\nvar<private> gl_PointCoord_ : vec2f;\nvar<private> gl_FragCoord_ : vec4f;\n'; if (G.gl.has('gl_FragCoord')) give('gl_FragCoord_', 'vec4', `vec4f(${b.getFragCoord()}, 0.0, 1.0)`);
    }
    for (const n in G.uni) if (G.uni[n].own) c += `var<private> ${n}_ : ${VT[G.uni[n].ty]};\n`;
    c += G.out.join('\n') + `\nfn gl_${this.stage}(${par.join(', ')}) -> vec4f {\n${set}\n${pre}f_main();\n${post}return ${vs ? 'gl_Position_' : 'gl_FragColor_'};\n}\n`;
    b.getCodeFromNode(this, 'code').code = c; return `gl_${this.stage}(${arg.join(', ')})`;
  }
}
class GlMat extends T.NodeMaterial {
  static get type() { return 'GlMat'; }
  constructor(o = {}) { super(); this.isShaderMaterial = true; this.uniforms = {}; this.defines = {}; this.vertexShader = ''; this.fragmentShader = ''; this.fog = false; this.lights = false; this.alive = L.float(0); this.setValues(o); }
  customProgramCacheKey() { return 'gl' + finalNow + this.vertexShader + this.fragmentShader + Object.keys(this.defines || {}) + Object.values(this.uniforms).map(u => u.value && u.value.isDepthTexture ? 'd' : u.value && u.value.isTexture ? 't' : '').join(''); }
  setupVertex(b) { const d = { ...(this.defines || {}) }; if (b.object.isInstancedMesh) d.USE_INSTANCING = ''; let P; try { P = { mat: this, geo: b.geometry, points: b.object.isSquarePoints, vertex: new Glsl(this.vertexShader, 'vertex', d), fragment: new Glsl(this.fragmentShader, 'fragment', d) }; } catch (e) { console.error(e.message, this.fragmentShader.slice(0, 300)); throw e; } this.prog = P; this.fragmentNode = new GlStage(P, 'fragment'); return new GlStage(P, 'vertex'); }
  setup(b) { try { return super.setup(b); } finally { this.fragmentNode = null; } }
  setupOutput(b, o) { return o; }
  copy(s) { super.copy(s); this.vertexShader = s.vertexShader; this.fragmentShader = s.fragmentShader; this.defines = { ...s.defines }; this.uniforms = {}; for (const k in s.uniforms) { const v = s.uniforms[k].value; this.uniforms[k] = { value: v && v.clone && !v.isTexture ? v.clone() : v }; } return this; }
}

/* ---------- 3. points ---------- */
const like = (a, n) => { const q = new T.InstancedBufferAttribute(a.array, a.itemSize, a.normalized); Object.defineProperty(q, 'version', { get: () => a.version, set() {} }); q.usage = a.usage; return q; };
class Points extends T.Mesh {
  constructor(geo, mat) {
    if (mat.isPointsMaterial) { const p = mat, at = k => ({ get value() { return p[k]; } }); mat = new GlMat({ transparent: p.transparent, depthWrite: p.depthWrite, depthTest: p.depthTest, blending: p.blending, uniforms: { map: at('map'), op: at('opacity'), col: at('color'), size: at('size'), H: { get value() { return R ? R.domElement.height : 700; } } },
      vertexShader: `uniform float size,H;${p.vertexColors ? 'attribute vec3 color;' : ''}varying vec3 C;void main(){C=${p.vertexColors ? 'color' : 'vec3(1.)'};vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=size*H*.5/-q.z;}`, fragmentShader: `uniform sampler2D map;uniform vec3 col;uniform float op;varying vec3 C;void main(){vec4 m=${p.map ? 'texture2D(map,vec2(gl_PointCoord.x,1.-gl_PointCoord.y))' : 'vec4(1.)'};gl_FragColor=vec4(m.rgb*C*col,m.a*op);\n#include <colorspace_fragment>\n}` }); }
    const g = new T.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]); for (const k in geo.attributes) g.setAttribute(k, like(geo.attributes[k])); g.instanceCount = geo.attributes.position.count; if (!geo.boundingSphere) geo.computeBoundingSphere(); g.boundingSphere = geo.boundingSphere.clone(); super(g, mat); this.isSquarePoints = true; this.source = geo;
  }
}

/* ---------- 4. tone, color and fog in WebGL's order ---------- */
let R = null, finalNow = 1; const FG = { on: 0, near: 1, far: 2, c: new T.Vector3() }, RG = L.renderGroup, fOn = L.uniform(0, 'float').setGroup(RG).onRenderUpdate(() => FG.on), fNear = L.uniform(1, 'float').setGroup(RG).onRenderUpdate(() => FG.near), fFar = L.uniform(2, 'float').setGroup(RG).onRenderUpdate(() => FG.far), fCol = L.uniform(new T.Vector3(), 'vec3').setGroup(RG).onRenderUpdate(() => FG.c), EXPO = L.uniform(1, 'float').setGroup(RG).onRenderUpdate(() => R.toneMappingExposure);
const NM = T.NodeMaterial.prototype, premul = NM.setupPremultipliedAlpha;
NM.setupOutput = function (b, o) { if (this.isShadowPassMaterial) return o; let c = o.rgb; if (finalOut(b.renderer)) { if (this.toneMapped !== false) c = L.acesFilmicToneMapping(c, EXPO); c = L.sRGBTransferOETF(c); } if (this.fog === true) c = L.mix(c, fCol, L.smoothstep(fNear, fFar, L.positionView.z.negate()).mul(fOn)); o = L.vec4(c, o.a); return this.premultipliedAlpha === true ? premul.call(this, b, o) : o; };
for (const P of [T.Material.prototype, NM]) { const was = P.customProgramCacheKey; P.customProgramCacheKey = function () { return was.call(this) + finalNow; }; }

/* the inflatables lean in the wind and glow from inside. WebGL does this by editing Three's shader text, WebGPU with these two lines */
function leaning(o, u) { const m = new T.MeshStandardNodeMaterial(o), t = L.uniform(0, 'float').onRenderUpdate(() => u.value), p = L.positionGeometry, ce = L.floor(p.xz.div(L.vec2(6, 3.2))), ph = L.fract(L.sin(L.dot(ce, L.vec2(12.9, 78.2))).mul(437.5)).mul(6.28), hh = p.y.mul(p.y).mul(.011);
  m.positionNode = L.positionLocal.add(L.vec3(L.sin(t.mul(1.1).add(ph)).mul(hh), 0, L.cos(t.mul(.83).add(ph.mul(1.7))).mul(hh).mul(.7))); m.emissiveNode = L.diffuseColor.rgb.mul(.34); return m; }

/* ---------- 5. the renderer ---------- */
const BG = new T.Color(), raw = c => { BG.copy(c).convertLinearToSRGB(); return BG; };
class Gpu extends T.WebGPURenderer {
  constructor(o) { super({ ...o, powerPreference: 'high-performance' }); R = this; this.deep = 0; this.highPrecision = true; // the floors are thousands of meters apart, so positions are worked out as exactly as WebGL does it
    // the materials do tone and color themselves, so Three must not do them again
    Object.defineProperty(this, 'toneMapping', { get: () => T.NoToneMapping, set() {} }); Object.defineProperty(this, 'outputColorSpace', { get: () => T.LinearSRGBColorSpace, set() {} });
    Object.assign(this.shadowMap, { autoUpdate: true, needsUpdate: false }); this.capabilities = { maxTextureSize: 8192 }; }
  render(s, c) {
    if (this.deep) return super.render(s, c); const f = s.fog, g = s.background, fin = finalOut(this); this.deep = 1; finalNow = fin ? 1 : 0;
    FG.on = f ? 1 : 0; if (f) { FG.near = f.near; FG.far = f.far; const q = fin ? raw(f.color) : f.color; FG.c.set(q.r, q.g, q.b); s.fog = null; } if (g && g.isColor && fin) s.background = raw(g).clone();
    const m = this.shadowMap; if (s.isScene && (m.needsUpdate || !s.shadowSeen)) { s.shadowSeen = 1; s.traverse(o => { if (o.isLight && o.castShadow) { o.shadow.autoUpdate = false; o.shadow.needsUpdate = true; } }); m.needsUpdate = false; this._nodes.nodeFrame.update(); } // a new frame number, because Three draws each shadow once a frame and doorView draws twice in one
    try { super.render(s, c); } finally { s.fog = f; s.background = g; this.deep = 0; }
  }
}
class Target extends T.RenderTarget { constructor(w, h, o = {}) { super(w, h, { ...o, colorSpace: T.NoColorSpace }); Object.defineProperty(this.texture, 'internalFormat', { get: () => null, set() {} }); Object.defineProperty(this, 'isXRRenderTarget', { get: () => undefined, set(v) { this.asScreen = v; } }); } } // fx.js marks its copy of the screen this way; in WebGPU that name means a headset
Object.assign(T, { ShaderMaterial: GlMat, Points, WebGLRenderTarget: Target, WebGLRenderer: Gpu, Glsl, leaning });
})();

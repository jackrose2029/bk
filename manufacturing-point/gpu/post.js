// Produced by Jack Orville Rose Jr.
/* ===== Manufacturing Point — WebGPU post-processing =====
   In WebGPU mode the import map sends every "three/addons/postprocessing/*.js" import here.
   It keeps the EffectComposer interface the game already calls (addPass, insertPass, setSize, render, dispose)
   and builds one node graph for Three.js's WebGPU RenderPipeline instead:
     RenderPass -> scene pass (MSAA)      GTAOPass -> GTAO node on depth + view normals
     UnrealBloomPass -> bloom node        OutputPass -> tone mapping + sRGB
     ShaderPass -> the game's two colour-grade shaders, rewritten in TSL (anything else passes through)
   Pass objects keep their uniforms and settings, so code that sets bloom strength or grade uniforms works as before. */
import {RenderPipeline,Vector2} from 'three/webgpu';
import {pass,mrt,output,normalView,renderOutput,uniform,Fn,If,vec2,vec3,vec4,float,uv,dot,mix,smoothstep,abs,max,convertToTexture} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';

class Pass{constructor(){this.enabled=true;this.needsSwap=true;this.clear=false;this.renderToScreen=false;}setSize(){}dispose(){}}

export class RenderPass extends Pass{constructor(scene,camera){super();this.isRenderPass=true;this.scene=scene;this.camera=camera;}}
export class OutputPass extends Pass{constructor(){super();this.isOutputPass=true;}}

export class UnrealBloomPass extends Pass{
  constructor(res,strength=1,radius=0,threshold=0){super();this.isUnrealBloomPass=true;this.node=null;this._p={strength,radius,threshold};this.resolution=res?res.clone():new Vector2(256,256);}
  _bind(n){this.node=n;for(const k in this._p)n[k].value=this._p[k];}
  get strength(){return this._p.strength;}set strength(v){this._p.strength=v;if(this.node)this.node.strength.value=v;}
  get radius(){return this._p.radius;}set radius(v){this._p.radius=v;if(this.node)this.node.radius.value=v;}
  get threshold(){return this._p.threshold;}set threshold(v){this._p.threshold=v;if(this.node)this.node.threshold.value=v;}
  dispose(){if(this.node&&this.node.dispose)this.node.dispose();this.node=null;}
}

export class GTAOPass extends Pass{
  constructor(scene,camera){super();this.isGTAOPass=true;this.scene=scene;this.camera=camera;this.node=null;this._p={radius:.25,distanceExponent:1,thickness:1,scale:1};}
  updateGtaoMaterial(p){Object.assign(this._p,p||{});if(this.node)this._apply();}
  updatePdMaterial(){}
  _bind(n){this.node=n;this._apply();}
  _apply(){const n=this.node;for(const k of ['radius','distanceExponent','thickness','scale','distanceFallOff'])if(this._p[k]!==undefined&&n[k])n[k].value=this._p[k];}
  dispose(){if(this.node&&this.node.dispose)this.node.dispose();this.node=null;}
}

const cloneVal=v=>v&&v.clone?v.clone():v;
export class ShaderPass extends Pass{
  constructor(shader){super();this.isShaderPass=true;this.shader=shader||{};this.uniforms={};
    const su=this.shader.uniforms||{};for(const k in su)if(k!=='tDiffuse')this.uniforms[k]=uniform(cloneVal(su[k].value));
    const has=k=>k in this.uniforms;
    this.kind=has('tint')&&has('lift')&&has('sat')&&has('vig')?'grade':has('amt')&&Object.keys(this.uniforms).length===1?'kgrade':'copy';
    if(this.kind==='copy')console.warn('ShaderPass has no WebGPU version yet; it is skipped');
    this._rtt=null;}
  _node(inp){
    const U=this.uniforms;
    if(this.kind==='kgrade'){   // KP polish grade: a touch more saturation and contrast, warm tint, soft vignette
      return Fn(()=>{const c=vec4(inp);const col=c.rgb;const l=dot(col,vec3(.2126,.7152,.0722));
        const g=mix(vec3(l),col,1.08).sub(.5).mul(1.05).add(.5).mul(vec3(1.015,1,.985));
        const d=uv().sub(.5);const v=float(1).sub(dot(d,d).mul(.55));
        return vec4(mix(col,g.mul(v),U.amt),c.a);})();
    }
    if(this.kind==='grade'){    // lighting-mode grade: saturation, contrast, tint, lift, vignette, tilt-shift blur
      const t=convertToTexture(inp);this._rtt=t;
      return Fn(()=>{const vUv=uv();const c=vec4(inp);const col=c.rgb.toVar();
        If(U.tilt.greaterThan(.001),()=>{
          const b=smoothstep(.12,.5,abs(float(1).sub(vUv.y).sub(U.focus))).mul(U.tilt);   // WebGPU's uv runs top to bottom
          const acc=col.toVar();
          for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++){if(i===0&&j===0)continue;
            acc.addAssign(t.sample(vUv.add(vec2(U.px.x.mul(i),U.px.y.mul(j*2)).mul(b).mul(5))).rgb);}
          col.assign(acc.div(21));});
        const l=dot(col,vec3(.2126,.7152,.0722));
        col.assign(mix(vec3(l),col,U.sat));col.assign(col.sub(.5).mul(U.con).add(.5));col.assign(col.mul(U.tint).add(U.lift.mul(float(1).sub(l))));
        const d=uv().sub(.5);col.mulAssign(float(1).sub(dot(d,d).mul(U.vig)));
        return vec4(max(col,vec3(0)),c.a);})();
    }
    return inp;
  }
  _frame(){if(this._rtt)this._rtt.autoUpdate=this.uniforms.tilt.value>.001;}   // the blur copy is made only while tilt-shift is on
}

export class EffectComposer{
  constructor(renderer,renderTarget){this.renderer=renderer;this.passes=[];this.samples=renderTarget&&renderTarget.samples||0;
    if(renderTarget&&renderTarget.dispose)renderTarget.dispose();this._pp=null;this._dirty=true;this._nodes=[];this.isWebGPUComposer=true;}
  addPass(p){this.passes.push(p);this._dirty=true;}
  insertPass(p,i){this.passes.splice(i,0,p);this._dirty=true;}
  removePass(p){const i=this.passes.indexOf(p);if(i>=0){this.passes.splice(i,1);this._dirty=true;}}
  setSize(){}setPixelRatio(){}
  _build(){
    this._free();const r=this.renderer;const on=this.passes.filter(p=>p.enabled!==false);
    const rp=on.find(p=>p.isRenderPass);if(!rp)throw new Error('EffectComposer: no RenderPass');
    const aoP=on.find(p=>p.isGTAOPass);
    const sp=pass(rp.scene,rp.camera,{samples:aoP?0:Math.min(4,this.samples)});this._nodes.push(sp);
    let col;
    if(aoP){sp.setMRT(mrt({output,normal:normalView}));const base=sp.getTextureNode('output');
      const a=ao(sp.getTextureNode('depth'),sp.getTextureNode('normal'),rp.camera);aoP._bind(a);this._nodes.push(a);
      col=vec4(base.rgb.mul(a.getTextureNode().r),base.a);}
    else col=sp;
    let toned=false;
    for(const p of on){
      if(p.isUnrealBloomPass){const b=bloom(col);p._bind(b);this._nodes.push(b);col=col.add(b);}
      else if(p.isOutputPass){col=renderOutput(col,r.toneMapping,r.outputColorSpace);toned=true;}
      else if(p.isShaderPass){col=p._node(col);}
    }
    if(!toned)col=renderOutput(col,r.toneMapping,r.outputColorSpace);
    const pp=new RenderPipeline(r);pp.outputColorTransform=false;pp.outputNode=col;this._pp=pp;this._dirty=false;
  }
  render(){
    if(this._dirty)this._build();
    for(const p of this.passes)if(p._frame)p._frame();
    this._pp.render();
  }
  _free(){for(const n of this._nodes)try{n.dispose&&n.dispose();}catch(e){}this._nodes=[];for(const p of this.passes)if(p._rtt){try{p._rtt.dispose&&p._rtt.dispose();}catch(e){}p._rtt=null;}this._pp=null;}
  dispose(){this._free();this.passes.forEach(p=>{if(p.isUnrealBloomPass||p.isGTAOPass)p.node=null;});}
}

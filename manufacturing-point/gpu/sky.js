// Produced by Jack Orville Rose Jr.
/* ===== Manufacturing Point — WebGPU sky =====
   In WebGPU mode "three/addons/objects/Sky.js" points here. Three.js's node-based SkyMesh draws the same
   Preetham sky; its settings are exposed as sky.material.uniforms so the game's day/night code keeps working. */
import {SkyMesh} from 'three/addons/objects/SkyMesh.js';
export class Sky extends SkyMesh{
  constructor(){super();
    this.material.uniforms={turbidity:this.turbidity,rayleigh:this.rayleigh,mieCoefficient:this.mieCoefficient,
      mieDirectionalG:this.mieDirectionalG,sunPosition:this.sunPosition,up:this.upUniform};}
}

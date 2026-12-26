import * as THREE from 'three';

// One shared heat field for the fire pit and the sculpted flame motifs.
// Both use the scene clock, including its reduced-motion setting.
const time={value:0};
export function setFireTime(t) { time.value=t; }
function turbulence() {
  const size=128, pixels=new Uint8Array(size*size*4);
  let seed=89735;
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
const noise=turbulence();

export function fireMaterial(tattoo=false,trails=false) {
  return new THREE.ShaderMaterial({
    name:tattoo?'tattoo-fire':'hearth-fire',vertexColors:tattoo,
    defines:trails?{FIRE_TRAILS:1}:tattoo?{}:{LOG_FIRE:1},
    transparent:true,depthWrite:false,side:THREE.FrontSide,fog:true,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uFlow:{value:noise},uTime:time},
    vertexShader:`
      uniform float uTime;
      #ifdef FIRE_TRAILS
        attribute float flameRise;
      #endif
      varying vec3 vFire;
      varying float vHeat;
      #ifdef LOG_FIRE
        varying float vRim;
      #endif
      varying vec3 vTint;
      #include <fog_pars_vertex>
      void main(){
        vec3 p=position;
        float h=clamp(p.y/1.94,0.0,1.0);
        #ifdef FIRE_TRAILS
          h=flameRise;
        #endif
        float seed=0.0;
        #ifdef USE_INSTANCING
          seed=instanceMatrix[3].x*13.1+instanceMatrix[3].z*7.4;
        #endif
        float lift=uTime*4.1+seed;
        float wave=sin(lift-h*6.8+position.z*3.1);
        float flutter=sin(1.83*lift-h*10.0+position.x*4.7);
        float sway=h*h;
        #ifdef FIRE_TRAILS
          p.x+=sway*(.048*wave+.033*flutter);
          p.z+=sway*.034*cos(lift*.81-h*5.0);
          p.y+=h*(.038*wave+.033*flutter);
        #else
          p.x+=sway*(.21*wave+.115*flutter)+h*.05*sin(lift*.45);
          p.z+=sway*(.14*cos(lift*.81-h*5.0)+.08*wave);
          p.y*=1.0+h*(.115*wave+.095*flutter);
          p.xz*=1.0+.09*sin(h*12.0-lift);
        #endif
        vFire=vec3(position.x+seed,position.y,position.z+seed*.39);
        vHeat=h;
        vTint=vec3(1.0);
        #ifdef USE_COLOR
          vTint=mix(vec3(1.0),color,.36);
        #endif
        vec4 at=vec4(p,1.0);
        #ifdef USE_INSTANCING
          at=instanceMatrix*at;
        #endif
        vec4 mvPosition=modelViewMatrix*at;
        #ifdef LOG_FIRE
          vec3 radial=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          vRim=abs(dot(radial,normalize(-mvPosition.xyz)));
        #endif
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D uFlow;
      uniform float uTime;
      varying vec3 vFire;
      varying float vHeat;
      #ifdef LOG_FIRE
        varying float vRim;
      #endif
      varying vec3 vTint;
      #include <fog_pars_fragment>
      void main(){
        vec2 uv=vec2(vFire.x+vFire.z*.59,vFire.y-uTime*.97);
        vec2 warp=texture2D(uFlow,uv*vec2(.042,.019)).rg-.5;
        float coarse=texture2D(uFlow,uv*vec2(.084,.029)+.017*warp).b;
        float fine=texture2D(uFlow,uv*vec2(.16,.063)+.023*warp).r;
        float flow=.65*coarse+.23*fine+.12*(warp.x+.5);
        float heat=clamp(1.00-vHeat*.94+(flow-.50)*.86,0.0,1.0);
        vec3 fire=mix(vec3(.67,.024,.002),vec3(2.4,.178,.005),smoothstep(.09,.57,heat));
        fire=mix(fire,vec3(3.6,.84,.052),smoothstep(.53,.83,heat));
        fire=mix(fire,vec3(4.8,2.5,.72),smoothstep(.83,1.0,heat));
        float alpha=smoothstep(.01,.42,heat)*(1.0-smoothstep(.75,1.0,vHeat))*.86;
        #ifdef FIRE_TRAILS
          fire=mix(vec3(.51,.014,.004),fire,.37+.23*flow);
        #endif
        #ifdef LOG_FIRE
          float fold=coarse-.62*fine+.29*warp.y;
          float pierce=smoothstep(.01,.24,fold+.125-.29*vHeat);
          float skin=smoothstep(.0,.73,vRim);
          float heart=(1.0-smoothstep(.15,.62,vHeat))*pierce;
          alpha*=mix(.23,1.,skin)*(.31+.61*pierce);
          fire*=vec3(1.47,.629,.31)+vec3(1.43,.47,.21)*heart;
          fire+=vec3(1.81,.318,.021)*(1.-skin);
        #endif
        gl_FragColor=vec4(fire*vTint,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}

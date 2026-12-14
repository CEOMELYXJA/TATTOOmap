import * as THREE from 'three';
import {stoneGeometry,stoneMaterial} from './forest-floor.js?v=1';

const cx=56,cz=30,rx=8,rz=4.4,waterLevel=1.625,tau=2*Math.PI;
const rim=a=>1+.018*Math.sin(5*a)+.014*Math.cos(7*a)+.008*Math.sin(13*a);

// Depress the ground mesh only. Keep navigation, animal paths and artwork
// anchors on their original gently sloping terrain.
export function basin(x,z,y){
  const r=Math.hypot((x-cx)/rx,(z-cz)/rz);
  return y-.36*(1-THREE.MathUtils.smoothstep(r,.88,1.42));
}
function rings(rows,cols,point){
  const p=[],uv=[],ix=[];
  for(let k=0;k<=rows;k++)for(let j=0;j<=cols;j++){
    const u=j/cols,v=k/rows;
    p.push(...point(u*tau,v));uv.push(u,v);
    if(k<rows&&j<cols){
      const i=k*(cols+1)+j,b=i+cols+1;
      ix.push(i,i+1,b,i+1,b+1,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();return g;
}
function water(scene,wind){
  const geometry=rings(23,88,(a,t)=>[Math.cos(a)*rx*rim(a)*t,0,Math.sin(a)*rz*rim(a)*t]);
  const material=new THREE.MeshStandardMaterial({
    color:0x255b57,roughness:.24,metalness:.08,transparent:true,opacity:.91,
    side:THREE.FrontSide,depthWrite:false
  });
  material.customProgramCacheKey=()=> 'garden-water-1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.poolTime=wind;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        uniform float poolTime;
        varying vec3 vLake;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vLake=vec3(position.xz,uv.y);
        float tide=sin(dot(position.xz,vec2(2.1,-1.6))+poolTime*.87);
        transformed.y+=.018*tide+.008*sin(position.x*4.7+position.z*2.3-poolTime*1.4);`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform float poolTime;
        varying vec3 vLake;
        vec2 wake(vec2 d,float phase){
          float r=length(d);
          float front=mod(phase,4.);
          float falloff=exp(-3.*abs(r-front))*(1.-smoothstep(1.4,3.64,front));
          return d/max(.09,r)*cos(23.*r-phase*23.)*falloff;
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 pond=vLake.xy;
        float t=poolTime;
        vec2 waves=vec2(cos(pond.x*3.82-pond.y*2.61+t),sin(pond.y*5.1+t*.69+pond.x));
        waves+=.34*vec2(sin(pond.y*14.+waves.x*2.+t),cos(pond.x*12.2-t*.78));
        vec2 rings=wake(pond-vec2(3.81,-1.14),t*.55+2.12)+wake(pond+vec2(4.61,-1.21),t*.69);
        vec2 smallWaves=vec2(sin(26.3*pond.y+waves.x*3.3+1.62*t+3.7*pond.x),
          cos(19.2*pond.x+12.7*pond.y+waves.y*3.12-1.36*t));
        float closeView=1.-smoothstep(6.,14.,length(vViewPosition));
        vec2 slope=.052*waves+.149*rings+.019*smallWaves*closeView;
        float shoreLine=smoothstep(.68,.994,vLake.z);
        diffuseColor.rgb=mix(vec3(.011,.071,.083),vec3(.082,.222,.148),shoreLine);
        diffuseColor.rgb+=vec3(.007,.022,.018)*waves.y;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=normalize(normal+viewMatrix[0].xyz*slope.x+viewMatrix[2].xyz*slope.y);`)
      .replace('#include <opaque_fragment>',`
        vec3 eyeDir=normalize(vViewPosition);
        float glide=pow(1.-max(0.,dot(eyeDir,normal)),3.);
        float glimmer=pow(max(0.,dot(normal,normalize(eyeDir+vec3(.06,.43,-.09)))),26.);
        vec3 sky=mix(vec3(.048,.162,.191),vec3(.38,.57,.46),glide);
        outgoingLight=mix(outgoingLight,sky,.25+.52*glide);
        vec3 reflected=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
        float gaps=sin(15.*reflected.x+2.*waves.x)+cos(11.*reflected.z+2.*waves.y);
        float crown=smoothstep(-.83,.79,gaps)*(1.-smoothstep(.12,.52,reflected.y));
        outgoingLight*=1.-vec3(.43,.28,.39)*crown;
        float sparkle=smoothstep(1.45,1.97,waves.y+.62*smallWaves.x+.32*smallWaves.y);
        float wakeLight=pow(clamp(length(rings),0.,1.),2.);
        outgoingLight+=vec3(.86,.84,.62)*(.21*glimmer+.28*wakeLight+.54*closeView*sparkle);
        #include <opaque_fragment>`);
  };
  const pool=new THREE.Mesh(geometry,material);pool.position.set(cx,waterLevel,cz);
  scene.add(pool);
}
function bank(scene,terrain,shade){
  // A continuous asymmetric bank hides the cut edge at low viewing angles.
  const geometry=rings(6,88,(a,t)=>{
    const r=rim(a)*(.957+t*.266);
    const dx=Math.cos(a)*rx*r,dz=Math.sin(a)*rz*r;
    const h=terrain(cx+dx,cz+dz)-waterLevel;
    const crown=.11+.038*Math.sin(a*14)+.013*Math.cos(a*23);
    let y;
    if(t<.33)y=THREE.MathUtils.lerp(-.139,crown,Math.min(1,t*3.03));
    else y=THREE.MathUtils.lerp(crown,h-.41,(t-.33)/.67);
    return [dx,y,dz];
  });
  const mat=new THREE.MeshStandardMaterial({color:0x576537,roughness:.98,side:THREE.DoubleSide});
  shade.bind(mat);
  const edge=new THREE.Mesh(geometry,mat);edge.position.set(cx,waterLevel,cz);scene.add(edge);
}

// Slightly cupped, notched pads. Raised radial veins share one indexed mesh.
function pad(){
  const arc=(a,r)=>{
    const angle=a*.935+.19;
    const w=.88+.033*Math.cos(5*angle)+.026*Math.sin(9*angle);
    const x=r*w*Math.cos(angle)-.146*r,z=r*.83*Math.sin(angle);
    return [x,.015+.119*r*r+.032*r*Math.sin(4*angle),z];
  };
  const g=rings(7,50,arc),uv=g.attributes.uv,colors=[];
  const tone=new THREE.Color();
  for(let i=0;i<uv.count;i++){
    const a=uv.getX(i)*tau,r=uv.getY(i);
    tone.set('#235842').lerp(new THREE.Color('#7b984d'),r*.88)
      .multiplyScalar(.892+.21*Math.cos(10*a)+.078*Math.cos(21*a+3*r));
    colors.push(tone.r,tone.g,tone.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return g;
}
export function gardenPond({scene,terrain,placeInstanced,shade,wind,random}){
  water(scene,wind);bank(scene,terrain,shade);
  const rocks=[],pads=[],reeds=[];
  for(let i=0;i<93;i++){
    const a=i*tau/93+random()*.034;
    const r=rim(a)*(.99+.085*random());
    const x=cx+Math.cos(a)*rx*r,z=cz+Math.sin(a)*rz*r;
    const s=.117+.389*random()**1.5;
    rocks.push({x,z,y:waterLevel-.037,sx:s*1.29,sy:s*.68,sz:s*.816,rot:-a+.38});
    if((Math.cos(a*3.1)+Math.sin(7*a))>.35){
      reeds.push({x,z,y:waterLevel-.021,sx:.64,sy:.54+random()*.55,sz:.65,rot:random()*tau});
    }
  }
  // Leave the space below the existing rose and outstretched hands open.
  for(const [dx,dz] of [[4.85,-1.14],[-5.42,1.03],[2.54,2.74],[-2.66,-2.9]]){
    for(let i=0;i<11;i++){
      const a=i*2.40,r=.37*Math.sqrt(i),s=.16+random()*.28;
      const x=dx+Math.cos(a)*r,z=dz+Math.sin(a)*r*.65;
      if(Math.hypot(x/rx,z/rz)>.925)continue;
      pads.push({x:cx+x,z:cz+z,y:waterLevel+.021+random()*.018,sx:s,sz:s,sy:s,rot:a});
    }
  }
  const stones=stoneMaterial(0x827969,'bank');
  shade.bind(stones,true);
  placeInstanced(stoneGeometry(2),stones,rocks.length,i=>rocks[i]);
  const leaf=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.49});
  leaf.onBeforeCompile=shader=>{
    shader.uniforms.leafTime=wind;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float leafTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.y+=.029*sin(leafTime*.87+dot(instanceMatrix[3].xz,vec2(2.1,-1.6))+.52*position.x);`);
  };
  placeInstanced(pad(),leaf,pads.length,i=>pads[i]);
  return reeds;
}

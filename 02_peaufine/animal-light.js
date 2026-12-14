import * as THREE from 'three';

// Fine tapered guard hairs over the existing cashmere undercoat, plus a
// radial iris. Texture coordinates are attached to the rest pose, so a
// skinned animal can turn or stretch without swimming through the pattern.
let furAtlas,irisAtlas;
function atlas(name,data,size){
  const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  map.name=name;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function groom(){
  const n=256,h=new Float32Array(n*n),rgba=new Uint8Array(n*n*4);
  let seed=923748;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const index=(x,y)=>((y+n)%n)*n+(x+n)%n;
  for(let i=0;i<3900;i++){
    const x=random()*n,y=random()*n,length=8+random()**2*48;
    const bend=.22*Math.sin(x*.049)+.17*Math.cos(y*.07363)+(random()-.5)*.32;
    const tone=.32+random()*.68;
    for(let k=0;k<length;k++){
      const t=k/length,u=x+k*(bend+.07*t),left=Math.floor(u),v=Math.floor(y+k);
      const value=tone*(1-t*t)*(.58+.42*Math.sin(t*Math.PI));
      h[index(left,v)]+=value*(1-(u-left));
      h[index(left+1,v)]+=value*(u-left);
    }
  }
  const byte=v=>Math.round(Math.min(1,Math.max(0,v))*255);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=index(x,y),slope=h[index(x-1,y)]-h[index(x+1,y)];
    rgba[4*i]=byte(.19+.44*h[i]);
    rgba[4*i+1]=byte(.50+.41*slope);
    rgba[4*i+2]=byte(.35+.20*Math.cos(x*.098+y*.02454)+.23*h[i]);
    rgba[4*i+3]=255;
  }
  return atlas('guard-hairs',rgba,n);
}

function iris(){
  const n=192,rgba=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=2*(i+.5)/n-1,y=2*(j+.5)/n-1;
    const r=Math.hypot(x,y),a=Math.atan2(y,x)+.025*Math.sin(r*11+x*4);
    const fibres=.45*Math.sin(47*a+2*Math.sin(5*a+r))+.30*Math.cos(74*a+r*9)+.25*Math.sin(23*a-r*17);
    const band=Math.exp(-((r-.59)**2)*150);
    const k=4*(j*n+i);
    rgba[k]=128+Math.round(111*fibres);
    rgba[k+1]=Math.round(255*band);
    rgba[k+2]=Math.round(255*THREE.MathUtils.smoothstep(r,.78,.99));
    rgba[k+3]=255;
  }
  return atlas('iris-fibres',rgba,n);
}

function coatShader(shader,geometry,local,shaggy){
  furAtlas??=groom();
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const height=geometry.boundingBox.max.y-geometry.boundingBox.min.y;
  shader.uniforms.guardHairs={value:furAtlas};
  shader.uniforms.groomScale={value:local?1.05:(shaggy?1.35:2.15)/Math.max(.01,height)};
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>',`#include <common>
      varying vec3 vCoat;
      uniform float groomScale;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      vCoat=${local?'position.zyx':'position.xyz'}*groomScale;`);
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
      varying vec3 vCoat;
      uniform sampler2D guardHairs;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      // Two oblique comb directions meet along the flanks.
      vec2 comb=vec2(vCoat.y+.40*vCoat.x-.20*vCoat.z,vCoat.z+.33*vCoat.y);
      comb+=.036*sin(comb.yx*6.28+vCoat.x*4.0);
      vec3 locks=texture2D(guardHairs,comb).rgb;
      float down=texture2D(guardHairs,vec2(vCoat.x+.35*vCoat.y,vCoat.z-.33*vCoat.y)*1.71).r;
      float hair=(locks.r-.47)*.60+(down-.47)*.48;
      diffuseColor.rgb*=1.0+hair*.58;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.24*hair,.44,.95);`)
    .replace('#include <opaque_fragment>',`
      vec3 coatView=normalize(vViewPosition);
      float fringe=1.0-clamp(dot(normal,coatView),0.0,1.0);
      float nap=(.55+.55*locks.b+.30*locks.g)*fringe*fringe;
      outgoingLight+=(.018+.26*diffuseColor.rgb)*nap;
      #include <opaque_fragment>`);
}

function eyeShader(shader,geometry){
  irisAtlas??=iris();
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const radius=Math.max(.0001,(max.y-min.y)*.5);
  shader.uniforms.irisFibres={value:irisAtlas};
  shader.uniforms.eyeOrigin={value:new THREE.Vector3(max.x-radius,(max.y+min.y)*.5,1/radius)};
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>',`#include <common>
      uniform vec3 eyeOrigin;
      varying vec2 vIris;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      vIris=(position.xy-vec2(sign(position.x)*eyeOrigin.x,eyeOrigin.y))*eyeOrigin.z;`);
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
      uniform sampler2D irisFibres;
      varying vec2 vIris;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 detail=texture2D(irisFibres,clamp(.5+vIris*.50,.004,.996)).rgb;
      float ring=smoothstep(.28,.51,length(vIris))*(1.0-detail.b);
      diffuseColor.rgb*=1.0+ring*((detail.r-.5)*.88+.30*detail.g-.22*vIris.y)-.32*detail.b;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=.12;`)
    .replace('#include <opaque_fragment>',`
      vec3 viewRay=normalize(vViewPosition);
      float eyeRim=1.0-clamp(dot(viewRay,normal),0.0,1.0);
      vec3 reflected=reflect(-viewRay,normal);
      float sky=max(0.0,dot(reflected,normalize(vec3(-.42,.60,.68))));
      float catchLight=pow(sky,54.0)*.86+pow(sky,11.0)*.085;
      float pool=pow(max(0.0,dot(reflected,normalize(vec3(.48,-.49,.76)))),24.0);
      outgoingLight+=vec3(.84,.94,1.0)*(catchLight+.12*pool+.08*eyeRim*eyeRim);
      #include <opaque_fragment>`);
}

// Protect whiskers, pads and noses from the textile finish. Keep the original
// pigments and maps, including the monochrome portrait and the white tiger.
export function animalFinish(base,geometry){
  const fur=base.name==='Fur'||base.name==='tattoo-fur';
  const eye=/^Eye_/.test(base.name);
  if(!eye&&!fur)return;
  const previous=base.onBeforeCompile,oldKey=base.customProgramCacheKey();
  const local=base.name==='tattoo-fur';
  const shaggy=geometry.attributes.position.count>65000;
  base.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    if(eye)eyeShader(shader,geometry);
    else coatShader(shader,geometry,local,shaggy);
  };
  base.customProgramCacheKey=()=>oldKey+(eye?'-iris1':local?'-local-fur1':'-rig-fur1');
}

// A fine, tapered silhouette on the rigged cats and dogs. Every root uses
// a real vertex and its exact four bone weights. No second rig or mixer.
const coats=new WeakMap();
function makeLocks(g,shortCoat){
  const {position,normal,skinIndex,skinWeight,uv,color}=g.attributes;
  const long=position.count>65000;
  const count=long?2650:shortCoat?900:1650;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox,height=max.y-min.y;
  const p=[],n=[],u=[],j=[],weights=[],tint=[],idx=[];
  const point=new THREE.Vector3(),out=new THREE.Vector3(),comb=new THREE.Vector3();
  const flank=new THREE.Vector3(),v=new THREE.Vector3();
  let seed=37151;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const chosen=new Set();
  for(let k=0;k<count*4&&chosen.size<count;k++){
    const i=Math.floor(rand()*position.count);
    if(chosen.has(i))continue;
    point.fromBufferAttribute(position,i);
    const y=(point.y-min.y)/height,z=(point.z-max.z)/height;
    if(y<.19||z>-.14||(z>-.25&&y>.59&&Math.abs(point.x)<height*.092))continue;
    out.fromBufferAttribute(normal,i).normalize();
    comb.set(point.x*.24/height,-.26-(1-y)*.94,-.74-rand()*.24);
    comb.addScaledVector(out,-comb.dot(out));
    if(comb.lengthSq()<.06)continue;
    comb.normalize();
    flank.crossVectors(out,comb).normalize();
    comb.addScaledVector(flank,(rand()-.5)*.53);
    chosen.add(i);
    const r=height*(long?.056:shortCoat?.016:.027)*(.54+rand()*.62)*(.6+.50*y);
    const width=r*(.051+rand()*.056),base=p.length/3;
    const tone=.88+rand()*.21,lean=(rand()-.5)*.32;
    const vertex=(t,side,lift)=>{
      v.copy(point).addScaledVector(comb,r*t).addScaledVector(out,lift*r)
        .addScaledVector(flank,width*side+r*lean*t*t);
      p.push(v.x,v.y,v.z);
      v.copy(out).addScaledVector(flank,side*.22).addScaledVector(comb,.12*t).normalize();
      n.push(v.x,v.y,v.z);
      u.push(uv.getX(i),uv.getY(i));
      const gain=tone*(.75+.52*t);
      tint.push(color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain);
      j.push(skinIndex.getX(i),skinIndex.getY(i),skinIndex.getZ(i),skinIndex.getW(i));
      weights.push(skinWeight.getX(i),skinWeight.getY(i),skinWeight.getZ(i),skinWeight.getW(i));
    };
    vertex(0,-1,-.045);vertex(0,1,-.045);
    vertex(.45,-.60,.21);vertex(.45,.60,.21);vertex(1,0,.27);
    idx.push(base,base+1,base+2, base+1,base+3,base+2, base+2,base+3,base+4);
  }
  const locks=new THREE.BufferGeometry();
  for(const [key,values,size] of [['position',p,3],['normal',n,3],['color',tint,3],['uv',u,2],['skinWeight',weights,4]])
    locks.setAttribute(key,new THREE.Float32BufferAttribute(values,size));
  locks.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(j,4));
  locks.setIndex(idx);
  locks.computeBoundingSphere();
  return locks;
}

export function dressCoat(mesh,code){
  if(!mesh.isSkinnedMesh||mesh.material?.name!=='Fur'||mesh.userData.hasCoat)return;
  const g=mesh.geometry;
  if(!g.attributes.skinWeight||!g.attributes.skinIndex||!g.attributes.uv||!g.attributes.color||!g.attributes.normal)return;
  if(!coats.has(g))coats.set(g,makeLocks(g,code==='pug'));
  const geom=coats.get(g);
  if(!geom.attributes.position.count)return;
  const locks=new THREE.SkinnedMesh(geom,mesh.material);
  locks.name='Guard hairs';
  locks.bindMode=mesh.bindMode;
  locks.bind(mesh.skeleton,mesh.bindMatrix);
  locks.frustumCulled=mesh.frustumCulled;
  locks.userData.hasCoat=true;
  mesh.userData.hasCoat=true;
  mesh.add(locks);
}

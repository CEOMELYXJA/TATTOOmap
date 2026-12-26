import * as THREE from 'three';

// Two small fields for the large mammals. The axial field follows each
// shaped lock from root to tip. The radial field follows the curved eye.
let filamentField,irisField,glass;
const coats=new WeakMap(),tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x)),byte=x=>Math.round(255*clamp(x));
function atlas(name,rgba,n,repeat){
  const t=new THREE.DataTexture(rgba,n,n);
  t.name=name;
  if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;t.magFilter=THREE.LinearFilter;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;
  return t;
}

function filaments(){
  const n=256,mask=n-1,field=new Float32Array(n*n),pixels=new Uint8Array(4*n*n);
  let seed=821702;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<1037;i++){
    const x=random()*n,y=random()*n,span=24+random()**2*158;
    const arch=random()*9-4.5,tilt=random()*7-3.5;
    const luma=(.34+random()*.89)*(i%4?-1:1.7);
    for(let j=0;j<span;j++){
      const t=j/span,v=(Math.floor(y)+j)&mask;
      const u=x+2.63*Math.sin(tau*(v/n+.137))+.86*Math.sin(3*tau*v/n+x*.098)+arch*t*(1-t)*4+tilt*t;
      const k=Math.floor(u),w=u-k,h=luma*Math.sin(Math.PI*t)**.78;
      field[v*n+(k&mask)]+=h*(1-w);
      field[v*n+((k+1)&mask)]+=h*w;
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const j=n*y+x;
    const relief=field[j],dx=field[n*y+((x-1)&mask)]-field[n*y+((x+1)&mask)];
    const dy=field[n*((y-1)&mask)+x]-field[n*((y+1)&mask)+x];
    const group=Math.sin(8*tau*x/n+.76*Math.sin(tau*y/n));
    pixels[4*j]=byte(.559+.185*relief+.069*group);
    pixels[4*j+1]=byte(.5+.19*dx);
    pixels[4*j+2]=byte(.5+.39*dy);
    pixels[4*j+3]=byte(.473+.166*relief+.165*group);
  }
  return atlas('Combed guard hairs',pixels,n,true);
}

function iris(){
  const n=192,out=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=2*(x+.5)/n-1,v=2*(y+.5)/n-1;
    const r=Math.sqrt(u*u+v*v),a=Math.atan2(v,u),k=4*(y*n+x);
    const fold=.023*Math.sin(a*11+r*6)+.011*Math.cos(a*27+r*8);
    const grain=.48+.16*Math.sin(a*83+7*r+fold*47)+.19*Math.sin(a*41-4*r)+.13*Math.cos(107*a+23*r+.73);
    const collar=Math.exp(-(((r-.63-fold)/.046)**2));
    const ray=Math.sin(17*a+5*r+.61*Math.cos(a*7));
    out[k]=byte(.17+.56*grain+.22*collar+.082*ray);
    out[k+1]=byte(.25+.34*grain+.32*collar);
    out[k+2]=byte(.39+.24*ray+.18*grain);
    out[k+3]=byte(.5+fold*8.);
  }
  return atlas('Iris stroma',out,n,false);
}

// Closed patches of the glossy eye have rest-pose coordinates. Coordinates
// are zero elsewhere in the mesh, including the nose and nostril rims.
function eyeGlass(){
  const m=new THREE.MeshPhysicalMaterial({
    vertexColors:true,roughness:.218,clearcoat:.477,clearcoatRoughness:.156,
    side:THREE.DoubleSide,metalness:0
  });
  m.name='Wild eyes';
  m.customProgramCacheKey=()=> 'wild-iris-1';
  m.onBeforeCompile=shader=>{
    shader.uniforms.stroma={value:irisField??=iris()};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec3 eyeDisc;\nvarying vec3 vDisc;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvDisc=eyeDisc;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D stroma;\nvarying vec3 vDisc;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 eyeUV=vDisc.xy;
        vec4 irisGrain=texture2D(stroma,eyeUV*.5+.5);
        float lens=step(.01,vDisc.z);
        float irisRadius=length(eyeUV);
        float irisAA=clamp(fwidth(irisRadius)*.63,.012,.29);
        float pupil=smoothstep(vDisc.z-irisAA,vDisc.z+irisAA,irisRadius);
        float limbus=1.-smoothstep(.811,1.031,irisRadius+.028*(irisGrain.a-.5));
        vec3 fibreColour=diffuseColor.rgb*vec3(.495+irisGrain.r,.50+irisGrain.g,.677+irisGrain.b);
        float underLid=1.-smoothstep(-.42,.94,eyeUV.y);
        vec3 fundus=mix(vec3(.006,.004,.005),fibreColour*(.55+.85*underLid),limbus*pupil);
        vec3 night=vec3(.003,.002,.004)+vec3(.018,.014,.011)*smoothstep(1.,1.85,irisRadius);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(fundus,night,smoothstep(.91,1.39,irisRadius)),lens);
        totalEmissiveRadiance+=lens*(.13*diffuseColor.rgb+.157*fibreColour*pupil*limbus*underLid);
      `)
      .replace('#include <opaque_fragment>',`
        vec2 mirror=eyeUV-vec2(.07,-.04)*normal.xy;
        float windowA=length((mirror-vec2(-.317,.34))*vec2(.94,1.21));
        float windowB=length(mirror-vec2(.342,-.28));
        float glint=1.-smoothstep(.115,.169+irisAA*.29,windowA);
        glint+=.71*(1.-smoothstep(.043,.082+irisAA*.18,windowB));
        float skyShine=smoothstep(-.05,.56,eyeUV.y)*(1.-smoothstep(.61,1.12,irisRadius));
        outgoingLight+=lens*(vec3(.109,.174,.21)*skyShine+vec3(1.59,1.51,1.32)*glint);
        #include <opaque_fragment>`);
  };
  return m;
}

export function wildFinish(base,geometry){
  if(geometry.attributes.eyeDisc)return glass??=eyeGlass();
  if(!geometry.attributes.guardFlow||!base?.isMeshStandardMaterial)return base;
  if(coats.has(base))return coats.get(base);
  const m=base.clone(),key=base.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-wild-fibre-1';
  m.onBeforeCompile=function(shader,renderer){
    base.onBeforeCompile.call(this,shader,renderer);
    shader.uniforms.guardField={value:filamentField??=filaments()};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec3 guardFlow;\nvarying vec3 vGuard;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvGuard=guardFlow;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vGuard;\nuniform sampler2D guardField;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 wildNap=(texture2D(guardField,vGuard.xy)-.5)*vGuard.z;
        diffuseColor.rgb*=1.+1.34*wildNap.r;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.14*vGuard.z-.272*wildNap.a,.39,.99);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 tuftDx=dFdx(vViewPosition),tuftDy=dFdy(vViewPosition);
        vec2 curlDx=dFdx(vGuard.xy),curlDy=dFdy(vGuard.xy);
        vec3 crossNap=tuftDx*curlDy.y-tuftDy*curlDx.y;
        vec3 alongNap=tuftDy*curlDx.x-tuftDx*curlDy.x;
        float normNap=inversesqrt(max(1e-14,max(dot(crossNap,crossNap),dot(alongNap,alongNap))));
        normal=normalize(normal+.39*normNap*(crossNap*wildNap.g+alongNap*wildNap.b));`)
      .replace('#include <opaque_fragment>',`
        float velvetEdge=1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.);
        float velvetLight=.017+.128*velvetEdge*velvetEdge;
        outgoingLight+=vGuard.z*velvetLight*(.47+1.34*wildNap.a)*sqrt(max(diffuseColor.rgb,vec3(.001)));
        #include <opaque_fragment>`);
  };
  coats.set(base,m);
  return m;
}

// One continuous convex surface per eye. The pupil and the subtle limbal
// ring are part of that surface and remain in place as the upper lid lowers.
export function cornea(b,side,point,tint,pupil,reverse=false){
  const rows=18,cols=32,positions=[],data=[],faces=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,y,z,u,v]=point((i/cols*2-1)*.999,j/rows*2-1);
    positions.push(x,y,z);
    data.push(u*side,v,pupil);
    if(i===cols||j===rows)continue;
    const a=j*(cols+1)+i,k=a+cols+1;
    if(reverse)faces.push(a,a+1,k,k,a+1,k+1);
    else faces.push(a,k,a+1,k,k+1,a+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(faces);g.computeVertexNormals();g.userData.constantTint=true;
  b.add(g,[0,0,0],[1,1,1],tint);
  b.spans[b.spans.length-1].iris=data;
}

// Arched locks with concave margins. A narrow tip and a curved ridge
// produce a soft silhouette without a transparent shell or an extra draw.
export class Brush{
  constructor(){
    this.p=[];this.n=[];this.c=[];this.ix=[];this.uv=[];this.rank=[];
    this.at=new THREE.Vector3();this.left=this.at.clone();this.d=this.at.clone();
    this.direction=this.at.clone();this.out=this.at.clone();
  }
  add(root,bend,tip,n,width,color,steps=3,level=0,depth=.312){
    const base=this.p.length/3,{at,left,d,direction,out}=this;
    const shift=.146+.68*(base*.618034%1),run=.04+.27*(base*.13567%1);
    const span=Math.min(.218,.066+width*1.83);
    for(let i=0;i<=steps;i++){
      const t=i/steps,h=1-t,halfWidth=width*(.62+.76*Math.sin(Math.PI*t))*h**.64;
      at.copy(root).multiplyScalar(h*h).addScaledVector(bend,2*h*t).addScaledVector(tip,t*t);
      direction.copy(bend).sub(root).multiplyScalar(h).addScaledVector(d.copy(tip).sub(bend),t).normalize();
      left.crossVectors(n,direction);
      if(left.lengthSq()<.00001)left.set(-direction.y,direction.x,0);
      left.normalize();
      const end=i===steps;
      for(let j=end?0:-1;j<=(end?0:1);j++){
        const v=this.p.length/3;
        d.copy(at).addScaledVector(left,j*halfWidth).addScaledVector(n,j===0?halfWidth*depth:0);
        out.copy(n).addScaledVector(left,j*depth*.84).addScaledVector(direction,.11*t).normalize();
        this.p.push(d.x,d.y,d.z);this.n.push(out.x,out.y,out.z);
        const tone=(.66+.48*t+.14*Math.sin(t*3.14))*(j===0?1.11:.873);
        this.c.push(color.r*tone,color.g*tone,color.b*tone);
        this.uv.push(shift+span*j,run+.668*t,1);
        this.rank.push(level);
        if(!i)continue;
        if(end)this.ix.push(v-3,v,v-2,v-2,v,v-1);
        else if(j>-1)this.ix.push(v-4,v-1,v-3,v-3,v-1,v);
      }
    }
  }
  finish(b){
    if(!this.p.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setIndex(this.ix);g.userData.constantTint=true;
    const offset=b.colors.length;
    b.add(g,[0,0,0],[1,1,1],0xffffff);
    for(let i=0;i<this.c.length;i++)b.colors[offset+i]=this.c[i];
    b.spans[b.spans.length-1].guard={uv:this.uv,rank:this.rank};
  }
}

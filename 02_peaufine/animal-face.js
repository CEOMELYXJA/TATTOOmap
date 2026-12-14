import * as THREE from 'three';

// Fit the existing Head binding instead of parenting props to the scene.
// Original geometry stays on the shared GLB template for other uses.
const fitted=new WeakMap();
const tau=2*Math.PI;
const clamp=THREE.MathUtils.clamp;
const color=new THREE.Color();
class Surface{
  constructor(){
    this.p=[];this.c=[];this.ix=[];
  }
  grid(rows,cols,point){
    const offset=this.p.length/3;
    for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
      const [x,y,z,paint,gain=1]=point(r/rows,c/cols);
      this.p.push(x,y,z);
      color.set(paint).multiplyScalar(gain);
      this.c.push(color.r,color.g,color.b);
      if(c<cols&&r<rows){
        const i=offset+r*(cols+1)+c,j=i+cols+1;
        this.ix.push(i,i+1,j,j,i+1,j+1);
      }
    }
  }
  curve(fn,radius,paint,steps=14,sides=7){
    const tangent=new THREE.Vector3(),across=new THREE.Vector3(),up=new THREE.Vector3();
    const forward=new THREE.Vector3(0,0,1);
    this.grid(steps,sides,(t,f)=>{
      const a=f*tau,p=fn(t);
      tangent.fromArray(fn(Math.min(1,t+.001))).sub(new THREE.Vector3(...fn(Math.max(0,t-.001)))).normalize();
      across.crossVectors(forward,tangent).normalize();
      up.crossVectors(tangent,across);
      const v=new THREE.Vector3(...p).addScaledVector(across,Math.cos(a)*radius(t)).addScaledVector(up,Math.sin(a)*radius(t));
      return [v.x,v.y,v.z,paint,.86+.14*Math.cos(a)];
    });
  }
  finish(bone){
    const g=new THREE.BufferGeometry(),count=this.p.length/3;
    const j=new Uint16Array(count*4),w=new Float32Array(count*4);
    for(let i=0;i<count;i++){j[i*4]=bone;w[i*4]=1;}
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(j,4));
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(w,4));
    g.setIndex(this.ix);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
}

function muzzle(g,bounds,name,blackwork){
  const {min,max}=bounds,r=max.x,h=max.y-min.y;
  const pug=name==='Nose'&&r>.017;
  const tone=blackwork?'#4b494a':name==='Nose_Rose'?'#9d6260':name==='Nose_Brown'?'#754749':'#373136';
  const rim=blackwork?'#675f62':name==='Nose_Rose'?'#ba8179':name==='Nose_Brown'?'#94605c':'#50454a';
  const dark='#16131a';
  // Curved top, broad alae, indented septum and a narrow lower lobe.
  function profile(t,a){
    const f=Math.sin((t-.5)*Math.PI),v=(f+1)*.5;
    const radius=Math.sqrt(Math.max(0,1-f*f));
    const x=Math.sin(a)*radius*(pug?1:.84+.33*f);
    const y=min.y+h*(v+.075*x*x*v-.048*Math.exp(-x*x*24)*v**4);
    const front=Math.max(0,Math.cos(a));
    const d=((Math.abs(x)-.49)/.22)**2+((v-.54)/.15)**2;
    const groove=.061*Math.exp(-x*x*150)*(1-v)+.17*Math.exp(-d*1.32);
    const z=max.z+r*(-.41+.59*Math.cos(a)*radius-groove*front);
    return [x*r,y,z,tone,(.61+.49*v)*(1-.42*Math.exp(-d))];
  }
  g.grid(26,52,(t,u)=>profile(t,u*tau));
  for(const side of [-1,1]){
    const socket=(a,d)=>{
      const u=.48+.207*d*Math.cos(a),v=.535+.125*d*Math.sin(a)+.23*(u-.48);
      const t=Math.asin(v*2-1)/Math.PI+.5;
      const f=2*v-1;
      const angle=Math.asin(clamp(u/(Math.sqrt(1-f*f)*(pug?1:.84+.33*f)),0,.99));
      const [x,y,z]=profile(t,angle);
      return [side*x,y,z+.014*r];
    };
    g.grid(6,24,(d,a)=>[...socket(tau*a,d),dark,.48+.55*d]);
    g.curve(t=>socket(t*Math.PI*1.27-.25,1.04),t=>r*(.007+.044*Math.sin(t*Math.PI)),rim);
  }
  const chin=[0,min.y+.011*h,max.z-.17*r];
  g.curve(t=>[0,chin[1]-t*.28*h,chin[2]+.09*r*t],t=>r*(.037-.017*t),dark,7);
  for(const s of [-1,1])g.curve(t=>[s*r*t*.88,chin[1]-(.28+.145*Math.sin(t*Math.PI))*h,chin[2]+r*(.09-.29*t*t)],
    t=>r*(.028-.024*t),dark);
}

function whiskers(g,bounds){
  const {min,max}=bounds,w=max.x,h=max.y-min.y;
  for(const s of [-1,1])for(let k=0;k<8;k++){
    const row=k%4,high=1-row/3,offset=k<4?0:.096;
    const length=.78+.22*Math.sin(1.4+1.7*k)**2-offset*1.6;
    const root=.122+.033*row+offset;
    const path=t=>[
      s*w*(root+(length-root)*t),
      min.y+h*(.52+.32*high-offset+t*(high-.33)*.58-.32*t*t+.034*Math.sin(k*4)),
      min.z+(max.z-min.z)*(.45+.48*Math.sin(2.34*t+.2*k)-.25*t)
    ];
    g.curve(path,t=>w*(.0046*(1-t)**1.25+.00033),k%3?'#ada99e':'#e0d8c0',17,5);
  }
}

function hookedBill(original){
  const g=original.clone(),p=g.attributes.position,{min,max}=g.boundingBox;
  const dz=max.z-min.z,h=max.y-min.y;
  for(let i=0;i<p.count;i++){
    const t=(p.getZ(i)-min.z)/dz,v=(p.getY(i)-min.y)/h;
    p.setXYZ(i,p.getX(i)*1.12,p.getY(i)-h*.16*t**3,p.getZ(i)+dz*(.25+.27*t+.20*v));
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

export function fitFace(mesh,code,workId){
  if(!mesh.isSkinnedMesh||Array.isArray(mesh.material))return;
  const original=mesh.geometry,name=mesh.material.name;
  const bill=name==='Beak'&&code==='owl';
  const beard=name==='Whisker',nose=/^Nose($|_)/.test(name);
  if(!bill&&!beard&&!nose)return;
  if(!original.boundingBox)original.computeBoundingBox();
  const skin=original.attributes.skinIndex;
  if(!skin)return;
  const bone=skin.getX(0);
  if(!bill&&mesh.skeleton.bones[bone]?.name!=='Head')return;
  const neutral=workId==='wix-upload-2026-035';
  let fit=fitted.get(original);
  if(!fit){
    const surface=new Surface();
    if(nose)muzzle(surface,original.boundingBox,name,neutral);
    if(beard)whiskers(surface,original.boundingBox);
    const geometry=bill?hookedBill(original):surface.finish(bone);
    const material=new THREE.MeshStandardMaterial({color:bill?0x96714a:0xffffff,
      side:THREE.DoubleSide,vertexColors:!bill,roughness:nose?.41:bill?.37:.72});
    material.name=name;
    fit={geometry,material};
    fitted.set(original,fit);
  }
  mesh.geometry=fit.geometry;
  mesh.material=fit.material;
  mesh.boundingBox=null;
  mesh.boundingSphere=null;
}

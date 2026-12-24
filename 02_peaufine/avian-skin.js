import * as THREE from 'three';
import { Plumage } from './flight-plumage.js?v=1';

const tau=2*Math.PI,smooth=THREE.MathUtils.smoothstep;
const suits=new WeakMap(),refitted=new WeakMap();
const coarse=!!globalThis.matchMedia?.('(pointer: coarse)').matches;
const carbon=['#181a23','#222531','#393a47','#5f6570','#99a4ac'];
const ochre=['#272329','#423433','#78604c','#af9068','#e5cea1'];
const slate=['#1d1c21','#332f30','#564f4b','#968e83','#dbd3c4'];

// The source birds use a rigid Head bone for the eyes and bill but blend
// the face into the neck and chest. Keep the mask centred on the eyes
// during a dive. The nape retains its original distribution of weights.
function fitMask(base,bone,eye,species){
  if(refitted.has(base))return refitted.get(base);
  const {position:p,skinIndex:indices,skinWeight:weights}=base.attributes;
  const g=new THREE.BufferGeometry(),joints=new Uint16Array(p.count*4),values=new Float32Array(p.count*4);
  g.setIndex(base.index);
  for(const key of Object.keys(base.attributes))g.setAttribute(key,base.attributes[key]);
  const owl=species==='owl',r=eye.r,depth=eye.z-(owl?4.1:5.2)*r;
  for(let i=0;i<p.count;i++){
    let slot=-1,weakest=0;
    for(let k=0;k<4;k++){
      const j=4*i+k;
      joints[j]=indices.getComponent(i,k);values[j]=weights.getComponent(i,k);
      if(joints[j]===bone)slot=k;
      if(values[j]<values[4*i+weakest])weakest=k;
    }
    const dx=p.getX(i)/(eye.x*(owl?2.71:1.52));
    const dy=(p.getY(i)-eye.y)/(r*(owl?4.76:5.91));
    const lift=(1-smooth(Math.hypot(dx,dy),.68,1.23))*smooth(p.getZ(i),depth,eye.z-1.21*r);
    if(lift<.0001)continue;
    if(slot<0){
      slot=weakest;
      joints[i*4+slot]=bone;
    }
    for(let k=0;k<4;k++)values[4*i+k]*=1-lift;
    values[4*i+slot]+=lift;
  }
  g.setAttribute('skinIndex',new THREE.BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new THREE.BufferAttribute(values,4));
  g.boundingSphere=base.boundingSphere?.clone()||null;
  g.boundingBox=base.boundingBox?.clone()||null;
  refitted.set(base,g);return g;
}

class Jacket extends Plumage {
  constructor(head){
    super();this.head=head;this.joints=[];this.weights=[];
  }
  bind(attr,index){
    const end=this.positions.length/3;
    for(let j=this.joints.length/4;j<end;j++){
      if(!attr){
        this.joints.push(this.head,0,0,0);this.weights.push(1,0,0,0);
      }else for(let k=0;k<4;k++){
        this.joints.push(attr.skinIndex.getComponent(index,k));
        this.weights.push(attr.skinWeight.getComponent(index,k));
      }
    }
    while(this.flow.length<this.positions.length)this.flow.push(0,0,0);
  }
  // Small, swept body feathers. Most of the root is buried, and only the
  // long central crease and pointed tip stand proud of the plumage.
  covert(root,end,facing,base,tip,radius,spin){
    const axis=end.clone().sub(root),across=axis.clone().cross(facing).normalize();
    const p=root.clone(),shade=base.clone();
    this.rows(5,8,(t,u,a)=>{
      const x=Math.cos(a),y=-Math.sin(a),k=1-t;
      const w=radius*(.84+.68*Math.sin(t*Math.PI))*(.014+.98*k**.893);
      const z=w*(y*.143+.147*(1-Math.abs(x)))+.17*radius*Math.sin(Math.PI*t);
      p.copy(root).addScaledVector(axis,t).addScaledVector(across,w*x+spin*t*t).addScaledVector(facing,z);
      shade.copy(base).lerp(tip,.10+.481*t);
      this.point(p.x,p.y,p.z,shade,.804+.098*y+.147*t);
      this.flow.push(.5+.487*x,.037+.936*t,.67);
    });
  }
  geometry(){
    this.bind();
    const g=new THREE.BufferGeometry();
    for(const [name,data,itemSize] of [['position',this.positions,3],['color',this.colors,3],
      ['keratinFlow',this.flow,3],['skinWeight',this.weights,4]]){
      g.setAttribute(name,new THREE.Float32BufferAttribute(data,itemSize));
    }
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.joints,4));
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}

function facialDiscs(fan,eye){
  const {r,x,y,z}=eye;
  for(const s of [-1,1]){
    // A dark collar, a pale intermediate row and the longer cheek fringe.
    // Both discs stop at the central ridge, leaving the hook of the bill free.
    for(let ring=0;ring<3;ring++)for(let j=0;j<37;j++){
      const a=tau*(j+.52*ring)/37,dx=Math.cos(a),dy=Math.sin(a);
      const centre=(u,v,d)=>[s*(x+u*r),y+v*r,z+d*r];
      const f=.5+.5*Math.sin(j*13.19+ring*2.38);
      const inner=ring===0?1.82:ring===1?1.13:.894,outer=ring===0?3.27:ring===1?2.41:1.679;
      const u=Math.max(-1.65,dx*outer+.224),v=dy*outer-.248-(1-dy)*(.44+.138*f);
      if(dx<-.56&&ring===0)continue;
      const from=centre(dx*inner,dy*inner-.177,ring===0?.542:.719);
      const depth=1.19-.229*u-.075*u*u-.408*Math.max(v,0)-.089*Math.max(-v-1.89,0)+.112*f;
      const to=centre(u,v,depth+.089*ring);
      const light=ring===2?ochre[2]:ring===1||j%5?ochre[4]:ochre[3];
      fan.feather(from,to,r*(ring===0?.514:ring===1?.381:.283),[s*.262,0,1],
        ring===1?ochre[2]:ochre[0],light,.0018*s*Math.sin(a*5),.53);
    }
    for(let k=0;k<13;k++){
      const f=k/12;
      fan.feather([s*(.003+.007*f),y+.005+.007*f,z+.014-.001*f],
        [s*(.047+.018*f),y+.009+.033*f,z-.007-.044*f],.0059,
        [s*.38,.2,1],ochre[0],k%4?ochre[3]:ochre[4],s*.009,.52);
    }
    for(let j=0;j<8;j++){
      const f=j/7;
      fan.feather([s*(.022+.021*f),y+.024,.067-.018*f],
        [s*(.063-.019*f),y+.071+.023*f,.039+.022*f],.0079,[s*.47,.28,1],
        j%2?ochre[1]:ochre[0],j%3?ochre[3]:ochre[4],s*.005,.7,true);
    }
  }
}

function brow(fan,eye,raptor){
  const {r,x,y,z}=eye,p=raptor?slate:carbon;
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const f=j/11;
      fan.feather([s*(x-r*(.894+f*.535)),y+r*(.353+f*.615),z+r*(.39+f*.213)],
        [s*(x+r*(.99+.39*f)),y+r*(.82+1.621*f),z-r*(1.42+1.861*f)],
        r*.363,[s*.81,.39,.73],p[0],raptor?p[j%3?3:4]:p[2],s*r*.29,.32);
    }
    // Short bristles at the cere blend the bill back into the forehead.
    for(let j=0;j<13;j++){
      const f=(j+.3)/13;
      fan.feather([s*(x*.048+x*.44*f),y+r*.559,z+r*(raptor?1.71:2.02)],
        [s*(x*.092+x*.391*f),y-r*(.48+f*.49),z+r*(raptor?3.64-f:4.31-1.3*f)],
        .213*r,[s*.255,1,.67],p[0],p[1],s*.138*r);
    }
  }
}

// Scatter from the actual skin, not a reference sphere. Copy all four bone
// indices and weights of each root so the feathers follow head and breast.
function contour(fan,attr,head,eye,species){
  const {position:p,normal:n,skinIndex:joints}=attr;
  const a=new THREE.Vector3(),normal=a.clone(),flow=a.clone(),tip=a.clone();
  const used=new Set();
  let state=65879;
  const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const owl=species==='owl',eagle=species==='raptor',palette=owl?ochre:eagle?slate:carbon;
  const scale=eye.r*(owl?1:eagle?1.42:1.48),count=coarse?264:398;
  const base=new THREE.Color(),accent=new THREE.Color();
  for(let k=0;k<count*11&&used.size<count;k++){
    const j=Math.floor(p.count*rand());
    if(used.has(j))continue;
    const bone=joints.getX(j);
    if(bone<1||bone>head)continue;
    a.fromBufferAttribute(p,j);normal.fromBufferAttribute(n,j).normalize();
    const {x,y,z}=a;
    if(Math.abs(x)>eye.x*(owl?3.39:2.18))continue;
    if(z>eye.z-eye.r*1.14&&Math.abs(Math.abs(x)-eye.x)<eye.r*(owl?2.74:1.53)&&
        Math.abs(y-eye.y)<eye.r*(owl?3.84:1.719))continue;
    if(z>eye.z-2.28*eye.r&&Math.abs(x)<eye.x*.782&&y>eye.y-2.1*eye.r)continue;
    if(y<eye.y-15*scale||normal.lengthSq()<.85)continue;
    const mantle=smooth(y,eye.y-4.13*scale,eye.y+1.79*scale);
    flow.set(x*1.17,-1+.82*mantle,-.37-.614*mantle);
    flow.addScaledVector(normal,-normal.dot(flow));
    if(flow.lengthSq()<.045)continue;
    flow.normalize();used.add(j);
    const l=scale*(1.552+1.48*rand())*(1-.326*mantle);
    tip.copy(a).addScaledVector(flow,l).addScaledVector(normal,l*(.012+.074*rand()));
    a.addScaledVector(normal,-l*.077);
    const f=rand(),light=owl&&normal.z>.53?1:0;
    base.fromBufferAttribute(attr.color,j);
    accent.set(palette[(f>.72?3:2)+light]);
    base.multiplyScalar(.78);
    accent.lerp(base,.54);
    fan.covert(a,tip,normal,base,accent,l*(.151+.051*rand()),(f-.5)*l*.18);
    fan.bind(attr,j);
  }
}

function makeSuit(mesh,eyes,code){
  const skeleton=mesh.skeleton,bone=skeleton.bones.findIndex(b=>b.name==='Head');
  if(bone<0||!mesh.geometry.attributes.skinIndex||!mesh.geometry.attributes.normal)return;
  const a=eyes.geometry.attributes.position,box=new THREE.Box3(),point=new THREE.Vector3();
  for(let j=0;j<a.count;j++)if(a.getX(j)>0)box.expandByPoint(point.fromBufferAttribute(a,j));
  if(box.isEmpty())return;
  const eye=box.getCenter(point);eye.r=(box.max.y-box.min.y)*.5;
  const skin=fitMask(mesh.geometry,bone,eye,code);
  const fan=new Jacket(bone);
  if(code==='owl')facialDiscs(fan,eye);
  else brow(fan,eye,code==='raptor');
  fan.bind();
  contour(fan,skin.attributes,bone,eye,code);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.664});
  material.name='Coverts';
  return {skin,geometry:fan.geometry(),material};
}


// Follow the measured centreline of the resting dragon. Mapping the
// existing keratin tile by arclength keeps its rows continuous when the
// neck rears up and the tail curves. Preserve the embedded UVs and normals.
const centreline=[
  [2.557,2.929,0],[2.21,3.027,0],[1.91,3.043,0],[1.599,2.916,0],[1.347,2.598,0],
  [1.223,2.174,0],[1.013,1.82,0],[.664,1.613,0],[.298,1.552,0],[-.233,1.558,0],
  [-.921,1.471,0],[-1.66,1.343,.009],[-2.344,1.104,.067],[-2.965,.788,.162],
  [-3.636,.467,.192],[-4.315,.315,.079],[-4.956,.282,-.124],[-5.611,.409,-.262]
].map(([z,y,x])=>new THREE.Vector3(x,y,z));
function scaleSuit(mesh){
  const source=mesh.geometry,attr=source.attributes,{position,normal,skinIndex,uv}=attr;
  const names=mesh.skeleton.bones.map(b=>b.name),head=names.indexOf('Head');
  if(head<0||!uv)return;
  const axis=new THREE.Vector3(),up=axis.clone(),across=axis.clone(),off=axis.clone(),p=axis.clone(),out=axis.clone();
  const seg=[],skin=new THREE.BufferGeometry(),anchors=new Map();
  let arc=0;
  for(let j=1;j<centreline.length;j++){
    const from=centreline[j-1],dir=centreline[j].clone().sub(from);
    const len=dir.length();dir.normalize();
    seg.push({dir,from,len,arc});arc+=len;
  }
  const map=new Float32Array(3*position.count);
  for(let j=0;j<position.count;j++){
    const bone=skinIndex.getX(j),name=names[bone];
    const neck=/^Neck/.test(name);
    if(!(neck||/^(Chest|Spine|Hips|Tail|Head)/.test(name))){
      map[3*j]=uv.getX(j)*12;map[3*j+1]=uv.getY(j)*18;map[3*j+2]=.53;
      continue;
    }
    p.fromBufferAttribute(position,j);
    let best=Infinity,spine,d;
    for(const section of seg){
      off.subVectors(p,section.from);
      const u=THREE.MathUtils.clamp(off.dot(section.dir),0,section.len);
      const distance=off.addScaledVector(section.dir,-u).lengthSq();
      if(distance>=best)continue;
      best=distance;spine=section;d=u;
    }
    const {dir,from}=spine,t=spine.arc+d;
    across.set(-dir.z,0,dir.x).normalize();
    up.crossVectors(across,dir).normalize();
    off.subVectors(p,from).addScaledVector(dir,-d);
    const angle=Math.atan2(off.dot(across),off.dot(up));
    const taper=1-.735*smooth(t,4.22,8.681);
    map[3*j]=angle*3.5/tau+1.75;
    map[3*j+1]=2.19*t+.71*Math.sin(.939*t)+.132*Math.sin(angle*2);
    map[3*j+2]=(.973-.64*smooth(Math.abs(angle),2.15,2.87))*(bone===head?.61:1);
    // Pick the closest genuine skin vertex to each overlapping dorsal plate.
    // Use the two flanking rows only, leaving the horn sockets and jaw clear.
    if(t<.664||t>7.67||Math.abs(angle)<.184||Math.abs(angle)>1.42)continue;
    const row=Math.round((Math.abs(angle)-.345)/.335);
    const step=neck?.093:t>5.973?.105:.158;
    const along=Math.round(t/step-.51*(row%2)),id=[Math.sign(angle),row,along,step].join('/');
    const miss=Math.abs(Math.abs(angle)-(.345+.335*row))*.516+Math.abs(t-(along+.51*(row%2))*step);
    if(anchors.has(id)&&anchors.get(id).miss<=miss)continue;
    anchors.set(id,{j,miss,dir,length:step*(neck?1.498:1.29)*(.65+.35*taper)});
  }
  skin.setIndex(source.index);
  for(const key of Object.keys(attr))skin.setAttribute(key,attr[key]);
  skin.setAttribute('keratinFlow',new THREE.BufferAttribute(map,3));
  skin.boundingBox=source.boundingBox?.clone()||null;
  skin.boundingSphere=source.boundingSphere?.clone()||null;
  const ridge=new Jacket(head),c=new THREE.Color(),slate=new THREE.Color('#32283a'),quartz=new THREE.Color('#604959');
  const origin=new THREE.Vector3();
  for(const {j,dir,length:l} of anchors.values()){
    origin.fromBufferAttribute(position,j);
    out.fromBufferAttribute(normal,j).normalize();
    axis.copy(dir).addScaledVector(out,-dir.dot(out));
    if(axis.lengthSq()<.25)continue;
    axis.normalize();across.crossVectors(out,axis).normalize();
    ridge.rows(5,8,(t,u,a)=>{
      const f=Math.sin(t*Math.PI)**.685*(1-.564*t);
      const x=Math.cos(a),y=Math.sin(a);
      const relief=(.138*y+.079*(1-Math.abs(x)))*f-.082+.021*t;
      p.copy(origin).addScaledVector(axis,(t-.45)*l).addScaledVector(across,.377*l*f*x).addScaledVector(out,l*relief);
      c.copy(slate).lerp(quartz,.32*t+.161*(1-Math.abs(x))*f);
      ridge.point(p.x,p.y,p.z,c,.73+.146*y+.164*t);
      ridge.flow.push(.5+.44*x,.04+.914*t,.39);
    });
    ridge.bind(attr,j);
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.61,metalness:.052});
  material.name='Dorsal shields';
  return {skin,geometry:ridge.geometry(),material};
}

export function dressFlight(root,code){
  if(!['bird','owl','raptor','dragon'].includes(code))return;
  const drake=code==='dragon';
  let mesh,eyes;
  root.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    if(node.material.name===(drake?'Scales':'Plumage'))mesh=node;
    if(/^Eye_/.test(node.material.name))eyes=node;
  });
  if(!mesh||!eyes||mesh.userData.feathered)return;
  const source=mesh.geometry;
  if(!suits.has(source))suits.set(source,drake?scaleSuit(mesh):makeSuit(mesh,eyes,code));
  const fit=suits.get(source);
  if(!fit)return;
  mesh.geometry=fit.skin;mesh.userData.feathered=true;
  const coat=new THREE.SkinnedMesh(fit.geometry,fit.material);
  coat.bindMode=mesh.bindMode;coat.bind(mesh.skeleton,mesh.bindMatrix);
  coat.name=fit.material.name;coat.frustumCulled=false;
  mesh.add(coat);
}

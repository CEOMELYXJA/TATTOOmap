import * as THREE from 'three';

// A separate, photo-specific 3D interpretation of the colourful seahorse.
// It is built only for this tattoo and keeps the existing artwork/picking pivot.
const WORK='wix-upload-2025-017';
const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,side:THREE.DoubleSide});
const details=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,side:THREE.DoubleSide});
const zero=[0,0,0],one=[1,1,1],unitSphere=new THREE.SphereGeometry(1,12,8);
const orange=new THREE.Color('#d58b40'),gold=new THREE.Color('#efb760'),teal=new THREE.Color('#77baad'),purple=new THREE.Color('#8a698d');
function mix(a,b,t){return a.clone().lerp(b,THREE.MathUtils.clamp(t,0,1));}
function interpolate(values,t){
  const q=Math.min(values.length-1.00001,Math.max(0,t*(values.length-1))),i=Math.floor(q);
  return THREE.MathUtils.lerp(values[i],values[i+1],q-i);
}
function makeBody(){
  const points=[[-.04,1.48,0],[-.10,1.30,0],[-.08,1.08,0],[.015,.86,0],[-.035,.65,0],[-.14,.49,0],[-.31,.43,0],[-.41,.50,0],[-.35,.62,0],[-.25,.61,0],[-.22,.55,0]];
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),rows=72,sides=16,frame=curve.computeFrenetFrames(rows,false);
  const radius=[.14,.16,.19,.19,.15,.11,.08,.055,.042,.032,.02],positions=[],colors=[],indices=[];
  for(let i=0;i<=rows;i++){
    const t=i/rows,c=curve.getPointAt(t),r=interpolate(radius,t);
    for(let j=0;j<=sides;j++){
      const a=j/sides*Math.PI*2,normal=frame.normals[i].clone().multiplyScalar(Math.cos(a)*r)
        .addScaledVector(frame.binormals[i],Math.sin(a)*r*.72);
      positions.push(c.x+normal.x,c.y+normal.y,c.z+normal.z);
      const belly=(.53+.38*THREE.MathUtils.smoothstep(Math.cos(a),-.65,.65))*(1-THREE.MathUtils.smoothstep(t,.58,.96));
      const band=(.5+.5*Math.cos(t*63))*Math.sin(Math.PI*Math.min(1,t*2.2))*.13;
      const color=mix(mix(orange,gold,.20+.12*Math.cos(t*11)),teal,belly+band);
      colors.push(color.r,color.g,color.b);
      if(i<rows&&j<sides){const n=i*(sides+1)+j;indices.push(n,n+sides+1,n+1,n+1,n+sides+1,n+sides+2);}
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
function makeHead(){
  // Long, gently tapering snout joins a broader rounded forehead.
  const rings=[[-.14,1.47,.035,.035],[-.11,1.49,.12,.105],[-.04,1.50,.19,.15],[.08,1.50,.20,.16],
    [.18,1.49,.16,.13],[.29,1.46,.105,.09],[.40,1.435,.072,.063],[.52,1.42,.055,.052],[.56,1.42,.035,.04],[.57,1.42,.008,.01]];
  const positions=[],colors=[],indices=[],sides=24;
  for(let i=0;i<rings.length;i++){
    const [x,y,ry,rz]=rings[i];
    for(let j=0;j<=sides;j++){
      const a=j/sides*Math.PI*2;positions.push(x,y+ry*Math.cos(a),rz*Math.sin(a));
      const tone=mix(orange,gold,.10+.18*(.5+.5*Math.cos(a)));
      colors.push(tone.r,tone.g,tone.b);
      if(i<rings.length-1&&j<sides){const n=i*(sides+1)+j;indices.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function makeFin(){
  const positions=[],colors=[],indices=[],rows=9,cols=12;
  for(let face=0;face<2;face++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const t=i/rows,u=j/cols,outline=Math.pow(Math.sin(Math.PI*u),.72);
    const x=-.05-.27*t*outline,y=.30*(u-.5),z=(face?-.008:.008)+.025*Math.sin(Math.PI*t)*Math.sin(Math.PI*u);
    positions.push(x,y,z);const c=mix(teal,purple,t*.48);colors.push(c.r,c.g,c.b);
  }
  const stride=cols+1,plane=(rows+1)*stride;
  for(let face=0;face<2;face++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=face*plane+i*stride+j,b=a+stride;
    if(face)indices.push(a,a+1,b,a+1,b+1,b);else indices.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function makeOrnaments(){
  // The small sculptural details share one batch and therefore one draw call.
  const positions=[],normals=[],colors=[],temp=new THREE.Vector3(),normal=new THREE.Vector3();
  const add=(geo,pos,scale,color,rotation=zero)=>{
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),m=new THREE.Matrix4().compose(new THREE.Vector3(...pos),q,new THREE.Vector3(...scale));
    const nm=new THREE.Matrix3().getNormalMatrix(m),p=geo.attributes.position,n=geo.attributes.normal,idx=geo.index,c=new THREE.Color(color),count=idx?idx.count:p.count;
    for(let i=0;i<count;i++){
      const j=idx?idx.getX(i):i;temp.fromBufferAttribute(p,j).applyMatrix4(m);normal.fromBufferAttribute(n,j).applyNormalMatrix(nm);
      positions.push(temp.x,temp.y,temp.z);normals.push(normal.x,normal.y,normal.z);colors.push(c.r,c.g,c.b);
    }
  };
  // Raised sockets, iris, pupils and catchlights are real 3D on both sides.
  for(const side of [-1,1]){
    add(unitSphere,[.095,1.545,side*.145],[.095,.10,.045],'#a45d48');
    add(unitSphere,[.105,1.55,side*.183],[.073,.080,.028],'#b69bb8');
    add(unitSphere,[.115,1.55,side*.207],[.043,.050,.013],'#34313a');
    add(unitSphere,[.124,1.57,side*.219],[.013,.014,.006],'#f9efd9');
    add(unitSphere,[.507,1.445,side*.045],[.012,.009,.007],'#654d42');
  }
  // Small rounded posterior ridges follow the body contour, not a flat card.
  const ridge=new THREE.ConeGeometry(1,1,12,3);
  for(let i=0;i<6;i++){
    const y=1.36-i*.13,x=-.18+(i*.013);
    add(ridge,[x,y,0],[.055,.11,.052],'#638e86',[0,0,.7]);
  }
  ridge.dispose();
  // The photographed design has tiny mauve flower accents at head and tail.
  for(const [x,y,z,s] of [[-.12,1.68,.025,.065],[-.30,.61,.015,.044]]){
    for(let k=0;k<5;k++){
      const a=k*Math.PI*2/5;
      add(unitSphere,[x+Math.cos(a)*s*.55,y+Math.sin(a)*s*.55,z],[s*.44,s*.66,s*.20],'#9c789e',[0,0,a-Math.PI/2]);
    }
    add(unitSphere,[x,y,z+s*.16],[s*.24,s*.24,s*.18],'#d7b0b5');
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return g;
}
let cached;
function template(){
  if(cached)return cached;
  cached={body:makeBody(),head:makeHead(),fin:makeFin(),ornaments:makeOrnaments()};return cached;
}
function makeSeahorse(){
  const geo=template(),root=new THREE.Group(),swing=new THREE.Group();root.add(swing);
  swing.add(new THREE.Mesh(geo.body,skin),new THREE.Mesh(geo.head,skin),new THREE.Mesh(geo.ornaments,details));
  const fin=new THREE.Mesh(geo.fin,skin);fin.position.set(-.16,1.13,0);swing.add(fin);
  return {root,swing,fin};
}
export function installPhotoSeahorse(group,work){
  if(work.id!==WORK)return;
  const pivot=group.children.find(child=>child.userData.animalCode==='seahorse');
  if(!pivot||pivot.userData.photoSeahorseInstalled)return;
  const piece=pivot.children[0];if(!piece)return;
  const old=piece.children.filter(child=>child.userData.motion==='fish-body'||child.userData.motion==='tail');
  if(!old.length)return;
  const fin=piece.children.find(child=>child.userData.motion==='dorsal-fin');
  if(fin){
    // The plated version already includes the coronal fins, flowers and eye.
    // Parent the moving dorsal to its body before the first swimming cycle.
    const swing=old[0];
    swing.add(fin);
    group.userData.animatedParts=group.userData.animatedParts.filter(p=>p.object!==fin);
    pivot.userData.photoSeahorseInstalled=true;
    group.userData.photoSeahorse={swing,fin};
    return;
  }
  const model=makeSeahorse();
  group.userData.animatedParts=group.userData.animatedParts.filter(part=>!old.includes(part.object));
  old.forEach(child=>piece.remove(child));piece.add(model.root);
  pivot.userData.photoSeahorseInstalled=true;group.userData.photoSeahorse=model;
}
export function updatePhotoSeahorse(group,time){
  const animal=group.userData.photoSeahorse;if(!animal)return;
  const t=Number.isFinite(time)?time:0,phase=Number(group.userData.motionSeed)||0;
  animal.swing.rotation.z=.045*Math.sin(t*1.4+phase);
  animal.fin.rotation.y=.30*Math.sin(t*8+phase);
}

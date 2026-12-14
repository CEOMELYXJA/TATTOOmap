import * as THREE from 'three';
import { addOrganicBody } from './animal-detail.js?v=organic-14';

// Articulated, curved shells provide true depth to the wings. The geometry is
// shared by variants and baked into the existing flutter batches.
const wingCache=new Map();
const touchDetail=typeof globalThis.matchMedia==='function' && globalThis.matchMedia('(pointer: coarse)').matches;
const ink='#29282d',ivory='#e4dcd1';
function point(kind,lower,side,u,v,face=1) {
  const narrow=kind==='insect',ornament=kind==='ornamental',moth=kind==='moth';
  const length=narrow?(lower?.87:1.23):moth?(lower?.89:1.15):(lower?.86:1.11);
  const x=side*(.05+length*u);
  // Upper and lower wings do not share the same outline. Moth wings have a
  // fuller, rounder tip; the upper butterfly wing rises more toward its apex.
  const centre=lower?-.035-(narrow?.18:moth?.22:.27)*u:.06+(narrow?.29:moth?.28:.38)*u;
  const envelope=Math.pow(Math.max(.0001,Math.sin(Math.PI*u)),moth?.48:narrow?.62:.58);
  const tipFullness=1+(moth?.20:.12)*u;
  const width=(narrow?(lower?.105:.12):moth?(lower?.27:.31):(lower?.24:.27))*envelope*tipFullness;
  const scallop=ornament?.027*Math.sin(u*5*Math.PI)*(u>.3?1:0):.009*Math.sin(u*(moth?3:4)*Math.PI);
  const y=centre+v*(width+scallop);
  // A continuously bowed membrane catches the existing light on both sides.
  const ripple=.004*Math.sin((v+1)*Math.PI*5+u*3)*Math.sin(Math.PI*u)*(1-v*v);
  const shell=(.010+.005*envelope)*(1-.35*Math.abs(v));
  const z=face*(shell+ripple)+(.067+(moth?.012:0))*Math.sin(Math.PI*u)*(1-v*v)+.040*u*u;
  return [x,y,z];
}
function surface(kind,lower,side) {
  const key=kind+':'+lower+':'+side;
  if(wingCache.has(key))return wingCache.get(key);
  const p=[],uv=[],indices=[],rows=touchDetail?20:36,cols=touchDetail?12:24,plane=(rows+1)*(cols+1);
  for(let face=0;face<2;face++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++) {
    const u=i/rows,v=j/cols*2-1;
    p.push(...point(kind,lower,side,u,v,face?-1:1));uv.push(u,v);
  }
  for(let face=0;face<2;face++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++) {
    const a=face*plane+i*(cols+1)+j,b=a+cols+1,reverse=(face===1)!==(side===-1);
    if(reverse)indices.push(a,a+1,b,a+1,b+1,b);else indices.push(a,b,a+1,a+1,b,b+1);
  }
  // Join the narrow rims so the delicate membranes are closed surfaces.
  for(let i=0;i<rows;i++)for(const j of [0,cols]){
    const a=i*(cols+1)+j,b=(i+1)*(cols+1)+j;indices.push(a,b,a+plane,b,b+plane,a+plane);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();wingCache.set(key,g);return g;
}
function addWing(batch,kind,lower,side,color) {
  const geometry=surface(kind,lower,side),first=batch.colors.length;
  batch.add(geometry,[0,0,0],[1,1,1],color);
  const uvs=geometry.attributes.uv,indices=geometry.index,base=new THREE.Color(color),dark=new THREE.Color(ink),light=new THREE.Color('#e0d1c4'),shade=new THREE.Color();
  for(let i=0;i<indices.count;i++){
    const j=indices.getX(i),u=uvs.getX(j),v=uvs.getY(j);
    const border=Math.max(THREE.MathUtils.smoothstep(u,.78,.99),THREE.MathUtils.smoothstep(Math.abs(v),.78,.99));
    const glow=.13*(1-Math.abs(v))*Math.sin(Math.PI*u);
    // Soft pigmented channels are embedded in the membrane, not an image.
    const channels=Math.pow(Math.max(0,Math.cos(v*12+u*2)),10)*.16*Math.sin(Math.PI*u);
    const cloud=.035*(1+Math.sin(u*22+v*9)*Math.sin(v*16-u*5));
    shade.copy(base).lerp(light,glow+cloud).lerp(dark,Math.min(.86,border*.75+channels));
    const n=first+i*3;batch.colors[n]=shade.r;batch.colors[n+1]=shade.g;batch.colors[n+2]=shade.b;
  }
}
function vein(batch,kind,lower,side,endV,color,face) {
  const pts=[];
  for(let j=0;j<=6;j++){
    const u=.08+j*.135,v=endV*Math.pow(u,.75),p=point(kind,lower,side,u,v,face);
    p[2]+=face*.007;pts.push(p);
  }
  batch.path(pts,kind==='insect'?.004:.006,color);
}
// A continuous abdomen with bands painted into its surface. The curved wing
// pivots stay independent, so the existing flying animation still drives them.
function beeBody(b) {
  const g=new THREE.SphereGeometry(1,touchDetail?32:48,touchDetail?24:36);
  const a=g.attributes.position, first=b.colors.length;
  b.add(g,[0,1.27,0],[.18,.35,.16],'#a58a5b');
  const idx=g.index, gold=new THREE.Color('#bfa574'), dark=new THREE.Color('#534c45'), c=new THREE.Color();
  for(let i=0;i<idx.count;i++) {
    const y=a.getY(idx.getX(i));
    const stripes=(Math.cos((y+.78)*Math.PI*3.5)+1)*.5;
    const band=THREE.MathUtils.smoothstep(stripes,.34,.68)*THREE.MathUtils.smoothstep(y,-.95,-.70);
    c.copy(gold).lerp(dark,band*.75);
    b.colors[first+i*3]=c.r;b.colors[first+i*3+1]=c.g;b.colors[first+i*3+2]=c.b;
  }
  g.dispose();
  b.ball([0,1.60,.025],[.205,.225,.18],'#8e795f');
  b.ball([0,1.80,.06],[.15,.14,.12],'#76695b');
  for(const side of [-1,1]) {
    // Compound eyes follow the head surface; highlights are embedded shallowly.
    b.ball([side*.105,1.81,.137],[.059,.078,.037],'#302e30',[0,0,side*.12]);
    b.ball([side*.115,1.835,.166],[.013,.017,.004],'#b9b0a2');
    b.path([[side*.052,1.88,.10],[side*.12,1.98,.09],[side*.21,2.015,.06]],.008,'#4d4542');
    for(let j=0;j<3;j++) {
      const y=1.55-j*.105;
      b.path([[side*.16,y,.005],[side*(.25+j*.018),y-.04,.035],
        [side*(.31+j*.02),y-.18,.08],[side*(.34+j*.025),y-.20,.10]],.010,'#4c4540');
    }
  }
  b.path([[0,.96,0],[0,.87,.012],[0,.81,.01]],.014,'#4b4542');
  // Short, tapered setae grow from the curved thorax and abdomen. Their
  // roots, direction and length vary, while each coat shares the body batch.
  const vertices=[],faces=[],count=touchDetail?150:320;
  for(let i=0;i<count;i++) {
    const thorax=i%3!==0, k=thorax?i*37:i*53;
    const v=((k%311)+.5)/311*1.88-.94, around=i*2.399963;
    const ring=Math.sqrt(Math.max(0,1-v*v)),rx=thorax?.205:.18,ry=thorax?.225:.35,rz=thorax?.18:.16;
    const cy=thorax?1.60:1.27,cz=thorax?.025:0;
    const root=new THREE.Vector3(Math.cos(around)*ring*rx,cy+v*ry,cz+Math.sin(around)*ring*rz);
    const normal=new THREE.Vector3(root.x/(rx*rx),(root.y-cy)/(ry*ry),(root.z-cz)/(rz*rz)).normalize();
    const tangent=new THREE.Vector3(-normal.z,.12,normal.x).normalize();
    const side=new THREE.Vector3().crossVectors(normal,tangent).normalize();
    const length=.023+(i%7)*.0028, width=.0015+(i%4)*.00035,base=vertices.length/3;
    for(let row=0;row<=2;row++) {
      const t=row/2,center=root.clone().addScaledVector(normal,length*t).addScaledVector(tangent,.006*t*t);
      for(let corner=0;corner<3;corner++) {
        const a=corner*2*Math.PI/3,r=width*(1-t)+.00012;
        const q=center.clone().addScaledVector(tangent,Math.cos(a)*r).addScaledVector(side,Math.sin(a)*r);
        vertices.push(q.x,q.y,q.z);
      }
    }
    for(let row=0;row<2;row++)for(let corner=0;corner<3;corner++) {
      const a=base+row*3+corner,b=base+row*3+(corner+1)%3;
      faces.push(a,b,a+3,b,b+3,a+3);
    }
  }
  const hairs=new THREE.BufferGeometry();hairs.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  hairs.setIndex(faces);hairs.computeVertexNormals();b.add(hairs,[0,0,0],[1,1,1],'#b29a7e');hairs.dispose();

}

// Tiny tapered hairs attach directly to the blended thorax and abdomen.
// The generated solid geometry is shared across encounters and remains in
// the existing body batch, so it does not add a separate draw call.
const butterflyHairCache=new Map();
function butterflyHairs(code) {
  const key=code==='moth'?'moth':'butterfly';if(butterflyHairCache.has(key))return butterflyHairCache.get(key);
  const positions=[],indices=[],count=touchDetail?55:key==='moth'?150:95;
  for(let i=0;i<count;i++) {
    const u=((i*47)%count+.5)/count*1.7-.85,theta=i*2.399963;
    const radius=Math.sqrt(Math.max(0,1-u*u));
    const root=new THREE.Vector3(Math.cos(theta)*radius*.084,1.34+u*.37,.03+Math.sin(theta)*radius*.11);
    const normal=new THREE.Vector3(root.x/(.084*.084),(root.y-1.34)/(.37*.37),(root.z-.03)/(.11*.11)).normalize();
    const tangent=new THREE.Vector3(-normal.z,.12,normal.x).normalize();
    const other=new THREE.Vector3().crossVectors(normal,tangent).normalize();
    const length=(key==='moth'?.044:.026)+(i%7)*.002,width=.0015+(i%3)*.0003,base=positions.length/3;
    for(let row=0;row<=2;row++) {
      const t=row/2,c=root.clone().addScaledVector(normal,length*t).addScaledVector(tangent,.004*t*t);
      for(let corner=0;corner<3;corner++) {
        const a=corner*2*Math.PI/3,r=width*(1-t)+.0001;
        const q=c.clone().addScaledVector(tangent,Math.cos(a)*r).addScaledVector(other,Math.sin(a)*r);
        positions.push(q.x,q.y,q.z);
      }
    }
    for(let row=0;row<2;row++)for(let corner=0;corner<3;corner++){
      const a=base+row*3+corner,b=base+row*3+(corner+1)%3;
      indices.push(a,b,a+3,b,b+3,a+3);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();butterflyHairCache.set(key,g);return g;
}

function butterflyAnatomy(b,code) {
  const light=code==='moth'?'#b7a89c':'#bcb5aa';
  b.add(butterflyHairs(code),[0,0,0],[1,1,1],code==='moth'?'#9e9084':'#999187');
  for(const side of [-1,1]) {
    b.ball([side*.075,1.73,.137],[.040,.048,.028],'#373438');
    b.ball([side*.075,1.73,.162],[.024,.031,.009],'#5c5454');
    b.ball([side*.077,1.731,.169],[.016,.023,.006],'#262427');
    b.ball([side*.084,1.744,.175],[.008,.010,.004],light);
    for(let j=0;j<3;j++) {
      const y=1.48-j*.08;
      b.path([[side*.06,y,.06],[side*.14,y-.035,.10],[side*.19,y-.13,.13]],.006,'#464044');
    }
  }
  // Alternating raised, curved plates provide depth to the segmented abdomen.
  for(let j=0;j<5;j++) {
    const y=1.14+j*.09, w=.065+.012*j;
    b.path([[-w,y,.095],[-w*.48,y-.012,.14],[0,y-.015,.155],[w*.48,y-.012,.14],[w,y,.095]],.005,'#605a58');
  }
}
function mothPortrait(wing) {
  // The spotted dog's head is part of the right wing of this tattoo, and
  // follows its flutter pivot instead of replacing the insect's body.
  const cream='#c3bbb1',dark='#343337',x=.43,y=-.10,z=.15;
  wing.ball([x,y,z],[.17,.21,.055],cream,[0,0,-.14]);
  for(const side of [-1,1]) {
    wing.ball([x+side*.14,y+.055,z+.015],[.048,.13,.027],dark,[0,0,side*.22]);
    wing.ball([x+side*.067,y+.035,z+.051],[.039,.045,.013],dark);
    wing.ball([x+side*.067,y+.035,z+.062],[.018,.022,.008],'#b0a398');
    wing.ball([x+side*.067,y+.035,z+.069],[.009,.014,.005],ink);
    wing.ball([x+side*.074,y+.047,z+.073],[.004,.005,.003],ivory);
    for(let j=0;j<3;j++)wing.ball([x+side*(.115-j*.025),y-.08+j*.035,z+.049],[.011,.014,.006],dark);
  }
  wing.ball([x,y-.075,z+.05],[.084,.062,.035],cream);
  wing.ball([x,y-.055,z+.084],[.045,.028,.016],dark);
  wing.path([[x-.035,y-.12,z+.075],[x,y-.13,z+.08],[x+.035,y-.12,z+.075]],.007,dark);
}
const tau=2*Math.PI;
// Pierced settings and graduated bead chains are attached to the moving
// wings. This keeps the jewellery in the same plane during every flutter.
function pendant(b,x,y,z,size){
  const outline=[[0,size],[.46*size,0],[0,-size],[-.46*size,0]];
  b.poly(outline,.018,[x,y,z],ink);
  b.poly(outline.map(([x,y])=>[x*.64,y*.67]),.012,[x,y,z+.018],'#696471');
  b.path([[x,y+.6*size,z+.031],[x-.25*size,y,z+.032],[x,y-.53*size,z+.031]],.003,'#c7c0b9');
}

function lace(wing,side){
  const p=(x,y,z=.16)=>[side*x,y,z];
  const paint='#575260';
  for(let i=0;i<2;i++){
    const upper=i===0,n=upper?17:14;
    for(let j=0;j<=n;j++){
      const t=j/n,r=.011+.012*(.5+.5*Math.cos(4*Math.PI*t));
      const x=.17+t*1.22,y=upper?.88-.30*t-.26*Math.sin(t*Math.PI):-.36+.22*t-.257*Math.sin(t*Math.PI);
      wing.ball(p(x,y),[r,r,r],ink);
      if(j%4===0)wing.ball(p(x-.004,y+.006,.16+r*.78),[r*.30,r*.34,r*.21],ivory);
      if(!upper&&[3,8,12].includes(j)){
        wing.rod(p(x,y),p(x,y-.088),.005,.003,paint);
        pendant(wing,side*x,y-.154,.15,.069);
      }
    }
  }
  // Double teardrops and a hammered scroll run along the raised wing cells.
  for(let k=0;k<2;k++){
    const loop=[];
    for(let i=0;i<=20;i++){
      const a=tau*i/20,t=.5-.5*Math.cos(a);
      loop.push(p(.14+.49*t,.075+.33*t+.14*Math.sin(a)*(.64+.36*t)-.44*k,.189-.021*k));
    }
    wing.path(loop,.013,ink);
    const curl=[];
    for(let j=0;j<=18;j++){
      const a=1.53*Math.PI*2*j/18,r=.114*(1-.90*j/18);
      curl.push(p(.74+r*Math.cos(a),.37-.48*k+r*Math.sin(a),.166));
    }
    wing.path(curl,.011,paint);
  }
  for(let j=0;j<7;j++){
    const t=j/6,loop=[];
    for(let i=0;i<=8;i++){
      const a=Math.PI*i/8;
      loop.push(p(.17+.12*j+.063*(1-Math.cos(a)),.21+.30*t+.10*Math.sin(a),.145));
    }
    wing.path(loop,.008,ink);
  }
  wing.path([p(.83,.23),p(1.10,.32),p(1.35,.26),p(1.47,.36),p(1.54,.32)],.014,paint);
  pendant(wing,side*1.33,.115,.14,.076);
}

function botanicalPendant(b){
  const edge='#524348';
  for(let layer=0;layer<2;layer++)for(let j=-2;j<=2;j++){
    const a=j*(layer?.48:.52)+.12*layer;
    const length=(layer?.47:.72)-.073*Math.abs(j),points=[];
    for(let k=0;k<=24;k++){
      const t=k/24,u=tau*t;
      const x=.112*Math.sin(u)*(.8-.2*Math.cos(u)),y=.5*length*(1-Math.cos(u));
      points.push([Math.cos(a)*x+Math.sin(a)*y,1.06-Math.cos(a)*y+Math.sin(a)*x,.10+.025*layer+.04*Math.sin(u)**2]);
    }
    b.path(points,.006,edge);
    for(let k=1;k<=7;k++){
      const d=k*length/8,r=.006+.005*Math.sin(k*.4);
      b.ball([Math.sin(a)*d,1.06-Math.cos(a)*d,.111+.026*layer],[r,r,r],ink);
    }
  }
}

function ornament(b) {
  for(let i=0;i<9;i++)b.ball([0,1.88+i*.056,.12],[.014,.014,.014],ink);
  pendant(b,0,2.25,.12,.16);
  pendant(b,0,.72,.14,.14);
  const gem=new THREE.OctahedronGeometry(.20,1);
  b.add(gem,[0,1.38,.14],[.65,1.6,.5],'#89848a');gem.dispose();
  for(const side of [-1,1]) {
    b.path([[side*.13,1.14,.08],[side*.35,.99,.08],[side*.58,.91,.08],[side*.78,.98,.08]],.015,ink);
    b.path([[side*.14,1.70,.08],[side*.38,1.87,.08],[side*.62,1.95,.08]],.014,ink);
    for(let j=0;j<7;j++){
      const t=j/6;b.ball([side*(.34+t*.63),1.98-.22*Math.sin(t*Math.PI),.06],[.023,.023,.022],ink);
      b.ball([side*(.35+t*.56),.91-.12*Math.sin(t*Math.PI),.06],[.018,.018,.017],ink);
    }
  }
}

// Drop-in replacement for butterfly(b, part, code, variant).
// Each side retains one original flutter pivot for animation and interaction.
export function buildInsectSculpture(b,part,code,variant) {
  const kind=code==='insect'?'insect':variant==='ornamental'?'ornamental':code==='moth'?'moth':'butterfly';
  const color=variant==='blackwork'||variant==='mothdog'||variant==='ornamental'||code==='insect'?'#a39a9a':code==='moth'?'#b7a49a':'#cb906a';
  if(code==='insect') beeBody(b);
  else { addOrganicBody(code,variant,b); butterflyAnatomy(b,code); }
  if(variant==='ornamental')ornament(b);
  if(variant==='mothdog')botanicalPendant(b);
  for(const side of [-1,1]) {
    if(code!=='insect') {
      b.path([[side*.045,1.79,.07],[side*.11,1.94,.08],[side*.19,2.02,.055]],.007,ink);
      if(code==='moth') {
        // Paired delicate feather-like antenna branches distinguish moths.
        for(let j=0;j<5;j++) {
          const t=j/5,x=side*(.075+.10*t),y=1.86+.14*t,z=.07;
          b.rod([x,y,z],[x+side*(.035+.009*j),y+.025,z],.003,.0015,ink);
          b.rod([x,y,z],[x-side*.025,y+.025,z],.003,.0015,ink);
        }
      } else b.ball([side*.19,2.02,.055],[.012,.016,.012],ink);
    }
    const wing=part('flutter',side,[side*.04,1.43,0]);
    for(const lower of [false,true]) {
      addWing(wing,kind,lower,side,color);
      for(const face of [-1,1]) {
        for(const v of (touchDetail?[-.8,0,.8]:[-.85,-.42,0,.42,.85]))vein(wing,kind,lower,side,v,ink,face);
        // Distinct pale edge cells are sculpted in relief on the butterfly
        // photographs; narrow-wing insects instead keep plain shaded tips.
        if(kind!=='insect')for(let j=0;j<5;j++){
          const u=.74+j*.045,v=j%2?.66:-.66,q=point(kind,lower,side,u,v,face);
          q[2]+=face*.012;wing.ball(q,[.024,.018,.006],variant==='ornamental'?'#beb4ae':ivory);
        }
      }
    }
    if(variant==='ornamental')lace(wing,side);
    if(variant==='mothdog' && side===1) mothPortrait(wing);
  }
}

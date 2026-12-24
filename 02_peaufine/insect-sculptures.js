import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { patternedWing, portraitFlight } from './wing-filigree.js?v=1';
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
  const moth=code==='moth',s=new Relief();
  const light=moth?'#c8b1a0':'#c8bdae',shade=new THREE.Color('#413947'),gleam=new THREE.Color(light);
  b.add(butterflyHairs(code),[0,0,0],[1,1,1],moth?'#9e9084':'#999187');
  // Lapped ventral plates follow the abdomen and shade one another.
  const tone=shade.clone();
  for(let i=0;i<7;i++){
    const y=1.047+i*.072,width=.055+.041*Math.sin((i+.26)*.324);
    s.rows(6,16,(t,v,a)=>{
      const x=Math.cos(a),z=-Math.sin(a),r=width*(.81+.21*Math.sin(t*Math.PI));
      const trim=.073+.538*(1-t)**6+.113*Math.cos(5*a+i*.46);
      tone.copy(shade).lerp(gleam,Math.max(0,trim));
      s.point(r*x,y+.089*t+.031*x*x,.034+1.264*r*z,tone,.824+.191*z);
    });
  }
  for(const side of [-1,1]){
    s.stud(side*.075,1.723,.128,.048,.052,.042,'#605762',15,9);
    s.stud(side*.077,1.729,.155,.038,.041,.026,'#201d29',15,9);
    s.stud(side*.083,1.741,.178,.01,.009,.004,ivory,9,6);
    s.stud(side*.069,1.722,.182,.005,.004,.002,light,7,5);
    for(let j=0;j<3;j++){
      const y=1.525-j*.096;
      s.branch([[side*.052,y,.073,.012],[side*(.128+.028*j),y-.019,.122,.009],
        [side*(.181+.019*j),y-.097,.147,.006],[side*.196,y-.149,.144,.002]],'#4b4348',11,5);
    }
    for(let j=0;j<15;j++){
      const f=j/14,y=1.669-.127*f;
      const x=side*(.054+.041*Math.sin(4*f));
      s.branch([[x*.457,y,.101,.006],[x,y-.039,.151,.012],
        [x*1.186,y-.114,.149,.001]],j%3?'#8b7c74':'#c3b1a0',6,5);
    }
    const tip=moth?.437:.351;
    const antenna=t=>[side*(.041+tip*t**1.39),1.766+.409*t+.051*Math.sin(Math.PI*t),.089+.045*Math.sin(3.9*t)];
    const line=[];
    for(let j=0;j<=17;j++)line.push([...antenna(j/17),.0093-.005*j/17]);
    s.branch(line,'#493e48',17,6);
    if(!moth)s.stud(...antenna(1),.014,.022,.013,light,9,5);
    else for(let j=0;j<16;j++){
      const t=.153+.793*j/16,[x,y,z]=antenna(t);
      for(const d of [-1,1]){
        const len=d*(.042*Math.sin(t*Math.PI)+.013);
        s.branch([[x,y,z,.006],[x+side*.65*len,y+.013-d*.012,z+.009,.004],
          [x+side*len,y+.038-d*.027,z+.016,.0007]],j%4?light:'#88706c',5,4);
      }
    }
  }
  s.finish(b);
}

const tau=2*Math.PI;
// Cut each pendant from two beveled rings and a smaller table. Separate
// facets catch the moonlight even on the little suspended drops.
function jewel(s,x,y,z,rx,ry,depth){
  const pts=[[0,1],[.811,.565],[1,.168],[.644,-.408],[0,-1],[-.644,-.408],[-1,.168],[-.811,.565]];
  const cuts=['#ada1ae','#494554','#8f8395','#383846','#dbcabd','#7b727e','#383444','#e2d7cd'];
  const at=(i,r,h)=>[x+pts[i%8][0]*r*rx,y+pts[i%8][1]*r*ry,z+h*depth];
  const tri=(a,b,c,tone)=>{
    const k=s.positions.length/3,col=new THREE.Color(tone);
    for(const p of [a,b,c])s.point(...p,col);
    s.indices.push(k,k+1,k+2);
  };
  for(let i=0;i<8;i++){
    const a=at(i,1,0),b=at(i+1,1,0),c=at(i,.513,.788),d=at(i+1,.513,.788);
    tri(a,c,b,cuts[i]);tri(b,c,d,cuts[(i+3)%8]);
    tri(c,[x,y,z+depth],d,cuts[(i+5)%8]);
    tri(b,[x,y,z-depth*.53],a,'#55495a');
    s.branch([[...a,.079*rx],[...b,.076*rx]],'#b5a7a5',2,5);
  }
}
function lace(wing,side){
  const p=(x,y,z=.16)=>[side*x,y,z],s=new Relief(),paint='#6c6572';
  for(let i=0;i<2;i++){
    const upper=i===0,n=upper?17:14,chain=[];
    for(let j=0;j<=n;j++){
      const t=j/n,r=.011+.013*(.5+.5*Math.cos(4*Math.PI*t));
      const x=.17+t*1.22,y=upper?.88-.30*t-.26*Math.sin(t*Math.PI):-.36+.22*t-.257*Math.sin(t*Math.PI);
      chain.push([...p(x,y),.0037]);
      s.stud(...p(x,y),r,r,r,ink,9,5);
      s.stud(...p(x-.004,y+.006,.16+r*.78),r*.31,r*.34,r*.24,ivory,6,4);
      if(!upper&&[3,8,12].includes(j)){
        s.branch([[...p(x,y),.005],[...p(x,y-.088),.003]],paint,3,5);
        jewel(s,side*x,y-.154,.15,.033,.069,.027);
      }
    }
    s.branch(chain,'#786a72',n*2,4);
  }
  for(let k=0;k<2;k++){
    const rim=[],curl=[];
    for(let i=0;i<=28;i++){
      const a=tau*i/28,t=.5-.5*Math.cos(a);
      rim.push([...p(.117+.655*t,.061+.421*t+.118*Math.sin(a)*(.64+.36*t)-(.176+.715*t)*k,.161-.021*k),.014]);
    }
    s.branch(rim,ink,28,6);
    for(let j=0;j<=24;j++){
      const a=1.53*tau*j/24,r=.135*(1-.90*j/24);
      curl.push([...p(.782+r*Math.cos(a),.393-.562*k+r*Math.sin(a),.153),.018-.014*j/24]);
    }
    s.branch(curl,paint,24,6);
  }
  for(let j=0;j<7;j++){
    const t=j/6,loop=[];
    for(let i=0;i<=8;i++){
      const a=Math.PI*i/8;
      loop.push([...p(.197+.114*j+.058*(1-Math.cos(a)),.188+.457*t+.107*Math.sin(a),.145),.009]);
    }
    s.branch(loop,ink,10,5);
  }
  const vine=[[.83,.23,.029],[1.10,.32,.024],[1.35,.26,.023],[1.47,.36,.014],[1.54,.32,.001]];
  s.branch(vine.map(([x,y,w])=>[...p(x,y),w]),paint,25,7);
  s.branch(vine.map(([x,y,w])=>[...p(x,y+.007,.175),.251*w]),'#c7b9b2',25,5);
  jewel(s,side*1.33,.115,.14,.036,.076,.027);
  s.finish(wing);
}

// Negative spaces between the folded petal edges let the forest show through.
// A fine centre wire keeps every point of the stippled vein on the same leaf.
function botanicalPendant(b){
  const s=new Relief(),edge=new THREE.Color('#3d3340'),pale=new THREE.Color('#d1bca6'),tone=edge.clone();
  for(let layer=0;layer<2;layer++)for(let j=-2;j<=2-layer;j++){
    const index=j+layer*.5,a=index*(layer?.528:.526);
    const length=(layer?.625:.844)-.077*Math.abs(index);
    const point=(t,x,w)=>{
      const r=(layer?.106:.149)*x*Math.sin(Math.PI*t)**.863,d=t*length;
      return [Math.cos(a)*r+Math.sin(a)*d,1.064-Math.cos(a)*d+Math.sin(a)*r,
        .086+.064*layer+.083*Math.sin(Math.PI*t)+w-.009*Math.abs(index)];
    };
    for(const side of [-1,1]){
      s.rows(18,8,(t,u,theta)=>{
        const k=.157+.048*Math.sin(t*4.17),f=Math.cos(theta);
        const x=side*(1-k+f*k);
        tone.copy(edge).lerp(pale,.133+.277*(1-f)+.086*Math.sin(t*3.14));
        s.point(...point(t,x,.009*Math.sin(theta)*side),tone,.857+.14*Math.sin(theta));
      });
    }
    const vein=[];
    for(let k=0;k<=12;k++)vein.push([...point(k/12,.14*Math.sin(k*.47),.005),.0028]);
    s.branch(vein,'#aa9383',12,4);
    for(let k=1;k<=9;k++){
      const r=.006+.009*Math.sin(k*.341);
      s.stud(...vein[k].slice(0,3),r,r,r,ink,7,4);
    }
    if(!layer)s.stud(...point(1,0,0),.013,.023,.011,ink);
  }
  s.finish(b);
}

function ornament(b) {
  const s=new Relief();
  for(let i=0;i<9;i++)s.stud(0,1.88+i*.056,.12,.014,.014,.014,ink,8,5);
  jewel(s,0,2.25,.12,.069,.16,.04);
  jewel(s,0,.72,.14,.062,.14,.039);
  jewel(s,0,1.38,.191,.126,.343,.104);
  for(const side of [-1,1]){
    s.branch([[side*.13,1.14,.08,.016],[side*.35,.99,.08,.012],[side*.58,.91,.08,.017],[side*.78,.98,.08,.004]],ink,23,6);
    s.branch([[side*.14,1.70,.08,.018],[side*.38,1.87,.08,.011],[side*.62,1.95,.08,.004]],ink,16,6);
    for(let j=0;j<7;j++){
      const t=j/6;
      s.stud(side*(.34+t*.63),1.98-.22*Math.sin(t*Math.PI),.06,.023,.023,.022,ink,8,5);
      s.stud(side*(.35+t*.56),.91-.12*Math.sin(t*Math.PI),.06,.018,.018,.017,ink,8,5);
    }
  }
  s.finish(b);
}

// Drop-in replacement for butterfly(b, part, code, variant).
// Each side retains one original flutter pivot for animation and interaction.
export function buildInsectSculpture(b,part,code,variant,workId) {
  if(code==='insect') beeBody(b);
  else { addOrganicBody(code,variant,b); butterflyAnatomy(b,code); }
  if(variant==='ornamental')ornament(b);
  if(variant==='mothdog')botanicalPendant(b);
  if(workId==='wix-upload-2026-070')portraitFlight(part);
  for(const side of [-1,1]) {
    const wing=part('flutter',side,[side*.04,1.43,0]);
    if(code!=='insect'){
      patternedWing(wing,side,workId);
      if(variant==='ornamental')lace(wing,side);
      continue;
    }
    for(const lower of [false,true]){
      addWing(wing,'insect',lower,side,'#a39a9a');
      for(const face of [-1,1])for(const v of (touchDetail?[-.8,0,.8]:[-.85,-.42,0,.42,.85])){
        vein(wing,'insect',lower,side,v,ink,face);
      }
    }
  }
}

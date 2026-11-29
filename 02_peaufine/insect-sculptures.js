import * as THREE from 'three';
import { addOrganicBody } from './animal-detail.js?v=organic-6';

// Articulated, curved shells provide true depth to the wings. The geometry is
// shared by variants and baked into the existing flutter batches.
const wingCache=new Map();
const touchDetail=typeof globalThis.matchMedia==='function' && globalThis.matchMedia('(pointer: coarse)').matches;
const ink='#29282d',ivory='#e4dcd1';
function point(kind,lower,side,u,v,face=1) {
  const narrow=kind==='insect',ornament=kind==='ornamental';
  const length=narrow?(lower?.87:1.23):(lower?.86:1.11);
  const x=side*(.05+length*u);
  const centre=lower?-.035-(narrow?.18:.27)*u:.06+(narrow?.29:.38)*u;
  const width=(narrow?(lower?.105:.12):(lower?.24:.27))*Math.pow(Math.max(.0001,Math.sin(Math.PI*u)),.62);
  const scallop=ornament?.027*Math.sin(u*5*Math.PI)*(u>.3?1:0):.012*Math.sin(u*4*Math.PI);
  const y=centre+v*(width+scallop);
  const z=face*.014+.055*Math.sin(Math.PI*u)*(1-v*v)+.035*u*u;
  return [x,y,z];
}
function surface(kind,lower,side) {
  const key=kind+':'+lower+':'+side;
  if(wingCache.has(key))return wingCache.get(key);
  const p=[],uv=[],indices=[],rows=touchDetail?16:24,cols=touchDetail?10:14,plane=(rows+1)*(cols+1);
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
    const glow=.08*(1-Math.abs(v))*Math.sin(Math.PI*u);
    shade.copy(base).lerp(light,glow).lerp(dark,border*.82);
    const n=first+i*3;batch.colors[n]=shade.r;batch.colors[n+1]=shade.g;batch.colors[n+2]=shade.b;
  }
}
function vein(batch,kind,lower,side,endV,color,face) {
  const pts=[];
  for(let j=0;j<=6;j++){
    const u=.08+j*.135,v=endV*Math.pow(u,.75),p=point(kind,lower,side,u,v,face);
    p[2]+=face*.007;pts.push(p);
  }
  batch.path(pts,.009,color);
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
function ornament(b) {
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
  const kind=code==='insect'?'insect':variant==='ornamental'?'ornamental':'butterfly';
  const color=variant==='blackwork'||variant==='mothdog'||variant==='ornamental'||code==='insect'?'#a39a9a':code==='moth'?'#b7a49a':'#cb906a';
  addOrganicBody(code,variant,b);
  if(variant==='ornamental')ornament(b);
  for(const side of [-1,1]) {
    b.path([[side*.045,1.79,.07],[side*.11,1.94,.08],[side*.19,2.02,.055]],.010,ink);
    b.ball([side*.19,2.02,.055],[.015,.015,.015],ink);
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
    if(variant==='mothdog' && side===1) mothPortrait(wing);
  }
}

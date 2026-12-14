import * as THREE from 'three';
import { addOrganicPortrait, addSculptedFace } from './portrait-detail.js?v=organic-11';
import { sculptHeart, sculptLips, sculptPlaneWings } from './sculptural-forms.js?v=volume-4';

// Three-dimensional ornaments for tattoos with symbolic, human or object motifs.
// Coordinates are local to a motif, facing +Z. The shared builder batches the pieces.
const brass = 0xc59b54, pale = 0xf1dfb4, ink = 0x303340, silver = 0xa9c6c8;
const coral = 0xb45351, wood = 0x805438;
const tau = Math.PI * 2;
const center = [0, 1, 0];

// Reusable, curved three-dimensional surfaces for crafted tattoo subjects.
// Their meshes are baked into the existing artwork batch, preserving selection.
function roundedSolid(width,height,depth,radius) {
  const x=-width/2,y=-height/2,r=Math.min(radius,width/2,height/2),shape=new THREE.Shape();
  shape.moveTo(x+r,y);shape.lineTo(x+width-r,y);shape.quadraticCurveTo(x+width,y,x+width,y+r);
  shape.lineTo(x+width,y+height-r);shape.quadraticCurveTo(x+width,y+height,x+width-r,y+height);
  shape.lineTo(x+r,y+height);shape.quadraticCurveTo(x,y+height,x,y+height-r);
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(shape,{depth:depth*.82,bevelEnabled:true,bevelSegments:6,
    bevelSize:Math.min(.025,r*.28),bevelThickness:depth*.09,curveSegments:14,steps:2});
  g.translate(0,0,-depth*.41);g.computeVertexNormals();return g;
}
// Shared restrained colour variation follows the sculpted solid's own surface;
// the same helper is used by the cassette layers and the ornamental cross.
function addCraftedSolid(b,geometry,position,base,light,shade) {
  const first=b.colors.length;
  b.add(geometry,position,[1,1,1],base);
  const p=geometry.attributes.position,n=geometry.attributes.normal,index=geometry.index;
  const count=index?index.count:p.count;
  const color=new THREE.Color(),original=new THREE.Color(base),bright=new THREE.Color(light),dark=new THREE.Color(shade);
  geometry.computeBoundingBox();
  const box=geometry.boundingBox,height=Math.max(.001,box.max.y-box.min.y);
  for(let i=0;i<count;i++) {
    const j=index?index.getX(i):i,y=(p.getY(j)-box.min.y)/height;
    const front=Math.max(0,n.getZ(j)),edge=1-Math.abs(n.getZ(j));
    color.copy(original).lerp(bright,.035+front*(.035+.07*y)).lerp(dark,.05*edge);
    const k=first+i*3;b.colors[k]=color.r;b.colors[k+1]=color.g;b.colors[k+2]=color.b;
  }
}

const cassetteShell=roundedSolid(1.98,1.20,.38,.13);
const cassetteInset=roundedSolid(1.67,.63,.055,.10);
const cassetteLabel=roundedSolid(1.31,.24,.025,.035);
const crossStem=roundedSolid(.30,1.85,.23,.11);
const crossArms=roundedSolid(1.16,.27,.23,.11);
const balanceBowl=new THREE.LatheGeometry([
  new THREE.Vector2(.025,-.105),new THREE.Vector2(.12,-.10),new THREE.Vector2(.23,-.075),
  new THREE.Vector2(.31,-.035),new THREE.Vector2(.35,.025),new THREE.Vector2(.35,.050),
  new THREE.Vector2(.31,.030),new THREE.Vector2(.23,-.005),new THREE.Vector2(.12,-.035),
  new THREE.Vector2(.025,-.045)
],32);
const balanceRim=new THREE.TorusGeometry(.35,.014,8,36);
// A rounded and tapered compass ray with a raised centre ridge. Reused for
// every dial, including the open rose and the larger ornamental points.
function compassRayGeometry() {
  const vertices=[],indices=[],rows=10,columns=6,layer=(rows+1)*(columns+1);
  for(let face=0;face<2;face++)for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++) {
    const t=y/rows,u=x/columns*2-1;
    const width=Math.pow(Math.sin(Math.PI*t),.72)*(1-.22*t);
    vertices.push(u*width,t,(face?-.10:.17)*Math.sin(Math.PI*t)*Math.sqrt(Math.max(0,1-u*u)));
    if(y<rows&&x<columns) {
      const a=face*layer+y*(columns+1)+x,b=a+columns+1;
      if(face) indices.push(a,b,a+1,a+1,b,b+1);
      else indices.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const compassRay=compassRayGeometry();
const helmetCrown=new THREE.SphereGeometry(1,36,22,0,Math.PI*2,0,Math.PI*.57);
function helmetGuard(side) {
  const s=new THREE.Shape(),x=v=>v*side;
  s.moveTo(x(.25),1.40);
  s.bezierCurveTo(x(.39),1.50,x(.53),1.43,x(.55),1.29);
  s.bezierCurveTo(x(.58),1.10,x(.49),.91,x(.33),.80);
  s.bezierCurveTo(x(.28),.78,x(.24),.84,x(.28),.93);
  s.bezierCurveTo(x(.36),1.10,x(.36),1.24,x(.25),1.40);
  const g=new THREE.ExtrudeGeometry(s,{depth:.10,bevelEnabled:true,bevelSize:.02,
    bevelThickness:.02,bevelSegments:3,curveSegments:16});g.computeVertexNormals();return g;
}
const helmetGuards=[helmetGuard(-1),helmetGuard(1)];
function shipHullGeometry() {
  const sections=[[-1.06,.04,.30,.10],[-.90,.20,.32,.18],
    [-.53,.30,.34,.22],[.20,.31,.34,.22],[.72,.22,.37,.19],[1.02,.04,.43,.10]];
  // Continuous profiles preserve the photographed ship's proportions while
  // smoothing the long transitions between bow, hull and stern.
  const profile=new THREE.CatmullRomCurve3(sections.map(([x,w,y])=>new THREE.Vector3(x,w,y)));
  const height=new THREE.CatmullRomCurve3(sections.map(([, , ,h])=>new THREE.Vector3(h,0,0)));
  const vertices=[],indices=[],segments=32,rows=30;
  for(let i=0;i<=rows;i++){
    const t=i/rows,p=profile.getPoint(t),h=height.getPoint(t).x;
    for(let j=0;j<=segments;j++){
      const a=j*tau/segments;vertices.push(p.x,p.z+Math.sin(a)*h,Math.cos(a)*p.y);
      if(i<rows&&j<segments){const k=i*(segments+1)+j;
        indices.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
function shipSailGeometry() {
  const p=[],idx=[],rows=12,cols=14,layer=(rows+1)*(cols+1);
  for(let back=0;back<2;back++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,spread=1-.18*v;
    p.push((u-.5)*spread,v,.10*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+(back?-.009:.009));
    if(j<rows&&i<cols){const a=back*layer+j*(cols+1)+i,b=a+cols+1;
      if(back)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b);}
  }
  for(let j=0;j<rows;j++)for(const i of [0,cols]){const a=j*(cols+1)+i,b=a+cols+1;
    idx.push(a,b,a+layer,b,b+layer,a+layer);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
const shipHull=shipHullGeometry(),shipSail=shipSailGeometry();
function tribalBlade(variant) {
  const s=new THREE.Shape();
  s.moveTo(.03,.03);
  if(variant===0) {
    s.bezierCurveTo(.17,.48,.58,.77,.68,1.30);
    s.bezierCurveTo(.76,1.70,.60,1.96,.27,1.96);
    s.bezierCurveTo(.49,1.79,.48,1.56,.30,1.48);
    s.bezierCurveTo(.60,1.49,.80,1.69,.69,2.03);
    s.bezierCurveTo(.91,1.91,1.01,1.65,.91,1.31);
    s.bezierCurveTo(.83,.89,.48,.53,.40,.22);
    s.lineTo(.63,.39);s.bezierCurveTo(.52,.17,.22,.06,.03,.03);
  } else {
    s.bezierCurveTo(.18,.47,.56,.72,.70,1.17);
    s.bezierCurveTo(.82,1.56,.72,1.92,.40,1.90);
    s.bezierCurveTo(.23,1.90,.20,1.72,.36,1.65);
    s.bezierCurveTo(.02,1.66,.11,2.08,.48,2.08);
    s.bezierCurveTo(.93,2.08,1.00,1.64,.86,1.21);
    s.bezierCurveTo(.76,.84,.52,.52,.42,.23);
    s.lineTo(.80,.53);s.bezierCurveTo(.63,.20,.25,.07,.03,.03);
  }
  const g=new THREE.ExtrudeGeometry(s,{depth:.17,bevelEnabled:true,bevelSize:.025,
    bevelThickness:.025,bevelSegments:3,curveSegments:16});g.translate(0,0,-.085);g.computeVertexNormals();return g;
}
const tribalBlades=[tribalBlade(0),tribalBlade(1)];
function mandalaPetalGeometry() {
  const s=new THREE.Shape();s.moveTo(0,0);
  s.bezierCurveTo(.13,.06,.16,.19,0,.35);
  s.bezierCurveTo(-.16,.19,-.13,.06,0,0);
  const g=new THREE.ExtrudeGeometry(s,{depth:.065,bevelEnabled:true,bevelSize:.012,
    bevelThickness:.012,bevelSegments:3,curveSegments:14});g.translate(0,0,-.032);
  g.computeVertexNormals();return g;
}
const mandalaPetal=mandalaPetalGeometry();
function crownGeometry() {
  const s=new THREE.Shape();s.moveTo(-.30,0);s.lineTo(-.34,.23);
  s.bezierCurveTo(-.42,.36,-.29,.40,-.22,.31);s.lineTo(-.14,.17);
  s.quadraticCurveTo(-.06,.27,0,.39);s.quadraticCurveTo(.06,.27,.14,.17);
  s.lineTo(.22,.31);s.bezierCurveTo(.29,.40,.42,.36,.34,.23);
  s.lineTo(.30,0);s.quadraticCurveTo(0,.07,-.30,0);
  const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.018,
    bevelThickness:.018,bevelSegments:3,curveSegments:12});g.computeVertexNormals();return g;
}
const skullCrown=crownGeometry();
function greenSmileGeometry() {
  const s=new THREE.Shape();s.moveTo(-.39,1.03);
  s.bezierCurveTo(-.25,.96,.20,.94,.39,1.06);
  s.bezierCurveTo(.30,.85,-.18,.79,-.39,1.03);
  const g=new THREE.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelSize:.012,
    bevelThickness:.012,bevelSegments:3,curveSegments:14});g.computeVertexNormals();return g;
}
const greenSmile=greenSmileGeometry();
function fullMoonGeometry() {
  const g=new THREE.SphereGeometry(1,48,32),p=g.attributes.position;
  const craters=[[-.42,.31,.85,.14],[.29,.43,.85,.11],[.22,-.28,.93,.13],
    [-.35,-.30,.89,.09],[.02,.06,1,.08],[.57,-.06,.82,.07]];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let depression=0;
    for(const [cx,cy,cz,r] of craters) {
      const d=Math.hypot(x-cx,y-cy,z-cz)/r;
      depression+=.022*Math.exp(-d*d*2);
    }
    const detail=.004*Math.sin(x*39+y*23)*Math.sin(z*41-y*17);
    p.setXYZ(i,x*(1-depression+detail),y*(1-depression+detail),z*(1-depression+detail));
  }
  p.needsUpdate=true;g.computeVertexNormals();return g;
}
const fullMoon=fullMoonGeometry();
const smallBoneSphere=new THREE.SphereGeometry(1,10,8);
const smallBoneRod=new THREE.CylinderGeometry(1,1,1,6,1);

function heart(b,seed,workId) {
  if(workId==='wix-upload-2024-008') {
    // The photographed rose is accompanied by two overlapping calligraphic
    // heart outlines, not a filled red emblem. The strokes remain sculptural.
    for(const [x,y,s,tilt] of [[-.32,1.16,.63,.18],[.33,.82,.54,-.20]]) {
      const c=Math.cos(tilt),sine=Math.sin(tilt),points=[];
      for(let i=0;i<=72;i++) {
        const a=i*tau/72,u=.0625*16*Math.sin(a)**3,
          v=.0625*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a));
        points.push([x+s*(u*c-v*sine),y+s*(u*sine+v*c),.035*Math.sin(a)]);
      }
      b.path(points,.025,'#575251');
    }
    return;
  }
  const first=b.colors.length;
  sculptHeart(b,coral);
  if(workId==='wix-upload-2026-040') {
    // The original is a rainbow surrounding the bear: keep those bands on the
    // curved, solid heart itself instead of placing a flat picture in space.
    const palette=['#6d98b3','#7fb18b','#d0b66a','#c78372','#aa6979'].map(c=>new THREE.Color(c));
    const tint=new THREE.Color();
    for(let i=first;i<b.colors.length;i+=3) {
      const x=b.positions[i], y=b.positions[i+1]-1;
      const t=THREE.MathUtils.clamp((Math.hypot(x,y*.95)-.32)/.75,0,.9999)*(palette.length-1);
      const n=Math.floor(t);tint.copy(palette[n]).lerp(palette[n+1],t-n);
      b.colors[i]=tint.r;b.colors[i+1]=tint.g;b.colors[i+2]=tint.b;
    }
  }
}

// Stable proportions give each tattoo its own sculpted face rather than
// cloning one shared portrait. The same work always produces the same model.
function identityFactors(seed) {
  let value=(Number(seed) || 1) >>> 0;
  return () => { value=(Math.imul(value,1664525)+1013904223)>>>0; return value/4294967296; };
}

function embracingSkeletons(b,seed) {
  const bone='#c6bdb1',light='#ddd1c0',dark='#918980';
  // The pair shares compact smooth primitives and lower-sided tubes. The
  // existing batch still combines everything into one draw call.
  const target=b;
  b={
    ball:(pos,size,color,rotation=[0,0,0])=>target.add(smallBoneSphere,pos,size,color,rotation),
    rod:(a,z,base,tip,color)=>{
      const start=new THREE.Vector3(...a),end=new THREE.Vector3(...z),dir=end.clone().sub(start),length=dir.length();
      if(length<.00001)return;
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
      const radius=(base+tip)*.5;
      target.add(smallBoneRod,start.add(end).multiplyScalar(.5).toArray(),[radius,length,radius],color,[0,0,0],q);
    },
    path:(points,radius,color)=>{
      const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
      const g=new THREE.TubeGeometry(curve,Math.max(4,points.length*2),radius,4,false);
      target.add(g,[0,0,0],[1,1,1],color);g.dispose();
    }
  };
  // Smaller sculpted skulls preserve sockets, jaw and individual teeth while
  // avoiding the full-resolution implicit head mesh twice per tattoo.
  function head(x,y,scale,angle,id) {
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,angle));
    const at=p=>new THREE.Vector3(...p).multiplyScalar(scale).applyQuaternion(q).add(new THREE.Vector3(x,y,0)).toArray();
    const variation=(id%7)*.006;
    const broad=x<0;
    const socket=broad?.182:.15, chin=broad?.42:.325;
    const ball=(pos,size,color)=>b.ball(at(pos),size.map(v=>v*scale),color,[0,0,angle]);
    const line=(pts,r,color)=>b.path(pts.map(at),r*scale,color);
    ball([0,1.92,0],[(broad?.64:.55)+variation,broad?.69:.78,.46],bone);
    ball([0,1.35,.10],[chin,.26,.34],bone);
    for(const side of [-1,1]) {
      ball([side*.24,1.87,.407],[socket,broad?.127:.179,.053],'#383637');
      ball([side*.35,1.55,.27],[.11,.16,.12],bone);
      line([[side*.08,2.02,.42],[side*.24,2.06,.40],[side*.38,1.99,.33]],.022,light);
      line([[side*.13,1.70,.42],[side*.26,1.63,.40],[side*.37,1.68,.31]],.015,dark);
    }
    ball([0,1.59,.44],[.075,.105,.025],'#383637');
    ball([0,1.35,.418],[.31,.07,.035],'#514c4a');
    for(let i=0;i<8;i++) {
      const t=(i-3.5)/3.5,px=t*.27,pz=.445-.035*t*t;
      ball([px,1.39,pz],[.032,.054,.025],light);
      ball([px,1.30,pz],[.030,.038,.024],bone);
    }
  }
  head(-.35,1.18,.34,.24,(Number(seed)||1)+139);
  head(.34,1.30,.36,-.11,(Number(seed)||1)+977);

  function skeleton(x,raise,turn) {
    const p=(u,v,z=0)=>[x+u,v+raise,z];
    // Neck, articulated spine and shoulder blades.
    b.rod(p(0,1.51),p(0,1.36),.035,.031,bone);
    b.path([p(0,1.36),p(-.015,1.15),p(.015,.95),p(0,.77)],.026,bone);
    for(let i=0;i<7;i++) b.ball(p(0,1.29-i*.072,.005),[.038,.027,.038],i%2?bone:light);
    b.path([p(-.33,1.39),p(-.16,1.43),p(0,1.36),p(.16,1.43),p(.33,1.39)],.026,light);
    b.path([p(0,1.34,.035),p(0,1.23,.05),p(0,1.10,.04)],.030,bone);
    // Six pairs of curved ribs wrap behind the body for depth.
    for(let i=0;i<6;i++){
      const y=1.31-i*.074,w=.27-i*.021;
      for(const side of [-1,1])b.path([p(0,y,.04),p(side*w*.55,y+.016,.075),
        p(side*w,y-.055,.02),p(side*w*.78,y-.12,-.07),p(side*.035,y-.10,-.075)],.014,bone);
    }
    // Joined iliac bones leave an opening in the middle of the pelvis.
    for(const side of [-1,1]){
      b.path([p(side*.02,.82),p(side*.15,.88),p(side*.22,.78),p(side*.16,.66),
        p(side*.035,.67)],.032,bone);
      b.ball(p(side*.16,.68),[.043,.043,.041],light);
      const hip=p(side*.16,.66),knee=p(side*(.20+turn*.035),.38,.015),ankle=p(side*(.22+turn*.05),.08,.035);
      b.rod(hip,knee,.043,.031,bone);b.ball(knee,[.042,.037,.040],light);
      b.rod(knee,ankle,.027,.022,bone);
      b.rod(p(side*(.25+turn*.035),.36,-.01),p(side*(.27+turn*.05),.09,.005),.013,.012,dark);
      b.path([ankle,p(side*(.23+turn*.05),.04,.12),p(side*(.25+turn*.05),.04,.21)],.020,bone);
    }
  }
  skeleton(-.35,0,-1);skeleton(.34,.06,1);

  // The near arms cross the other person's shoulders; distal finger bones
  // curl around the shoulder rather than ending as disconnected spheres.
  const arms=[
    [[-.66,1.39,-.03],[-.78,1.15,.02],[-.49,1.02,.19],[.05,1.30,.18]],
    [[-.04,1.39,.02],[.12,1.31,.18],[.43,1.36,.20],[.57,1.48,.17]],
    [[.66,1.45,-.04],[.79,1.21,.02],[.51,1.04,.23],[-.03,1.32,.21]],
    [[.03,1.45,.01],[-.14,1.36,.14],[-.42,1.40,.15],[-.55,1.48,.13]]
  ];
  for(const [shoulder,elbow,wrist,tip] of arms) {
    b.ball(shoulder,[.045,.044,.043],light);b.rod(shoulder,elbow,.036,.027,bone);
    b.ball(elbow,[.034,.034,.034],light);b.rod(elbow,wrist,.024,.017,bone);
    b.rod([elbow[0]+.028,elbow[1],elbow[2]-.015],[wrist[0]+.018,wrist[1],wrist[2]-.015],.012,.010,dark);
    b.ball(wrist,[.031,.029,.025],bone);b.path([wrist,tip],.017,bone);
    for(let j=0;j<4;j++){
      const dx=(j-1.5)*.021;
      b.path([[tip[0]+dx,tip[1],tip[2]],[tip[0]+dx*1.2,tip[1]+.045,tip[2]+.015],
        [tip[0]+dx*1.35,tip[1]+.075,tip[2]+.004]],.007,light);
    }
  }
}

// Collected skulls keep their artwork-specific anatomy even while an optional
// GLB is loading. The sleeve is a double portrait, not a single generic head.
const skullProfiles={
  '2024-016':{width:.69,height:.66,jaw:.46,eyeW:.192,eyeH:.16,bone:'#bba58a',mark:'clock'},
  '2024-029':{width:.62,height:.77,jaw:.35,eyeW:.171,eyeH:.20,bone:'#b2b3af'},
  '2024-034':{width:.615,height:.82,jaw:.405,eyeW:.18,eyeH:.16,bone:'#d0c6b6'},
  '2024-043':{width:.56,height:.87,jaw:.36,eyeW:.162,eyeH:.19,bone:'#b6a198',mark:'portrait'},
  '2024-044':{width:.65,height:.78,jaw:.415,eyeW:.201,eyeH:.153,bone:'#ded3c1',mark:'stars'},
  '2025-014':{width:.565,height:.75,jaw:.34,eyeW:.167,eyeH:.185,bone:'#ccc5be'},
  '2025-024':{width:.635,height:.71,jaw:.445,eyeW:.184,eyeH:.147,bone:'#b6b2ad'},
  '2025-026':{width:.59,height:.68,jaw:.39,eyeW:.196,eyeH:.178,bone:'#d6c8be'}
};

function skull(target,identitySeed,workId) {
  if(workId==='wix-upload-2024-022') { embracingSkeletons(target,identitySeed);return; }
  const profile=skullProfiles[workId?.replace('wix-upload-','')] || {};
  if(profile.mark==='stars'){
    sculptCranium(target,identitySeed,workId,profile,[.22,2.23,-.13],1,-.28,-.17);
    sculptCranium(target,identitySeed+31,workId,
      {width:.58,height:.72,jaw:.34,eyeW:.161,eyeH:.195,bone:'#aba49c'},
      [-.36,1.14,.07],.74,.37,.45);
    return;
  }
  sculptCranium(target,identitySeed,workId,profile,[0,1.86,0],1,profile.mark==='portrait'?.21:0,0);
}

function sculptCranium(target,identitySeed,workId,profile,origin,size,yaw,tilt) {
  // Transform the full head, including cavities and relief, in a single batch.
  const orientation=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,tilt));
  const offset=new THREE.Vector3(...origin);
  const place=([x,y,z])=>new THREE.Vector3(x,y-1.38,z).multiplyScalar(size).applyQuaternion(orientation).add(offset).toArray();
  const rotate=(r=[0,0,0])=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)).premultiply(orientation);
  const dimensions=values=>values.map(x=>x*size);
  const b={
    colors:target.colors,
    add:(geo,pos,scale,color,r)=>target.add(geo,place(pos),dimensions(scale),color,undefined,rotate(r)),
    ball:(pos,radii,color,r)=>target.ball(place(pos),dimensions(radii),color,new THREE.Euler().setFromQuaternion(rotate(r)).toArray().slice(0,3)),
    path:(points,radius,color)=>target.path(points.map(place),radius*size,color),
    ring:(pos,radius,tube,color)=>target.ring(place(pos),radius*size,tube*size,color,[0,yaw,tilt])
  };
  const rand=identityFactors(identitySeed);
  const {width=.545+rand()*.145,height=.68+rand()*.19,jaw=.345+rand()*.11,
    eyeW=.16+rand()*.045,eyeH=.14+rand()*.06,bone='#c8beb0',mark}=profile;
  const eyeX=width*.412, eyeY=1.38+rand()*.035;
  const depth=.49+rand()*.04, shadow='#302e35', edge=mark==='clock'?'#79614b':'#817873';
  // Cranium, upper palate, zygomatic arches and chin intersect as one bone.
  // The mandible is narrower than the cranial vault, as in the source tattoos.
  const bones=[[0,1.47,-.025,width,height,depth],
    [0,1.06,.15,jaw,.30,.36], [0,.72,.08,jaw*.94,.19,.35],
    [0,.86,.25,jaw*.88,.17,.29]], sockets=[];
  for(const side of [-1,1]) {
    bones.push([side*(jaw*.91),1.13,.19,.14,.20,.25]);
    bones.push([side*(jaw*.86),.83,.15,.10,.23,.19]);
    // Deep sockets are cut into the bone. Dark surfaces sit at the rear of
    // those cavities instead of bulging outward like artificial eyeballs.
    sockets.push([side*eyeX,eyeY,.47,eyeW,eyeH,.31]);
    b.ball([side*eyeX,eyeY,.185],[eyeW*.86,eyeH*.86,.035],shadow);
  }
  // Nasal aperture and temporal hollows are recessed, with rounded edges.
  sockets.push([0,1.09,.46,.105,.155,.29]);
  b.ball([0,1.095,.185],[.083,.125,.035],shadow);
  addOrganicPortrait(b,bones,sockets,bone,mark==='portrait'?{sideColour:'#e3d3bd'}:{});
  if(mark==='clock') {
    // The brass dial is recessed into one orbit. Two concentric arcs and
    // radial spokes echo the separate mechanical sculpture from this work.
    const x=-eyeX,y=eyeY;
    b.ring([x,y,.405],.18,.027,'#6b5042');
    b.ring([x,y,.427],.147,.009,'#d5ab6e');
    for(let i=0;i<12;i++){
      const a=i*tau/12,dx=Math.cos(a),dy=Math.sin(a);
      b.path([[x+.122*dx,y+.122*dy,.425],[x+.157*dx,y+.157*dy,.425]],.007,'#d5ab6e');
    }
    b.path([[x-.086,y+.062,.427],[x,y,.445],[x+.041,y+.119,.426]],.013,'#d5ab6e');
    b.ball([x,y,.451],[.024,.024,.017],'#e6c899');
  } else if(mark==='portrait') {
    // The tattoo pairs a single living eye with an exposed bone socket.
    const x=-eyeX,y=eyeY;
    b.ball([x,y,.382],[.165,.081,.055],'#d6c9b9');
    b.ball([x,y,.431],[.066,.065,.016],'#806f60');
    b.ball([x,y,.445],[.041,.044,.011],shadow);
    b.ball([x-.016,y+.017,.455],[.012,.012,.007],'#fff1d9');
    b.path([[x-.157,y,.392],[x,y+.083,.441],[x+.16,y,.419]],.015,shadow);
    for(let i=-2;i<=2;i++) {
      const u=x+i*.053,v=y-.116+.007*i*i;
      b.path([[u-.026,v,.415],[u,v-.046,.426],[u+.026,v,.429]],.009,shadow);
    }
    // Swept locks echo the asymmetrical portrait framing the skull.
    for(let i=0;i<5;i++){
      const d=i*.041;
      b.path([[.18,2.19,-.05],[-.18,2.27-d,.04],[-.55-d,1.77,.11],
        [-.57-d,1.28,.18],[-.47-d,.87,.26],[-.66-d,.57,.10]],.078-i*.007,i%2?'#494249':'#302e35');
    }
  } else if(mark==='stars') {
    // Four-point highlights in relief, on the orbital opening and above it.
    for(const [x,y,z,r] of [[eyeX,eyeY,.435,.145],[eyeX+.114,eyeY-.052,.41,.044],[-.23,2.36,0,.124],[-.015,2.40,0,.054]]){
      b.ball([x,y,z],[r*.20,r*1.27,r*.16],'#fff0d0');
      b.ball([x,y,z],[r*.73,r*.19,r*.15],'#fff0d0');
    }
  }
  // Subtle sculpted bone ridges run around sockets and into cheek arches.
  for(const side of [-1,1]) {
    const x=side*eyeX;
    b.path([[x-side*eyeW*.86,eyeY+.075,.405],[x,eyeY+eyeH*.91,.42],
      [x+side*eyeW*.85,eyeY+.07,.365]],.020,edge);
    b.path([[side*.105,1.10,.43],[side*.18,1.01,.41],[side*.31,1.04,.35],
      [side*.39,1.11,.28]],.018,edge);
    b.path([[side*.36,1.03,.30],[side*.40,.88,.29],[side*.32,.70,.35]],.014,edge);
  }
  // Two rows of independently rounded teeth follow the dental arch.
  const arch=jaw*.79;
  b.ball([0,.86,.505],[arch+.02,.074,.035],shadow);
  const toothCount=jaw>.43?12:jaw<.37?8:10;
  for(let i=0;i<toothCount;i++) {
    const t=(i-(toothCount-1)/2)/((toothCount-1)/2), x=t*arch;
    const z=.548-.055*t*t, tw=(1-.24*Math.abs(t))*arch/(toothCount-1);
    const toothTone=i%3===0?'#d5cbbb':'#c8beb0';
    b.ball([x,.895,z],[tw,.072,.038],toothTone,[0,0,-t*.08]);
    b.ball([x,.806,z-.002],[tw*.93,.047,.036],toothTone,[0,0,t*.06]);
    b.path([[x,.85,z+.034],[x,.84,z+.036]],.0045,shadow);
  }
  // Vary fissures and proportions deterministically between different works.
  const side=mark==='portrait'?1:rand()>.5?1:-1, x=side*(.10+rand()*.16);
  const fissure=(u,v)=>[u,1.47+height*v,depth*Math.sqrt(Math.max(0,1-(u/width)**2-v*v))-.023];
  b.path([fissure(x,.76),fissure(x+side*.065,.62),fissure(x+side*.018,.55),
    fissure(x+side*.13,.38)],.008,edge);
  if(workId==='wix-upload-2025-024') {
    // The source skull wears a small ornamental crown above the brow.
    b.add(skullCrown,[0,2.13,-.02],[1,1,1],'#99918b');
    b.path([[-.28,2.16,.16],[0,2.20,.17],[.28,2.16,.16]],.013,'#c1b7aa');
    b.ball([0,2.52,.07],[.043,.043,.04],'#c1b7aa');
  }
}

function web(b) {
  const point = (i,r) => [Math.cos(i*tau/9)*r,1.15+Math.sin(i*tau/9)*r,.14*(1-r)];
  for(let i=0;i<9;i++) {
    b.rod(point(i,0),point(i,1.1),.024,.018,silver);
    for(const r of [.28,.54,.79,1.02]) b.path([point(i,r),point(i+.5,r*.87),point(i+1,r)],.018,pale);
  }
}

function eye(b,seed,workId) {
  if(workId==='wix-upload-2024-018') {
    // The photographed compass has an anatomical eye with a clock iris,
    // rather than the separate Egyptian symbol used by another tattoo.
    const skin='#9e928b', crease='#504a49',white='#d6d0c4',iris='#928578',dark='#343235';
    b.ball([0,1.05,0],[.72,.39,.18],skin);
    b.ball([0,1.08,.10],[.58,.25,.15],white);
    b.ball([0,1.08,.225],[.225,.225,.055],iris);
    b.ring([0,1.08,.27],.21,.012,dark);
    for(let i=0;i<32;i++) {
      const a=i*tau/32,major=i%4===0, r1=major?.139:.163;
      b.rod([Math.sin(a)*r1,1.08+Math.cos(a)*r1,.277],
        [Math.sin(a)*.195,1.08+Math.cos(a)*.195,.277],major?.008:.004,major?.008:.004,dark);
    }
    b.ball([0,1.08,.28],[.075,.080,.018],dark);
    b.ball([-.034,1.13,.30],[.018,.024,.008],white);
    b.path([[-.63,1.08,.12],[-.39,1.30,.24],[0,1.38,.25],[.39,1.30,.24],[.63,1.08,.12]],.033,crease);
    b.path([[-.63,1.08,.12],[-.35,.88,.22],[0,.83,.24],[.35,.88,.22],[.63,1.08,.12]],.025,skin);
    for(let i=0;i<13;i++) {
      const x=-.48+i*.08, y=1.27+.10*(1-(x/.5)**2);
      b.path([[x,y,.20],[x*1.12,y+.10,.20],[x*1.19,y+.17,.16]],.007,dark);
    }
    return;
  }
  b.path([[-.93,1,0],[-.5,1.42,.1],[.12,1.51,.18],[.63,1.3,.08],[.96,1,0],[.28,.73,.1],[-.36,.74,.1],[-.93,1,0]],.075,brass);
  b.ball([0,1.1,.12],[.34,.29,.15],'#d0c5b5');
  b.ball([0,1.10,.25],[.20,.20,.045],'#8c827a');
  b.ring([0,1.10,.294],.185,.010,'#4c4647');
  for(let i=0;i<16;i++) {
    const a=i*tau/16,x=Math.cos(a),y=Math.sin(a);
    b.rod([x*.12,1.10+y*.12,.294],[x*.17,1.10+y*.17,.29],.003,.003,'#b9afa3');
  }
  b.ball([0,1.10,.288],[.095,.13,.035],ink);
  b.ball([-.035,1.16,.318],[.025,.032,.01],pale);
  b.path([[-.90,1.31,.04],[-.42,1.56,.10],[.08,1.65,.12],[.52,1.48,.07],[.93,1.18,.02]],.035,ink);
  b.path([[-.28,.77,.02],[-.31,.34,.08],[-.57,.1,.1]],.07,ink);
  b.path([[.31,.74,0],[.38,.45,.02],[.78,.3,.01],[.87,.5,0],[.72,.57,.03],[.57,.51,.05]],.045,ink);
  b.path([[.12,.73,.01],[.10,.35,.04],[.16,.14,.05],[.38,.03,.06],[.52,.17,.05],[.46,.29,.05],[.37,.26,.06]],.036,ink);
}

// Fine tapered filaments are batched instead of creating hundreds of tubes.
function portraitStrands(b,strands,colour) {
  const positions=[];
  for(const [a,m,z,w] of strands) {
    const rings=[a,m,z].map((p,i)=>{
      const r=w*[1,.62,.02][i];
      return [[p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]],[p[0],p[1],p[2]+r]];
    });
    for(let j=0;j<2;j++)for(let k=0;k<3;k++) {
      const n=(k+1)%3;
      positions.push(...rings[j][k],...rings[j][n],...rings[j+1][n],
        ...rings[j][k],...rings[j+1][n],...rings[j+1][k]);
    }
  }
  if(!positions.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  b.add(geometry,[0,0,0],[1,1,1],colour);
  geometry.dispose();
}

function portraitHair(b,style) {
  const rand=identityFactors(style==='man'?12345:style==='elder'?9182:style==='tiger'?6531:7329);
  const elder=style==='elder', man=style==='man', groups=[[],[]];
  if(!elder) for(let i=0;i<(man?135:115);i++) {
    const x=(rand()-.5)*.88, edge=Math.abs(x)/.44;
    const y=1.78+rand()*.12, z=.13+rand()*.035;
    const rise=(man?.15:.21)*(1-.42*edge)*(.75+rand()*.5), sweep=man?.07:.03;
    groups[i%2].push([[x,y,z],[x+sweep*.55,y+rise*.6,z+.012],
      [x+sweep,y+rise,z-.05],.002+rand()*.002]);
  }
  if(!man&&!elder)for(let i=0;i<65;i++) {
    const side=i%2?1:-1, x=side*(.43+rand()*.16), y=1.73-rand()*.22;
    const length=.30+rand()*.55;
    groups[i%2].push([[x,y,.045],[x+side*.025,y-length*.5,.075],
      [x+side*(rand()-.25)*.06,y-length,.055],.002+rand()*.002]);
  }
  if(man)for(let i=0;i<170;i++) {
    const x=(rand()-.5)*(man?.67:.77), t=Math.abs(x)/(man?.335:.385);
    const y=(man?.88:.82)-rand()*(man?.20:.28)-.08*t;
    const z=(man?.42:.38)-.09*t, length=(man?.035:.10)+rand()*(man?.055:.13);
    groups[i%2].push([[x,y,z],[x+(rand()-.5)*.018,y-length*.5,z+.008],
      [x+(rand()-.5)*.028,y-length,z-.02],.0015+rand()*.002]);
  }
  const shades=elder?['#aaa59d','#77736e']:man?['#514d4b','#68615d']:['#514742','#6a5b52'];
  groups.forEach((strands,i)=>portraitStrands(b,strands,shades[i]));
}

// A tapered beard surface with swept strands, attached to the photographed
// older face. It replaces the disconnected round mass below the mouth.
function elderBeard(b) {
  const p=[],index=[],rows=28,cols=24,layer=(rows+1)*(cols+1);
  const point=(u,t,back=false)=>{
    const width=.46*(1-.30*t),x=u*width,y=1.01-.72*t+.035*t*Math.cos(u*5);
    const z=.24+.19*(1-u*u)-.07*t+.009*Math.sin(u*27+t*8)+(back?-.045:0);
    return [x,y,z];
  };
  for(let side=0;side<2;side++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    p.push(...point(i/cols*2-1,j/rows,side===1));
    if(i<cols&&j<rows){const a=side*layer+j*(cols+1)+i,c=a+cols+1;
      if(side)index.push(a,a+1,c,a+1,c+1,c);else index.push(a,c,a+1,a+1,c,c+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(index);g.computeVertexNormals();b.add(g,[0,0,0],[1,1,1],'#756f6b');g.dispose();
  const hairs=[[],[]],random=identityFactors(190421);
  for(let i=0;i<450;i++){
    const u=(random()-.5)*1.9,t=random()*.84,end=Math.min(.98,t+.12+random()*.17);
    const v=Math.max(-.98,Math.min(.98,u+Math.sin(t*4+u*3)*.06));
    const a=point(u,t),m=point((u+v)/2,(t+end)/2),z=point(v,end);
    a[2]+=.008;m[2]+=.012;z[2]+=.008;
    hairs[i%2].push([a,m,z,.0015+random()*.002]);
  }
  portraitStrands(b,hairs[0],'#aaa29a');portraitStrands(b,hairs[1],'#514c4b');
  for(const side of [-1,1]) {
    b.path([[side*.035,1.035,.46],[side*.13,1.025,.46],[side*.24,1.00,.42]],.014,'#8f8982');
    b.path([[side*.21,1.34,.37],[side*.25,1.28,.38],[side*.24,1.18,.38]],.008,'#6b625e');
  }
}

// Reference-specific interpretation of the photographed subject: no 2D photo
// is projected into the scene, and a mask or symbol is never turned into a
// different person just because it uses the catalogue's historical face code.
function photographedFace(b,workId) {
  const paleBone='#c9c3b8', inkLine='#28292b', dark='#373739', light='#c2bcb2';
  if(workId==='wix-upload-2025-029') {
    // The source is a small smiling symbol with crossed-out eyes, not a portrait.
    b.ball([0,1.14,0],[.57,.57,.25],'#b8b3a9');
    b.ring([0,1.14,.19],.52,.035,inkLine);
    for(const side of [-1,1]) {
      const x=side*.21;
      b.path([[x-.09,1.38,.23],[x+.09,1.20,.23]],.035,inkLine);
      b.path([[x-.09,1.20,.23],[x+.09,1.38,.23]],.035,inkLine);
    }
    b.path([[-.29,.98,.24],[-.11,.89,.27],[.12,.90,.27],[.30,1.00,.24]],.028,inkLine);
    return true;
  }
  if(workId==='wix-upload-2026-039') {
    // Carved mask from the same photo as the bird and turtle: recessed eyes,
    // raised nose and joined chin are sculpted into one continuous volume.
    const forms=[[0,1.20,0,.54,.68,.24],[0,.89,.05,.39,.34,.22],
      [0,1.17,.18,.095,.20,.12],[-.24,1.52,.15,.20,.09,.12],[.24,1.52,.15,.20,.09,.12],
      [-.24,1.05,.13,.16,.14,.12],[.24,1.05,.13,.16,.14,.12]];
    const cuts=[[-.22,1.37,.27,.12,.065,.12],[.22,1.37,.27,.12,.065,.12],
      [0,.94,.27,.21,.055,.09]];
    addOrganicPortrait(b,forms,cuts,dark);
    for(const side of [-1,1]) {
      const paths=[
        [[.06,1.77,.16],[.23,1.69,.22],[.39,1.55,.17]],
        [[.10,1.53,.23],[.26,1.60,.24],[.42,1.50,.15]],
        [[.08,1.37,.25],[.22,1.43,.26],[.37,1.36,.19],[.22,1.31,.25],[.08,1.37,.25]],
        [[.06,1.20,.27],[.29,1.17,.24],[.39,1.04,.15],[.23,.97,.22],[.10,1.04,.25]],
        [[.03,.86,.25],[.21,.81,.22],[.29,.69,.16]]
      ];
      for(const points of paths)b.path(points.map(([x,y,z])=>[side*x,y,z]),.018,light);
      b.ball([side*.22,1.37,.16],[.038,.025,.015],paleBone);
      b.path([[side*.08,1.08,.29],[side*.17,1.11,.31],[side*.31,1.07,.26],
        [side*.33,.99,.23],[side*.20,.95,.28]],.013,light);
    }
    b.path([[-.22,.88,.25],[0,.95,.27],[.22,.88,.25]],.026,paleBone);
    return true;
  }
  const isMan=workId==='wix-upload-2024-006';
  const isElder=workId==='wix-upload-2024-041';
  const isSkull=workId==='wix-upload-2024-043';
  const isTiger=workId==='wix-upload-2026-070';
  if(!isMan&&!isElder&&!isSkull&&!isTiger)return false;
  const width=isMan?.53:isElder?.58:.54, height=isMan?.82:isElder?.80:.73;
  const skin=isTiger?'#bd947a':isMan?'#aaa39d':'#a8a49e';
  const hair=isTiger?'#443a37':isMan?'#343235':'#292b2e';
  const eyeY=isMan?1.43:isElder?1.41:1.43, eyeX=isMan?.225:.235;
  const cavities=isSkull?[[eyeX,eyeY,.41,.13,.11,.18]]:[];
  // Forehead, bridge and nose are one surface; a softer chin establishes age
  // and silhouette without a collection of floating facial spheres.
  addSculptedFace(b,width,height,skin,
    isSkull?{sideColour:paleBone}:isTiger?{sideColour:'#c78c50'}:isMan?{beardColour:'#45413e'}:{});
  if(isElder) {
    b.ball([0,1.36,-.23],[.74,.94,.32],hair);
    for(const side of [-1,1])b.path([[side*.44,1.91,.02],[side*.67,1.61,.03],[side*.61,.75,.09]],.12,hair);
  } else {
    // The man's short hair sits close to the scalp; longer hair retains the
    // silhouette of the corresponding photographed subjects.
    if(!isMan) {
      b.ball([0,1.72,-.17],[width*1.10,.43,.33],hair);
      for(const side of [-1,1])
        b.path([[side*.42,1.81,-.02],[side*.59,1.46,0],[side*.62,.70,.04]],.10,hair);
    }
  }
  if(!isMan) portraitHair(b,isElder?'elder':isTiger?'tiger':'skull');
  for(const side of [-1,1]) {
    if(isSkull&&side===1) {
      b.ball([eyeX,eyeY,.39],[.112,.095,.10],inkLine);
      b.path([[.10,1.56,.34],[.24,1.59,.32],[.40,1.51,.25]],.020,paleBone);
      continue;
    }
    if(isElder) {
      b.path([[side*(eyeX-.10),eyeY,.40],[side*eyeX,eyeY-.025,.425],[side*(eyeX+.10),eyeY,.39]],.018,inkLine);
    } else if(isMan) {
      // Half-closed eyes and understated highlights match the smiling portrait.
      b.ball([side*eyeX,eyeY,.347],[.092,.029,.022],'#aaa29c');
      b.ball([side*eyeX,eyeY,.367],[.026,.025,.010],'#55504d');
      b.ball([side*eyeX,eyeY,.377],[.012,.020,.006],inkLine);
      b.ball([side*(eyeX-.008),eyeY+.008,.383],[.004,.005,.003],'#d8d1c8');
    } else {
      b.ball([side*eyeX,eyeY,.37],[.105,.052,.06],'#d5cec0');
      b.ball([side*eyeX,eyeY,.427],[.038,.041,.015],isTiger?'#6b9b78':'#514d48');
      b.ball([side*eyeX,eyeY,.440],[.018,.030,.009],inkLine);
      b.ball([side*(eyeX-.012),eyeY+.016,.449],[.008,.010,.005],'#f1eee3');
    }
    if(!isElder) {
      const depth=isMan?.373:.407, thick=isMan?.005:.009;
      b.path([[side*(eyeX-.095),eyeY+.004,depth],[side*eyeX,eyeY+(isMan?.030:.057),depth+.006],
        [side*(eyeX+.095),eyeY+.004,depth-.025]],thick,isMan?'#655d59':isTiger?'#846b5d':'#78716b');
      b.path([[side*(eyeX-.080),eyeY-.018,depth],[side*eyeX,eyeY-(isMan?.030:.050),depth+.005],
        [side*(eyeX+.080),eyeY-.016,depth-.025]],isMan?.004:.006,isMan?'#8d8079':isTiger?'#a27a69':'#8f8780');
    }
    if(!isMan) b.path([[side*.09,eyeY+.14,.38],[side*eyeX,eyeY+.18,.36],[side*.40,eyeY+.12,.25]],.012,hair);
    if(isElder)for(let i=0;i<2;i++)b.path([[side*.13,eyeY-.10-i*.04,.39],[side*.27,eyeY-.12-i*.04,.37],[side*.38,eyeY-.07-i*.04,.28]],.008,'#77736e');
  }
  if(isElder) {
    elderBeard(b);
  }
  if(isMan) {
    // Hundreds of fine individual eyebrow and moustache hairs sit close to
    // the surface, instead of two dark tubular strokes.
    const strands=[], rand=identityFactors(17419);
    for(const side of [-1,1]) {
      for(let j=0;j<115;j++) {
        const x=.12+rand()*.26, y=1.565+.035*Math.sin((x-.12)/.26*Math.PI)+(rand()-.5)*.024;
        const z=.015+.405*Math.sqrt(Math.max(.01,1-(x/width)**2-((y-1.23)/height)**2))+.026, dx=.014+rand()*.015;
        strands.push([[side*x,y,z],[side*(x+dx*.5),y+.012,z-.002],[side*(x+dx),y+.015,z-.004],.0014+rand()*.001]);
      }
      for(let j=0;j<90;j++) {
        const x=.018+rand()*.19, y=1.02+rand()*.035,z=.465-.09*(x/.25)**2;
        strands.push([[side*x,y,z],[side*(x+.008),y-.015,z+.002],[side*(x+.014),y-.025,z-.003],.001+rand()*.001]);
      }
    }
    portraitStrands(b,strands,'#514b48');
  }
  if(isTiger) {
    // The right half of this portrait dissolves into the tiger in the photo.
    // Slender curved markings follow the forehead and cheek volumes.
    for(let i=0;i<5;i++){
      const y=1.83-i*.11;
      b.path([[.08,y,.36],[.22,y-.06,.40],[.37,y-.04,.30]],.014,'#463a32');
    }
    for(let i=0;i<3;i++) {
      const y=1.32-i*.105;
      b.path([[.13,y,.435],[.25,y-.02,.413],[.39,y+.04,.31]],.011,'#563f36');
    }
    for(let row=0;row<2;row++)for(let i=0;i<3;i++)
      b.ball([.16+i*.055,1.11-row*.045,.445-i*.013],[.009,.008,.005],'#59453b');
    b.path([[.15,1.11,.44],[.30,1.10,.40],[.46,1.14,.29]],.006,'#e0c5a5');
  }
  if(isSkull) {
    // The original has a human eye on one side and an exposed skull on the
    // other. Rounded orbital and cheek ridges sit above a dark recessed eye.
    b.path([[.10,1.53,.34],[.20,1.57,.37],[.32,1.53,.33],[.38,1.43,.28],
      [.34,1.34,.32],[.24,1.31,.38],[.13,1.34,.39]],.024,paleBone);
    b.path([[.10,1.24,.43],[.18,1.18,.44],[.31,1.17,.37],[.39,1.23,.28]],.019,'#aaa49b');
    b.path([[.03,1.14,.47],[.10,1.08,.46],[.13,1.00,.45],[.20,.98,.43]],.018,inkLine);
    b.path([[.13,.99,.42],[.24,.94,.40],[.35,.98,.33]],.015,paleBone);
    for(let i=0;i<6;i++) {
      const x=.035+i*.054,z=.452-i*.015;
      b.ball([x,.925,z],[.025,.056,.023],i%2?'#cfc7b9':'#bdb5a9');
      b.path([[x-.014,.924,z+.020],[x+.014,.924,z+.020]],.003,'#79746f');
    }
    // The human side has an ornamental fringe beneath its eye in the source.
    for(let i=0;i<5;i++) {
      const x=-.37+i*.065;
      b.path([[x,1.31,.30+i*.012],[x+.025,1.27,.32+i*.012],[x+.05,1.30,.34+i*.01]],.009,inkLine);
    }
  } else {
    const smile=isMan?.045:0;
    // The lips and nostrils sit on the outside of the continuous facial
    // surface. Their small sculpted volumes remain visible under scene light.
    if(isMan) {
      b.path([[-.20,.994,.385],[-.12,.967,.418],[0,.952,.44],
        [.12,.967,.418],[.20,.994,.385]],.009,'#635954');
      b.path([[-.15,.955,.409],[-.07,.936,.435],[0,.932,.44],
        [.07,.936,.435],[.15,.955,.409]],.012,'#9b8880');
    } else {
      b.path([[-.20,.97+smile,.465],[-.11,.956+smile*.4,.515],
        [0,.952+smile*.3,.535],[.11,.956+smile*.4,.515],[.20,.97+smile,.465]],.012,inkLine);
      b.path([[-.14,.927,.49],[0,.918,.525],[.14,.927,.49]],.014,isTiger?'#9b6b62':'#8a7e77');
    }
    for(const side of [-1,1]) {
      const nz=.552;
      b.ball([side*.052,1.075,nz],[.016,.008,.006],'#756c68');
      b.path([[side*.028,1.068,nz-.002],[side*.052,1.060,nz-.007],[side*.075,1.077,nz-.022]],.005,isTiger?'#956a5b':'#817772');
    }
  }
  return true;
}

// Distinct sculpted green character based on the original tattoo: swept tuft,
// narrowed eyes and an expressive curved muzzle instead of a generic head.
function greenCharacter(b) {
  const green='#788f54', light='#a0af72', dark='#425540', stroke='#303e30';
  // Cheeks, brows, nose and shoulders blend into a continuous form. The
  // sockets are carved behind the eyes, avoiding a round floating face.
  const shapes=[[0,1.28,0,.48,.60,.33],[0,.88,.08,.37,.30,.27],
    [-.29,1.04,.16,.22,.18,.16],[.29,1.04,.16,.22,.18,.16],
    [0,1.18,.29,.13,.10,.10],[-.22,1.55,.23,.22,.10,.13],[.22,1.55,.23,.22,.10,.13],
    [0,.43,-.06,.42,.33,.24],[-.33,.49,-.06,.18,.22,.20],[.33,.49,-.06,.18,.22,.20]];
  const cuts=[[-.25,1.42,.33,.13,.07,.11],[.25,1.42,.33,.13,.07,.11]];
  addOrganicPortrait(b,shapes,cuts,green);
  for(const side of [-1,1]) {
    const x=side*.25;
    b.ball([x,1.42,.272],[.108,.045,.025],'#d6c785',[0,0,side*-.22]);
    b.ball([x,1.42,.294],[.026,.029,.009],dark);
    b.ball([x+side*.007,1.43,.303],[.010,.013,.005],'#1f2920');
    b.ball([x-side*.010,1.44,.308],[.006,.007,.003],'#f4e9be');
    b.path([[side*.09,1.48,.32],[side*.23,1.47,.33],[side*.40,1.52,.25]],.018,green);
    b.path([[side*.06,1.57,.30],[side*.23,1.62,.31],[side*.42,1.65,.22]],.014,dark);
    b.path([[side*.14,1.62,.31],[side*.30,1.68,.26],[side*.45,1.70,.16]],.009,light);
  }
  b.ball([0,1.18,.375],[.085,.055,.035],dark);
  b.add(greenSmile,[0,0,.31],[1,1,1],stroke);
  b.path([[-.28,.86,.29],[0,.78,.35],[.28,.86,.29]],.016,light);
  for(const side of [-1,1])b.path([[side*.33,1.06,.27],[side*.42,1.10,.22],[side*.46,1.17,.16]],.018,dark);
  // Raised hair ridges with many fine, tapering 3D strands follow the swept crest.
  const hair=[[],[]];const rand=identityFactors(8675309);
  for(let i=0;i<530;i++) {
    const u=rand(),x=(rand()-.5)*.90,z=-.02+rand()*.21;
    const y=1.68+.11*Math.cos(x*2), length=.25+.38*u;
    hair[i%2].push([[x,y,z],[x-.06,y+length*.55,z+.035],[x-.13-u*.10,y+length,z-.015],.0025+rand()*.003]);
  }
  portraitStrands(b,hair[0],dark);portraitStrands(b,hair[1],'#a48277');
  for(let i=0;i<14;i++) {
    const x=(i%7-3)*.045,y=1.11+Math.floor(i/7)*.035;
    b.ball([x,y,.457],[.008,.007,.004],dark);
  }
}

function face(b,green=false,identitySeed,workId) {
  if(!green && photographedFace(b,workId))return;
  const skin=green?0x769742:0xb98e6e;
  const rand=identityFactors(identitySeed);
  const width=.50+rand()*.16, height=.70+rand()*.17;
  const eyeX=.19+rand()*.09, eyeY=1.38+rand()*.09, mouthY=.91+rand()*.10;
  const hairColor=[0x352f30,0x49403a,0x61524b,0x292a2c][Math.floor(rand()*4)];
  const hairStyle=Math.floor(rand()*4);
  if(!green) {
    // Individual silhouettes and hair parting make portraits distinct from afar.
    b.ball([0,1.56,-.17],[width*1.12,.62,.31],hairColor);
    const hairLength=[.55,.82,1.05,1.32][hairStyle];
    for(const s of [-1,1]) {
      b.path([[s*width*.72,1.78,.01],[s*width*1.04,1.47,.02],[s*(width*1.04+.05),1.78-hairLength,.03]],.09+hairStyle*.012,hairColor);
    }
    b.path([[-width*.75,1.78,.30],[-width*.22,1.98,.27],[width*.42,1.91,.25],[width*.85,1.69,.16]],.10,hairColor);
  }
  const noseWidth=.09+rand()*.06,noseHeight=.17+rand()*.08;
  addOrganicPortrait(b,[[0,1.22,.02,width,height,.41],[0,1.16,.42,noseWidth,noseHeight,.12]],[],skin);
  for(const s of [-1,1]) {
    const eyeWidth=.09+rand()*.035,eyeHeight=.04+rand()*.025;
    b.ball([s*eyeX,eyeY,.37],[eyeWidth,eyeHeight,.06],green?0xe4c874:0xe6d9c8);
    b.path([[s*.07,eyeY+.12,.41],[s*(eyeX+.05),eyeY+.18,.36],[s*(width*.8),eyeY+.14,.22]],.035+rand()*.025,ink);
    b.path([[s*(eyeX-eyeWidth*.92),eyeY,.405],[s*eyeX,eyeY+eyeHeight*.85,.422],[s*(eyeX+eyeWidth*.92),eyeY,.402]],.010,green?0x546b38:0x8c6555);
  }
  const mouth=.22+rand()*.10;
  b.path([[-mouth,mouthY+.04,.34],[-.09,mouthY-.03,.39],[.16,mouthY,.38],[mouth,mouthY+.05,.31]],.027+rand()*.01,ink);
  if(green){
    b.ball([0,.41,-.02],[.69,.43,.43],coral);
    b.rod([0,1.88,0],[-.22,2.43,0],.51,.06,coral);
    b.ball([-.24,2.4,0],[.14,.14,.14],pale);
  }
}

function compass(b,seed,workId) {
  const metal='#948b7e', edge='#c9bdab', dark='#393a3c';
  if(workId==='wix-upload-2025-014') {
    // This tattoo places a slender eight-point compass rose over the skull,
    // without the solid circular casing of the other compass photographs.
    b.ring([0,1,0],.34,.014,metal);
    for(let i=0;i<8;i++) {
      const a=i*tau/8,len=i%2?.50:.88;
      b.add(compassRay,[0,1,.045],[.105,len,.25],i%2?metal:dark,[0,0,-a]);
      b.path([[0,1,.09],[Math.sin(a)*len*.58,1+Math.cos(a)*len*.58,.09],
        [Math.sin(a)*len,1+Math.cos(a)*len,.06]],.006,edge);
    }
    b.ball([0,1,.11],[.065,.065,.035],edge);
    return;
  }
  // A rounded housing and an inset dial add thickness to the photographed
  // compass; the rose is a raised sculpture rather than flat extrusions.
  b.ball([0,1,-.085],[.79,.79,.12],metal);
  b.ball([0,1,.018],[.715,.715,.055],'#d0c5b0');
  b.ring([0,1,.06],.76,.035,edge);
  b.ring([0,1,.078],.665,.013,dark);
  b.ring([0,1,.084],.475,.009,metal);
  for(let i=0;i<48;i++) {
    const a=i*tau/48,major=i%6===0, inner=major?.56:.605;
    b.rod([Math.sin(a)*inner,1+Math.cos(a)*inner,.09],
      [Math.sin(a)*.642,1+Math.cos(a)*.642,.09],major?.010:.005,major?.010:.005,dark);
  }
  const points=workId==='wix-upload-2024-018'?16:8;
  for(let i=0;i<points;i++) {
    const a=i*tau/points, major=i%(points/4)===0;
    const length=major?.49:(points===16&&i%2===0?.37:.27),width=major?.067:.038;
    b.add(compassRay,[0,1,.105],[width*1.5,length,.28],i%2?metal:dark,[0,0,-a]);
  }
  b.ball([0,1,.15],[.055,.055,.035],edge);
  if(workId==='wix-upload-2024-003') {
    // Layered bezel corresponds to the cased compass beside the gears.
    b.ring([0,1,-.035],.78,.018,dark);
    b.ring([0,1,.01],.80,.012,edge);
    b.ring([0,1,.038],.72,.009,metal);
  }
  if(workId==='wix-upload-2024-041') {
    // Longer alternating points distinguish the ornate compass framing the
    // bearded portrait from the enclosed navigation dials in other works.
    for(let i=0;i<12;i++) {
      const a=i*tau/12,r=.76, len=i%3===0?.40:.23;
      const x=Math.sin(a)*r,y=1+Math.cos(a)*r;
      b.add(compassRay,[x,y,.005],[.09,len,.23],i%2?metal:dark,[0,0,-a]);
    }
  }
}

function glyph(b,index,x=0,y=0,scale=1){
  const shapes=[
    [[-.5,.57],[0,1.3],[.5,.57],[0,.04],[-.5,.57]],
    [[-.46,.98],[.46,.98],[0,.12],[-.46,.98]],
    [[0,.02],[0,1.35],[.36,.97],[0,.68],[-.34,.95]],
  ];
  b.path(shapes[index%3].map(([px,py])=>[x+px*scale,y+py*scale,0]),.06*scale,brass);
}

function tribal(b,seed,workId) {
  const random=identityFactors(seed), arc=.12+random()*.16;
  const variant=workId==='wix-upload-2025-009'?0:1, blade=tribalBlades[variant], edge='#5e5b5d';
  // Curved sculptural blades preserve the distinct sweeping tattoo designs.
  for(const side of [-1,1]) {
    b.add(blade,[0,0,side*.04],[1,1,1],ink,[0,side===1?.10:Math.PI-.10,side*(variant?.08:-.04)]);
    b.path([[side*.17,.31,.10],[side*(.35+arc*.18),.64,.12],[side*(.60+arc*.22),1.08,.11]],.012,edge);
    b.path([[side*.27,.24,-.04],[side*.56,.38,-.02],[side*.79,.64,.00],[side*.89,.89,.01]],.043,ink);
  }
}

function lettering(b,seed,workId) {
  if(workId==='wix-upload-2025-029') {
    // The photographed sleeve has block lettering with internal linework.
    // Give each letter a real rounded 3D stroke and a lighter inset edge.
    const letters=[[[0,1],[0,0],[.7,0]],[[.12,1],[.58,1]],[[.35,1],[.35,0]],
      [[.12,0],[.58,0]],[[.05,0],[.05,1],[.72,1]],[[.05,.51],[.60,.51]],
      [[.75,1],[.05,1],[.05,0],[.75,0]],[[.05,.52],[.60,.52]]];
    const offsets=[-.96,-.43,-.43,-.43,.10,.10,.62,.62];
    for(let i=0;i<letters.length;i++) {
      const pts=letters[i].map(([x,y])=>[offsets[i]+x*.46,.45+y*.92,.04]);
      b.path(pts,.032,'#514b4c');
      b.path(pts.map(([x,y,z])=>[x,y,z+.031]),.006,'#aaa19a');
    }
    return;
  }
  // Separate overlapping calligraphic loops echo the handwritten-name tattoo.
  const dark='#5a514f',bright='#a89a91';
  const strokes=[
    [[-1.14,.57,0],[-.91,.92,.06],[-.55,1.79,.09],[-.69,2.03,.10],[-.93,1.77,.12],[-.98,1.04,.13],[-1.02,.58,.14],[-.75,.52,.15],[-.39,.67,.13]],
    [[-.46,.65,.10],[-.30,.94,.14],[-.14,.98,.15],[-.10,.82,.16],[-.31,.74,.17],[-.22,.62,.17],[0,.72,.15]],
    [[-.01,.72,.13],[.12,.96,.15],[.27,.95,.15],[.28,.72,.16],[.17,.62,.16],[.13,.73,.16],[.30,.86,.14]],
    [[.30,.68,.12],[.43,.96,.14],[.53,.93,.15],[.50,.68,.15],[.63,.71,.14],[.76,.94,.13],[.87,.90,.12],[.85,.70,.11],[1.05,.81,.08]],
    [[-1.09,.37,-.04],[-.55,.22,0],[.08,.20,.04],[.68,.30,.05],[1.18,.48,.02]]
  ];
  for(const points of strokes){b.path(points,.032,dark);b.path(points.map(([x,y,z])=>[x,y,z+.032]),.005,bright);}
}

function lips(b) {
  sculptLips(b,coral);
  // The photographed mouth is slightly open with visible upper teeth.
  b.ball([0,1.015,.12],[.70,.105,.045],'#3e3033');
  for(let i=0;i<6;i++) {
    const t=(i-2.5)/2.5,x=t*.34,y=1.055-.018*t*t;
    b.ball([x,y,.164],[.054-.009*Math.abs(t),.040,.016],'#d9d0c4',[0,0,t*.08]);
  }
  b.path([[-.68,1.04,.15],[-.38,1.09,.17],[0,1.10,.175],
    [.38,1.09,.17],[.68,1.04,.15]],.009,'#8a6260');
  b.path([[-.55,.96,.16],[-.27,.92,.18],[0,.91,.19],
    [.27,.92,.18],[.55,.96,.16]],.008,'#9b6b67');
}

const sculptures = {
  heart, skull, web, eye, compass, lettering, lips, tribal,
  face: (b,seed,workId)=>face(b,false,seed,workId), greenfigure: b=>greenCharacter(b),
  symbols(b,seed,workId) {
    if(workId==='wix-upload-2026-075') {
      // Individual open strokes echo the two rows of varied signs around
      // the crossed arrows in the photographed composition.
      const strokes=[
        [[0,0],[.10,.04],[.10,.18],[0,.21]],
        [[0,.20],[.10,.20],[.05,0],[0,.20]],
        [[.09,.20],[.02,.20],[0,.15],[0,.05],[.07,0]],
        [[0,0],[0,.20],[.10,.11],[0,.11]],
        [[0,.20],[.09,.20],[.09,0],[0,0]],
        [[0,.20],[.05,0],[.10,.20]]
      ],dark='#5e5754';
      for(let row=0;row<2;row++)for(let i=0;i<6;i++) {
        const x=-.50+i*.18,y=.38+row*.46,shape=strokes[(i+row*2)%strokes.length];
        b.path(shape.map(([u,v])=>[x+u,y+v,.018*Math.sin(i)]),.015,dark);
      }
      return;
    }
    if(workId==='wix-upload-2024-040') {
      // Two intertwined strands and short barbs follow the wire wrapping the
      // photographed forearm; they remain 3D geometry from every angle.
      const metal='#655e5b';
      for(const offset of [0,Math.PI]) {
        const points=[];
        for(let i=0;i<=96;i++) {
          const t=i/96,a=t*tau*2,r=.56+.018*Math.sin(t*tau*16+offset);
          points.push([r*Math.cos(a),.34+t*1.25+.018*Math.cos(t*tau*16+offset),r*Math.sin(a)]);
        }
        b.path(points,.014,metal);
      }
      for(let i=0;i<14;i++) {
        const t=(i+.5)/14,a=t*tau*2,x=.56*Math.cos(a),y=.34+t*1.25,z=.56*Math.sin(a);
        const tangent=[-Math.sin(a),0,Math.cos(a)];
        for(const side of [-1,1]) b.rod([x,y,z],
          [x+tangent[0]*side*.075,y+side*.09,z+tangent[2]*side*.075],.008,.002,metal);
      }
      return;
    }
    if(workId==='wix-upload-2026-036') {
      // The photo combines a sun, a crescent, an interlaced star and loops.
      // Each emblem is an open, dimensional sculpture, not an image panel.
      const metal='#93877a',bright='#c4b9a9';
      b.ring([0,1.40,0],.24,.026,metal);
      for(let i=0;i<12;i++){
        const a=i*tau/12,c=Math.cos(a),s=Math.sin(a);
        b.rod([c*.28,1.40+s*.28,0],[c*.42,1.40+s*.42,0],.014,.008,bright);
      }
      b.ring([-.53,.61,.05],.20,.022,metal);
      b.path([[-.73,.84,.06],[-.66,.73,.08],[-.53,.69,.09],[-.40,.73,.08],[-.33,.84,.06]],.022,metal);
      for(let i=0;i<6;i++){
        const a=i*tau/6,beta=(i+2)*tau/6;
        b.rod([.48+Math.sin(a)*.23,.64+Math.cos(a)*.23,.04],
          [.48+Math.sin(beta)*.23,.64+Math.cos(beta)*.23,.04],.014,.014,metal);
      }
      return;
    }
    if(workId==='wix-upload-2024-036') {
      // Four distinct angular signs from the photographed fingers are built
      // on an open circular armature instead of repeating a generic glyph.
      const metal='#736d69',accent='#a9a098';
      for(let i=0;i<4;i++) {
        const a=i*tau/4,x=Math.sin(a)*.46,z=Math.cos(a)*.46;
        const u=[Math.cos(a),0,-Math.sin(a)],at=(dx,y)=>[x+u[0]*dx,y,z+u[2]*dx];
        b.path([at(-.12,.66),at(0,.48),at(.12,.66)],.018,metal);
        if(i===0||i===2)b.path([at(-.12,.75),at(0,.94),at(.12,.75)],.018,metal);
        else b.path([at(-.12,.84),at(.12,.84),at(-.12,.58),at(.12,.58)],.015,metal);
        b.ball(at(0,.70),[.025,.025,.025],accent);
      }
      b.ring([0,.35,0],.46,.018,metal,[Math.PI/2,0,0]);
      return;
    }
    const random=identityFactors(seed), count=4+Math.floor(random()*3);
    for(let i=0;i<count;i++) {
      const x=(i-(count-1)/2)*.29, y=.35+(i%2)*.23;
      glyph(b,Math.floor(random()*3),x,y,.34+random()*.15);
    }
  },
  geometry(b,seed,workId) {
    if(workId==='wix-upload-2024-009') {
      // Two-layer sculpted mandala echoes the petal geometry of this tattoo.
      const dark='#524e50',light='#a09a92';
      b.ball([0,1.04,0],[.12,.12,.09],light);
      for(const [count,radius,scale,z] of [[12,.13,1.05,.03],[12,.43,1.22,-.01],[16,.77,.92,-.05]])
        for(let i=0;i<count;i++){
          const a=i*tau/count,origin=[Math.sin(a)*radius,1.04+Math.cos(a)*radius,z];
          b.add(mandalaPetal,origin,[scale,scale,1],i%2?dark:light,[0,0,-a]);
        }
      for(const r of [.40,.73])b.ring([0,1.04,-.04],r,.012,dark);
    } else if(workId==='wix-upload-2026-080') {
      // Radiating marks and a suspended crescent reproduce the structure of
      // the photographed composition in slender rods and rounded joints.
      const dark='#504b4b',bright='#a49b90',cy=1.49;
      b.ring([0,cy,0],.11,.025,bright);
      for(let i=0;i<8;i++){
        const a=i*tau/8,c=Math.sin(a),s=Math.cos(a),px=s,py=-c;
        b.rod([c*.13,cy+s*.13,0],[c*.70,cy+s*.70,0],.014,.009,dark);
        for(const r of [.46,.54,.62]) b.rod([c*r-px*.10,cy+s*r-py*.10,.006],
          [c*r+px*.10,cy+s*r+py*.10,.006],.010,.010,dark);
        b.ball([c*.75,cy+s*.75,0],[.025,.025,.025],bright);
      }
      b.path([[-.56,1.18,.02],[-.46,.90,.05],[0,.76,.06],[.46,.90,.05],[.56,1.18,.02]],.026,bright);
      b.rod([0,.76,0],[0,.06,0],.015,.008,dark);
      for(const y of [.22,.37,.52])b.path([[-.24,y,.01],[0,y+.14,.03],[.24,y,.01]],.014,dark);
    } else if(workId==='wix-upload-2024-030') {
      // Interlinked circles and struts follow the geometric motif underneath
      // the tree in the photo, retaining an open three-dimensional structure.
      const dark='#655e5d',bright='#b3a99d',points=[];
      for(let i=0;i<6;i++){
        const a=i*tau/6,point=[Math.sin(a)*.65,1.04+Math.cos(a)*.65,0];points.push(point);
        b.ring(point,.18,.014,bright);b.ball(point,[.035,.035,.035],dark);
      }
      for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)b.rod(points[i],points[j],.009,.009,dark);
      b.ring([0,1.04,0],.29,.014,bright);
    } else if(workId==='wix-upload-2024-026') {
      // Suspended filigree, two scrolling arms and a tapered pendant follow
      // the actual foot ornament rather than a generic solid emblem.
      const metal='#716b68',bright='#ada49a';
      for(const side of [-1,1]) {
        b.path([[0,.30,0],[side*.13,.42,.04],[side*.20,.64,.06],[side*.12,.85,.04],
          [side*.23,1.08,.03],[side*.47,1.29,0],[side*.67,1.42,-.02]],.025,metal);
        b.path([[side*.12,.42,.04],[side*.23,.33,.07],[side*.29,.42,.08],
          [side*.23,.51,.07],[side*.17,.46,.07]],.016,bright);
        b.path([[side*.24,1.09,.04],[side*.36,1.04,.06],[side*.41,1.15,.05],
          [side*.35,1.20,.04],[side*.30,1.16,.05]],.015,bright);
        for(let i=0;i<5;i++)b.ball([side*(.26+i*.09),1.11+i*.09,.045],[.021,.021,.017],bright);
      }
      b.rod([0,.28,0],[0,.10,0],.022,.008,metal);
      b.ball([0,.08,0],[.045,.08,.038],bright);
      for(let i=0;i<4;i++)b.ball([0,1.26+i*.12,.025],[.030-i*.004,.030-i*.004,.023],metal);
    } else if(workId==='wix-upload-2025-010' || workId==='wix-upload-2024-012') {
      // The source bands wrap an arm: interpret them as open cylindrical
      // sculptures with interlocking 3D chevrons and rounded band edges.
      const bands=workId==='wix-upload-2025-010'?4:3,r=.57,detail='#958c84';
      const at=(a,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
      for(let row=0;row<bands;row++) {
        const y=.24+row*.38,top=y+.27;
        b.ring([0,y,0],r,.024,ink,[Math.PI/2,0,0]);
        b.ring([0,top,0],r,.024,ink,[Math.PI/2,0,0]);
        for(let j=0;j<16;j++){
          const a=j*tau/16,n=(j+1)*tau/16,mid=(a+n)/2;
          if((row+(bands===3?1:0))%2===0) {
            b.rod(at(a,y+.04),at(mid,top-.04),.012,.012,detail);
            b.rod(at(mid,top-.04),at(n,y+.04),.012,.012,detail);
          } else {
            b.rod(at(a,y+.04),at(n,top-.04),.012,.012,detail);
            b.rod(at(a,top-.04),at(n,y+.04),.012,.012,detail);
          }
        }
      }
    } else {
      glyph(b,0,0,0,1.35);b.ring([0,1,0],.56,.035,silver);glyph(b,1,0,.58,.75);
    }
  },
  arrows(b) {
    // The reference uses intersecting symbolic arrows, not feather fletching.
    const metal='#8e8882',highlight='#c1b6a8',dark='#454142';
    b.rod([0,.24,0],[0,1.94,0],.025,.022,metal);
    b.rod([-.77,1.03,0],[.77,1.03,0],.022,.022,metal);
    b.ring([0,1.03,.025],.16,.018,highlight);
    b.ball([0,1.03,.05],[.035,.035,.028],dark);
    for(const side of [-1,1]) {
      b.poly([[0,0],[-.13,.18],[.13,.18]],.09,[side*.80,1.03,0],dark,[0,0,side*Math.PI/2]);
      b.rod([side*.14,1.53,0],[side*.14,1.76,0],.015,.015,metal);
    }
    b.poly([[0,.18],[-.11,0],[.11,0]],.09,[0,1.90,0],dark);
    for(let i=-1;i<=1;i++) b.poly([[-.08,.10],[.08,.10],[0,0]],.07,[i*.13,.20,0],dark);
  },
  flame(b){
    for(const [x,y,s] of [[-.46,.03,.65],[.39,0,.74],[0,0,1]]) b.poly([[-.39,0],[-.48,.48],[-.25,.92],[-.3,1.35],[.02,1.13],[.2,1.99],[.37,1.42],[.27,.91],[.48,.55],[.36,.13],[0,-.02]].map(([u,v])=>[u*s,v*s]),.18,[x,y,x===0?.18:0],x===0?0xf8a450:0xb85136);
  },
  moon(b,seed,workId) {
    if(workId==='wix-upload-2024-004') {
      // This photograph contains a full moon; the lotus design uses a crescent.
      const first=b.colors.length;
      b.add(fullMoon,[0,1.03,0],[.83,.83,.83],'#c3bdb2');
      const p=fullMoon.attributes.position,ix=fullMoon.index;
      const light=new THREE.Color('#cbc5b9'),dark=new THREE.Color('#8c8985'),tone=new THREE.Color();
      for(let i=0;i<ix.count;i++) {
        const j=ix.getX(i),x=p.getX(j),y=p.getY(j),z=p.getZ(j);
        const mottled=(Math.sin(x*11+y*9)*Math.sin(y*15-z*8)+1)*.5;
        tone.copy(light).lerp(dark,.10+mottled*.22);
        const k=first+i*3;b.colors[k]=tone.r;b.colors[k+1]=tone.g;b.colors[k+2]=tone.b;
      }
      return;
    }
    // A sculpted crescent, cut from a rounded body rather than an extruded panel.
    const first=b.colors.length;
    addOrganicPortrait(b,[[0,1.03,0,1,1,.24]],[[.75,1.19,0,.88,.90,.50]],pale);
    const light=new THREE.Color('#dbd0b9'),shade=new THREE.Color('#a89d8c'),tone=new THREE.Color();
    for(let i=first;i<b.colors.length;i+=3) {
      const x=b.positions[i],y=b.positions[i+1],z=b.positions[i+2];
      const variation=.16+.075*Math.sin(x*12+y*4)*Math.sin(y*11-z*8);
      tone.copy(light).lerp(shade,variation);
      b.colors[i]=tone.r;b.colors[i+1]=tone.g;b.colors[i+2]=tone.b;
    }
  },
  paw(b) {
    // The reference shows a real paw print: separate toe pads and a broad,
    // softly lobed central cushion, each with depth rather than a plaque.
    addOrganicPortrait(b,[[0,.70,0,.33,.24,.15],[-.21,.61,0,.20,.14,.14],
      [.21,.61,0,.20,.14,.14]],[],'#343238');
    for(const [x,y,w,h] of [[-.35,1.13,.115,.15],[-.125,1.28,.125,.17],
      [.125,1.28,.125,.17],[.35,1.13,.115,.15]]) {
      b.ball([x,y,0],[w,h,.14],'#343238',[0,0,-x*.35]);
      b.path([[x-w*.55,y-.02,.125],[x,y-.06,.142],[x+w*.55,y-.02,.125]],.006,'#5e5a5b');
    }
    b.path([[-.30,.63,.13],[-.17,.55,.15],[0,.54,.16],[.17,.55,.15],[.30,.63,.13]],.009,'#625e5e');
  },
  helmet(b) {
    // Sculpted warrior bust: domed crown, solid cheek guards, crest and armour.
    const bronze='#8d786a',light='#b39d87',dark='#3b3739';
    addOrganicPortrait(b,[[0,.44,-.10,.66,.32,.30],[-.43,.49,-.06,.22,.22,.24],
      [.43,.49,-.06,.22,.22,.24]],[],dark);
    addOrganicPortrait(b,[[0,1.16,.02,.43,.58,.34],[-.18,.91,.12,.20,.18,.20],
      [.18,.91,.12,.20,.18,.20]],[], '#81716a');
    b.add(helmetCrown,[0,1.52,0],[.60,.59,.48],bronze);
    b.path([[-.58,1.40,.12],[-.48,1.47,.35],[-.26,1.53,.47],[0,1.52,.51],
      [.26,1.53,.47],[.48,1.47,.35],[.58,1.40,.12]],.035,light);
    for(const side of [-1,1]) {
      // Bevelled metal guards are closed, solid forms rather than tubular lines.
      b.add(helmetGuards[side<0?0:1],[0,0,.27],[1,1,1],bronze);
      b.path([[side*.48,1.42,.29],[side*.42,1.20,.40],[side*.33,.98,.43]],.014,light);
      b.ball([side*.47,1.29,.36],[.038,.038,.023],light);
      b.path([[side*.20,1.31,.355],[side*.28,1.34,.34],[side*.36,1.30,.28]],.017,dark);
      b.ball([side*.24,1.31,.344],[.055,.025,.018],'#4b4340');
      b.path([[side*.37,.55,.16],[side*.58,.53,.15],[side*.75,.40,.09]],.026,light);
    }
    b.path([[0,1.52,.50],[0,1.32,.52],[0,1.02,.49]],.052,bronze);
    // Layered beard volumes bridge the cheeks and chin rather than a single tube.
    addOrganicPortrait(b,[[-.18,.83,.16,.21,.19,.17],[.18,.83,.16,.21,.19,.17],
      [0,.73,.19,.30,.20,.19]],[],dark);
    const beard=[],random=identityFactors(1024);
    for(let i=0;i<210;i++) {
      const x=(random()-.5)*.50,y=.89-random()*.24,z=.35-.25*x*x,
        length=.05+random()*.10;
      beard.push([[x,y,z],[x+.008,y-length*.55,z+.01],[x+.02,y-length,z-.01],.0015+random()*.0015]);
    }
    portraitStrands(b,beard,'#75675f');
    // Curving 3D crest fibres suggest the comb in the source tattoo.
    for(let j=0;j<55;j++) {
      const z=(j/54-.5)*.28,shift=Math.sin(j*2.37)*.012;
      b.path([[-.42,1.72,z],[-.32,1.98,z],[-.04,2.18+shift,z],
        [.27,2.10+shift,z],[.48,1.82,z]],.010+(j%3)*.002,j%4?'#534a48':'#a8574d');
    }
    // Individual bristles rise out of the crest's curved core and vary in
    // length, making the tall comb legible from front and side.
    const plume=[];
    for(let j=0;j<280;j++) {
      const t=j/279,x=-.39+.78*t,y=1.75+.40*Math.sqrt(Math.max(0,1-((x+.02)/.52)**2));
      const z=(random()-.5)*.23,rise=.18+.16*random(),lean=(t-.5)*.16;
      plume.push([[x,y,z],[x+lean*.5,y+rise*.60,z],[x+lean,y+rise,z-.02],.002+random()*.002]);
    }
    portraitStrands(b,plume,'#77645d');
    for(const side of [-1,1]) {
      b.path([[side*.48,.83,.06],[side*.67,.70,.01],[side*.83,.42,-.01]],.08,bronze);
      b.path([[side*.48,.83,.16],[side*.66,.73,.18],[side*.79,.52,.16]],.019,light);
    }
  },
  cassette(b) {
    // Three-dimensional shell, inset reels and a loose curved ribbon echo the
    // photographed cassette without turning it into a flat image.
    const body='#45434a',edge='#a5a0a0',label='#c6bdb1',dark='#24252a';
    addCraftedSolid(b,cassetteShell,[0,1.02,0],body,edge,dark);
    addCraftedSolid(b,cassetteInset,[0,1.17,.215],'#797777',label,body);
    addCraftedSolid(b,cassetteLabel,[0,.95,.257],label,'#e0d5c7','#857c76');
    for(const x of [-.48,.48]) {
      b.ball([x,1.22,.255],[.245,.245,.035],dark);
      b.ring([x,1.22,.294],.205,.023,edge);
      b.ring([x,1.22,.299],.105,.020,label);
      for(let j=0;j<6;j++) {
        const a=j*tau/6;
        b.ball([x+.073*Math.cos(a),1.22+.073*Math.sin(a),.304],[.018,.018,.009],dark);
      }
    }
    for(const side of [-1,1])for(const y of [.56,1.49]) {
      b.ball([side*.83,y,.215],[.035,.035,.014],edge);
      b.rod([side*.815,y-.011,.232],[side*.845,y+.011,.232],.005,.005,dark);
    }
    b.path([[-.72,.61,.16],[-.53,.55,.20],[0,.53,.22],[.53,.55,.20],[.72,.61,.16]],.014,edge);
    for(let j=0;j<4;j++)b.path([[-.49,.91+j*.035,.279],[.49,.91+j*.035,.279]],.004,'#857c76');
    // The inscription belongs to the photographed cassette. Its strokes are
    // tiny pieces of relief geometry, never a projected image or UI label.
    const font={
      s:['111','100','111','001','111'],u:['101','101','101','101','111'],
      p:['110','101','110','100','100'],e:['111','100','110','100','111'],
      r:['110','101','110','101','101'],m:['101','111','111','101','101'],
      a:['010','101','111','101','101'],n:['101','111','111','111','101'],
      b:['110','101','110','101','110'],y:['101','101','010','010','010'],
      i:['111','010','010','010','111'],k:['101','101','110','101','101'],
      h:['101','101','111','101','101']
    };
    const caption='superman by mike herrera',pixel=.011,start=-.53;
    for(let col=0;col<caption.length;col++){
      const letter=font[caption[col]];if(!letter)continue;
      for(let row=0;row<letter.length;row++)for(let j=0;j<3;j++) if(letter[row][j]==='1') {
        const x=start+(col*4+j)*pixel,y=1.000-row*pixel;
        b.rod([x,y,.288],[x+pixel*.72,y,.288],.0018,.0018,'#514947');
      }
    }
    b.path([[-.61,.47,.08],[-.78,.27,.13],[-.49,.09,.24],[.02,.11,.18],
      [.57,.28,.09],[.88,.13,.04],[.80,-.02,.08]],.032,'#6c5951');
    // Small raised hexagonal details allude to the surrounding honeycomb.
    for(const side of [-1,1])for(let j=0;j<3;j++) {
      const x=side*(.90+j*.18),y=.87+j*.22;
      const pts=Array.from({length:7},(_,k)=>[x+.11*Math.cos(k*tau/6),y+.11*Math.sin(k*tau/6),-.13]);
      b.path(pts,.009,edge);
    }
  },
  sailboat(b) {
    // The reference is a square-rigged sailing ship. The closed hull and
    // gently filled double-sided sails are dimensional from every side.
    const hull='#6f625b',sail='#d0c7b7',rig='#6e665f';
    const hullStart=b.colors.length;
    b.add(shipHull,[0,0,0],[1,1,1],hull);
    // Restrained, continuous wood tones vary on the curved surface itself.
    const hp=shipHull.attributes.position,hi=shipHull.index;
    const woodBase=new THREE.Color(hull),woodLight=new THREE.Color('#938175'),hullTone=new THREE.Color();
    for(let i=0;i<hi.count;i++) {
      const k=hi.getX(i),x=hp.getX(k),y=hp.getY(k),z=hp.getZ(k);
      const grain=(.5+.5*Math.sin(y*70+Math.sin(x*5)*1.4+z*2))*.11;
      hullTone.copy(woodBase).lerp(woodLight,.08+grain);
      const c=hullStart+i*3;b.colors[c]=hullTone.r;b.colors[c+1]=hullTone.g;b.colors[c+2]=hullTone.b;
    }
    b.path([[-.95,.46,.16],[-.50,.51,.29],[.24,.51,.30],[.79,.50,.16],[1,.43,.02]],.024,brass);
    for(const z of [-.23,.23])b.path([[-.77,.31,z],[-.35,.26,z],[.25,.26,z],[.72,.33,z]],.008,'#9b8775');
    for(const x of [-.39,.37]) {
      b.rod([x,.47,0],[x,2.24,0],.027,.015,rig);
      for(const [y,w,h] of [[.72,.78,.38],[1.17,.68,.34],[1.57,.57,.30],[1.91,.44,.23]]){
        const first=b.colors.length;
        b.add(shipSail,[x,y,.025],[w,h,1],sail);
        // Colour follows the fabric billow; both faces keep their own volume.
        const p=shipSail.attributes.position,ix=shipSail.index;
        const light=new THREE.Color(sail),shadow=new THREE.Color('#a99b8c'),tone=new THREE.Color();
        for(let i=0;i<ix.count;i++) {
          const k=ix.getX(i),u=Math.abs(p.getX(k))*2,v=p.getY(k);
          const fold=.07+.10*u+.035*Math.sin(v*Math.PI*5)*Math.sin(v*Math.PI);
          tone.copy(light).lerp(shadow,fold);
          const c=first+i*3;b.colors[c]=tone.r;b.colors[c+1]=tone.g;b.colors[c+2]=tone.b;
        }
        b.rod([x-w*.50,y+h,.025],[x+w*.50,y+h,.025],.012,.009,rig);
      }
      b.path([[x,2.24,-.01],[x-.34,.55,-.12],[x+.31,.55,-.12],[x,2.24,-.01]],.006,rig);
    }
    b.rod([.77,.50,0],[1.36,.69,0],.027,.012,rig);
    b.path([[.37,2.18,0],[1.34,.69,0],[.37,.50,0]],.006,rig);
  },
  cross(b) {
    // Rounded cross with open, curved terminals echoes the ornate photographed
    // piece behind the skull while keeping its original 3D placement.
    const body='#77716f',rim='#b8aea1',shade='#4a4547';
    addCraftedSolid(b,crossStem,[0,1,0],body,rim,shade);
    addCraftedSolid(b,crossArms,[0,1.36,0],body,rim,shade);
    for(const side of [-1,1]) {
      b.path([[side*.13,.17,.13],[side*.23,.12,.14],[side*.34,.18,.14],
        [side*.37,.27,.12],[side*.29,.30,.12]],.024,rim);
      b.path([[side*.42,1.26,.13],[side*.59,1.22,.13],[side*.67,1.29,.12],
        [side*.64,1.39,.12],[side*.57,1.40,.12]],.024,rim);
      b.path([[side*.09,.32,.13],[side*.09,1.78,.13]],.010,shade);
    }
    b.ball([0,.19,.15],[.08,.08,.035],rim);
    b.ring([0,.19,.19],.05,.008,shade);
  },
  music(b) {
    // Rounded raised note heads, stems and paired beam form one sculpture.
    const dark='#514c4d',highlight='#a59a91';
    for(const [x,y] of [[-.5,.36],[.52,.56]]){
      b.ball([x-.17,y,0],[.25,.17,.14],dark,[0,0,.28]);
      b.ball([x-.20,y+.035,.12],[.14,.07,.015],highlight,[0,0,.28]);
      b.rod([x,y,0],[x,y+1.22,0],.055,.05,dark);
    }
    b.rod([-.5,1.58,0],[.52,1.78,0],.09,.09,dark);
    b.rod([-.5,1.45,0],[.52,1.65,0],.055,.055,dark);
  },
  scales(b) {
    // Curved, double-sided pans hang from a slender sculptural beam.
    const metal='#aa987b',highlight='#d2c0a0',dark='#625d59';
    b.rod([0,.15,0],[0,1.91,0],.065,.035,metal);
    b.ball([0,1.92,0],[.085,.085,.085],highlight);
    b.path([[-.86,1.73,0],[-.48,1.80,0],[0,1.85,0],[.48,1.80,0],[.86,1.73,0]],.039,metal);
    b.ring([0,1.79,.025],.105,.016,highlight);
    for(const side of [-1,1]) {
      const x=side*.74;
      b.ball([x,1.75,0],[.055,.055,.055],highlight);
      for(let j=0;j<3;j++) {
        const a=j*tau/3,dx=.28*Math.cos(a),dz=.25*Math.sin(a);
        b.path([[x,1.70,0],[x+dx*.48,1.32,dz*.48],[x+dx,.91,dz]],.012,metal);
        // Alternating rounded chain links add depth without extra draw calls.
        if(j!==1)for(let k=1;k<=5;k++) {
          const t=k/6;
          b.ring([x+dx*t,1.70-.79*t,dz*t],.024,.006,k%2?metal:highlight,
            [k%2?Math.PI/2:0,0,0]);
        }
      }
      b.add(balanceBowl,[x,.88,0],[1,1,1],metal);
      b.add(balanceRim,[x,.93,0],[1,1,1],highlight,[Math.PI/2,0,0]);
      b.ball([x,.76,0],[.035,.045,.035],dark);
      b.path([[x,.74,.01],[x-side*.045,.67,.01],[x,.60,.01],[x+side*.045,.67,.01],[x,.74,.01]],.009,metal);
      b.ball([x,.58,.01],[.018,.028,.018],highlight);
    }
    b.path([[-.22,.15,0],[0,.22,.03],[.22,.15,0]],.028,metal);
  },
  hand(b,identitySeed,workId){
    // Connected implicit skin: palm, tapered wrist, five tapered digits and
    // thumb pad blend into one surface rather than stacked cylinders.
    const forms=[
      [0,.70,0,.34,.31,.115], [0,.43,0,.175,.22,.095],
      [-.22,.78,0,.13,.22,.105],[-.30,.91,0,.12,.11,.09],
      [-.40,1.00,0,.15,.075,.075],[-.50,1.04,0,.09,.058,.06]
    ];
    const fingers=[[-.255,1.39],[-.085,1.48],[.09,1.45],[.26,1.34]];
    // Each tapering finger has an organic knuckle and rounded fingertip;
    // its base overlaps the continuous palm and is not a stack of cylinders.
    function fingerGeometry(x,tip) {
      const vertices=[],indices=[],rows=20,sides=18,start=.79,length=tip-start,lean=x*.10;
      for(let j=0;j<=rows;j++){
        const t=j/rows,cap=Math.sqrt(Math.max(0,Math.min(1,(1-t)*10)));
        const radius=(.066-.018*t+.006*Math.exp(-(((t-.48)/.12)**2)))*cap;
        for(let i=0;i<=sides;i++){
          const a=i*tau/sides;
          vertices.push(x+lean*t+Math.cos(a)*radius,start+length*t,
            .012*Math.sin(Math.PI*t)+Math.sin(a)*radius*.93);
          if(j<rows&&i<sides){const k=j*(sides+1)+i;
            indices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}
        }
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      g.setIndex(indices);g.computeVertexNormals();return g;
    }
    function addHand(x,y,z,scale,angle){
      const cos=Math.cos(angle),sin=Math.sin(angle);
      const at=(p)=>[x+scale*(p[0]*cos-p[1]*sin),y+scale*(p[0]*sin+p[1]*cos),z+scale*p[2]];
      const batch={colors:b.colors,add:(g,pos,size,color)=>b.add(g,[x,y,z],[scale,scale,scale],color,[0,0,angle])};
      addOrganicPortrait(batch,forms,[],pale);
      for(const [fx,tip] of fingers) {
        const g=fingerGeometry(fx,tip);batch.add(g,[0,0,0],[1,1,1],pale);g.dispose();
      }
      // Fine rounded nails and palm creases add scale without hard joints.
      const nail='#d2bfb2',crease='#a9968d';
      for(const [fx,tip] of fingers) {
        const c=at([fx+fx*.095,tip-.055,.058]);
        b.ball(c,[scale*.034,scale*.043,scale*.008],nail,[0,0,angle]);
        for(const yy of [tip-.17,tip-.27]) {
          const pts=[at([fx-.033,yy,.075]),at([fx,yy-.005,.082]),at([fx+.033,yy,.075])];
          b.path(pts,scale*.004,crease);
        }
      }
      b.path([at([-.20,.69,.110]),at([-.10,.62,.12]),at([.05,.63,.12]),at([.18,.70,.105])],scale*.007,crease);
      b.path([at([-.18,.84,.10]),at([-.03,.79,.12]),at([.17,.83,.10])],scale*.006,crease);
    }
    if(workId==='wix-upload-2025-008') {
      // The source tattoo depicts two hands reaching towards one another.
      addHand(-.24,.12,0,.68,-.25);
      addHand(.30,1.89,0,.68,Math.PI-.25);
    } else addHand(0,.18,0,1,0);
  },
  plane(b){
    const metal='#a9b6b5',dark='#556361';
    b.ball(center,[.14,.13,.82],metal);
    sculptPlaneWings(b,silver);
    // Swept horizontal and vertical tailplanes and four small jet nacelles.
    b.poly([[-.42,-.09],[.42,-.09],[.15,.12],[-.15,.12]],.035,[0,.99,-.63],metal,[Math.PI/2,0,0]);
    b.poly([[0,0],[0,.30],[-.17,.05]],.06,[0,1.07,-.67],metal);
    for(const side of [-1,1])for(const x of [.38,.65]) {
      b.ball([side*x,.93,-.04],[.065,.060,.18],metal);
      b.ring([side*x,.93,.13],.045,.010,dark);
      b.ball([side*x,.93,.14],[.026,.026,.008],dark);
    }
    b.ball([0,1.095,.58],[.09,.035,.14],'#728988');
    for(const side of [-1,1])for(let i=0;i<5;i++)
      b.ball([side*.126,1.035,.35-i*.14],[.008,.009,.013],dark);
  },
  rope(b){
    // Three twisted strands follow the original coiling path around the fish.
    const count=96;
    for(let strand=0;strand<3;strand++) {
      const points=[];
      for(let i=0;i<=count;i++) {
        const t=i/count,a=t*tau*2,twist=t*tau*19+strand*tau/3;
        const radial=.66+.032*Math.cos(twist);
        points.push([radial*Math.cos(a),.2+t*1.25+.032*Math.sin(twist),radial*Math.sin(a)]);
      }
      b.path(points,.028,['#8c7864','#aa9880','#746555'][strand]);
    }
  }
};

export function buildSculpture(code, builder, identitySeed, workId) {
  const make = sculptures[code];
  if (!make) return false;
  make(builder,identitySeed,workId);
  return true;
}

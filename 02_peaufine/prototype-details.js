import * as THREE from 'three';
import { addOrganicBody } from './animal-detail.js?v=organic-14';
import { addOrganicPortrait } from './portrait-detail.js?v=organic-11';

// Keep the characteristic silhouettes of the 2026 compositions when seen
// from the trail. All curves are actual geometry and can be viewed from behind.
export function rainbowHeart(b) {
  const palette = ['#d16a72', '#df9a54', '#d4b95c', '#84b09a', '#86a4c0'];
  palette.forEach((color, layer) => {
    const radius = .96 - layer * .047;
    const points = Array.from({length: 47}, (_, i) => {
      const angle = .012 + i / 46 * (Math.PI * 2 - .024);
      const x = Math.sin(angle) ** 3;
      const y = (13*Math.cos(angle) - 5*Math.cos(2*angle) -
        2*Math.cos(3*angle) - Math.cos(4*angle)) / 16;
      return [radius*x, 1.05 + radius*y, .045*Math.cos(angle)];
    });
    b.path(points,.031,color);
  });
}

// A small bevelled heart is real geometry on the toy bear's nose, rather
// than a projected symbol; its curved edges catch the existing scene light.
function bearNoseHeart() {
  const shape=new THREE.Shape();shape.moveTo(0,-.040);
  shape.bezierCurveTo(-.014,-.027,-.040,-.011,-.040,.011);
  shape.bezierCurveTo(-.040,.035,-.013,.043,0,.024);
  shape.bezierCurveTo(.013,.043,.040,.035,.040,.011);
  shape.bezierCurveTo(.040,-.011,.014,-.027,0,-.040);
  const g=new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.004,
    bevelThickness:.004,bevelSegments:3,curveSegments:12});g.computeVertexNormals();return g;
}
const bearNoseHeartShape=bearNoseHeart();
// A single rounded surface follows the lifted arm from its shoulder to the
// paw. Building a small continuous tube is lighter than overlapping spheres.
function bearRaisedArm(b,side,colour) {
  // Roll a continuous oval from the shoulder towards the cheek. A gentle
  // bend keeps the inner elbow from folding through itself at the wrist.
  const curve=new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(side*.29,.69,0),new THREE.Vector3(side*.55,1.00,.13),
    new THREE.Vector3(side*.19,1.11,.365));
  const steps=30,sides=22,frames=curve.computeFrenetFrames(steps,false),p=[],idx=[];
  for(let i=0;i<=steps;i++){
    const angle=Math.PI*i/steps,t=.5-.5*Math.cos(angle),at=curve.getPointAt(t);
    const radius=.158*Math.sin(angle)*(1+.22*t);
    for(let j=0;j<sides;j++){
      const a=j*Math.PI*2/sides,normal=frames.normals[i],binormal=frames.binormals[i];
      const point=at.clone().addScaledVector(normal,radius*Math.cos(a)).addScaledVector(binormal,radius*Math.sin(a));
      p.push(point.x,point.y,point.z);
      if(i<steps){
        const k=i*sides+j,m=i*sides+(j+1)%sides;
        idx.push(k,m,k+sides,m,m+sides,k+sides);
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(idx);g.computeVertexNormals();b.add(g,[0,0,0],[1,1,1],colour);g.dispose();
}
export function littleBear(b) {
  const peach = '#d99a5e', cream = '#ffe1a8', pink = '#ce767e';
  // Preserve the body's existing subtle fur tones while bringing its warm
  // orange colour closer to the photographed character.
  const first=b.colors.length;addOrganicBody('bear','',b);
  const base=new THREE.Color('#e2a075'),warm=new THREE.Color(peach);
  for(let i=first;i<b.colors.length;i+=3){
    b.colors[i]*=warm.r/base.r;b.colors[i+1]*=warm.g/base.g;b.colors[i+2]*=warm.b/base.b;
  }
  b.ball([0,.67,.235],[.25,.29,.075],cream);
  for (const side of [-1,1]) {
    b.ball([side*.32,1.62,.03],[.19,.19,.14],peach);
    b.ball([side*.33,1.63,.15],[.105,.108,.035],pink);
    b.ball([side*.15,1.33,.32],[.050,.061,.032],'#42333e');
    b.ball([side*.14,1.36,.34],[.012,.015,.009],'#fff5de');
    // The raised paw stays part of the same smooth forearm surface.
    bearRaisedArm(b,side,peach);
    b.ball([side*.26,.20,.11],[.21,.20,.22],peach);
  }
  // Mouth, lower lip and tongue are dimensional surfaces set beneath the
  // muzzle, preserving the heart-shaped nose and existing eye animations.
  b.ball([0,1.087,.313],[.145,.105,.045],'#57383d');
  b.ball([0,1.044,.352],[.056,.067,.024],'#cf747e');
  b.path([[0,1.015,.375],[0,1.036,.378],[0,1.052,.378]],.004,'#9d5b65');
  b.ball([0,1.19,.31],[.17,.115,.07],cream);
  b.ball([0,1.25,.37],[.064,.047,.037],pink);
  b.add(bearNoseHeartShape,[0,1.25,.407],[1,1,1],'#9c555c');
  // Short sculpted tufts echo the crown of hair in the reference image.
  for(const [x,h] of [[-.064,.070],[0,.087],[.056,.056]]) {
    b.rod([x,1.637,.064],[x+.065,1.655+h,.086],.054,.005,peach);
  }
  // A small raised sun on the belly echoes the character's photographed
  // emblem. The colored dots stay present as three separate stitched accents.
  b.ball([0,.70,.316],[.14,.14,.025],'#d27e83');
  b.ball([0,.70,.340],[.085,.085,.018],'#e5b659');
  for(let i=0;i<12;i++){
    const a=i*2*Math.PI/12,c=Math.cos(a),d=Math.sin(a);
    b.rod([c*.090,.70+d*.090,.344],[c*.123,.70+d*.123,.345],.004,.003,'#846658');
  }
  for(const side of [-1,1])b.ball([side*.030,.716,.36],[.008,.009,.005],'#765d4c');
  b.path([[-.037,.675,.359],[0,.663,.363],[.037,.675,.359]],.004,'#765d4c');
  for(const [x,y,color] of [[-.16,.73,'#dc7c85'],[.16,.75,'#83abad'],[.15,.59,'#dba85b']]) {
    b.ball([x,y,.302],[.024,.024,.011],color);
  }
}

export function elbowWebs(b) {
  function fan(x, y, scale, turn) {
    const point=(angle,radius) => [
      x+scale*radius*Math.cos(angle+turn),
      y+scale*radius*Math.sin(angle+turn),
      .19*(1-radius*radius)*scale
    ];
    const angles=Array.from({length:8},(_,i)=>.12+i*.40);
    for (const a of angles) b.path([point(a,0),point(a,.52),point(a,1)],.010,'#716976');
    for(let j=0;j<angles.length-1;j++) {
      const a=angles[j], next=angles[j+1];
      for(const r of [.22,.37,.53,.70,.87]) {
        const arc=[];
        for(let i=0;i<=2;i++) {
          const t=i/2;
          arc.push(point(a+(next-a)*t,r*(1-.12*Math.sin(Math.PI*t))));
        }
        b.path(arc,.0065,'#a69a9c');
      }
    }
  }
  fan(-.32,.27,1.05,.36);
  fan(.54,.51,.78,-.90);
}

export function sixPetals(b) {
  b.path([[0,0,0],[.10,.45,0],[-.04,1.0,.04],[.05,1.38,0]],.034,'#526a53');
  leaf(b,[.07,.60,.02],[-.43,.98,.06],.09,'#687957');
  for(let i=0;i<6;i++) {
    const angle=i*Math.PI/3+.11;
    const geometry=curvedPetal(angle,.018,.61,.18,.095,.112);
    b.add(geometry,[.05,1.43,0],[1,1,1],i%2?'#ae7582':'#945d74');
    geometry.dispose();
    const a=[.05+Math.sin(angle)*.12,1.43+Math.cos(angle)*.12,.045];
    const tip=[.05+Math.sin(angle)*.53,1.43+Math.cos(angle)*.53,.12];
    b.rod(a,tip,.014,.004,'#754b62');
  }
  b.ball([.05,1.43,.11],[.11,.10,.06],'#caa67d');
  for(let i=0;i<12;i++) {
    const a=i*Math.PI*2/12,x=.05+Math.cos(a)*.065,y=1.43+Math.sin(a)*.065;
    b.rod([x,y,.14],[x*1.02,y+.025,.18],.004,.003,'#8d785c');
    b.ball([x*1.02,y+.025,.18],[.009,.009,.008],'#e0c898');
  }
}

export function floweringSpray(b, horizontal) {
  const twig='#73615e', foliage='#777f69', petal='#c0a4ac';
  function point(t) {
    return horizontal
      ? [-.94+1.94*t, .28+.80*t+.18*Math.sin(Math.PI*t), .10*Math.sin(t*3.6)]
      : [.12*Math.sin(t*5),.08+1.83*t,.09*Math.sin(t*3)];
  }
  b.path(Array.from({length:7},(_,i)=>point(i/6)),.024,twig);
  for(let i=0;i<7;i++){
    const t=.17+i*.115, side=i%2 ? 1 : -1, [x,y,z]=point(t);
    const end = horizontal ? [x+.20,y+side*.24,z+.045] : [x+side*.24,y+.22,z+.035];
    b.rod([x,y,z],end,.019,.008,twig);
    leaf(b,[x,y,z],[x+side*.14,y+.21,z+.07],.045,foliage);
    if(i%3===0 || (!horizontal && i===5)) {
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.4+i*.13;
        const geometry=curvedPetal(a,.012,.17,.074,.025,.045);
        b.add(geometry,end,[1,1,1],j%2?petal:'#d3bdc0');geometry.dispose();
      }
      b.ball([end[0],end[1],end[2]+.04],[.033,.033,.027],'#ad9566');
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,x=end[0]+Math.cos(a)*.024,y=end[1]+Math.sin(a)*.024;
        b.rod([x,y,end[2]+.045],[x,y,end[2]+.075],.003,.002,'#b39a74');
        b.ball([x,y,end[2]+.075],[.006,.006,.005],'#e3d2ad');
      }
    } else {
      leaf(b,[x,y,z],end,.053,foliage);
    }
  }
}

// These models interpret the two reviewed reference photographs. Their colors
// and composition are intentionally specific to those photographs.
function curvedPetal(angle, innerRadius, length, width, lift, depth) {
  const vertices = [];
  const indices = [];
  const rows = 14;
  const columns = 14;
  const layer=(rows+1)*(columns+1);
  for(let back=0;back<2;back++) for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const radius = innerRadius + length * t;
    for (let column = 0; column <= columns; column++) {
      const u = column / columns * 2 - 1;
      const spread = width * Math.pow(Math.sin(Math.PI * t), 0.55) * u;
      const x = Math.sin(angle) * radius + Math.cos(angle) * spread;
      const y = Math.cos(angle) * radius - Math.sin(angle) * spread;
      const curl = lift * t * t + depth * (1 - u * u) * Math.sin(Math.PI * t)
        +.007*Math.cos(u*13+t*3+angle)*Math.sin(Math.PI*t)*(1-u*u)
        +(back?-.012:.012)*Math.sin(Math.PI*t);
      vertices.push(x, y, curl);
    }
  }
  for(let back=0;back<2;back++) for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = back*layer+row * (columns + 1) + col;
      const b = a + columns + 1;
      if(back) indices.push(a,a+1,b,b,a+1,b+1);
      else indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  for(let row=0;row<rows;row++)for(const col of [0,columns]){
    const a=row*(columns+1)+col,b=a+columns+1;
    indices.push(a,b,a+layer,b,b+layer,a+layer);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function leafGeometry(start, end, width, bend) {
  const vertices = [];
  const indices = [];
  const rows = 8;
  const layer=(rows+1)*3;
  for(let back=0;back<2;back++) for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const x = THREE.MathUtils.lerp(start[0], end[0], t);
    const y = THREE.MathUtils.lerp(start[1], end[1], t);
    const z = THREE.MathUtils.lerp(start[2], end[2], t) + Math.sin(Math.PI * t) * bend;
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const length = Math.hypot(dx, dy) || 1;
    const half = width * Math.sin(Math.PI * t);
    for (const side of [-1, 0, 1]) {
      vertices.push(x - dy / length * half * side, y + dx / length * half * side,
        z + (side === 0 ? .08 * Math.sin(Math.PI * t) : 0)
          +(back?-.008:.008)*Math.sin(Math.PI*t));
    }
  }
  for(let back=0;back<2;back++) for (let row = 0; row < rows; row++) {
    for (let col = 0; col < 2; col++) {
      const a = back*layer+row * 3 + col;
      if(back)indices.push(a,a+1,a+3,a+1,a+4,a+3);
      else indices.push(a,a+3,a+1,a+1,a+3,a+4);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function leaf(b, start, end, width, color) {
  const geometry=leafGeometry(start,end,width,.04);
  b.add(geometry,[0,0,0],[1,1,1],color);geometry.dispose();
  const point=(t,u)=>{
    const dx=end[0]-start[0],dy=end[1]-start[1],len=Math.hypot(dx,dy)||1;
    const span=width*Math.sin(Math.PI*t);
    return [THREE.MathUtils.lerp(start[0],end[0],t)-dy/len*span*u,
      THREE.MathUtils.lerp(start[1],end[1],t)+dx/len*span*u,
      THREE.MathUtils.lerp(start[2],end[2],t)+.04*Math.sin(Math.PI*t)+.08*(1-Math.abs(u))*Math.sin(Math.PI*t)+.01];
  };
  b.path([point(.02,0),point(.32,0),point(.66,0),point(.98,0)],.006,'#9da476');
  for(const t of [.28,.48,.66])for(const side of [-1,1])
    b.path([point(t,0),point(t+.07,side*.45),point(t+.12,side*.78)],.0025,'#87916d');
}

export function buildPrototypeRose(b) {
  const darkGreen = '#37613c';
  b.path([[0,0,0],[.10,.40,.01],[.07,.90,0],[.11,1.35,0],[.06,1.84,0]], .043, '#527247');
  leaf(b, [.07,.55,.02], [-.48,1.02,.08], .11, darkGreen);
  leaf(b, [.07,.62,.02], [.52,1.09,.08], .12, '#648a4c');
  leaf(b, [.07,.68,.01], [.38,1.25,-.02], .095, '#4f7c40');
  leaf(b, [.04,1.70,0], [-.63,1.84,.06], .13, '#4f7b42');
  leaf(b, [.09,1.70,0], [.68,1.76,.03], .14, '#45783d');
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    leaf(b,[0,1.91,-.09],[Math.sin(a)*.30,1.91+Math.cos(a)*.30,-.05],.07,'#507749');
  }

  // Layered, curved petals form a deep cup with a visible spiral centre.
  const centre = [0, 1.91, 0];
  const layers = [
    { count: 8, radius: .17, length: .50, width: .27, lift: -.22, depth: .12, color: '#ad2734' },
    { count: 7, radius: .09, length: .42, width: .23, lift: -.10, depth: .16, color: '#c63840' },
    { count: 6, radius: .03, length: .29, width: .17, lift: .02, depth: .14, color: '#d64b4c' },
    { count: 4, radius: .00, length: .18, width: .11, lift: .09, depth: .09, color: '#a92031' },
  ];
  layers.forEach((layer, layerIndex) => {
    for (let i = 0; i < layer.count; i++) {
      const angle = i * Math.PI * 2 / layer.count + layerIndex * .48;
      const asymmetry=1+.045*Math.sin(i*2.1+layerIndex);
      const geometry = curvedPetal(angle,layer.radius,layer.length*asymmetry,
        layer.width*(2-asymmetry),layer.lift,layer.depth);
      const first=b.colors.length;
      b.add(geometry, [centre[0], centre[1], centre[2] + layerIndex * .10],
        [1, .87, 1], layer.color);
      const position=geometry.attributes.position,ix=geometry.index;
      const base=new THREE.Color(layer.color),tip=new THREE.Color('#ec9891'),tone=new THREE.Color();
      for(let n=0;n<ix.count;n++){
        const j=ix.getX(n),distance=Math.hypot(position.getX(j),position.getY(j));
        const blend=THREE.MathUtils.clamp((distance-layer.radius)/layer.length,0,1)*.28;
        tone.copy(base).lerp(tip,blend);
        b.colors[first+n*3]=tone.r;b.colors[first+n*3+1]=tone.g;b.colors[first+n*3+2]=tone.b;
      }
      geometry.dispose();
    }
  });

  // The source includes small ink diamonds suspended beneath the blossom.
  for (const [x, y] of [[-.40,1.39],[-.37,.57],[.38,.46]]) {
    b.path([[x,y+.09,.17],[x+.055,y,.17],[x,y-.09,.17],[x-.055,y,.17],[x,y+.09,.17]],
      .012, '#302d34');
    for (let j = 1; j <= 3; j++) b.ball([x,y+.15+j*.075,.17],[.015,.015,.015],'#302d34');
  }
}

// Shared organic tooth crowns retain the paired upper/lower dental arches
// while avoiding conspicuous rectangular blocks at close viewing distances.
function toothCrown() {
  const g=new THREE.SphereGeometry(1,8,6),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),base=1-.12*Math.max(0,-y);
    const rounded=(v,power)=>Math.sign(v)*Math.pow(Math.abs(v),power);
    p.setXYZ(i,rounded(x,.65)*base,rounded(y,.52),rounded(z,.70)*base);
  }
  p.needsUpdate=true;g.computeVertexNormals();return g;
}
const toothCrownShape=toothCrown(), skullSmallOrb=new THREE.SphereGeometry(1,12,8);
// The nasal aperture has curved lobes and a narrow bridge like a skull,
// instead of a flat triangular symbol on the front of the face.
function nasalOpening() {
  const shape=new THREE.Shape();shape.moveTo(0,.245);
  shape.bezierCurveTo(.045,.23,.065,.18,.075,.13);
  shape.bezierCurveTo(.085,.08,.12,.045,.125,.005);
  shape.bezierCurveTo(.095,-.012,.040,.010,0,.035);
  shape.bezierCurveTo(-.040,.010,-.095,-.012,-.125,.005);
  shape.bezierCurveTo(-.12,.045,-.085,.08,-.075,.13);
  shape.bezierCurveTo(-.065,.18,-.045,.23,0,.245);
  const g=new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.008,
    bevelThickness:.008,bevelSegments:2,curveSegments:8});g.computeVertexNormals();return g;
}
const nasalOpeningShape=nasalOpening();
function facialBone(b, origin, size, light, character=0) {
  const width=[1,.88,1.10][character], eyeWidth=[.20,.17,.23][character];
  const p = (x,y,z) => [origin[0]+x*size*width,origin[1]+y*size,origin[2]+z*size];
  const skin = light ? '#d2b8a5' : '#a98d80';
  const shadow = '#332d32';
  const dark = '#1d1d24';
  // Cranial dome plus a shaped facial mask, projecting in depth.
  const bones=[
    [...p(0,1.58,-.03),.55*size*width,.71*size,.46*size],
    [...p(0,1.04,.10),.45*size*width,.45*size,.36*size],
    [...p(0,.75,.10),.37*size*width,.22*size,.31*size]
  ];
  const sockets=[-1,1].map(side=>[...p(side*.25,1.32,.40),eyeWidth*size,(.22-character*.015)*size,.14*size]);
  // The pale foreground skull has the distinct dark cranial perforation in
  // the source tattoo. It is cut into the solid bone surface, not painted on.
  if(character===2)sockets.push([...p(.20,2.02,.34),.105*size,.105*size,.18*size]);
  addOrganicPortrait(b,bones,sockets,skin);
  for (const side of [-1, 1]) {
    // A recessed shadow sits behind the subtracted socket rather than
    // bulging out as a black eye-shaped sphere.
    b.ball(p(side*.25,1.32,.29),[eyeWidth*.96*size,(.22-character*.015)*.96*size,.025*size],dark,[0,0,-side*(.12+character*.06)]);
    b.path([p(side*.07,1.54,.42),p(side*.25,1.58,.43),p(side*.42,1.48,.34)],
      .025*size,'#8b716a');
    b.rod(p(side*.18,1.08,.44),p(side*.44,1.16,.29),.030*size,.018*size,'#886e67');
    b.path([p(side*.42,.98,.29),p(side*.40,.76,.30),p(side*.29,.58,.32)],.055*size,'#69585a');
  }
  b.add(nasalOpeningShape,p(0,.99,.43),[size,size,size],dark);
  // A shallow recessed oral cavity frames both arches; every tooth remains a
  // rounded volumetric crown, slightly in front of that cavity.
  b.ball(p(0,.705,.465),[.32*size,.145*size,.018*size],shadow);
  const half=character===2?6:5;
  for(let tooth=-half;tooth<=half;tooth++){
    const x=tooth*.31/half,outer=Math.abs(tooth)/half;
    const upperWidth=(character===2?.022:.026)*(1-.17*outer)*size;
    const height=(.050+.008*(1-outer))*size;
    b.add(toothCrownShape,p(x,.765,.493),[upperWidth,height,.034*size],light?'#ead4bf':'#ccb3a0',
      [0,0,tooth*.025]);
    b.add(toothCrownShape,p(x,.650,.485),[upperWidth*.92,height*.80,.030*size],light?'#ddc4b0':'#bba192',
      [0,0,-tooth*.025]);
  }
  b.path([p(-.37,.71,.29),p(0,.54,.34),p(.37,.71,.29)],.035*size,shadow);
  // Each skull keeps its own identity from the photograph: a mechanical
  // eye and plated crown, a flame-surrounded worn skull, or a bullet opening.
  if(character===0){
    const eye=p(.25,1.32,.405);
    b.ring(eye,.158*size,.019*size,'#5f5551');
    b.ring(p(.25,1.32,.428),.105*size,.012*size,'#9b795e');
    b.add(skullSmallOrb,p(.25,1.32,.431),[.075*size,.075*size,.018*size],'#96523d');
    b.add(skullSmallOrb,p(.25,1.32,.449),[.029*size,.029*size,.009*size],dark);
    b.add(skullSmallOrb,p(.27,1.345,.457),[.010*size,.010*size,.005*size],'#e8c79f');
    b.path([p(.02,2.23,.10),p(.20,2.18,.22),p(.37,2.03,.25),p(.39,1.79,.29)],.012*size,shadow);
    b.path([p(.20,2.18,.22),p(.15,1.98,.36),p(.30,1.86,.38),p(.39,1.79,.29)],.010*size,shadow);
    b.path([p(.40,1.78,.30),p(.45,1.53,.29),p(.44,1.15,.29),p(.31,.95,.38)],.012*size,shadow);
    for(const [x,y,z] of [[.20,2.18,.22],[.39,1.79,.29],[.44,1.15,.29]])
      b.add(skullSmallOrb,p(x,y,z),[.022*size,.022*size,.011*size],'#98847a');
  }else if(character===1){
    b.path([p(-.10,2.21,.12),p(-.13,2.02,.30),p(-.07,1.87,.40),p(-.14,1.70,.41)],.008*size,shadow);
    for(const side of [-1,1])b.path([p(side*.38,1.48,.29),p(side*.42,1.35,.28),p(side*.37,1.20,.32)],.012*size,shadow);
  }else{
    b.add(skullSmallOrb,p(.20,2.02,.285),[.078*size,.080*size,.008*size],dark);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,c=Math.cos(a),d=Math.sin(a);
      b.path([p(.20+c*.070,2.02+d*.070,.34),p(.20+c*.13,2.02+d*.13,.33),
        p(.20+c*(.16+(i%3)*.022),2.02+d*(.16+(i%3)*.022),.30)],.006*size,shadow);
    }
  }
}

export function buildPrototypeSkulls(b) {
  // Three staggered skulls follow the photographed composition.
  facialBone(b, [.47,1.43,0], .77, false, 0);
  facialBone(b, [-.53,.64,.04], .62, false, 1);
  facialBone(b, [.40,0,.17], .76, true, 2);
}

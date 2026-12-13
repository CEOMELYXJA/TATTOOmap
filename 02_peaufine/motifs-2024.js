import * as THREE from 'three';
import { addOrganicBody } from './animal-detail.js?v=organic-13';
// Volumetric interpretations of subjects identified in the 2024 archive.
// Built with the shared geometry batcher so identical motifs can be reused.
const ink = 0x29292c;
const stone = 0x96928d;
const silver = 0xc7c2b9;
const bark = 0x524b40;
const pine = 0x365348;

// Shared curved geometry keeps the sculpted archive objects efficient.
function loft(rings,segments=32) {
  // Smooth cross-sections keep the truck's original proportions while
  // rounding the broad panels between the supplied profile stations.
  const profile=new THREE.CatmullRomCurve3(rings.map(([z,w,y])=>new THREE.Vector3(z,w,y)));
  const height=new THREE.CatmullRomCurve3(rings.map(([, , ,h])=>new THREE.Vector3(h,0,0)));
  const rows=(rings.length-1)*4,positions=[],indices=[];
  for(let i=0;i<=rows;i++) {
    const t=i/rows,p=profile.getPoint(t),h=height.getPoint(t).x;
    for(let j=0;j<=segments;j++) {
      const angle=j*Math.PI*2/segments;
      positions.push(Math.cos(angle)*p.y,p.z+Math.sin(angle)*h,p.x);
      if(i<rows && j<segments){
        const a=i*(segments+1)+j,b=a+segments+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const truckCabin=loft([[-.96,.24,.91,.32],[-.86,.48,1.02,.47],[-.60,.53,1.08,.49],
  [.12,.52,1.06,.47],[.27,.47,1.00,.42]]);
const truckHood=loft([[.12,.47,.63,.22],[.26,.54,.64,.25],[.95,.51,.65,.24],
  [1.18,.43,.66,.25],[1.23,.30,.66,.18]]);
const wheelRing=new THREE.TorusGeometry(.22,.065,10,32);
const wheelHub=new THREE.TorusGeometry(.105,.018,8,24);
const millRoof=new THREE.ConeGeometry(.39,.34,48);
const millTower=new THREE.LatheGeometry([
  new THREE.Vector2(.46,.12),new THREE.Vector2(.445,.26),new THREE.Vector2(.405,.65),
  new THREE.Vector2(.365,1.04),new THREE.Vector2(.325,1.43),new THREE.Vector2(.29,1.68)
],48);
// Curved cloth with shallow folds, modelled as one shaded 3D surface.
function reaperRobe() {
  const profile=new THREE.SplineCurve([
    new THREE.Vector2(.62,0),new THREE.Vector2(.60,.10),new THREE.Vector2(.54,.35),
    new THREE.Vector2(.47,.65),new THREE.Vector2(.39,.99),new THREE.Vector2(.32,1.25)
  ]),positions=[],indices=[],rows=36,segments=48;
  for(let i=0;i<=rows;i++) {
    const t=i/rows,p=profile.getPoint(t);
    for(let j=0;j<=segments;j++) {
      const a=j*Math.PI*2/segments;
      const fold=(.025+.028*(1-t))*Math.sin(a*7+.35*Math.sin(t*4));
      const r=p.x+fold;
      positions.push(Math.cos(a)*r,p.y,Math.sin(a)*r);
      if(i<rows&&j<segments){const k=i*(segments+1)+j;indices.push(k,k+segments+1,k+1,k+1,k+segments+1,k+segments+2);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const robeGeometry=reaperRobe();
function gearGeometry() {
  const shape=new THREE.Shape(),teeth=16;
  for(let i=0;i<teeth*4;i++){
    const angle=i*Math.PI*2/(teeth*4),radius=(i%4===1||i%4===2)?1:.87;
    const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
    if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  const hole=new THREE.Path();hole.absarc(0,0,.66,0,Math.PI*2,true);shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:true,bevelSize:.025,
    bevelThickness:.025,bevelSegments:2,curveSegments:8});
}
const gear=gearGeometry();
function scytheGeometry() {
  const shape=new THREE.Shape();shape.moveTo(0,0);
  shape.bezierCurveTo(.38,.31,.93,.55,1.37,.40);
  shape.bezierCurveTo(1.58,.33,1.71,.17,1.76,-.05);
  shape.bezierCurveTo(1.40,.20,.90,.23,.51,.18);
  shape.bezierCurveTo(.27,.15,.12,.08,0,0);
  const g=new THREE.ExtrudeGeometry(shape,{depth:.06,bevelEnabled:true,bevelThickness:.012,
    bevelSize:.012,bevelSegments:3,curveSegments:18});g.computeVertexNormals();return g;
}
const scytheBlade=scytheGeometry();
function featherGeometry(detail=false) {
  const points=[],indices=[],rows=detail?20:10,columns=detail?10:6;
  for(let face=0;face<2;face++)for(let row=0;row<=rows;row++){
    const t=row/rows,width=Math.pow(Math.sin(Math.PI*t),.75)*(1-.18*t);
    for(let col=0;col<=columns;col++){
      const u=col/columns*2-1,edge=Math.abs(u);
      // A raised shaft and very shallow diagonal barbs live in the surface,
      // while the layered outline tapers naturally rather than ending square.
      const shaft=detail?.055*Math.exp(-u*u*28)*Math.sin(Math.PI*t):0;
      const barb=detail?.008*Math.sin(t*65+edge*9)*edge*(1-edge)*Math.sin(Math.PI*t):0;
      const asymmetry=detail?1+(u<0?-.07:.05)*Math.sin(Math.PI*t):1;
      const center=.10*Math.sin(Math.PI*t)*(1-u*u)+.09*t*t+shaft+barb;
      points.push(u*width*asymmetry,t,center+(face?-.012:.012));
    }
  }
  const offset=(rows+1)*(columns+1);
  for(let face=0;face<2;face++)for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const a=face*offset+row*(columns+1)+col,b=a+columns+1;
    if(face)indices.push(a,a+1,b,a+1,b+1,b);else indices.push(a,b,a+1,a+1,b,b+1);
  }
  // Join both surfaces around their perimeter so each feather is a real volume.
  if(detail)for(let row=0;row<rows;row++)for(const col of [0,columns]) {
    const a=row*(columns+1)+col,b=a+columns+1,c=a+offset,d=b+offset;
    if(col===0)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const feather=featherGeometry(),wingFeather=featherGeometry(true),suckerRim=new THREE.TorusGeometry(1,.23,6,12),follicle=new THREE.SphereGeometry(1,8,6),scorpionJoint=new THREE.TorusGeometry(1,.045,6,18),up=new THREE.Vector3(0,1,0),zero=[0,0,0];
function taperedTube(b,points,base,tip,color) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const steps=Math.max(24,points.length*5),sides=8,frames=curve.computeFrenetFrames(steps,false);
  const positions=[],indices=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,point=curve.getPointAt(t),radius=THREE.MathUtils.lerp(base,tip,t*t);
    for(let j=0;j<=sides;j++){
      const a=j*Math.PI*2/sides;
      const offset=frames.normals[i].clone().multiplyScalar(Math.cos(a)*radius)
        .addScaledVector(frames.binormals[i],Math.sin(a)*radius);
      positions.push(point.x+offset.x,point.y+offset.y,point.z+offset.z);
      if(i<steps&&j<sides){const k=i*(sides+1)+j;indices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();b.add(geometry,zero,[1,1,1],color);geometry.dispose();
}

function forest(b) {
  // A cluster of individual trunks and radiating evergreen branches.
  const needlePoints=[],needleFaces=[];
  function needle(start,end){
    const a=new THREE.Vector3(...start),d=new THREE.Vector3(...end).sub(a).normalize();
    const u=new THREE.Vector3().crossVectors(d,Math.abs(d.y)<.9?up:new THREE.Vector3(1,0,0)).normalize().multiplyScalar(.012);
    const v=new THREE.Vector3().crossVectors(d,u).normalize().multiplyScalar(.012),first=needlePoints.length/3;
    for(let k=0;k<4;k++){
      const angle=k*Math.PI/2,p=a.clone().addScaledVector(u,Math.cos(angle)).addScaledVector(v,Math.sin(angle));
      needlePoints.push(p.x,p.y,p.z);
    }
    needlePoints.push(...end);
    for(let k=0;k<4;k++)needleFaces.push(first+k,first+(k+1)%4,first+4);
  }
  for (const [x,z,h] of [[-.82,-.32,1.65],[-.36,.12,2.15],[.28,-.18,2.55],[.87,.16,1.8],[.15,.55,1.48]]) {
    b.rod([x,.08,z],[x,h,z],.085,.026,bark);
    for (let level=0; level<5; level++) {
      const y=h*(.33+level*.12), width=(.59-level*.075)*h/2;
      for (let branch=0; branch<7; branch++) {
        const angle=branch*Math.PI*2/7 + level*.42;
        const end=[x+Math.cos(angle)*width,y+.15,z+Math.sin(angle)*width];
        b.rod([x,y,z],end,.045,.009,pine);
        b.rod(end,[end[0]*.97,y-.1,end[2]*.97],.03,.004,pine);
        const mid=[x+(end[0]-x)*.65,y+.09,z+(end[2]-z)*.65];
        for(const side of [-1,1]) needle(mid,
          [end[0]-Math.sin(angle)*side*.10,y-.04,end[2]+Math.cos(angle)*side*.10]);
      }
    }
  }
  const fine=new THREE.BufferGeometry();fine.setAttribute('position',new THREE.Float32BufferAttribute(needlePoints,3));
  fine.setIndex(needleFaces);fine.computeVertexNormals();b.add(fine,zero,[1,1,1],0x567460);fine.dispose();
}

function mechanism(b,workId) {
  // Each gear is a single beveled volume, with inlaid spokes and fasteners.
  for (const [x,y,r,z] of [[-.42,1.56,.55,.02],[.49,.91,.51,.16],[.05,.38,.29,.04]]) {
    b.add(gear,[x,y,z-.065],[r,r,1],stone);
    b.ring([x,y,z+.075],r*.70,.024,silver);
    b.ring([x,y,z+.085],r*.32,.023,silver);
    // Subtle machined bands add relief to the bevel without extra objects.
    b.ring([x,y,z+.074],r*.77,.008,0x7d7973);
    b.ring([x,y,z+.092],r*.25,.008,0xeee6d8);
    b.ball([x,y,z+.05],[.105,.105,.10],ink);
    b.ball([x,y,z+.155],[.045,.045,.028],silver);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,c=Math.cos(a),d=Math.sin(a);
      b.rod([x+c*r*.18,y+d*r*.18,z+.07],[x+c*r*.73,y+d*r*.73,z+.07],.035,.026,stone);
      b.ball([x+c*r*.68,y+d*r*.68,z+.105],[.018,.018,.014],silver);
    }
  }
  if(workId==='wix-upload-2024-021') {
    // The original contains an engine and drive belt; retain the existing
    // gears while adding dimensional cylinders, belts and curved exhaust.
    const engine=0x615d5b,light=0xb3a89e,dark=0x38383a;
    for(let i=0;i<5;i++) {
      const z=-.17+i*.085;
      b.path([[.12,.91,z],[.14,1.25,z],[.31,1.38,z],[.64,1.38,z],[.79,1.20,z],[.79,.93,z]],.045,i%2?engine:light);
    }
    b.path([[-.68,1.55,.22],[-.91,1.35,.22],[-.89,.72,.22],[-.55,.34,.22],
      [-.28,.44,.22],[-.22,1.43,.22],[-.45,1.63,.22],[-.68,1.55,.22]],.075,dark);
    b.path([[.48,.50,.22],[.72,.57,.25],[.95,.74,.22],[.98,.97,.18],[1.04,1.12,.16]],.075,light);
    for(let i=0;i<5;i++) {
      const y=.57+i*.13;
      b.path([[-.83,y,.30],[-.77,y+.02,.31],[-.70,y+.02,.31]],.009,light);
    }
  }
}

// Rounded blackwork bell: one smooth, lobed 3D surface shaded per vertex.
// Its muted rose and ink grooves follow the source tattoo rather than a
// repeated row of separate spheres or a flat projection of the photograph.
function jellyBell() {
  const positions=[],indices=[],rings=18,segments=64;
  for(let i=0;i<=rings;i++) {
    const phi=(Math.PI*.5)*(i/rings), radial=Math.sin(phi);
    for(let j=0;j<=segments;j++) {
      const a=j*Math.PI*2/segments, lobe=1-.065*Math.pow(Math.cos(a*4),8)*radial;
      positions.push(Math.cos(a)*.67*radial*lobe,1.56+.94*Math.cos(phi),Math.sin(a)*.59*radial*lobe);
      if(i<rings&&j<segments){const k=i*(segments+1)+j;indices.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const jellyBellShape=jellyBell();
function jellyUnderside() {
  const positions=[],indices=[],rings=12,segments=64;
  for(let i=0;i<=rings;i++){
    const t=i/rings;
    for(let j=0;j<=segments;j++){
      const a=j*Math.PI*2/segments,scallop=1-.065*Math.pow(Math.cos(a*4),8)*t;
      positions.push(Math.cos(a)*.67*t*scallop,1.56-.105*(1-t*t),Math.sin(a)*.59*t*scallop);
      if(i<rings&&j<segments){const k=i*(segments+1)+j;indices.push(k,k+segments+1,k+1,k+1,k+segments+1,k+segments+2);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const jellyUndersideShape=jellyUnderside();
function jellyOralArm() {
  // A gently twisted, ruffled volume, not a flat panel; it is visible from
  // either side and tapers organically toward the trailing end.
  const positions=[],indices=[],rows=28,sides=12;
  for(let i=0;i<=rows;i++) {
    const t=i/rows, width=(.075+.08*Math.sin(Math.PI*t))*(1-.60*t);
    const twist=t*1.8, sway=.08*Math.sin(t*7.5);
    for(let j=0;j<=sides;j++) {
      const a=j*Math.PI*2/sides, edge=Math.cos(a), thickness=Math.sin(a)*.025;
      const ruffle=.035*Math.sin(t*23)*Math.abs(edge)*Math.sin(Math.PI*t);
      const x=edge*(width+ruffle),z=thickness;
      positions.push(sway+x*Math.cos(twist)-z*Math.sin(twist),-1.25*t,z*Math.cos(twist)+x*Math.sin(twist));
      if(i<rows&&j<sides){const k=i*(sides+1)+j;indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const jellyArmShape=jellyOralArm();
function jellyfish(b) {
  const first=b.colors.length;
  b.add(jellyBellShape,zero,[1,1,1],0xae8089);
  const p=jellyBellShape.attributes.position,ix=jellyBellShape.index;
  const rose=new THREE.Color(0xb8878e),pink=new THREE.Color(0xd0a3a4),dark=new THREE.Color(0x55454f),shade=new THREE.Color();
  for(let i=0;i<ix.count;i++) {
    const j=ix.getX(i),x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=Math.atan2(z/.59,x/.67);
    const rim=1-THREE.MathUtils.smoothstep(y,1.56,1.72);
    const groove=Math.pow(Math.abs(Math.cos(a*4)),18)*THREE.MathUtils.smoothstep(2.49-y,.02,.42);
    shade.copy(rose).lerp(pink,.22+.2*Math.max(0,Math.sin(a*4))).lerp(dark,Math.min(.67,rim*.58+groove*.40));
    const q=first+i*3;b.colors[q]=shade.r;b.colors[q+1]=shade.g;b.colors[q+2]=shade.b;
  }
  // A shallow domed underside makes the bell a complete volume from below.
  b.add(jellyUndersideShape,zero,[1,1,1],0x997781);
  // Dark scalloped outline and delicate interior radial channels.
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4, rib=[];
    for(const r of [.16,.30,.45,.60,.76,.90,.99]) {
      const phi=Math.asin(r),lobe=1-.065*Math.pow(Math.cos(a*4),8)*r;
      rib.push([Math.cos(a)*.672*r*lobe,1.56+.943*Math.cos(phi),Math.sin(a)*.592*r*lobe]);
    }
    b.path(rib,.011,0x6d535d);
    for(const side of [-1,1]){
      const branch=[];
      for(const r of [.40,.53,.66,.79,.91]){
        const angle=a+side*(r-.40)*.23,phi=Math.asin(r),lobe=1-.065*Math.pow(Math.cos(angle*4),8)*r;
        branch.push([Math.cos(angle)*.672*r*lobe,1.56+.763*Math.cos(phi),Math.sin(angle)*.592*r*lobe]);
      }
      b.path(branch,.0035,0x95727e);
    }
    const rim=[];
    for(let j=0;j<=6;j++){
      const angle=a+j*Math.PI/24,wave=Math.sin(j*Math.PI/6);
      rim.push([Math.cos(angle)*(.64+.025*wave),1.56-.035*wave,Math.sin(angle)*(.56+.022*wave)]);
    }
    b.path(rim,.023,0x65535c);
  }
  // Three sculpted, frilled oral arms and many fine, trailing tentacles.
  for(let i=0;i<4;i++) {
    const a=i*Math.PI*2/4;
    b.add(jellyArmShape,[Math.cos(a)*.11,1.51,Math.sin(a)*.10],
      [1+i%2*.1,1.24+i*.08,1],i%2?0xc5a0a2:0xb98d93,[0,a,0]);
  }
  for(let i=0;i<14;i++) {
    const a=i*Math.PI*2/14,rad=.43+(i%3)*.05,x=Math.cos(a)*rad,z=Math.sin(a)*rad*.86;
    const length=1.86+(i%5)*.15,wind=(i%2?1:-1)*(.10+(i%4)*.025);
    taperedTube(b,[[x,1.55,z],[x*1.12,1.17,z*1.08],[x+wind,.78,z+.04],[x+wind*.6,1.55-length*.82,z-.08],[x+wind*1.4,1.55-length,z-.03]],.014,.0015,i%2?0x8d707a:0xb5969e);
  }
}

// A continuous mantle and web connect the arms, following the silhouette of
// the original tattoo. Curved surfaces are real geometry, never image planes.
const octopusProfile=[[.96,.27,.27],[1.06,.36,.34],[1.18,.44,.40],[1.29,.46,.44],
    [1.40,.43,.41],[1.52,.35,.32],[1.63,.34,.29],[1.75,.37,.30],
    [1.89,.39,.31],[2.03,.35,.29],[2.16,.25,.23],[2.24,.10,.12],[2.26,0,0]];
const octopusContour=new THREE.CatmullRomCurve3(octopusProfile.map(([y,rx,rz])=>new THREE.Vector3(y,rx,rz)));
function octopusMantle() {
  const positions=[],indices=[],segments=48,rows=72;
  for(let i=0;i<=rows;i++) {
    const contour=octopusContour.getPoint(i/rows),y=contour.x,rx=Math.max(0,contour.y),rz=Math.max(0,contour.z);
    for(let k=0;k<=segments;k++) {
      const angle=k*Math.PI*2/segments, wave=1+.025*Math.cos(angle*3+y*4);
      positions.push(Math.cos(angle)*rx*wave,y,Math.sin(angle)*rz*wave);
      if(i<rows&&k<segments){const n=i*(segments+1)+k;indices.push(n,n+segments+1,n+1,n+1,n+segments+1,n+segments+2);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const octopusSkin=octopusMantle();
function octopusWeb() {
  const p=[],idx=[],segments=64,rings=6;
  for(let face=0;face<2;face++) for(let r=0;r<=rings;r++) {
    const t=r/rings, radius=.28+.46*t;
    for(let k=0;k<=segments;k++) {
      const a=k*Math.PI*2/segments;
      const scallop=Math.pow(Math.abs(Math.cos(a*4)),2),reach=radius+(t*t)*.13*scallop;
      p.push(Math.cos(a)*reach,1.14-.23*t+.065*Math.sin(t*Math.PI)+(face?-.008:.008),Math.sin(a)*reach*.88);
      if(r<rings&&k<segments){const off=face*(rings+1)*(segments+1),n=off+r*(segments+1)+k,m=n+segments+1;
        if(face)idx.push(n,m,n+1,n+1,m,m+1);else idx.push(n,n+1,m,n+1,m+1,m);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
const octopusMembrane=octopusWeb();
function octopus(b,workId) {
  const dark=workId==='wix-upload-2024-029', skin=dark?0x78686d:0x928e8a;
  const shade=dark?0x5a4a50:0x716e6d, highlight=dark?0x9e898b:0xb5aaa0;
  const first=b.colors.length;
  b.add(octopusSkin,zero,[1,1,1],skin);
  const p=octopusSkin.attributes.position,ix=octopusSkin.index;
  const base=new THREE.Color(skin),lighter=new THREE.Color(highlight),darker=new THREE.Color(shade),tone=new THREE.Color();
  for(let i=0;i<ix.count;i++){
    const j=ix.getX(i),x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const pattern=(Math.sin(x*23+y*17+Math.cos(z*14))*Math.sin(z*19-y*13)+1)*.5;
    tone.copy(base).lerp(lighter,.06+pattern*.18).lerp(darker,.07*(1-pattern));
    const k=first+i*3;b.colors[k]=tone.r;b.colors[k+1]=tone.g;b.colors[k+2]=tone.b;
  }
  b.add(octopusMembrane,zero,[1,1,1],skin);
  // Narrow, recessed eyes and sculpted brows sit where the animal's mantle
  // meets its arms; the existing shared eye detail supplies subtle highlights.
  for(const side of [-1,1]) {
    b.ball([side*.27,1.29,.405],[.105,.09,.105],skin);
    b.path([[side*.13,1.34,.414],[side*.22,1.37,.438],[side*.31,1.36,.414]],.018,shade);
    b.path([[side*.19,1.21,.40],[side*.26,1.19,.415],[side*.32,1.21,.39]],.012,highlight);
  }
  // Asymmetric reach and spiral tips avoid identical, straight radial tubes.
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4+.12,c=Math.cos(a),s=Math.sin(a),turn=i%2?1:-1;
    // The skull composition has three elevated, coiling arms, whereas the
    // marine-sleeve animal reaches more broadly and hangs its tips lower.
    // Their distinct paths avoid duplicating one generic octopus silhouette.
    const lift=[.05,.30,.18,.43,.08,.25,.12,.34][i];
    const reach=(dark?[1.08,1.22,1.13,1.26,1.12,1.19,1.08,1.24]:[1.22,1.05,1.31,1.09,1.25,1.08,1.30,1.12])[i];
    const rise=(dark?[.86,.12,.68,.06,.82,.12,.04,.16]:[.20,.43,.10,.32,.06,.38,.14,.29])[i];
    const point=(r,t,y)=>[c*r-s*t,y,s*r+c*t];
    const pts=[point(.30,0,1.15),point(.54,0,1.04),point(.80,turn*.10,.86+lift*.25+rise*.18),
      point(reach,turn*.20,.51+lift+rise*.55),point(reach+.08,turn*.40,.45+lift+rise*.82),
      point(reach-.10,turn*.53,.58+lift+rise),point(reach-.18,turn*.42,.72+lift+rise)];
    taperedTube(b,pts,.155,.014,skin);
    const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
    for(let j=0;j<12;j++) {
      const t=.12+j*.064,pos=curve.getPointAt(t),tangent=curve.getTangentAt(t);
      const down=new THREE.Vector3(0,-1,0).addScaledVector(tangent,tangent.y).normalize();
      const across=new THREE.Vector3().crossVectors(tangent,down).normalize();
      const radius=THREE.MathUtils.lerp(.145,.024,t*t),cup=THREE.MathUtils.lerp(.029,.012,t);
      for(const side of [-1,1]) {
        const normal=down.clone().multiplyScalar(.82).addScaledVector(across,.40*side).normalize();
        const location=pos.clone().addScaledVector(normal,radius*.98);
        const orientation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
        b.add(suckerRim,location.toArray(),[cup,cup,cup*.7],highlight,zero,orientation);
        // The small rounded inset shares a lighter mesh; its surface still
        // follows the tilted cup and remains within the same animated batch.
        b.add(follicle,location.clone().addScaledVector(normal,-.002).toArray(),
          [cup*.52,cup*.52,cup*.18],shade,zero,orientation);
      }
    }
  }
  // A small number of low-relief papillae break up the smooth mantle without
  // adding draw calls or changing the interaction/photo association.
  for(let j=0;j<42;j++) {
    const contour=octopusContour.getPoint(.48+(j%7)*.060),y=contour.x,angle=j*2.399963;
    const wave=1+.025*Math.cos(angle*3+y*4),rx=contour.y*wave,rz=contour.z*wave;
    b.add(follicle,[Math.cos(angle)*rx,y,Math.sin(angle)*rz],[.012,.010,.012],j%3?highlight:shade);
  }
}

// A thin, rounded volume between the fore-toes: no image or flat billboard.
function frogToeWeb() {
  const shape=new THREE.Shape();
  shape.moveTo(-.045,0);shape.quadraticCurveTo(.015,.10,0,.17);
  shape.quadraticCurveTo(.035,.15,.065,.19);shape.quadraticCurveTo(.095,.16,.13,.20);
  shape.quadraticCurveTo(.16,.16,.20,.17);shape.quadraticCurveTo(.17,.07,.045,0);
  shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.015,bevelEnabled:true,bevelSize:.009,
    bevelThickness:.006,bevelSegments:2,curveSegments:8});
  geometry.computeVertexNormals();return geometry;
}
const frogWeb=frogToeWeb(),frogWebMirrored=frogWeb.clone();
frogWebMirrored.scale(-1,1,1);
// Mirroring changes triangle winding; restore the outside-facing surface.
for(const attr of Object.values(frogWebMirrored.attributes)) {
  for(let i=0;i<attr.count;i+=3)for(let k=0;k<attr.itemSize;k++) {
    const a=(i+1)*attr.itemSize+k,b=(i+2)*attr.itemSize+k,temp=attr.array[a];
    attr.array[a]=attr.array[b];attr.array[b]=temp;
  }
  attr.needsUpdate=true;
}
frogWebMirrored.computeVertexNormals();

function frog(b) {
  // Broad head, raised eyes, folded rear legs and splayed toes.
  addOrganicBody('frog','',b);
  for(const side of [-1,1]) {
    b.ball([side*.4,.98,.69],[.18,.16,.17],0x91a76d);
    b.ball([side*.4,1.01,.81],[.075,.075,.06],ink);
    b.ball([side*.61,.46,-.31],[.25,.26,.39],0x61794b,[0,side*.2,0]);
    b.path([[side*.55,.56,.34],[side*.78,.29,.63],[side*.83,.16,.82]],.085,0x728854);
    b.add(side<0?frogWebMirrored:frogWeb,[side*.83,.105,.82],[1,1,1],0x91a76d,[Math.PI/2,0,0]);
    for(let j=-1;j<=1;j++) {
      const tip=[side*(.91+j*.08),.09,1.05];
      taperedTube(b,[[side*.83,.16,.82],[side*(.88+j*.045),.105,.95],tip],.034,.012,0x91a76d);
      b.ball(tip,[.028,.015,.03],0xa6bd86);
    }
    b.path([[side*.56,.35,-.42],[side*.94,.18,-.66],[side*1.03,.12,-.43]],.1,0x61794b);
    // Distinct long, curved hind toes and rounded pads complete the folded foot.
    for(let j=0;j<4;j++) {
      const tip=[side*(1.06+j*.075),.075,-.30+j*.075];
      taperedTube(b,[[side*1.03,.12,-.43],[side*(1.06+j*.04),.085,-.36+j*.04],tip],.026,.009,0x819967);
      b.add(follicle,tip,[.020,.011,.023],0xa6bd86);
    }
    // Small nostrils and a raised upper eyelid keep the head expressive.
    b.add(follicle,[side*.19,.82,.895],[.021,.012,.011],0x43563e);
    b.path([[side*.27,1.08,.79],[side*.35,1.14,.81],[side*.46,1.12,.80],[side*.52,1.07,.76]],.018,0x61794b);
    // Small tonal markings sit on the flanks without projecting a flat image.
    for(let i=0;i<5;i++) {
      const z=.22-i*.18,x=side*(.48+.025*Math.cos(i));
      b.ball([x,.79-i*.018,z],[.032,.012,.047],i%2?0x819967:0x6f8959,[0,0,side*.28]);
    }
  }
  b.path([[-.38,.68,.83],[0,.62,.91],[.38,.68,.83]],.025,ink);
}

function wings(b) {
  // Layered curved, volumetric feathers retain the original paired silhouette.
  b.ball([0,1.12,0],[.12,.35,.12],ink);
  for(const side of [-1,1]) {
    const leading=[[side*.08,1.42,0],[side*.55,1.74,-.05],[side*1.19,1.87,-.10],[side*1.44,1.81,-.13]];
    b.path(leading,.065,stone);
    for(let layer=0;layer<2;layer++) for(let i=0;i<9;i++) {
      const t=i/8;
      const root=[side*(.19+t*1.10),1.48+.31*Math.sin(t*Math.PI*.68),-.04-t*.08+layer*.045];
      const tip=[side*(.35+t*1.17),.66+.78*t+layer*.13,-.08-t*.1+layer*.045];
      const a=new THREE.Vector3(...root),d=new THREE.Vector3(...tip).sub(a),len=d.length();
      const q=new THREE.Quaternion().setFromUnitVectors(up,d.normalize());
      const base=(i+layer)%2?stone:silver,start=b.colors.length;
      b.add(wingFeather,root,[layer?.11:.15,len,.12],base,zero,q);
      // Soft tonal transitions run from the root through the feather tip.
      const color=new THREE.Color(base),shadow=new THREE.Color(stone),light=new THREE.Color(silver);
      const positions=wingFeather.attributes.position,index=wingFeather.index;
      for(let vertex=0;vertex<index.count;vertex++) {
        const j=index.getX(vertex),v=positions.getY(j),u=Math.abs(positions.getX(j));
        color.set(base).lerp(shadow,.18*(1-v)).lerp(light,.14*v+.06*Math.max(0,1-u*8));
        const k=start+vertex*3;b.colors[k]=color.r;b.colors[k+1]=color.g;b.colors[k+2]=color.b;
      }
      b.path([root,[side*(.27+t*1.15),1.13+.43*t+layer*.07,.025+layer*.045],tip],.010,stone);
    }
    b.rod([side*.12,1.32,0],[side*.29,.83,.05],.07,.018,stone);
  }
}

function scorpion(b) {
  // The reference is a pale, slender scorpion among flowers, rather than a
  // generic black silhouette. Its armour stays in the existing crawling pivot.
  const shell=0xa49673, light=0xc3b38c, shade=0x6d624e;
  const first=b.colors.length;addOrganicBody('scorpion','',b);
  const coat=new THREE.Color(shell);
  for(let i=first;i<b.colors.length;i+=3){b.colors[i]=coat.r;b.colors[i+1]=coat.g;b.colors[i+2]=coat.b;}
  for(let i=0;i<6;i++) {
    const z=.41-i*.17,w=.28-i*.017;
    b.path([[-w,.625,z],[0,.66-i*.003,z-.035],[w,.625,z]],.012,shade);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      const z=.31-i*.23, end=side*(.93-i*.035);
      taperedTube(b,[[side*.22,.43,z],[side*.46,.49,z-.06],[side*.65,.33,z-.16],[side*.77,.11,z-.22],[end,.075,z-.13]],.056,.012,shell);
      b.ball([side*.46,.49,z-.06],[.065,.050,.055],light);
      b.ball([side*.77,.11,z-.22],[.036,.031,.040],shade);
    }
    taperedTube(b,[[side*.20,.50,.64],[side*.48,.43,.81],[side*.72,.45,1.02],[side*.82,.46,1.13]],.11,.085,shell);
    b.ball([side*.83,.46,1.11],[.19,.10,.16],shell);
    taperedTube(b,[[side*.90,.46,1.16],[side*1.02,.45,1.22],[side*1.10,.43,1.34],[side*1.04,.43,1.39]],.072,.005,light);
    taperedTube(b,[[side*.75,.46,1.20],[side*.76,.44,1.34],[side*.82,.43,1.42],[side*.88,.43,1.39]],.065,.005,light);
    b.ball([side*.11,.65,.60],[.025,.018,.022],0x2f2b29);
  }
  const tail=[[0,.48,-.43],[.08,.72,-.70],[.18,1.07,-.78],[.18,1.45,-.70],[.12,1.72,-.43],[.04,1.73,-.18]];
  taperedTube(b,tail,.12,.058,shell);
  // Thin three-dimensional seam rings follow the tapered tail's actual
  // tangent, defining flexible armour joints without bead-like spheres.
  const tailCurve=new THREE.CatmullRomCurve3(tail.map(p=>new THREE.Vector3(...p)));
  for(let i=1;i<6;i++) {
    const t=i/6,centre=tailCurve.getPointAt(t),axis=tailCurve.getTangentAt(t).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),axis);
    const radius=THREE.MathUtils.lerp(.12,.058,t*t)*1.015;
    b.add(scorpionJoint,centre.toArray(),[radius,radius,radius],i%2?shade:light,zero,q);
  }
  taperedTube(b,[[.04,1.73,-.18],[.02,1.64,-.09],[0,1.48,-.08]],.063,.003,shade);
}

function reaper(b) {
  // Hooded figure in a long robe holding a curved, three-dimensional scythe.
  const robe=0x37383b, edge=0x696b6b;
  b.ball([0,1.85,0],[.42,.48,.35],robe);
  b.ball([0,1.82,.28],[.27,.30,.14],ink);
  b.path([[-.29,2.02,.29],[-.16,2.16,.32],[0,2.20,.33],[.16,2.16,.32],[.29,2.02,.29]],.035,edge);
  b.add(robeGeometry,[0,.20,-.12],[1,1,.60],robe);
  b.path([[-.24,1.33,.16],[-.34,.89,.20],[-.42,.29,.13]],.045,edge);
  b.path([[.23,1.32,.16],[.35,.84,.21],[.44,.26,.12]],.045,edge);
  // Sculpted, tapered sleeves and cuffs retain the same arms and pose.
  taperedTube(b,[[-.25,1.28,0],[-.45,1.13,.02],[-.61,.97,.04],[-.79,1.17,.05]],.14,.075,robe);
  taperedTube(b,[[.25,1.28,0],[.42,1.13,.03],[.54,1.0,.06],[.67,1.18,.08]],.14,.075,robe);
  b.path([[-.45,1.13,.095],[-.57,1.05,.12],[-.66,1.05,.12]],.012,edge);
  b.path([[.40,1.14,.105],[.51,1.07,.14],[.59,1.08,.14]],.012,edge);
  b.rod([-.84,.12,.1],[-.67,2.18,.1],.055,.04,stone);
  b.add(scytheBlade,[-.67,2.17,.06],[1,1,1],silver);
  b.path([[-.67,2.17,.13],[-.23,2.35,.13],[.23,2.41,.13],[.68,2.32,.13],[1.09,2.12,.13]],.009,stone);
  for(let i=0;i<4;i++) {
    const y=1.11+i*.045;
    b.path([[-.82,y,.14],[-.74,y+.015,.18],[-.67,y+.01,.15]],.012,silver);
  }
}

function lioness(b) {
  const coat=0xaaa49c, shadow=0x625e59;
  // Mane-free lioness portrait with rounded ears, broad muzzle and almond eyes.
  addOrganicBody('lioness','',b);
  for(const side of [-1,1]) {
    b.ball([side*.50,1.79,-.01],[.20,.24,.15],shadow);
    b.ball([side*.50,1.8,.11],[.11,.14,.055],coat);
    b.ball([side*.27,1.43,.39],[.16,.085,.06],shadow,[0,0,-side*.2]);
    b.ball([side*.27,1.44,.44],[.066,.045,.025],ink);
    // Tapered whiskers and their follicles follow the muzzle rather than
    // forming identical straight lines, echoing the photographed lioness.
    for(let row=0;row<3;row++)for(let col=0;col<3;col++) {
      const x=side*(.15+col*.065),y=1.075-row*.055;
      b.add(follicle,[x,y,.525],[.008,.008,.004],shadow);
    }
    for(let i=0;i<5;i++) {
      const y=1.03-i*.052;
      taperedTube(b,[[side*.19,y,.54],[side*.38,y+.015,.575],[side*.64,y+.025-i*.012,.57],
        [side*(.82+i*.025),y+.02-i*.025,.51]],.0065,.0012,i%2?0xd4cfc4:0x77716a);
    }
    b.path([[side*.12,1.67,.40],[side*.32,1.61,.38],[side*.46,1.55,.27]],.026,shadow);
  }
  b.ball([0,1.12,.57],[.16,.11,.075],ink);
  b.rod([0,1.04,.60],[0,.87,.55],.022,.022,ink);
  b.path([[-.20,.87,.52],[0,.82,.57],[.20,.87,.52]],.022,ink);
}

// Thick, rounded palmate antler profile, modelled as a closed 3D object.
function mooseAntler() {
  const shape=new THREE.Shape();shape.moveTo(0,0);
  shape.bezierCurveTo(.15,.05,.16,.20,.30,.29);
  shape.bezierCurveTo(.37,.34,.40,.42,.42,.57);
  shape.lineTo(.43,.93);shape.quadraticCurveTo(.49,.75,.53,.61);
  shape.quadraticCurveTo(.60,.65,.63,.72);shape.lineTo(.70,1.05);
  shape.quadraticCurveTo(.74,.83,.75,.65);shape.quadraticCurveTo(.82,.65,.86,.71);
  shape.lineTo(.99,.98);shape.quadraticCurveTo(.99,.70,.97,.57);
  shape.quadraticCurveTo(1.05,.57,1.09,.61);shape.lineTo(1.18,.78);
  shape.quadraticCurveTo(1.18,.52,1.09,.38);shape.bezierCurveTo(.96,.22,.68,.13,.43,.11);
  shape.bezierCurveTo(.24,.09,.17,-.02,0,0);
  const g=new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,curveSegments:8});
  g.computeVertexNormals();return g;
}
const palmateAntler=mooseAntler();
function elk(b) {
  // The photographed subject is a moose with broad palmate antlers.
  const coat=0x726d64, dark=0x464641, antler=0xa39a87;
  addOrganicBody('elk','',b);
  for(const side of [-1,1]) {
    for(const x of [-.62,.49]) {
      taperedTube(b,[[x,1.08,side*.22],[x-.04,.76,side*.22],[x-.06,.51,side*.22],[x-.015,.25,side*.22],[x,.10,side*.22]],.105,.052,coat);
      // Rounded fetlock and cloven hooves articulate each taper without a rigid cylinder.
      b.add(follicle,[x-.035,.24,side*.22],[.064,.08,.067],coat);
      for(const toe of [-1,1]) b.ball([x+.05,.09,side*.22+toe*.045],[.14,.075,.047],dark);
    }
    // Natural fur ridges on the sloping neck follow the direction of the coat.
    for(let i=0;i<5;i++) {
      const y=1.34+i*.105,x=.50+i*.025,z=side*(.28+i*.009);
      taperedTube(b,[[x-.10,y+.095,z*.95],[x-.01,y+.04,z],[x+.035,y-.025,z*.97]],.009,.0015,i%2?0x8b8175:0x5e5a52);
    }
    // Ears are rounded, hollow-looking volumes rather than sharp extrusions.
    b.add(feather,[.62,2.12,side*.18],[.13,.34,.07],coat,[side*.18,0,-.38]);
    b.add(feather,[.64,2.15,side*.25],[.07,.22,.018],0x9a867c,[side*.18,0,-.38]);
    b.ball([.91,2.03,side*.23],[.060,.055,.039],dark);
    b.ball([.949,2.04,side*.245],[.027,.027,.019],ink);
    b.ball([.965,2.054,side*.254],[.009,.009,.006],0xeee7d4);
    b.path([[.86,2.10,side*.24],[.95,2.11,side*.25],[1.02,2.08,side*.23]],.012,dark);
    b.add(palmateAntler,[.54,2.19,side*.15],[1,.76,1],antler,[0,-side*Math.PI/2,0]);
    b.path([[.54,2.19,side*.15],[.45,2.38,side*.32],[.37,2.49,side*.46]],.035,0x766d5d);
  }
  // Heavy squared muzzle, nostrils and a short dewlap distinguish a moose.
  b.ball([1.06,1.84,0],[.18,.11,.22],0x5d5953);
  for(const side of [-1,1])b.ball([1.19,1.88,side*.12],[.027,.020,.025],ink);
  taperedTube(b,[[.59,1.58,0],[.68,1.34,0],[.71,1.15,0]],.10,.012,coat);
}

// Rounded, closed ear shells and sculpted fabric surfaces are shared by the
// Anubis artwork. Their curvature and banding live in the geometry/colour
// batch, so there are no extra draw calls, images or separate stiff panels.
function jackalEar() {
  const p=[],idx=[],rows=20,cols=12,layer=(rows+1)*(cols+1);
  for(let face=0;face<2;face++)for(let r=0;r<=rows;r++){
    const t=r/rows,width=(.38*Math.pow(1-t,.78)+.015)*(1+.10*Math.sin(Math.PI*t));
    for(let c=0;c<=cols;c++){
      const u=2*c/cols-1;
      p.push(u*width,t,.09*Math.sin(Math.PI*t)*(1-u*u)+(face?-.035:.035)*(1-.6*t));
    }
  }
  for(let face=0;face<2;face++)for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const a=face*layer+r*(cols+1)+c,b=a+cols+1;
    if(face)idx.push(a,a+1,b,a+1,b+1,b);else idx.push(a,b,a+1,a+1,b,b+1);
  }
  for(let r=0;r<rows;r++)for(const c of [0,cols]){
    const a=r*(cols+1)+c,b=a+cols+1;idx.push(a,b,a+layer,b,b+layer,a+layer);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
const jackalEarShape=jackalEar();
function anubisFabric(side,collar=false) {
  const p=[],uv=[],idx=[],rows=24,cols=14,layer=(rows+1)*(cols+1);
  for(let face=0;face<2;face++)for(let r=0;r<=rows;r++){
    const t=r/rows;
    for(let c=0;c<=cols;c++){
      const u=2*c/cols-1;
      const folds=.012*Math.cos(u*Math.PI*3.5)*(1-u*u)+.006*Math.sin(t*Math.PI*12);
      if(collar){
        const width=.42+.32*t;
        p.push(u*width,1.06-.43*t-.22*(1-u*u),.08+.18*(1-u*u)+folds+(face?-.035:.035));
      } else {
        const width=.12+.07*t,centre=.37+.32*t;
        p.push(side*(centre+u*width),1.69-1.29*t,.04+.10*(1-u*u)+folds+(face?-.035:.035));
      }
      uv.push(t,(u+1)*.5);
    }
  }
  for(let face=0;face<2;face++)for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const a=face*layer+r*(cols+1)+c,b=a+cols+1,reverse=(face===1)!==(side===-1);
    if(reverse)idx.push(a,a+1,b,a+1,b+1,b);else idx.push(a,b,a+1,a+1,b,b+1);
  }
  for(let r=0;r<rows;r++)for(const c of [0,cols]){
    const a=r*(cols+1)+c,b=a+cols+1;idx.push(a,b,a+layer,b,b+layer,a+layer);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
const anubisPanels=[anubisFabric(-1),anubisFabric(1)],anubisCollar=anubisFabric(0,true);
function addAnubisFabric(b,geo,base,dark) {
  const first=b.colors.length;b.add(geo,zero,[1,1,1],base);
  const uv=geo.attributes.uv,idx=geo.index,a=new THREE.Color(base),z=new THREE.Color(dark),c=new THREE.Color();
  for(let i=0;i<idx.count;i++){
    const j=idx.getX(i),t=uv.getX(j),u=uv.getY(j);
    const stripe=THREE.MathUtils.smoothstep(Math.sin(t*Math.PI*12),-.22,.22);
    const shade=.10+.11*Math.abs(u-.5)+stripe*.48;
    c.copy(a).lerp(z,Math.min(.72,shade));const k=first+i*3;
    b.colors[k]=c.r;b.colors[k+1]=c.g;b.colors[k+2]=c.b;
  }
}
function jackalNose(){
  const s=new THREE.Shape();s.moveTo(-.14,.06);s.quadraticCurveTo(0,.11,.14,.06);
  s.quadraticCurveTo(.10,-.025,0,-.08);s.quadraticCurveTo(-.10,-.025,-.14,.06);
  const g=new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:3,curveSegments:12});
  g.computeVertexNormals();return g;
}
const jackalNoseShape=jackalNose();
function anubis(b) {
  // Restrained black-and-grey treatment follows the photographed Anubis tattoo.
  const dark=0x34383a,mid=0x777574,light=0xb6b0a8;
  addOrganicBody('anubis','',b);
  for(const side of [-1,1]) {
    // Upright closed ear volumes taper naturally; the inset retains depth.
    b.add(jackalEarShape,[side*.22,1.80,-.01],[.48,.76,.75],dark,[0,0,-side*.12]);
    b.add(jackalEarShape,[side*.24,1.91,.075],[.23,.52,.30],mid,[0,0,-side*.12]);
    b.path([[side*.10,1.87,.27],[side*.23,1.91,.29],[side*.38,1.79,.23]],.012,mid);
    b.ball([side*.22,1.67,.30],[.12,.055,.038],mid,[0,0,-side*.13]);
    b.ball([side*.23,1.68,.33],[.047,.031,.022],ink);
    b.ball([side*.245,1.69,.349],[.012,.009,.005],0xe7e1d6);
    // Continuous curved headdress with raised folds and shaded textile bands.
    addAnubisFabric(b,anubisPanels[side<0?0:1],mid,dark);
    b.path([[side*.12,1.70,.35],[side*.19,1.49,.42],[side*.12,1.36,.54]],.008,mid);
  }
  b.add(jackalNoseShape,[0,1.34,.65],[1,1,1],ink);
  for(const side of [-1,1])b.ball([side*.065,1.355,.726],[.022,.012,.008],0x222426);
  b.path([[-.17,1.18,.58],[0,1.12,.63],[.17,1.18,.58]],.007,mid);
  // Curving, closed collar replaces disconnected cylindrical stripes.
  addAnubisFabric(b,anubisCollar,mid,dark);
  b.path([[-.08,1.81,.29],[0,1.93,.30],[.08,1.81,.29],[0,1.73,.33],[-.08,1.81,.29]],.010,mid);
}

function windmill(b) {
  // Rounded tower with masonry and four sculpted, latticed sails.
  // A higher-resolution taper removes the visible ten-sided cylinder while
  // keeping the existing tower silhouette and masonry courses.
  b.add(millTower,zero,[1,1,1],stone);
  b.add(millRoof,[0,1.84,0],[1,1,1],darkRoof);
  for(let level=0;level<5;level++){
    const y=.30+level*.24,r=.46-(y-.12)*.10;
    b.ring([0,y,0],r,.008,0x78736e,[Math.PI/2,0,0]);
  }
  b.poly([[-.10,0],[.10,0],[.10,.38],[0,.45],[-.10,.38]],.045,[0,.20,.43],ink);
  b.path([[-.11,.20,.46],[-.11,.57,.46],[0,.66,.46],[.11,.57,.46],[.11,.20,.46]],.012,0xb1a99e);
  b.ball([.055,.39,.475],[.012,.012,.009],silver);
  b.ball([0,1.36,.35],[.10,.10,.07],silver);
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2,x=Math.sin(a),y=Math.cos(a);
    const at=(t,across=0)=>[x*t+y*across,1.36+y*t-x*across,.45];
    b.rod(at(0),at(.96),.045,.022,bark);
    b.poly([[-.12,.23],[.12,.23],[.17,.88],[-.10,.88]],.035,[0,1.36,.43],silver,[0,0,-a]);
    for(const t of [.35,.52,.69,.84]) b.rod(at(t,-.12),at(t,.13),.012,.008,bark);
  }
  b.ball([0,1.36,.50],[.11,.11,.09],bark);
}

const darkRoof = 0x4a4744;

function vehicle(b) {
  // The source depicts a long-nosed logging truck, not a passenger car.
  // Closed curved shells, a raised grille, twin stacks and six wheels keep
  // the vehicle readable from either side without adding any 2D image.
  const body=0x777370, roof=0x625f5e, glass=0x667a7b, chrome=0xb7aea3;
  b.add(truckCabin,zero,[1,1,1],body);
  b.add(truckHood,zero,[1,1,1],roof);
  b.poly([[-.37,0],[.37,0],[.34,.32],[-.34,.32]],.025,[0,1.08,.27],glass);
  b.rod([0,1.09,.31],[0,1.40,.31],.012,.012,chrome);
  b.poly([[-.32,0],[.32,0],[.31,.29],[-.31,.29]],.018,[0,1.08,-.96],glass,[0,Math.PI,0]);
  for(const side of [-1,1]){
    for(const z of [-.82,-.42,.78]) {
      b.add(wheelRing,[side*.54,.29,z],[1,1,1],ink,[0,Math.PI/2,0]);
      b.add(wheelHub,[side*.61,.29,z],[1,1,1],silver,[0,Math.PI/2,0]);
      b.ball([side*.62,.29,z],[.035,.06,.06],stone);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        b.rod([side*.63,.29,z],[side*.63,.29+Math.sin(a)*.09,z+Math.cos(a)*.09],.009,.006,silver);
      }
    }
    b.ball([side*.36,.65,1.15],[.085,.075,.045],0xe8d5a6);
    b.path([[side*.49,1.36,-.70],[side*.55,1.47,-.72],[side*.55,1.85,-.72],[side*.59,1.92,-.72]],.045,chrome);
    b.path([[side*.52,.77,-.70],[side*.54,1.14,-.65],[side*.54,1.37,-.56]],.012,chrome);
    b.path([[side*.49,.54,.15],[side*.51,.52,.70],[side*.45,.51,1.08]],.018,chrome);
    b.ball([side*.45,1.47,-.48],[.035,.025,.03],0xc89e64);
  }
  b.path([[-.43,.47,1.22],[0,.45,1.25],[.43,.47,1.22]],.035,chrome);
  b.path([[-.25,.50,1.24],[-.25,.85,1.24],[.25,.85,1.24],[.25,.50,1.24],[-.25,.50,1.24]],.025,chrome);
  for(let i=-4;i<=4;i++) b.rod([i*.05,.53,1.255],[i*.05,.83,1.255],.008,.008,chrome);
}

const builders = { forest, mechanism, jellyfish, octopus, frog, vehicle, wings, scorpion, reaper, lioness, elk, anubis, windmill };

export function build2024(code, builder, workId) {
  const build = builders[code];
  if (!build) return false;
  build(builder,workId);
  return true;
}

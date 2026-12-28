import * as THREE from 'three';
import { FoldedPetals, bloomFrame } from './ink-petals.js?v=1';
import { arrangeRoses } from './rose-ornaments.js?v=2';
const touchDetail=typeof globalThis.matchMedia==='function' && globalThis.matchMedia('(pointer: coarse)').matches;

// Keep one continuous shell per petal. Coordinates follow its fold from base to rim.
function petalPoint(t,u,variation,back=false,kind='flower') {
  const phase=variation*1.71,sinT=Math.sin(Math.PI*t);
  const rounded=kind==='blossom',lotus=kind==='lotus',sunflower=kind==='sunflower';
  // Cherry blossoms have broad, gently notched tips; lotus and sunflower
  // petals taper, while mixed flowers remain broad and softly rounded.
  const width=rounded?Math.pow(Math.sin(Math.PI*t*.5),.72):
    Math.pow(Math.max(0,sinT),lotus?.78:sunflower?.76:.58)*(.84+.16*t);
  const skew=.025*sinT*Math.sin(phase+t*2.4);
  const rim=t*t*t*(rounded?1:sinT);
  const ripple=(rounded?.016:.024)*rim*Math.sin(u*7.2+phase);
  const roll=(lotus?.026:sunflower?.015:.034)*u**4*sinT*(1+.34*Math.sin(t*8+phase));
  const twist=.048*Math.sin(phase+1.1)*u*t*width;
  const ridge=.014*Math.exp(-u*u*32)*sinT;
  const bowl=(1-u*u)*sinT;
  const ribs=.009*Math.cos(u*12+phase)*sinT*(1-u*u);
  const shell=(back?-.020:.020)*(rounded?width:sinT)*(1-u*u);
  const tip=rounded?-.13*u*u*Math.pow(t,4)-.035*Math.exp(-u*u*34)*Math.pow(t,12):0;
  const curl=(lotus?.19:.13)*t*t;
  return new THREE.Vector3(u*width+skew,t+tip,.12*sinT+curl+.075*bowl+ripple+ribs+roll+twist+ridge+shell);
}

function petalCoordinates(g,rows,columns) {
  const coords=[];
  for(let side=0;side<2;side++)for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
    coords.push(j/columns,i/rows,side?.72:1);
  }
  g.setAttribute('petal',new THREE.Float32BufferAttribute(coords,3));
  return g;
}
function makePetal(variation,kind) {
  const vertices=[], normals=[], indices=[], rows=touchDetail?15:24, columns=touchDetail?8:14;
  const point=(t,u,back)=>petalPoint(t,u,variation,back,kind);
  for(let back=0;back<2;back++) for(let row=0;row<=rows;row++) {
    const t=row/rows;
    for(let col=0;col<=columns;col++) {
      const u=col/columns*2-1;
      const p=point(t,u,back),tt=THREE.MathUtils.clamp(t,.0001,.9999),eps=.00005;
      const du=point(tt,u+eps,back).sub(point(tt,u-eps,back));
      const dt=point(Math.min(1,tt+eps),u,back).sub(point(Math.max(0,tt-eps),u,back));
      // Keep normals aligned with the triangles on both surfaces. Reversed
      // normals made the front petals react like their shadowed backs.
      const normal=du.cross(dt).normalize().multiplyScalar(back?1:-1);
      vertices.push(p.x,p.y,p.z);normals.push(normal.x,normal.y,normal.z);
    }
  }
  const layer=(rows+1)*(columns+1);
  for(let back=0;back<2;back++) for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
    const a=back*layer+row*(columns+1)+col, b=a+columns+1;
    if(back) indices.push(a,a+1,b,a+1,b+1,b);
    else indices.push(a,b,a+1,a+1,b,b+1);
  }
  // Join the two sculpted surfaces along the rounded tip and edges.
  for(let row=0;row<rows;row++)for(const col of [0,columns]){
    const a=row*(columns+1)+col,b=a+columns+1;
    indices.push(a,b,a+layer,b,b+layer,a+layer);
  }
  for(let col=0;col<columns;col++){
    const a=rows*(columns+1)+col;indices.push(a,a+1,a+layer,a+1,a+layer+1,a+layer);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setIndex(indices);return petalCoordinates(geometry,rows,columns);
}
const petalShapes=Object.fromEntries(['flower','blossom','sunflower','lotus'].map(kind=>[
  kind,Array.from({length:4},(_,variation)=>makePetal(variation,kind))
]));

// A folded leaf shell with a raised centre, built along local +Y.
function leafPoint(t,u,back=false) {
  const s=Math.sin(Math.PI*t), w=Math.pow(Math.max(0,s),.82);
  const fold=.12*s*(1-u*u)+.13*t*t;
  const fineRibs=.006*Math.cos(t*27-Math.abs(u)*8)*s*(1-u*u);
  return new THREE.Vector3(u*w*(1+.015*Math.sin(t*17)*u*u),t,
    fold+fineRibs+(back?-.015:.015)*w);
}
function makeLeaf() {
  const p=[],ix=[],rows=touchDetail?9:16,cols=touchDetail?6:10;
  for(let back=0;back<2;back++) for(let y=0;y<=rows;y++) {
    const t=y/rows;
    for(let x=0;x<=cols;x++) {
      const u=x/cols*2-1;
      const point=leafPoint(t,u,back); p.push(point.x,point.y,point.z);
    }
  }
  const layer=(rows+1)*(cols+1);
  for(let side=0;side<2;side++) for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const a=side*layer+y*(cols+1)+x,b=a+cols+1;
    if(side) ix.push(a,a+1,b,a+1,b+1,b); else ix.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(ix);g.computeVertexNormals();return g;
}

// In the heart of the spiral, each petal wraps over a tight bud.
// At the outer edge, the free lip turns back.
// One set of small indexed shells is shared by all the colour variations.
const roseLayers=[
  [6,.514,.038,.172,.851,.113],
  [5,.422,.054,.237,.941,.097],
  [5,.323,.108,.281,1.016,.067],
  [4,.21,.154,.317,1.243,.045],
  [4,.155,.177,.342,1.313,.029],
  [3,.104,.212,.375,1.72,.024],
  [2,.064,.249,.391,2.27,.009]
];
const roseForms=new Map();
function roseForm(layer,variation){
  const id=layer*7+variation;
  if(roseForms.has(id))return roseForms.get(id);
  const [,radius,floor,rise,span,flare]=roseLayers[layer];
  const phase=1.37*variation+layer*1.71,inner=layer/6;
  const rows=touchDetail?(layer<3?13:9):(layer<3?18:12);
  const cols=touchDetail?(layer<3?12:9):(layer<3?17:13);
  const positions=[],indices=[];
  const point=(t,u,back)=>{
    const edge=u*u,arch=Math.sin(Math.PI*t*.5),width=arch**.693;
    const seam=.167*Math.sin(2.6*u+phase)+.151*u;
    const w=.688+.049*Math.cos(3.1*u+phase)+.062*inner;
    const fold=THREE.MathUtils.smoothstep(t,w,1);
    const turn=span*width*(u+.091*u*u)+(.27+.57*inner)*(1-t)+.041*Math.sin(phase+3*u)*t;
    const broad=.54*arch+.46*arch*arch;
    const skew=(.175+.099*inner)*u+.047*Math.sin(phase);
    const notch=Math.exp(-(((u+.19*Math.sin(phase))/.11)**2));
    const wave=.061*Math.sin(phase+5.68*u)+.019*Math.cos(11.53*u-phase)+.008*Math.sin(20*u);
    const thickness=(back?-1:1)*(.0074-.0056*inner)*(.77+.23*arch)*(1-.67*t**7)*(1-.46*edge*edge);
    const swirl=.09*Math.sin(Math.PI*t+phase);
    const r=radius*((.105+.085*inner)*(1-t)+(.842+skew-.103*edge+swirl)*broad
      +.079*Math.sin(t*Math.PI)+t*t*(.076*seam+wave))+
      flare*fold*(.973+.176*seam-.34*edge)-thickness*(.36+.64*t);
    const z=floor+(rise-floor)*t+.043*(1-inner)*Math.sin(Math.PI*t)+
      (.104-.074*inner)*(seam-.89*edge+.256*u)*t+
      (1-.71*inner)*(.408*wave-.012*notch)*t**4-
      flare*(.65-.34*inner)*fold+thickness*(1-.45*t);
    return [r*Math.sin(turn),r*Math.cos(turn),z];
  };
  for(let back=0;back<2;back++)for(let i=0;i<=rows;i++){
    for(let j=0;j<=cols;j++)positions.push(...point(i/rows,2*j/cols-1,back));
  }
  const side=(rows+1)*(cols+1);
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*(cols+1)+j,b=a+cols+1;
    indices.push(a,a+1,b,b,a+1,b+1,side+a,side+b,side+a+1,side+b,side+b+1,side+a+1);
  }
  function stitch(a,b){indices.push(a,b,a+side,b,b+side,a+side);}
  for(let i=0;i<rows;i++){
    const a=i*(cols+1),b=a+cols+1;
    stitch(a,b);stitch(b+cols,a+cols);
  }
  for(let j=0;j<cols;j++){
    const a=rows*(cols+1)+j;
    stitch(a,a+1);stitch(j+1,j);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  g.userData.rose=true;g.userData.whorl=inner;
  petalCoordinates(g,rows,cols);roseForms.set(id,g);
  return g;
}

const leafGeometry=makeLeaf(), antherGeometry=new THREE.SphereGeometry(1,8,6), UP=new THREE.Vector3(0,1,0);
function mix(a,b,t){return new THREE.Color(a).lerp(new THREE.Color(b),t).getHex();}
function randomFor(seed){let state=(seed||1)>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}

// Interpolate pigment over each curved shell instead of using three flat bands.
// The existing batch still combines all petals into the same render mesh.
function shadedPetal(b,geometry,origin,size,rotation,base,tip,shift) {
  const first=b.colors.length, a=new THREE.Color(base),c=new THREE.Color(tip),shade=new THREE.Color();
  b.add(geometry,origin,size,base,rotation);
  const uv=geometry.attributes.petal;
  const span=b.spans[b.spans.length-1];
  span.petal=uv;
  span.turn=rotation[2]/(2*Math.PI);
  for(let i=0;i<uv.count;i++) {
    const t=uv.getY(i),u=uv.getX(i)*2-1;
    const vein=Math.exp(-u*u*26)*Math.sin(Math.PI*t)*.062;
    const edge=.13*t**6+.076*u**4*t;
    const blend=THREE.MathUtils.clamp(.035+t*.36+shift+.029*Math.sin(u*12+t*7)+vein+edge,0,.84);
    if(geometry.userData.rose){
      // Shadow collects beneath the rolled edge. A thin, brighter rim
      // traces the silhouette even on a dark, monochrome rose.
      const inner=geometry.userData.whorl;
      const curl=.5+.5*Math.sin(3.7*u+shift*18);
      const band=.034*Math.sin(11*t+2*u)+.012*Math.sin(u*17+t*3)+.18*vein;
      const gleam=Math.exp(-((t-.858)**2)/.011);
      const rim=Math.pow(t,12);
      const light=(.163+.799*t+.144*gleam+.292*curl)*(.903+.226*u-.182*inner);
      const pigment=.009+.097*t*t+.523*rim+.057*gleam+shift+band+.236*edge;
      shade.copy(a).lerp(c,THREE.MathUtils.clamp(pigment,.013,.88)).multiplyScalar(light);
    }else shade.copy(a).lerp(c,blend).multiplyScalar(.64+.36*Math.sqrt(t)+edge*.57);
    const j=first+i*3;
    b.colors[j]=shade.r;b.colors[j+1]=shade.g;b.colors[j+2]=shade.b;
  }
}

function leaf(b,start,end,width,color) {
  const a=new THREE.Vector3(...start),z=new THREE.Vector3(...end),direction=z.clone().sub(a),len=direction.length();
  if(len<.001)return;
  const q=new THREE.Quaternion().setFromUnitVectors(UP,direction.normalize());
  const first=b.colors.length;
  b.add(leafGeometry,start,[width,len,width*.65],color,[0,0,0],q);
  const leafBase=new THREE.Color(color),leafLight=new THREE.Color(mix(color,'#d6dcba',.30)),shade=new THREE.Color();
  const positions=leafGeometry.attributes.position,index=leafGeometry.index;
  for(let i=0;i<index.count;i++){
    const n=index.getX(i),t=positions.getY(n),u=positions.getX(n);
    const sunlight=THREE.MathUtils.clamp(.06+.17*t+.035*Math.sin(t*13+u*5),0,.3);
    shade.copy(leafBase).lerp(leafLight,sunlight);const j=first+i*3;
    b.colors[j]=shade.r;b.colors[j+1]=shade.g;b.colors[j+2]=shade.b;
  }
  // Follow the curved shell in its own frame so the raised veins stay on the
  // leaf when it tilts in any direction. Small palm leaflets stay lightweight.
  const point=(t,u)=>{
    const local=leafPoint(t,u).multiply(new THREE.Vector3(width,len,width*.65));
    local.z+=.004;
    return local.applyQuaternion(q).add(a).toArray();
  };
  const veinColor=mix(color,'#d9ddae',.22);
  b.path([point(.04,0),point(.5,0),point(.96,0)],Math.max(.0025,width*.018),veinColor);
  if(len>.42){
    for(const t of [.22,.38,.54,.70]) for(const side of [-1,1]){
      b.path([point(t,0),point(t+.08,side*.42),point(t+.13,side*.78)],
        Math.max(.0018,width*.010),veinColor);
    }
  }
}

// Multiple overlapping, asymmetrical cups give every rose a distinct spiral
// centre and an open rim.  All petals are 3D shells in the same flower batch.
function roseBlossom(b,x,y,z,scale,shape,rand) {
  const base=shape.hue || '#b74455', tip=shape.tip || '#e48991';
  const turn=(shape.twist||0)+(rand()-.5)*.48,cup=shape.cup??1;
  // Small curved sepals support the flower from behind rather than leaving
  // the petals suspended above the stalk.
  const sepal=shape.blackwork?'#777a74':'#607d54';
  for(let i=0;i<5;i++) {
    const angle=turn+i*Math.PI*2/5;
    b.add(leafGeometry,[x,y,z-.085*scale],[.065*scale,.30*scale,.05*scale],sepal,
      [.20,0,-angle]);
  }
  const countOffset=shape.petals?Math.max(-1,Math.min(1,Math.round((shape.petals-10)/3))):0;
  const baseShade=new THREE.Color(base).multiplyScalar(shape.blackwork?.417:.618);
  // A shallow receptacle closes the point at the heart of the bud.
  b.add(antherGeometry,[x,y,z+.17*scale*cup],[.116*scale,.118*scale,.192*scale*cup],baseShade);
  let seam=turn;
  for(let li=0;li<roseLayers.length;li++){
    if(shape.bud&&(li===2||li===5))continue;
    const count=roseLayers[li][0]+(li<3?countOffset:0);
    seam+=.456+rand()*.616;
    for(let i=0;i<count;i++){
      const a=seam+i*Math.PI*2/count+(rand()-.5)*.083;
      const size=(.937+rand()*.112)*scale;
      const scatter=li<4?1:li===4?.54:.204;
      const tilt=shape.bud?.165:0;
      const rotation=[(rand()-.5)*.257*scatter+tilt*Math.cos(a),(rand()-.5)*.312*scatter-tilt*Math.sin(a),-a];
      const petals=roseForm(li,Math.floor(rand()*5));
      const shift=(rand()-.5)*.065;
      const root=[x+scale*.024*scatter*Math.sin(seam),y+.027*scale*scatter*Math.cos(seam),z];
      shadedPetal(b,petals,root,[size,size*(.925+.156*rand()),scale*cup],rotation,base,tip,shift);
    }
  }
}

function blossom(b,x,y,z,scale,code,tint,shape,rand) {
  if(code==='rose'){roseBlossom(b,x,y,z,scale,shape,rand);return;}
  const rose=code==='rose', sun=code==='sunflower', lotus=code==='lotus', small=code==='blossom';
  const base=shape.hue || (rose?'#b74455':sun?'#cf8f26':lotus?'#d78398':tint);
  const tip=shape.tip || (rose?'#e48991':sun?'#f2c05d':lotus?'#f2c8cf':'#eed0cf');
  const layers=shape.layers || (rose?3:lotus?3:sun?2:1);
  const count=shape.petals || (rose?10:sun?17:lotus?10:small?5:7);
  const kind=lotus?'lotus':sun?'sunflower':small?'blossom':'flower';
  // Curved sepals connect every bloom to its stalk, including non-roses.
  const sepal=shape.blackwork?'#777a74':'#607d54';
  for(let i=0;i<(sun?7:5);i++){
    const a=i*Math.PI*2/(sun?7:5);
    b.add(leafGeometry,[x,y,z-.09*scale],[(sun?.045:.06)*scale,(sun?.31:.24)*scale,.04*scale],sepal,[.23,0,-a]);
  }
  for(let layer=0;layer<layers;layer++) {
    const n=Math.max(4,count-layer*(rose?2:1));
    const spread=(rose?.13:lotus?.12:.10)*scale*(1-layer*.15);
    const length=(rose?.53:sun?.63:lotus?.58:small?.34:.49)*scale*(1-layer*.15);
    const width=(shape.width || (rose?.19:sun?.073:lotus?.12:small?.11:.15))*scale*(1-layer*.12);
    for(let i=0;i<n;i++){
      const angle=i*Math.PI*2/n+layer*.43+(rand()-.5)*.09;
      const origin=[x+Math.sin(angle)*spread,y+Math.cos(angle)*spread*.82,z+layer*.045*scale];
      const rotation=[-.24-layer*.13+(rand()-.5)*.10,Math.sin(angle)*.12+(rand()-.5)*.08,-angle];
      const sizes=[width*(.94+rand()*.12),length*(.91+rand()*.18),scale*(.60+rand()*.10)];
      const shapeIndex=Math.floor(rand()*petalShapes[kind].length), variation=(rand()-.5)*.08;
      shadedPetal(b,petalShapes[kind][shapeIndex],origin,sizes,rotation,base,tip,variation);
      // Trace the actual curved shell, in its own frame, rather than drawing
      // straight lines in world space that can float above tilted petals.
      if(i%2===0 && scale>.38){
        const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
        const offset=new THREE.Vector3(...origin),size=new THREE.Vector3(...sizes);
        const rib=(u,t)=>{
          const p=petalPoint(t,u,shapeIndex,false,kind).multiply(size);p.z+=.003*scale;
          return p.applyQuaternion(q).add(offset).toArray();
        };
        const veins=touchDetail?[0]:[-.38,0,.38];
        for(const u of veins) b.path([rib(u*.2,.14),rib(u*.7,.38),rib(u,.65),rib(u*.7,.88)],
          .0018*scale,mix(base,tip,.46));
      }
    }
  }
  const center=shape.blackwork?'#87827d':sun?'#704d2e':rose?mix(base,tip,.18):'#be9d64';
  b.ball([x,y+.015*scale,z+.12*scale],[scale*(sun?.20:.10),scale*(sun?.18:.095),.11*scale],center);
  if(!rose){
    const num=sun?(touchDetail?64:104):lotus?15:small?10:12;
    for(let i=0;i<num;i++){
      const a=i*2.399963+(sun?0:(rand()-.5)*.16);
      const r=(sun?.168*Math.sqrt((i+.5)/num):(lotus?.082:.060)*Math.sqrt((i+.5)/num))*scale;
      const sx=x+Math.cos(a)*r,sy=y+Math.sin(a)*r*.85;
      if(sun){
        // A convex, densely packed seed head; the relief follows the disc.
        const localR=r/(.20*scale), depth=.12+.108*Math.sqrt(Math.max(0,1-localR*localR));
        const seed=mix(center,shape.blackwork?'#c4bdb2':'#c6a56e',.16+(i%5)*.055);
        b.add(antherGeometry,[sx,sy+.015*scale,z+depth*scale],
          [.013*scale,.013*scale,.009*scale],seed);
      } else {
        // Splayed filaments and individual pollen tips follow each bloom's
        // cup; their proportions differ for lotus, blossom and mixed flowers.
        const reach=(lotus?.025:.018)*scale, length=(lotus?.115:small?.070:.085)*scale;
        const tipX=sx+Math.cos(a)*reach,tipY=sy+Math.sin(a)*reach;
        const tipZ=z+.14*scale+length*(.88+rand()*.24);
        const filament=shape.blackwork?'#a5a09a':mix(center,'#e4d5a5',.45);
        const pollen=shape.blackwork?'#c0bbb4':lotus?'#e8bd70':mix(center,'#e9d29b',.58);
        b.rod([sx,sy,z+.14*scale],[tipX,tipY,tipZ],.004*scale,.0025*scale,filament);
        b.add(antherGeometry,[tipX,tipY,tipZ],[.012*scale,.012*scale,.009*scale],pollen);
      }
    }
  }
}

// The second blossom in the forearm piece opens downward. A folded
// double shell and an inlaid central rib keep each broad petal legible.
export function inkPeony(b){
  const x=-.102,y=1.266,z=.069;
  for(const [u,v,w] of [[-.835,1.032,.107],[-.679,.574,.138],[.669,1.193,.101],
    [.647,.389,.103],[-.587,.35,.103],[.258,.202,.093]]){
    leaf(b,[x,1.126,-.092],[u,v,.029],w,'#514b51');
  }
  // Each row bends out and then back over the next. The local axis points
  // down the arm and slightly forward so the undercut is visible in profile.
  const petals=new FoldedPetals(),low=new THREE.Color('#302532');
  const light=new THREE.Color('#dfbdab'),tint=light.clone();
  const at=bloomFrame([x,y-.052,z-.069],1.016,.104,.081);
  for(const [tier,count] of [9,7,6,4].entries()){
    for(let j=0;j<count;j++){
      const a=2*Math.PI*j/count+tier*2.157+.198+.052*Math.sin(5.037*j);
      const h=.627+.073*tier+.049*Math.sin(7.19*a);
      const reach=.636-.124*tier+.024*Math.cos(7.911*j);
      const width=.308-.036*tier,turn=.07*Math.sin(4.94*j+1.3*tier);
      petals.rows(touchDetail?14:20,touchDetail?16:20,(t,v,theta)=>{
        const u=Math.cos(theta),side=Math.sin(theta);
        const wave=Math.sin(Math.PI*t),rim=t**4;
        const w=width*(.011+wave**.42)*(.866+.274*t);
        const d=reach*(.083+.971*Math.sin(t*2.157)**.863-.017*rim);
        const flutes=.029*Math.cos(3.22*u)+.016*Math.cos(9.633*u+.913*a);
        const r=d+w*(flutes-.144*u*u+.084*side+turn*u);
        const s=u*w+.047*Math.sin(t*3.48+a)*t;
        const fall=h*(t+.043*rim*Math.cos(a*3)+.011*wave*Math.sin(u*8+a))+
          .012*Math.cos(u*8.25+2*a)*rim+.049*u*u*w;
        const edge=Math.max(u**8,t**17);
        const shade=.023+.482*t+.069*wave+.3*flutes+.052*side+.088*rim;
        tint.copy(low).lerp(light,Math.max(0,shade-.057*tier));
        const ink=(1-.698*edge)*(.736+.159*Math.cos(6.522*u+t)+.103*Math.sin(16.1*u+2.7*t)-.373*Math.exp(-139*u*u)*wave);
        petals.point(...at(r*Math.cos(a)-s*Math.sin(a),r*Math.sin(a)+s*Math.cos(a),fall),tint,ink);
        petals.tissue.push((1+u)*.5,t,1);
      });
    }
  }
  petals.attach(b,.217);
  for(const sign of [-1,1]){
    const a=[-.103,1.216,.046],p=[-.115+sign*.483,1.026+sign*.173,.064];
    leaf(b,a,p,.112,'#56505a');
  }
  for(const [u,v] of [[-.405,.238],[-.496,.094]]){
    const points=[[u+.023,v+.068,.124],[u+.056,v-.01,.124],[u-.023,v-.068,.124],[u-.056,v+.01,.124]];
    for(let i=0;i<4;i++)b.rod(points[i],points[(i+1)%4],.014,.014,'#715246');
  }
}

/** Build a detailed botanical motif with the existing tattoo-specific layout. */
export function buildDetailedPlant(b,code,variant,identitySeed,design={}) {
  if(!['rose','flower','blossom','palm','sunflower','lotus'].includes(code))return false;
  const rand=randomFor(identitySeed), black=Boolean(design.blackwork || variant==='blackwork');
  const stem=black?'#737670':'#54724b', green=black?'#858780':'#537b52';
  const palette={...design};
  if(black){palette.hue='#77736f';palette.tip='#bbb6b1';palette.blackwork=true;}
  // Preserve explicit photo-based petal counts; unspecified flowers acquire a
  // repeatable silhouette of their own instead of sharing one seven-petal head.
  if(code==='flower' && !palette.petals) palette.petals=5+Math.floor(rand()*4);
  if(code==='rose'&&design.arrangement){
    const flower=(x,y,z,s,form)=>roseBlossom(b,x,y,z,s,{...palette,...form},rand);
    const blade=(a,c,w,hue)=>leaf(b,a,c,w,hue);
    if(arrangeRoses(b,design.arrangement,flower,blade))return true;
  }
  const tint=palette.hue || (variant==='plum'?'#955e82':'#cf99ab');
  if(code==='palm'){
    b.path([[0,0,0],[.09,.88,.03],[-.07,1.65,0],[.08,2.37,0]],.12,'#806347');
    for(let i=0;i<9;i++){
      const a=i*2.399963, ux=Math.cos(a),uz=Math.sin(a),start=[.08,2.37,0],end=[.08+1.06*ux,2.25,1.06*uz];
      b.path([start,[.08+.54*ux,2.62,.54*uz],end],.028,green);
      for(let j=1;j<=6;j++) for(const side of [-1,1]){
        const t=j/7,x=.08+t*ux,y=2.37+.24*Math.sin(t*Math.PI)-.1*t,z=t*uz;
        leaf(b,[x,y,z],[x+.12*ux-side*.24*uz,y-.19,z+.12*uz+side*.24*ux],.055,green);
      }
    }
    return true;
  }
  if(code==='lotus'){
    b.ball([-.15,.17,.02],[.58,.050,.42],'#78966b');
    b.rod([0,.13,0],[.1,.84,0],.047,.03,stem);
    blossom(b,.1,.86,0,1.32,code,tint,palette,rand);return true;
  }
  const lean=(rand()-.5)*.28;
  if(code==='blossom' || palette.branch){
    const count=palette.count || (code==='blossom'?4+Math.floor(rand()*3):4),tilt=.31+rand()*.28;
    b.path([[0,0,0],[lean*.6,.70,0],[tilt*.45,1.40,.02],[tilt,2.05,.02]],.045,black?'#77736f':'#78664f');
    for(let i=0;i<count;i++){
      const y=.52+i*1.44/Math.max(1,count-1),x=tilt*y/2.05,side=i%2?-1:1;
      const reach=(palette.small?.23:.31)+rand()*.12,end=[x+side*reach,y+.23,.035];
      b.rod([x,y,0],end,.029,.012,stem);
      leaf(b,[x,y,0],[x+side*reach*.7,y+.25,.04],.075,green);
      blossom(b,end[0],end[1]+.03,end[2],palette.small?.34:.43,'blossom',tint,palette,rand);
    }
    return true;
  }
  const count=palette.count || 1,leafLength=.40+rand()*.24;
  b.path([[0,0,0],[lean,.62,.03],[lean*.55,1.32,0],[lean,1.73,.03]],code==='sunflower'?.064:.043,stem);
  for(let i=0;i<3;i++){
    const y=.43+i*.32,side=(i%2?-1:1)*(rand()>.5?1:-1),x=lean*y/1.73;
    const start=[x,y,.03],end=[x+side*leafLength,y+.27+rand()*.12,.15];
    b.rod(start,[x+side*.16,y+.12,.055],.023,.015,stem);
    leaf(b,start,end,.11+rand()*.035,green);
    if(code==='rose') b.rod([x,y+.18,.02],[x+side*.09,y+.27,.03],.026,.004,black?'#77736f':'#945e56');
  }
  blossom(b,lean,1.77,.03,code==='sunflower'?1.29:1.05,code,tint,palette,rand);
  for(let i=1;i<count;i++){
    const side=i%2?-1:1,height=1.36-(i-1)*.25,x=lean+side*(.47+(i>2?.13:0));
    b.path([[lean*.4,.48+i*.12,0],[lean+side*.20,height-.22,.03],[x,height,.04]],.032,stem);
    leaf(b,[lean+side*.18,height-.27,.03],[x+side*.15,height-.12,.08],.09,green);
    blossom(b,x,height,.06,.70+rand()*.10,code,tint,palette,rand);
  }
  return true;
}

// Subtle raised finishing details on recognisable non-floral sculptures.
// They are deliberately tied to each model's existing silhouette so that a
// tattoo's design is not replaced with arbitrary decorative symbols.
export function addSculpturalDetails(b,code,variant,identitySeed) {
  const pale='#e8decd',metal='#aa9473',dark='#454346';
  if(code==='eye') {
    // Layered iris and tiny catchlights: the pupil stays visible behind them.
    b.ring([0,1.1,.305],.22,.009,'#6f8584');
    for(let i=0;i<16;i++){
      const a=i*Math.PI*2/16,c=Math.cos(a),s=Math.sin(a);
      b.rod([c*.17,1.1+s*.19,.312],[c*.23,1.1+s*.26,.295],.006,.003,'#b2c1b4');
    }
    b.ball([-.053,1.19,.365],[.042,.055,.016],pale);
    b.ball([.058,1.04,.355],[.017,.023,.012],pale);
  } else if(code==='compass') {
    b.ring([0,1,.092],.70,.012,'#e1d1ad');
    for(let i=0;i<32;i++){
      const a=i*Math.PI*2/32,c=Math.cos(a),s=Math.sin(a),inner=i%4===0?.60:.65;
      b.rod([c*inner,1+s*inner,.10],[c*.68,1+s*.68,.10],.009,.006,i%4===0?pale:metal);
    }
    b.ball([0,1,.19],[.045,.045,.022],pale);
  } else if(code==='mechanism') {
    for(const [x,y,r,z] of [[-.42,1.56,.55,.02],[.49,.91,.51,.16],[.05,.38,.29,.04]]){
      b.ring([x,y,z+.105],r*.70,.012,'#d9d1c2');
      b.ring([x,y,z+.12],r*.29,.009,'#716c66');
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        b.ball([x+Math.cos(a)*r*.70,y+Math.sin(a)*r*.70,z+.116],[.018,.018,.009],metal);
      }
    }
  } else if(code==='cross') {
    b.path([[-.085,.10,.128],[-.085,1.91,.128]],.008,'#e5d4a7');
    b.path([[-.50,1.40,.128],[.50,1.40,.128]],.008,'#e5d4a7');
    b.ball([0,1.35,.132],[.035,.035,.012],pale);
  } else if(code==='scales') {
    b.ring([0,1.76,.04],.10,.012,pale);
    for(const s of [-1,1]){
      const x=s*.75;b.ring([x,.92,.02],.25,.012,'#decda5',[Math.PI/2,0,0]);
    }
  } else if(code==='lips') {
    b.path([[-.54,1.15,.20],[-.30,1.21,.21],[-.10,1.16,.20]],.012,'#d28c85');
    b.path([[.08,.82,.20],[.32,.84,.21],[.51,.90,.20]],.009,'#ca7976');
  } else if(code==='heart') {
    b.path([[-.74,1.25,.28],[-.64,1.49,.29],[-.42,1.57,.28]],.018,'#e3aca0');
  } else if(code==='paw') {
    b.path([[-.26,.79,.13],[-.12,.90,.15],[.05,.92,.15]],.015,'#716d6c');
  } else if(code==='sailboat') {
    b.path([[-.75,.32,.44],[0,.27,.44],[.66,.33,.44]],.012,'#c7a77e');
    b.path([[-.45,.63,.08],[-.22,1.19,.08],[-.12,1.69,.08]],.008,'#d1c9b8');
  } else if(code==='moon') {
    for(const [x,y,r] of [[-.57,1.47,.07],[-.72,1.13,.055],[-.60,.78,.04]]){
      b.ball([x,y,.17],[r,r*.72,.012],mix('#d4c9ad',dark,.20));
    }
  } else if(code==='web') {
    // A few smaller silk highlights sit directly on existing radial threads.
    for(let i=0;i<9;i+=2){
      const angle=i*Math.PI*2/9,c=Math.cos(angle),s=Math.sin(angle);
      b.path([[c*.22,1.15+s*.22,.112],[c*.62,1.15+s*.62,.056],[c*.96,1.15+s*.96,.008]],.005,'#d3d5ce');
    }
  } else if(code==='arrows') {
    b.rod([.018,.2,.04],[.018,1.82,.04],.007,.004,'#e7dbbf');
    for(const h of [.2,.4,.6]) for(const side of [-1,1])
      b.path([[side*.035,h+.035,.02],[side*.18,h+.16,.025],[side*.23,h+.19,.015]],.006,pale);
  } else if(code==='helmet') {
    for(const side of [-1,1]){
      for(let i=0;i<4;i++) b.ball([side*(.31+i*.065),1.08-i*.075,.40-i*.022],
        [.022,.022,.012],pale);
      b.path([[side*.13,1.37,.60],[side*.27,1.39,.58],[side*.42,1.33,.47]],.009,'#ead2a0');
    }
  } else if(code==='cassette') {
    // Curved reel spokes and a narrow label edge give the existing tape depth.
    for(const x of [-.49,.49]){
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5,c=Math.cos(a),s=Math.sin(a);
        b.rod([x+c*.042,1.17+s*.042,.34],[x+c*.13,1.17+s*.13,.34],.010,.006,'#c7d4ce');
      }
      b.ball([x,1.17,.35],[.025,.025,.012],pale);
    }
    b.path([[-.70,1.38,.268],[0,1.40,.268],[.70,1.38,.268]],.008,'#d9e5dc');
  } else if(code==='music') {
    for(const x of [-.5,.52])
      b.path([[x+.025,.45,.04],[x+.025,.92,.04],[x+.025,1.50,.04]],.007,'#e6d1a3');
  } else if(code==='hand') {
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.19,y=1.77-Math.abs(i-1)*.1;
      b.ball([x*1.23,y-.075,.076],[.045,.072,.012],'#e6cfb0');
      b.path([[x*1.10,y-.33,.083],[x*1.20,y-.31,.085]],.006,'#c9b392');
    }
    b.path([[-.22,.81,.195],[0,.77,.214],[.21,.80,.195]],.009,'#c9b392');
  } else if(code==='plane') {
    b.ball([0,1.105,.26],[.105,.055,.22],'#78969b');
    b.path([[-.055,1.14,.13],[0,1.16,.25],[.055,1.14,.13]],.008,'#d8ece9');
  } else if(code==='rope') {
    const fibre=Array.from({length:46},(_,i)=>{
      const a=i/45*Math.PI*4;
      return [.704*Math.cos(a),.2+i/45*1.25,.704*Math.sin(a)];
    });
    b.path(fibre,.008,'#b99773');
  } else if(code==='windmill') {
    b.path([[-.25,.35,.34],[-.29,.95,.30],[-.23,1.48,.24]],.009,'#c8c4bb');
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,x=Math.sin(a),y=Math.cos(a);
      for(const t of [.43,.61,.78]){
        const side=.10;
        b.rod([x*t-y*side,1.36+y*t+x*side,.459],
          [x*t+y*side,1.36+y*t-x*side,.459],.009,.007,'#a69b86');
      }
    }
  } else if(code==='vehicle') {
    for(const side of [-1,1]){
      for(const z of [-.67,.66]){
        b.ring([side*.85,.28,z],.095,.012,'#c7c5bc',[0,Math.PI/2,0]);
        b.ball([side*.866,.28,z],[.014,.034,.034],'#a9a49b');
      }
      b.ball([side*.48,.71,1.16],[.068,.070,.018],'#fff1c5');
    }
    for(let i=-2;i<=2;i++) b.rod([i*.115,.46,1.10],[i*.115,.70,1.10],.009,.009,'#a6aaa7');
  } else if(code==='forest') {
    // These strokes detail the tattoo's miniature trees, not the scene forest.
    for(const [x,z,h] of [[-.82,-.32,1.65],[-.36,.12,2.15],[.28,-.18,2.55],[.87,.16,1.8],[.15,.55,1.48]])
      b.path([[x-.018,.20,z+.083],[x+.015,h*.31,z+.075],[x-.01,h*.58,z+.055]],.006,'#827769');
  }
}

// The skull photographs use full, open blooms without freestanding stems.
// Reuse the curved petal shells, pollen and leaf veins of the main garden.
export function memorialRoses(b,kind,seed){
  const rand=randomFor(seed);
  const flower=(x,y,z,r,twist,cup,hue,tip)=>roseBlossom(b,x,y,z,r,
    {twist,cup,hue,tip,blackwork:true},rand);
  const blade=(a,p,w,bright=false)=>leaf(b,a,p,w,bright?'#828476':'#505953');
  if(kind==='dial'){
    blade([.505,2.26,.318],[.136,1.46,.379],.185);
    blade([.551,2.163,.327],[.542,1.663,.349],.192,true);
    blade([.673,2.316,.194],[1.391,2.572,.14],.176);
    blade([.75,2.464,.124],[1.121,3.088,.018],.207,true);
    blade([.499,2.23,.281],[.249,1.111,.21],.203);
    blade([.864,2.431,.131],[1.702,2.169,.013],.139,true);
    flower(.548,2.459,.379,1.564,.196,1.143,'#48484f','#d7d3c7');
  }else{
    blade([.067,2.018,.03],[-.97,2.454,-.075],.226);
    blade([.118,2.169,.03],[.967,2.706,-.074],.219,true);
    blade([.395,1.697,.061],[.976,2.176,.063],.138);
    blade([-.483,1.233,.131],[-1.014,1.809,.121],.158,true);
    blade([.542,.769,.176],[.969,.382,.172],.151);
    blade([-.588,.749,.249],[-.967,.482,.275],.124);
    blade([-.201,.241,.111],[-.784,.09,.179],.166,true);
    blade([-.421,1.177,.206],[-.782,2.118,.041],.136);
    blade([.536,.664,.191],[.722,.188,.17],.176,true);
    blade([-.643,.738,.251],[-1.136,1.206,.171],.121);
    flower(-.086,2.451,.177,1.473,-.358,1.152,'#574d52','#d5cab6');
    flower(-.736,.854,.577,.846,.597,1.113,'#544e52','#c0b5a2');
    flower(.741,1.022,.527,.789,.109,1.184,'#635853','#bcaa97');
  }
}

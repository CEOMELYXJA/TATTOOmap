import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// Curved double-sided membranes, built as actual geometry and shared between
// works; fins stay in the fish's existing articulated tail/body batches.
const cache=new Map();
const touchDetail=typeof globalThis.matchMedia==='function' && globalThis.matchMedia('(pointer: coarse)').matches;
// Shared contours keep the vein curves exactly on the corresponding 3D fin.
// Swordfish have a noticeably forked tail, while bettas retain their broad
// scalloped veil and the anglerfish keeps a smaller, irregular outline.
function finOutline(kind,a) {
  if(kind==='betta')return 1+.07*Math.sin(8*a)+.025*Math.sin(15*a);
  if(kind==='swordfish')return .24+.76*Math.pow(Math.abs(Math.sin(a)),.58);
  if(kind==='anglerfish')return .84+.12*Math.cos(a*2)+.04*Math.cos(9*a);
  return .86+.14*Math.cos(a*2);
}
function finWave(kind,t,u) {
  const broad=kind==='betta';
  return (broad?.052:.025)*Math.sin(t*Math.PI)*Math.cos(u*Math.PI*1.5)
    +.004*Math.sin(t*Math.PI*3+u*4)*Math.sin(t*Math.PI);
}
function finSurface(kind) {
  if(cache.has(kind)) return cache.get(kind);
  const betta=kind==='betta', sword=kind==='swordfish'||kind==='swordfish-body';
  const angles=betta?1.20:sword?1.17:1.06, length=betta?1.03:sword?.80:.66;
  const rows=12,cols=32, positions=[],uv=[],index=[];
  for(let face=0;face<2;face++) for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++) {
    const t=y/rows,u=2*x/cols-1,a=u*angles;
    const outline=finOutline(kind,a);
    const r=length*t*outline;
    const wave=finWave(kind,t,u);
    const thickness=(face?-.012:.012)*(1-.55*t);
    positions.push(-r*Math.cos(a),r*Math.sin(a),wave+thickness);uv.push(t,(u+1)/2);
  }
  const plane=(rows+1)*(cols+1);
  for(let side=0;side<2;side++)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++) {
    const a=side*plane+y*(cols+1)+x,b=a+cols+1;
    if(side) index.push(a,a+1,b,a+1,b+1,b);else index.push(a,b,a+1,a+1,b,b+1);
  }
  for(let y=0;y<rows;y++)for(const x of [0,cols]) {
    const a=y*(cols+1)+x,b=a+cols+1;index.push(a,b,a+plane,b,b+plane,a+plane);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);geometry.computeVertexNormals();cache.set(kind,geometry);return geometry;
}
function addColoredFin(batch,kind,pos,scale,color,tip,rotation=[0,0,0]) {
  const geo=finSurface(kind),first=batch.colors.length;
  batch.add(geo,pos,scale,color,rotation);
  const base=new THREE.Color(color),end=new THREE.Color(tip),shade=new THREE.Color(),uv=geo.attributes.uv,idx=geo.index;
  for(let i=0;i<idx.count;i++) {
    const j=idx.getX(i),t=uv.getX(j),v=uv.getY(j);
    // Slightly irregular rays and gently varied pigmentation stay baked in
    // the same fin geometry rather than appearing as a flat image or card.
    const rays=.065*Math.pow(Math.abs(Math.sin(v*Math.PI*10+t*.55)),6)*t;
    const fleck=.018*Math.sin(t*24+v*17)*Math.sin(v*29-t*7)*t;
    const blend=THREE.MathUtils.clamp(t*.67+.13*Math.sin(v*Math.PI*5)*t+rays+fleck,0,.92);
    shade.copy(base).lerp(end,blend);
    batch.colors[first+i*3]=shade.r;batch.colors[first+i*3+1]=shade.g;batch.colors[first+i*3+2]=shade.b;
  }
}
export function addFishFins(body,tail,code,color) {
  const betta=code==='betta',sword=code==='swordfish',angler=code==='anglerfish';
  const edge=betta?'#df92b1':sword?'#a1b5bf':'#9eb7bc';
  const tint=betta?'#6799aa':color;
  addColoredFin(tail,code,[.03,0,0],[1,1,1],tint,edge);
  const half=betta?1.20:sword?1.17:1.06,length=betta?1.03:sword?.80:.66;
  for(let i=0;i<9;i++) {
    const a=-half+i*2*half/8,pts=[];
    for(let k=1;k<=7;k++) {
      const t=k/7,r=length*t*finOutline(code,a);
      pts.push([-r*Math.cos(a),r*Math.sin(a),.018+finWave(code,t,a/half)]);
    }
    tail.path(pts,betta?.008:.006,betta?'#785a80':'#66838d');
    if(i%2===0) tail.path(pts.map(p=>[p[0],p[1],p[2]-.036]),betta?.006:.0045,betta?'#785a80':'#66838d');
  }
  // Smaller dorsal, ventral and side fins follow the curved torso. The
  // swordfish's split-tail contour is not reused on its dorsal or side fins.
  const bodyFin=sword?'swordfish-body':code;
  addColoredFin(body,bodyFin,[-.02,1.08,0],[sword?.65:.42,sword?.65:.42,.8],tint,edge,[0,0,-Math.PI/2]);
  addColoredFin(body,bodyFin,[.04,.70,0],[betta?.62:.30,betta?.62:.30,.8],tint,edge,[0,0,Math.PI/2]);
  for(const side of [-1,1])
    addColoredFin(body,bodyFin,[.16,.78,side*.21],[betta?.40:.23,betta?.40:.23,.75],tint,edge,[side*.65,0,Math.PI*.27]);
}

const turtleCache={};
function turtleShell() {
  if(turtleCache.shell)return turtleCache.shell;
  const p=[],idx=[],n=56,m=26;
  for(let y=0;y<=m;y++)for(let x=0;x<=n;x++){
    const a=x/n*Math.PI*2,t=y/m*Math.PI*.5,r=Math.sin(t);
    p.push(.69*r*Math.cos(a),.43+.343*Math.cos(t),.52*r*Math.sin(a));
  }
  for(let y=0;y<m;y++)for(let x=0;x<n;x++){
    const a=y*(n+1)+x,b=a+n+1;idx.push(a,a+1,b,a+1,b+1,b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return turtleCache.shell=g;
}
// The limb and its mosaic use the same surface. Each scale stays attached
// as its parent paddle turns about the shoulder.
function paddlePoint(t,u,side,front,lift=0,arc=Math.sqrt(Math.max(0,1-u*u))) {
  const width=(front?.135:.11)*Math.pow(1-t,.55)+.106*Math.sin(Math.PI*t)+.001;
  const depth=(.098-.047*t)*Math.pow(1-t,.63)+.001;
  return [(front?.15:-.12)*t-(front?.59:.185)*t*t+u*width,
    .067*Math.sin(t*Math.PI*1.31)-.025*t+depth*arc-.032*u*t+lift,
    side*((front?.82:.52)*t+u*.061*t)];
}

function flipper(side,front) {
  const key=(front?'fore':'hind')+side;
  if(turtleCache[key])return turtleCache[key];
  const p=[],uv=[],idx=[],rows=32,n=24;
  for(let i=0;i<=rows;i++){
    const t=i/rows;
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,u=Math.cos(a);
      p.push(...paddlePoint(t,u,side,front,0,side*Math.sin(a)));
      uv.push(t,(u+1)*.5);
      if(i===rows)continue;
      const k=i*n+j,l=i*n+(j+1)%n;
      idx.push(k,l,l+n,k,l+n,k+n);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();g.userData.constantTint=true;
  return turtleCache[key]=g;
}
function shellPoint(x,z) {
  const r=Math.min(.98,Math.sqrt((x/.69)**2+(z/.52)**2));
  return [x,.432+.343*Math.sqrt(1-r*r),z];
}
// Closed, smoothly tapered head and a small hooked beak. The shell and
// existing animated flippers keep their original pivots and artwork linkage.
function turtleHead() {
  if(turtleCache.head)return turtleCache.head;
  const g=new THREE.SphereGeometry(1,24,18),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),front=Math.max(0,x);
    p.setXYZ(i,.82+.30*x,.44+.18*y-.015*front*front,.195*z*(1-.20*front));
  }
  g.computeVertexNormals();return turtleCache.head=g;
}
function turtleBeak() {
  if(turtleCache.beak)return turtleCache.beak;
  const g=new THREE.SphereGeometry(1,20,14),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),front=Math.max(0,x);
    // Taper the front into the hooked keratin beak instead of a round bulb.
    p.setXYZ(i,1.07+.105*x,.435+.072*y-.030*front*front,.12*z*(1-.60*front));
  }
  g.computeVertexNormals();return turtleCache.beak=g;
}
function addTurtleHead(body){
  const head=turtleHead(),first=body.colors.length;
  body.add(head,[0,0,0],[1,1,1],'#668159');
  const p=head.attributes.position,c=new THREE.Color(),plate=new THREE.Color('#55593f');
  const jade=new THREE.Color('#91a070'),sand=new THREE.Color('#e5be81');
  for(let i=0;i<head.index.count;i++){
    const j=head.index.getX(i),x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const mottling=Math.sin(x*33+z*4)*Math.cos(y*39+x*5-z*7);
    c.copy(jade).lerp(plate,THREE.MathUtils.smoothstep(mottling,-.2,.47)*.92);
    c.lerp(sand,.89*(1-THREE.MathUtils.smoothstep(y,.328,.438)));
    const k=first+i*3;body.colors[k]=c.r;body.colors[k+1]=c.g;body.colors[k+2]=c.b;
  }
  body.add(turtleBeak(),[0,0,0],[1,1,1],'#778865');
  const inlay=new Relief();
  crownMosaic(inlay);
  for(const side of [-1,1]){
    // The cornea sits inside a fleshy eyelid. Keep the pupil dark, with a
    // warm iris and two small reflections of the sky.
    body.ball([.900,.519,side*.156],[.070,.062,.045],'#596447');
    body.ball([.912,.522,side*.188],[.046,.045,.024],'#292930');
    body.ball([.918,.524,side*.200],[.036,.037,.017],'#c08c48');
    body.ball([.924,.526,side*.209],[.027,.030,.014],'#191d24');
    body.ball([.931,.540,side*.221],[.008,.008,.004],'#f8edcb');
    body.ball([.910,.516,side*.222],[.003,.003,.002],'#a1bcc0');
    for(const up of [-1,1]){
      const lid=[];
      for(let j=0;j<=12;j++){
        const a=Math.PI*j/12,lift=Math.sin(a);
        lid.push([.912+.049*Math.cos(a),.521+up*.043*lift,
          side*(.181+.011*lift-.008*Math.cos(a)),.003+(up>0?.009:.004)*lift]);
      }
      inlay.branch(lid,up>0?'#686841':'#b8ab71',12,6);
    }
    body.ball([1.115,.482,side*.060],[.012,.008,.011],'#323530');
    // Join the curved beak to the jaw, tracking the cheek in profile.
    inlay.branch([[1.176,.403,0,.002],[1.159,.398,side*.050,.004],
      [1.114,.401,side*.089,.005],[1.072,.403,side*.109,.005],
      [1.035,.406,side*.121,.004],[.981,.42,side*.148,.002]],'#453b2e',20,5);
  }
  inlay.finish(body);
}
// Scutes follow hand-placed, asymmetrical sites on the shell. Their boundaries
// are clipped to the outline, then projected onto the same 3D dome.
const scuteSites=[[-.60,0],[-.28,.01],[.05,-.01],[.38,.01],[.65,0],
  [-.53,.43],[-.22,.46],[.11,.45],[.43,.40],
  [-.55,-.42],[-.20,-.45],[.13,-.44],[.46,-.39]];
function clipScute(poly,site,other) {
  const nx=other[0]-site[0],ny=other[1]-site[1];
  const limit=(other[0]**2+other[1]**2-site[0]**2-site[1]**2)*.5;
  const value=p=>p[0]*nx+p[1]*ny-limit,result=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],a=value(p),b=value(q);
    if(a<=0)result.push(p);
    if((a<0&&b>0)||(a>0&&b<0)){
      const t=a/(a-b);result.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
    }
  }
  return result;
}
// Distances here are measured along the skin. Clip every plate to its
// neighbours before wrapping the recessed lip and polished centre onto it.
function mosaic(s,sites,outline,project,reverse=false) {
  const reed=new THREE.Color('#859062'),umber=new THREE.Color('#484535');
  const kelp=new THREE.Color('#364b42'),edge=new THREE.Color('#c8ac68');
  for(let i=0;i<sites.length;i++){
    const c=sites[i];
    let poly=outline;
    for(let j=0;j<sites.length;j++)if(j!==i)poly=clipScute(poly,c,sites[j]);
    if(poly.length<3)continue;
    if(reverse)poly=poly.slice().reverse();
    const hue=.5+.5*Math.sin(c[1]*57+i*8.2);
    const dye=kelp.clone().lerp(umber,.67*hue).lerp(reed,.13+.44*hue*hue);
    const path=[];
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length];
      path.push(a,[(a[0]+b[0])*.5,(a[1]+b[1])*.5]);
    }
    const m=path.length,mid=s.positions.length/3;
    s.point(...project(...c,.012),dye,1.12+.17*hue);
    for(const [f,h,tint] of [[.69,.009,dye],[.84,.006,umber],[.94,.002,edge]]){
      const start=s.positions.length/3;
      for(let j=0;j<m;j++){
        const u=c[0]+(path[j][0]-c[0])*f,v=c[1]+(path[j][1]-c[1])*f;
        s.point(...project(u,v,h),tint,.81+.14*Math.cos(u*39+v*28+i));
        const k=start+j,l=start+(j+1)%m;
        if(start===mid+1)s.indices.push(mid,l,k);
        else s.indices.push(k-m,l-m,l,k-m,l,k);
      }
    }
  }
}
function paddleMosaic(batch,side,front) {
  const s=new Relief(),sites=[],w=front?.208:.268,n=front?9:7;
  for(let j=0;j<n;j++){
    const m=(j>n-3?3:4)+j%2;
    for(let k=0;k<m;k++){
      const t=.039+.951*(j+.5+.15*Math.sin(k*9+j*2.4))/n;
      const u=-1+2*(k+.5+.145*Math.sin(j*13.8+k*8.2))/m;
      sites.push([t,u*w]);
    }
  }
  mosaic(s,sites,[[.039,-w],[.990,-w],[.990,w],[.039,w]],
    (t,u,h)=>paddlePoint(t,.92*u/w,side,front,h*Math.min(1-.46*t,19*(1-t))),side>0);
  // Thin horn-coloured leading edges run from the elbow to the tip.
  for(const d of [-1,1]){
    const border=[];
    for(let j=0;j<=26;j++){
      const t=.165+.815*j/26;
      border.push([...paddlePoint(t,.967*d,side,front),(.009-.007*t)*(d>0?1:.61)]);
    }
    s.branch(border,d>0?'#d1b57d':'#524e36',26,5);
  }
  s.finish(batch);
}
function crownMosaic(s) {
  const sites=[];
  for(let j=0;j<5;j++){
    const n=5+j%2;
    for(let k=0;k<n;k++)sites.push([-.47+.26*(j+.5)+.026*Math.sin(4*k+j),-.71+1.42*(k+.5)/n]);
  }
  const skin=(x,a,h)=>{
    const r=Math.sqrt(1-x*x),nose=Math.max(0,x);
    return [.82+.30*x,.44+(.18+h)*r*Math.cos(a)-.015*nose*nose,
      (.195+h)*r*Math.sin(a)*(1-.20*nose)];
  };
  mosaic(s,sites,[[-.47,-.71],[.83,-.71],[.83,.71],[-.47,.71]],skin);
  for(const side of [-1,1]){
    const cheek=[];
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      cheek.push([-.35+.216*i+.023*Math.cos(j*7+i),.57+.211*j+.043*Math.sin(i*3+j)]);
    }
    mosaic(s,cheek,[[-.46,.46],[.63,.46],[.63,1.104],[-.46,1.104]],
      (x,a,h)=>skin(x,side*a/.65,h*.74),side<0);
  }
}
function scuteBorders() {
  const outline=Array.from({length:48},(_,k)=>[.945*Math.cos(k*Math.PI/24),.945*Math.sin(k*Math.PI/24)]);
  return scuteSites.map((site,i)=>{
    let poly=outline;
    for(let j=0;j<scuteSites.length&&poly.length;j++)if(i!==j)poly=clipScute(poly,site,scuteSites[j]);
    return poly;
  });
}
const scutes=scuteBorders();
// Project small seam strips point-by-point onto the dome. Long tube chords
// would cut into the shell and leave disconnected-looking fragments.
function makeShellSeams(){
  const p=[],index=[];
  for(const poly of scutes){
    if(poly.length<3)continue;
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<1e-5)continue;
      const ox=-dz/length*.009,oz=dx/length*.009,base=p.length/3,steps=Math.max(2,Math.ceil(length*20));
      for(let j=0;j<=steps;j++){
        const t=j/steps,u=a[0]+dx*t,v=a[1]+dz*t;
        for(const side of [-1,1]){
          const q=shellPoint((u+side*ox)*.69,(v+side*oz)*.52);q[1]+=.012;p.push(...q);
        }
        if(j<steps){const n=base+j*2;index.push(n,n+1,n+2,n+1,n+3,n+2);}
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(index);g.computeVertexNormals();return g;
}
const shellSeams=makeShellSeams();
// Each scute is a shallow, smoothly raised patch following the same dome as
// the underlying shell. Its outline is inherited from the irregular clipped
// sites above; no gridded texture or floating rectangular surface is used.
function makeScuteRelief() {
  const positions=[],normals=[],cell=[],interior=[],steps=touchDetail?5:7;
  const emit=(poly,centre,u,v,index)=>{
    const x=centre[0]*(1-u-v)+poly[0][0]*u+poly[1][0]*v;
    const z=centre[1]*(1-u-v)+poly[0][1]*u+poly[1][1]*v;
    const edge=Math.max(0,1-u-v), q=shellPoint(x*.69,z*.52);
    const swell=Math.sin(Math.min(1,edge)*Math.PI*.5);
    q[1]+=.006+.012*swell;
    const n=new THREE.Vector3(q[0]/(.69*.69),(q[1]-.43)/(.343*.343),q[2]/(.52*.52)).normalize();
    positions.push(...q);normals.push(n.x,n.y,n.z);cell.push(index);interior.push(swell);
  };
  for(let index=0;index<scutes.length;index++){
    const poly=scutes[index];if(poly.length<3)continue;
    const centre=scuteSites[index];
    for(let k=0;k<poly.length;k++){
      const edge=[poly[k],poly[(k+1)%poly.length]];
      for(let a=0;a<steps;a++)for(let b=0;b<steps-a;b++){
        const u=a/steps,v=b/steps,d=1/steps;
        emit(edge,centre,u,v,index);emit(edge,centre,u,v+d,index);emit(edge,centre,u+d,v,index);
        if(a+b<steps-1){emit(edge,centre,u+d,v,index);emit(edge,centre,u,v+d,index);emit(edge,centre,u+d,v+d,index);}
      }
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.setAttribute('scuteIndex',new THREE.Float32BufferAttribute(cell,1));
  g.setAttribute('scuteInterior',new THREE.Float32BufferAttribute(interior,1));return g;
}
const shellRelief=makeScuteRelief();
function addScuteRelief(body) {
  const first=body.colors.length;body.add(shellRelief,[0,0,0],[1,1,1],'#8a795a');
  const index=shellRelief.attributes.scuteIndex,amount=shellRelief.attributes.scuteInterior;
  const p=shellRelief.attributes.position,base=new THREE.Color('#8c5e42'),light=new THREE.Color('#d9a25c'),dark=new THREE.Color('#392e2d'),shade=new THREE.Color();
  for(let i=0;i<p.count;i++){
    const variation=((index.getX(i)*7)%11)/10,raised=amount.getX(i);
    const grain=.5+.5*Math.sin(p.getX(i)*41+p.getZ(i)*13)*Math.cos(p.getZ(i)*43);
    const striae=Math.pow(.5+.5*Math.cos(raised*13+variation+grain*.8),3);
    shade.copy(base).lerp(light,.04+.29*variation+.18*grain+.14*striae)
      .lerp(dark,.66*Math.pow(1-raised,3)+.23*striae);
    const j=first+i*3;body.colors[j]=shade.r;body.colors[j+1]=shade.g;body.colors[j+2]=shade.b;
  }
}
function colorShell(body,geo) {
  const first=body.colors.length;body.add(geo,[0,0,0],[1,1,1],'#8a795a');
  const p=geo.attributes.position,index=geo.index;
  const base=new THREE.Color('#8a795a'),dark=new THREE.Color('#554f3e'),light=new THREE.Color('#b3a27d'),shade=new THREE.Color();
  for(let i=0;i<index.count;i++){
    const n=index.getX(i),x=p.getX(n)/.69,z=p.getZ(n)/.52;
    let nearest=Infinity,second=Infinity,site=0;
    for(let k=0;k<scuteSites.length;k++){
      const d=(x-scuteSites[k][0])**2+(z-scuteSites[k][1])**2;
      if(d<nearest){second=nearest;nearest=d;site=k;}else if(d<second)second=d;
    }
    const seam=1-THREE.MathUtils.smoothstep(second-nearest,.005,.065);
    const grain=.5+.5*Math.sin(x*21+Math.sin(z*17))*Math.cos(z*23-x*11);
    const hue=.12+.11*((site*7)%11)/10+.09*grain;
    shade.copy(base).lerp(light,hue).lerp(dark,seam*.25);
    const j=first+i*3;body.colors[j]=shade.r;body.colors[j+1]=shade.g;body.colors[j+2]=shade.b;
  }
}
function addShellGrowth(body) {
  const s=new Relief(),walnut=new THREE.Color('#72412d');
  const honey=new THREE.Color('#e7ae63'),sienna=new THREE.Color('#a76d45');
  for(let i=0;i<scutes.length;i++){
    const poly=scutes[i],c=scuteSites[i],rim=[];
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length];
      const n=Math.max(1,Math.ceil(14*Math.hypot(b[0]-a[0],b[1]-a[1])));
      for(let k=0;k<n;k++)rim.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
    }
    // Growth bands are nested inside each irregular scute. An asymmetric
    // bevel catches a line of sunlight along one side of each groove.
    for(const band of (touchDetail?[.45,.79]:[.32,.56,.80])){
      s.rows(3,rim.length,(v,u,a)=>{
        const p=rim[Math.round(u*rim.length)],j=Math.round(3*v);
        const f=band+.015*Math.sin(5*a+i)+.022*Math.cos(2*a-i)+.086*(v-.5);
        const q=shellPoint(.69*(c[0]+(p[0]-c[0])*f),.52*(c[1]+(p[1]-c[1])*f));
        q[1]+=.006+.012*Math.cos(f*Math.PI*.5)+[.0004,.002,.004,.0003][j];
        const glint=.5+.5*Math.cos(4*a+i+band*6);
        s.point(...q,j===1?walnut:j===2?honey:sienna,.68+.34*glint);
      });
    }
  }
  // Short marginal shields break up the edge of the dome, extending over
  // the two continuous lips of the shell in a shallow scallop.
  const n=24;
  for(let i=0;i<n;i++){
    const shade=walnut.clone().lerp(sienna,.42+.25*Math.sin(i*2.56));
    s.rows(6,8,(t,u)=>{
      const a=(i+.5+(u-.5)*(.929+.049*Math.sin(Math.PI*t))+.12*t)*Math.PI*2/n;
      const lat=.332-.311*t+.026*Math.sin(u*Math.PI)*(1-2*t);
      const bulge=Math.sin(Math.PI*u)*Math.sin(Math.PI*t);
      const r=Math.cos(lat)+.01+.022*bulge+.035*t*t;
      const y=.43+.343*Math.sin(lat)+.005*bulge;
      const stripe=.25+.24*Math.cos(13*t-4*u)+.15*Math.sin(18*u+i);
      const c=shade.clone().lerp(honey,.73*stripe+.28*t*t);
      s.point(.69*r*Math.cos(a),y,.52*r*Math.sin(a),c,.71+.30*bulge);
    },true);
  }
  s.finish(body);
}
function addPatternedFlipper(batch,side,front) {
  const g=flipper(side,front),first=batch.colors.length;
  batch.add(g,[0,0,0],[1,1,1],'#82906c');
  const uv=g.attributes.uv,base=new THREE.Color('#a89b64'),dark=new THREE.Color('#6f754b');
  const light=new THREE.Color('#d4b877'),shade=new THREE.Color();
  for(let i=0;i<uv.count;i++){
    const t=uv.getX(i),u=uv.getY(i);
    const mark=Math.sin(t*31+Math.sin(u*13)*1.4)*Math.sin(u*19+t*7);
    const edge=Math.pow(Math.abs(2*u-1),5);
    shade.copy(base).lerp(light,.15+.71*edge+.09*t)
      .lerp(dark,THREE.MathUtils.smoothstep(mark,-.18,.33)*.82*(1-edge));
    const j=first+i*3;batch.colors[j]=shade.r;batch.colors[j+1]=shade.g;batch.colors[j+2]=shade.b;
  }
  paddleMosaic(batch,side,front);
  for(const span of batch.spans)span.surface='shell';
}

export function addTurtleShellAndFlippers(body,part) {
  // The narrow plastron sits below the scutes, leaving a shoulder pocket
  // for each paddle. The neck is independent from the dome silhouette.
  body.ball([-.014,.348,0],[.67,.188,.486],'#77805a');
  body.ball([.009,.276,0],[.583,.173,.427],'#d1b37a');
  body.ball([.631,.396,0],[.277,.152,.154],'#788758');
  body.rod([-.58,.326,0],[-.824,.283,0],.086,.008,'#716b4a');
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=-.366+i*.206;
      const seam=[];
      for(let j=0;j<=8;j++){
        const dx=x+.029*Math.sin(.56*j),z=j*.047;
        const h=.276-.172*Math.sqrt(Math.max(0,1-((dx-.009)/.583)**2-(z/.427)**2));
        seam.push([dx,h,side*z]);
      }
      body.path(seam,.006,'#917b55');
    }
  }
  const shellStart=body.spans.length;
  colorShell(body,turtleShell());
  addScuteRelief(body);
  addShellGrowth(body);
  for(let k=shellStart;k<body.spans.length;k++)body.spans[k].surface='shell';
  body.add(shellSeams,[0,0,0],[1,1,1],'#3e302e');
  for(const [height,radius,color] of [[.446,.035,'#483a2d'],[.419,.022,'#d5a761']]){
    const rim=[];
    for(let i=0;i<=58;i++){
      const a=i*Math.PI/29;
      rim.push([.681*Math.cos(a),height+.009*Math.sin(a*14),.516*Math.sin(a)]);
    }
    body.path(rim,radius,color);
  }
  addTurtleHead(body);
  for(const side of [-1,1])for(const x of [-.369,.387]){
    const front=x>0,b=part(front?'fore-paddle':'hind-paddle',side,[x,.292,side*.272]);
    addPatternedFlipper(b,side,front);
  }
}

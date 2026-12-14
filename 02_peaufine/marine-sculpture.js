import * as THREE from 'three';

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
    p.push(.69*r*Math.cos(a),.50+.50*Math.cos(t),.52*r*Math.sin(a));
  }
  for(let y=0;y<m;y++)for(let x=0;x<n;x++){
    const a=y*(n+1)+x,b=a+n+1;idx.push(a,a+1,b,a+1,b+1,b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return turtleCache.shell=g;
}
function flipper() {
  if(turtleCache.flipper)return turtleCache.flipper;
  const p=[],uv=[],idx=[],n=16,m=10,plane=(n+1)*(m+1);
  for(let face=0;face<2;face++)for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const t=i/n,u=j/m*2-1,width=(.08+.17*Math.sin(Math.PI*Math.pow(t,.72)))*(1-.7*t);
    p.push(-.18*t+u*width,.015*Math.sin(t*Math.PI)+(face?-.025:.025)*(1-t),.58*t);uv.push(t,(u+1)*.5);
  }
  for(let face=0;face<2;face++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=face*plane+i*(m+1)+j,b=a+m+1;
    if(face)idx.push(a,a+1,b,a+1,b+1,b);else idx.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return turtleCache.flipper=g;
}
function shellPoint(x,z) {
  const r=Math.min(.98,Math.sqrt((x/.69)**2+(z/.52)**2));
  return [x,.51+.50*Math.sqrt(1-r*r),z];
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
  body.add(turtleHead(),[0,0,0],[1,1,1],'#668159');
  body.add(turtleBeak(),[0,0,0],[1,1,1],'#778865');
  for(const side of [-1,1]){
    body.ball([.90,.53,side*.174],[.052,.048,.025],'#718c65');
    body.ball([.91,.535,side*.196],[.033,.035,.014],'#9d9a78');
    body.ball([.922,.536,side*.209],[.021,.023,.009],'#282a27');
    body.ball([.929,.545,side*.217],[.006,.006,.003],'#f5edd8');
    body.path([[.865,.564,side*.174],[.90,.577,side*.177],[.938,.56,side*.164]],.004,'#566f51');
    // The nostrils sit on the upper beak, with a fine closing line below.
    body.ball([1.115,.482,side*.060],[.012,.008,.011],'#464a3d');
    body.path([[1.12,.403,0],[1.113,.395,side*.064],[1.075,.40,side*.115]],.0045,'#626854');
    // Short irregular plates follow the cheek and never obscure the eyes.
    for(let k=0;k<3;k++){
      const x=.79+k*.085;
      body.path([[x,.427,side*.183],[x+.025,.445,side*.187],[x+.06,.431,side*.170]],.004,'#68765b');
    }
  }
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
      const ox=-dz/length*.006,oz=dx/length*.006,base=p.length/3,steps=Math.max(2,Math.ceil(length*20));
      for(let j=0;j<=steps;j++){
        const t=j/steps,u=a[0]+dx*t,v=a[1]+dz*t;
        for(const side of [-1,1]){
          const q=shellPoint((u+side*ox)*.69,(v+side*oz)*.52);q[1]+=.012;p.push(...q);
        }
        if(j<steps){const n=base+j*2;index.push(n,n+2,n+1,n+1,n+2,n+3);}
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
  const positions=[],normals=[],cell=[],interior=[],steps=touchDetail?3:5;
  const emit=(poly,centre,u,v,index)=>{
    const x=centre[0]*(1-u-v)+poly[0][0]*u+poly[1][0]*v;
    const z=centre[1]*(1-u-v)+poly[0][1]*u+poly[1][1]*v;
    const edge=Math.max(0,1-u-v), q=shellPoint(x*.69,z*.52);
    const swell=Math.sin(Math.min(1,edge)*Math.PI*.5);
    q[1]+=.006+.012*swell;
    const n=new THREE.Vector3(q[0]/(.69*.69),(q[1]-.50)/(.50*.50),q[2]/(.52*.52)).normalize();
    positions.push(...q);normals.push(n.x,n.y,n.z);cell.push(index);interior.push(swell);
  };
  for(let index=0;index<scutes.length;index++){
    const poly=scutes[index];if(poly.length<3)continue;
    const centre=scuteSites[index];
    for(let k=0;k<poly.length;k++){
      const edge=[poly[k],poly[(k+1)%poly.length]];
      for(let a=0;a<steps;a++)for(let b=0;b<steps-a;b++){
        const u=a/steps,v=b/steps,d=1/steps;
        emit(edge,centre,u,v,index);emit(edge,centre,u+d,v,index);emit(edge,centre,u,v+d,index);
        if(a+b<steps-1){emit(edge,centre,u+d,v,index);emit(edge,centre,u+d,v+d,index);emit(edge,centre,u,v+d,index);}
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
  const p=shellRelief.attributes.position,base=new THREE.Color('#8a795a'),light=new THREE.Color('#b7a47b'),dark=new THREE.Color('#5f563f'),shade=new THREE.Color();
  for(let i=0;i<p.count;i++){
    const variation=((index.getX(i)*7)%11)/10,raised=amount.getX(i);
    const grain=.5+.5*Math.sin(p.getX(i)*41+p.getZ(i)*13)*Math.cos(p.getZ(i)*43);
    shade.copy(base).lerp(light,.10+.10*variation+.10*grain).lerp(dark,(1-raised)*.21);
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
function addPatternedFlipper(batch,pos,scale) {
  const geo=flipper(),first=batch.colors.length;batch.add(geo,pos,scale,'#82906c');
  const uv=geo.attributes.uv,index=geo.index,base=new THREE.Color('#82906c'),dark=new THREE.Color('#53644d'),light=new THREE.Color('#b2aa80'),shade=new THREE.Color();
  for(let i=0;i<index.count;i++){
    const n=index.getX(i),t=uv.getX(n),u=uv.getY(n);
    // Interrupted, irregular pigmentation follows the swimming flipper rather
    // than a separate image or a regular floating grid.
    const mark=Math.sin(t*31+Math.sin(u*13)*1.4)*Math.sin(u*19+t*7);
    const darkMix=THREE.MathUtils.smoothstep(mark,.12,.68)*.42;
    shade.copy(base).lerp(light,.08+.13*t).lerp(dark,darkMix);
    const j=first+i*3;batch.colors[j]=shade.r;batch.colors[j+1]=shade.g;batch.colors[j+2]=shade.b;
  }
}
export function addTurtleShellAndFlippers(body,part) {
  // The old generic raised shell strokes are added later by the shared animal
  // helper. Suppress only that exact legacy decoration, which floats above the
  // new shell; retain every other path and animation.
  const addGeometry=body.add.bind(body);
  body.add=(geometry,pos,scale,...rest)=>{
    // The older helper adds eyes at the previous, buried head position.
    // Their small meshes would otherwise appear a second time on the neck.
    if(pos[0]>=.76&&pos[0]<=.83&&pos[1]>=.46&&pos[1]<=.54&&Math.abs(pos[2])>=.13&&Math.abs(pos[2])<=.21&&Math.max(...scale)<.1)return;
    return addGeometry(geometry,pos,scale,...rest);
  };
  const addPath=body.path.bind(body);
  body.path=(points,radius,color)=>{
    if(color==='#aab080'&&radius===.014&&points.length===3&&points[1][1]===.87&&points[1][2]===0)return;
    return addPath(points,radius,color);
  };
  const shellStart=body.spans.length;
  colorShell(body,turtleShell());
  addScuteRelief(body);
  for(let k=shellStart;k<body.spans.length;k++)body.spans[k].surface='shell';
  addTurtleHead(body);
  // The contour geometry follows the dome even between the corners.
  body.add(shellSeams,[0,0,0],[1,1,1],'#5a5141');
  for(const side of [-1,1]) for(const x of [-.40,.36]) {
    const b=part('wing',side,[x,.24,side*.34]);
    addPatternedFlipper(b,[0,0,0],[x>0?1.05:.82,1,side*(x>0?1.12:.8)]);
    for(const span of b.spans)span.surface='shell';
    for(let k=0;k<3;k++) {
      const z=side*(.16+k*.105);
      b.path([[-.08,.025,z],[0,.035,z+side*.03],[.08,.018,z]],.0055,'#606f52');
    }
  }
}

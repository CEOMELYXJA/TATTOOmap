import * as THREE from 'three';

// Curved double-sided membranes, built as actual geometry and shared between
// works; fins stay in the fish's existing articulated tail/body batches.
const cache=new Map();
function finSurface(kind) {
  if(cache.has(kind)) return cache.get(kind);
  const betta=kind==='betta', sword=kind==='swordfish';
  const angles=betta?1.20:sword?1.17:1.06, length=betta?1.03:sword?.80:.66;
  const rows=12,cols=32, positions=[],uv=[],index=[];
  for(let face=0;face<2;face++) for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++) {
    const t=y/rows,u=2*x/cols-1,a=u*angles;
    const outline=betta?1+.07*Math.sin(8*a)+.025*Math.sin(15*a):.86+.14*Math.cos(a*2);
    const r=length*t*outline;
    const wave=(betta?.052:.025)*Math.sin(t*Math.PI)*Math.cos(u*Math.PI*1.5);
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
    const blend=THREE.MathUtils.clamp(t*.72+.16*Math.sin(v*Math.PI*5)*t,0,.92);
    shade.copy(base).lerp(end,blend);
    batch.colors[first+i*3]=shade.r;batch.colors[first+i*3+1]=shade.g;batch.colors[first+i*3+2]=shade.b;
  }
}
export function addFishFins(body,tail,code,color) {
  const betta=code==='betta',sword=code==='swordfish';
  const edge=betta?'#df92b1':sword?'#a1b5bf':'#9eb7bc';
  const tint=betta?'#6799aa':color;
  addColoredFin(tail,code,[.03,0,0],[1,1,1],tint,edge);
  const half=betta?1.20:sword?1.17:1.06,length=betta?1.03:sword?.80:.66;
  for(let i=0;i<9;i++) {
    const a=-half+i*2*half/8,pts=[];
    for(let k=1;k<=7;k++) {
      const t=k/7,r=length*t*(betta?1+.07*Math.sin(8*a)+.025*Math.sin(15*a):.86+.14*Math.cos(a*2));
      pts.push([-r*Math.cos(a),r*Math.sin(a),.018+(betta?.052:.025)*Math.sin(t*Math.PI)*Math.cos((a/half)*Math.PI*1.5)]);
    }
    tail.path(pts,betta?.008:.006,betta?'#785a80':'#66838d');
  }
  // Smaller dorsal, ventral and side fins follow the curved torso.
  addColoredFin(body,code,[-.02,1.08,0],[sword?.65:.42,sword?.65:.42,.8],tint,edge,[0,0,-Math.PI/2]);
  addColoredFin(body,code,[.04,.70,0],[betta?.62:.30,betta?.62:.30,.8],tint,edge,[0,0,Math.PI/2]);
  for(const side of [-1,1])
    addColoredFin(body,code,[.16,.78,side*.21],[betta?.40:.23,betta?.40:.23,.75],tint,edge,[side*.65,0,Math.PI*.27]);
}

const turtleCache={};
function turtleShell() {
  if(turtleCache.shell)return turtleCache.shell;
  const p=[],idx=[],n=40,m=18;
  for(let y=0;y<=m;y++)for(let x=0;x<=n;x++){
    const a=x/n*Math.PI*2,t=y/m*Math.PI*.5,r=Math.sin(t);
    p.push(.69*r*Math.cos(a),.38+.43*Math.cos(t),.52*r*Math.sin(a));
  }
  for(let y=0;y<m;y++)for(let x=0;x<n;x++){
    const a=y*(n+1)+x,b=a+n+1;idx.push(a,a+1,b,a+1,b+1,b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return turtleCache.shell=g;
}
function flipper() {
  if(turtleCache.flipper)return turtleCache.flipper;
  const p=[],idx=[],n=14,m=8,plane=(n+1)*(m+1);
  for(let face=0;face<2;face++)for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const t=i/n,u=j/m*2-1,width=(.08+.17*Math.sin(Math.PI*Math.pow(t,.72)))*(1-.7*t);
    p.push(-.18*t+u*width,.015*Math.sin(t*Math.PI)+(face?-.025:.025)*(1-t),.58*t);
  }
  for(let face=0;face<2;face++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=face*plane+i*(m+1)+j,b=a+m+1;
    if(face)idx.push(a,a+1,b,a+1,b+1,b);else idx.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return turtleCache.flipper=g;
}
function shellPoint(x,z) {
  const r=Math.min(.98,Math.sqrt((x/.69)**2+(z/.52)**2));
  return [x,.39+.43*Math.sqrt(1-r*r),z];
}
export function addTurtleShellAndFlippers(body,part) {
  body.add(turtleShell(),[0,0,0],[1,1,1],'#8a795a');
  // Interlocking, curved shell plates follow the domed carapace.
  for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++) {
    const cx=col*.27,cz=row*.17;
    if((cx/.69)**2+(cz/.52)**2>.78)continue;
    const pts=[];
    for(let k=0;k<=6;k++){
      const a=k*Math.PI/3,x=cx+.145*Math.cos(a),z=cz+.10*Math.sin(a);
      pts.push(shellPoint(x,z));
    }
    body.path(pts,.012,'#594e3d');
    const p=shellPoint(cx,cz);body.ball([p[0],p[1]+.007,p[2]],[.085,.018,.06],'#a49470');
  }
  for(const side of [-1,1]) for(const x of [-.40,.36]) {
    const b=part('wing',side,[x,.24,side*.34]);
    b.add(flipper(),[0,0,0],[x>0?1.05:.82,1,side*(x>0?1.12:.8)],'#7d8662');
    for(let k=0;k<4;k++) {
      const z=side*(.14+k*.09);
      b.path([[-.08,.025,z],[0,.035,z+side*.03],[.08,.018,z]],.008,'#606f52');
    }
  }
}

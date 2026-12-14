import * as THREE from 'three';
const touchDetail=typeof globalThis.matchMedia==='function' && globalThis.matchMedia('(pointer: coarse)').matches;

// Parametric face sculpture: one continuous, smoothly shaded skin surface.
// The deformations define cheekbones, sockets, nose, lips and a tapered jaw;
// the caller adds the particular person's hair and other identifying details.
export function addSculptedFace(batch, width, height, colour, options={}) {
  const g=new THREE.SphereGeometry(1,touchDetail?48:72,touchDetail?36:56);
  const a=g.attributes.position, side=options.sideColour?new THREE.Color(options.sideColour):null;
  const beard=options.beardColour?new THREE.Color(options.beardColour):null;
  const base=new THREE.Color(colour),tone=new THREE.Color(),first=Array.isArray(batch.colors)?batch.colors.length:0;
  const gaussian=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2)-(((y-cy)/sy)**2));
  function facialRelief(x,y){
    let relief=(beard?.12:.102)*gaussian(x,y,0,1.32,.10,.25)
      +(beard?.13:.127)*gaussian(x,y,0,1.13,.09,.085);
    relief+=.024*gaussian(x,y,0,.97,.21,.07)+.025*gaussian(x,y,0,.78,.25,.10);
    // Bridge, nostril wings and the transition into the upper lip remain part
    // of the skin surface instead of appearing as separate attached balls.
    relief+=.020*gaussian(x,y,0,1.27,.075,.19);
    relief-=.009*gaussian(x,y,0,1.045,.035,.055);
    relief+=.014*gaussian(x,y,0,1.005,.16,.035);
    for(const sign of [-1,1]) {
      relief-=.045*gaussian(x,y,sign*.235,1.43,.14,.085);
      relief+=.023*gaussian(x,y,sign*.26,1.20,.17,.15);
      relief+=.022*gaussian(x,y,sign*.235,1.54,.16,.075);
      relief+=(beard?.045:.024)*gaussian(x,y,sign*.075,1.105,.05,.045);
      // Taper the edges of the orbit into the cheek and brow rather than
      // leaving a circular depression around the separately modelled eyes.
      relief+=.010*gaussian(x,y,sign*.235,1.48,.15,.045);
      relief+=.008*gaussian(x,y,sign*.235,1.37,.13,.040);
      relief+=.009*gaussian(x,y,sign*.31,1.25,.12,.13);
      if(beard) relief-=.035*gaussian(x,y,sign*.10,1.07,.035,.028);
    }
    if(beard)for(const sign of [-1,1]){
      relief+=.038*gaussian(x,y,sign*.325,1.20,.135,.143);
      relief-=.029*gaussian(x,y,sign*.298,.99,.047,.058);
    }
    return relief;
  }
  function frontDepth(x,y){
    let uy=(y-1.23)/height;
    if(beard&&uy<-.76)uy=-.76+(uy+.76)/.9;
    const taper=1-(beard?.15:.16)*Math.max(0,-uy);
    const uz=Math.sqrt(Math.max(0,1-(x/(width*taper))**2-uy*uy));
    return .015+.405*uz+uz**1.2*facialRelief(x,y);
  }
  for(let i=0;i<a.count;i++) {
    const ux=a.getX(i),uy=a.getY(i),uz=a.getZ(i);
    const taper=beard?1-.15*Math.max(0,-uy):1-.16*Math.max(0,-uy);
    const x=ux*width*taper;
    // A broader lower jaw and a gently flattened chin avoid an egg-shaped
    // silhouette while keeping the eyes and mouth at their original height.
    const facialY=beard && uy<-.76 ? -.76+(uy+.76)*.90 : uy;
    const y=1.23+facialY*height;
    let z=uz*.405+.015;
    const front=Math.pow(Math.max(0,uz),1.2);
    if(front>0)z+=front*facialRelief(x,y);
    a.setXYZ(i,x,y,z);
  }
  a.needsUpdate=true;g.computeVertexNormals();
  const ix=g.index,p=g.attributes.position;batch.add(g,[0,0,0],[1,1,1],colour);
  if(Array.isArray(batch.colors)) for(let i=0;i<ix.count;i++) {
    const v=ix.getX(i), x=p.getX(v), y=p.getY(v), z=p.getZ(v);
    tone.copy(base);
    if(side) tone.lerp(side,THREE.MathUtils.smoothstep(x,-.025,.105));
    if(beard && z>-.05) {
      // Short beard follows the jawline and blends into the skin rather than
      // becoming a second, disconnected chin-shaped volume.
      const edge=.67+.32*Math.min(1,Math.abs(x)/(width*.9));
      const jaw=1-THREE.MathUtils.smoothstep(y,edge-.11,edge+.045);
      const sideFade=THREE.MathUtils.smoothstep(Math.abs(x),width*.24,width*.85);
      const stubble=.93*jaw+.07*sideFade*jaw;
      tone.lerp(beard,Math.min(.96,stubble));
    }
    // Soft, neutral tonal variation follows the facial anatomy.  It is baked
    // into the same mesh and retains a monochrome portrait's original palette.
    if(z>.08) {
      // Occlusion is painted once onto the surface. The brow, nostrils and
      // philtrum stay readable in the diffuse, green light under the trees.
      const shadow=gaussian(x,y,0,1.067,.123,.038)*.49+gaussian(x,y,0,.832,.181,.036)*.22;
      let light=-shadow+.018*gaussian(x,y,0,1.30,.09,.25)
        +.014*gaussian(x,y,0,.78,.24,.12);
      for(const sign of [-1,1]) {
        light+=.016*gaussian(x,y,sign*.29,1.22,.15,.14);
        light-=.43*gaussian(x,y,sign*.235,1.437,.148,.084);
        light-=.28*gaussian(x,y,sign*.109,1.221,.055,.169);
        light-=.20*gaussian(x,y,sign*.354,.946,.118,.106);
        light+=.124*gaussian(x,y,sign*.287,1.259,.124,.114);
        light-=.012*gaussian(x,y,sign*.17,.99,.10,.07);
      }
      tone.multiplyScalar(Math.max(.18,1+light));
    }
    const j=first+i*3;
    batch.colors[j]=tone.r;batch.colors[j+1]=tone.g;batch.colors[j+2]=tone.b;
  }
  g.dispose();
  if(beard) addShortSculptedHair(batch,width,height);
  return frontDepth;
}

// Swept cap and tapered 3D locks cover the crown as a single continuous
// sculpture. This is limited to the short-bearded reference portrait.
function addShortSculptedHair(batch,width,height) {
  const p=[],idx=[],rows=24,cols=64;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
    const phi=i/cols*Math.PI*2,theta=(j/rows)*(.81+.32*Math.abs(Math.cos(phi)));
    const ripple=.009*Math.sin(phi*15+theta*9)*Math.sin(theta*2);
    p.push(-Math.cos(phi)*Math.sin(theta)*width*1.075,
      1.23+Math.cos(theta)*height*1.055+ripple,
      Math.sin(phi)*Math.sin(theta)*.435-.015);
    if(i<cols&&j<rows) {
      const a=j*(cols+1)+i,c=a+cols+1;
      idx.push(a,c,a+1,a+1,c,c+1);
    }
  }
  const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  cap.setIndex(idx);cap.computeVertexNormals();batch.add(cap,[0,0,0],[1,1,1],'#383637');cap.dispose();
  let seed=5319;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const strands=[];
  for(let i=0;i<(touchDetail?260:520);i++) {
    const phi=.12+random()*(Math.PI-.24), t0=.55+random()*.47, t1=Math.max(.08,t0-(.18+random()*.28));
    const v=[];
    for(let s=0;s<=5;s++) {
      const u=s/5,theta=THREE.MathUtils.lerp(t0,t1,u),sweep=phi-.19*u;
      const r=1.083+.012*Math.sin(u*Math.PI),x=-Math.cos(sweep)*Math.sin(theta)*width*r,
        y=1.23+Math.cos(theta)*height*1.060+.008,z=Math.sin(sweep)*Math.sin(theta)*.445-.015;
      const w=(.0015+random()*.0015)*(1-u*.8);v.push([x-w,y,z],[x+w,y,z]);
    }
    for(let s=0;s<5;s++)strands.push(...v[s*2],...v[s*2+1],...v[s*2+2],...v[s*2+1],...v[s*2+3],...v[s*2+2]);
  }
  const locks=new THREE.BufferGeometry();locks.setAttribute('position',new THREE.Float32BufferAttribute(strands,3));
  locks.computeVertexNormals();batch.add(locks,[0,0,0],[1,1,1],'#79716d');locks.dispose();
  // Short fibres follow the actual chin surface and don't form a second jaw.
  const beard=[];
  for(let i=0;i<(touchDetail?240:440);i++) {
    const y=.49+random()*.38,x=(random()-.5)*width*1.4;
    const uy=(y-1.23)/height,taper=1-.15*Math.max(0,-uy),ux=x/(width*taper);
    const h=1-ux*ux-uy*uy;if(h<.025)continue;
    const z=.015+.405*Math.sqrt(h)+.008;
    const length=.014+random()*.025,w=.0015+random()*.001;
    beard.push(x-w,y,z,x+w,y,z,x+.003,y-length,z-.004);
  }
  const stubble=new THREE.BufferGeometry();stubble.setAttribute('position',new THREE.Float32BufferAttribute(beard,3));
  stubble.computeVertexNormals();batch.add(stubble,[0,0,0],[1,1,1],'#5d5653');stubble.dispose();
}

// Closed, smoothly blended portrait volumes retain the original subject's
// per-tattoo proportions. Cavities are cut into the same surface as the bone.
export function addOrganicPortrait(batch, shapes, cavities, colour, options={}) {
  // Only sculpt facial anatomy when the caller supplies a head and a narrow
  // projecting nose.  A moon, a mask or an abstract motif can use the same
  // mesher and must never acquire facial features by accident.
  const head=shapes[0];
  const face=shapes.length>=2 && Math.abs(shapes[1][0]-head[0])<head[3]*.15 &&
    shapes[1][3]<head[3]*.32 && shapes[1][2]>head[2]+head[5]*.55;
  const skull=!face && cavities.length>=2 && shapes.length>=3;
  const volumes=shapes.map(a=>a.slice());
  const cuts=cavities.map(a=>a.slice());
  const [cx,cy,cz,rx,ry,rz]=head;
  if(face) {
    // All secondary volumes overlap the head: brow, cheekbone and jaw are
    // sculpted as one continuous surface instead of separate facial balls.
    for(const side of [-1,1]) {
      volumes.push([cx+side*rx*.50,cy+ry*.015,cz+rz*.68,rx*.32,ry*.22,rz*.31]);
      volumes.push([cx+side*rx*.40,cy+ry*.36,cz+rz*.71,rx*.30,ry*.105,rz*.25]);
      volumes.push([cx+side*rx*.44,cy-ry*.43,cz+rz*.53,rx*.26,ry*.27,rz*.29]);
      // Eye sockets are gently recessed around the existing independent eyes.
      cuts.push([cx+side*rx*.41,cy+ry*.27,cz+rz*.94,rx*.245,ry*.105,rz*.21]);
      // Soft alar wings join the nose bridge to the cheeks.
      volumes.push([cx+side*rx*.105,cy-ry*.135,cz+rz*.96,rx*.085,ry*.075,rz*.105]);
    }
    volumes.push([cx,cy-ry*.52,cz+rz*.58,rx*.39,ry*.19,rz*.25]);
  } else if(skull) {
    // Integrated orbital rims and cheek arches give the skull a structured
    // bony silhouette while leaving its original dark sockets unobstructed.
    for(const side of [-1,1]) {
      volumes.push([cx+side*rx*.45,cy+ry*.04,cz+rz*.71,rx*.27,ry*.105,rz*.22]);
      volumes.push([cx+side*rx*.63,cy-ry*.38,cz+rz*.50,rx*.20,ry*.20,rz*.27]);
    }
  }
  // A denser scalar field preserves these anatomical transitions, while the
  // coarse-pointer version keeps the mobile geometry smaller.
  const detailed=face||skull;
  const nx=detailed?(touchDetail?25:32):(touchDetail?19:25),
    ny=detailed?(touchDetail?30:39):(touchDetail?22:29),
    nz=detailed?(touchDetail?22:28):(touchDetail?16:21), margin=.12;
  const low=axis=>Math.min(...volumes.map(shape=>shape[axis]-shape[axis+3]))-margin;
  const high=axis=>Math.max(...volumes.map(shape=>shape[axis]+shape[axis+3]))+margin;
  const x0=low(0),y0=low(1),z0=low(2),dx=(high(0)-x0)/nx,dy=(high(1)-y0)/ny,dz=(high(2)-z0)/nz;
  const sx=nx+1, sy=ny+1, sz=nz+1;
  const index=(x,y,z)=>(z*sy+y)*sx+x;
  const values=new Float32Array(sx*sy*sz);
  const ellipsoid=(x,y,z,a)=>{
    const v=(y-a[1])/a[4];
    // Taper the lower half of human faces toward the jaw while keeping the
    // original crown and the caller's individual proportions.
    const taper=face && a===volumes[0] ? 1-.16*Math.max(0,Math.min(1,-v)) : 1;
    const u=(x-a[0])/(a[3]*taper), w=(z-a[2])/a[5];
    return (Math.hypot(u,v,w)-1)*Math.min(a[3],a[4],a[5]);
  };
  function field(x,y,z){
    let d=1e3;
    for(const a of volumes){
      const next=ellipsoid(x,y,z,a), k=.12, h=Math.max(k-Math.abs(d-next),0)/k;
      d=Math.min(d,next)-h*h*k*.25;
    }
    for(const cavity of cuts) {
      // Smooth subtraction rounds the transition from socket to cheek/brow.
      const cut=-ellipsoid(x,y,z,cavity), k=(face||skull)? .035 : 0;
      const h=k ? Math.max(k-Math.abs(d-cut),0)/k : 0;
      d=Math.max(d,cut)+h*h*k*.25;
    }
    return d;
  }
  for(let z=0;z<sz;z++) for(let y=0;y<sy;y++) for(let x=0;x<sx;x++)
    values[index(x,y,z)]=field(x0+x*dx,y0+y*dy,z0+z*dz);
  const offsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
  // A contour edge is shared by adjacent tetrahedra, often six times over.
  // Interpolate it once and retain the smooth normal across the whole seam.
  const positions=[],normals=[],triangles=[],edges=new Map();
  function vertex(x,y,z){
    const xm=Math.max(0,x-1),xp=Math.min(nx,x+1),ym=Math.max(0,y-1),yp=Math.min(ny,y+1),zm=Math.max(0,z-1),zp=Math.min(nz,z+1);
    const n=new THREE.Vector3((values[index(xp,y,z)]-values[index(xm,y,z)])/(Math.max(1,xp-xm)*dx),
      (values[index(x,yp,z)]-values[index(x,ym,z)])/(Math.max(1,yp-ym)*dy),
      (values[index(x,y,zp)]-values[index(x,y,zm)])/(Math.max(1,zp-zm)*dz)).normalize();
    const id=index(x,y,z);
    return {p:new THREE.Vector3(x0+x*dx,y0+y*dy,z0+z*dz),n,d:values[id],id};
  }
  function crossing(a,b){
    const key=Math.min(a.id,b.id)*values.length+Math.max(a.id,b.id);
    let v=edges.get(key);
    if(!v){
      const t=a.d/(a.d-b.d);
      const p=a.p.clone().lerp(b.p,t),n=a.n.clone().lerp(b.n,t).normalize();
      v={p,n,id:positions.length/3};
      positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
      edges.set(key,v);
    }
    return v;
  }
  function triangle(a,b,c){
    const face=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if(face.dot(a.n)<0) [b,c]=[c,b];
    triangles.push(a.id,b.id,c.id);
  }
  for(let z=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++){
    const d=offsets.map(([a,b,c])=>values[index(x+a,y+b,z+c)]);
    if(d.every(q=>q>=0)||d.every(q=>q<0)) continue;
    const v=offsets.map(([a,b,c])=>vertex(x+a,y+b,z+c));
    for(const ids of tetra){
      const inside=ids.filter(i=>d[i]<0),outside=ids.filter(i=>d[i]>=0);
      if(!inside.length||inside.length===4) continue;
      if(inside.length===1) triangle(...outside.map(i=>crossing(v[inside[0]],v[i])));
      else if(inside.length===3){const q=inside.map(i=>crossing(v[outside[0]],v[i]));triangle(q[0],q[2],q[1]);}
      else {
        const a=crossing(v[inside[0]],v[outside[0]]),b=crossing(v[inside[0]],v[outside[1]]),
          c=crossing(v[inside[1]],v[outside[0]]),e=crossing(v[inside[1]],v[outside[1]]);
        triangle(a,b,c);triangle(b,e,c);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setIndex(triangles);
  geometry.userData.constantTint=!options.sideColour;
  geometry.computeBoundingSphere();
  const first=batch.colors?.length||0;
  batch.add(geometry,[0,0,0],[1,1,1],colour);
  if(options.sideColour && Array.isArray(batch.colors)) {
    const base=new THREE.Color(colour), side=new THREE.Color(options.sideColour), shade=new THREE.Color();
    for(let i=0;i<triangles.length*3;i+=3){
      const x=positions[triangles[i/3]*3], t=Math.max(0,Math.min(1,(x+.025)/.13));
      shade.copy(base).lerp(side,t*t*(3-2*t));
      batch.colors[first+i]=shade.r;batch.colors[first+i+1]=shade.g;batch.colors[first+i+2]=shade.b;
    }
  }
  geometry.dispose();
}

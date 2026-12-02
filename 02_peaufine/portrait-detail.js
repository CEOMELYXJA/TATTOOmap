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
  for(let i=0;i<a.count;i++) {
    const ux=a.getX(i),uy=a.getY(i),uz=a.getZ(i);
    const taper=1-.16*Math.max(0,-uy),x=ux*width*taper,y=1.23+uy*height;
    let z=uz*.405+.015;
    const front=Math.pow(Math.max(0,uz),1.2);
    if(front>0) {
      let relief=.09*gaussian(x,y,0,1.32,.105,.27)+.105*gaussian(x,y,0,1.115,.105,.09);
      relief+=.024*gaussian(x,y,0,.97,.21,.07)+.025*gaussian(x,y,0,.78,.25,.10);
      for(const sign of [-1,1]) {
        relief-=.045*gaussian(x,y,sign*.235,1.43,.14,.085);
        relief+=.023*gaussian(x,y,sign*.26,1.20,.17,.15);
        relief+=.022*gaussian(x,y,sign*.235,1.54,.16,.075);
        relief+=.024*gaussian(x,y,sign*.070,1.105,.060,.055);
      }
      z+=front*relief;
    }
    a.setXYZ(i,x,y,z);
  }
  a.needsUpdate=true;g.computeVertexNormals();
  const ix=g.index,p=g.attributes.position;batch.add(g,[0,0,0],[1,1,1],colour);
  if((side || beard) && Array.isArray(batch.colors)) for(let i=0;i<ix.count;i++) {
    const v=ix.getX(i), x=p.getX(v), y=p.getY(v), z=p.getZ(v);
    tone.copy(base);
    if(side) tone.lerp(side,THREE.MathUtils.smoothstep(x,-.025,.105));
    if(beard && z>-.05) {
      // Short beard follows the jawline and blends into the skin rather than
      // becoming a second, disconnected chin-shaped volume.
      const edge=.67+.32*Math.min(1,Math.abs(x)/(width*.9));
      const jaw=1-THREE.MathUtils.smoothstep(y,edge-.11,edge+.045);
      const sideFade=THREE.MathUtils.smoothstep(Math.abs(x),width*.24,width*.85);
      const stubble=.70*jaw+.10*sideFade*jaw;
      tone.lerp(beard,Math.min(.80,stubble));
    }
    const j=first+i*3;
    batch.colors[j]=tone.r;batch.colors[j+1]=tone.g;batch.colors[j+2]=tone.b;
  }
  g.dispose();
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
  const positions=[],normals=[];
  function vertex(x,y,z){
    const xm=Math.max(0,x-1),xp=Math.min(nx,x+1),ym=Math.max(0,y-1),yp=Math.min(ny,y+1),zm=Math.max(0,z-1),zp=Math.min(nz,z+1);
    const n=new THREE.Vector3((values[index(xp,y,z)]-values[index(xm,y,z)])/(Math.max(1,xp-xm)*dx),
      (values[index(x,yp,z)]-values[index(x,ym,z)])/(Math.max(1,yp-ym)*dy),
      (values[index(x,y,zp)]-values[index(x,y,zm)])/(Math.max(1,zp-zm)*dz)).normalize();
    return {p:new THREE.Vector3(x0+x*dx,y0+y*dy,z0+z*dz),n,d:values[index(x,y,z)]};
  }
  function crossing(a,b){const t=a.d/(a.d-b.d);return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()};}
  function triangle(a,b,c){
    const face=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if(face.dot(a.n)<0) [b,c]=[c,b];
    for(const v of [a,b,c]) {positions.push(v.p.x,v.p.y,v.p.z);normals.push(v.n.x,v.n.y,v.n.z);}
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
  geometry.computeBoundingSphere();
  const first=batch.colors?.length||0;
  batch.add(geometry,[0,0,0],[1,1,1],colour);
  if(options.sideColour && Array.isArray(batch.colors)) {
    const base=new THREE.Color(colour), side=new THREE.Color(options.sideColour), shade=new THREE.Color();
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i], t=Math.max(0,Math.min(1,(x+.025)/.13));
      shade.copy(base).lerp(side,t*t*(3-2*t));
      batch.colors[first+i]=shade.r;batch.colors[first+i+1]=shade.g;batch.colors[first+i+2]=shade.b;
    }
  }
  geometry.dispose();
}

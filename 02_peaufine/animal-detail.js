import * as THREE from 'three';
const touchDetail=typeof globalThis.matchMedia==='function' && globalThis.matchMedia('(pointer: coarse)').matches;

// Small details are baked into the existing body / articulated part batches.
// They add no new draw calls and are never a substitute for the original photo.
const bead = new THREE.SphereGeometry(1, 10, 7);
const black = '#25272a', pearl = '#fff7e5';
const unit = [1,1,1], origin = [0,0,0];

// A shallow double-sided shell, curved along its length and across the shaft.
// Each feather is actual geometry baked into its existing animated wing batch.
function makeFeather() {
  const p=[],indices=[],rows=8,columns=4;
  for(let face=0;face<2;face++) for(let y=0;y<=rows;y++) {
    const t=y/rows, width=Math.pow(Math.sin(Math.PI*t),.72)*(1-.32*t);
    for(let x=0;x<=columns;x++) {
      const u=2*x/columns-1;
      p.push(u*width, .12*Math.sin(Math.PI*t)*(1-u*u)+(face?-.012:.012), t+.045*Math.sin(Math.PI*t));
    }
  }
  const count=(rows+1)*(columns+1);
  for(let face=0;face<2;face++) for(let y=0;y<rows;y++) for(let x=0;x<columns;x++) {
    const a=face*count+y*(columns+1)+x,b=a+columns+1;
    if(face) indices.push(a,a+1,b,a+1,b+1,b); else indices.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const featherGeometry=makeFeather();

// A bounded implicit surface blends the torso, shoulder and head into a
// single continuous skin. Leg pivots and facial features remain separate so
// their existing animations and the particular tattoo's details are kept.
const organicBodies = new Map();
function organicGeometry(kind) {
  if(organicBodies.has(kind)) return organicBodies.get(kind);
  const shapes=kind==='limb-front' ? [
    [0,0,0,.225,.43,.19],[.005,-.31,0,.155,.34,.15],
    [.015,-.60,0,.125,.27,.125],[-.01,-.83,0,.105,.21,.11],
    [.07,-.99,0,.19,.115,.13],[.22,-.99,-.092,.075,.075,.038],
    [.23,-.99,-.031,.080,.077,.038],[.23,-.99,.031,.080,.077,.038],
    [.22,-.99,.092,.075,.075,.038]
  ] : kind==='limb-back' ? [
    [0,0,0,.225,.43,.19],[-.095,-.30,0,.16,.35,.15],
    [-.17,-.56,0,.13,.26,.125],[-.09,-.80,0,.11,.23,.11],
    [.07,-.99,0,.19,.115,.13],[.22,-.99,-.092,.075,.075,.038],
    [.23,-.99,-.031,.080,.077,.038],[.23,-.99,.031,.080,.077,.038],
    [.22,-.99,.092,.075,.075,.038]
  ] : kind==='bird' || kind==='raptor' || kind==='dragon' || kind==='owl' ? [
    [0,1.62,0,.32,.36,.68],[0,1.78,.50,kind==='owl'?.42:.28,kind==='owl'?.38:.29,.32]
  ] : kind==='butterfly' ? [
    [0,1.34,.03,.084,.37,.11],[0,1.72,.06,.105,.105,.105]
  ] : kind==='turtle' ? [
    [0,.44,0,.71,.45,.53],[.56,.43,0,.25,.17,.19],[.69,.43,0,.25,.15,.19]
  ] : kind==='seahorse' ? [
    [.06,.83,0,.24,.29,.16],[-.01,1.04,0,.14,.24,.13],[-.04,1.25,0,.12,.18,.12],[.035,1.43,0,.14,.15,.12],[.20,1.51,0,.16,.12,.11]
  ] : kind==='jellyfish' ? [
    [0,1.75,0,.73,.36,.65],[0,1.61,0,.66,.14,.57]
  ] : kind==='elk' ? [
    [-.13,1.15,0,.83,.48,.36],[.52,1.50,0,.35,.57,.31],[.74,1.98,0,.34,.30,.27],[1.02,1.84,0,.30,.17,.22]
  ] : kind==='anubis' ? [
    [0,1.56,0,.42,.53,.33],[0,1.34,.42,.19,.15,.34]
  ] : kind==='lioness' ? [
    [0,1.26,0,.66,.73,.44],[-.19,.98,.40,.25,.20,.17],[.19,.98,.40,.25,.20,.17]
  ] : kind==='scorpion' ? [
    [0,.48,.42,.33,.17,.17],[0,.48,.25,.305,.17,.17],[0,.48,.08,.28,.17,.17],
    [0,.48,-.09,.255,.17,.17],[0,.48,-.26,.23,.17,.17],[0,.48,-.43,.205,.17,.17],[0,.52,.57,.26,.16,.25]
  ] : kind==='gorilla' ? [
    [-.18,1.25,0,.63,.79,.49],[.16,1.88,0,.57,.56,.62],[.53,2.18,0,.42,.48,.415]
  ] : kind==='bear' ? [
    [0,.66,0,.40,.48,.28],[0,1.29,.035,.46,.40,.315]
  ] : kind==='frog' ? [
    [0,.68,0,.58,.31,.73],[0,.79,.51,.62,.25,.39]
  ] : kind==='octopus' ? [
    [0,1.72,0,.48,.62,.39],[0,1.22,.03,.50,.30,.43]
  ] : kind==='fish' || kind==='betta' || kind==='anglerfish' || kind==='swordfish' ? [
    [.04,.85,0,kind==='swordfish'?.87:kind==='anglerfish'?.65:.61,kind==='anglerfish'?.44:kind==='swordfish'?.22:.30,.245],
    [.41,.89,0,.32,.78*(kind==='anglerfish'?.44:.31),.22]
  ] : kind==='tiger-grey' ? [
    [-.27,1.42,0,1.05,.58,.45],[.48,1.49,0,.60,.70,.49],[.91,1.98,0,.48,.53,.49]
  ] : kind==='mane' ? [
    [.46,1.88,0,.47,.69,.76],[.62,1.93,0,.32,.57,.73],
    [.45,1.45,0,.38,.41,.65],[.25,1.77,0,.28,.49,.61],
    [.52,1.51,-.51,.31,.38,.23],[.52,1.51,.51,.31,.38,.23]
  ] : kind==='dog' || kind==='pug' ? [
    // Ribcage, tucked abdomen and rounded haunch give the back and chest
    // their own anatomical profiles while remaining one continuous skin.
    [-.38,1.29,0,.49,.43,.37],[.17,1.32,0,.62,.51,.41],
    [.44,1.35,0,.39,.49,.38],[.42,1.46,0,.48,.48,.40],[.67,1.82,0,.44,.45,.39],
    // The muzzle and lower jaw merge into the skull instead of reading
    // as separate spheres. Pugs retain a shorter muzzle than other dogs.
    [kind==='pug'?.92:1.01,1.74,0,kind==='pug'?.18:.32,.19,.245],
    [kind==='pug'?.91:1.01,1.64,0,kind==='pug'?.19:.28,.15,.22]
  ] : kind==='cat' ? [
    [-.47,1.34,0,.54,.43,.37],[.10,1.31,0,.70,.47,.39],
    [.47,1.46,0,.49,.51,.41],[.52,1.53,0,.53,.49,.42],[.91,1.99,0,.43,.43,.42],
    [1.16,1.90,-.125,.15,.13,.15],[1.16,1.90,.125,.15,.13,.15],
    [1.18,1.90,0,.15,.13,.19],[1.12,1.80,0,.19,.12,.19]
  ] : kind==='lion' || kind==='cub' ? [
    // Big cats have a fuller shoulder and a narrower waist than the small
    // domestic cat. The cub retains a rounder abdomen and softer cheeks.
    [-.48,1.33,0,.52,kind==='cub'?.47:.43,.37],
    [.08,1.30,0,.71,kind==='cub'?.49:.46,.39],
    [.43,1.43,0,.53,.55,.44],[.52,1.53,0,.53,.49,.42],
    [.91,1.99,0,.43,.43,.42],
    [1.13,1.91,-.13,kind==='cub'?.18:.20,.15,.16],
    [1.13,1.91,.13,kind==='cub'?.18:.20,.15,.16],
    [1.18,1.87,0,.15,.13,.16],[1.11,1.78,0,.20,.13,.19]
  ] : [
    [-.06,1.33,0,1.02,.51,.41],[.52,1.53,0,.53,.49,.42],[.91,1.99,0,.43,.43,.42],
    [1.13,1.91,-.13,.20,.15,.16],[1.13,1.91,.13,.20,.15,.16],
    [1.18,1.87,0,.15,.13,.16],[1.11,1.78,0,.20,.13,.19]
  ];
  let bounds=[-1.48,.62,-.70,3.10,2.04,1.40,32,23,17];
  if(kind==='limb-front' || kind==='limb-back') bounds=[-.46,-1.18,-.29,.94,1.70,.58,19,26,14];
  if(kind==='gorilla') bounds=[-1.20,.25,-.80,2.55,2.70,1.60,28,29,18];
  if(kind==='bear') bounds=[-.70,.05,-.55,1.40,1.80,1.10,22,27,18];
  if(kind==='mane') bounds=[-.18,.91,-.99,1.38,1.78,1.98,25,30,30];
  if(kind==='frog') bounds=[-.82,.22,-.90,1.64,1.08,2.0,24,17,29];
  if(kind==='octopus') bounds=[-.70,.82,-.63,1.40,1.80,1.26,24,28,20];
  if(['bird','raptor','dragon','owl'].includes(kind)) bounds=[-.62,1.05,-.90,1.24,1.30,1.90,20,21,30];
  if(kind==='butterfly') bounds=[-.20,.88,-.20,.40,1.05,.47,14,30,16];
  if(kind==='turtle') bounds=[-.88,-.08,-.72,2.05,1.06,1.44,30,17,23];
  if(kind==='seahorse') bounds=[-.43,.35,-.35,1.0,1.50,.70,20,30,15];
  if(kind==='jellyfish') bounds=[-.90,1.28,-.83,1.80,.92,1.66,28,15,26];
  if(kind==='elk') bounds=[-1.16,.56,-.56,2.60,1.90,1.12,34,25,17];
  if(kind==='anubis') bounds=[-.60,.85,-.52,1.20,1.40,1.40,21,24,25];
  if(kind==='lioness') bounds=[-.84,.40,-.62,1.68,1.72,1.30,25,27,20];
  if(kind==='scorpion') bounds=[-.51,.18,-.80,1.02,.64,1.82,19,13,32];
  if(['fish','betta','anglerfish','swordfish'].includes(kind)) bounds=[-1.10,.25,-.43,2.15,1.25,.86,31,19,14];
  let [x0,y0,z0,wx,wy,wz,nx,ny,nz]=bounds;
  // Lower sampling density on touch devices keeps smooth normals and reduces memory.
  if(touchDetail){nx=Math.max(12,Math.round(nx*.76));ny=Math.max(12,Math.round(ny*.76));nz=Math.max(12,Math.round(nz*.76));}
  const dx=wx/nx,dy=wy/ny,dz=wz/nz, sx=nx+1,sy=ny+1,sz=nz+1;
  const values=new Float32Array(sx*sy*sz), index=(x,y,z)=>(z*sy+y)*sx+x;
  const field=(x,y,z)=>{
    let d=1e3;
    for(const [cx,cy,cz,rx,ry,rz] of shapes) {
      const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz;
      const next=(Math.sqrt(a*a+b*b+c*c)-1)*Math.min(rx,ry,rz);
      const k=kind==='seahorse'?.075:kind.startsWith('limb-')?(y<-.88?.025:.09):.19,h=Math.max(k-Math.abs(d-next),0)/k;
      d=Math.min(d,next)-h*h*k*.25;
    }
    return d;
  };
  for(let z=0;z<sz;z++) for(let y=0;y<sy;y++) for(let x=0;x<sx;x++)
    values[index(x,y,z)]=field(x0+x*dx,y0+y*dy,z0+z*dz);
  const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
  const offsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const position=[],normal=[];
  const vertex=(x,y,z)=>{
    const xm=Math.max(0,x-1),xp=Math.min(nx,x+1),ym=Math.max(0,y-1),yp=Math.min(ny,y+1),zm=Math.max(0,z-1),zp=Math.min(nz,z+1);
    const n=new THREE.Vector3((values[index(xp,y,z)]-values[index(xm,y,z)])/(Math.max(1,xp-xm)*dx),
      (values[index(x,yp,z)]-values[index(x,ym,z)])/(Math.max(1,yp-ym)*dy),
      (values[index(x,y,zp)]-values[index(x,y,zm)])/(Math.max(1,zp-zm)*dz)).normalize();
    return {p:new THREE.Vector3(x0+x*dx,y0+y*dy,z0+z*dz),n,d:values[index(x,y,z)]};
  };
  const crossing=(a,b)=>{const t=a.d/(a.d-b.d);return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()};};
  const triangle=(a,b,c)=>{
    const face=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if(face.dot(a.n)<0) [b,c]=[c,b];
    for(const v of [a,b,c]){position.push(v.p.x,v.p.y,v.p.z);normal.push(v.n.x,v.n.y,v.n.z);}
  };
  for(let z=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) {
    const d=offsets.map(([a,b,c])=>values[index(x+a,y+b,z+c)]);
    if(d.every(q=>q>=0)||d.every(q=>q<0)) continue;
    const v=offsets.map(([a,b,c])=>vertex(x+a,y+b,z+c));
    for(const ids of tetra) {
      const inside=ids.filter(i=>d[i]<0), outside=ids.filter(i=>d[i]>=0);
      if(!inside.length||inside.length===4) continue;
      if(inside.length===1) triangle(...outside.map(i=>crossing(v[inside[0]],v[i])));
      else if(inside.length===3) {const q=inside.map(i=>crossing(v[outside[0]],v[i]));triangle(q[0],q[2],q[1]);}
      else {
        const a=crossing(v[inside[0]],v[outside[0]]),b=crossing(v[inside[0]],v[outside[1]]),
          c=crossing(v[inside[1]],v[outside[0]]),e=crossing(v[inside[1]],v[outside[1]]);
        triangle(a,b,c);triangle(b,e,c);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  geometry.computeBoundingSphere();organicBodies.set(kind,geometry);return geometry;
}

// Continuous upper leg, ankle and paw, baked into the existing moving part.
// The origin is the original shoulder/hip pivot; static figures can supply an offset.
export function addOrganicLimb(back, color, b, {offset=origin, widthScale=1, footColor=color}={}) {
  const geometry=organicGeometry(back?'limb-back':'limb-front');
  const first=Array.isArray(b.colors)?b.colors.length:0;
  b.add(geometry,offset,[widthScale,1,widthScale],color);
  if(Array.isArray(b.colors) && footColor!==color) {
    const p=geometry.attributes.position, base=new THREE.Color(color), foot=new THREE.Color(footColor), shade=new THREE.Color();
    for(let i=0;i<p.count;i++) {
      // Blend the paw into the leg, without a hard seam or extra mesh.
      const blend=1-THREE.MathUtils.smoothstep(p.getY(i),-.99,-.75);
      shade.copy(base).lerp(foot,blend);
      const j=first+i*3;b.colors[j]=shade.r;b.colors[j+1]=shade.g;b.colors[j+2]=shade.b;
    }
  }
  // Short hairs follow the true curved skin and share the original animated
  // limb batch. The compact budget applies to each independently moving paw.
  const surface=coatSurface(geometry),p=geometry.attributes.position,n=geometry.attributes.normal;
  if(!surface.total)return;
  const rnd=random(hash(`${back}:${color}:${widthScale}`)),positions=[],indices=[];
  const count=touchDetail?20:34;
  for(let attempt=0,accepted=0;attempt<count*6&&accepted<count;attempt++) {
    const target=rnd()*surface.total;let low=0,high=surface.cumulative.length-1;
    while(low<high){const mid=(low+high)>>1;if(surface.cumulative[mid]<target)low=mid+1;else high=mid;}
    const i=surface.triangles[low],root=Math.sqrt(rnd()),v=rnd(),weights=[1-root,root*(1-v),root*v];
    const point=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let k=0;k<3;k++){
      point.addScaledVector(new THREE.Vector3().fromBufferAttribute(p,i+k),weights[k]);
      normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(n,i+k),weights[k]);
    }
    // Do not hide the sculpted toes under hair.
    if(point.y<-.88)continue;
    normal.normalize();accepted++;
    const down=new THREE.Vector3(-.12,-1,.06*(rnd()-.5));down.addScaledVector(normal,-down.dot(normal));
    if(down.lengthSq()<.001)down.set(1,0,0).cross(normal);
    down.normalize().addScaledVector(normal,.18).normalize();
    const side=new THREE.Vector3().crossVectors(down,normal).normalize();
    const length=.035+rnd()*.035,width=.0014+rnd()*.0012,base=positions.length/3;
    for(let row=0;row<=2;row++){
      const t=row/2,centre=point.clone().addScaledVector(down,length*t).addScaledVector(normal,.002*t*t);
      for(let corner=0;corner<3;corner++){
        const a=corner*2*Math.PI/3,r=width*(1-t)+.0001;
        const q=centre.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(normal,Math.sin(a)*r);
        positions.push(q.x,q.y,q.z);
      }
    }
    for(let row=0;row<2;row++)for(let corner=0;corner<3;corner++){
      const a=base+row*3+corner,c=base+row*3+(corner+1)%3;indices.push(a,c,a+3,c,c+3,a+3);
    }
  }
  if(positions.length){
    const hair=new THREE.BufferGeometry();hair.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    hair.setIndex(indices);hair.computeVertexNormals();
    const hairColour=new THREE.Color(color).lerp(new THREE.Color('#e2d2bd'),.12);
    b.add(hair,offset,[widthScale,1,widthScale],hairColour);hair.dispose();
  }
}

// Call in place of the old torso / head spheres in feline and dog builders.
export function addOrganicBody(code,variant,b) {
  const tiger=code==='tiger',cat=code==='cat',dog=code==='dog',pug=code==='pug';
  const greyTiger=tiger&&variant==='blackwork';
  const feathered=['bird','raptor','owl','dragon'].includes(code);
  const wingedInsect=['butterfly','moth','insect'].includes(code);
  const birdColour=variant==='raven'?'#292b30':variant==='hummingbird'?'#6e4f89':
    code==='owl'?'#917654':code==='dragon'?'#506f7e':code==='raptor'?'#755a44':'#5d8495';
  const colour=feathered?birdColour:wingedInsect?'#29282a':
    code==='turtle'?'#668159':code==='seahorse'?'#aa9992':code==='jellyfish'?'#b69fa5':
    code==='elk'?'#726d64':code==='anubis'?'#34383a':code==='lioness'?'#aaa49c':code==='scorpion'?'#393a3b':
    code==='gorilla'?'#44454b':code==='bear'?'#e2a075':code==='frog'?'#7a915a':code==='octopus'?'#96928d':
    code==='anglerfish'?'#545868':code==='betta'?'#60899b':code==='swordfish'?'#60818d':code==='fish'?'#629c97':
    greyTiger?'#817f7c':tiger?'#ce8035':cat?(variant==='black'?'#35323c':
    variant==='sleepy'||variant==='cocotte'?'#898783':'#9d806a'):dog?(variant==='small-dog'?'#ab8365':'#99877e'):
    pug?'#c9af86':code==='lion'&&variant==='crowned'?'#89827c':'#bd965d';
  const kind=greyTiger?'tiger-grey':dog?'dog':pug?'pug':cat?'cat':
    ['lion','cub'].includes(code)?code:wingedInsect?'butterfly':
    ['bird','raptor','dragon','owl','turtle','seahorse','jellyfish','elk','anubis','lioness','scorpion',
      'gorilla','bear','frog','octopus','fish','betta','anglerfish','swordfish'].includes(code)?code:'feline';
  const geometry=organicGeometry(kind), first=Array.isArray(b.colors)?b.colors.length:0;
  b.add(geometry,origin,unit,colour);
  // Preserve the photograph's distinct head/neck colours with a soft, true
  // per-vertex transition over the continuous body rather than a second blob.
  if (!Array.isArray(b.colors)) return;
  const p=geometry.attributes.position, base=new THREE.Color(colour), tint=new THREE.Color(colour), shaded=new THREE.Color();
  if(feathered && code!=='owl') tint.set(variant==='raven'?'#44464a':variant==='hummingbird'?'#ab91bd':
    code==='dragon'?'#93b3ad':code==='raptor'?'#f0e5c8':'#c6d7c4');
  else if(code==='turtle') tint.set('#8f975f');
  else if(code==='elk') tint.set('#464641');
  else if(code==='lioness') tint.set('#c7c2b9');
  else if(code==='cat') tint.set(variant==='black'?'#4a484d':variant==='sleepy'||variant==='cocotte'?'#b1aca5':'#cfb59f');
  else if(dog||pug) tint.set(pug?'#39302e':variant==='small-dog'?'#d5b191':'#e0be98');
  const smooth=(a,z,v)=>{v=Math.max(0,Math.min(1,(v-a)/(z-a)));return v*v*(3-2*v);};
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    let blend=0;
    if(feathered && code!=='owl') blend=smooth(.15,.58,z)*smooth(1.38,1.75,y);
    else if(code==='turtle') blend=smooth(.30,.74,x);
    else if(code==='elk') blend=smooth(.12,.64,x)*smooth(1.10,1.66,y);
    else if(code==='lioness') blend=smooth(.24,.48,z)*(1-smooth(1.08,1.34,y));
    else if(code==='cat') blend=.48*smooth(1.00,1.32,x)*(1-smooth(2.02,2.20,y));
    else if(dog||pug) blend=.70*smooth(.74,1.18,x)*(1-smooth(1.90,2.10,y));
    shaded.copy(base).lerp(tint,blend);
    const furred=tiger||cat||dog||pug||['lion','cub','gorilla','bear','lioness'].includes(code);
    // Low-amplitude tonal variation is baked into the curved skin instead of
    // adding a second, floating surface or obscuring tattoo-specific colours.
    const fleck=furred?Math.sin(x*29+y*19+Math.cos(z*17))*Math.sin(z*31-y*23)*.022:0;
    const variation=.96+.08*smooth(.4,2.1,y)+fleck;
    const j=first+i*3;b.colors[j]=shaded.r*variation;b.colors[j+1]=shaded.g*variation;b.colors[j+2]=shaded.b*variation;
  }
}

function dot(b, p, size, colour) {
  b.add(bead, p, size, colour);
}
function random(seed) {
  let v = seed >>> 0 || 1;
  return () => ((v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function hash(value) {
  let h = 2166136261;
  for (const c of String(value)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Surface-area sampling puts each filament on the actual blended skin instead
// of on an approximated ellipsoid. The lookup is shared by each body kind.
const coatSurfaceCache=new WeakMap();
function coatSurface(geometry) {
  if(coatSurfaceCache.has(geometry)) return coatSurfaceCache.get(geometry);
  const p=geometry.attributes.position, cumulative=[], triangles=[];
  let total=0;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<p.count;i+=3) {
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
    const area=b.sub(a).cross(c.sub(a)).length()*.5;
    if(area<=1e-9) continue;
    total+=area;triangles.push(i);cumulative.push(total);
  }
  const surface={triangles,cumulative,total};coatSurfaceCache.set(geometry,surface);return surface;
}

// Fine, tapered solid hairs grow tangentially from that surface. They are
// baked into the same body batch and move with the original animated model.
function surfaceCoat(b, geometry, shades, seed, count, code) {
  if(touchDetail) count=Math.ceil(count*.7);
  const surface=coatSurface(geometry),p=geometry.attributes.position,n=geometry.attributes.normal;
  if(!surface.total)return;
  const rnd=random(seed),groups=shades.map(()=>({p:[],i:[]}));
  const read=(attr,i)=>new THREE.Vector3().fromBufferAttribute(attr,i);
  let accepted=0;
  for(let attempt=0;attempt<count*8&&accepted<count;attempt++) {
    const target=rnd()*surface.total;let lo=0,hi=surface.cumulative.length-1;
    while(lo<hi){const m=(lo+hi)>>1;if(surface.cumulative[m]<target)lo=m+1;else hi=m;}
    const i=surface.triangles[lo],root=Math.sqrt(rnd()),v=rnd();
    const weights=[1-root,root*(1-v),root*v];
    const point=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let k=0;k<3;k++){
      point.addScaledVector(read(p,i+k),weights[k]);
      normal.addScaledVector(read(n,i+k),weights[k]);
    }
    normal.normalize();
    // Leave bare the face, eyes and feet; the coat follows the body and crown.
    const feline=['tiger','lion','cub','cat'].includes(code),dog=code==='dog'||code==='pug';
    if(feline&&(point.y<1.10 || (point.x>.99 && point.y<2.20)))continue;
    if(dog&&(point.y<1.04 || (point.x>.75&&point.y<1.97)))continue;
    if(code==='gorilla'&&(point.y<.90 || (point.x>.63&&point.y<2.35)))continue;
    if(code==='bear'&&(point.y<.55 || (point.z>.22&&point.y>1.05&&point.y<1.46)))continue;
    if(code==='elk'&&(point.y<.94 || point.x>.72))continue;
    accepted++;
    // Natural growth follows the back and slopes down the flanks. Projecting
    // it to the tangent prevents stray spikes and intersections with the skin.
    const growth=(code==='gorilla'||code==='bear')?new THREE.Vector3(-.25,-.95,0):new THREE.Vector3(-.88,-.27,0);
    growth.addScaledVector(normal,-growth.dot(normal));
    if(growth.lengthSq()<.001){
      const axis=Math.abs(normal.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
      growth.crossVectors(axis,normal);
    }
    growth.normalize().addScaledVector(normal,.22).normalize();
    const across=new THREE.Vector3().crossVectors(growth,normal).normalize();
    const length=(code==='gorilla'?.035:.043)+rnd()*(code==='cat'?.075:.055);
    const width=.0018+rnd()*.0018,bend=(rnd()-.5)*.018;
    const data=groups[Math.floor(rnd()*groups.length)],base=data.p.length/3;
    point.addScaledVector(normal,.0015);
    for(let row=0;row<=3;row++){
      const t=row/3,r=width*(1-t)+.00012;
      const centre=point.clone().addScaledVector(growth,length*t)
        .addScaledVector(normal,.006*t*t).addScaledVector(across,bend*t*t);
      for(let corner=0;corner<3;corner++){
        const a=corner*Math.PI*2/3;
        const q=centre.clone().addScaledVector(across,Math.cos(a)*r).addScaledVector(normal,Math.sin(a)*r);
        data.p.push(q.x,q.y,q.z);
      }
    }
    for(let row=0;row<3;row++)for(let corner=0;corner<3;corner++){
      const a=base+row*3+corner,c=base+row*3+(corner+1)%3;
      data.i.push(a,c,a+3,c,c+3,a+3);
    }
  }
  for(let i=0;i<groups.length;i++){
    const data=groups[i];if(!data.p.length)continue;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));
    geometry.setIndex(data.i);geometry.computeVertexNormals();b.add(geometry,origin,unit,shades[i]);geometry.dispose();
  }
}

// A continuous mane volume with small, curved overlapping locks.  It is
// merged into the feline body batch; the animated legs stay separate.
export function addOrganicMane(b, variant) {
  const monochrome=variant==='crowned';
  const colors=monochrome?['#403d3c','#5a5551','#746b62']:['#633b29','#805035','#a46b43'];
  b.add(organicGeometry('mane'),origin,unit,colors[1]);
  const count=touchDetail?260:410, rnd=random(hash('lion-mane:'+variant));
  const groups=colors.map(()=>({p:[],i:[]}));
  for(let k=0;k<count;k++) {
    const x=.10+rnd()*.78, a=rnd()*Math.PI*2;
    const t=(x-.50)/.55;
    const span=Math.sqrt(Math.max(.12,1-t*t));
    const y=1.83+.68*span*Math.cos(a), z=.77*span*Math.sin(a);
    if(x>.78 && y>1.68 && Math.abs(z)<.32) continue;
    const normal=new THREE.Vector3((x-.5)/(.55*.55),(y-1.83)/(.68*.68),z/(.77*.77)).normalize();
    const p=new THREE.Vector3(x,y,z).addScaledVector(normal,.012);
    const down=new THREE.Vector3(-.22,-.93,Math.sign(z)*.11).addScaledVector(normal,.14).normalize();
    const tangent=new THREE.Vector3().crossVectors(down,normal).normalize();
    const length=.14+rnd()*.18, width=.015+rnd()*.014;
    const data=groups[Math.floor(rnd()*groups.length)], base=data.p.length/3;
    for(let j=0;j<5;j++) {
      const u=j/4, centre=p.clone().addScaledVector(down,length*u).addScaledVector(normal,.025*Math.sin(Math.PI*u));
      const w=width*(1-u)*(.65+.35*Math.sin(Math.PI*u));
      for(const sign of [-1,1]) {const q=centre.clone().addScaledVector(tangent,sign*w);data.p.push(q.x,q.y,q.z);}
    }
    for(let j=0;j<4;j++){const a=base+j*2;data.i.push(a,a+1,a+2,a+1,a+3,a+2,a+2,a+1,a,a+2,a+3,a+1);}
  }
  // Locks around the front outline frame the face when viewed head-on.
  // These are individually curved, tapered solid ribbons in the same batch.
  const frontCount=touchDetail?110:160;
  for(let k=0;k<frontCount;k++) {
    const a=2*Math.PI*k/frontCount, y=1.91+.58*Math.cos(a), z=.69*Math.sin(a);
    if(Math.abs(z)<.35 && y<1.72) continue;
    const data=groups[k%groups.length], base=data.p.length/3;
    const len=.17+rnd()*.13, width=.025+rnd()*.013;
    for(let j=0;j<5;j++) {
      const u=j/4, angle=a+.07*Math.sin(Math.PI*u), spread=width*(1-u);
      const cy=y-len*u, cz=z+Math.sign(z)*.055*u, cx=.95+.035*Math.sin(Math.PI*u);
      for(const sign of [-1,1]) data.p.push(cx,cy+sign*spread*Math.sin(angle),cz+sign*spread*Math.cos(angle));
    }
    for(let j=0;j<4;j++){const n=base+j*2;data.i.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+1,n,n+2,n+3,n+1);}
  }
  for(let i=0;i<groups.length;i++) {
    const data=groups[i],g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));g.setIndex(data.i);g.computeVertexNormals();
    b.add(g,origin,unit,colors[i]);g.dispose();
  }
}

// The iris fibers are individual raised geometry in the already-batched eye,
// rather than a painted image. Their shared shape costs no extra draw calls.
function makeIrisFibers() {
  const positions=[],indices=[],count=24;
  for(let k=0;k<count;k++){
    const a=k*Math.PI*2/count, width=.024+(k%3)*.006;
    const inner=.49+(k%4)*.025,outer=.88-(k%5)*.018,base=positions.length/3;
    for(const [radius,angle] of [[inner,a-width],[outer,a],[inner,a+width]])
      positions.push(radius*Math.cos(angle),radius*Math.sin(angle),.0015*(1-radius));
    indices.push(base,base+1,base+2);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const irisFibers=makeIrisFibers();
function sculptedEye(b,x,y,z,face,iris,scale=1,pupil='round') {
  const outward=(depth)=>z+face*depth*scale;
  const edge=new THREE.Color(iris).multiplyScalar(.43);
  const fibers=new THREE.Color(iris).lerp(new THREE.Color('#f7e3b4'),.37);
  // A dark limbal ring frames a slightly domed iris; the pupil and two
  // catchlights sit forward on the actual volume instead of floating nearby.
  dot(b,[x,y,z],[.046*scale,.052*scale,.012*scale],edge);
  dot(b,[x,y,outward(.010)],[.039*scale,.045*scale,.009*scale],iris);
  b.add(irisFibers,[x,y,outward(.020)],[.038*scale,.044*scale,scale],fibers);
  const px=pupil==='slit'?.010:pupil==='horizontal'?.027:.020;
  const py=pupil==='horizontal'?.011:pupil==='slit'?.033:.029;
  dot(b,[x,y,outward(.022)],[px*scale,py*scale,.007*scale],black);
  dot(b,[x-.010*scale,y+.017*scale,outward(.029)],[.009*scale,.011*scale,.004*scale],pearl);
  dot(b,[x+.010*scale,y-.011*scale,outward(.029)],[.0045*scale,.005*scale,.003*scale],'#d2dce0');
}
function sideEye(b,x,y,z,iris,scale=1,pupil='round') {
  for(const side of [-1,1])sculptedEye(b,x,y,side*z,side,iris,scale,pupil);
}
function frontEye(b,x,y,z,iris,scale=1,pupil='round') {
  for(const side of [-1,1])sculptedEye(b,side*x,y,z,1,iris,scale,pupil);
}

function furDetails(code,variant,b,workId) {
  const feline=['tiger','lion','cub','cat'].includes(code), dog=code==='dog'||code==='pug';
  if(!feline && !dog && code!=='gorilla' && code!=='bear' && code!=='elk') return;
  let centre,radii,shade;
  if(feline) {
    centre=variant==='blackwork'&&code==='tiger'?[-.27,1.42,0]:[-.06,1.33,0];
    radii=variant==='blackwork'&&code==='tiger'?[1.05,.58,.45]:[1.02,.51,.41];
    shade=code==='tiger'?(variant==='blackwork'?['#777572','#969390','#aaa7a3']:['#b96f2f','#ce8035','#dc944e']):
      code==='cat'?(variant==='black'?['#343139','#4a454e','#5a545c']:variant==='sleepy'||variant==='cocotte'?['#777570','#92908b','#a6a39d']:['#8c705c','#a38a74','#b79b85']):['#ad8350','#c49a64','#d2ae79'];
  } else if(dog) {
    centre=[0,1.28,0];radii=[.82,.49,.42];
    shade=code==='pug'?['#b59a73','#d0b58d','#dfc7a1']:variant==='small-dog'?['#997453','#b58d69','#c5a17d']:['#8b7a70','#a99589','#b9a59a'];
  } else if(code==='gorilla') { centre=[-.18,1.25,0];radii=[.63,.79,.49];shade=['#3e3f45','#525359','#66666b']; }
  else if(code==='bear') { centre=[0,.66,0];radii=[.40,.48,.28];shade=['#cd906f','#e2a075','#f0b58b']; }
  else { centre=[-.13,1.15,0];radii=[.83,.48,.36];shade=['#676159','#817970','#928b80']; }
  const seed=hash(`${workId}:${code}:${variant}`);
  const kind=code==='tiger'?(variant==='blackwork'?'tiger-grey':'feline'):code;
  // Keep the previous approximate triangle budget while using the continuous
  // body's true surface and a stable, tattoo-specific random seed.
  surfaceCoat(b,organicGeometry(kind),shade,seed,feline?590:dog?560:440,code);
  if(dog && Array.isArray(b.colors)) {
    // Move the builder's complete eye details together toward the visible
    // front of the head. Previously most of each eye was buried in the skin.
    const tones=['#24232b','#80634a','#fff0ce','#ffffff'].map(c=>new THREE.Color(c));
    for(let j=0;j<b.positions.length;j+=3){
      const x=b.positions[j],y=b.positions[j+1],z=b.positions[j+2],az=Math.abs(z);
      if(x<.80||x>1.09||y<1.78||y>2.03||az<.17||az>.36)continue;
      if(!tones.some(c=>Math.abs(b.colors[j]-c.r)<1e-7&&Math.abs(b.colors[j+1]-c.g)<1e-7&&Math.abs(b.colors[j+2]-c.b)<1e-7))continue;
      b.positions[j]+=.09;b.positions[j+2]*=.83;
    }
  }
  // Feline and canine builders already sculpt their own eyes. Adding a
  // second pair at nearby coordinates caused overlapping, flickering eyes.
  if(code==='gorilla') {
    sideEye(b,.79,2.29,.308,'#846e5a',.84);
    for(const side of [-1,1]){
      // Nostril and rounded lid details sit on the existing muzzle and brow.
      dot(b,[1.095,2.16,side*.077],[.012,.018,.024],'#29282a');
      b.path([[.78,2.36,side*.275],[.82,2.37,side*.285],[.855,2.35,side*.26]],.009,'#6b6060');
      b.path([[.93,2.02,side*.17],[.98,2.00,side*.11],[1.015,2.015,side*.05]],.006,'#494348');
    }
  } else if(code==='bear') {
    frontEye(b,.15,1.33,.352,'#755f51',.64);
    for(const side of [-1,1]){
      b.path([[side*.015,1.18,.381],[side*.05,1.145,.370],[side*.10,1.16,.354]],.006,'#80565d');
      for(let i=0;i<3;i++)dot(b,[side*(.055+i*.027),1.22-i*.013,.366],[.004,.004,.003],'#9f7870');
    }
  }
  // The elk builder also supplies its own eyes and highlights.
}

function featherDetail(part,code,variant) {
  const owl=code==='owl',dragon=code==='dragon';
  if(dragon) {
    dragonDetails(part);
    return;
  }
  frontEye(part.body,owl?.17:.155,1.85,.825,owl?'#bc8840':'#8e755d',owl?.72:.52);
  const stroke=variant==='raven'?'#575a5d':variant==='hummingbird'?'#b195bf':owl?'#c3aa84':code==='raptor'?'#cfbf9e':'#adb4a4';
  const b=part.body;
  // Overlapping, curved covert feathers follow the rounded back and breast;
  // they are genuine raised shells, merged into the body rather than cards.
  for(let row=0;row<7;row++){
    const z=.25-row*.125, section=Math.sqrt(Math.max(.08,1-(z/.68)**2));
    for(let j=0;j<9;j++){
      const a=-1.16+j*.29+(row%2)*.09;
      const x=.32*section*Math.sin(a), y=1.62+.36*section*Math.cos(a);
      const normal=new THREE.Vector3(Math.sin(a)/.32,Math.cos(a)/.36,0).normalize();
      const along=new THREE.Vector3(0,0,-1),across=new THREE.Vector3().crossVectors(normal,along).normalize();
      const orientation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,normal,along));
      b.add(featherGeometry,[x+normal.x*.004,y+normal.y*.004,z],
        [.042,.022,.12+row*.004],stroke,[0,0,0],orientation);
    }
  }
  // Closely spaced, asymmetrical covert feathers follow the actual blended
  // body surface; these stay in the existing body batch and add no draw call.
  const skin=organicGeometry(code),surface=coatSurface(skin),positions=skin.attributes.position,normals=skin.attributes.normal;
  const rnd=random(hash(`feathers:${code}:${variant}`)),count=touchDetail?34:68;
  for(let attempt=0,accepted=0;attempt<count*8&&accepted<count;attempt++) {
    const target=rnd()*surface.total;let lo=0,hi=surface.cumulative.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(surface.cumulative[mid]<target)lo=mid+1;else hi=mid;}
    const i=surface.triangles[lo],root=Math.sqrt(rnd()),v=rnd(),weights=[1-root,root*(1-v),root*v];
    const at=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let k=0;k<3;k++){
      at.addScaledVector(new THREE.Vector3().fromBufferAttribute(positions,i+k),weights[k]);
      normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(normals,i+k),weights[k]);
    }
    if(at.z>.27||at.y<1.45)continue;
    normal.normalize();const along=new THREE.Vector3(0,0,-1).addScaledVector(normal,normal.z);
    if(along.lengthSq()<.001)continue;
    along.normalize();const across=new THREE.Vector3().crossVectors(normal,along).normalize();
    const orientation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,normal,along));
    at.addScaledVector(normal,.002);const width=.025+rnd()*.015,length=.075+rnd()*.07;
    b.add(featherGeometry,at.toArray(),[width,.012,length],stroke,[0,0,0],orientation);accepted++;
  }
  for(const side of [-1,1]) {
    const wing=part.make('wing',side,[side*.20,1.75,0]);
    for(let j=0;j<7;j++) {
      const x=.4+j*.162,y=.01+j*.07,z=-.11-j*.025;
      // Layered, gently rounded feathers provide depth around the upper wing.
      wing.add(featherGeometry,[side*x,y+.10,z-.31],[.085,.05,.43-j*.012],stroke,[0,side*.10,side*.08]);
      wing.rod([side*x,y+.09,z-.29],[side*(x+.035),y+.10,z+.13],.009,.003,stroke);
      for(let k=0;k<3;k++) {
        const dz=-.21+k*.10;
        wing.rod([side*x,y+.095,z+dz],[side*(x+.075),y+.09,z+dz+.075],.006,.002,stroke);
      }
    }
  }
}

function dragonDetails(part) {
  const b=part.body, highlights=['#789c9f','#6b9193','#93b3ad'];
  // Recessed slit pupils, small highlights and ridged upper lids make the
  // creature's face distinct from the round eyes of the birds.
  frontEye(b,.155,1.85,.825,'#b8b88a',1,'slit');
  for(const side of [-1,1]){
    dot(b,[side*.085,1.775,1.021],[.017,.011,.008],'#354a4e');
    b.path([[side*.10,1.91,.795],[side*.155,1.925,.80],[side*.21,1.905,.785]],.012,'#668786');
    b.path([[side*.035,1.67,1.005],[side*.09,1.66,.98],[side*.15,1.68,.94]],.007,'#365358');
    const wing=part.make('wing',side,[side*.20,1.75,0]);
    // Extra curved spars retain the exact original wing pivot and animate
    // with its membrane; narrow ridges add structure without a new mesh.
    for(let i=0;i<3;i++){
      const t=i/3, x=.33+i*.22;
      wing.path([[side*x,.26+i*.095,-.12-i*.04],
        [side*(x+.27),.25+i*.08,-.105-i*.035],
        [side*(x+.50),.18+i*.07,-.075-i*.03]],.009,'#a1b8b2');
    }
  }
  // Small rounded scales follow the torso's elliptical surface in rows.
  // Both sides retain a soft highlight, with no floating graphic layer.
  for(let row=0;row<9;row++){
    const z=.30-row*.105, section=Math.sqrt(Math.max(.06,1-(z/.68)**2));
    for(let j=0;j<11;j++){
      const a=-1.30+j*.26+(row%2)*.12;
      const x=.32*section*Math.sin(a),y=1.62+.36*section*Math.cos(a);
      const normal=new THREE.Vector3(Math.sin(a)/.32,Math.cos(a)/.36,0).normalize();
      const at=new THREE.Vector3(x,y,z).addScaledVector(normal,.004);
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
      b.add(bead,at.toArray(),[.027,.034,.008],highlights[(row+j)%3],[0,0,0],q);
    }
  }
}

function insectDetail(part,code,variant) {
  const light=variant==='blackwork'?'#b8b6b0':code==='moth'?'#dbc3a4':'#e1c18e';
  for(const side of [-1,1]) {
    const wing=part.make('flutter',side,[side*.04,1.43,0]);
    for(const face of [-1,1]) {
      for(let j=0;j<8;j++) {
        const x=.20+(j%4)*.15,y=j<4?.22:-.18,z=face*.083;
        dot(wing,[side*x,y,z],[.018,.024,.006],light);
      }
    }
  }
}

const animalScaleGeometry=new THREE.SphereGeometry(1,6,4);
function fishScales(b,code,variant,tint) {
  const geometry=organicGeometry(code),surface=coatSurface(geometry),p=geometry.attributes.position,n=geometry.attributes.normal;
  const rnd=random(hash(`fish-scales:${code}:${variant}`)),count=touchDetail?42:78;
  const colours=[new THREE.Color(tint).multiplyScalar(.78),new THREE.Color(tint),new THREE.Color(tint).lerp(new THREE.Color('#e1ddd2'),.20)];
  for(let attempt=0,accepted=0;attempt<count*10&&accepted<count;attempt++) {
    const target=rnd()*surface.total;let lo=0,hi=surface.cumulative.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(surface.cumulative[mid]<target)lo=mid+1;else hi=mid;}
    const i=surface.triangles[lo],root=Math.sqrt(rnd()),v=rnd(),weights=[1-root,root*(1-v),root*v];
    const point=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let k=0;k<3;k++){
      point.addScaledVector(new THREE.Vector3().fromBufferAttribute(p,i+k),weights[k]);
      normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(n,i+k),weights[k]);
    }
    if(point.x>.28||point.x<-.44||point.y<.62||point.y>1.10)continue;
    normal.normalize();const along=new THREE.Vector3(-1,0,0).addScaledVector(normal,normal.x);
    if(along.lengthSq()<.001)continue;
    along.normalize();const across=new THREE.Vector3().crossVectors(along,normal).normalize();
    const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,along,normal));
    point.addScaledVector(normal,.001);const size=.016+rnd()*.010;
    b.add(animalScaleGeometry,point.toArray(),[size,size*1.18,.004],colours[accepted%3],[0,0,0],q);accepted++;
  }
}

function swimmerDetail(part,code,variant) {
  const b=part.make('fish-body',1,[0,0,0]);
  if(code==='seahorse') {
    // Raised blackwork plates follow the reference tattoo on both sides.
    const edge='#514b50', light='#d1bbb4', rose='#aa8585';
    for(const side of [-1,1]) {
      const z=side*.205;
      dot(b,[.25,1.56,side*.198],[.048,.051,.016],edge);
      dot(b,[.262,1.57,side*.217],[.021,.023,.009],light);
      dot(b,[.268,1.573,side*.227],[.011,.012,.004],black);
      dot(b,[.272,1.58,side*.233],[.004,.005,.003],pearl);
      for(let i=0;i<7;i++) {
        const y=.64+i*.092, taper=1-Math.abs(y-.88)*1.4;
        const left=-.13*taper-.015, right=.15*taper+.015, depth=side*(.175+.035*taper);
        b.path([[left,y,depth*.84],[(left+right)*.5,y+.025,depth],[right,y+.035,depth*.85]],.010,edge);
        if(i<6) b.rod([.035,y+.027,depth],[.05,y+.105,depth],.007,.006,rose);
      }
      b.path([[.08,1.66,z],[.01,1.63,side*.16],[-.02,1.52,side*.16],[.04,1.40,side*.16]],.014,edge);
      b.path([[.12,1.66,z],[.17,1.68,z],[.22,1.65,z]],.009,light);
      // Curved 3D fin with radiating ribs, not an image or a flat billboard.
      b.add(featherGeometry,[-.16,1.25,side*.20],[.15,.045,.40],rose,[Math.PI/2,0,side*.12]);
      for(let j=0;j<5;j++) {
        const y=1.19-j*.055;
        b.path([[-.14,y,side*.205],[-.24,y-.035,side*.21],[-.34,y-.075,side*.20]],.006,edge);
      }
      b.path([[.03,1.52,side*.15],[.08,1.47,side*.16],[.18,1.46,side*.13]],.012,edge);
    }
    sideEye(b,.262,1.57,.228,'#a7968e',.42);
    // Crown-like dorsal ridges echo the ornamental silhouette in the tattoo.
    for(let j=0;j<6;j++) {
      const y=1.25+j*.069, x=-.12+j*.028;
      b.path([[x,y,0],[x-.09,y+.035,0],[x-.035,y+.095,0]],.014,edge);
    }
    return;
  }
  const tint=code==='anglerfish'?'#858391':code==='betta'?'#aec9c9':'#a1c1b6';
  fishScales(b,code,variant,tint);
  // The fish builder already provides eyes; an extra overlaid pair shimmered.

  for(const side of [-1,1]) {
    // Tiny offset scales and a curved gill follow the existing animated body.
    for(let row=0;row<3;row++) for(let col=0;col<5;col++) {
      const x=-.32+col*.125+(row%2)*.05,y=.72+row*.10;
      const h=(x/.70)**2+((y-.85)/.40)**2;if(h>.85)continue;
      const z=side*(.245*Math.sqrt(Math.max(.05,1-h))+.006);
      b.rod([x,y,z],[x+.035,y+.025,z],.009,.003,tint);
    }
    b.path([[.27,1.04,side*.20],[.22,.91,side*.23],[.24,.78,side*.20]],.012,tint);
  }
}

function snakeScales(b) {
  const points=[];
  for(let i=0;i<28;i++){const a=i*.265,r=.23+i*.022;points.push(new THREE.Vector3(Math.cos(a)*r,.18+i*.009,Math.sin(a)*r*.78));}
  for(const p of [[.51,.66,.62],[.75,1.04,.45],[.92,1.20,.27],[1.01,1.20,.24],[1.17,1.18,.24]])points.push(new THREE.Vector3(...p));
  const curve=new THREE.CatmullRomCurve3(points),steps=touchDetail?32:50,frames=curve.computeFrenetFrames(steps,false);
  const colours=['#7a8e5c','#829361','#899968'];
  for(let i=2;i<steps-3;i++) {
    const t=i/steps,center=curve.getPointAt(t),tangent=curve.getTangentAt(t).normalize();
    let radius=.025+.085*THREE.MathUtils.smoothstep(t,0,.12);
    if(t>.86)radius+=.085*Math.sin(Math.PI*Math.min(1,(t-.86)/.14));
    for(let j=0;j<8;j++){
      const angle=j*Math.PI/4+(i%2)*Math.PI/8;
      const normal=frames.normals[i].clone().multiplyScalar(Math.cos(angle)).addScaledVector(frames.binormals[i],Math.sin(angle)).normalize();
      if(normal.y<-.35)continue;
      const across=new THREE.Vector3().crossVectors(tangent,normal).normalize();
      const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,tangent,normal));
      const at=center.clone().addScaledVector(normal,radius+.001);
      b.add(animalScaleGeometry,at.toArray(),[.009,.014,.0015],colours[(i+j)%colours.length],[0,0,0],q);
    }
  }
}

const snakeSnout=new THREE.SphereGeometry(1,24,16);

function reptileDetails(b,code) {
  if(code==='turtle') {
    sideEye(b,.78,.50,.17,'#9d9b66',.35);
    for(let j=-2;j<=2;j++) {
      const x=j*.20;
      b.path([[x-.12,.80,-.24],[x,.87,0],[x+.12,.80,.24]],.014,'#aab080');
    }
  } else {
    snakeScales(b);
    // Close the open end of the original tubular mesh with a blunt, tapered
    // head. Its tongue remains visible and the existing pivot is unchanged.
    b.add(snakeSnout,[1.17,1.18,.24],[.125,.095,.108],'#7d915c');
    for(const side of [-1,1]){
      sculptedEye(b,1.07,1.25,.24+side*.145,side,'#b4a16b',.40,'slit');
      dot(b,[1.258,1.215,.24+side*.047],[.007,.006,.006],'#526148');
      b.path([[1.245,1.16,.24+side*.045],[1.235,1.145,.24+side*.075],[1.18,1.14,.24+side*.105]],.0035,'#5f7050');
    }
    for(let i=4;i<24;i+=2) {
      const a=i*.265,r=.23+i*.022,x=Math.cos(a)*r,z=Math.sin(a)*r*.78,y=.18+i*.009;
      b.rod([x,y+.105,z],[x+.038,y+.108,z+.018],.008,.003,'#c6b27c');
    }
  }
}

function otherCreature(b,code) {
  if(code==='lioness') {
    frontEye(b,.27,1.44,.465,'#9b8b71',.82);
    for(const side of [-1,1]) for(let i=0;i<5;i++) b.rod([side*(.27+i*.06),1.68-i*.035,.355],[side*(.32+i*.06),1.64-i*.035,.37],.008,.002,'#d0c7b9');
  } else if(code==='frog') {
    frontEye(b,.40,1.01,.86,'#a9b979',.75,'horizontal');
    for(const side of [-1,1])for(let i=0;i<6;i++) dot(b,[side*(.25+i*.045),.92-i*.014,.54-i*.08],[.022,.008,.018],'#a1b47e');
  } else if(code==='octopus') {
    frontEye(b,.27,1.29,.51,'#a59c91',.66,'horizontal');
    for(let j=0;j<14;j++) { const a=j*2.399963,y=1.5+(j%4)*.13;dot(b,[Math.cos(a)*.43,y,Math.sin(a)*.34],[.026,.016,.018],'#b7b1a8'); }
  } else if(code==='jellyfish') {
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5,c=Math.cos(a),s=Math.sin(a);
      b.path([[c*.12,2.08,s*.11],[c*.37,2.00,s*.33],[c*.62,1.81,s*.55]],.009,'#e4d5d0');
    }
  } else if(code==='scorpion') {
    for(const side of [-1,1]) {dot(b,[side*.12,.64,.72],[.025,.020,.020],'#b3aaa0');dot(b,[side*.12,.65,.735],[.009,.009,.007],pearl);}
    for(let i=0;i<5;i++) b.rod([-.20,.64,.37-i*.17],[.20,.64,.37-i*.17],.008,.004,'#aaa49b');
  } else if(code==='anubis') frontEye(b,.23,1.68,.353,'#d0b778',.45);
  else if(code==='reaper') {
    for(const side of [-1,1]) b.path([[side*.04,1.62,.45],[side*.10,1.58,.45],[side*.15,1.62,.44]],.009,'#8c8b85');
  } else if(code==='wings') {
    for(const side of [-1,1]) for(let i=0;i<8;i++) {
      const t=i/8,x=.23+t*1.1,y=1.45+.29*Math.sin(t*Math.PI*.68);
      b.rod([side*x,y,.01],[side*(x+.10),y-.31,.01],.009,.002,'#c9c5bc');
    }
  }
}

function personDetail(b,code,seed) {
  if(code==='face'||code==='greenfigure') {
    const r=random(code==='greenfigure'?1:seed);r();r();
    const x=.19+r()*.09,y=1.38+r()*.09;
    frontEye(b,x,y,.435,code==='greenfigure'?'#b6a04d':'#765744',.68);
  } else if(code==='helmet') {
    for(const side of [-1,1]) b.path([[side*.11,1.28,.57],[side*.23,1.29,.57],[side*.34,1.28,.50]],.012,'#d0b486');
  }
}

/** Add bounded, species-specific 3D detail to the existing animated motif. */
export function enhanceAnimal({code,variant,workId,identitySeed,body,part}) {
  const binding={body,make:part};
  furDetails(code,variant,body,workId);
  if(['bird','owl','raptor','dragon'].includes(code)) featherDetail(binding,code,variant);
  else if(['butterfly','moth','insect'].includes(code)) insectDetail(binding,code,variant);
  else if(['seahorse','fish','betta','anglerfish','swordfish'].includes(code)) swimmerDetail(binding,code,variant);
  else if(['snake','turtle'].includes(code)) reptileDetails(body,code);
  else otherCreature(body,code);
  personDetail(body,code,identitySeed);
}

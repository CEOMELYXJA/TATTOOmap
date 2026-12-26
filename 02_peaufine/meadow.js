import * as THREE from 'three';

// Each tuft keeps its ten original tapered blades up close. Two independent
// sets of five let the lighter half persist beyond the inner wind ripples.
function blades(firstBlade){
  const vertices=[],colors=[],bladeIndices=[],faces=[];
  const starts=[[-5.0,-3.8],[4.8,-3.5],[0,5.0],[-4.7,4.3],[4.9,4.7],
    [-1.2,-5.6],[-5.4,.3],[5.5,.6],[-2.5,2.6],[2.6,-1.8]];
  for(let blade=firstBlade;blade<firstBlade+5;blade++){
    const [ox,oz]=starts[blade], first=vertices.length/3;
    const variation=[.88,1.04,.96,1.08,.92,1.02,.86,.99,1.07,.93][blade];
    // Give each blade a different lean and a fine bright lip. Only the
    // shared tuft is shaped here, with the same three faces per section.
    const slant=.51*Math.sin(blade*2.4+.28),curl=1+.20*Math.cos(blade*4.13);
    for(const [height,radius] of [[0,.50],[.56,.28]]){
      for(let k=0;k<3;k++){
        const angle=k*Math.PI*2/3+height*slant;
        vertices.push(ox+Math.cos(angle)*radius+slant*height*height, height*variation,
          oz+Math.sin(angle)*radius*.22+height*height*1.25*curl);
        const shade=height===0?.56:k===0?.96:.81;
        colors.push(shade*(.91+.18*height),shade,shade*(1.01-.17*height));bladeIndices.push(blade);
      }
    }
    vertices.push(ox+slant,variation,oz+2.35*curl);colors.push(1.13,1.05,.91);bladeIndices.push(blade);
    for(let k=0;k<3;k++){
      const n=(k+1)%3;
      faces.push(first+k,first+n,first+3+k,first+n,first+3+n,first+3+k);
      faces.push(first+3+k,first+3+n,first+6);
    }
  }
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('bladeIndex',new THREE.Float32BufferAttribute(bladeIndices,1));
  g.setIndex(faces);
  g.computeVertexNormals();
  g.instanceCount=0;
  return g;
}

const palette=['#41682E','#659B43','#84B85C','#A5CC77','#C2D996'].map(c=>new THREE.Color(c));
function windMaterial(time){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1});
  material.onBeforeCompile=shader=>{
    shader.uniforms.grassTime=time;
    shader.uniforms.greens={value:palette};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        varying float vBlade;
        uniform float grassTime;
        uniform vec3 greens[5];
        attribute float bladeIndex;
        attribute vec4 tuft;
        attribute vec4 rotationQ;
        attribute vec2 sizeAndTint;
        vec3 rotateBlade(vec3 p){
          return p+2.0*cross(rotationQ.xyz,cross(rotationQ.xyz,p)+rotationQ.w*p);
        }`)
      .replace('#include <color_vertex>',`#include <color_vertex>
        vColor.rgb*=greens[int(floor(sizeAndTint.x))];`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float width=fract(sizeAndTint.x);
        vec3 shape=vec3(width,sizeAndTint.y,width);
        objectNormal=rotateBlade(objectNormal/shape);`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 root=tuft.xz;
      float seed = fract(sin(dot(root, vec2(12.9898, 78.233)) + bladeIndex * 37.719) * 43758.5453);
      float other = fract(seed * 47.163 + bladeIndex * 0.317);
      float tip = min(position.y, 1.0);
      vBlade=tip;
      vColor.rgb*=vec3(.89+.23*other,.95+.10*seed,1.08-.19*other);
      tip *= tip;
      transformed.x += (seed - 0.5) * 8.0;
      transformed.z += (other - 0.5) * 8.0;
      transformed.y *= 0.86 + seed * 0.28;
      float breeze = sin(grassTime * 0.75 + root.x * 0.10 + root.y * 0.08) * 1.15;
      breeze += sin(grassTime * 1.12 + root.x * 0.19 - root.y * 0.12 + seed * 3.0) * 0.35;
      transformed.x += (breeze + (seed - 0.5) * 2.0) * tip;
      transformed.z += breeze * 0.42 * tip;
      // Fade blade height continuously over the last five metres. The
      // CPU can drop an entire prefix tail only after all its tips are buried.
      float fade=1.0-smoothstep(tuft.w-5.0,tuft.w,distance(cameraPosition.xz,root));
      transformed=rotateBlade(transformed*shape);
      transformed.y=mix(-.24,transformed.y,fade);
      transformed+=tuft.xyz;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vBlade;')
      .replace('#include <opaque_fragment>',`
        // Light passes through the fine tips and fades between the roots.
        // Keep the existing palette and all ten individual blades nearby.
        float through=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
        outgoingLight*=.80+.14*vBlade;
        outgoingLight+=diffuseColor.rgb*(.069+.20*vBlade*through)*vec3(.96,1.,.71);
        #include <opaque_fragment>`);
  };
  return material;
}

// Ten floats instead of a matrix and RGB per tuft. The integral part of
// sizeAndTint.x indexes the palette and its fraction is the original width.
const stride=10,subdivisions=7,span=182/8,side=span/subdivisions;
const cellCount=subdivisions*subdivisions;
function seedCells(touch,terrain,rng,pools){
  const bankRandom=rng(183059);
  const cells=[],random=rng(778201),perTile=touch?5000:10000;
  const tile=new Float32Array(perTile*stride);
  const ids=new Uint8Array(perTile),counts=new Uint16Array(cellCount);
  const q=new THREE.Quaternion(),rotation=new THREE.Euler();
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const ox=-91+col*span,oz=-91+row*span;
    const banks=pools.filter(p=>p.x>ox-2.3&&p.x<ox+span+2.3&&p.z>oz-2.3&&p.z<oz+span+2.3);
    counts.fill(0);
    // Preserve the seed stream, pond and fire clearings of the original map.
    for(let i=0;i<perTile;i++){
      let x,z;
      do{
        x=ox+random()*span;z=oz+random()*span;
      }while(x*x+z*z<2.7**2||((x-56)/8.3)**2+((z-30)/4.7)**2<1);
      // Relocate only tufts in water. An independent random stream keeps
      // all other blades at their previous positions and densities.
      if(banks.length){
        for(let j=0;j<banks.length;j++){
          if(!banks[j].contains(x,z))continue;
          do{
            x=ox+bankRandom()*span;z=oz+bankRandom()*span;
          }while(x*x+z*z<2.7**2||((x-56)/8.3)**2+((z-30)/4.7)**2<1||banks.some(p=>p.contains(x,z)));
          break;
        }
      }
      const id=Math.floor((x-ox)/side)+subdivisions*Math.floor((z-oz)/side);
      ids[i]=id;counts[id]++;
      const height=.22+random()*.24,width=.026+random()*.030;
      q.setFromEuler(rotation.set((random()-.5)*.18,random()*Math.PI*2,(random()-.5)*.22));
      const j=i*stride;
      tile[j]=x;tile[j+1]=terrain(x,z)-.025;tile[j+2]=z;
      tile[j+3]=i/perTile;
      q.toArray(tile,j+4);
      tile[j+8]=Math.floor(random()*palette.length)+width;tile[j+9]=height;
    }
    const base=cells.length;
    for(let k=0;k<cellCount;k++){
      const x=ox+(k%subdivisions)*side,z=oz+Math.floor(k/subdivisions)*side;
      const bounds=new THREE.Box3(new THREE.Vector3(x,Infinity,z),new THREE.Vector3(x+side,-Infinity,z+side));
      cells.push({x:x+side*.5,z:z+side*.5,bounds,records:new Float32Array(counts[k]*stride),count:0,
        primary:0,extra:0});
    }
    for(let i=0;i<perTile;i++){
      const cell=cells[base+ids[i]],dst=cell.count++*stride,y=tile[i*stride+1];
      for(let j=0;j<stride;j++)cell.records[dst+j]=tile[i*stride+j];
      cell.bounds.min.y=Math.min(cell.bounds.min.y,y);
      cell.bounds.max.y=Math.max(cell.bounds.max.y,y);
    }
    // Include the full offset, lean and wind excursion for every blade.
    for(let i=base;i<cells.length;i++)cells[i].bounds.expandByScalar(1.15);
  }
  return cells;
}

// Rank is uniform and stable within each 22.75 m tile. Keep 65% of primary
// tufts at 25 m, 16% at 36 m and a soft tail all the way to the forest belt.
function reach(rank,extra,touch){
  if(extra)return 20+(1-rank)*(touch?4:12);
  if(rank>.65)return 20+(1-rank)*(5/.35);
  if(rank>.16)return 25+(.65-rank)*(11/.49);
  if(rank>.055)return 36+(.16-rank)*(31/.105);
  return 67+(.055-rank)*(89/.055);
}

// A distant blade retains the two long facets and its wind-driven tip.
// The very thin back edge (19% of its width) is open at this distance.
// Copy the original normals and pigment, including the individual blade ID,
// so the bend and the lean remain in phase across a change of detail.
function distantBlades(source){
  const g=new THREE.InstancedBufferGeometry(),faces=[];
  for(const [name,attribute] of Object.entries(source.attributes)){
    const {array,itemSize}=attribute,values=[];
    for(let start=0;start<attribute.count;start+=7){
      for(const index of [start,start+1,start+2,start+6]){
        for(let j=0;j<itemSize;j++)values.push(array[index*itemSize+j]);
      }
    }
    g.setAttribute(name,new THREE.Float32BufferAttribute(values,itemSize));
  }
  for(let i=0;i<g.attributes.position.count;i+=4){
    faces.push(i,i+1,i+3,i+2,i,i+3);
  }
  g.setIndex(faces);g.instanceCount=0;
  return g;
}

class BladeStream{
  constructor(scene,geometry,material,capacity){
    this.mesh=new THREE.Mesh(geometry,material);
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.cursor=0;
    this.allocate(capacity);
    scene.add(this.mesh);
  }
  allocate(capacity){
    const g=this.mesh.geometry;
    const data=new THREE.InstancedInterleavedBuffer(new Float32Array(capacity*stride),stride);
    if(this.data){
      data.array.set(this.data.array.subarray(0,this.cursor));
      g.dispose();
    }
    data.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('tuft',new THREE.InterleavedBufferAttribute(data,4,0));
    g.setAttribute('rotationQ',new THREE.InterleavedBufferAttribute(data,4,4));
    g.setAttribute('sizeAndTint',new THREE.InterleavedBufferAttribute(data,2,8));
    this.data=data;
  }
  append(source,j,limit){
    const i=this.cursor;
    if(i>=this.data.array.length)this.allocate(Math.ceil(this.data.count*1.5));
    const out=this.data.array;
    for(let k=0;k<stride;k++)out[i+k]=source[j+k];
    out[i+3]=limit;
    this.cursor+=stride;
  }
  upload(){
    this.mesh.visible=this.cursor>0;
    this.mesh.geometry.instanceCount=this.cursor/stride;
    if(!this.cursor)return;
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0,this.cursor);
    this.data.needsUpdate=true;
  }
}

class GrassLayer{
  constructor(scene,material,extra,touch){
    this.extra=extra;this.touch=touch;
    this.key=extra?'extra':'primary';
    const detailed=blades(extra?5:0);
    const capacity=(touch?1:2)*(extra?16000:32000);
    this.near=new BladeStream(scene,detailed,material,capacity*.5);
    this.far=new BladeStream(scene,distantBlades(detailed),material,capacity*.5);
    // Resolve opaque solids and high-detail blades first, so hidden
    // background blades can fail the depth test before fragment shading.
    this.near.mesh.renderOrder=1;
    this.far.mesh.renderOrder=2;
    this.mesh=this.near.mesh;
  }
  update(cells,x,z,focal,viewChanged){
    let changed=viewChanged||this.focal!==focal||(this.x-x)**2+(this.z-z)**2>.64;
    for(const cell of cells){
      let lo=0,hi=cell.count;
      if(this.extra&&cell.distance>(this.touch?24:32))hi=0;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(reach(cell.records[mid*stride+3],this.extra,this.touch)>cell.distance)lo=mid+1;
        else hi=mid;
      }
      if(cell[this.key]!==lo){cell[this.key]=lo;changed=true;}
    }
    if(!changed)return;
    this.x=x;this.z=z;this.focal=focal;
    const floor=this.touch?8:10;
    this.near.cursor=this.far.cursor=0;
    for(const cell of cells){
      const end=cell[this.key]*stride;
      if(!end)continue;
      const src=cell.records;
      for(let j=0;j<end;j+=stride){
        const limit=reach(src[j+3],this.extra,this.touch);
        const distance2=(src[j]-x)**2+(src[j+2]-z)**2;
        // The vertex shader buries a tuft at its own limit. Leave a metre
        // of slack, more than the maximum motion between buffer rebuilds.
        if(distance2>(limit+1)**2)continue;
        // A triangular blade spans 75% of its packed width. Blades of
        // different width switch individually, not a whole cell at once.
        const width=src[j+8]-Math.floor(src[j+8]);
        const threshold=Math.max(floor,focal*width*.71);
        const stream=distance2>threshold*threshold?this.far:this.near;
        stream.append(src,j,limit);
      }
    }
    this.near.upload();this.far.upload();
  }
}

export class Meadow{
  constructor(scene,touch,terrain,rng,pools=[]){
    this.time={value:0};
    const material=windMaterial(this.time);
    this.cells=seedCells(touch,terrain,rng,pools);
    this.inside=[];
    this.primary=new GrassLayer(scene,material,false,touch);
    this.extra=new GrassLayer(scene,material,true,touch);
  }
  update(camera,frustum,pixelHeight=900){
    this.pixelHeight=pixelHeight;
    const focal=.5*pixelHeight*camera.projectionMatrix.elements[5];
    const {x,z}=camera.position;
    const inside=this.inside;
    let cursor=0,changed=false;
    for(const cell of this.cells){
      if(!frustum.intersectsBox(cell.bounds))continue;
      if(inside[cursor]!==cell)changed=true;
      inside[cursor++]=cell;
      const dx=Math.max(0,Math.abs(x-cell.x)-side*.5);
      const dz=Math.max(0,Math.abs(z-cell.z)-side*.5);
      cell.distance=Math.floor(Math.sqrt(dx*dx+dz*dz));
    }
    if(inside.length!==cursor)changed=true;
    inside.length=cursor;
    this.primary.update(inside,x,z,focal,changed);
    this.extra.update(inside,x,z,focal,changed);
  }
}

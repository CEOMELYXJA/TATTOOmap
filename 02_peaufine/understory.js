import * as THREE from 'three';

// The lamina and its matching relief share one small atlas across all
// three biomes. The midrib, curved secondary veins and finer forks follow
// the same coordinates as the cupped geometry, even at a folded tip.
let surfaces;
export function shrubSurfaces(){
  if(surfaces)return surfaces;
  const w=96,h=160,albedo=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4);
  const height=new Float32Array(w*h);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ridge=(d,r)=>clamp(1-Math.abs(d)/r)**2;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=x+w*y,t=(y+.5)/h,u=(x+.5)/w*2-1;
    const r=Math.abs(u),edge=1-Math.abs(r-(t<.39?t/.39:t<.74?1-(t-.39)*.30/.35:.70*(1-t)/.26));
    const mid=ridge(r,.102-.055*t);
    const drift=6.6*t-.91*r-.46*r*r+.18*u+.043*Math.sin(t*16);
    const stem=ridge(drift-Math.round(drift),.109)*(1-.5*r);
    const cross=drift*2.9+.68*r+.14*Math.sin(24*r);
    const fork=ridge(cross-Math.round(cross),.13)*r;
    const cell=Math.sin(47*u+35*t)*Math.cos(113*t-13*u);
    const speck=Math.sin(117*u-175*t)*Math.sin(82*t+74*u);
    const border=clamp(1-(1-edge)*15);
    const rib=mid+.53*stem+.24*fork;
    height[i]=rib+.072*cell+.028*speck+.12*border;
    const tone=.845+.06*t+.12*rib+.037*cell+.019*speck;
    albedo[4*i]=Math.round(255*clamp(tone+.097*mid+.1*border));
    albedo[4*i+1]=Math.round(255*clamp(tone+.059));
    albedo[4*i+2]=Math.round(255*clamp(tone-.14*mid-.18*border));
    albedo[4*i+3]=255;
  }
  for(let i=0;i<height.length;i++){
    const x=i%w;
    const nx=height[x?i-1:i]-height[x<w-1?i+1:i];
    const ny=height[i>=w?i-w:i]-height[i<height.length-w?i+w:i];
    const k=127/Math.sqrt(nx*nx+ny*ny+1);
    normal[4*i]=Math.round(128+k*nx);normal[4*i+1]=Math.round(128+k*ny);
    normal[4*i+2]=Math.round(128+k);normal[4*i+3]=255;
  }
  function texture(bytes,color=false){
    const tex=new THREE.DataTexture(bytes,w,h);
    if(color)tex.colorSpace=THREE.SRGBColorSpace;
    tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
  }
  surfaces={map:texture(albedo,true),normalMap:texture(normal),normalScale:new THREE.Vector2(.56,.48)};
  return surfaces;
}

// Broad, cupped leaves in overlapping sprays, with a shaded heart and bright
// young shoots at the tips. One indexed shrub mesh is reused across a biome.
export function shrubGeometry(random,compact,distant=false) {
  const positions=[],colors=[],indices=[],uvs=[];
  const leaf=(root,angle,rise,length,width,light)=>{
    const start=positions.length/3;
    const out=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
    const side=new THREE.Vector3(-out.z,0,out.x);
    const tilt=(random()-.5)*.77;
    function vertex(t,w,fold,shade){
      const point=root.clone().addScaledVector(out,length*t).addScaledVector(side,width*w);
      point.y+=length*(rise*t+.25*Math.sin(Math.PI*t)-.22*t*t)+width*(tilt*w+fold);
      positions.push(...point.toArray());
      uvs.push(.5+.5*w,t);
      colors.push(light*shade*(.88+.20*t),light*shade,light*shade*(1.03-.28*t));
    }
    vertex(0,0,0,.48);
    if(distant){
      // Keep every leaf and its curved ridge. Collapse the two cross
      // sections into one just beyond the foreground, preserving the tip.
      vertex(.52,-1.04,0,.91);vertex(.52,0,.32,1.09);vertex(.52,1.04,0,.95);
      vertex(1,0,0,1.24);
      for(const i of [0,1,2,0,2,3,1,4,2,2,4,3])indices.push(start+i);
      return;
    }
    vertex(.39,-1,0,.84);vertex(.39,0,.34,1.04);vertex(.39,1,0,.88);
    vertex(.74,-.70,.07,.99);vertex(.74,0,.27,1.17);vertex(.74,.70,.07,1.02);
    vertex(1,0,0,1.24);
    for(const i of [0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,3,5,6,4,7,5,5,7,6]) indices.push(start+i);
  };
  const sprays=compact?43:61;
  for(let i=0;i<sprays;i++) {
    const a=i*2.399963+random()*.4;
    const r=Math.sqrt((i+.5)/sprays)*(.68+.12*Math.sin(3*a)+random()*.1);
    const y=.62-1.18*r*r+(random()-.5)*.30;
    const root=new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));
    const light=(.9+.45*random())*(1-.48*r);
    for(let j=0;j<5;j++){
      const angle=a+(j-2)*.84+random()*.38;
      leaf(root,angle,.40+random()*.72-r*.4,.27+random()*.21,.09+random()*.063,light);
    }
    // A darker second tier conceals the ground between the upper shoots.
    root.y-=.34;
    for(let j=-1;j<=1;j++)leaf(root,a+j*.85,.20+random()*.35,.38,.16,light*.65);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

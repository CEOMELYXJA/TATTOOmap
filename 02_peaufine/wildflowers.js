import * as THREE from 'three';
import { underLeaves } from './woodland-light.js?v=1';

// Buttercup cups, pale daisies, blue stars and pink wild roses use the
// four original meadow colours. Each plant is a single indexed mesh.
const species=[
  {count:5, length:.088, width:.054, cup:.066, center:'#c67b31',base:'#cd8622',tip:'#ffe390'},
  {count:11,length:.106, width:.020, cup:.018, center:'#e8ae42',base:'#e0bb8c',tip:'#fffae8'},
  {count:6, length:.103, width:.036, cup:.044, center:'#f0c898',base:'#5d5a97',tip:'#bad7ff'},
  {count:5, length:.112, width:.069, cup:.057, center:'#bb7133',base:'#b3556b',tip:'#ffc8ca'}
];
const tau=2*Math.PI;
function wildflower(kind,distant=false){
  const spec=species[kind],p=[],c=[],indices=[];
  const leaf=new THREE.Color('#457034'),sun=new THREE.Color('#9fbc63');
  const base=new THREE.Color(spec.base),tip=new THREE.Color(spec.tip);
  const heart=new THREE.Color(spec.center),gold=new THREE.Color('#ffe7a6');
  const tint=new THREE.Color();
  function point(x,y,z,color){
    p.push(x,y,z);c.push(color.r,color.g,color.b);
  }
  function grid(rows,cols,vertex){
    const offset=p.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      vertex(j/rows,i/cols);
      if(i<cols&&j<rows){
        const a=offset+j*(cols+1)+i,b=a+cols+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const bend=.036+.009*kind;
  const stem=t=>bend*t*t*(1.3-.3*t);
  const height=.46;
  grid(distant?2:4,distant?3:5,(t,u)=>{
    const r=.009-.004*t;
    point(stem(t)+Math.cos(tau*u)*r,height*t,Math.sin(tau*u)*r,tint.copy(leaf).lerp(sun,t*.43));
  });
  if(!distant)for(let i=0;i<3;i++){
    const a=2.40*i+kind,dx=Math.cos(a),dz=Math.sin(a),y=.18+.19*i;
    grid(3,2,(t,u)=>{
      const v=(2*u-1)*.036*Math.sin(Math.PI*t),r=t*(.16-.025*i);
      point(stem(y)+dx*r-v*dz,y*height+.16*t-.085*t*t+Math.abs(v)*.44,dz*r+v*dx,
        tint.copy(leaf).lerp(sun,t*.50+.20*(1-Math.abs(2*u-1))));
    });
  }
  const tilt=.23+.12*kind;
  function bloom(x,y,z,paint){
    point(bend+Math.cos(tilt)*x+Math.sin(tilt)*y,
      height+Math.cos(tilt)*y-Math.sin(tilt)*x,z,paint);
  }
  for(let i=0;i<spec.count;i++){
    const a=i*tau/spec.count+.11*Math.sin(i*43),dx=Math.cos(a),dz=Math.sin(a);
    const length=spec.length*(.95+.10*Math.sin(i*8.2));
    grid(distant?2:5,distant?(kind===1?1:2):kind===1?2:6,(t,u)=>{
      const k=2*u-1,spread=kind===2?Math.sin(t*Math.PI):Math.sin(t*1.97);
      const w=k*spec.width*spread*(distant?1.09:1);
      const r=.014+length*t*(1-(kind===2?.025:.14)*k*k*t);
      const fluted=Math.cos(k*9.41+t*i*.16)*t;
      const y=spec.cup*t*t+.016*Math.sin(t*Math.PI)+.014*k*k*t
        +t*(.010*Math.sin(a*5.3)+.005*Math.sin(k*5+i))+.003*fluted;
      const color=tint.copy(base).lerp(tip,.12+.83*t-.058*k*k+.057*fluted);
      bloom(r*dx-w*dz,y,r*dz+w*dx,color.multiplyScalar(.97+.13*t+.10*fluted));
    });
  }
  grid(distant?1:3,distant?6:9,(t,u)=>{
    const r=.033*Math.cos(t*1.57);
    bloom(r*Math.cos(u*tau),.008+.025*Math.sin(t*1.57),r*Math.sin(u*tau),tint.copy(heart).lerp(gold,t*.49));
  });
  if(!distant)for(let i=0;i<7;i++){
    const a=i*2.4,r=.023*Math.sqrt((i+1)/7),x=Math.cos(a)*r,z=Math.sin(a)*r;
    grid(2,4,(t,u)=>{
      const w=t===.5?.006:.001;
      bloom(x+w*Math.cos(u*tau),.022+.019*t,z+w*Math.sin(u*tau),tint.copy(heart).lerp(gold,t));
    });
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

export function plantWildflowers({pools=[],biomes,rand,terrain,placeInstanced,visibility,wind,shade,cluster,touch}){
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.79});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.meadowTime=wind;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float meadowTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec2 root=instanceMatrix[3].xz;
        float lean=.16*position.y*position.y*sin(meadowTime*.75+dot(root,vec2(.10,.08)));
        transformed+=transpose(mat3(instanceMatrix))*vec3(lean,0.0,.42*lean);`);
  };
  shade.bind(mat,true);
  underLeaves(mat,'art',true);
  function dry(x,z){
    return ((x-56)/8.3)**2+((z-30)/4.7)**2>=1&&x*x+z*z>=2.7**2&&!pools.some(p=>p.contains(x,z));
  }
  for(let kind=0;kind<species.length;kind++){
    const plants=[];
    for(let i=0;i<250;i++){
      const b=biomes[(i+kind)%3],a=rand()*6.28,r=8+Math.sqrt(rand())*48;
      const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;
      const sy=.74+rand()*.63,width=.69+rand()*.62,rot=rand()*tau;
      if(!dry(x,z))continue;
      plants.push({x,y:terrain(x,z)-.016,z,sx:width,sy,sz:width,rot});
      // A separate seed keeps every original position, including rocks
      // and shrubs downstream. Small families bloom at different heights.
      const garden=b.id==='garden';
      if(cluster()>(garden?.82:.53))continue;
      const size=2+Math.floor(cluster()*(garden?6:4));
      const phase=cluster()*tau;
      for(let j=0;j<size;j++){
        const angle=phase+j*2.39996+.48*cluster();
        const radius=.23+(.839+cluster()*.46)*(j/size)**1.56;
        const px=x+Math.cos(angle)*radius,pz=z+Math.sin(angle)*radius;
        if(!dry(px,pz))continue;
        const w=.664+cluster()*.55,scale=.851+cluster()*.507;
        plants.push({x:px,z:pz,y:terrain(px,pz)-.016,sx:w,sz:w,sy:scale,rot:angle+cluster()});
      }
    }
    const batch=placeInstanced(wildflower(kind),mat,plants.length,i=>plants[i]);
    visibility.register(batch,6,touch?42:57,false,wildflower(kind,true),touch?7:11);
  }
}

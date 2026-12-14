import * as THREE from 'three';
import { fireMaterial, setFireTime } from './firelight.js?v=1';

// The entire hearth shares a small number of instanced meshes. The same
// point light still illuminates nearby visitors and the original clearing.
export function createCampfire(scene, terrain, applyTexture) {
  const fire = new THREE.Group();
  fire.position.set(0, terrain(0, 0), 0);
  scene.add(fire);
  const dummy = new THREE.Object3D();
  function scatter(geometry,material,count,place) {
    const mesh=new THREE.InstancedMesh(geometry,material,count);
    for(let i=0;i<count;i++) {
      dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
      const color=place(i);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      if(color!==undefined)mesh.setColorAt(i,new THREE.Color(color));
    }
    fire.add(mesh);return mesh;
  }

  const ash=new THREE.Mesh(new THREE.SphereGeometry(1,36,12),
    new THREE.MeshStandardMaterial({color:0x302320,roughness:1}));
  ash.position.y=.02;ash.scale.set(1.47,.12,1.47);fire.add(ash);
  const stone=new THREE.SphereGeometry(1,16,12), pos=stone.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const radius=1+.08*Math.sin(4*x+2*z)*Math.cos(6*y+3*z);
    pos.setXYZ(i,x*radius,y*radius,z*radius);
  }
  stone.computeVertexNormals();
  scatter(stone,new THREE.MeshStandardMaterial({roughness:.96}),16,i=>{
    const a=i*Math.PI/8;
    dummy.position.set(Math.cos(a)*1.36,.16,Math.sin(a)*1.36);
    dummy.rotation.set(.21*Math.sin(i),-a,.17*Math.cos(2*i));
    dummy.scale.set(.26+.04*Math.cos(i*5),.24+.045*Math.sin(i*2),.31);
    return [0x746860,0x675d54,0x867565,0x514a46,0x685f56][i%5];
  });
  const bark=new THREE.MeshStandardMaterial({color:0x765346,roughness:1});
  applyTexture?.(bark,'map','bark.jpg',[1,1],true);
  applyTexture?.(bark,'normalMap','bark-normal.jpg',[1,1]);
  const char=new THREE.MeshStandardMaterial({color:0x382217,emissive:0x361407,roughness:1});
  function logPose(i){
    const a=i*Math.PI/3;
    dummy.position.set(Math.cos(a)*.19,.28+(i%2)*.17,Math.sin(a)*.19);
    dummy.rotation.set(0,-a,Math.PI/2+(i%2?-.16:.16));
  }
  scatter(new THREE.CylinderGeometry(.152,.19,2.05,20),bark,6,logPose);
  scatter(new THREE.CylinderGeometry(.155,.155,.018,20),char,12,i=>{
    logPose(i>>1);dummy.translateY(i%2?1.03:-1.03);
  });
  const coal=new THREE.MeshStandardMaterial({color:0x3a1307,emissive:0xff4005,roughness:.94});
  scatter(new THREE.IcosahedronGeometry(1,1),coal,73,i=>{
    const a=i*2.399963,r=Math.sqrt(i/73)*1.04;
    dummy.position.set(Math.cos(a)*r,.165+.066*Math.sin(i*1.7),Math.sin(a)*r);
    dummy.rotation.set(i*.13,a,.17);
    dummy.scale.set(.10+.044*Math.cos(i*3),.067,.095);
  });

  const profile=new THREE.SplineCurve([[.045,0],[.32,.15],[.37,.43],[.23,.94],[.16,1.28],[.074,1.63],[0,1.94]]
    .map(([x,y])=>new THREE.Vector2(x,y))).getPoints(32);
  const tongues=scatter(new THREE.LatheGeometry(profile,20),fireMaterial(),13,i=>{
    const a=i*2.399963,r=.68*Math.sqrt(i/13);
    dummy.position.set(Math.cos(a)*r,.29,Math.sin(a)*r);
    dummy.rotation.set(.16*Math.cos(a),a,.12*Math.sin(a));
    const size=1.04-.66*r+.12*Math.cos(i*5);
    dummy.scale.set(size,size*(1.02+.23*Math.sin(i*3.7)),size);
  });
  tongues.renderOrder=1;
  const glow=new THREE.PointLight(0xff8b35,42,18,2);
  glow.position.set(0,1.25,0);fire.add(glow);

  const emberCount=54, geometry=new THREE.BufferGeometry();
  const attr=new THREE.BufferAttribute(new Float32Array(emberCount*3),3);
  const shades=new THREE.BufferAttribute(new Float32Array(emberCount*3),3);
  geometry.setAttribute('position',attr);geometry.setAttribute('color',shades);
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,2,0),3);
  const embers=new THREE.Points(geometry,new THREE.PointsMaterial({
    vertexColors:true,size:.059,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
  }));
  embers.renderOrder=2;fire.add(embers);
  return function updateCampfire(time) {
    const t=Number.isFinite(time)?time:0;
    setFireTime(t);
    const flicker=Math.sin(t*5.3)+.6*Math.sin(t*8.1)+.35*Math.cos(t*11.7);
    glow.intensity=39+4.4*flicker;
    coal.emissiveIntensity=.92+.22*flicker;
    for(let i=0;i<emberCount;i++){
      const phase=(t*(.23+.021*(i%9))+i*.618)%1,angle=i*2.399963+t*.36;
      const radius=.17+phase*(.5+.23*Math.sin(i));
      const brightness=Math.sin(phase*Math.PI)**1.5*(.75+.23*Math.cos(i+t*7));
      attr.setXYZ(i,Math.cos(angle)*radius+.3*phase,.45+phase*(2.3+.28*(i%6)),Math.sin(angle)*radius);
      shades.setXYZ(i,brightness*2.1,brightness*.66,brightness*.083);
    }
    attr.needsUpdate=true;shades.needsUpdate=true;
  };
}

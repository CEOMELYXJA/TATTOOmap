import * as THREE from 'three';
import { stoneMaterial } from './forest-floor.js?v=2';
import { fireMaterial, setFireTime } from './firelight.js?v=3';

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
  scatter(stone,stoneMaterial(0xffffff,'fire'),16,i=>{
    const a=i*Math.PI/8;
    dummy.position.set(Math.cos(a)*1.36,.16,Math.sin(a)*1.36);
    dummy.rotation.set(.21*Math.sin(i),-a,.17*Math.cos(2*i));
    dummy.scale.set(.26+.04*Math.cos(i*5),.24+.045*Math.sin(i*2),.31);
    return [0x746860,0x675d54,0x867565,0x514a46,0x685f56][i%5];
  });
  const bark=new THREE.MeshStandardMaterial({color:0x765346,roughness:1});
  applyTexture?.(bark,'map','bark.jpg',[1,1],true);
  applyTexture?.(bark,'normalMap','bark-normal.jpg',[1,1]);
  // Split wood reads as end grain on the sawn faces and bark on the
  // sloping shafts. Both ends share the same rings and radial checks.
  const pulse={value:0};
  bark.onBeforeCompile=shader=>{
    shader.uniforms.firePulse=pulse;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec4 vLog;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vLog=vec4(position,abs(normal.y));`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec4 vLog;\nuniform float firePulse;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 stem=vLog.xz/vec2(.164,.156);
        float woodAngle=atan(stem.y,stem.x+.0001);
        float radius=length(stem+vec2(.079,-.023))+.034*sin(5.*woodAngle)+.017*sin(12.*woodAngle);
        float inner=smoothstep(-.57,.50,vLog.y);
        float twist=woodAngle+.046*sin(10.*vLog.y)+.04*cos(22.*vLog.y+woodAngle);
        float fissure=.44+.23*sin(twist*13.+vLog.y*2.)+.19*sin(twist*31.+vLog.y*5.)+.143*sin(vLog.y*57.+woodAngle);
        float glow=inner*smoothstep(.644,.863,fissure);
        diffuseColor.rgb*=.36+.81*(1.-inner)+.42*fissure;
        if(vLog.w>.9){
          float rings=.49+.23*cos(radius*57.)+.21*cos(radius*34.);
          float cut=1.-smoothstep(.007,.043,abs(sin(woodAngle*3.+.07*sin(radius*16.))));
          float split=cut*smoothstep(.17,.58,radius);
          vec3 core=vec3(.39,.172,.063)*(.42+rings*.86);
          diffuseColor.rgb=mix(core,vec3(.031,.012,.007),max(split,smoothstep(.72,.98,radius)));
          glow=inner*(.29+rings*.36)+split*.04;
        }
        totalEmissiveRadiance+=vec3(1.43,.126,.004)*glow*(.87+.16*firePulse);`);
  };
  const logs=new THREE.CylinderGeometry(.139,.178,1.27,22,4);
  // Six toe ends rest on coals near the stone ring. The charred tips
  // lean together at the crown with gaps to expose the centre of the fire.
  scatter(logs,bark,6,i=>{
    const a=i*Math.PI/3+.18+.083*Math.cos(i*1.8);
    const tilt=.59+.074*Math.sin(i*2.27);
    const r=.586+.062*Math.sin(i*4.31);
    dummy.position.set(Math.cos(a)*r,.222+.635*Math.sin(tilt),Math.sin(a)*r);
    dummy.rotation.set(0,-a+.19,Math.PI/2-tilt,'YXZ');
  });
  // One batch of angular shale, soot chips and displaced stones softens
  // the outer edge of the pit. Each pebble sits on the local terrain.
  const shale=new THREE.MeshStandardMaterial({roughness:.97,flatShading:true});
  scatter(new THREE.IcosahedronGeometry(1,0),shale,181,i=>{
    const a=i*2.399963,r=1.48+1.08*(.5+.5*Math.sin(43.61*i))**1.88;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const scale=(.026+.096*(.5+.5*Math.sin(i*17.7))**2)*(1.72-.47*r);
    dummy.position.set(x,terrain(x,z)-fire.position.y+.09*scale,z);
    dummy.rotation.set(.28*Math.sin(i*1.71),a,.29*Math.cos(i));
    dummy.scale.set(1.43*scale,.42*scale,.83*scale);
    return [0x403835,0x56423a,0x271e1c,0x957963,0x272324,0x483934,0x352522][i%7];
  });
  const coal=new THREE.MeshStandardMaterial({color:0x2b201b,emissive:0xff3e07,roughness:.94,flatShading:true});
  coal.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying float vSpark;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vSpark=.45+.32*sin(dot(instanceMatrix[3].xz,vec2(51.,23.))+position.x*6.)+.24*position.y;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vSpark;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance*=smoothstep(.28,.83,vSpark)*vec3(1.63,.61+vSpark,1.);`);
  };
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
    dummy.position.set(Math.cos(a)*r,.236,Math.sin(a)*r);
    dummy.rotation.set(.16*Math.cos(a),a,.12*Math.sin(a));
    const size=1.07-.63*r+.17*Math.cos(i*5);
    dummy.scale.set(size,size*(1.02+.23*Math.sin(i*3.7)),size);
  });
  tongues.renderOrder=1;
  const glow=new THREE.PointLight(0xff8b35,42,18,2);
  glow.position.set(0,1.25,0);fire.add(glow);

  const emberCount=54, geometry=new THREE.BufferGeometry();
  const sparkTime={value:0};
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(emberCount*3),3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,2,0),3);
  const sparks=new THREE.PointsMaterial({size:.091,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  sparks.onBeforeCompile=shader=>{
    shader.uniforms.sparkTime=sparkTime;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float sparkTime;\nvarying float vEmber;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float i=float(gl_VertexID);
        float phase=fract(sparkTime*(.23+.021*mod(i,9.))+i*.618);
        float a=i*2.399963+sparkTime*.36;
        float r=.17+phase*(.5+.23*sin(i));
        transformed=vec3(cos(a)*r+.30*phase,.45+phase*(2.3+.28*mod(i,6.)),sin(a)*r);
        vEmber=pow(max(0.,sin(phase*3.14159)),1.5)*(.75+.23*cos(i+sparkTime*7.));`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vEmber;')
      .replace('#include <opaque_fragment>',`
        vec2 spark=(gl_PointCoord-.5)*vec2(2.6,1.84);
        diffuseColor.a*=1.-smoothstep(.08,1.,dot(spark,spark));
        outgoingLight=vec3(2.1,.66,.083)*vEmber;
        #include <opaque_fragment>`);
  };
  const embers=new THREE.Points(geometry,sparks);
  embers.renderOrder=2;fire.add(embers);
  return function updateCampfire(time) {
    const t=Number.isFinite(time)?time:0;
    setFireTime(t);
    const flicker=Math.sin(t*5.3)+.6*Math.sin(t*8.1)+.35*Math.cos(t*11.7);
    pulse.value=flicker;
    glow.intensity=41+4.8*flicker;
    coal.emissiveIntensity=.92+.22*flicker;
    sparkTime.value=t;
  };
}

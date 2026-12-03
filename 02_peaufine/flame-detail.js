import * as THREE from 'three';

// Rounded volumetric flames for tattoo motifs; these are not part of the landscape.
function flameGeometry() {
  const profile=new THREE.SplineCurve([
    new THREE.Vector2(.04,0),new THREE.Vector2(.25,.08),new THREE.Vector2(.36,.31),
    new THREE.Vector2(.31,.59),new THREE.Vector2(.23,.87),new THREE.Vector2(.17,1.14),
    new THREE.Vector2(.10,1.48),new THREE.Vector2(0,1.92)
  ]).getPoints(24);
  for(const point of profile) point.x=Math.max(0,point.x);
  const geometry=new THREE.LatheGeometry(profile,24),pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),t=y/1.92,bend=t*t;
    const x=pos.getX(i),z=pos.getZ(i);
    // Long, asymmetrical bends and gentle surface variation avoid a set of
    // identical lathed cones while keeping a continuous rounded volume.
    const ripple=1+.075*Math.sin(Math.atan2(z,x)*3+t*5)*Math.sin(Math.PI*t);
    pos.setX(i,x*ripple+bend*.22+.04*Math.sin(t*Math.PI)*t);
    pos.setZ(i,z*ripple+bend*.06);
  }
  pos.needsUpdate=true;geometry.computeVertexNormals();return geometry;
}
const shape=flameGeometry();
export function buildSculpturalFlame(body){
  for(const [x,y,z,sx,sy,sz,angle,base,tip] of [
    [-.40,.02,-.08,.67,.80,.70,-.20,'#a23e30','#da6d37'],
    [.36,.02,-.08,.68,.86,.70,.16,'#a94730','#df7c36'],
    [0,.01,-.12,.91,1.01,.84,-.07,'#b84931','#e88535'],
    [-.21,.03,.14,.37,.53,.42,-.22,'#e07a35','#efaa50'],
    [.19,.03,.14,.38,.59,.42,.13,'#e78d3b','#f5bd68'],
    [0,.04,.23,.29,.43,.34,-.08,'#f2a84f','#f8d18b']
  ]){
    const first=body.colors.length, low=new THREE.Color(base),high=new THREE.Color(tip),tone=new THREE.Color();
    body.add(shape,[x,y,z],[sx,sy,sz],base,[0,0,angle]);
    for(let i=first;i<body.colors.length;i+=3) {
      const t=THREE.MathUtils.clamp((body.positions[i+1]-y)/(1.92*sy),0,1);
      tone.copy(low).lerp(high,t*.72);
      body.colors[i]=tone.r;body.colors[i+1]=tone.g;body.colors[i+2]=tone.b;
    }
  }
}

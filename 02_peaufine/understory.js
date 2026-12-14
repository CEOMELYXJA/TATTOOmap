import * as THREE from 'three';

// Broad, cupped leaves in overlapping sprays, with a shaded heart and bright
// young shoots at the tips. One indexed shrub mesh is reused across a biome.
export function shrubGeometry(random, compact) {
  const positions=[],colors=[],indices=[];
  const leaf=(root,angle,rise,length,width,light)=>{
    const start=positions.length/3;
    const out=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
    const side=new THREE.Vector3(-out.z,0,out.x);
    const tilt=(random()-.5)*.77;
    function vertex(t,w,fold,shade){
      const point=root.clone().addScaledVector(out,length*t).addScaledVector(side,width*w);
      point.y+=length*(rise*t+.25*Math.sin(Math.PI*t)-.22*t*t)+width*(tilt*w+fold);
      positions.push(...point.toArray());
      colors.push(light*shade*(.88+.20*t),light*shade,light*shade*(1.03-.28*t));
    }
    vertex(0,0,0,.48);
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
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

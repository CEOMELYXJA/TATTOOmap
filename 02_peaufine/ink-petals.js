import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { hue, tau } from './sculpting.js?v=1';

// Each flower has its own plane and axis. Folded tips and lips can curl
// out of this plane while the vein coordinates stay attached to the tissue.
export function bloomFrame(origin,tilt=0,yaw=0,turn=0){
  const matrix=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt,yaw,turn,'YXZ'));
  const e=matrix.elements;
  return (x,y,z)=>[origin[0]+x*e[0]+y*e[4]+z*e[8],origin[1]+x*e[1]+y*e[5]+z*e[9],origin[2]+x*e[2]+y*e[6]+z*e[10]];
}

export class FoldedPetals extends Relief {
  constructor(){super();this.tissue=[];}

  blade(at,{angle:a,length:L,width:w,base,tip,root=0,z=0,rise=.26,cup=.214,
    curl=0,sweep=0,ridge=.074,flare=0,power=.727,bend=0,turnover=0,ruffle=.014,tilt=0,
    steps=13,sides=12,outline=.362}){
    const c=hue(base),bright=hue(tip),mixed=c.clone();
    const dx=Math.cos(a),dy=Math.sin(a);
    this.rows(steps,sides,(t,v,theta)=>{
      const u=Math.cos(theta),cross=Math.sin(theta),pulse=Math.sin(Math.PI*t);
      const width=w*(.007+Math.max(0,pulse)**power)*(.935+flare*(t-.5));
      const d=root+L*t-curl*L*t**3-width*.068*u*u+L*bend*Math.sin(Math.PI*t);
      const x=width*u+sweep*L*t*t;
      const lip=cup*(u*u-.21)+tilt*u-ridge*Math.cos(u*4.882);
      const h=z+L*(rise*t+.171*pulse*rise+tilt*.14*t*t-turnover*t**4)+width*(lip+.099*cross)+
        w*(ruffle*Math.sin(9.71*u+a*2.37+t*7.22)*t**3+.082*Math.sin(a*14.4+t*7.12)*pulse);
      const ky=.172+.733*t+.051*Math.sin(8*u+2*t)+.044*Math.cos(24*u+1.31*t);
      mixed.copy(c).lerp(bright,Math.max(0,Math.min(1,ky)));
      const edge=1-outline*Math.max(u**8,t**14);
      const k=edge*(.611+.412*t+.115*cross+.105*pulse+.067*Math.sin(u*9+t*3));
      this.point(...at(dx*d-dy*x,dy*d+dx*x,h),mixed,k);
      this.tissue.push((u+1)*.5,t,1);
    });
  }

  attach(batch,phase=0){
    if(!this.tissue.length)return;
    super.finish(batch);
    const span=batch.spans[batch.spans.length-1];
    span.petal=new THREE.Float32BufferAttribute(this.tissue,3);
    span.turn=phase;
  }
}

export function petalRing(petals,at,n,start,spec){
  for(let j=0;j<n;j++){
    const a=start+tau*j/n;
    petals.blade(at,{...spec,angle:a+.028*Math.sin(27.13*j+.56*n),
      length:spec.length*(.967+.063*Math.sin(j*8.98+.41*n)),
      width:spec.width*(1+.052*Math.cos(j*7.511)),
      rise:spec.rise+.037*Math.sin(12.78*j+31*a),
      tilt:(spec.tilt??.0)+.124*Math.sin(j*7.112+start)});
  }
}

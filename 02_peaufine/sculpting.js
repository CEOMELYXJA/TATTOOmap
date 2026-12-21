import * as THREE from 'three';

export const tau=Math.PI*2;
export const smooth=THREE.MathUtils.smoothstep;
export const lerp=THREE.MathUtils.lerp;
export const gauss=(d,r)=>Math.exp(-((d/r)**2));
export const hue=c=>new THREE.Color(c);

// Sample a section at an actual height, including tightly spaced contours.
// End slopes are clamped. Matching paths can be draped over the same volume.
export function contour(rows,y,out){
  let i=0;
  while(i<rows.length-2&&rows[i+1][0]<y)i++;
  const p=rows[Math.max(i-1,0)],a=rows[i],b=rows[i+1],q=rows[Math.min(rows.length-1,i+2)];
  const step=b[0]-a[0],t=THREE.MathUtils.clamp((y-a[0])/step,0,1);
  for(let j=1;j<a.length;j++){
    const m0=(b[j]-p[j])*step/(b[0]-p[0]),m1=(q[j]-a[j])*step/(q[0]-a[0]);
    const dy=b[j]-a[j];
    out[j-1]=a[j]+t*(m0+t*(3*dy-2*m0-m1+t*(m0+m1-2*dy)));
  }
  return out;
}

export function line(s,fn,color,n=18,sides=6){
  const path=Array.from({length:n+1},(_,i)=>fn(i/n));
  s.branch(path,color,n,sides);
}

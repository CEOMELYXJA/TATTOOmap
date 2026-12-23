import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau } from './sculpting.js?v=1';

// A double-sided raised section. The graphite edge stays readable along
// the silhouette and the narrow polished bevel follows every change of width.
export const colours={
  jet:'#191b26',ink:'#282838',slate:'#455264',gneiss:'#4f4954',smoke:'#686578',
  brass:'#b68961',shell:'#d9b997',biscuit:'#debda5',porcelain:'#f7e0c9',gilt:'#e4b880',
  blue:'#4a828a',veil:'#8a8f9a'
};
const {jet,ink,slate,porcelain}=colours;

export function stroke(s,points,tone=ink,r=.015,n=0,sides=6){
  const path=points.map(([x,y,z,w])=>[x,y,z??0,w??r]);
  s.branch(path,tone,n||Math.max(3,4*(path.length-1)),sides);
}

export function strip(s,path,colour=ink,edge=slate,count=0,sheen=.29){
  const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(p[0],p[1],p[2])));
  const c=hue(colour),rim=hue(edge),base=hue(jet),point=new THREE.Vector3(),d=new THREE.Vector3();
  const section=[[-1,0,base],[-.937,.51,c],[-.769,.86,rim],[-.649,.936,c],[0,1.15,c],
    [.668,.936,c],[.79,.86,rim],[.948,.543,c],[1,0,base],[.873,-.731,base],[0,-.841,c],[-.873,-.731,base]];
  let w=0,L=0;
  s.rows(count||Math.max(6,(path.length-1)*6),section.length,(t,u)=>{
    if(u===0){
      curve.getPoint(t,point);
      curve.getTangent(t,d);
      const a=t*(path.length-1),i=Math.min(path.length-2,Math.floor(a));
      w=path[i][3]+(path[i+1][3]-path[i][3])*(a-i);
      L=Math.max(1e-6,Math.hypot(d.x,d.y));
    }
    const [q,h,tint]=section[Math.round(section.length*u)];
    const thickness=Math.min(.056,w*.49+.003);
    s.point(point.x+q*w*d.y/L,point.y-q*w*d.x/L,point.z+h*thickness,tint,
      .72+sheen*h+.115*Math.sin(7*t+q*2.56));
  });
}

// An open setting, a cut stone and a single highlight. No extra scene nodes.
export function cab(s,x,y,z,r,tone=slate,n=12){
  const facets=[[.0,-.51,jet],[.853,-.349,jet],[1,0,ink],[.972,.282,tone],
    [.813,.471,tone],[.479,.631,tone],[0,.651,tone]];
  const palette=facets.map(p=>hue(p[2]));
  s.rows(facets.length-1,n,(t,u,a)=>{
    const i=Math.round(t*(facets.length-1)),[w,h]=facets[i];
    const b=a+(i%2)*.21;
    s.point(x+w*r*Math.cos(b),y+w*r*Math.sin(b),z+h*r,palette[i],.77+.321*Math.sin(3*a+7*t)+.19*t);
  });
  if(r>.035)s.stud(x-r*.344,y+r*.373,z+.586*r,r*.106,r*.102,r*.047,porcelain,6,4);
}

export function rosette(s,x,y,z,r,n=6,tone=ink){
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    s.stud(x+r*.573*Math.cos(a),y+r*.573*Math.sin(a),z,r*.35,r*.35,r*.235,tone,7,5);
  }
  cab(s,x,y,z+r*.123,r*.364,porcelain,7);
}

export function spiral(s,x,y,z,r,a0,turn,tone,thickness,flip=1){
  line(s,t=>{
    const a=a0+turn*t,d=r*(1-.953*t);
    return [x+flip*d*Math.cos(a),y+d*Math.sin(a),z+.028*Math.sin(Math.PI*t),thickness*(1-.751*t)];
  },tone,32,7);
}

export function diamond(s,x,y,z,w,h,colour=ink){
  const tone=hue(colour);
  s.rows(4,4,(t,u,a)=>{
    const k=[0,.907,1,.792,0][Math.round(t*4)],d=[-.03,-.023,.0,.018,.033][Math.round(t*4)];
    s.point(x-w*k*Math.sin(a),y+h*k*Math.cos(a),z+d,tone,.545+.508*t+.177*Math.cos(a));
  });
}

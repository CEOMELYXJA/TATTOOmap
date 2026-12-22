import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { hue, tau } from './sculpting.js?v=1';
import { bezel } from './brass-instruments.js?v=1';

const black='#18171c',dark='#34333a',steel='#727980',light='#c9cdd0',nickel='#989b9f',brass='#bb9259';
const zero=[0,0,0];

export function bolt(s,x,y,z,r,colour=nickel){
  bezel(s,x,y,z,r,[[1.17,0,dark],[1.17,.17,steel],[.95,.25,light],[.92,.32,dark],[.858,.732,colour],
    [.73,.878,light],[.34,.878,colour],[.315,.718,dark],[0,.709,black]],6);
}

// One continuous rim, including the roots and flanks of every tooth.
export function gear(s,x,y,z,r,teeth,spokes,rim,edge,phase=0){
  const sections=[[.608,-.081,dark],[.836,-.082,steel],[.866,-.062,rim],[.866,.046,steel],
    [.847,.072,edge],[.785,.077,rim],[.772,.064,edge],[.681,.067,rim],[.629,.076,edge],[.608,.04,dark],[.608,-.081,dark]];
  const colours=sections.map(row=>hue(row[2]));
  s.rows(sections.length-1,teeth*8,(t,u,a)=>{
    const i=Math.round(t*(sections.length-1)),[d,h]=sections[i];
    const tooth=[.0,.0,.016,.124,.134,.134,.124,.016][Math.round(u*teeth*8)%8];
    const w=r*(d+(i>0&&i<5?tooth:0)),b=phase+a;
    s.point(x+w*Math.cos(b),y+w*Math.sin(b),z+r*h,colours[i],.965+.106*Math.cos(5*b));
  });
  for(let i=0;i<spokes;i++){
    const a=phase+tau*i/spokes,dx=Math.cos(a),dy=Math.sin(a);
    const paint=hue(rim);
    s.rows(4,8,(t,u,b)=>{
      const d=(.109+.555*t)*r,w=r*(.087-.041*Math.sin(t*Math.PI))*Math.cos(b);
      s.point(x+dx*d-dy*w,y+dy*d+dx*w,z+r*.054*Math.sin(b),paint,.718+.453*Math.sin(b));
    });
  }
  bezel(s,x,y,z,r,[[0,-.094,steel],[.188,-.065,dark],[.191,.06,rim],[.169,.106,edge],
    [.134,.116,rim],[.104,.081,dark],[.0,.084,black]],teeth);
  bolt(s,x,y,z+.09*r,.102*r,edge);
}

const low=.616,R=.292,r=R*20/32,upper=1.761,z0=1.081;
const angle=Math.asin((R-r)/(upper-low)),run=(upper-low)*Math.cos(angle),cap=(Math.PI-2*angle)*r;
const length=run*2+cap+R*(Math.PI+2*angle),teeth=66,pitch=length/teeth;
const rate=5.42;

// The belt follows the common outer tangents of two different pulleys.
// Both pulleys and each ridge are driven by the same travelled distance.
function path(d){
  const arc=(a,y,w)=>[w*Math.cos(a),y+w*Math.sin(a),Math.cos(a),Math.sin(a)];
  d=(d+length)%length;
  if(d<run)return [R*Math.cos(angle)-Math.sin(angle)*d,low+R*Math.sin(angle)+Math.cos(angle)*d,Math.cos(angle),Math.sin(angle)];
  d-=run;
  if(d<cap)return arc(angle+d/r,upper,r);
  d-=cap;
  if(d<run)return [-r*Math.cos(angle)-Math.sin(angle)*d,upper+r*Math.sin(angle)-Math.cos(angle)*d,-Math.cos(angle),Math.sin(angle)];
  return arc(Math.PI-angle+(d-run)/R,low,R);
}
function ridges(shift){
  const s=new Relief(),tread=hue('#525159'),edge=hue('#77767a'),groove=hue('#212027');
  for(let j=0;j<teeth;j++)s.rows(4,6,(t,u)=>{
    const k=Math.round(u*6),i=Math.round(t*4);
    const [x,y,nx,ny]=path((j+shift+[-.423,-.305,-.229,.202,.283,.39,.456][k])*pitch);
    const h=[.022,.038,.049,.049,.042,.023,.021][k]*(i===0||i===4?.62:1);
    s.point(x+nx*h,y+ny*h,z0+[.012,.03,.099,.178,.201][i],k===3?edge:k<2||k>4?groove:tread,.86+.11*Math.cos(j*4));
  },true);
  return s;
}
export function rigBelt(mesh){
  const g=mesh.geometry,p=g.attributes.position.array,target=new Float32Array(ridges(1).positions);
  for(let k=0;k<p.length;k++)target[k]-=p[k];
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new THREE.BufferAttribute(target,3)];
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
}
export function turnBelt(obj,time){obj.morphTargetInfluences[0]=(time*rate)%1;}
export function drive(part){
  const rubber=new Relief();
  const lip=[[-.014,.008,black],[.024,.008,dark],[.029,.019,steel],[.026,.033,black],
    [.024,.172,black],[.031,.196,steel],[.024,.21,dark],[.015,.211,black],[-.017,.211,dark],[-.018,.191,black],[-.018,.008,black],[-.014,.008,black]];
  const tones=lip.map(e=>hue(e[2]));
  rubber.rows(teeth*2,lip.length-1,(t,u)=>{
    const [x,y,nx,ny]=path(t*length),k=Math.round(u*(lip.length-1)),[h,d]=lip[k];
    rubber.point(x+nx*h,y+ny*h,z0+d,tones[k]);
  },true);
  rubber.finish(part('belt-base',0,zero,'rope'));
  ridges(0).finish(part('belt-ridges',0,zero,'rope'));
  for(const [y,w,n] of [[low,R,8],[upper,r,6]]){
    const s=new Relief();
    bezel(s,0,0,0,w,[[0,-.12,steel],[.962,-.12,dark],[.967,.033,dark],[1,.044,light],
      [.98,.109,steel],[.924,.136,light],[.86,.14,nickel],[.821,.093,dark],[.795,.051,black],
      [.659,.051,dark],[.633,.098,nickel],[.548,.146,light],[.516,.139,steel],[.474,.084,dark],[0,.083,black]],44);
    for(let j=0;j<n;j++){
      const a=j*tau/n;
      bolt(s,Math.cos(a)*w*.714,Math.sin(a)*w*.714,.059*w,w*.102);
    }
    bolt(s,0,0,.122*w,w*.396,brass);
    s.finish(part('pulley',rate*pitch/w,[0,y,z0+.198],'mechanism'));
  }
}

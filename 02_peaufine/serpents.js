import * as THREE from 'three';

// Paths run from the thin tail to the nose. Depth changes keep the crossing
// in the sleeve and the two passes through the mouth physically separate.
const designs={
  'wix-upload-2026-067':{
    width:.095,rows:45,base:'#836d68',pattern:'#483e44',belly:'#e2c6a5',eye:'#d9a46e',
    path:[[.033,3.49,-.06],[-.011,3.26,-.045],[.097,3.10,.034],[-.106,2.814,.076],
      [-.128,2.635,.082],[.274,2.362,.113],[.313,2.195,.082],[-.202,1.871,-.043],
      [-.30,1.592,-.162],[-.037,1.475,-.17],[.551,1.505,-.093],[.683,1.31,.143],
      [.555,1.048,.244],[.157,.988,.189],[-.369,1.017,.281],[-.584,.89,.315],
      [-.48,.682,.283],[-.037,.604,.276],[.119,.381,.194],[.066,.238,.196],[.083,.022,.216]]
  },
  'wix-upload-2026-064':{
    width:.135,rows:46,base:'#8c7058',pattern:'#36313a',belly:'#d5bf97',eye:'#e8ba5c',
    path:[[.145,2.444,-.02],[-.189,2.34,-.074],[-.32,2.083,-.088],[-.054,1.849,-.15],
      [.424,1.414,-.205],[.375,1.105,.05],[-.132,1.077,.203],[-.55,1.366,.183],
      [-.517,1.785,.121],[-.135,1.954,.144],[.478,1.87,.232],[.745,1.543,.122],
      [.602,1.082,-.178],[.128,.818,-.24],[-.339,.445,.033],[-.332,.26,.202],
      [-.185,-.114,.21]]
  },
  'wix-upload-2024-040':{
    width:.117,rows:31,base:'#434348',pattern:'#211e27',belly:'#817369',eye:'#b4996b',
    path:[[.494,2.481,-.067],[.269,2.214,-.139],[-.345,2.22,-.05],[-.548,2.043,.082],
      [-.391,1.812,.137],[.349,1.627,.105],[.496,1.394,-.009],[.296,1.145,-.091],
      [-.343,1.037,-.1],[-.462,.781,.018],[-.154,.548,.12],[.095,.354,.227],[.104,-.016,.25]]
  }
};
export function serpent(b,workId){
  const design=designs[workId]||designs['wix-upload-2024-040'];
  const {width,rows,base,pattern,belly,eye,path}=design;
  const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
  const length=curve.getLength(),small=globalThis.matchMedia?.('(pointer: coarse)').matches;
  const segments=small?158:224,sides=small?16:24;
  const gloss=new THREE.Color(belly),ink=new THREE.Color(pattern),dorsal=new THREE.Color(base);
  const positions=[],flow=[],faces=[],colours=[],tone=new THREE.Color(),forward=new THREE.Vector3(0,0,1);
  const smooth=THREE.MathUtils.smoothstep;
  function frame(t){
    const axis=curve.getTangentAt(t),center=curve.getPointAt(t);
    const right=axis.clone().cross(forward).normalize();
    const out=right.clone().cross(axis).normalize();
    const dist=(1-t)*length/width;
    const skull=Math.exp(-(((dist-1.48)/1.08)**2));
    const taper=(.031+.969*smooth(t,0,.163))*(.07+.93*Math.sqrt(smooth(dist,0,.55)));
    const w=width*taper*(1+.61*skull-.168*smooth(dist,2,2.9)*(1-smooth(dist,3,5)));
    const h=width*taper*(.881+.182*skull);
    const local=(x,y,d=0)=>center.clone().addScaledVector(right,x*w)
      .addScaledVector(out,y*h).addScaledVector(axis,d*width).toArray();
    return {local,dist};
  }
  for(let i=0;i<=segments;i++){
    // Concentrate rings around the cranium and the rounded nose.
    const f=i/segments,t=f+.072*Math.sin(Math.PI*f);
    const {local,dist}=frame(t);
    for(let k=0;k<=sides;k++){
      const u=k/sides,a=u*2*Math.PI,v=Math.cos(a),lateral=Math.sin(a);
      const row=t*rows,mark=Math.cos(row*1.25+1.5*Math.abs(lateral))+.47*Math.sin(row*2.5);
      const ridge=.017*Math.cos(a*12+row*.35)*smooth(dist,2,4);
      const tip=1-smooth(dist,0,2.4);
      const bottom=Math.max(v,-.784-.093*tip);
      positions.push(...local(lateral*(1+ridge),bottom*(1+ridge)));
      flow.push(u*3,row/4,1+t);
      tone.copy(dorsal).lerp(ink,smooth(mark,-.07,.61)*.82*smooth(dist,.5,3.4));
      tone.lerp(gloss,1-smooth(v,-.62,-.07));
      if(dist<3.3&&Math.abs(lateral)>.58&&v>.04&&v<.69)tone.lerp(ink,.81);
      tone.multiplyScalar(.91+.105*v+.086*Math.cos(a*6+row*.34));
      colours.push(tone.r,tone.g,tone.b);
      if(i<segments&&k<sides){
        const j=i*(sides+1)+k;
        faces.push(j,j+1,j+sides+1,j+1,j+sides+2,j+sides+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('keratinFlow',new THREE.Float32BufferAttribute(flow,3));
  g.setIndex(faces);g.computeVertexNormals();
  // Average the two copies of the texture seam before baking the body.
  const n=g.attributes.normal;
  for(let i=0;i<=segments;i++){
    const j=i*(sides+1),v=new THREE.Vector3().fromBufferAttribute(n,j)
      .add(new THREE.Vector3().fromBufferAttribute(n,j+sides)).normalize();
    n.setXYZ(j,v.x,v.y,v.z);n.setXYZ(j+sides,v.x,v.y,v.z);
  }
  const first=b.colors.length;
  b.add(g,[0,0,0],[1,1,1],base);
  for(let i=0;i<colours.length;i++)b.colors[first+i]=colours[i];
  g.dispose();
  const head=frame(1-1.31*width/length).local,nose=frame(1-.51*width/length).local;
  const round=r=>[r*width,r*width,r*width];
  for(const sign of [-1,1]){
    b.ball(head(.792*sign,.59),round(.343),pattern);
    b.ball(head(.806*sign,.76),round(.245),eye);
    b.ball(head(.812*sign,.956),[.059*width,.164*width,.075*width],'#170f18');
    b.ball(head(.763*sign,1.011,.061),round(.058),'#f9ecd2');
    b.ball(nose(sign*.421,.863,.094),round(.095),'#27222b');
    const lip=[];
    for(let i=0;i<7;i++){
      const {local}=frame(1-(.165+.303*i)*width/length);
      lip.push(local(sign*.976,-.176-.148*Math.sin(i*.68)));
    }
    b.path(lip,width*.037,'#352a2c');
  }
  const root=nose(0,0,.411),joint=nose(0,0,1.028);
  b.rod(root,joint,width*.101,width*.059,'#a94c52');
  for(const side of [-1,1])b.rod(joint,nose(.232*side,.09,1.648),width*.065,.001,'#af5354');
}

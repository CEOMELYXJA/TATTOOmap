import * as THREE from 'three';

const tau=Math.PI*2,zero=[0,0,0],unit=[1,1,1];
const brass='#bb8552',edge='#f4d5a2',shadow='#51313a',ink='#302238';
function turned(profile) {
  return new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),56);
}
function polar(r,a,y){return [Math.sin(a)*r,y,Math.cos(a)*r];}

// Trace a fractured bottom bulb. Its rim, glints and crystal share the
// same profile, including the longer splinter on the right.
function shell(){
  const points=[],faces=[],rim=[];
  const profile=[[.37,2.94],[.42,2.90],[.472,2.79],[.488,2.66],[.465,2.54],
    [.41,2.43],[.32,2.33],[.20,2.23],[.104,2.14],[.070,2.06],[.073,1.98],
    [.12,1.89],[.207,1.80]];
  const sides=56,rows=profile.length;
  for(let i=0;i<=sides;i++){
    const a=tau*i/sides;
    for(const [r,y] of profile)points.push(...polar(r,a,y));
    const fracture=.20+.09*Math.sin(7*a)+.038*Math.cos(17*a)+.068*Math.sin(11*a);
    const tip=polar(.21+fracture*.76,a,1.80-fracture);
    points.push(...tip);rim.push(tip);
    if(i<sides)for(let j=0;j<rows;j++){
      const p=i*(rows+1)+j,q=p+rows+1;
      faces.push(p,p+1,q,q,p+1,q+1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
  const glass=new THREE.MeshPhongMaterial({color:0xb4d9e5,shininess:107,specular:0xffeed6,
    transparent:true,opacity:.135,depthWrite:false,side:THREE.DoubleSide});
  glass.forceSinglePass=true;
  // Thread-like striae follow the circumference and taper into the waist.
  // Using position avoids a seam at the back and another texture fetch.
  glass.customProgramCacheKey=()=> 'striae-1';
  glass.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vial;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvial=position;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vial;')
      .replace('#include <opaque_fragment>',`
        vec3 dir=normalize(vViewPosition);
        float glancing=1.-abs(dot(normal,dir));
        float band=vial.y*117.+vial.x*3.8+.73*sin(vial.z*15.+vial.x*9.);
        float thin=(.52+.48*sin(band))*(.58+.42*sin(.39*band+vial.z*5.3));
        float striae=thin*thin*(1.-smoothstep(.48,2.4,fwidth(band)));
        vec3 reflected=reflect(-dir,normal);
        float canopy=smoothstep(.31,.92,reflected.y);
        float rim=glancing*glancing;
        float line=1.-smoothstep(.032,.086,abs(reflected.x-.34*reflected.y+.09));
        float amber=1.-smoothstep(.06,.18,abs(reflected.x+.791));
        diffuseColor.a=clamp(.095+.656*rim+.33*line+.141*amber+.116*striae,0.,.96);
        outgoingLight=outgoingLight*vec3(.69,.85,.91)
          +vec3(.172,.343,.407)*(glancing+canopy*.28+striae*.42)
          +vec3(1.,.88,.717)*(.67*line+.369*amber);
        #include <opaque_fragment>`);
  };
  return {mesh:new THREE.Mesh(g,glass),rim,profile};
}

// Trace the splinters back up the wall instead of floating straight lines
// in front of the bulb. Each lip keeps its own sharp, broken silhouette.
function cracks(b,rim,profile){
  const fracture=(root,steps,colour)=>{
    let prev=rim[root],width=.006;
    for(const [a,y] of steps){
      let i=1;
      while(i<profile.length-1&&y<profile[i][1])i++;
      const [r0,y0]=profile[i-1],[r1,y1]=profile[i];
      const r=y<1.80?.21+.76*(1.80-y):r0+(r1-r0)*(y-y0)/(y1-y0);
      const p=polar(r+.0035,a,y);
      b.rod(prev,p,width,width*.78,colour);width*=.82;prev=p;
    }
  };
  fracture(5,[[.62,1.78],[.51,1.805],[.534,1.838],[.409,1.886],[.54,1.938]],'#7598ab');
  fracture(5,[[.573,1.779],[.458,1.815],[.345,1.834]],'#fff3dc');
  fracture(46,[[-1.17,1.755],[-1.075,1.797],[-1.142,1.87],[-1.42,1.90]],'#fff1d9');
  fracture(25,[[2.84,1.797],[2.73,1.833],[2.785,1.904]],'#b9e5e6');
}

function shard(b,x,y,rot,scale){
  const coords=[[-.038,.153],[.058,.198],[.051,-.019],[-.032,-.11],[-.058,.046]];
  const shape=coords.map(([u,v])=>[u*scale,v*scale]);
  const angle=new THREE.Euler(.172,.504,rot);
  b.poly(shape,.026,[x,y,.136],'#79a6b6',[angle.x,angle.y,angle.z]);
  const p=new THREE.Vector3(),contour=shape.map(([u,v])=>{
    p.set(u,v,.03).applyEuler(angle);return [x+p.x,y+p.y,.136+p.z];
  });
  for(let i=0;i<contour.length;i++)b.rod(contour[i],contour[(i+1)%5],.006,.004,i%3?'#e6fbff':shadow);
  b.rod(contour[0],contour[2],.005,.0015,'#fff3df');
}

function star(b,x,y,z,r,paint){
  const outline=[[0,1.26],[.24,.28],[.78,0],[.23,-.26],[0,-1.26],[-.23,-.26],[-.78,0],[-.24,.28]];
  const shape=scale=>outline.map(([u,v])=>[u*r*scale,v*r*scale]);
  b.poly(shape(1),.022,[x,y,z],ink,[0,0,-.15]);
  b.poly(shape(.76),.013,[x,y,z+.026],paint,[0,0,-.15]);
}

function constellation(b,points) {
  for(let i=0;i<points.length;i++){
    const p=points[i];
    if(i)b.rod(points[i-1],p,.008,.008,ink);
    b.ball(p,[.035,.035,.035],shadow);
    b.ball([p[0],p[1],p[2]+.021],[.024,.024,.024],'#fff0bd');
  }
}

// An edge-on nebula curves up beside a tilted spiral, echoing the pink,
// violet and turquoise wash in the photograph. One draw for all the grains.
function dust(random) {
  const p=[],c=[],data=[];
  const color=new THREE.Color();
  const grain=(x,y,z,size,paint,flow)=>{
    color.set(paint);
    p.push(x,y,z);c.push(color.r,color.g,color.b);data.push(size,flow,random());
  };
  const cloud=['#9b5087','#d4759e','#9678bc','#6db4c2','#93d4cb','#f3d486'];
  for(let i=0;i<1450;i++){
    const r=.009+.68*random()**.773;
    const a=6.81*Math.log(1+2.87*r)+(i%2)*Math.PI+(random()+random()-1)*(.538+r*.61);
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    grain(x,y,(random()-.5)*.13,.009+random()*.023,
      r<.12?'#fff7d8':i%7===0?'#955083':i%3?'#eeb979':'#ffdfaf',1);
  }
  for(let i=0;i<1360;i++){
    const t=random(),j=random();
    const width=.22+.13*Math.cos(t*4);
    grain(-.44+1.30*t+.46*Math.sin(t*3.6)+(j-.5)*width+(random()-.5)*.12,
      .20+t*2.19-(j-.5)*.23+.09*Math.cos(9*t),-.19+Math.sin(t*5)*.19+random()*.14,
      .012+random()*.045,cloud[Math.floor(j*cloud.length)],0);
  }
  // A few larger, faint grains soften the core like diluted tattoo ink.
  for(let i=0;i<168;i++){
    const r=.59*random()**1.59,a=6.81*Math.log(1+2.87*r)+(i%2)*Math.PI+random()-.5;
    grain(r*Math.cos(a),r*Math.sin(a),(random()-.5)*.13,.039+.075*random(),
      r<.18?'#ffd19b':r<.33?'#d88688':'#99528a',.75);
  }
  for(let i=0;i<126;i++){
    grain((random()-.5)*.064,random(),(random()-.5)*.072,.009+random()*.015,
      i%4===0?'#ffe2a7':'#d8985a',2);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setAttribute('grain',new THREE.Float32BufferAttribute(data,3));
  // Shader positions differ from the raw grain coordinates.
  g.boundingBox=new THREE.Box3(new THREE.Vector3(-.86,.04,-.62),new THREE.Vector3(1.03,2.65,.62));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mat=new THREE.ShaderMaterial({
    uniforms:{time:{value:0},halfHeight:{value:360}},vertexColors:true,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 grain;
      uniform float time, halfHeight;
      varying vec3 tint;
      varying float opacity;
      void main(){
        vec3 v=position;
        tint=color;
        opacity=.76+.19*sin(time*1.6+grain.z*37.0);
        if(grain.y>1.5){
          float drop=fract(position.y+time*.87);
          v.y=2.12-1.15*drop*drop;
          float travel=drop*drop;
          v.x-=.095*travel;
          v.x+=.026*sin(7.*drop+grain.z*17.)*travel;
          v.z+=.071*(grain.z-.5)*travel;
          tint*=1.+.48*travel;
        }else if(grain.y>.5){
          float a=time*.139+.039*sin(3.7*length(v.xy)-time*.41);
          vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy;
          v=vec3(r.x-.095,r.y*.69+.98,r.y*.72+v.z);
          tint*=1.32;
          if(grain.y<.91)opacity*=.212;
        }else{
          v.z+=.035*sin(v.y*7.0+time*.6);
          opacity*=.53;
        }
        vec4 view=modelViewMatrix*vec4(v,1.0);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(grain.x*projectionMatrix[1][1]*halfHeight/max(.1,-view.z),1.0,20.0);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float opacity;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,opacity*(1.0-smoothstep(.12,.50,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const viewport=new THREE.Vector4();
  mat.onBeforeRender=renderer=>{
    mat.uniforms.halfHeight.value=renderer.getCurrentViewport(viewport).w*.5;
  };
  const points=new THREE.Points(g,mat);
  points.userData.motion='falling-sand';
  return points;
}

export function makeHourglass(b){
  let seed=2416;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const {mesh,rim,profile}=shell();
  b.add(turned([[0,2.916],[.39,2.916],[.46,2.934],[.51,2.974],[.58,2.99],
    [.615,3.023],[.619,3.086],[.60,3.116],[.48,3.14],[.40,3.168],[0,3.17]]),zero,unit,brass);
  for(const [r,y,tone,width] of [[.436,2.94,shadow,.022],[.586,2.995,edge,.014],
      [.614,3.034,shadow,.012],[.602,3.105,edge,.018],[.475,3.14,shadow,.012]]){
    b.ring([0,y,0],r,width,tone,[Math.PI/2,0,0]);
  }
  for(let i=0;i<44;i++){
    const a=i*tau/44;
    b.rod(polar(.618,a-.023,3.051),polar(.618,a+.023,3.085),.008,.006,i%2?edge:shadow);
  }
  for(const side of [-1,1]){
    const x=side*.545;
    b.rod([x,2.995,0],[x,2.47,0],.042,.032,brass);
    for(const y of [2.92,2.85,2.52])b.ball([x,y,0],[.052,.026,.052],edge);
    b.poly([[0,.18],[.037,.12],[.028,-.04],[-.026,-.16],[-.034,.10]],.042,
      [x,2.34,-.018],brass,[0,0,-side*.14]);
  }
  // Curved upper reservoir, broken lip and separate bevelled glass shards.
  b.add(turned([[.003,2.03],[.055,2.10],[.10,2.157],[.21,2.26],[.31,2.35],
    [.373,2.411],[.29,2.422],[.12,2.404],[0,2.38]]),zero,unit,'#956146');
  const grit=new THREE.IcosahedronGeometry(1,0);
  for(let i=0;i<130;i++){
    const a=random()*tau,r=.34*Math.sqrt(random());
    b.add(grit,polar(r,a,2.389+.092*r),[.012,.009,.013],i%3?brass:edge,[a,r,3*a]);
  }
  for(let i=1;i<rim.length;i++)b.rod(rim[i-1],rim[i],.007,.007,i%3?'#bccce4':edge);
  for(const [angle,start,end,thickness] of [[.71,1,7,.014],[-1.17,2,6,.008],[.76,9,12,.006]]){
    b.path(profile.slice(start,end+1).map(([r,y])=>polar(r+.004,angle,y)),thickness,'#fff0d4');
  }
  cracks(b,rim,profile);
  for(const item of [[-.50,1.66,.45,.91],[.48,1.77,-.92,1.04],[.49,1.34,-.33,.79],[-.66,1.11,.75,.59],
      [.312,1.531,-1.02,.38],[-.328,1.26,.59,.42]])shard(b,...item);
  star(b,-.49,1.40,.20,.115,edge);star(b,.21,1.18,.42,.094,'#f8b07f');
  star(b,-.72,.88,.21,.076,'#f7ce92');star(b,.37,.71,.31,.118,'#fcdda6');
  star(b,-.29,.91,.45,.050,'#fff1cf');
  constellation(b,[[-.62,.49,0],[-.44,.42,.03],[-.35,.30,.055],[-.22,.15,.09],
    [-.26,.035,.12],[-.06,.05,.15],[.015,.168,.13],[-.22,.15,.09]]);
  constellation(b,[[.18,.54,-.01],[.37,.43,.04],[.44,.33,.09],[.60,.31,.02],[.55,.20,.02]]);
  const root=new THREE.Group();
  root.add(b.mesh(),mesh,dust(random));
  return root;
}

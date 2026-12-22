import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau, lerp } from './sculpting.js?v=1';
import { FoldedPetals, bloomFrame } from './ink-petals.js?v=1';
import { bezel } from './brass-instruments.js?v=1';

const ink='#252432',dark='#42384a',metal='#8b7a89',silver='#c5b4ae',light='#f6e9d5';
const rose='#c99288',dusk='#796274',moon='#d4ceda',teal='#62978e',blue='#86a7b7',zero=[0,0,0];

// Milky faceted drops are caught in a wire rim. Internal rings break up
// the highlights when a chain is seen obliquely.
function drop(s,x,y,z,r,col=blue){
  const colour=hue(col),rim=hue(light);
  const profile=[[0,-1.391],[.516,-.978],[.611,-.548],[.496,-.164],[.214,.292],[0,.773]];
  s.rows(profile.length-1,9,(t,u,a)=>{
    const i=Math.round(t*(profile.length-1)),[w,h]=profile[i];
    s.point(x+r*w*Math.cos(a),y+r*h,z+r*w*Math.sin(a),i===1?rim:colour,.631+.437*Math.sin(a*3)+.326*t);
  });
}
function filigree(s,x,y,z,side,k,buds){
  for(const [dx,dy,rad,phase] of [[.657,.302,.121,-.32],[.42,.509,.111,.864],[.669,-.092,.103,1.62],[.24,-.532,.112,2.231]]){
    const f=t=>{
      const a=phase+6.031*t,w=rad*(1-t*.851);
      return [x+side*k*(dx+w*Math.cos(a)),y+k*(dy+w*Math.sin(a)),z+k*.012*t,k*(.014-.007*t)];
    };
    line(s,f,dark,24,6);
    const p=f(1);
    s.stud(...p.slice(0,3),.018*k,.018*k,.011*k,silver,6,4);
  }
  s.branch([[x+side*.32*k,y-.471*k,z,.016*k],[x+side*.528*k,y-.283*k,z,.02*k],
    [x+side*.597*k,y+.211*k,z,.018*k],[x+side*.752*k,y+.528*k,z,.013*k],
    [x+side*.781*k,y+.855*k,z,.001]],dark,27,6);
  for(let j=0;j<6;j++){
    const y0=y+(.313+.087*j)*k,x0=x+side*(.631+.034*j)*k;
    const dx=side*k*(j%2?.144:-.057),dy=k*(.133+.021*(j%3));
    const metalPaint=hue(j%2?metal:rose);
    s.rows(10,7,(t,u,a)=>{
      const w=.036*Math.max(0,Math.sin(Math.PI*t))**.751*k;
      s.point(x0+dx*t+side*.026*k*Math.sin(t*3)+w*Math.cos(a),y0+dy*t,
        z+.018*k*Math.sin(3*t)+w*.541*Math.sin(a),metalPaint,.611+.47*t);
    });
  }
  for(let j=0;j<24;j++){
    const a=(.278+j*.044)*Math.PI,w=.678+.119*Math.cos(4*a),r=(j%6===0?.017:.008)*k;
    s.stud(x+w*k*side*Math.sin(a),y+w*k*Math.cos(a),z,r,r,r,metal,6,4);
  }
  drop(buds,x+side*.69*k,y-.347*k,z,.04*k);
}

function lunarArc(b,part){
  const s=new Relief(),stones=new Relief(),base=hue(moon),shadow=hue(dusk),paint=base.clone();
  const at=bloomFrame([.379,3.901,-.138],-.061,-.214,.529);
  const rim=(t,u)=>{
    const a=lerp(.316*Math.PI,1.684*Math.PI,t),w=.386;
    const outer=[w*Math.cos(a),w*Math.sin(a)];
    const inner=[.284+.337*Math.cos(lerp(.565*Math.PI,1.435*Math.PI,t)),.337*Math.sin(lerp(.565*Math.PI,1.435*Math.PI,t))];
    const v=Math.sin(Math.PI*t)**.459*u;
    return [lerp(outer[0],inner[0],v),lerp(outer[1],inner[1],v)];
  };
  s.rows(59,24,(t,v,a)=>{
    const u=.5+.5*Math.cos(a),[x,y]=rim(t,u);
    paint.copy(base).lerp(shadow,.774*u**2+.098*Math.sin(8.18*t));
    s.point(...at(x,y,.091*Math.sin(a)*Math.sin(Math.PI*t)**.616),paint,.861+.123*Math.cos(t*7.831));
  });
  for(const i of [0,1])line(s,t=>[...at(...rim(t,i),0),.009],dark,57,6);
  for(let j=0;j<183;j++){
    const u=(.618033989*j)%1,w=Math.abs(Math.sin(j*12.31)),r=.004+.012*w*w;
    const x=.148+1.03*Math.cos(4.952*u+.26)*(.559+.394*Math.sin(j*4.44)**2);
    const y=3.728+.548*Math.sin(4.952*u+.26)*(.482+.556*Math.sin(j*3.4)**4);
    const z=-.196-.228*Math.sin(j*.845)**2;
    if((x-.379)**2+(y-3.901)**2<.172)continue;
    s.stud(x,y,z,r,r,r,j%3?dark:metal,5,3);
    if(j%13===0){
      stones.stud(x,y,z,.021,.021,.018,light,7,5);
      for(let i=0;i<2;i++)s.branch([[x-.043*i,y-.054*(1-i),z,.003],[x,y,z,.013],[x+.043*i,y+.054*(1-i),z,.003]],silver,6,5);
    }
  }
  stones.finish(part('starlight',0,zero,'skull'));
  s.finish(b);
}

function quills(s,part){
  const inked=hue(metal),cream=hue(light),mix=cream.clone();
  for(const side of [-1,1]){
    for(let tier=0;tier<2;tier++)for(let j=0;j<9-tier;j++){
      const v=j/8,x=.541+.151*v-.146*tier,y=2.966+.136*v+.086*tier;
      const dx=1.231+.189*Math.sin(v*2.681)-.212*tier-x;
      const dy=.019+(.693-.11*side)*v+.042*tier;
      const h=.071+.01*tier,z=-.064+.109*tier-.018*j;
      const pt=(t,q)=>{
        const w=q*h*Math.sin(t*Math.PI)**.613;
        return [side*(x+dx*t+.087*Math.sin(t*Math.PI)-w*dy),y+dy*t-.147*Math.sin(t*Math.PI)+w*dx,
          z+.136*Math.sin(Math.PI*t)-.055*t-.031*q*q];
      };
      s.rows(15,10,(t,u,a)=>{
        const p=pt(t,Math.cos(a));
        mix.copy(inked).lerp(cream,.294+.517*t-.172*Math.cos(2*a));
        s.point(p[0],p[1],p[2]+.013*Math.sin(a),mix,.794+.147*Math.sin(a));
      });
      line(s,t=>[...pt(t,1),.011-.007*t],dark,13,5);
      line(s,t=>[...pt(t,0),.011-.01*t],silver,14,5);
    }
    s.branch([[side*.138,2.897,.043,.041],[side*.584,2.888,.07,.057],[side*.848,2.992,-.052,.045],
      [side*.943,3.334,-.159,.005]],metal,25,7);
  }
  s.finish(part('quills',0,zero,'bird'));
}

function wingedLotus(b,part){
  const petals=new FoldedPetals(),at=bloomFrame([.01,2.889,.073],.049,-.085,.027);
  quills(new Relief(),part);
  for(const side of [-1,1]){
    for(const [i,a] of [.067,.413,.826,1.177].entries()){
      petals.blade(at,{angle:side>0?a:Math.PI-a,length:.743+.053*Math.sin(i*3.67),width:.213,root:.026,
        z:i*.016,rise:.082,cup:.527,curl:.061,power:.786,sweep:side*.028,base:dusk,tip:moon,outline:.643});
    }
    for(let i=0;i<3;i++){
      const a=-.239+.57*i;
      petals.blade(at,{angle:side>0?a:Math.PI-a,length:.564-.05*i,width:.184,
        z:.151+i*.018,rise:.184,cup:.516,curl:.073,power:.852,sweep:side*.128,base:dusk,tip:light,outline:.68});
    }
    petals.blade(at,{angle:side<0?3.904:-.766,length:.244,width:.108,z:.196,
      rise:.083,cup:.518,base:metal,tip:moon});
  }
  for(const [length,w,z,base] of [[.831,.213,.137,metal],[.449,.196,.288,rose]]){
    petals.blade(at,{angle:Math.PI*.5,length,width:w,z,rise:.114,cup:.561,curl:.064,base,tip:light,outline:.667});
  }
  petals.attach(b,.692);
}

function medallion(s,part){
  const y=1.668,z=.014,r=.444;
  const gems=new Relief(),bands=new Relief();
  for(const side of [-1,1])filigree(s,0,y,-.086,side,.916,gems);
  for(let i=0;i<10;i++){
    const a=tau*i/10,dx=Math.sin(a),dy=Math.cos(a);
    const pt=(u,v,h=0)=>[dx*v+dy*u,y+dy*v-dx*u,z+h];
    for(let j=0;j<2;j++){
      const d=.247-.079*j;
      const path=[pt(-d*.636,.388),pt(-d*.597,.486),pt(-d*.28,.541-.044*j),
        pt(0,.651-.087*j),pt(.32*d,.543-.044*j),pt(d*.592,.478),pt(.622*d,.388)];
      s.branch(path.map(p=>[...p,.016-.005*j]),j===0?dark:rose,18,6);
    }
    for(let j=0;j<5;j++){
      const q=Math.PI*j/4;
      s.stud(...pt(.071*Math.cos(q),.46+.042*Math.sin(q),.017),.012,.012,.011,light,6,4);
    }
    gems.stud(...pt(0,.527,.019),.026,.026,.023,i%2?blue:teal,8,5);
  }
  bezel(s,0,y,z,r,[[.78,-.079,metal],[.856,-.071,dark],[.967,-.05,silver],[1,-.013,dark],
    [.993,.029,silver],[.974,.051,light],[.921,.092,metal],[.895,.089,rose],[.849,.062,dark],
    [.828,.051,metal],[.814,-.051,dark],[.78,-.079,metal]]);
  for(let j=0;j<56;j++){
    const a=tau*j/56;
    s.stud(.931*r*Math.cos(a),y+.931*r*Math.sin(a),z+.04,.012,.012,.01,j%2?dark:light,6,4);
  }
  // Weave the five lines across one another, with one tip pointing down.
  for(let j=0;j<5;j++){
    const a=j*2*tau/5-.5*Math.PI+.131,b=a+2*tau/5;
    const pt=(t,h,w)=>[r*.886*lerp(Math.cos(a),Math.cos(b),t),y+r*.886*lerp(Math.sin(a),Math.sin(b),t),
      z+.047+.043*Math.sin(t*tau*1.997)+h,w];
    line(s,t=>pt(t,0,.022),ink,25,7);
    line(s,t=>pt(t,.022,.005),silver,25,5);
  }
  // Closed band with a raised crossover connecting the flower to the star.
  const loop=(t,q)=>{
    const a=t*tau,dx=.526*Math.cos(a),dy=.349*Math.cos(2*a);
    const len=Math.hypot(dx,dy),w=.049*q/len;
    return [.526*Math.sin(a)-dy*w,2.485+.174*Math.sin(2*a)+dx*w,.051+.089*Math.cos(a)];
  };
  const edge=hue(dark),polish=hue(silver);
  bands.rows(71,12,(t,u,a)=>{
    const p=loop(t,Math.cos(a));
    bands.point(p[0],p[1],p[2]+.019*Math.sin(a),Math.abs(Math.cos(a))>.755?edge:polish,.825+.176*Math.sin(a));
  });
  for(const q of [-1,1])line(s,t=>[...loop(t,q),.009],ink,66,6);
  for(let j=0;j<6;j++){
    const y0=2.186+j*.129;
    s.hoop(0,y0,-.014,.072,.012,j%2?dark:metal,17,5);
  }
  bands.finish(part('infinity-ribbon',0,zero,'mechanism'));
  for(let j=0;j<3;j++){
    const h=.382*j;
    drop(gems,-.936+h,2.624+.092*Math.sin(j*2.496),-.054,.047);
    drop(gems,.936-h,2.624+.092*Math.sin(j*2.496),-.054,.047);
  }
  for(const side of [-1,1]){
    s.branch([[.386*side,2.87,-.082,.013],[.737*side,2.826,-.041,.023],[.97*side,2.772,-.061,.01],
      [.935*side,2.664,-.055,.009]],dark,15,6);
    for(let j=1;j<=2;j++){
      const dx=side*(.936-.382*j),h=2.649+.092*Math.sin(j*2.496);
      s.branch([[dx,2.87,-.056,.008],[dx,h,-.054,.006]],silver,6,5);
    }
  }
  const stones=part('cabochons',0,zero,'skull');
  gems.finish(stones);
}

const fulcrum=.791,span=.406;
function suspension(s,part){
  const yoke=new Relief(),stones=new Relief();
  for(const side of [-1,1]){
    yoke.branch([[0,0,0,.019],[side*.133,.048,0,.016],[side*.234,-.013,.018,.021],
      [side*.353,.041,.003,.014],[side*span,0,0,.011]],dark,15,6);
    yoke.hoop(side*span,0,.003,.036,.011,metal,16,6);
    yoke.branch([[0,.047,.007,.013],[side*.087,.113,.007,.014],[side*.122,.071,.007,.018],
      [side*.103,.01,.007,.008]],rose,12,5);
    const pan=new Relief(),metalPaint=hue(metal),rim=hue(light);
    for(let j=0;j<3;j++){
      const a=tau*j/3+.522;
      const pt=t=>[.172*t*Math.cos(a),-.289*t,.172*t*Math.sin(a)];
      line(pan,t=>[...pt(t),.006],dark,7,5);
      for(let k=0;k<6;k++)pan.stud(...pt((k+.5)/6),.009,.012,.009,silver,6,4);
    }
    pan.rows(9,32,(t,u,a)=>{
      const r=.181*t;
      pan.point(r*Math.cos(a),-.371+.081*t**2,r*Math.sin(a),t>.89?rim:metalPaint,.624+.433*t);
    });
    for(const [d,w,h,c] of [[.182,.011,-.288,dark],[.174,.008,-.303,rose],[.092,.009,-.354,dark]]){
      line(pan,t=>[d*Math.cos(t*tau),h,d*Math.sin(t*tau),w],c,32,6);
    }
    pan.branch([[0,-.362,0,.016],[0,-.412,0,.009]],dark,4,6);
    drop(pan,0,-.432,0,.039,rose);
    pan.finish(part('pan',side,[side*span,fulcrum,.091],'mechanism'));
  }
  s.hoop(0,fulcrum,.127,.067,.017,metal,27,7);
  stones.stud(0,fulcrum,.131,.047,.047,.047,teal,12,8);
  yoke.finish(part('yoke',0,[0,fulcrum,.091],'mechanism'));
  for(let j=0;j<15;j++){
    const y=.131+.069*j;
    s.hoop(0,y,.076,.045,.008,j%2?metal:dark,15,5);
    if(j%3===0)stones.stud(0,y,.086,.021,.021,.02,blue,8,5);
  }
  drop(stones,0,.078,.083,.054,teal);
  drop(stones,0,.314,.097,.066,blue);
  stones.finish(part('chain-stones',0,zero,'skull'));
}

export function animateScales(mesh,side,t){
  const a=.127*Math.sin(t*.846)+.044*Math.sin(t*1.883+.91);
  if(side){
    // Each chain hangs vertically while both supports follow the rotating beam.
    mesh.position.x=side*span*Math.cos(a);
    mesh.position.y=fulcrum+side*span*Math.sin(a);
  }else mesh.rotation.z=a;
}

export function talisman(b,part,code){
  if(code==='lotus'){wingedLotus(b,part);return;}
  if(code==='moon'){lunarArc(b,part);return;}
  const s=new Relief();
  medallion(s,part);
  suspension(s,part);
  s.finish(b);
}

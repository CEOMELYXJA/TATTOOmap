import { Relief } from './woodland-relief.js?v=2';
import { line, tau } from './sculpting.js?v=1';
import { Spray } from './floral-spray.js?v=1';
import { lionessCoat, lionessEar } from './regal-fur.js?v=1';
import { lionessEyes } from './lion-portrait.js?v=5';

export const lionessId='wix-upload-2024-046',wireId='wix-upload-2024-040';
const night='#27262b',dark='#46444a',mid='#727178',grey='#a6a4a0',bone='#dbd9d2',white='#eeeae4';

export function lionessFace(b,part){
  lionessCoat(b);
  const wet=lionessEyes(b,part),s=new Relief();
  b.ball([0,.824,.384],[.245,.135,.166],'#b4b0ab');
  for(const sign of [-1,1]){
    lionessEar(s,sign);
    // Separate whisker pads, curved tear stripes and a recessed nostril.
    b.ball([sign*.177,.977,.419],[.215,.162,.177],'#b8aea3');
    s.branch([[sign*.133,1.413,.465,.016],[sign*.143,1.337,.461,.019],[sign*.162,1.213,.466,.014],
      [sign*.237,1.136,.479,.002]],dark,16,6);
    s.branch([[sign*.103,1.551,.443,.004],[sign*.186,1.579,.417,.013],
      [sign*.289,1.621,.364,.009],[sign*.359,1.691,.275,.001]],mid,14,6);
    for(let j=0;j<4;j++){
      const h=.029*j;
      s.branch([[sign*(.234+h),1.34-h,.421-.52*h,.002],
        [sign*(.335+h),1.316-h,.395-.74*h,.009],[sign*(.448+h),1.36-h,.324-.918*h,.002]],j%2?grey:mid,10,6);
    }
    for(let i=0;i<12;i++){
      const row=Math.floor(i/4),col=i%4,x=.115+col*.064+row*.011,y=1.028-.046*row+.007*Math.sin(i);
      const z=.419+.178*Math.sqrt(Math.max(.01,1-((x-.177)/.215)**2-((y-.977)/.162)**2));
      s.stud(sign*x,y,z,.011,.008,.006,mid,8,5);
      if(col===0||i===2||i===9)continue;
      const end=.739+.057*col+.023*Math.sin(1.31*i);
      s.branch([[sign*x,y,z,.0057],[sign*(x+.157),y+.024,.635,.005],
        [sign*(end*.804),y+.048-row*.033,.602,.0035],
        [sign*end,y+.057-row*.08-.027*col,.513,.0007]],i%3?bone:mid,17,5);
    }
    wet.ball([sign*.084,1.119,.61],[.065,.035,.029],night,[0,sign*.33,sign*.21]);
    wet.path([[sign*.027,1.121,.642],[sign*.08,1.141,.635],[sign*.122,1.124,.626]],.007,mid);
    s.branch([[0,.892,.585,.013],[sign*.079,.851,.552,.014],[sign*.183,.845,.551,.011],
      [sign*.306,.883,.51,.001]],night,12,6);
  }
  wet.ball([0,1.117,.564],[.162,.101,.079],'#3e393b');
  wet.ball([0,1.061,.584],[.079,.065,.055],dark);
  s.branch([[0,1.065,.621,.014],[0,.987,.606,.011],[0,.893,.581,.01]],dark,11,7);
  s.finish(b);
}

export function lionessFlowers(b,part){
  const p=new Spray();
  const frame=new Relief();
  // The thin rectangular ink frame passes behind the ears and blossoms.
  for(const sign of [-1,1]){
    const x=sign*.811;
    frame.branch([[0,1.854,-.241,.008],[x*.55,1.854,-.241,.008],[x,1.854,-.241,.008]],night,3,7);
    frame.branch([[x,1.854,-.241,.008],[x,1.2,-.241,.008],[x,.4,-.241,.008]],night,3,7);
    frame.branch([[x,.4,-.241,.008],[x*.5,.4,-.241,.008],[0,.4,-.241,.008]],night,3,7);
  }
  frame.finish(b);
  p.stem([[-.896,.373,.12],[-.50,.257,.27],[.029,.208,.27],[.462,.309,.271],
    [.806,.63,.11],[.843,1.04,.021],[.689,1.391,-.148]],.033,dark);
  p.stem([[-.397,.312,.158],[-.735,.582,.096],[-.775,1.204,-.082]],.024,mid);
  for(const [x,y,X,Y,w,bend] of [[.61,.431,.994,.606,.082,.21],[.759,.68,.997,1.156,.121,-.08],
    [.77,.828,.584,1.267,.095,.211],[-.451,.287,-.923,.12,.105,.115],
    [-.645,.544,-1.035,.811,.11,-.057],[-.686,.713,-.848,1.422,.129,.12],
    [.337,.279,.894,.126,.115,-.098],[-.321,.324,-.123,.674,.12,.183]]){
    p.leaf([x,y,.105],[X,Y,.113],w,bend,grey,dark);
  }
  for(const [x,y,z,r,turn,yaw] of [[-.67,.694,.289,.37,.38,-.31],[-.074,.338,.366,.344,.858,.185],[.628,.577,.341,.437,.039,.27]]){
    const frame=p.flower(x,y,z,r,{n:5,base:dark,tip:grey,turn,yaw,tilt:.289,point:.387,
      width:.478,depth:.196,sweep:.105,curl:.124,ruffle:.103,outline:.684,heart:false});
    p.pistils(frame,r,21,r*.191,1.16,.20,white);
    p.s.stud(...frame(0,0,.019),r*.096,r*.087,r*.087,dark,11,7);
  }
  p.finish(b,part);
}

export function climbingRose(b,part){
  const p=new Spray();
  p.stem([[.146,.431,-.159],[-.321,.912,-.244],[-.089,1.571,-.26],
    [.152,2.124,-.201],[.082,2.678,-.131]],.038,dark);
  for(const [x,y,X,Y,w,bend] of [[-.21,1.267,-.69,1.5,.129,-.185],[-.181,1.413,.49,1.693,.127,-.12],
    [.125,2.117,.918,2.303,.198,.13],[.11,2.216,.645,2.987,.172,-.104],
    [.031,2.473,-.731,2.842,.206,.12],[-.037,2.362,-.834,2.131,.158,-.172]]){
    p.leaf([x,y,-.221],[X,Y,-.172],w,bend,grey,dark);
  }
  p.flower(.082,2.626,-.021,.784,{n:11,layers:5,turn:.32,tilt:.106,yaw:-.178,base:night,tip:bone,
    point:.526,width:.523,depth:.224,sweep:.283,curl:.279,ruffle:.097,outline:.674,flare:.969});
  p.finish(b,part,.682);
}

// Two wound strands with small wire collars at the barbs. Use a compressed
// helix around the existing snake path, with real front and rear passes.
export function forearmWire(b){
  const wire=new Relief();
  const axis=(t,q=0,v=0)=>{
    const a=t*tau*2,x=.696+.028*Math.cos(a*3),z=.443+.037*Math.sin(a*2);
    return [(x+q)*Math.cos(a),.312+t*1.893+v,(z+q)*Math.sin(a)-.048];
  };
  for(const side of [-1,1]){
    const strand=(t,d=0)=>{
      const turn=t*tau*16;
      return axis(t,side*.015*Math.sin(turn)+d,side*.015*Math.cos(turn));
    };
    line(wire,t=>[...strand(t),.014],side<0?dark:mid,256,7);
    line(wire,t=>[...strand(t,.012),.0033],side<0?mid:bone,256,5);
  }
  for(let j=0;j<14;j++){
    const t=(j+.5)/14;
    line(wire,u=>{
      const a=u*tau*2.132+j*.21;
      return [...axis(t+(u-.5)*.008,.034*Math.cos(a),.035*Math.sin(a)),.008];
    },mid,28,6);
    for(const side of [-1,1]){
      const a=t*tau*2;
      const x=side*.091*Math.sin(a),z=-side*.074*Math.cos(a);
      const p=axis(t,.013*side,.017*side);
      wire.branch([[...p,.014],[p[0]+x*.41,p[1]+side*.047,p[2]+z*.32,.014],
        [p[0]+x,p[1]+side*.112,p[2]+z,.0006]],side<0?dark:grey,8,6);
    }
  }
  wire.finish(b);
}

import * as THREE from 'three';

// Rounded, closed surfaces for tattoo ornaments; geometries are shared by
// the existing batcher and do not introduce extra per-object draw calls.
function heartGeometry() {
  const positions=[],indices=[],rings=24,segments=112;
  const layer=(rings+1)*(segments+1);
  for(let side=0;side<2;side++) for(let row=0;row<=rings;row++){
    const r=row/rings,depth=(.012+.32*Math.sqrt(Math.max(0,1-r*r)))*(side?-1:1);
    for(let i=0;i<=segments;i++){
      const a=i/segments*Math.PI*2;
      const x=r*1.024*Math.sin(a)**3;
      const y=r*.065*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a));
      // Gently full lobes and a rounded taper keep the silhouette sculptural.
      const fullness=1+.035*Math.cos(a*2)*r;
      positions.push(x,y,depth*fullness);
      if(row<rings&&i<segments){
        const n=side*layer+row*(segments+1)+i,m=n+segments+1;
        if(side) indices.push(n,m,n+1,n+1,m,m+1);
        else indices.push(n,n+1,m,n+1,m+1,m);
      }
    }
  }
  for(let i=0;i<segments;i++){
    const a=rings*(segments+1)+i,b=a+1,c=a+layer,d=b+layer;
    indices.push(a,b,c,b,d,c);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function lipsGeometry() {
  const positions=[],indices=[],columns=72,rows=16;
  const layer=(columns+1)*(rows+1);
  for(let lip=0;lip<2;lip++) for(let back=0;back<2;back++){
    const start=(lip*2+back)*layer,sign=lip?-1:1;
    for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
      const v=row/rows,u=col/columns*2-1,envelope=Math.pow(Math.max(0,1-u*u),.68);
      // The upper and lower surfaces part at the centre, exposing the
      // recessed mouth and teeth rather than overlapping as a closed mask.
      const seam=1+sign*.095*envelope+.012*Math.cos(u*Math.PI*.5);
      const bow=lip?(.94+.06*Math.cos(u*Math.PI)):(.88+.12*Math.cos(u*Math.PI*2));
      const y=seam+sign*(lip?.33:.29)*bow*envelope*v;
      // Very fine creases follow the lip curvature without separate lines.
      const folds=1+(.018*Math.cos(u*39+lip*.8)+.009*Math.sin(u*73-v*3))*Math.sin(Math.PI*v);
      const depth=.095+(back?-1:1)*.17*Math.sin(Math.PI*v)*envelope*folds;
      positions.push(u*.98,y,depth);
      if(row<rows&&col<columns){
        const a=start+row*(columns+1)+col,b=a+columns+1;
        if((lip+back)%2) indices.push(a,b,a+1,a+1,b,b+1);
        else indices.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function sailGeometry(a,b,c,fullness) {
  const positions=[],indices=[],columns=24,rows=24,layer=(columns+1)*(rows+1);
  for(let back=0;back<2;back++) for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    const v=row/rows,u=col/columns;
    const left=[THREE.MathUtils.lerp(a[0],c[0],v),THREE.MathUtils.lerp(a[1],c[1],v)];
    const right=[THREE.MathUtils.lerp(b[0],c[0],v),THREE.MathUtils.lerp(b[1],c[1],v)];
    const x=THREE.MathUtils.lerp(left[0],right[0],u),y=THREE.MathUtils.lerp(left[1],right[1],u);
    const envelope=Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
    // A billowing sail has broad folds and a softly curved tensioned edge.
    const folds=.012*Math.sin(v*Math.PI*5+u*2)*envelope;
    const bulge=envelope*fullness+folds;
    positions.push(x,y,bulge+(back?-.006:.006));
    if(row<rows&&col<columns){
      const n=back*layer+row*(columns+1)+col,m=n+columns+1;
      if(back) indices.push(n,m,n+1,n+1,m,m+1);
      else indices.push(n,n+1,m,n+1,m+1,m);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function wingGeometry() {
  const positions=[],indices=[],columns=64,rows=16,layer=(columns+1)*(rows+1);
  for(let back=0;back<2;back++) for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    const x=(col/columns*2-1)*.98,t=Math.abs(x)/.98,u=row/rows;
    const tip=Math.pow(t,2.8);
    const leading=.33-.34*t-.035*tip,trailing=-.12-.12*t+.085*tip;
    const z=THREE.MathUtils.lerp(leading,trailing,u);
    const camber=.018*Math.sin(Math.PI*u)*(1-.45*t);
    const thickness=.05*Math.sin(Math.PI*u)*(1-.72*tip);
    positions.push(x,1+camber+(back?-thickness:thickness),z);
    if(row<rows&&col<columns){
      const n=back*layer+row*(columns+1)+col,m=n+columns+1;
      if(back) indices.push(n,m,n+1,n+1,m,m+1);
      else indices.push(n,n+1,m,n+1,m+1,m);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

const heart=heartGeometry(), lips=lipsGeometry(), wings=wingGeometry();
const largeSail=sailGeometry([-.08,.03],[-.88,.09],[-.09,1.39],.13);
const smallSail=sailGeometry([.09,.05],[.74,.10],[.10,1.17],-.10);
const origin=[0,0,0],unit=[1,1,1];

export function sculptHeart(b,color) { b.add(heart,[0,1,0],unit,color); }
export function sculptLips(b,color) { b.add(lips,origin,unit,color); }
export function sculptSails(b,left,right) {
  b.add(largeSail,[0,.58,0],unit,left);
  b.add(smallSail,[0,.58,0],unit,right);
}
export function sculptPlaneWings(b,color) { b.add(wings,origin,unit,color); }

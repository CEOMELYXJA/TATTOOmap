import * as THREE from 'three';

// Rounded, closed surfaces for tattoo ornaments; geometries are shared by
// the existing batcher and do not introduce extra per-object draw calls.
function heartGeometry() {
  const positions=[],indices=[],rings=12,segments=96;
  const layer=(rings+1)*(segments+1);
  for(let side=0;side<2;side++) for(let row=0;row<=rings;row++){
    const r=row/rings,depth=(.018+.26*Math.sqrt(Math.max(0,1-r*r)))*(side?-1:1);
    for(let i=0;i<=segments;i++){
      const a=i/segments*Math.PI*2;
      positions.push(r*1.024*Math.sin(a)**3,
        r*.065*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),depth);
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
  const positions=[],indices=[],columns=56,rows=8;
  const layer=(columns+1)*(rows+1);
  for(let lip=0;lip<2;lip++) for(let back=0;back<2;back++){
    const start=(lip*2+back)*layer,sign=lip?-1:1;
    for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
      const v=row/rows,u=col/columns*2-1,envelope=Math.pow(Math.max(0,1-u*u),.68);
      const seam=1+.025*Math.cos(u*Math.PI*.5);
      const bow=lip?1:(.88+.12*Math.cos(u*Math.PI*2));
      const y=seam+sign*(lip?.33:.29)*bow*envelope*v;
      const depth=.095+(back?-1:1)*.16*Math.sin(Math.PI*v)*envelope;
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
  const positions=[],indices=[],columns=12,rows=14,layer=(columns+1)*(rows+1);
  for(let back=0;back<2;back++) for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    const v=row/rows,u=col/columns;
    const left=[THREE.MathUtils.lerp(a[0],c[0],v),THREE.MathUtils.lerp(a[1],c[1],v)];
    const right=[THREE.MathUtils.lerp(b[0],c[0],v),THREE.MathUtils.lerp(b[1],c[1],v)];
    const x=THREE.MathUtils.lerp(left[0],right[0],u),y=THREE.MathUtils.lerp(left[1],right[1],u);
    const bulge=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*fullness;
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
  const positions=[],indices=[],columns=48,rows=8,layer=(columns+1)*(rows+1);
  for(let back=0;back<2;back++) for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    const x=(col/columns*2-1)*.98,t=Math.abs(x)/.98,u=row/rows;
    const leading=.33-.43*t,trailing=-.12-.14*t;
    const z=THREE.MathUtils.lerp(leading,trailing,u);
    const thickness=.045*Math.sin(Math.PI*u)*(1-.35*t);
    positions.push(x,1+(back?-thickness:thickness),z);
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

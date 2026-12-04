'use strict';

const T = THREE;
const vec = (x=0, y=0, z=0) => new T.Vector3(x,y,z);
const world = new T.Scene();
const materials = {};
const batches = new Map();
const lots=[];
function reserve(ring){
  const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z);
  lots.push([Math.min(...xs)-1.5,Math.max(...xs)+1.5,Math.min(...zs)-1.5,Math.max(...zs)+1.5]);
}
const pin = { focal:850, x:600, horizon:334, height:110 };
const streetY = 2.65;
const VUP = vec(0,1,0);
const tintCache = new Map();
function color(value, gain=1) {
  if (typeof value === 'object') return value.clone().multiplyScalar(gain);
  if (!tintCache.has(value)) tintCache.set(value, new T.Color(value));
  return tintCache.get(value).clone().multiplyScalar(gain);
}
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
const rand = rng(104729);
const mix = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const atHeight = (p,y) => vec(p.x,y,p.z);
function ground(px,py,y=streetY) {
  const depth = pin.focal * (pin.height-y) / (py-pin.horizon);
  return vec((px-pin.x)*depth/pin.focal, y, -depth);
}
function basisPoint(origin, radians, x,y,z) {
  const cs=Math.cos(radians), sn=Math.sin(radians);
  return vec(origin.x+cs*x+sn*z,origin.y+y,origin.z-sn*x+cs*z);
}
function groupFor(name) {
  if (!batches.has(name)) batches.set(name,{p:[], c:[], uv:[], ids:[], ix:[]});
  return batches.get(name);
}
function face(mat, vertices, c, uv, id=0) {
  const b=groupFor(mat), start=b.p.length/3;
  const col=typeof c==='object'?c:color(c);
  for(let i=0;i<vertices.length;i++){
    const v=vertices[i];
    b.p.push(v.x,v.y,v.z); b.c.push(col.r,col.g,col.b);
    b.uv.push(uv[i*2],uv[i*2+1]);
    if (mat==='landmarks') b.ids.push(id);
  }
  for(let i=1;i<vertices.length-1;i++) b.ix.push(start,start+i,start+i+1);
}
const uvSquare = [0,0,1,0,1,1,0,1];
function quad(mat,a,b,c,d,shade,uv=uvSquare,id=0){face(mat,[a,b,c,d],shade,uv,id);}
function tri(mat,a,b,c,shade,uv=[0,0,1,0,.5,1]){face(mat,[a,b,c],shade,uv);}
function daylight(a,b) {
  const dx=b.x-a.x, dz=b.z-a.z, length=Math.hypot(dx,dz)||1;
  return .70 + .15*dx/length + .11*dz/length;
}
function rectRing(origin,angle,w,d,h=0) {
  return [[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]]
    .map(v=>basisPoint(origin,angle,v[0],h,v[1]));
}
function shell(mat,lo,hi,shade,uvFor,id=0) {
  for(let i=0;i<lo.length;i++){
    const j=(i+1)%lo.length;
    const uv=uvFor ? uvFor(lo[i],lo[j],hi[j],hi[i],i) : uvSquare;
    quad(mat,lo[i],lo[j],hi[j],hi[i],color(shade,daylight(lo[i],lo[j])),uv,id);
  }
}
function cap(ring,shade,mat='solid',scale=9) {
  const uv=ring.flatMap(p=>[p.x/scale,-p.z/scale]);
  face(mat,ring,shade,uv);
}
function box(origin,w,h,d,shade,angle=0,mat='solid'){
  const lo=rectRing(origin,angle,w,d), hi=lo.map(p=>atHeight(p,p.y+h));
  shell(mat,lo,hi,shade); cap(hi,shade,mat);
}
function tube(a,b,r0,r1,shade,segments=6,mat='solid'){
  const dir=b.clone().sub(a);
  if(dir.lengthSq()<1e-8) return;
  dir.normalize();
  const side=vec().crossVectors(dir,Math.abs(dir.y)<.87 ? VUP : vec(1,0,0)).normalize();
  const perp=vec().crossVectors(dir,side).normalize();
  const l=[],u=[];
  for(let k=0;k<segments;k++){
    const t=k*2*Math.PI/segments, d=side.clone().multiplyScalar(Math.cos(t)).addScaledVector(perp,Math.sin(t));
    l.push(a.clone().addScaledVector(d,r0)); u.push(b.clone().addScaledVector(d,r1));
  }
  for(let k=0;k<segments;k++){
    const j=(k+1)%segments;
    quad(mat,l[k],u[k],u[j],l[j],color(shade,.81+.13*Math.cos(k*2*Math.PI/segments-.8)));
  }
  cap(u,shade,mat);
}
function bandLine(points, width, y, shade, mat='solid') {
  const left=[], right=[];
  for(let i=0;i<points.length;i++){
    const p=points[i], one=points[Math.max(0,i-1)], two=points[Math.min(points.length-1,i+1)];
    const dx=two.x-one.x,dz=two.z-one.z,k=width*.5/(Math.hypot(dx,dz)||1);
    left.push(vec(p.x+dz*k,y,p.z-dx*k)); right.push(vec(p.x-dz*k,y,p.z+dx*k));
  }
  for(let i=0;i+1<points.length;i++)quad(mat,right[i],right[i+1],left[i+1],left[i],shade);
}
function polygonTop(points,y,mat,shade,repeat=10) {
  const contour=points.map(p=>new T.Vector2(p.x,-p.z));
  for(const ix of T.ShapeUtils.triangulateShape(contour,[])){
    const a=points[ix[0]],b=points[ix[1]],c=points[ix[2]];
    tri(mat,atHeight(a,y),atHeight(b,y),atHeight(c,y),shade,[a.x/repeat,-a.z/repeat,b.x/repeat,-b.z/repeat,c.x/repeat,-c.z/repeat]);
  }
}
function finishGeometry(parent=world) {
  for(const [mat,b] of batches){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    if(b.ids.length) g.setAttribute('zone',new T.Float32BufferAttribute(b.ids,1));
    g.setIndex(b.ix);
    if(materials[mat].isMeshStandardMaterial)g.computeVertexNormals();
    const mesh=new T.Mesh(g,materials[mat]);
    mesh.name=mat; parent.add(mesh);
  }
  batches.clear();
}
function canvasMap(w,h,paint,repeat=true,srgb=true){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(canvas);
  if(srgb)tex.colorSpace=T.SRGBColorSpace;
  if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=8; return tex;
}
function loadMap(url,{colorData=true,repeat=false}={}) {
  return new Promise((resolve,reject)=>{
    new T.TextureLoader().load(url,tex=>{
      if(colorData)tex.colorSpace=T.SRGBColorSpace;
      if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=8;resolve(tex);
    },undefined,()=>reject(new Error('材质加载失败')));
  });
}
function basic(map=null,options={}){
  return new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,...options});
}

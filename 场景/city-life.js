'use strict';

function bridge(a,b,arch) {
  const A=ground(...a),B=ground(...b),mid=A.clone().lerp(B,.5);
  const angle=Math.atan2(A.z-B.z,B.x-A.x),L=A.distanceTo(B),w=arch?8.4:7.6;
  const deck=arch?5.45:4.65;
  const p=(u,y,lane)=>basisPoint(vec(mid.x,0,mid.z),angle,L*(u-.5),y,lane);
  box(p(.5,deck-.72,0),L,.73,w+1.3,'#8f7f7d',angle);
  box(p(.5,deck+.02,0),L,.08,w,'#51545f',angle);
  for(const side of [-1,1]){
    const z=side*w*.51;
    tube(p(0,deck+.12,z),p(1,deck+.12,z),.17,.17,color(arch?'#ffb16b':'#ffdfad',1.55),6);
    tube(p(0,deck+.98,z),p(1,deck+.98,z),.063,.063,'#a39795',5);
    for(let i=0;i<=35;i++)tube(p(i/35,deck,z),p(i/35,deck+1.03,z),.041,.041,'#b9ada6',4);
    if(arch){
      const apex=(u)=>deck+1.28+20.2*4*u*(1-u);
      for(let i=0;i<48;i++){
        const l=i/48,r=(i+1)/48;
        tube(p(l,apex(l),z),p(r,apex(r),z),.49,.49,color('#fc5780',1.66),8);
        tube(p(l,apex(l)+.46,z+side*.33),p(r,apex(r)+.46,z+side*.33),.14,.14,color('#ff8fa7',2.20),5);
        if(i%4===0)light(p(l,apex(l)+.48,z+side*.35),'#ff88ab',1.85,.74);
      }
      for(let i=1;i<16;i++){
        const u=i/16;
        tube(p(u,deck+.64,z),p(u,apex(u),z),.067,.055,'#e3a4a5',5);
        if(i%2===1)tube(p(u,apex(u),z),p(u,apex(u),-z),.145,.145,'#b34c6c',6);
      }
    }else{
      for(let i=0;i<22;i++){
        const l=i/22,r=(i+1)/22;
        const high=u=>deck+1.25+Math.pow(Math.abs(Math.cos(u*Math.PI*2)),5)*3.10;
        tube(p(l,high(l),z),p(r,high(r),z),.11,.11,color('#f4dbbf',1.35),5);
        tube(p(l,deck+.26,z),p(r,high(r),z),.062,.062,'#af9fab',5);
        tube(p(l,high(l),z),p(r,deck+.26,z),.062,.062,'#bcadb1',5);
      }
    }
    for(let j=0;j<=10;j++){
      const q=p(j/10,deck+.22,z);
      light(q,arch?'#ff9780':'#ffe3b5',1.27,.72);
    }
  }
  for(const u of [.025,.975]){
    box(p(u,-1.3,0),3.8,deck+1.,w+1.85,'#a7968a',angle);
  }
}

const traffic=[],vessels=[],walkers=[];
function carGeometry(shade,van){
  const L=van?4.72:4.44,w=van?.908:.897;
  const p=(x,y,z)=>vec(x*L,y,z*w);
  const s=[[-.5,.82,.674],[-.475,.94,.755],[-.409,1,.82],[-.29,1.02,.85],[.06,1.027,.86],[.25,1.011,.814],[.411,.972,.74],[.484,.87,.68],[.5,.76,.61]];
  const loops=s.map(([x,b,h])=>[
    p(x,.28,-b*.89),p(x,.33,-b*.976),p(x,h*.81,-b*1.005),p(x,h-.025,-b),p(x,h+.028,-b*.935),
    p(x,h+.042,0),p(x,h+.028,b*.935),p(x,h-.025,b),p(x,h*.81,b*1.005),p(x,.33,b*.976),p(x,.28,b*.89)
  ]);
  for(let i=0;i<loops.length-1;i++)for(let j=0;j<loops[i].length-1;j++){
    quad('paint',loops[i][j],loops[i+1][j],loops[i+1][j+1],loops[i][j+1],shade);
  }
  face('paint',loops[0],shade,loops[0].flatMap(()=>[0,0]));
  face('paint',loops[loops.length-1],shade,loops[loops.length-1].flatMap(()=>[0,0]));
  const roof=van?1.56:1.38,tail=van?-.437:-.377,roofTail=van?-.380:-.248;
  const cabin=[[tail,.86,.93],[roofTail,roof-.09,.78],[roofTail+.066,roof,.74],[.03,roof+.012,.74],[.093,roof-.035,.76],[.245,.894,.926]];
  const high=cabin.map(([x,h,b])=>[p(x,h,-b),p(x,h+.022,0),p(x,h,b)]);
  for(let i=0;i<cabin.length-1;i++){
    const [xa,ha,ba]=cabin[i],[xb,hb,bb]=cabin[i+1];
    for(const side of [-1,1]){
      const A=p(xa,.855,side*.944),B=p(xb,.855,side*.944),C=p(xb,hb,side*bb),D=p(xa,ha,side*ba);
      quad('glass',A,B,C,D,'#82909c');
      tube(D,C,.023,.023,'#b8b5ad',5,'chrome');
    }
    const mat=i===0||i===4?'glass':'paint',col=mat==='paint'?shade:'#8f9ea8';
    for(let k=0;k<2;k++)quad(mat,high[i][k],high[i+1][k],high[i+1][k+1],high[i][k+1],col);
  }
  for(const side of [-1,1]){
    for(const sx of [roofTail+.015,-.073,.086]){
      const A=p(sx+.007,.85,side*.95),B=p(sx,roof-.035,side*.758);
      tube(A,B,sx<-.2?.059:.032,sx<-.2?.052:.029,'#404247',6,'chrome');
    }
    tube(p(tail,.851,side*.954),p(.24,.851,side*.954),.018,.018,'#c8c3b6',5,'chrome');
    for(const x of [-.22,.041]){
      const a=p(x,.789,side*1.017);box(a,.148,.036,.030,'#c3c5bf',0,'chrome');
      tube(p(x-.065,.367,side*.985),p(x-.061,.83,side*1.018),.009,.009,'#48464b',4);
    }
    const m=p(.129,.964,side*.965);
    tube(m,p(.139,1.005,side*1.097),.024,.026,'#484851',5);
    box(p(.136,1.009,side*1.095),.202,.093,.12,shade,0,'paint');
    for(const x of [-.31,.30]){
      const hub=p(x,.339,side*1.01);
      const A=hub.clone().add(vec(0,0,-side*.084)),B=hub.clone().add(vec(0,0,side*.033));
      tube(A,B,.338,.338,'#252733',18);
      const rim=hub.clone().add(vec(0,0,side*.042));
      tube(B,rim,.230,.230,'#a3a6ac',16,'chrome');
      const center=rim.clone().add(vec(0,0,side*.008));
      tube(rim,center,.193,.193,'#414551',14);
      for(let n=0;n<10;n++){
        const ang=n*Math.PI/5;
        const a=center.clone().add(vec(.045*Math.cos(ang),.045*Math.sin(ang),side*.008));
        const b=center.clone().add(vec(.197*Math.cos(ang+.135),.197*Math.sin(ang+.135),side*.012));
        tube(a,b,.024,.017,'#c4c3c2',4,'chrome');
      }
      tube(center,center.clone().add(vec(0,0,side*.023)),.055,.048,'#ccc7bc',10,'chrome');
    }
    const F=p(.485,.58,side*.67),R=p(.472,.63,side*.96);
    tube(F,R,.041,.048,color('#f4f5de',2.55),7);
    tube(p(-.485,.623,side*.56),p(-.461,.66,side*.94),.046,.04,color('#ff423e',1.75),7);
    pool(p(1.09,.033,side*.63),3.54,.88,color('#ffe7c7',.115));
    pool(p(-.63,.030,side*.63),.91,.46,color('#f75943',.081));
  }
  for(let i=0;i<4;i++)tube(p(.5005,.371+i*.045,-.50),p(.5005,.371+i*.045,.50),.014,.014,'#57565a',4,'chrome');
  box(p(-.499,.445,0),.022,.113,.37,'#677b97');
  const shadow=rectRing(vec(0,.027,0),0,L*1.24,w*2.94);
  quad('shadow',...shadow,'#ffffff');
  const grp=new T.Group();finishGeometry(grp);world.add(grp);return grp;
}

function closestDistance(bank,point){
  let best=0,score=Infinity;
  for(let i=0;i<=650;i++){
    const d=i*bank.length/650,r=along(bank,d).p.distanceToSquared(point);
    if(r<score){score=r;best=d;}
  }return best;
}
function shipGeometry(small){
  const sections=[[-8.7,.74],[-7.0,1.0],[-3.8,1.04],[2.8,1.04],[5.7,.95],[7.5,.71],[8.9,.31],[9.48,.025]];
  const beam=2.25;
  for(let i=0;i<sections.length-1;i++){
    const [x0,k0]=sections[i],[x1,k1]=sections[i+1],h0=x0>5?.35*(x0-5)/4:0,h1=x1>5?.35*(x1-5)/4:0;
    for(const s of [-1,1]){
      const a=vec(x0,-.24,s*k0*beam*.78),b=vec(x1,-.24,s*k1*beam*.78),c=vec(x1,.37,s*k1*beam),d=vec(x0,.37,s*k0*beam);
      quad('solid',a,b,c,d,'#33465c');
      quad('paint',d,c,vec(x1,1.21+h1,s*k1*beam),vec(x0,1.21+h0,s*k0*beam),'#e8ddca');
      tube(vec(x0,.53,s*k0*beam),vec(x1,.53,s*k1*beam),.067,.067,'#263447',6);
      tube(vec(x0,1.17+h0,s*k0*beam),vec(x1,1.17+h1,s*k1*beam),.035,.035,color('#ffce92',1.65),5);
    }
    quad('solid',vec(x0,1.21+h0,beam*k0),vec(x1,1.21+h1,beam*k1),vec(x1,1.21+h1,-beam*k1),vec(x0,1.21+h0,-beam*k0),'#b68a68');
  }
  box(vec(-.8,1.20,0),12.8,.27,3.82,'#e4ddcc');
  const lo=rectRing(vec(-.60,1.47,0),0,12.6,3.69);
  const hi=rectRing(vec(-.93,2.85,0),0,11.74,3.46);
  shell('glass',lo,hi,'#8293a0');
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const x=-6.53+i*1.21;
      quad('glass',vec(x,1.59,s*1.846),vec(x+1.12,1.59,s*1.846),vec(x+1.00,2.70,s*1.748),vec(x-.09,2.70,s*1.748),
        ['#d5b493','#8092a0','#d2ab8a','#938e94','#a6a6a0'][i%5]);
      tube(vec(x,1.51,s*1.855),vec(x-.10,2.82,s*1.751),.041,.041,'#e2d9c9',5);
      tube(vec(x-.05,2.51,s*1.78),vec(x+1.02,2.51,s*1.78),.021,.021,'#ddccb2',5,'chrome');
    }
    for(let i=0;i<5;i++){
      const x=5.95+i*.62, z=(2.05-i*.34)*s;
      tube(vec(x,1.3,z),vec(x,2.02,z),.025,.025,'#acaaa4',5);
      if(i<4)tube(vec(x,2.02,z),vec(x+.62,2.02,z-s*.34),.030,.030,'#d2c8b3',5);
    }
  }
  box(vec(-.93,2.84,0),12.13,.24,3.80,'#e9e0cf');
  box(vec(-1.82,3.10,0),7.85,.18,2.82,'#7b8b94');
  for(let j=0;j<5;j++)for(const s of [-1,1]){
    box(vec(-5.0+j*1.46,3.26,s*.68),.48,.22,.57,'#a67f67');
    box(vec(-5.20+j*1.46,3.45,s*.68),.09,.33,.57,'#ba957e');
  }
  for(const s of [-1,1]){
    tube(vec(-6.25,3.51,s*1.74),vec(4.66,3.51,s*1.74),.026,.026,'#dad5c8',5,'chrome');
    for(let j=0;j<8;j++)tube(vec(-6.24+j*1.55,3.04,s*1.74),vec(-6.24+j*1.55,3.52,s*1.74),.022,.022,'#c8c3b6',5,'chrome');
    for(let k=0;k<16;k++){
      const u=k*Math.PI/8,v=(k+1)*Math.PI/8,x=-5.5,z=s*1.89;
      tube(vec(x+.24*Math.cos(u),1.82+.24*Math.sin(u),z),vec(x+.24*Math.cos(v),1.82+.24*Math.sin(v),z),.075,.075,k%4===0?'#e9dcc0':'#e67d4b',6);
    }
  }
  box(vec(2.71,3.09,0),1.70,.60,2.02,'#eee5d4');
  tube(vec(-1.6,3.22,0),vec(-1.77,4.65,0),.05,.036,'#ded1b7',6);
  tube(vec(-2.19,4.15,0),vec(-1.20,4.15,0),.036,.036,'#ddd5c7',6);
  for(const s of [-1,1])box(vec(4.8,2.87,s*1.88),.24,.12,.12,color(s===1?'#fd6861':'#71f4a6',1.8));
  const grp=new T.Group();finishGeometry(grp);world.add(grp);
  if(small)grp.scale.setScalar(.73);
  return grp;
}
function crowds(){
  const focus=closestDistance(quay,ground(670,698));
  const positions=[],texCoords=[],shadowPositions=[],indices=[],shadowUV=[],shadowIndices=[];
  for(let i=0;i<63;i++){
    const bank=i<48?quay:opposite,dir=rand()>.47?1:-1;
    const d=i<31?focus+(rand()-.54)*239:rand()*bank.length;
    const wf=1.57+rand()*.24, cell=Math.floor(rand()*6);
    walkers.push({bank,d,dir,speed:.66+rand()*.58,offset:i%3===0?3.25+rand()*1.3:21.6+rand()*3.7,phase:rand()*6.28,height:wf,cell});
    for(let j=0;j<5;j++)for(let k=0;k<2;k++){
      positions.push(0,0,0);texCoords.push((cell+(k?.990:.010))/6,j/4);
    }
    for(let j=0;j<4;j++){
      const n=i*10+j*2;indices.push(n,n+1,n+3,n,n+3,n+2);
    }
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      shadowPositions.push(0,0,0);shadowUV.push(u,v);
    }
    for(const j of [0,1,2,0,2,3])shadowIndices.push(i*4+j);
  }
  function strip(pos,uv,idx,mat){
    const g=new T.BufferGeometry();
    const xyz=new T.Float32BufferAttribute(pos,3);xyz.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',xyz);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new T.Mesh(g,mat);m.frustumCulled=false;world.add(m);return xyz;
  }
  const peopleMat=new T.MeshBasicMaterial({map:materials.crowd.map,color:'#e1d8d3',alphaTest:.37,side:T.DoubleSide});
  const shadeMat=materials.shadow.clone();shadeMat.vertexColors=false;
  const people=strip(positions,texCoords,indices,peopleMat),shadows=strip(shadowPositions,shadowUV,shadowIndices,shadeMat);
  return function(t){
    walkers.forEach((w,i)=>{
      const f=along(w.bank,w.d+w.dir*w.speed*t,w.offset,streetY+.12),p=f.p;
      const dx=camera.position.x-p.x,dz=camera.position.z-p.z,mag=Math.hypot(dx,dz)||1;
      const rx=dz/mag,rz=-dx/mag,sign=(f.t.x*rx+f.t.z*rz)*w.dir<0?-1:1;
      const gait=Math.cos(w.phase+t*w.speed*5),bob=.018*(1-gait*gait),stride=.20*gait;
      for(let j=0;j<5;j++)for(let k=0;k<2;k++){
        const v=j/4;
        const leg=Math.max(0,1-v*2.4),side=(k-.5)*sign*w.height*.505*(1.+stride*leg);
        const centerLean=.016*gait*(.8-v);
        people.setXYZ(i*10+j*2+k,p.x+rx*(side+centerLean),p.y+w.height*v+bob*v,p.z+rz*(side+centerLean));
      }
      for(let k=0;k<4;k++){
        const xx=[-.50,.50,.50,-.50][k],zz=[.43,.43,-.43,-.43][k];
        shadows.setXYZ(i*4+k,p.x+xx-.06,p.y-.055,p.z+zz+.04);
      }
    });
    people.needsUpdate=shadows.needsUpdate=true;
  };
}

function actors(){
  const paints=['#b5c2c5','#5b7180','#995752','#ece4d5','#565c6b','#b79b79','#627c85'];
  const near=closestDistance(quay,ground(650,705)),far=closestDistance(opposite,ground(1000,730));
  for(let i=0;i<24;i++){
    const bank=i<13?quay:opposite,dir=i%2?1:-1;
    const vehicle=[4,5,6,7,8].includes(i)?sportsCar(['#234856','#7b3135','#73858b','#355061','#4b343d'][i-4]):carGeometry(paints[i%paints.length],i%8===0);
    traffic.push({g:vehicle,bank,dir,
      d:(i<13?near:far)+(i%(i<13?13:11)-5.5)*32+(i%3)*4.5,speed:4.1+(i%5)*.37,offset:dir===1?15.6:18.97});
  }
  vessels.push({g:shipGeometry(false),d:near-22,speed:3.15,off:-22});
  vessels.push({g:shipGeometry(true),d:near+184,speed:-2.45,off:-34});
  const walk=crowds();
  return t=>{
    traffic.forEach(c=>{
      const f=along(c.bank,c.d+t*c.speed*c.dir,c.offset,streetY+.04);
      c.g.position.copy(f.p);c.g.rotation.y=f.angle+(c.dir<0?Math.PI:0);
    });
    vessels.forEach((b,i)=>{
      const f=along(quay,b.d+t*b.speed,b.off,.18+Math.sin(t*.92+i)*.045);
      b.g.position.copy(f.p);b.g.rotation.set(.012*Math.sin(t*.7+i),f.angle+(b.speed<0?Math.PI:0),.006*Math.sin(t*.85),'YXZ');
      const w=waterMaterial.uniforms['wake'+i].value,dir=Math.sign(b.speed);
      w.set(f.p.x,f.p.z,f.t.x*dir,f.t.z*dir);
    });
    walk(t);
  };
}

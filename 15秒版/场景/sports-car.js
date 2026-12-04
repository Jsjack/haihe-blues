'use strict';

// Geometry adapted from vicent091036's Ferrari 458 Italia, distributed in
// the Three.js car-materials example. All meshes and materials are local.
const sportsGeometry={};
function sportsCar(shade){
  function typed(text,kind){
    const data=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
    return new kind(data.buffer);
  }
  if(!sportsGeometry.body){
    for(const [key,packed] of Object.entries(SPORTS_CAR)){
      const g=new T.BufferGeometry(),q=typed(packed.p,Int16Array);
      g.setAttribute('position',new T.BufferAttribute(Float32Array.from(q,v=>v*.0001),3));
      g.setAttribute('normal',new T.BufferAttribute(typed(packed.n,Int8Array),3,true));
      g.setIndex(new T.BufferAttribute(typed(packed.i,Uint16Array),1));sportsGeometry[key]=g;
    }
  }
  const coats={
    body:new T.MeshPhysicalMaterial({color:shade,metalness:.74,roughness:.225,clearcoat:1,clearcoatRoughness:.13,envMapIntensity:2}),
    glass:new T.MeshPhysicalMaterial({color:'#233848',metalness:.69,roughness:.099,clearcoat:.85}),
    alloy:new T.MeshStandardMaterial({color:'#b9b7ae',metalness:.85,roughness:.25}),
    rubber:new T.MeshStandardMaterial({color:'#242631',metalness:.05,roughness:.74}),
    trim:new T.MeshStandardMaterial({color:'#333540',metalness:.44,roughness:.39}),
    lamp:new T.MeshStandardMaterial({color:'#e1e6db',emissive:'#fff1bb',emissiveIntensity:1.75,roughness:.22}),
    red:new T.MeshStandardMaterial({color:'#bd4139',emissive:'#e82b20',emissiveIntensity:.90,roughness:.22})
  };
  const grp=new T.Group();
  for(const [key,geo] of Object.entries(sportsGeometry)){
    const m=new T.Mesh(geo,coats[key]);m.position.y=.05;grp.add(m);
  }
  const shadow=rectRing(vec(0,.030,0),0,5.26,2.86);quad('shadow',...shadow,'#ffffff');
  for(const s of [-1,1]){
    pool(vec(4.20,.034,s*.75),3.7,.84,color('#ffeed7',.10));
    pool(vec(-2.61,.034,s*.71),1.1,.48,color('#ee503d',.073));
  }
  finishGeometry(grp);world.add(grp);return grp;
}

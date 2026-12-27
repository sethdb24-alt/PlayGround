import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function buildEnvironment(scene) {
  const mats = {
    concrete: new THREE.MeshStandardMaterial({color:0x343a37,roughness:.82}),
    dark: new THREE.MeshStandardMaterial({color:0x202523,roughness:.85}),
    floor: new THREE.MeshStandardMaterial({color:0x272b29,roughness:.9}),
    rust: new THREE.MeshStandardMaterial({color:0x79513a,roughness:.9}),
    metal: new THREE.MeshStandardMaterial({color:0x515950,roughness:.45,metalness:.65}),
    yellow: new THREE.MeshStandardMaterial({color:0xa58b4d,roughness:.75}),
    glass: new THREE.MeshStandardMaterial({color:0x66756c,roughness:.25,metalness:.4,emissive:0x18221c})
  };
  const colliders=[];
  const box=(x,y,z,sx,sy,sz,mat,collide=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(collide)colliders.push({x,z,hx:sx/2,hz:sz/2});return m};
  const lamp=(x,y,z,color,intensity,distance)=>{const l=new THREE.PointLight(color,intensity,distance,2);l.position.set(x,y,z);scene.add(l);return l};

  const floor=new THREE.Mesh(new THREE.PlaneGeometry(38,38),mats.floor);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const grid=new THREE.GridHelper(38,38,0x434944,0x323735);grid.position.y=.008;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
  const b=12;
  box(-7.1,2.1,-b,9.8,4.2,.6,mats.concrete);box(7.1,2.1,-b,9.8,4.2,.6,mats.concrete);
  box(0,2.1,b,24,4.2,.6,mats.concrete);box(-b,2.1,0,.6,4.2,24,mats.concrete);box(b,2.1,0,.6,4.2,24,mats.concrete);
  box(-3.5,2,-16.4,.25,4,9,mats.concrete);box(3.5,2,-16.4,.25,4,9,mats.concrete);box(0,2,-20.9,7,4,.35,mats.concrete);
  for(let z=-13;z>=-20;z-=2){box(-3.32,2,z,.08,3.8,.08,mats.metal,false);box(3.32,2,z,.08,3.8,.08,mats.metal,false)}
  box(0,4.28,0,23,.18,23,mats.dark,false);
  for(let i=-10;i<=10;i+=4)box(i,4.1,0,.24,.22,23,mats.metal,false);
  for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]){box(x,1.8,z,.78,3.6,.78,mats.concrete);box(x,1.36,z,.81,.3,.81,mats.yellow,false);box(x,2.5,z,.81,.14,.81,mats.metal,false)}
  box(-8,.86,-7,2.1,1.72,1.5,mats.dark);box(-8,1.77,-7,1.55,.11,1.15,mats.metal,false);lamp(-8,.9,-6.1,0x55aa86,.8,3);
  for(let i=0;i<3;i++){box(8+i*.45,.85,-8,.32,1.7,.8,mats.metal);box(8+i*.45,1.52,-7.57,.19,.25,.04,mats.glass,false)}
  box(-8,.62,7,2.2,1.24,1.4,mats.rust);box(7,.62,8,2,1.24,1.6,mats.rust);
  for(const [x,z] of [[0,-8],[0,0],[0,8],[-8,0],[8,0]]){box(x,3.96,z,1.75,.08,.42,mats.metal,false);lamp(x,3.65,z,0x9ab896,1.75,9)}
  for(const [x,z] of [[-10,-10],[10,-10],[-10,10],[10,10]]){lamp(x,3.15,z,0xe8472e,2.2,6)}

  const bloodMat=new THREE.MeshBasicMaterial({color:0x44231e,transparent:true,opacity:.66,side:THREE.DoubleSide});
  for(let i=0;i<15;i++){const g=new THREE.CircleGeometry(.12+Math.random()*.3,7);const m=new THREE.Mesh(g,bloodMat);m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6.28;m.position.set((Math.random()-.5)*20,.018,(Math.random()-.5)*20);m.scale.set(1+Math.random(),.55+Math.random()*.6,1);scene.add(m)}
  for(let i=0;i<25;i++){let x=(Math.random()-0.5)*20,z=(Math.random()-0.5)*20;if(Math.abs(x)<2&&Math.abs(z)<2)continue;const s=box(x,.05+Math.random()*0.06,z,.13+Math.random()*.35,.08,.08,mats.metal,false);s.rotation.y=Math.random()*6.28}

  const door=box(0,1.65,-11.65,3.7,3.2,.16,new THREE.MeshStandardMaterial({color:0x564a3b,roughness:.75}),false);
  box(-1.55,1.15,-11.53,.12,2.3,.15,mats.yellow,false);box(1.55,1.15,-11.53,.12,2.3,.15,mats.yellow,false);box(0,3.12,-11.53,3.2,.12,.15,mats.yellow,false);
  box(-11.47,1.4,1.3,.13,1.5,1.25,mats.dark,false);box(-11.37,1.7,1.3,.08,.75,.9,mats.rust,false);
  box(11.45,.95,-1.8,.45,1.9,1.15,mats.dark,false);box(11.4,.9,3.8,.45,1.8,1.25,mats.rust,false);

  const buyables=[
    {type:'door',x:0,z:-10.4,cost:750,name:'SERVICE TUNNEL',mesh:door},
    {type:'weapon',x:-10.45,z:1.3,cost:1200,name:'K-45 CARBINE'},
    {type:'perk',x:10.45,z:-1.8,cost:850,name:'FIELD DRESSING'},
    {type:'ammo',x:10.4,z:3.8,cost:400,name:'AMMO CACHE'}
  ];
  const barricades=[];
  for(const [x,z,side] of [[-8,-11.4,0],[8,-11.4,0],[-11.4,-6,1],[11.4,-6,1]]){
    const boards=[];
    for(let i=0;i<4;i++){const bx=side?x:x+(i-1.5)*.48,bz=side?z+(i-1.5)*.48:z;const board=box(bx,.55+i*.58,bz,side?.12:1.75,.24,side?1.75:.12,new THREE.MeshStandardMaterial({color:[0x624733,0x705640,0x58422f][i%3],roughness:.96}),false);boards.push(board)}
    barricades.push({x,z,side,boards,health:4,repairs:0,attackTimer:0});
  }
  return {colliders,buyables,barricades,door};
}

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=s=>document.querySelector(s), canvas=$('#world');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x0b100e); scene.fog=new THREE.FogExp2(0x0b100e,.026);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,90); camera.position.set(0,1.7,7);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
scene.add(new THREE.HemisphereLight(0x9ba99c,0x171719,1.35));
const playerLight=new THREE.PointLight(0x8f9e83,1.25,10);playerLight.position.set(0,1.55,0);camera.add(playerLight);scene.add(camera);
const clock=new THREE.Clock(); const raycaster=new THREE.Raycaster();const keys={};let pointer=false,started=false,paused=false,dead=false,lastTime=0,elapsed=0,toastTimer=0,shootTimer=0,knifeTimer=0,reloadTimer=0,spawnTimer=0,interactTarget=null,moveX=0,moveY=0,lookTouch=null,shots=0,kills=0,round=0,roundRemaining=0,health=100,credits=500,armor=0,damageBonus=0,knifeDamage=65;
let mag=12,reserve=48,weapon='m1911',zombies=[],effects=[],worldColliders=[],buyables=[],particles=[];const mats={};
const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
mats.concrete=mat(0x343a37);mats.dark=mat(0x202523);mats.floor=mat(0x272b29);mats.rust=mat(0x79513a);mats.metal=mat(0x515950,.45,.65);mats.yellow=mat(0xa58b4d);mats.glass=new THREE.MeshStandardMaterial({color:0x66756c,roughness:.25,metalness:.4,emissive:0x18221c});
function box(x,y,z,sx,sy,sz,material,collide=true){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(collide)worldColliders.push({x,z,hx:sx/2,hz:sz/2});return m}
function pointLight(x,y,z,color,intensity,distance){const l=new THREE.PointLight(color,intensity,distance,2);l.position.set(x,y,z);scene.add(l);return l}
function buildWorld(){
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(38,38),mats.floor);floor.rotation.x=-Math.PI/2;floor.position.y=0;floor.receiveShadow=true;scene.add(floor);
 // stained floor seams and inlaid hazard markings
 const grid=new THREE.GridHelper(38,38,0x434944,0x323735);grid.position.y=.008;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
 const bounds=12;box(-7.1,2.1,-bounds,9.8,4.2,.6,mats.concrete);box(7.1,2.1,-bounds,9.8,4.2,.6,mats.concrete);box(0,2.1,bounds,24,4.2,.6,mats.concrete);box(-bounds,2.1,0,.6,4.2,24,mats.concrete);box(bounds,2.1,0,.6,4.2,24,mats.concrete);worldColliders.push({x:0,z:-11.65,hx:1.85,hz:.12});
 // Locked relay access leads into a narrow, unlit service tunnel.
 const tunnelFloor=new THREE.Mesh(new THREE.PlaneGeometry(6.8,9),mats.floor);tunnelFloor.rotation.x=-Math.PI/2;tunnelFloor.position.set(0,.002,-16.45);tunnelFloor.receiveShadow=true;scene.add(tunnelFloor);
 box(-3.5,2,-16.4,.25,4,9,mats.concrete);box(3.5,2,-16.4,.25,4,9,mats.concrete);box(0,2,-20.9,7,4,.35,mats.concrete);
 for(let z=-13;z>=-20;z-=2){box(-3.32,2,z,.08,3.8,.08,mats.metal,false);box(3.32,2,z,.08,3.8,.08,mats.metal,false)}
 box(0,3.86,-16.4,6.8,.16,9,mats.dark,false);
 const tunnelLamp=new THREE.Mesh(new THREE.BoxGeometry(.8,.045,.16),new THREE.MeshBasicMaterial({color:0x826d54}));tunnelLamp.position.set(0,3.7,-16.5);scene.add(tunnelLamp);pointLight(0,3.3,-16.5,0xb56845,1.1,7);
 // steel wall ribs, inset panels, cabling
 for(let i=-10;i<=10;i+=2){if(Math.abs(i)<2)continue;box(i,2,-11.64,.13,3.9,.16,mats.metal,false);box(i,1.05,-11.59,1.7,1.15,.08,mats.dark,false);box(i,2.98,-11.59,1.7,1.45,.08,mats.dark,false);box(i,2.42,-11.49,.88,.055,.04,mats.rust,false)}
 for(let i=-10;i<=10;i+=2){if(Math.abs(i)<2)continue;box(-11.64,2,i,.16,3.9,.13,mats.metal,false);box(-11.59,1.05,i,.08,1.15,1.7,mats.dark,false);box(-11.59,2.98,i,.08,1.45,1.7,mats.dark,false)}
 // ceiling girders
 for(let i=-10;i<=10;i+=4)box(i,4.1,0, .24,.22,23,mats.metal,false);
 box(0,4.28,0,23,.18,23,mats.dark,false);
 // central support pillars with hazard bands
 for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]){box(x,1.8,z,.78,3.6,.78,mats.concrete);box(x,1.36,z,.81,.3,.81,mats.yellow,false);box(x,2.5,z,.81,.14,.81,mats.metal,false);}
 // generator, relay racks, crates
 const gen=box(-8,.86,-7,2.1,1.72,1.5,mats.dark);box(-8,1.77,-7,1.55,.11,1.15,mats.metal,false);box(-8.81,.58,-6.22,.22,.45,.04,mats.glass,false);pointLight(-8,.9,-6.1,0x55aa86,.8,3);
 for(let i=0;i<3;i++){box(8+i*.45,.85,-8, .32,1.7,.8,mats.metal);box(8+i*.45,1.52,-7.57,.19,.25,.04,mats.glass,false)}
 box(-8,.62,7,2.2,1.24,1.4,mats.rust);box(-8,.63,7,2.25,.06,1.44,mats.metal,false);box(7,.62,8,2,1.24,1.6,mats.rust);box(7,.63,8,2.05,.06,1.65,mats.metal,false);
 // hanging fluorescent fixtures and red emergency lanterns
 for(const [x,z] of [[0,-8],[0,0],[0,8],[-8,0],[8,0]]){box(x,3.96,z,1.75,.08,.42,mats.metal,false);const lamp=new THREE.Mesh(new THREE.BoxGeometry(1.4,.035,.23),new THREE.MeshBasicMaterial({color:0xb6cbb0}));lamp.position.set(x,3.9,z);scene.add(lamp);pointLight(x,3.65,z,0x9ab896,1.75,9)}
 for(const [x,z] of [[-10,-10],[10,-10],[-10,10],[10,10]]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.22,.18,.22),new THREE.MeshBasicMaterial({color:0xc64732}));lamp.position.set(x,3.45,z);scene.add(lamp);pointLight(x,3.15,z,0xe8472e,2.2,6)}
 // blood smears and scattered debris geometry
 const bloodMat=new THREE.MeshBasicMaterial({color:0x44231e,transparent:true,opacity:.66,side:THREE.DoubleSide});
 for(let i=0;i<15;i++){const g=new THREE.CircleGeometry(.12+Math.random()*.3,7);const m=new THREE.Mesh(g,bloodMat);m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6.28;m.position.set((Math.random()-.5)*20,.018,(Math.random()-.5)*20);m.scale.set(1+Math.random(),.55+Math.random()*.6,1);scene.add(m)}
 for(let i=0;i<25;i++){let x=(Math.random()-.5)*20,z=(Math.random()-.5)*20;if(Math.abs(x)<2&&Math.abs(z)<2)continue;const shard=box(x,.05+Math.random()*.06,z,.13+Math.random()*.35,.08,.08,mats.metal,false);shard.rotation.y=Math.random()*6.28}
 // barricaded breach and interactive door
 const door=box(0,1.65,-11.65,3.7,3.2,.16,mat(0x564a3b),false);door.rotation.y=0;door.userData.door=true;
 box(-1.55,1.15,-11.53,.12,2.3,.15,mats.yellow,false);box(1.55,1.15,-11.53,.12,2.3,.15,mats.yellow,false);box(0,3.12,-11.53,3.2,.12,.15,mats.yellow,false);
 const sign=makeLabel('SERVICE TUNNEL  /  LOCKED',0xc8ae71);sign.position.set(0,2.5,-11.43);scene.add(sign);
 buyables.push({type:'door',x:0,z:-10.4,cost:750,mesh:door,name:'SERVICE TUNNEL'});
 // wall weapon station
 box(-11.47,1.4,1.3,.13,1.5,1.25,mats.dark,false);box(-11.37,1.7,1.3,.08,.75,.9,mats.rust,false);box(-11.29,1.7,1.3,.06,.06,.76,mats.yellow,false);
 const carbine=makeLabel('K-45  /  1200¢',0xd8c181);carbine.position.set(-11.26,2.25,1.3);carbine.rotation.y=Math.PI/2;scene.add(carbine);
 buyables.push({type:'weapon',x:-10.45,z:1.3,cost:1200,name:'K-45 CARBINE'});
 // field medic upgrade
 box(11.45,.95,-1.8,.45,1.9,1.15,mats.dark,false);box(11.2,1.5,-1.8,.035,.53,.74,mats.glass,false);pointLight(10.9,1.5,-1.8,0x46b99d,.65,3);
 const perk=makeLabel('FIELD DRESSING  /  850¢',0x66c3a6);perk.position.set(11.26,2.15,-1.8);perk.rotation.y=-Math.PI/2;scene.add(perk);buyables.push({type:'perk',x:10.45,z:-1.8,cost:850,name:'FIELD DRESSING'});
 // ammo cabinet
 box(11.4,.9,3.8,.45,1.8,1.25,mats.rust,false);box(11.14,.9,3.8,.05,1.45,.95,mats.yellow,false);const ammoSign=makeLabel('AMMO  /  400¢',0xd8c181);ammoSign.position.set(11.1,2.02,3.8);ammoSign.rotation.y=-Math.PI/2;scene.add(ammoSign);buyables.push({type:'ammo',x:10.4,z:3.8,cost:400,name:'AMMO CACHE'});
 // Four starting-area breaches with individually breakable boards.
 window.__barricades=[];
 for(const [x,z,side] of [[-8,-11.4,0],[8,-11.4,0],[-11.4,-6,1],[11.4,-6,1]]){
   const boards=[];
   for(let i=0;i<4;i++){const bx=side?x:x+(i-1.5)*.48,bz=side?z+(i-1.5)*.48:z;const board=box(bx,.55+i*.58,bz,side?.12:1.75,.24,side?1.75:.12,mat([0x624733,0x705640,0x58422f][i%3],.96,.02),false);board.userData.board=true;boards.push(board)}
    window.__barricades.push({x,z,side,boards,health:4,repairs:0,attackTimer:0,repairCooldown:0});

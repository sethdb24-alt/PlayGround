import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {ZombieModelLibrary,playZombieClip} from './zombie-model.js';

export const zombieModels=new ZombieModelLibrary();

const variants=[
 ['INFECTED MILITARY OFFICER',0x4f6048,1],['DECAYING INFANTRY SOLDIER',0x685044,1.45],['INFECTED LAB SCIENTIST',0x4b4a42,.72],['FACILITY TECHNICIAN',0x4f6a50,1.05],['BURNED MILITARY SOLDIER',0x605849,1.25],['INFECTED SECURITY GUARD',0x596159,.95],['FROZEN CIVILIAN',0x46535a,1.2],['HAZMAT WORKER',0x73503e,.85],['INFECTED MEDICAL PERSONNEL',0x3f5142,.65],['ARMORED RIOT OFFICER',0x303d45,1.15],['PARTIAL SKELETAL SOLDIER',0x6a6252,1.35],['MAINTENANCE WORKER',0x5d5a42,.9],['MUTATED HEAVY SOLDIER',0x56483c,.7],['INFECTED PRISONER',0x4c5346,1.1],['RAPID RUNNER',0x4c4c62,1.3],['CONTAINMENT SUBJECT',0x5d6045,.55]
];

let fallbackWarning=false;

function makeFallback(v){
 const g=new THREE.Group();
 const skin=new THREE.MeshStandardMaterial({color:v[1],roughness:.78,emissive:0x071008,emissiveIntensity:.15});
 const dark=new THREE.MeshStandardMaterial({color:0x1d211f,roughness:.9});
 const torso=new THREE.Mesh(new THREE.BoxGeometry(.58,.75,.34),skin);torso.position.y=1.35;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),skin);head.position.y=1.95;g.add(head);
 for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.62,4,6),skin);arm.position.set(s*.43,1.25,.22);arm.rotation.x=-.85;g.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.55,4,6),dark);leg.position.set(s*.18,.48,0);g.add(leg)}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g;
}

export function spawnZombie(scene,playerPos,index,round=1){
 const v=variants[index%variants.length];
 let g,model=null;
 if(zombieModels.template){model=zombieModels.createVariant(index);g=model.root}else{g=makeFallback(v);if(!fallbackWarning){fallbackWarning=true;console.warn('Zombie GLB unavailable; using temporary primitive fallback')}}
 const angle=Math.random()*Math.PI*2,r=12+Math.random()*4;g.position.set(playerPos.x+Math.cos(angle)*r,0,playerPos.z+Math.sin(angle)*r);
 if(g.position.x>11)g.position.x=10.5;if(g.position.x<-11)g.position.x=-10.5;if(g.position.z>11)g.position.z=10.5;if(g.position.z<-11)g.position.z=-10.5;
 scene.add(g);
 const health=55+(round*10)+((v[2]<.8)?55:0);
 if(model){model.speedOffset=.82+Math.random()*(.45+(v[2]-.7)*.12);model.phase=Math.random()*10;playZombieClip(model,'walk',.15,model.speedOffset)}
 return {group:g,name:v[0],speed:v[2]*(.62+round*.025),health,maxHealth:health,flash:0,attackTimer:0,phase:Math.random()*6,model,index};
}

export function updateZombies(zombies,dt,playerPos,scene,barricades){
 for(const z of zombies){
  z.phase+=dt*z.speed*4;z.flash=Math.max(0,z.flash-dt);
  if(z.model){z.model.mixer.update(dt);z.model.headTime+=dt;
   z.group.traverse(o=>{if(o.isMesh&&o.material){o.material.emissive?.setHex(z.flash>0?0x8f3023:0x000000)}})
  }else{z.group.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.setHex(z.flash>0?0x8f3023:0x071008)});z.group.children.forEach((o,i)=>{if(i>=2&&i<6)o.rotation.x=-.75+Math.sin(z.phase+(i%2)*2)*.12})}
  const dx=playerPos.x-z.group.position.x,dz=playerPos.z-z.group.position.z,d=Math.hypot(dx,dz);
  if(d>1.25){const step=dt*z.speed;z.group.position.x+=dx/d*step;z.group.position.z+=dz/d*step;z.group.rotation.y=Math.atan2(dx,dz)}
  if(d<1.55){z.attackTimer-=dt;if(z.attackTimer<=0){z.attackTimer=1.05;if(z.model)playZombieClip(z.model,'idle',.12,.9);scene.userData.damage=12+(Math.random()*5)|0}}
  for(const b of barricades){const bd=Math.hypot(z.group.position.x-b.x,z.group.position.z-b.z);if(bd<1.3&&b.boards.length){z.attackTimer-=dt;if(z.attackTimer<=0){z.attackTimer=1.2;b.health--;b.boards.pop();if(b.boards.length){const board=b.boards[b.boards.length-1];board.visible=false}}}}
 }
}

zombieModels.load().then(()=>console.log('Zombie GLB loaded:',zombieModels.template.children.length,'root nodes;',zombieModels.clips.map(c=>c.name))).catch(e=>console.warn('Zombie GLB load failed:',e.message||e));

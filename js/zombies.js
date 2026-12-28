import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {ZombieModelLibrary,playZombieClip} from './zombie-model.js';

export const zombieModels=new ZombieModelLibrary();

const variants=[
 ['INFECTED MILITARY OFFICER',0x4f6048,1],['DECAYING INFANTRY SOLDIER',0x685044,1.45],['INFECTED LAB SCIENTIST',0x4b4a42,.72],['FACILITY TECHNICIAN',0x4f6a50,1.05],['BURNED MILITARY SOLDIER',0x605849,1.25],['INFECTED SECURITY GUARD',0x596159,.95],['FROZEN CIVILIAN',0x46535a,1.2],['HAZMAT WORKER',0x73503e,.85],['INFECTED MEDICAL PERSONNEL',0x3f5142,.65],['ARMORED RIOT OFFICER',0x303d45,1.15],['PARTIAL SKELETAL SOLDIER',0x6a6252,1.35],['MAINTENANCE WORKER',0x5d5a42,.9],['MUTATED HEAVY SOLDIER',0x56483c,.7],['INFECTED PRISONER',0x4c5346,1.1],['RAPID RUNNER',0x4c4c62,1.3],['CONTAINMENT SUBJECT',0x5d6045,.55]
];

let fallbackWarning=false;

const bloodParticles=[];
const bloodDecals=[];

function getBoneWorldHeight(z, boneName){
  if(!z.model?.bones) return null;
  const bone=z.model.bones[boneName];if(!bone)return null;
  const p=new THREE.Vector3();bone.getWorldPosition(p);return p.y;
}

export function classifyZombieHit(z,hitPoint,hitObject){
  for(let o=hitObject;o&&o!==z.group;o=o.parent){
    const name=(o.name||'').toLowerCase();
    if(/head|neck/.test(name))return {region:'head',multiplier:2.25};
    if(/arm|hand|shoulder/.test(name))return {region:'arm',multiplier:.85};
    if(/leg|foot|thigh|calf/.test(name))return {region:'leg',multiplier:.7};
  }
  let headY=getBoneWorldHeight(z,'head');
  if(headY===null)headY=z.group.position.y+1.95;
  if(Math.abs(hitPoint.y-headY)<.2)return {region:'head',multiplier:2.25};
  if(hitPoint.y>1.12)return {region:'torso',multiplier:1};
  if(hitPoint.y>.55)return {region:'arm',multiplier:.85};
  return {region:'leg',multiplier:.7};
}

function createBloodBurst(scene,position,normal,count=9){
  const mat=new THREE.MeshBasicMaterial({color:0x6c1110,transparent:true,opacity:.92});
  const root=new THREE.Group();root.position.copy(position);
  for(let i=0;i<count;i++){
    const p=new THREE.Mesh(new THREE.SphereGeometry(.018+Math.random()*.018,5,4),mat);
    p.userData.velocity=new THREE.Vector3((Math.random()-.5)*1.15,Math.random()*1.05,(Math.random()-.5)*1.15).add(normal?.clone().multiplyScalar(.65)||new THREE.Vector3());
    p.userData.life=.45+Math.random()*.55;root.add(p);
  }
  scene.add(root);bloodParticles.push(root);
}

function createBloodDecal(scene,position){
  if(bloodDecals.length>=28)scene.remove(bloodDecals.shift());
  const mat=new THREE.MeshBasicMaterial({color:0x45100e,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
  const decal=new THREE.Mesh(new THREE.CircleGeometry(.08+Math.random()*.12,9),mat);
  decal.rotation.x=-Math.PI/2;decal.position.set(position.x,.025,position.z);decal.position.y=.026;decal.scale.set(1+Math.random()*1.7,.55+Math.random()*.8,1);scene.add(decal);bloodDecals.push(decal);
}

export function applyZombieDamage(z,damage,scene,hitPoint,normal,regionHint,hitObject){
  const region=regionHint||classifyZombieHit(z,hitPoint||z.group.position.clone(),hitObject);
  const actual=damage*region.multiplier;z.health-=actual;z.flash=.12;z.hit=true;z.hitRegion=region.region;
  z.hitReaction=region.region==='head'?.28:region.region==='leg'?.42:.24;
  z.direction=(hitPoint?.x||0)-z.group.position.x;
  createBloodBurst(scene,hitPoint||z.group.position.clone().add(new THREE.Vector3(0,1.3,0)),normal||new THREE.Vector3(0,.2,1),region.region==='head'?14:9);
  if(region.region==='leg')z.speedMultiplier=.58;else z.speedMultiplier=region.region==='head'?.82:1;
  if(Math.random()<.55)createBloodDecal(scene,hitPoint||z.group.position);
  return {damage:actual,region:region.region};
}

export function getZombieHitCount(){return bloodParticles.length}

export function updateZombieEffects(scene,dt){
  for(let i=bloodParticles.length-1;i>=0;i--){const root=bloodParticles[i];let alive=false;for(const p of root.children){p.userData.life-=dt;if(p.userData.life>0){alive=true;p.userData.velocity.y-=2.8*dt;p.position.addScaledVector(p.userData.velocity,dt);if(p.position.y<.02)p.userData.velocity.multiplyScalar(.1)}}if(!alive){scene.remove(root);bloodParticles.splice(i,1)}}
}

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
 return {group:g,name:v[0],speed:v[2]*(.62+round*.025),health,maxHealth:health,flash:0,hitReaction:0,attackTimer:0,phase:Math.random()*6,model,index,dying:false,corpseTime:0,speedMultiplier:1};
}

export function updateZombies(zombies,dt,playerPos,scene,barricades){
 for(const z of zombies){
  if(z.dying){if(z.model)z.model.mixer.update(dt);continue}
  z.phase+=dt*z.speed*4;z.flash=Math.max(0,z.flash-dt);z.hitReaction=Math.max(0,z.hitReaction-dt);if(z.model?.bones){const t=z.phase+z.model.staggerSeed;if(z.model.bones.head)z.model.bones.head.rotation.y=Math.sin(t*2.2)*.12; if(z.model.bones.leftArm)z.model.bones.leftArm.rotation.x=-.18+Math.sin(t*1.5)*.10; if(z.model.bones.rightArm)z.model.bones.rightArm.rotation.x=-.18+Math.cos(t*1.7)*.10}
  if(z.model){z.model.mixer.update(dt);z.model.headTime+=dt;
   z.group.traverse(o=>{if(o.isMesh&&o.material){o.material.emissive?.setHex(z.flash>0?0x8f3023:0x000000)}})
  }else{z.group.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.setHex(z.flash>0?0x8f3023:0x071008)});z.group.children.forEach((o,i)=>{if(i>=2&&i<6)o.rotation.x=-.75+Math.sin(z.phase+(i%2)*2)*.12})}
  const dx=playerPos.x-z.group.position.x,dz=playerPos.z-z.group.position.z,d=Math.hypot(dx,dz);
  if(d>1.25){const step=dt*z.speed*(z.speedMultiplier||1);const stagger=z.hitReaction>0?Math.sin(z.phase*3)*.012:0;z.group.position.x+=dx/d*step+(-dz/d)*stagger;z.group.position.z+=dz/d*step+(dx/d)*stagger;z.group.rotation.y=Math.atan2(dx,dz)}
  if(d<1.55){z.attackTimer-=dt;if(z.attackTimer<=0){z.attackTimer=1.05;if(z.model)playZombieClip(z.model,'idle',.12,.9);scene.userData.damage=12+(Math.random()*5)|0}}
  for(const b of barricades){const bd=Math.hypot(z.group.position.x-b.x,z.group.position.z-b.z);if(bd<1.3&&b.boards.length){z.attackTimer-=dt;if(z.attackTimer<=0){z.attackTimer=1.2;b.health--;b.boards.pop();if(b.boards.length){const board=b.boards[b.boards.length-1];board.visible=false}}}}
 }
}

zombieModels.load().then(()=>console.log('Zombie GLB loaded:',zombieModels.template.children.length,'root nodes;',zombieModels.clips.map(c=>c.name))).catch(e=>console.warn('Zombie GLB load failed:',e.message||e));

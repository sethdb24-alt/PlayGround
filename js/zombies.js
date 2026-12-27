import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const variants=[
 ['SHAMBLER',0x4f6048,1],['RUNNER',0x685044,1.45],['BRUTE',0x4b4a42,.72],['SPITTER',0x4f6a50,1.05],['HUNTER',0x605849,1.25],['CADAVER',0x596159,.95],['WRAITH',0x46535a,1.2],['RAVAGER',0x73503e,.85],['ABOMINATION',0x3f5142,.65],['VOID WALKER',0x303d45,1.15],['STALKER',0x6a6252,1.35],['SCAVANGER',0x5d5a42,.9],['BREACHER',0x56483c,.7],['REVENANT',0x4c5346,1.1],['SPECTRE',0x4c4c62,1.3],['BLOATED',0x5d6045,.55]
];

export function spawnZombie(scene,playerPos,index,round=1){const v=variants[index%variants.length];const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:v[1],roughness:.78,emissive:0x071008,emissiveIntensity:.15});const dark=new THREE.MeshStandardMaterial({color:0x1d211f,roughness:.9});
 const torso=new THREE.Mesh(new THREE.BoxGeometry(.58,.75,.34),skin);torso.position.y=1.35;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),skin);head.position.y=1.95;g.add(head);
 for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.62,4,6),skin);arm.position.set(s*.43,1.25,.22);arm.rotation.x=-.85;g.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.55,4,6),dark);leg.position.set(s*.18,.48,0);g.add(leg)}
 const spine=new THREE.Mesh(new THREE.BoxGeometry(.08,.9,.05),dark);spine.position.set(0,1.35,-.19);g.add(spine);
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const angle=Math.random()*Math.PI*2,r=12+Math.random()*4;g.position.set(playerPos.x+Math.cos(angle)*r,0,playerPos.z+Math.sin(angle)*r);
 if(g.position.x>11)g.position.x=10.5;if(g.position.x<-11)g.position.x=-10.5;if(g.position.z>11)g.position.z=10.5;if(g.position.z<-11)g.position.z=-10.5;
 scene.add(g);const health=55+(round*10)+((v[2]<.8)?55:0);
 return {group:g,name:v[0],speed:v[2]*(.62+round*.025),health,maxHealth:health,flash:0,attackTimer:0,phase:Math.random()*6};
}

export function updateZombies(zombies,dt,playerPos,scene,barricades){for(const z of zombies){z.phase+=dt*z.speed*4;z.flash=Math.max(0,z.flash-dt);z.group.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.setHex(z.flash>0?0x8f3023:0x071008)});const dx=playerPos.x-z.group.position.x,dz=playerPos.z-z.group.position.z,d=Math.hypot(dx,dz);
  if(d>1.25){const step=dt*z.speed;z.group.position.x+=dx/d*step;z.group.position.z+=dz/d*step;z.group.rotation.y=Math.atan2(dx,dz)}
  z.group.children.forEach((o,i)=>{if(i>=2&&i<6)o.rotation.x=-.75+Math.sin(z.phase+(i%2)*2)*.12});
  if(d<1.55){z.attackTimer-=dt;if(z.attackTimer<=0){z.attackTimer=1.05;scene.userData.damage=12+(Math.random()*5)|0}}
  for(const b of barricades){const bd=Math.hypot(z.group.position.x-b.x,z.group.position.z-b.z);if(bd<1.3&&b.boards.length){z.attackTimer-=dt;if(z.attackTimer<=0){z.attackTimer=1.2;b.health--;b.boards.pop();if(b.boards.length){const board=b.boards[b.boards.length-1];board.visible=false};if(b.health<=0){} }} }
 }
}

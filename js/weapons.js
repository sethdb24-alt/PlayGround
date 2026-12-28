import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {applyZombieDamage} from './zombies.js';

export class WeaponSystem {
  constructor(camera,scene,audio){this.camera=camera;this.scene=scene;this.audio=audio;this.weapon='m1911';this.mag=12;this.reserve=48;this.maxMag=12;this.reloading=false;this.reloadTime=0;this.cooldown=0;this.shots=0;}
  equipCarbine(){this.weapon='k45';this.mag=30;this.reserve=90;this.maxMag=30}
  update(dt){if(this.cooldown>0)this.cooldown-=dt;if(this.reloadTime>0){this.reloadTime-=dt;if(this.reloadTime<=0){const n=Math.min(this.maxMag-this.mag,this.reserve);this.mag+=n;this.reserve-=n;this.reloading=false}}}
  reload(){if(this.reloading||this.mag>=this.maxMag||this.reserve<=0)return;this.reloading=true;this.reloadTime=this.weapon==='m1911'?1.25:.95;this.audio.reload()}
  fire(zombies,raycaster,camera){if(this.reloading||this.cooldown>0||this.mag<=0)return false;this.mag--;this.cooldown=this.weapon==='m1911'?0.16:.09;this.shots++;this.audio.shot(this.weapon);const flash=new THREE.PointLight(0xffc36a,3,5);flash.position.copy(camera.position);this.scene.add(flash);setTimeout(()=>this.scene.remove(flash),35);
    raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hits=raycaster.intersectObjects(zombies.map(z=>z.group),true);let hit=false;if(hits.length){const h=hits[0];const z=zombies.find(x=>h.object && (x.group===h.object||x.group.getObjectById(h.object.id)));if(z){const damage=this.weapon==='m1911'?38:31;applyZombieDamage(z,damage,this.scene,h.point,h.face?.normal?.clone(),undefined,h.object);hit=true}}return hit}
  knife(zombies,camera){let hit=false;for(const z of zombies){const d=z.group.position.distanceTo(camera.position);if(d<2.2){applyZombieDamage(z,65,this.scene,z.group.position.clone().add(new THREE.Vector3(0,1.3,0)),new THREE.Vector3(0,0,1),'torso');hit=true}}this.cooldown=.55;this.audio.knife();return hit}
}

export function createViewWeapon(camera){const g=new THREE.Group();const dark=new THREE.MeshStandardMaterial({color:0x1d211f,roughness:.38,metalness:.7});const metal=new THREE.MeshStandardMaterial({color:0x666a60,roughness:.32,metalness:.8});const slide=new THREE.Mesh(new THREE.BoxGeometry(.16,.11,.62),metal);slide.position.set(.48,-.42,-.72);const grip=new THREE.Mesh(new THREE.BoxGeometry(.16,.28,.22),dark);grip.position.set(.48,-.58,-.46);grip.rotation.x=-.18;g.add(slide,grip);camera.add(g);return g}

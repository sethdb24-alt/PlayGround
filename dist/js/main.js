import * as THREE from '/vendor/three/three.module.js';
import {buildEnvironment} from './environment.js';
import {createControls} from './controls.js';
import {WeaponSystem,createViewWeapon} from './weapons.js';
import {spawnZombie,updateZombies,updateZombieEffects} from './zombies.js';
import {AudioSystem} from './audio.js';

const $=s=>document.querySelector(s),canvas=$('#world');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b100e);scene.fog=new THREE.FogExp2(0x0b100e,.026);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,90);camera.position.set(0,1.7,7);scene.add(camera);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
scene.add(new THREE.HemisphereLight(0x9ba99c,0x171719,1.35));const playerLight=new THREE.PointLight(0x8f9e83,1.25,10);playerLight.position.set(0,1.55,0);camera.add(playerLight);
const env=buildEnvironment(scene),controls=createControls(canvas),audio=new AudioSystem(),weapon=new WeaponSystem(camera,scene,audio),viewWeapon=createViewWeapon(camera);
const clock=new THREE.Clock(),raycaster=new THREE.Raycaster();
let started=false,paused=false,dead=false,health=100,credits=500,armor=0,round=1,roundRemaining=0,spawnTimer=0,kills=0,roundKills=0,fireHeld=false,knifeTimer=0;let zombies=[],effects=[];window.__dfDebug={scene,camera,zombies};

function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),1800)}
function hud(){const hp=$('#health-fill'),fill=Math.max(0,health);hp.style.width=fill+'%';hp.style.background=fill<35?'#b94d3e':'#a8b9a1';$('#health-num').textContent=Math.ceil(fill);$('#armor').innerHTML=armor?'ARMOR<br>'+armor:'NO<br>ARMOR';$('#round').textContent=String(round).padStart(2,'0');$('#enemy-count').textContent=zombies.length+' HOSTILES';$('#ammo-mag').textContent=weapon.mag;$('#ammo-reserve').textContent=weapon.reserve;$('#credits').textContent=credits;$('#weapon-name').textContent=weapon.weapon==='m1911'?'THE LAST WORD':'K-45 CARBINE';$('#weapon-class').textContent=weapon.weapon==='m1911'?'SIDEARM · M1911':'CARBINE · K-45'}
function startRound(){roundRemaining=6+round*3;roundKills=0;spawnTimer=.8;$('#wave-state').textContent='INCOMING';toast('NIGHT CYCLE '+String(round).padStart(2,'0'))}
function begin(){started=true;paused=false;dead=false;$('#intro').classList.add('hidden');$('#gameover').classList.add('hidden');$('#pause').classList.add('hidden');$('#hud').classList.remove('hidden');if(matchMedia('(pointer:fine)').matches)canvas.requestPointerLock?.();audio.start();startRound();hud()}
$('#start').addEventListener('click',begin);$('#restart').addEventListener('click',()=>{location.reload()});$('#resume').addEventListener('click',()=>{paused=false;$('#pause').classList.add('hidden');canvas.requestPointerLock?.()});
for(const id of ['mobile-fire','mobile-knife','mobile-reload']){$('#'+id).addEventListener('touchstart',e=>{e.preventDefault();if(id==='mobile-fire')fireHeld=true;if(id==='mobile-knife')knife();if(id==='mobile-reload')weapon.reload()}, {passive:false})};
$('#mobile-fire').addEventListener('touchend',()=>fireHeld=false,{passive:true});
addEventListener('mousedown',e=>{if(e.button===0&&started&&!paused)fireHeld=true});addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false});
addEventListener('keydown',e=>{if(e.code==='KeyR')weapon.reload();if(e.code==='KeyF')knife();if(e.code==='KeyE')interact();if(e.code==='Escape'&&started&&!dead){paused=!paused;$('#pause').classList.toggle('hidden',!paused)}});

function knife(){if(knifeTimer>0)return;knifeTimer=.55;weapon.knife(zombies,camera);viewWeapon.rotation.z=-.5;setTimeout(()=>viewWeapon.rotation.z=0,180)}
function interact(){let nearest=null,best=2.1;for(const b of env.buyables){const d=Math.hypot(camera.position.x-b.x,camera.position.z-b.z);if(d<best){nearest=b;best=d}}if(!nearest)return;if(credits>=nearest.cost){credits-=nearest.cost;if(nearest.type==='weapon'){weapon.equipCarbine();toast('K-45 CARBINE ACQUIRED')}if(nearest.type==='ammo'){weapon.reserve+=60;toast('AMMO CACHE RESTOCKED')}if(nearest.type==='perk'){health=Math.min(100,health+35);armor=50;toast('FIELD DRESSING EQUIPPED')}if(nearest.type==='door'){nearest.mesh.visible=false;toast('TUNNEL OPEN');env.buyables=env.buyables.filter(b=>b!==nearest)}audio.buy()}else toast('NEED '+nearest.cost+' SCRAP')}

function canMove(pos){for(const c of env.colliders){if(Math.abs(pos.x-c.x)<c.hx+.28&&Math.abs(pos.z-c.z)<c.hz+.28)return false}return true}
function updatePlayer(dt){const yaw=controls.yaw();camera.rotation.set(controls.pitch(),yaw,0,'YXZ');let mx=0,mz=0;if(controls.keys.KeyW)mz+=1;if(controls.keys.KeyS)mz-=1;if(controls.keys.KeyA)mx-=1;if(controls.keys.KeyD)mx+=1;const touch=controls.move();mx+=touch[0];mz+=touch[1];const len=Math.hypot(mx,mz)||1;mx/=len;mz/=len;const speed=dt*3.7;const nx=camera.position.x+(Math.cos(yaw)*mx-Math.sin(yaw)*mz)*speed,nz=camera.position.z+(Math.sin(yaw)*mx+Math.cos(yaw)*mz)*speed;const tryx={x:nx,z:camera.position.z},tryz={x:camera.position.x,z:nz};if(canMove(tryx))camera.position.x=nx;if(canMove(tryz))camera.position.z=nz;camera.position.x=Math.max(-10.8,Math.min(10.8,camera.position.x));camera.position.z=Math.max(-10.8,Math.min(10.8,camera.position.z));if(knifeTimer>0)knifeTimer-=dt}

function update(dt){if(!started||paused||dead)return;updatePlayer(dt);weapon.update(dt);if(fireHeld){const hit=weapon.fire(zombies,raycaster,camera);if(hit){$('#hitmarker').classList.add('show');setTimeout(()=>$('#hitmarker').classList.remove('show'),90)}}
 spawnTimer-=dt;if(roundRemaining>0&&spawnTimer<=0&&zombies.length<8){zombies.push(spawnZombie(scene,camera.position,zombies.length,kills));roundRemaining--;spawnTimer=Math.max(.28,1.05-round*.045)}
 scene.userData.damage=0;updateZombies(zombies,dt,camera.position,scene,env.barricades);updateZombieEffects(scene,dt);if(scene.userData.damage){let dmg=scene.userData.damage;if(armor>0){const absorb=Math.min(armor,dmg);armor-=absorb;dmg-=absorb}health-=dmg;if(dmg>0){audio.hurt();$('#damage-flash').classList.add('show');setTimeout(()=>$('#damage-flash').classList.remove('show'),110)}scene.userData.damage=0}
 for(let i=zombies.length-1;i>=0;i--){const z=zombies[i];if(z.health<=0&&!z.dying){z.dying=true;z.corpseTime=2.8;if(z.model){z.model.mixer.stopAllAction();z.model.collapseTime=0}z.group.rotation.z=(z.index%2?-.18:.18)}if(z.dying){z.corpseTime-=dt;if(z.model){z.model.collapseTime+=dt;z.group.rotation.x=Math.min(1.25,z.model.collapseTime*.72);z.group.position.y=Math.max(-.72,z.group.position.y-z.model.collapseTime*.19)}}if(z.dying&&z.corpseTime<=0){scene.remove(z.group);zombies.splice(i,1);kills++;roundKills++;credits+=25+round*5;audio.tone(90,.05,'sawtooth',.025,50)}}
 let nearest=null,best=2.2;for(const b of env.buyables){const d=Math.hypot(camera.position.x-b.x,camera.position.z-b.z);if(d<best){nearest=b;best=d}}$('#prompt').textContent=nearest?'[ E ] '+nearest.name+'  '+nearest.cost+'¢':'';
 if(roundRemaining<=0&&zombies.length===0){round++;credits+=250;startRound()}
 if(health<=0){dead=true;document.exitPointerLock?.();$('#run-summary').textContent=`You survived ${round-1} nights. ${kills} hosts eliminated.`;$('#gameover').classList.remove('hidden');$('#hud').classList.add('hidden')}
 hud();viewWeapon.position.set(Math.sin(performance.now()*0.004)*.012,-.02+Math.sin(performance.now()*0.008)*.004,0)}

function animate(){requestAnimationFrame(animate);const dt=Math.min(.05,clock.getDelta());update(dt);renderer.render(scene,camera)}animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

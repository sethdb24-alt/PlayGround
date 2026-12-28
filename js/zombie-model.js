import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import {SkeletonUtils} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

export class ZombieModelLibrary {
  constructor(){this.template=null;this.clips=[];this.ready=null;this.loading=false}
  load(){if(this.ready)return this.ready;this.loading=true;this.ready=new Promise((resolve,reject)=>{new GLTFLoader().load('./assets/zombies/soldier.glb',gltf=>{this.template=gltf.scene;this.clips=gltf.animations||[];this.template.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true}});resolve(gltf)},undefined,reject)});return this.ready}
  createVariant(index=0){if(!this.template)return null;
    const root=SkeletonUtils.clone(this.template);root.scale.setScalar(.0104+((index%5)*.00018));
    const decay=[0x71806b,0x8c806e,0x66705f,0x7e765f,0x5d7161,0x879078,0x6c6257,0x765f50,0x65735a,0x7c705e,0x6b7563,0x7f886f,0x5d5c52,0x8a7d65,0x65715f,0x718269];
    const bones={};
    root.traverse(o=>{if(o.isBone){bones[o.name.toLowerCase()]=o} if(o.isMesh&&o.material){o.material=o.material.clone();o.material.roughness=.78;o.material.metalness=Math.min(o.material.metalness||0,.12);o.material.color.offsetHSL(((index%7)-3)*.008,-.08,-.055);const name=(o.material.name||o.name||'').toLower();if(/skin|body|head|face|human/i.test(name)||o.name.toLowerCase().includes('body')){o.material.color.setHex(decay[index%decay.length]);o.material.roughness=.92;o.material.emissive=new THREE.Color(0x090b06);o.material.emissiveIntensity=.12}else{o.material.color.offsetHSL(-.025,-.12,-.10)}o.material.needsUpdate=true}});
    const findBone=names=>{for(const n of names){if(bones[n])return bones[n]} for(const [n,b] of Object.entries(bones)){if(names.some(x=>n.includes(x)))return b}};
    const head=findBone(['head','mixamorighead']);const spine=findBone(['spine','mixamorigspine']);const leftArm=findBone(['leftarm','left_upper','upperarm.l','mixamorigleftarm']);const rightArm=findBone(['rightarm','right_upper','upperarm.r','mixamorigrightarm']);
    if(head){head.rotation.z=(index%2?-.075:.055);head.rotation.x=-.08-Math.random()*.10}if(spine){spine.rotation.z=(index%3-1)*.025;spine.rotation.x=-.035-(index%4)*.012}if(leftArm)leftArm.rotation.z=-.12-(index%5)*.018;if(rightArm)rightArm.rotation.z=.12+(index%5)*.018;
    const eyeMat=new THREE.MeshStandardMaterial({color:0xffad32,emissive:0xff7a12,emissiveIntensity:2.1,roughness:.25});
    if(head){for(const sx of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),eyeMat);eye.position.set(sx*.032,.028,.082);eye.castShadow=false;head.add(eye)}}
    const woundMat=new THREE.MeshStandardMaterial({color:0x6f1712,roughness:.62,emissive:0x220300,emissiveIntensity:.15});
    if(spine){for(let i=0;i<1+(index%3);i++){const wound=new THREE.Mesh(new THREE.SphereGeometry(.018+i*.006,8,6),woundMat);wound.scale.set(1.4,.32,1);wound.position.set((i-.5)*.055,.04,.115-(i*.01));spine.add(wound)}}
    const mixer=new THREE.AnimationMixer(root);const find=n=>this.clips.find(c=>c.name.toLowerCase().includes(n));const idle=find('idle'),walk=find('walk'),run=find('run');
    return {root,mixer,clips:{idle,walk,run},active:null,headTime:Math.random()*10,heightScale:.018+((index%4)*.0005),woundCount:1+(index%3),bones:{head,spine,leftArm,rightArm},procedural:true,staggerSeed:Math.random()*6.28,limbIndex:index%4};
  }
}

export function playZombieClip(model,name,fade=.25,speed=1){if(!model||!model.clips)return;const clip=model.clips[name];if(!clip)return;const next=model.mixer.clipAction(clip);next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(fade).play();if(model.active&&model.active!==next)model.active.crossFadeTo(next,fade,true);model.active=next}

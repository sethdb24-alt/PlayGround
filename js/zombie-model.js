import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import {SkeletonUtils} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

export class ZombieModelLibrary {
  constructor(){this.template=null;this.clips=[];this.ready=null;this.loading=false}
  load(){if(this.ready)return this.ready;this.loading=true;this.ready=new Promise((resolve,reject)=>{new GLTFLoader().load('./assets/zombies/soldier.glb',gltf=>{this.template=gltf.scene;this.clips=gltf.animations||[];this.template.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true;if(o.material){o.material.roughness=.82;o.material.metalness=Math.min(o.material.metalness||0,.18)}}});resolve(gltf)},undefined,reject)});return this.ready}
  createVariant(index=0){if(!this.template)return null;const root=SkeletonUtils.clone(this.template);root.scale.setScalar(.01+.00035*(index%4));
    const colors=[0x56624f,0x59483f,0x4a5559,0x5a4b43,0x463f38,0x52624f,0x66705f,0x4d6152,0x6a5e50,0x4e5052,0x4d463f,0x56604c,0x4a4038,0x655849,0x5e6254,0x4b5847];
    const tint=colors[index%colors.length];root.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color.offsetHSL(((index%5)-2)*.012, -.05, -.03);if(o.material.name&&/skin/i.test(o.material.name))o.material.color.setHex(tint);o.material.needsUpdate=true}});
    const mixer=new THREE.AnimationMixer(root);const find=n=>this.clips.find(c=>c.name.toLowerCase().includes(n));
    const idle=find('idle'),walk=find('walk'),run=find('run');return {root,mixer,clips:{idle,walk,run},active:null,headTime:Math.random()*10,heightScale:.018+((index%4)*.0005)}
  }
}

export function playZombieClip(model,name,fade=.25,speed=1){if(!model||!model.clips)return;const clip=model.clips[name];if(!clip)return;const next=model.mixer.clipAction(clip);next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(fade).play();if(model.active&&model.active!==next)model.active.crossFadeTo(next,fade,true);model.active=next}

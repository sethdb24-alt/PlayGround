export class AudioSystem{
 constructor(){this.ctx=null}
 start(){if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)()}
 tone(freq,duration=.08,type='square',volume=.03,slide=0){if(!this.ctx)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,this.ctx.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(slide,this.ctx.currentTime+duration);g.gain.setValueAtTime(volume,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+duration);o.connect(g).connect(this.ctx.destination);o.start();o.stop(this.ctx.currentTime+duration)}
 shot(w){this.tone(w==='m1911'?95:150,.11,'sawtooth',.09,45)}reload(){this.tone(220,.04,'square',.025,140);setTimeout(()=>this.tone(280,.05,'square',.018,180),180)}knife(){this.tone(520,.08,'triangle',.035,180)}hurt(){this.tone(70,.18,'sawtooth',.07,35)}buy(){[330,440,660].forEach((f,i)=>setTimeout(()=>this.tone(f,.08,'square',.025),i*55))}
}

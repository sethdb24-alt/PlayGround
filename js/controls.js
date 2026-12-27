export function createControls(canvas) {
  const keys={};let yaw=0,pitch=0,moveX=0,moveY=0,lookTouch=null;
  addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'){} });
  addEventListener('keyup',e=>{keys[e.code]=false});
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.0022;pitch-=e.movementY*.0020;pitch=Math.max(-1.35,Math.min(1.35,pitch))}});
  const stick=document.querySelector('#stick'),knob=document.querySelector('#stick-knob');
  if(stick){let stickId=null;const update=e=>{const t=[...e.touches].find(x=>x.identifier===stickId);if(!t)return;const r=stick.getBoundingClientRect(),dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),d=Math.max(r.width/2,1),n=Math.max(-1,Math.min(1,Math.hypot(dx,dy)/d));moveX=dx/d*n;moveY=-dy/d*n;knob.style.transform=`translate(${dx*n*.32}px,${dy*n*.32}px)`};stick.addEventListener('touchstart',e=>{stickId=e.changedTouches[0].identifier;e.preventEvent&&e.preventEvent()}, {passive:true});stick.addEventListener('touchmove',update,{passive:true});stick.addEventListener('touchend',()=>{stickId=null;moveX=0;moveY=0;knob.style.transform='translate(0,0)'},{passive:true})}
  canvas.addEventListener('touchstart',e=>{if(e.touches[0].clientX>innerWidth*.55)lookTouch={id:e.touches[0].identifier,x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
  canvas.addEventListener('touchmove',e=>{if(!lookTouch)return;const t=[...e.touches].find(x=>x.identifier===lookTouch.id);if(!t)return;yaw-= (t.clientX-lookTouch.x)*.004;pitch-= (t.clientY-lookTouch.y)*.004;pitch=Math.max(-1.35,Math.min(1.35,pitch));lookTouch.x=t.clientX;lookTouch.y=t.clientY},{passive:true});
  canvas.addEventListener('touchend',()=>{lookTouch=null},{passive:true});
  return {keys,yaw:()=>yaw,pitch:()=>pitch,move:()=>[moveX,moveY],setYaw:v=>yaw=v,setPitch:v=>pitch=v};
}

(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', svg=document.querySelector('#screen'),frame=document.querySelector('#arcade');
const demo=document.querySelector('#demo'),field=document.querySelector('#playfield'),hint=document.querySelector('#hint');
const status=document.querySelector('#result');
const map=__TARGETS__, keys=new Set(), live=[],shots=[],flashes=[];
let mode='demo',ship,points,seconds,cooldown,previousFrame=0,animation=0,tx=535,held=false,score,info,notice;
function node(tag,atts={},text=''){
 let e=document.createElementNS(NS,tag);
 for(let [k,v] of Object.entries(atts)) e.setAttribute(k,String(v));
 if(text)e.textContent=text;field.append(e);return e;
}
const at=(e,x,y)=>e.setAttribute('transform','translate('+x+' '+y+')');
function text(x,y,size,anchor='end',color='#f4f3ed'){
 return node('text',{x,y,'font-family':'ui-monospace,Consolas,monospace','font-size':size,'font-weight':'bold',fill:color,'text-anchor':anchor})
}
function drawScore(){
 score.textContent='HITS  '+points+' / '+map.length;
 info.textContent=mode==='paused'?'P / TAP TO RESUME':mode==='won'||mode==='lost'?'TAP / ENTER TO REPLAY':live.length+' LEFT  /  '+Math.ceil(seconds)+'s  /  P PAUSE  /  ESC EXIT';
}
function startGame(){
 if(!map.length)return;
 window.cancelAnimationFrame(animation);
 mode='active';seconds=Math.max(60,map.length);points=0;cooldown=0;previousFrame=0;held=false;
 live.length=shots.length=flashes.length=0;keys.clear();
 demo.style.display=hint.style.display='none';
 field.replaceChildren();status.textContent='';
 for(const obj of map){
  let elem=node('rect',{x:obj.x-7.5,y:obj.y-6,width:15,height:12,rx:1,fill:obj.color});
  live.push({...obj,elem});
 }
 ship=node('use',{href:'#sprite'}); at(ship,tx=535,218);
 score=text(1044,271,16);info=text(1044,35,14,'end','#c1c6cd');notice=text(540,218,18,'middle','#ffbe79');
 drawScore();animation=window.requestAnimationFrame(step);
}
function endGame(state){
 mode=state;held=false;keys.clear();
 if(state==='demo'){
   field.replaceChildren();demo.style.display=hint.style.display='';status.textContent='Demo';return
 }
 notice.textContent=state==='won'?'ALL CLEAR  /  '+points+' PTS':'TIME UP  /  '+points+' PTS';
 ship.setAttribute('visibility','hidden');drawScore();status.textContent=notice.textContent;
}
function pause(){
 if(mode==='active'){
  ship.setAttribute('visibility','hidden');mode='paused';held=false;keys.clear();notice.textContent='PAUSED';drawScore();
 }else if(mode==='paused'){
  ship.setAttribute('visibility','visible');mode='active';previousFrame=0;notice.textContent='';window.cancelAnimationFrame(animation);animation=window.requestAnimationFrame(step);
 }
}
function fire(){
 if(cooldown>0||mode!=='active')return;
 let e=node('use',{href:'#beam'});at(e,tx,193);shots.push({e,x:tx,y:193});cooldown=.145
}
function step(ms){
 if(mode!=='active')return;
 const elapsed=previousFrame?(ms-previousFrame)/1000:0;
 let dt=Math.min(.05,elapsed);previousFrame=ms;
 seconds=Math.max(0,seconds-elapsed);cooldown-=dt;
 let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 tx=Math.max(81,Math.min(1014,tx+dx*326*dt));at(ship,tx,218);
 if(held||keys.has('Space'))fire();
 for(let j=shots.length-1;j>=0;j--){
  const shot=shots[j],old=shot.y;
  shot.y-=440*dt;at(shot.e,shot.x,shot.y);
  const k=live.findIndex(t=>Math.abs(t.x-shot.x)<9.2&&old+5>=t.y&&shot.y-5<=t.y);
  if(k!==-1){
   const t=live.splice(k,1)[0];points+=t.points;t.elem.remove();
   let fx=node('use',{href:'#burst'});at(fx,t.x,t.y);flashes.push({fx,age:0});
  }
  if(k!==-1||shot.y<74){shot.e.remove();shots.splice(j,1)}
 }
 for(let j=flashes.length-1;j>=0;j--){
  let f=flashes[j];f.age+=dt;f.fx.setAttribute('opacity',String(Math.max(0,1-f.age/.24)));
  if(f.age>=.24){f.fx.remove();flashes.splice(j,1)}
 }
 drawScore();
 if(!live.length)return endGame('won');
 if(!seconds)return endGame('lost');
 animation=window.requestAnimationFrame(step)
}
function aim(e){
 let r=svg.getBoundingClientRect();
 let cursor=Math.max(80,Math.min(1014,(e.clientX-r.left)/r.width*1080));
 let nearest=live.map(t=>t.x).sort((a,b)=>Math.abs(a-cursor)-Math.abs(b-cursor))[0];
 tx=nearest!=null && Math.abs(cursor-nearest)<Math.max(10,14*1080/r.width)?nearest:cursor;
 at(ship,tx,218);
}
frame.addEventListener('pointerdown',e=>{
 if(!map.length||!e.isPrimary||e.button!==0)return;
 e.preventDefault();frame.focus({preventScroll:true});
 if(mode==='paused'){pause();return}
 if(mode!=='active')startGame();
 frame.setPointerCapture(e.pointerId);held=true;aim(e);fire();
});
frame.addEventListener('pointermove',e=>{if(held&&e.isPrimary)aim(e)});
for(const key of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(key,()=>{held=false});
frame.addEventListener('keydown',e=>{
 if(!map.length||!['Space','Enter','ArrowLeft','ArrowRight','KeyA','KeyD','KeyP','Escape'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='Escape')return endGame('demo');
 if(e.code==='KeyP'||mode==='paused')return pause();
 if(mode!=='active')startGame();
 keys.add(e.code);if(e.code==='Space')fire()
});
frame.addEventListener('keyup',e=>keys.delete(e.code));
function blur(){if(mode==='active')pause()}
frame.addEventListener('blur',blur);
window.addEventListener('blur',blur);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
/* Keyboard and touch controls are local to this board. */
})();

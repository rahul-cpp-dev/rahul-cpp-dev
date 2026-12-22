import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const day = 86400000;
const date = t => new Date(t).toISOString().slice(0,10);
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const dayLabel = t => new Date(t).getUTCDate()+' '+months[new Date(t).getUTCMonth()]+' '+new Date(t).getUTCFullYear();
const n = v => +v.toFixed(3);
const x = col => n(84+col*17.72);
const y = row => 82+row*15;
const tint = count => count>=8?'#ffed91':count>=4?'#ffcc3f':count>=2?'#ff8e39':'#ff6e2b';
const p = (text,x,y,size=15,c='#aaaeb5',anchor='start') =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+c+'" font-family="ui-monospace,monospace">'+esc(text)+'</text>';
const cell = (a,b,color) => '<rect x="'+n(a-7.3)+'" y="'+(b-6)+'" width="14.6" height="12" rx="1.35" fill="'+color+'"/>';
const rect = (a,b,w,h,c,r=0)=>'<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const part = (tag,z)=>'<g '+tag+'>'+z+'</g>';
const place = (a,b,z)=>part('transform="translate('+a+' '+b+')"',z);
const ship = '<path d="M-16 -11L-11 -23H11L16 -11Z" fill="#e9e8dd"/><rect x="-27" y="-10" width="54" height="23" rx="4" stroke="#45484f" stroke-width="1.25" fill="#1b1e24"/>'+rect(-10,-5,20,12,'#e5e4da',1)+'<path d="M-7 1L-4 -2L-1 4L2 -1L5 3L7 1" stroke="#e76022" stroke-width="1.7" fill="none"/><circle cx="-17" cy="1" r="5" fill="#ff7030"/><circle cx="17" cy="1" r="5" fill="#42bdf6"/><path d="M-17 1l2 -3M17 1l-2 -3" stroke="#131518" stroke-width="1.7"/>'+rect(-20,14,5,3,'#393f49',1)+rect(15,14,5,3,'#393f49',1);
const laser = rect(-2,-5,4,15,'#ff8133',2)+rect(-1,-6,2,9,'#fff1b3',1);
const flash = '<path d="M-14 0h6M14 0h-6M0 13v-5M0 -13v5M8 8l-3 -3M-8 8l3 -3M-8 -8l3 3M8 -8l-3 3" stroke="#ffbb70" stroke-width="2"/><circle r="4" fill="#ffffdc"/>';
const rail = '<path d="M10 1H1070L1079 10V281L1070 290H10L1 281V10Z" stroke="#353940" stroke-width="1.4" fill="#121316"/><rect x="13" y="12" width="1054" height="36" fill="#0d0e11" stroke="#2a2d32" rx="3"/><circle cx="33" cy="30" r="4.3" fill="#ff7030"/><circle cx="47" cy="30" r="3.5" fill="#42bdf6"/>'+p('SPACE SHOOTER',63,35,16,'#efefef')+'<path d="M78 239H1013" stroke="#3b4047" stroke-width="1.7" stroke-dasharray="2 5"/>';
const hitText = (v,total)=> p('HITS  '+v+' / '+total,1044,271,16,'#f2f2ee','end');

export function calendar(counts, today){
  const end = Date.parse(today+'T00:00:00Z');
  if (!Number.isFinite(end)) throw Error('Invalid cutoff');
  const start = end-(52*7+new Date(end).getUTCDay())*day;
  const days=[];
  let base='';
  for (let col=0;col<53;col++){
    const sunday=start+7*col*day;
    const month=new Date(sunday).getUTCMonth();
    if(new Date(sunday-day*7).getUTCMonth()!==month && col<52)base+=p(months[month].toUpperCase(),x(col)-7,66,12.6,'#999fa7');
    for(let row=6;row>=0;row--){
      const t=sunday+row*day;
      if(t>end)continue;
      const count=counts[date(t)]??0;
      if(!Number.isSafeInteger(count)||count<0)throw Error('Invalid commit count');
      if(count)days.push({x:x(col),y:y(row),date:date(t),count,color:tint(count)});
      base+=cell(x(col),y(row),'#23262b');
    }
  }
  return {days,base,start,end};
}

export function game(counts,today,interactive=false){
 const {base,days,start,end}=calendar(counts,today);
 const total=days.reduce((v,d)=>v+d.count,0);
 const targets=days.flatMap(d=>Array.from({length:d.count},(_,i)=>({...d,left:d.count-i,points:1})));
 const period=n(4.5+total*.91);
 const title=total+' public commit'+(total===1?'':'s')+' from '+dayLabel(start)+' to '+dayLabel(end)+'. One hit per commit.';
 let bg=rail+base;
 ['MON','WED','FRI'].forEach((v,i)=>bg+=p(v,63,y(i*2+1)+4.5,13,'#a4a8af','end'));
 bg+=part('id="hint"',p(interactive?'TAP OR PRESS SPACE TO PLAY':(dayLabel(start)+' — '+dayLabel(end)).toUpperCase(),1044,35,14.25,'#b0b5bc','end'));
 bg+=rect(33,260,8,8,'#ff7937',1.5)+p(total+' PUBLIC COMMIT'+(total===1?'':'S'),57,271,16,'#d4d6da');
 let rules='',shots='',score='',shipTrack=[],lights='';
 const keys=(name,frames)=>{
  rules+='@keyframes '+name+'{'+frames.map(([time,style])=>n(time*100/period)+'%{'+style+'}').join('')+'}.'+name+'{animation:'+name+' '+period+'s linear infinite}';
  return 'class="'+name+'"';
 };
 const tx=a=>'transform:translateX('+a+'px)';
 const opacity=(name,from,to)=>{
    let f=from>0?[[0,'opacity:0'],[from-.005,'opacity:0']]:[];
    f.push([from,'opacity:1'],[to-.005,'opacity:1'],[to,'opacity:0']);
    if(to<period)f.push([period,'opacity:0']);
    return keys(name,f);
 };
 const fire=i=>n(2.32+i*.91),hit=i=>n(fire(i)+.44);
 let offset=0;
 for(const [j,d] of days.entries()){
  const last=hit(offset+d.count-1);
  const attr=keys('day'+j,[[0,'opacity:1'],[last,'opacity:1'],[last+.17,'opacity:0.22'],[period-.55,'opacity:0.22'],[period-.1,'opacity:1'],[period,'opacity:1']]);
  lights+=part(attr+' data-day="'+d.date+'" data-count="'+d.count+'"','<title>'+d.date+' · '+d.count+'</title>'+cell(d.x,d.y,d.color));
  const first=fire(offset)-.12;
  lights+=part(opacity('caption'+j,first,last+.25)+' opacity="0"',p((dayLabel(Date.parse(d.date))+' · '+d.count+' commit'+(d.count===1?'':'s')).toUpperCase(),540,271,15,'#ffb272','middle'));
  offset+=d.count;
 }
 if(total){
  score=part(opacity('initScore',0,hit(0)),hitText(0,total));
  shipTrack.push([0,tx(540)],[.6,tx(540)]);
  targets.forEach((d,i)=>{
   const t=fire(i),finish=hit(i);
   shipTrack.push([t-.14,tx(d.x)],[t+.07,tx(d.x)]);
   const travel=keys('shot'+i,[[0,'opacity:0'],[t-.01,'opacity:0;transform:translateY(193px)'],[t,'opacity:1;transform:translateY(193px)'],[finish,'opacity:1;transform:translateY('+d.y+'px)'],[finish+.01,'opacity:0'],[period,'opacity:0']]);
   shots+=place(d.x,0,part(travel+' opacity="0"',laser));
   const burst=keys('hit'+i,[[0,'opacity:0'],[finish-.01,'opacity:0;transform:scale(.4)'],[finish+.04,'opacity:1;transform:scale(.88)'],[finish+.21,'opacity:0;transform:scale(1.2)'],[period,'opacity:0']]);
   shots+=place(d.x,d.y,part(burst+' opacity="0"',flash));
   score+=part(opacity('pts'+i,finish,i+1<total?hit(i+1):period)+' opacity="0"',hitText(i+1,total));
  });
  shipTrack.push([hit(total-1)+.22,tx(targets.at(-1).x)],[period-.45,tx(540)],[period,tx(540)]);
 } else {score=hitText(0,0)}
 const vehicle=part((total?keys('pilot',shipTrack):'')+' transform="translate(540 0)"',place(0,218,ship));
 const xml='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="291" viewBox="0 0 1080 291" role="img" aria-label="'+esc(title)+'"'+(interactive?' id="screen" preserveAspectRatio="none"':'')+'><title>'+esc(title)+'</title>'+
 '<style>@media (prefers-reduced-motion:no-preference){'+rules+'}</style>'+
 (interactive?'<defs>'+part('id="sprite"',ship)+part('id="beam"',laser)+part('id="burst"',flash)+'</defs>':'')+bg+
 part('id="demo"',lights+vehicle+shots+score)+(interactive?'<g id="playfield"></g>':'')+'</svg>';
 return {xml,targets,days,title}
}

export function generate(counts,today){
 const dir=fileURLToPath(new URL('../', import.meta.url));
 const normal=game(counts,today);
 const {xml,targets}=game(counts,today,true);
 const script=fs.readFileSync(join(dir,'tools/controls.js'),'utf8').replace('__TARGETS__',JSON.stringify(targets));
 const html='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>Rahul · Space Shooter</title>'+
 '<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d1013;color:#c6cacf;font:15px/1.4 system-ui,sans-serif}main{width:min(96%,1180px);text-align:center}svg{display:block;width:100%;height:auto}#arcade{touch-action:none;cursor:crosshair;user-select:none}#arcade:focus-visible{outline:2px solid #ff7128}#result{position:absolute;clip-path:inset(50%)}@media(max-width:700px){svg{height:41vw}body{font-size:13px}}</style></head>'+
 '<body><main><div id="arcade" tabindex="0" role="application" aria-label="Space Shooter. Move with arrow keys and shoot with Space.">'+xml+'</div><span id="result" aria-live="polite"></span><p>'+
 (targets.length?'Drag to aim and fire, or use ← → and Space. Press P to pause or Esc for the demo.':'No public commits during this period.')+
 '</p><p>'+esc(normal.title)+'</p></main><script>'+script+'</script></body></html>';
 const tmp=fs.mkdtempSync(join(tmpdir(),'shooter-'));
 try{
  const file=join(tmp,'Space_Shooter.html');
  fs.writeFileSync(file,html);
  fs.utimesSync(file,new Date('2020-01-01T00:00:00Z'),new Date('2020-01-01T00:00:00Z'));
  const data=execFileSync('zip',['-q','-X','-','Space_Shooter.html'],{cwd:tmp,env:{...process.env,TZ:'UTC'},maxBuffer:32*1024*1024});
  fs.writeFileSync(join(dir,'arcade/Space_Shooter.zip'),data);
  fs.writeFileSync(join(dir,'assets/space-shooter.svg'),normal.xml);
 } finally {fs.rmSync(tmp,{recursive:true,force:true})}
 return normal;
}

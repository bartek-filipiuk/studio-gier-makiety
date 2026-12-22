'use strict';
const $ = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
const range = (x,a,b) => clamp((x-a)/(b-a));
const ease = t => t*t*(3-2*t);
const mix = (a,b,t) => a+(b-a)*t;
const random = (a,b) => mix(a,b,Math.random());
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const motion = () => !reduce.matches;
const body = document.body;
const intro = $('.intro'), hero = $('.hero'), cat = $('#cat'), flight = $('.flight');
const title = $('h1'), decor = $('.decor'), shadow = $('.shadow');
const about = $('.about'), iris = $('.iris'), prints = all('.stack a');
const reel = $('.reel'), worlds = all('.world'), games = all('.gameNav div a');
const art = all('.world img'), copy = all('.copy'), lab = $('#lab'), team = $('#ekipa');
const menu = $('#menu'), toggle = $('#menuToggle'), sound = $('#sound');
const canvas = $('#fx'), ctx = canvas.getContext('2d');
const stars = all('.target'), score = $('#score'), hint = $('#hint');
let width, height, size, introLength, reelLength, reelTop, labTop, teamTop, endTop;
let scrollDirty=true, frame=0, scene=-1, heroZoom=0, activeHero=true;
let mx=0,my=0,px=0,py=0, particles=[], pingTime=-9000, lastTime=0;
let audio, enabled=false, count=0, jumps=0, started=0, best=Infinity;
const colors = ['#ff4227','#fff2d6','#13120f','#ffce23'];

function grain() {
  const tile=document.createElement('canvas');
  tile.width=tile.height=190;
  const g=tile.getContext('2d'), data=g.createImageData(190,190);
  for(let i=0;i<data.data.length;i+=4){
    data.data.fill(Math.random()*255,i,i+3);
    data.data[i+3]=185;
  }
  g.putImageData(data,0,0);
  $('.paper').style.setProperty('--noise','url('+tile.toDataURL()+')');
}

function note(hz,duration=.12,delay=0,wave='triangle',end=hz*1.04){
  if(!enabled)return;
  const o=audio.createOscillator(), gain=audio.createGain(), start=audio.currentTime+delay;
  o.type=wave;
  o.frequency.setValueAtTime(hz,start);
  o.frequency.exponentialRampToValueAtTime(end,start+duration);
  gain.gain.setValueAtTime(.001,start);
  gain.gain.exponentialRampToValueAtTime(.13,start+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  o.connect(gain).connect(audio.destination);
  o.start(start); o.stop(start+duration+.01);
}
sound.onclick=()=>{
  audio??=new AudioContext();
  audio.resume();
  enabled=!enabled;
  sound.setAttribute('aria-pressed',enabled);
  sound.title=enabled?'Wyłącz dźwięk':'Włącz dźwięk';
  [392,523,659].forEach((n,i)=>note(n,.17,i*.07));
};
document.addEventListener('pointerover',e=>{
  if(e.pointerType==='mouse' && e.target.closest('button,a') && !e.target.closest('button,a').contains(e.relatedTarget))note(670,.06);
});

function setMenu(open){
  body.classList.toggle('open',open);
  menu.inert=!open;
  $('main').inert=open;
  toggle.setAttribute('aria-expanded',open);
  $('#menuToggle span').textContent=open?'Zamknij':'Menu';
  note(open?270:400,.18,0,'triangle',open?490:220);
  if(!open)toggle.focus({preventScroll:true});
  scrollDirty=true; wake();
}
toggle.onclick=()=>setMenu(menu.inert);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !menu.inert)setMenu(false);
});

const weather=$('#weather'), breeze=weather.getContext('2d');
const motes=Array.from({length:64},()=>[Math.random(),Math.random(),Math.random()]);
function atmosphere(t){
  breeze.clearRect(0,0,width,size);
  if(!motion())return;
  for(const [a,b,z] of motes){
    const speed=.4+z;
    const x=(a+px*z*.05)*width;
    breeze.globalAlpha=.18+z*.41;
    if(scene===0){
      const offset=(b+t*.00054*speed)%1;
      const dx=x-width*.54,dy=(b-.56)*size;
      if(Math.abs(dx)<width*.26 || (dx<0 && Math.abs(dy)<size*.22))continue;
      breeze.strokeStyle='#ffe2a5';breeze.lineWidth=speed*1.35;
      breeze.beginPath();
      breeze.moveTo(width*.54+dx*(.55+offset),size*.55+dy*(.55+offset));
      breeze.lineTo(width*.54+dx*(.6+offset+z*.22),size*.55+dy*(.6+offset+z*.22));
      breeze.stroke();
    }else if(scene===1){
      const y=(1-(b+t*.000072*speed)%1)*size;
      breeze.strokeStyle='#b9ffff';breeze.lineWidth=.9;
      breeze.beginPath();breeze.arc(x+14*Math.sin(y*.025+a*4),y,1+z*z*5,0,Math.PI*2);breeze.stroke();
    }else{
      const y=((b+t*.000058*speed)%1)*size;
      breeze.fillStyle=z>.65?'#ffe770':'#fcffbb';
      breeze.beginPath();breeze.ellipse(x+34*Math.cos(y*.016+b),y,1+z*z*6,1+z,2*Math.sin(t*.002+a*4),0,Math.PI*2);breeze.fill();
    }
  }
}

function measure(){
  width=innerWidth; height=innerHeight;
  const dpr=Math.min(devicePixelRatio,1.5);
  canvas.width=width*dpr; canvas.height=height*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  size=hero.offsetHeight;
  weather.width=width;weather.height=size;
  introLength=intro.offsetHeight-size;
  reelTop=reel.offsetTop;
  reelLength=reel.offsetHeight-size;
  labTop=lab.offsetTop; teamTop=team.offsetTop; endTop=$('footer').offsetTop;
  scrollDirty=true; wake();
}
function destination(id){
  const stops={start:0,studio:introLength,gry:reelTop,glebia:reelTop+reelLength*.5,las:reelTop+reelLength,lab:labTop,ekipa:teamTop,kontakt:endTop};
  return stops[id]??0;
}
function navigate(id,smooth){
  window.scrollTo({top:destination(id),behavior:smooth && motion()?'smooth':'instant'});
  scrollDirty=true; wake();
}
all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  if(!menu.inert)setMenu(false);
  if(location.hash!==a.hash) history.pushState(null,'',a.hash);
  navigate(a.hash.slice(1),true);
}));
addEventListener('hashchange',()=>navigate(location.hash.slice(1),false));
addEventListener('resize',measure);
reduce.addEventListener('change',measure);
addEventListener('scroll',()=>{scrollDirty=true;wake()},{passive:true});
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||!motion())return;
  const distance=Math.hypot(e.clientX-(mx+.5)*width,e.clientY-(my+.5)*height);
  mx=e.clientX/width-.5; my=e.clientY/height-.5;
  if(activeHero && menu.inert && distance>6 && particles.length<18){
    particles.push({x:e.clientX,y:e.clientY,vx:random(-.5,.5),vy:-1.6,l:1,angle:0,
      color:Math.random()>.5?colors[0]:colors[1],r:random(2,5),k:.07});
  }
  wake();
});
document.addEventListener('pointerleave',()=>{mx=my=0;wake()});

// The pinned sequences are derived solely from scroll position, including on reverse.
function scrub(){
  const y=scrollY, animate=motion(), progress=clamp(y/introLength);
  const a=animate?progress:Number(progress>.48);
  hero.style.setProperty('--fade',1-range(a,.08,.23));
  body.classList.toggle('zooming',a>.16 && a<=.5);
  const radius=ease(range(a,.28,.66)), enter=ease(range(a,.43,.95));
  activeHero=a<.66;
  hero.inert=a>.21;
  about.inert=a<.66;
  hero.classList.toggle('paused',!activeHero);
  hero.style.visibility=activeHero?'visible':'hidden';
  heroZoom=range(a,0,.62);
  hero.style.opacity=1-range(a,.36,.63);
  iris.style.setProperty('--blink',motion()?Math.sin(Math.PI*range(a,.33,.62)):0);
  hero.style.transform='scale('+(1+heroZoom*heroZoom*1.15)+')';
  iris.style.clipPath='circle('+radius*79+'% at 50% 53%)';
  about.style.visibility=enter?'visible':'hidden';
  about.style.opacity=range(enter,0,.6);
  about.firstElementChild.style.transform='translateX('+(-50*(1-enter))+'%) rotate('+(-12*(1-enter))+'deg)';
  prints.forEach((card,i)=>{
    const t=ease(range(a,.45+i*.07,.87+i*.06));
    card.style.transform='perspective(1000px) translate('+(15*(1-i)*t)+'%,'+((1-t)*140)+'%) rotateY('+((1-t)*75)+'deg) rotate('+(t*[17,-16,3][i])+'deg)';
  });
  const r=clamp((y-reelTop)/reelLength);
  const current=r<.25?0:r<.75?1:2;
  const inReel=y+size>reelTop && y<labTop;
  if(inReel){
    const t=animate?ease(range(r,.14,.36)):Number(current>0);
    const u=animate?ease(range(r,.64,.86)):Number(current>1);
    const x=127*(1-t);
    worlds[1].style.clipPath=t===1?'none':'polygon('+x+'% 0,100% 0,100% 100%,'+(x-27)+'% 100%,'+(x-12)+'% 41%,'+(x-18)+'% 47%)';
    worlds[2].style.clipPath=u===1?'none':'circle('+u*93+'% at 68% 46%)';
    const shifts=[-t,1-t-u,1-u];
    worlds.forEach((world,i)=>{
      const s=shifts[i];
      world.style.visibility=Math.abs(s)>.999?'hidden':'visible';
      world.style.setProperty('--zoom',1.04+Math.abs(s)*.27);
      copy[i].style.transform='translateX('+(s*42)+'%) rotate('+(s*-9)+'deg)';
      copy[i].style.opacity=1-range(Math.abs(s),.08,.44);
    });
  }
  if(scene!==current){
    scene=current;
    worlds.forEach((w,i)=>{
      w.inert=scene!==i;
      if(i===scene)games[i].setAttribute('aria-current','true');else games[i].removeAttribute('aria-current');
    });
    const [prev,next]=all('.gameNav .round');
    prev.href='#'+['studio','gry','glebia'][scene];
    next.href='#'+['glebia','las','lab'][scene];
  }
  body.classList.toggle('dark',a>.50 && y<labTop-size*.09);
  const labProgress=animate?ease(range(y,labTop-size*.95,labTop-size*.08)):1;
  $('.display').style.transform='perspective(900px) rotateY('+(1-labProgress)*-65+'deg) rotate('+(1-labProgress)*18+'deg) scale('+(labProgress*.45+.55)+')';
  const face=animate?ease(range(y,teamTop-size*.8,teamTop-size*.08)):1;
  $('.selected').style.transform='translateX('+120*(1-face)+'%) rotate('+360*(1-face)+'deg)';
  team.classList.toggle('paused',y+size<teamTop||y>endTop);
  const end=animate?ease(range(y,endTop-size*.9,endTop)):1;
  $('footer img').style.translate=(1-end)*80+'% '+(1-end)*50+'%';
  $('footer img').style.rotate=70*(1-end)+'deg';
  scrollDirty=false;
}

function burst(x,y,n=22,palette=colors){
  if(!motion())return;
  for(let i=0;i<n;i++){
    const angle=Math.random()*Math.PI*2, v=random(2,10);
    particles.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v-2,l:1,angle,
      color:palette[i%palette.length],r:random(3,10),k:random(.014,.032)});
  }
  wake();
}
function drawFx(time,dt){
  ctx.clearRect(0,0,width,height);
  for(const p of particles){
    p.vy+=.27*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=.1*dt;p.l-=p.k*dt;
    if(p.l<=0)continue;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.scale(p.r*p.l,p.r*p.l);
    ctx.fillStyle=p.color;ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,d=i%2?.34:1.55;
      ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
    }
    ctx.fill();ctx.restore();
  }
  particles=particles.filter(p=>p.l>0);
  if(time-pingTime<2150 && scene===1 && motion()){
    ctx.save();
    for(let i=0;i<3;i++){
      const t=range(time-pingTime-i*240,0,1600);
      if(!t||t>=1)continue;
      ctx.beginPath();ctx.arc(width*.65,height*.57,t*Math.max(width,height),0,Math.PI*2);
      ctx.strokeStyle='rgba(170,255,255,'+(1-t)+')';ctx.lineWidth=4*(1-t);ctx.stroke();
    }
    ctx.restore();
  }
}
let dirtyCanvas=false,lastWeather=0;
function wake(){if(!frame)frame=requestAnimationFrame(loop)}
function loop(time){
  frame=0;
  const dt=clamp((time-lastTime)/16.67,0,2.4);
  lastTime=time;
  if(scrollDirty)scrub();
  if(!menu.inert){ctx.clearRect(0,0,width,height);return;}
  const moving=motion(), lerp=1-Math.pow(.88,dt);
  px=moving?mix(px,mx,lerp):0;py=moving?mix(py,my,lerp):0;
  if(activeHero){
    const bob=moving?Math.sin(time*.0034):0;
    title.style.transform='translate('+px*-22+'px,'+py*-14+'px) rotate('+heroZoom*-9+'deg)';
    decor.style.transform='translate('+px*44+'px,'+py*25+'px) scale('+(1+heroZoom*.5)+')';
    flight.style.transform='translate('+px*44+'px,'+(py*21+bob*8)+'px) rotate('+(px*7+bob*1.8)+'deg) scale('+(1+heroZoom*heroZoom*2.7)+')';
    shadow.style.scale=(1+.09*bob)+' 1';
  }
  const inView=scrollY>reelTop-size && scrollY<labTop;
  if(inView && (!moving || time-lastWeather>30)){atmosphere(time);lastWeather=time}
  if(inView)art.forEach(img=>img.style.transform='translate('+px*-24+'px,'+py*-17+'px) scale(var(--zoom))');
  const effects=particles.length>0 || time-pingTime<2200;
  if(effects||dirtyCanvas)drawFx(time,dt);
  dirtyCanvas=effects;
  if(effects||moving&&(activeHero||inView))wake();
}

function animate(el,steps,duration,easing='cubic-bezier(.2,.8,.25,1)'){
  if(!motion())return;
  el.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
  return el.animate(steps,{duration,easing});
}
function callout(el,text){
  el.textContent=text;
  clearTimeout(el.timer);
  animate(el,[{scale:0},{scale:1.22,offset:.12},{scale:1,opacity:1,offset:.7},{scale:1.3,opacity:0}],1300,'ease-out');
  el.timer=setTimeout(()=>el.textContent='',1290);
}
function bounce(x,y,spin=false){
  const r=cat.getBoundingClientRect();
  const dx=(x-width*.5)*.57,dy=(y-size*.55)*.58;
  animate(cat,[{translate:'0 0',rotate:'0deg',scale:1},
    {translate:dx+'px '+(dy-r.width*.12)+'px',rotate:(spin?275:dx*.06)+'deg',scale:.81,offset:.4},
    {translate:'0 0',rotate:(spin?360:0)+'deg',scale:1}],650);
}
intro.addEventListener('click',e=>{
  if(!hero.inert && !e.target.closest('button,a')){
    burst(e.clientX,e.clientY,12);
    note(370,.1,0,'triangle',790);
  }
});
cat.onclick=()=>{
  jumps++;
  bounce(width*.5,size*.31,true);
  note(250,.28,0,'triangle',870);
  if(jumps%3===0){
    callout($('.win'),'Koci odlot!');
    burst(width*.5,size*.46,95);
    [660,440,880].forEach((n,i)=>note(n,.16,i*.12));
  }
};
function pickup(x,y){
  if(!motion())return;
  const fleck=$('.hud svg:not(.scribble)').cloneNode(true);
  const target=score.getBoundingClientRect();
  fleck.style.cssText='position:fixed;z-index:18;width:42px;height:42px;pointer-events:none;left:'+(x-21)+'px;top:'+(y-21)+'px';
  body.append(fleck);
  const dx=target.x-x,dy=target.y-y;
  fleck.animate([{transform:'scale(1.3)'},{transform:'translate('+dx*.49+'px,'+(dy*.5-110)+'px) rotate(195deg) scale(1.65)'},{transform:'translate('+dx+'px,'+dy+'px) rotate(360deg) scale(.25)'}],{duration:500,easing:'ease-in'}).onfinish=()=>fleck.remove();
}
stars.forEach(star=>{
  star.onclick=()=>{
    if(star.disabled)return;
    const rect=star.getBoundingClientRect(), x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    star.disabled=star.hidden=true;
    if(count===0)started=performance.now();
    pickup(x,y);
    count++;score.value=count+' / 5';
    burst(x,y);
    bounce(x,y);
    note([392,494,587,784,988][count-1],.22);
    animate($('.hud>div>svg'),[{scale:1},{scale:1.42,rotate:'20deg'},{scale:1,rotate:'0deg'}],360);
    if(count===5){
      const seconds=(performance.now()-started)/1000;
      hint.textContent=(seconds<best?'Rekord! ':'Czas ')+seconds.toFixed(2).replace('.',',')+' s';
      best=Math.min(seconds,best);
      callout($('.win'),'Hopla!');
      burst(width*.5,size*.5,135);
      [523,659,784,1047].forEach((n,i)=>note(n,.27,.12+i*.1));
    }
  };
});
$('#restart').onclick=()=>{
  count=0;score.value='0 / 5';hint.textContent='Złap gwiazdki!';$('.win').textContent='';
  note(550,.2,0,'triangle',220);
  stars.forEach(star=>{
    star.disabled=star.hidden=false;
    animate(star.querySelector('svg'),[{scale:0,rotate:'-150deg'},{scale:1,rotate:'0deg'}],450);
  });
};

let tricks=0, echoes=0, soup=0;
$('#trick').onclick=()=>{
  const move=['KICKFLIP!','OLLIE!','360 FLIP!'][tricks++%3];
  callout($('.trickName'),move);
  animate(art[0],[{scale:1,rotate:'0deg'},{scale:1.5,rotate:tricks%2?'11deg':'-12deg',offset:.35},{scale:1,rotate:'0deg'}],830);
  burst(width*.74,height*.54,55);
  note(160,.35,0,'sawtooth',510);note(95,.25,.35,'triangle',45);
};
$('#ping').onclick=()=>{
  pingTime=performance.now();wake();
  $('.echo .reading').textContent=['Echo w odległości 82 m','Coś się zbliża. 24 m','Słyszysz swój oddech. 1 m'][echoes++%3];
  note(1150,1.3,0,'sine',1090);note(1050,.7,.5,'sine',970);
  animate(art[1],[{filter:'brightness(1)'},{filter:'brightness(1.7) saturate(.6)'},{filter:'brightness(1)'}],1500);
};
$('#cook').onclick=()=>{
  const season=soup++%3;
  $('.moss .reading').textContent=['Miso z dynią. Nadeszła jesień!','Zupa jagodowa. Zapada zmrok.','Rosół z paproci. Znowu wiosna!'][season];
  art[2].style.transition=motion()?'filter 1s':'none';
  art[2].style.filter=['hue-rotate(-48deg) saturate(1.45)','hue-rotate(133deg) brightness(.66)','none'][season];
  burst(width*.65,height*.47,56,[['#ff9b0a','#fd5430'],['#958bff','#ffbcec'],['#f5fb87','#a5d340']][season]);
  [330,392,494,659].forEach((n,i)=>note(n,.21,i*.065,'sine',n*1.33));
};

const crew=[
  ['Iga','Grafika','Rysuje stwory, które chce się przytulić, nawet gdy zjadają postać gracza. Figiel dostał od niej czerwone trampki.'],
  ['Olek','Kod i AI','Uczy gołębie omijać kominy. W wolnych chwilach sprawdza, czy da się przejść całą grę tyłem.'],
  ['Pola','Dźwięk','Nagrywa odgłosy miasta. Sonar w Pogłosie zaczął się od stuknięcia łyżeczką w pusty słoik.'],
  ['Bruno','Projektowanie gier','Układa poziomy z papieru i taśmy. Wymyślił wędrujący bar, bo sam nie znosi jeść w miejscu.']
];
function selectMember(i){
  all('.heads button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  const [name,role,story]=crew[i];
  $('#bio').innerHTML='<b>'+name+' / '+role+'</b><p>'+story+'</p>';
  const head=$('.selected .portrait');
  head.className='portrait p'+i;
  animate(head,[{scale:.45,rotate:'-32deg'},{scale:1.14,rotate:'12deg'},{scale:1,rotate:'0deg'}],490);
  note([390,440,523,587][i],.23);
}
all('.heads button').forEach((b,i)=>b.onclick=()=>selectMember(i));
selectMember(0);
grain();
measure();
if(location.hash)navigate(location.hash.slice(1),false);
// A seeded pixel landscape keeps the same terrain across all three passes.
let seed=125, stage=2;
const forest=$('#forest'), paint=forest.getContext('2d');
const stages=all('.switch button');
function landscape(pass){
  stage=pass;
  stages.forEach((b,i)=>b.setAttribute('aria-pressed',i===pass));
  $('#phase').textContent=[
    'Wyznaczamy linię wzgórz i drogę do baru.',
    'Sprawdzamy, gdzie zmieszczą się drzewa i jak gęsty może być las.',
    'Rozświetlamy drogę, dodajemy kwiaty i ciepłe światło w oknach.'
  ][pass];
  let value=seed;
  const rand=()=>((value=Math.imul(value,1664525)+1013904223>>>0)/4294967296);
  const sine=Math.sin;
  const swatches=[
    ['#f9efce','#f9efce','#d7ccaf','#b6ad94','#878774','#6c7063','#4f554b','#393d36','#222521','#f9efce','#f9efce','#393d36'],
    ['#b2d8d1','#f6f1db','#95bebe','#76a6a7','#689b8e','#3c7976','#31625e','#21404a','#1a2e3b','#d5d295','#a48b6a','#40615b'],
    ['#ffb96a','#fff2ab','#ee895c','#c16152','#91714c','#677337','#2a573e','#183e39','#132931','#ffdc78','#fa6332','#702b27']
  ][pass];
  function rect(x,y,w,h,t){
    paint.fillStyle=swatches[t];paint.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
  }
  rect(0,0,384,288,0);
  const sunX=85+rand()*200;
  for(let i=-31;i<32;i++){
    const r=Math.sqrt(32*32-i*i);
    rect(sunX-r,65+i,2*r,1,1);
  }
  for(let i=0;i<34;i++)rect(rand()*390,rand()*96,10+rand()*46,rand()*3,1);
  function pine(x,y,h,t){
    rect(x-1,y-h,3,h,t);
    for(let i=1;i<6;i++){
      const size=h*(.1+.043*i);
      for(let j=0;j<size;j+=2){
        const w=Math.ceil(j*.58);
        rect(x-w,y-h+i*h*.11+j,2*w,2,t);
      }
    }
  }
  for(let k=0;k<5;k++){
    const phase=rand()*8;
    for(let x=0;x<384;x+=2){
      const y=88+k*24+sine(phase+x/46)*18+sine(phase+x/17)*6+rand()*3;
      rect(x,y,2,288,2+k);
      if(k>1 && rand()>.52){
        const h=12+rand()*k*9;
        if(pass)pine(x,y+5,h,k+2);
      }
    }
  }
  const hut=145+Math.floor(rand()*96);
  for(let y=0;y<103;y++){
    rect(0,y+185,384,1,y<53?5:6);
    const center=hut+sine(y*.078)*y*.52-y*.53;
    rect(center-5-y*.28,y+185,10+y*.55,1,9);
    for(let i=0;i<16;i++){
      const x=rand()*384,t=rand();
      const blade=2+rand()*3;
      if(pass===2 && Math.abs(center-x)>8+y*.28)rect(x,y+185,blade,2,t>.94?10:4);
    }
  }
  rect(hut-29,149,58,39,7);rect(hut-11,164,22,24,11);
  rect(hut-24,161,9,13,9);rect(hut+15,161,9,13,9);
  rect(hut+12,122,9,24,8);
  for(let i=0;i<26;i++){
    const w=10+i*1.14;
    rect(hut-w,130+i,w*2,1,i>21?11:10);
  }
  for(let i=-1;i<=1;i++)rect(hut-8+i*6,158,5,9,10);
  for(let edge=0;edge<2;edge++){
    for(let i=0;i<12;i++){
      const x=edge?384-rand()*91:rand()*76,y=204+rand()*84;
      if(pass)pine(x,y,35+rand()*150,7+Number(i>6));
    }
  }
  if(pass===2){
    for(let i=0;i<53;i++)rect(rand()*384,rand()*210+66,2,2,9);
  }
  animate($('.display span'),[{top:0,opacity:.8},{top:'100%',opacity:0}],440);
  animate(forest,[{filter:'brightness(1.6)'},{filter:'brightness(1)'}],430);
}
stages.forEach((button,i)=>button.onclick=()=>{landscape(i);note(300+i*100)});
$('#generate').onclick=()=>{
  seed=Math.floor(Math.random()*1e8);
  landscape(stage);note(190,.29,0,'triangle',760);
};
landscape(2);


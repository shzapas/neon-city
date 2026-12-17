/* Neon City 7.0 — arcade range. All targets and equipment are fictional. */
(() => {
'use strict';
const kits=[
 {name:'PULSE',label:'Импульсный',color:'#53ffdc',interval:340,bonus:10},
 {name:'NOVA',label:'Энергетический',color:'#ffd083',interval:550,bonus:15},
 {name:'PRISM',label:'Световой',color:'#b8a0ff',interval:240,bonus:8}
];
let active=null,visual=null,loading=0;
function mount(root){
 const pane=document.createElement('section');pane.id='range70';pane.hidden=true;
 pane.innerHTML='<canvas id="rangeCanvas"></canvas><div class="rangeHud"><div><div class="small">NEON CITY · DISTRICT 07</div><strong>АРКАДНЫЙ ТИР</strong></div><div id="rangeScore"></div><button id="rangeClose">ВЫХОД ✕</button></div><div id="rangeCross">＋</div><div id="rangeMessage"></div><div class="rangeBottom"><div id="rangeKits"></div><button id="rangeFire" class="primary">⚡ ИМПУЛЬС</button><button id="rangeStart" class="primary">СТАРТ</button></div>';
 root.append(pane);return pane;
}
const el=id=>document.getElementById(id);
function launch(root,onExit,onReward){
 if(active)return;
 const pane=el('range70')||mount(root),canvas=el('rangeCanvas'),g=canvas.getContext('2d');
 pane.hidden=false;pane.dataset.renderer='canvas';el('rangeStart').hidden=false;el('rangeStart').textContent='СТАРТ';
 const state={pane,canvas,g,onExit,onReward,kit:(()=>{try{const k=JSON.parse(localStorage.getItem('neon-city-7-inventory-v1')||'null')?.kit;return [0,1,2].includes(k)?k:0}catch{return 0}})(),round:false,score:0,shots:0,hits:0,until:0,last:0,aimX:.5,aimY:.46,targets:[],flash:0,raf:0,closed:false};
 active=state;const token=++loading;
 function text(){el('rangeScore').textContent=state.score+' ОЧКОВ · '+(state.round?Math.max(0,Math.ceil((state.until-performance.now())/1000)):'30')+' С';el('rangeKits').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===state.kit))}
 el('rangeKits').innerHTML=kits.map((k,i)=>'<button data-kit="'+i+'">'+k.name+'<small>'+k.label+'</small></button>').join('');
 el('rangeKits').querySelectorAll('button').forEach(b=>b.onclick=()=>{state.kit=Number(b.dataset.kit);text()});
 function resetTargets(){state.targets=Array.from({length:6},(_,i)=>({x:.18+(i%3)*.32,y:.29+Math.floor(i/3)*.24,phase:i*1.6,hitUntil:0}));state.drawn=null;state.lastVisual=0}
 resetTargets();text();el('rangeMessage').textContent='Выбери бластер (1–3). Мышь / касание — прицел; клик / пробел — импульс; Esc — выход.';
 function end(){
   if(!state.round)return;state.round=false;
   const reward=Math.min(600,state.score*2);
   if(reward)onReward(reward);
   el('rangeMessage').textContent='Раунд завершён · '+state.hits+'/'+state.shots+' попаданий · +$'+reward;
   el('rangeStart').hidden=false;el('rangeStart').textContent='ЕЩЁ РАУНД';text();
 }
 function start(){
   if(state.round)return;
   state.score=state.hits=state.shots=0;state.last=-Infinity;state.round=true;state.until=performance.now()+30000;resetTargets();el('rangeStart').hidden=true;el('rangeMessage').textContent='Попадай по светящимся мишеням';text();
 }
 function close(){
   if(state.closed)return;state.closed=true;active=null;++loading;cancelAnimationFrame(state.raf);window.removeEventListener('keydown',keyboard);
   const old=visual;visual=null;pane.hidden=true;onExit();if(old)setTimeout(()=>old.destroy(),0);
 }
 function position(o,t){return [o.x+Math.sin(t*.0016+o.phase)*.045,o.y+Math.cos(t*.0013+o.phase)*.025]}
 function radius(){return Math.min(canvas.clientWidth,canvas.clientHeight)*.075}
 function fire(){
   const now=performance.now(),k=kits[state.kit];if(!state.round||now>=state.until||now-state.last<k.interval)return;
   state.last=now;state.flash=now+100;state.shots++;let W=canvas.clientWidth,H=canvas.clientHeight;
   const hit=state.targets.map((o,i)=>({o,xy:state.drawn?.[i]?.xy||position(o,now)})).filter(({o})=>o.hitUntil<=now).map(({o,xy:[x,y]})=>({o,d:Math.hypot((x-state.aimX)*W,(y-state.aimY)*H)})).sort((a,b)=>a.d-b.d)[0];
   if(hit&&hit.d<radius()){hit.o.hitUntil=now+650;state.score+=k.bonus;state.hits++;el('rangeMessage').textContent='ПОПАДАНИЕ +'+k.bonus}else el('rangeMessage').textContent='ПРОМАХ';
   text();
 }
 function aim(e){const b=canvas.getBoundingClientRect();state.aimX=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width));state.aimY=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}
 canvas.onpointerdown=e=>{e.preventDefault();aim(e);if(e.pointerType==='touch')fire()};
 canvas.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)aim(e)};
 canvas.onpointerup=e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){aim(e);fire()}};
 function keyboard(e){if(e.repeat)return;if(['1','2','3'].includes(e.key)){state.kit=Number(e.key)-1;text()}else if(e.key==='Escape'){e.preventDefault();close()}else if(e.code==='Space'){e.preventDefault();fire()}else if(e.key==='Enter'){e.preventDefault();start()}}
 window.addEventListener('keydown',keyboard);
 el('rangeFire').onclick=fire;el('rangeStart').onclick=start;el('rangeClose').onclick=close;
 function loop(t){
   if(state.closed)return;if(state.round&&t>=state.until)end();
   const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),d=Math.min(devicePixelRatio||1,1.5);
   if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
   const targets=state.targets.map(o=>({xy:position(o,t),hit:o.hitUntil>t}));let drawn=targets;
   if(visual){try{if(!state.lastVisual||t-state.lastVisual>=32){visual.render(w,h,targets,kits[state.kit].color,t);state.lastVisual=t;state.drawn=targets}else drawn=state.drawn||targets;pane.dataset.renderer='three'}catch(e){visual.destroy();visual=null;pane.dataset.renderer='canvas'}}
   g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
   if(!visual){
     const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#1b2c47');bg.addColorStop(.55,'#172334');bg.addColorStop(1,'#080e18');g.fillStyle=bg;g.fillRect(0,0,w,h);
     g.strokeStyle='#4b6982';g.lineWidth=1;for(let i=0;i<12;i++){g.beginPath();g.moveTo(w*.5+(i-5.5)*w*.04,h*.55);g.lineTo((i-5.5)*w*.3+w*.5,h);g.stroke()}
     for(let i=1;i<=8;i++){let y=h*.55+h*.45*(i/8)**2;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
     g.strokeStyle='#67dfd1';g.strokeRect(w*.08,h*.19,w*.84,h*.45);
   }
   if(!visual)state.drawn=targets;pane.dataset.targets=JSON.stringify((state.drawn||targets).map(o=>o.xy));
   for(const o of drawn){let x=o.xy[0]*w,y=o.xy[1]*h,r=radius();
     if(!visual){g.fillStyle=o.hit?'#37615e':'#ffb757';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.fillStyle='#192334';g.beginPath();g.arc(x,y,r*.72,0,Math.PI*2);g.fill();g.fillStyle=o.hit?'#4c9484':'#ffd89c';g.beginPath();g.arc(x,y,r*.36,0,Math.PI*2);g.fill()}
     if(o.hit){g.fillStyle='#6bffcd';g.font='bold 14px system-ui';g.textAlign='center';g.fillText('✓',x,y+5)}
   }
   let x=state.aimX*w,y=state.aimY*h;
   g.strokeStyle=kits[state.kit].color;g.lineWidth=2;g.beginPath();g.arc(x,y,12,0,Math.PI*2);g.moveTo(x-20,y);g.lineTo(x-7,y);g.moveTo(x+7,y);g.lineTo(x+20,y);g.moveTo(x,y-20);g.lineTo(x,y-7);g.moveTo(x,y+7);g.lineTo(x,y+20);g.stroke();
   if(state.flash>t){g.strokeStyle=kits[state.kit].color;g.globalAlpha=.6;g.lineWidth=3;g.beginPath();g.moveTo(w*.5,h*.89);g.lineTo(x,y);g.stroke();g.globalAlpha=1}
   text();state.raf=requestAnimationFrame(loop);
 }
 state.raf=requestAnimationFrame(loop);
 if(!new URLSearchParams(location.search).has('soft'))import('./range-visual-70.mjs').then(m=>{if(active!==state||loading!==token)return;try{visual=m.createRangeVisual(pane,canvas)}catch(e){console.warn('Range canvas fallback',e)}}).catch(()=>{});
}
window.NeonRange={launch};
})();

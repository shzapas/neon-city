import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium,webkit} from 'playwright';
const html=await readFile('index.html','utf8');
const base=execFileSync('git',['show','d45218b0026c2bb3e69ea871eadb116dcbab0651:index.html'],{encoding:'utf8'});
for(const [a,b] of [['const SAVE=','function pathDir'],['const storyGoals=','function vehicle'],['const wc=', 'function frame(t)']]){
  assert.equal(html.slice(html.indexOf(a),html.indexOf(b)),base.slice(base.indexOf(a),base.indexOf(b)),'simulation/touch regression '+a);
}
console.log('PASS unchanged saves, simulation and mobile input code');
const routes={'/':'index.html','/graphics-63.mjs':'graphics-63.mjs','/vendor/three.module.min.js':'vendor/three.module.min.js'};
const server=createServer(async(req,res)=>{const path=routes[new URL(req.url,'http://localhost').pathname];if(!path){res.writeHead(404);res.end();return}try{res.setHeader('Content-Type',path.endsWith('.mjs')||path.endsWith('.js')?'text/javascript':'text/html; charset=utf-8');res.end(await readFile(path))}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
await mkdir('test-results',{recursive:true});
async function check(browserType,name,size,query,expected){
  const browser=await browserType.launch(browserType===chromium?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}:{});try{
  const context=await browser.newContext({viewport:size,hasTouch:true,isMobile:true,deviceScaleFactor:2});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(name,m.type(),m.text().slice(0,400))});
  await page.goto(url+query);
  await page.waitForFunction(renderer=>document.querySelector('#game').dataset.renderer===renderer,expected,{timeout:60000});
  if(expected==='three'){assert.equal(await page.locator('#realScene').isVisible(),true);assert.ok(Number(await page.locator('#game').getAttribute('data-draw-calls'))>0)}
  await page.locator('[data-mode="free"]').tap();await page.locator('#play').tap();
  await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>5,null,{timeout:20000});
  const brake=page.locator('[data-hold="brake"]');const box=await brake.boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=size.width+1&&box.y+box.height<=size.height+1);
  // Capture cancellation and release via actual touchscreen on Chromium.
  if(browserType===chromium){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await page.waitForFunction(()=>document.querySelector('[data-hold="brake"]').classList.contains('active'));await page.waitForTimeout(600);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(()=>!document.querySelector('[data-hold="brake"]').classList.contains('active'))}
  assert.equal(await brake.evaluate(b=>!b.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true}))),true);
  assert.equal(await brake.evaluate(b=>{const style=getComputedStyle(b);return style.getPropertyValue('user-select')||style.getPropertyValue('-webkit-user-select')}),'none');
  assert.equal(await brake.evaluate(b=>!b.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}))),true);
  await page.locator('#cityTime').tap();await page.locator('#rainToggle').tap();await page.screenshot({path:'test-results/'+name+'.png'});
  await page.locator('#home').tap();if(expected==='three'){await page.locator('#quality63').tap();assert.equal(await page.locator('#game').getAttribute('data-quality'),'high');await page.locator('#quality63').tap();assert.equal(await page.locator('#game').getAttribute('data-quality'),'mobile')}
  const saved=await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1'));assert.ok(saved);await page.reload();await page.locator('#play').waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1')),saved);
  assert.deepEqual(errors,[]);console.log('PASS',name,expected,size);
  }finally{await browser.close()}
}
try{
await check(chromium,'three-landscape',{width:844,height:390},'?quality=mobile','three');
await check(chromium,'three-portrait',{width:390,height:844},'?quality=mobile','three');
await check(chromium,'legacy',{width:844,height:390},'?legacy=1','legacy');
await check(webkit,'webkit-software',{width:844,height:390},'?soft=1','software');
}finally{server.close()}

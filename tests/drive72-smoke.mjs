import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
import '../drive-72.js';
const D=globalThis.NeonDrive;
const p={x:150,z:150,a:0,v:15};for(let i=0;i<60;i++)D.step(p,1/60,.65,150,900);
assert.ok(p.x>152&&p.z>152&&p.a>.15&&p.a<1.6);const reverse={x:150,z:150,a:0,v:-8};D.step(reverse,.1,0,150,900);assert.ok(reverse.z<150);
const wall={x:181,z:225,a:Math.PI/2,v:30};for(let i=0;i<60;i++)D.step(wall,1/60,0,150,900);assert.ok(D.allowed(wall.x,wall.z,150,900)&&wall.x<=182);
console.log('PASS continuous non-grid steering, reverse and wall collision');
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=pathname==='/'?'index.html':pathname.slice(1);if(!/^[a-zA-Z0-9_./-]+$/.test(f)||f.includes('..')){res.writeHead(404);res.end();return}try{res.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.gltf')?'model/gltf+json':f.endsWith('.wasm')?'application/wasm':'text/javascript');res.end(await readFile(f))}catch(e){res.writeHead(404);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
await mkdir('test-results',{recursive:true});const wk=process.env.TEST_BROWSER==='webkit';
const browser=await (wk?webkit:chromium).launch(wk?{}:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:wk?{width:844,height:390}:{width:960,height:540},hasTouch:true,deviceScaleFactor:1});
page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text())});
const state=()=>page.locator('#game').evaluate(e=>JSON.parse(e.dataset.drivePosition));
try{
 await page.goto(url+(wk?'?soft=1':'?quality=mobile'));
 await page.locator('[data-mode="free"]').click({noWaitAfter:true});await page.locator('#play').click({noWaitAfter:true});
 await page.waitForFunction(()=>JSON.parse(document.querySelector('#game').dataset.drivePosition||'[0,0,0,0]')[3]>5);
 await page.waitForFunction(v=>document.querySelector('#game').dataset.mirror===v,wk?'radar':'3d');
 if(!wk){const stats=await page.locator('#mirrorCanvas72').evaluate(c=>{const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let min=255,max=0;for(let i=0;i<a.length;i+=4){min=Math.min(min,a[i]);max=Math.max(max,a[i])}return max-min});assert.ok(stats>10,'rear view contains rendered pixels')}
 const b=await page.locator('#joystick72').boundingBox();assert.ok(b);
 const from=await state();
 if(wk){await page.touchscreen.tap(b.x+b.width*.76,b.y+b.height*.36);await page.waitForFunction(()=>document.querySelector('#game').dataset.driveMode==='manual')}
 else{const session=await page.context().newCDPSession(page);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.76,y:b.y+b.height*.36}]});await page.waitForFunction(()=>JSON.parse(document.querySelector('#game').dataset.joy)[0]>.4);await page.waitForFunction(a=>Math.abs(JSON.parse(document.querySelector('#game').dataset.drivePosition)[2]-a)>.18,from[2]);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 await page.waitForFunction(()=>document.querySelector('#game').dataset.joy==='[0,0]');
 const a=await state();await page.keyboard.down('a');await page.waitForFunction(a=>Math.abs(JSON.parse(document.querySelector('#game').dataset.drivePosition)[2]-a)>.18,a[2]);await page.keyboard.up('a');
 await page.keyboard.down('s');await page.waitForFunction(()=>JSON.parse(document.querySelector('#game').dataset.drivePosition)[3]<-1);await page.keyboard.up('s');
 await page.keyboard.press('r');assert.equal(await page.locator('#radio72').textContent(),'NEON FM');await page.keyboard.press('r');assert.equal(await page.locator('#radio72').textContent(),'NIGHT DRIVE');await page.keyboard.press('r');assert.equal(await page.locator('#radio72').textContent(),'AFTER HOURS');await page.keyboard.press('r');assert.equal(await page.locator('#radio72').textContent(),'RADIO OFF');
 await page.screenshot({path:'test-results/'+(wk?'webkit':'chromium')+'-drive.png',timeout:60000});
 assert.deepEqual(errors,[]);console.log('PASS joystick input and release, manual heading, reverse, rear view, radio stations and no JS/shader errors');
}finally{await browser.close();server.close()}

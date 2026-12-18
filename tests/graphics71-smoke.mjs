import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=pathname==='/'?'index.html':pathname.slice(1);if(!/^[a-zA-Z0-9_./-]+$/.test(f)||f.includes('..')){res.writeHead(404);res.end();return}try{res.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.gltf')?'model/gltf+json':f.endsWith('.wasm')?'application/wasm':'text/javascript');res.end(await readFile(f))}catch(e){res.writeHead(404);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
await mkdir('test-results',{recursive:true});
const isWebKit=process.env.TEST_BROWSER==='webkit';
const browser=await (isWebKit?webkit:chromium).launch(isWebKit?{}:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:isWebKit?{width:844,height:390}:{width:960,height:540},hasTouch:true,deviceScaleFactor:1});
page.setDefaultTimeout(60000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text());if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,500))});
try{
 await page.goto(url+(isWebKit?'?soft=1':'?quality=high'));
 await page.locator('#menuGarage').waitFor();
 if(!isWebKit){
  await page.waitForFunction(()=>document.querySelector('#game').dataset.graphicsVersion==='7.1',null,{timeout:60000});
  const data=await page.locator('#game').evaluate(e=>({...e.dataset}));assert.equal(data.renderer,'three');assert.equal(data.quality,'high');assert.ok(Number(data.decorInstances)>100);assert.ok(Number(data.drawCalls)>0);assert.equal(data.wetRoad,'wet');
  await page.locator('#realScene').screenshot({path:'test-results/city-high-wet.png',timeout:60000});
  await page.locator('#menuRain').click({noWaitAfter:true});await page.waitForFunction(()=>document.querySelector('#game').dataset.wetRoad==='dry');
  await page.locator('#realScene').screenshot({path:'test-results/city-high-dry.png',timeout:60000});
  await page.locator('#quality63').click({noWaitAfter:true});await page.waitForFunction(()=>document.querySelector('#game').dataset.quality==='mobile');
  await page.locator('#realScene').screenshot({path:'test-results/city-mobile.png',timeout:60000});
  console.log('PASS city sky, geometry, wet/dry materials, high and mobile graphics');
 }
 await page.locator('#menuGarage').click({noWaitAfter:true});await page.locator('#interior70').waitFor();
 if(!isWebKit){await page.waitForFunction(()=>document.querySelector('#interior70')?.dataset.model==='gltf'&&document.querySelector('#interior70')?.dataset.graphicsVersion==='7.1');await page.screenshot({path:'test-results/garage-studio.png',timeout:60000});console.log('PASS glTF garage and studio renderer')}
 else{assert.equal(await page.locator('#interior70').getAttribute('data-renderer'),'fallback');console.log('PASS software garage fallback')}
 await page.locator('#roomClose').click({noWaitAfter:true});await page.locator('#interior70').waitFor({state:'detached'});
 await page.locator('[data-mode="race"]').click({noWaitAfter:true});await page.locator('#play').click({noWaitAfter:true});
 await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>5,null,{timeout:60000});
 assert.equal(await page.locator('[data-hold="brake"]').evaluate(b=>!b.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true}))),true);
 await page.screenshot({path:'test-results/'+(isWebKit?'webkit':'chromium')+'-race.png',timeout:60000});
 assert.deepEqual(errors,[]);console.log('PASS race and controls, no uncaught or shader errors');
}catch(e){console.log('FAIL STATE',await page.locator('#game').evaluate(e=>({...e.dataset})).catch(()=>null));await page.screenshot({path:'test-results/failure.png',timeout:15000}).catch(()=>{});throw e}
finally{await browser.close();server.close()}

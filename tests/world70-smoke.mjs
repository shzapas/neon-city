import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {createCityPhysics,createRoomPhysics} from '../physics-70.mjs';
import {chromium,webkit} from 'playwright';
const routes={'/':'index.html','/range-70.js':'range-70.js','/range-visual-70.mjs':'range-visual-70.mjs','/graphics-63.mjs':'graphics-63.mjs','/physics-70.mjs':'physics-70.mjs','/interior-70.mjs':'interior-70.mjs'};
const physics=await createCityPhysics();const movement=physics.walk({x:38,z:75},10,0);assert.ok(movement.x<41,'Rapier blocks building wall');const room=await createRoomPhysics();const before=room.bodies[0].translation().y;room.push(0);for(let i=0;i<60;i++)room.step(1/60);assert.ok(Math.abs(room.bodies[0].translation().y-before)>.01);room.destroy();console.log('PASS actual Rapier collision and rigid bodies');
const server=createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const file=routes[pathname]||(/^\/(vendor|assets)\/[a-zA-Z0-9_./-]+$/.test(pathname)&&!pathname.includes('..')?pathname.slice(1):null);if(!file){res.writeHead(404);res.end();return}try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.gltf')?'model/gltf+json':file.endsWith('.wasm')?'application/wasm':'text/javascript');res.end(await readFile(file))}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
await mkdir('test-results',{recursive:true});
async function check(browserType,name,size,query,renderer){
 const browser=await browserType.launch(browserType===chromium?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}:{});try{
 const context=await browser.newContext({viewport:size,hasTouch:true,deviceScaleFactor:1});let page=await context.newPage();page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url+query);await page.locator('#menuRange').waitFor();await page.waitForFunction(()=>document.querySelector('#game').dataset.physics==='rapier',null,{timeout:60000});
 await page.locator('#menuRange').click();
 await page.waitForFunction(renderer=>document.querySelector('#range70').dataset.renderer===renderer,renderer,{timeout:60000});
 assert.ok(await page.locator('#range70').isVisible());
 await page.keyboard.press('2');assert.equal(await page.locator('[data-kit="1"]').evaluate(b=>b.classList.contains('active')),true);
 await page.clock.install();await page.locator('#rangeStart').click();
 // Aim at the central upper moving target using the public game animation time.
 const target=await page.locator('#rangeCanvas').evaluate(c=>{let b=c.getBoundingClientRect(),t=performance.now();return{x:b.left+b.width*(.5+Math.sin(t*.0016+1.6)*.045),y:b.top+b.height*(.29+Math.cos(t*.0013+1.6)*.025)}});
 await page.mouse.click(target.x,target.y);
 await page.waitForFunction(()=>document.querySelector('#rangeScore').textContent.startsWith('15 ОЧКОВ'));
 await page.screenshot({path:'test-results/'+name+'-range.png'});
 await page.clock.fastForward(31000);
 await page.waitForFunction(()=>document.querySelector('#rangeMessage').textContent.includes('+$30'));
 await page.keyboard.press('Escape');
 console.log('PASS',name,'range score and reward');
 assert.equal(await page.locator('#range70').isVisible(),false);
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1'))).bank,1030);
 await page.locator('#menuRange').click();assert.equal(await page.locator('#rangeStart').isVisible(),true);await page.locator('#rangeClose').click();
 // A fresh page restores native RAF timing after the accelerated range test.
 await page.close();page=await context.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(String(e)));await page.goto(url+query);await page.locator('#menuGarage').click();
 await page.locator('#interior70').waitFor();console.log('PASS',name,'garage opened');
 if(renderer==='three'){await page.waitForFunction(()=>document.querySelector('#interior70')?.dataset.model==='gltf',null,{timeout:60000});await page.screenshot({path:'test-results/'+name+'-garage.png'});console.log('PASS',name,'glTF garage drawn')}
 await page.getByRole('button',{name:'МОТОР 0/3',exact:true}).click();await page.getByRole('button',{name:'МОТОР 1/3',exact:true}).waitFor();await page.getByRole('button',{name:'ЦВЕТ $100',exact:true}).click();assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1'))).bank,630);console.log('PASS',name,'garage upgrade and paint');await page.locator('#roomClose').click();await page.locator('#interior70').waitFor({state:'detached'});console.log('PASS',name,'garage closed');await page.locator('#menuLounge').click();
 await page.locator('#interior70').waitFor();await page.getByRole('button',{name:'ВЗЯТЬ КАРТУ КЛУБА',exact:true}).click();await page.getByRole('button',{name:'ВЗЯТЬ НАБОР ИНСТРУМЕНТОВ',exact:true}).click();
 if(renderer==='three'){await page.waitForFunction(()=>document.querySelector('#interior70')?.dataset.physics==='rapier',null,{timeout:60000});await page.getByRole('button',{name:'ТОЛКНУТЬ КУБЫ'}).click();await page.screenshot({path:'test-results/'+name+'-lounge.png'})}
 await page.locator('#roomClose').click();await page.locator('#interior70').waitFor({state:'detached'});console.log('PASS',name,'lounge items');await page.locator('#menuInventory').click();await page.getByRole('button',{name:'PRISM',exact:true}).click();assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-7-inventory-v1'))).kit,2);await page.locator('#roomClose').click();await page.locator('#interior70').waitFor({state:'detached'});console.log('PASS',name,'inventory equipped');
 await page.locator('[data-mode="race"]').click({noWaitAfter:true});await page.locator('#play').click({noWaitAfter:true});
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#overlay')).display==='none',null,{timeout:60000});console.log('PASS',name,'race started after interior exit');
 await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>5,null,{timeout:30000});
 if(renderer==='three'){await page.waitForFunction(()=>document.querySelector('#game').dataset.vehicleModel==='gltf',null,{timeout:60000});await page.mouse.move(size.width*.45,size.height*.48);await page.mouse.down({button:'right'});await page.mouse.move(size.width*.57,size.height*.48);await page.mouse.up({button:'right'});const yaw=Number(await page.locator('#game').getAttribute('data-camera-yaw'));assert.ok(Number.isFinite(yaw)&&Math.abs(yaw)>.05,'camera actually rotated');await page.keyboard.press('c');assert.equal(await page.locator('#game').getAttribute('data-camera-yaw'),'0')}
 assert.equal(await page.locator('[data-hold="brake"]').evaluate(b=>!b.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true}))),true);
 await page.screenshot({path:'test-results/'+name+'-race.png'});
 await page.locator('#home').click({noWaitAfter:true});await page.locator('#menuRange').waitFor();await page.reload();await page.locator('#menuRange').waitFor();
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1'))).bank,630);
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-7-inventory-v1'))).passes,true);assert.deepEqual(errors,[]);console.log('PASS',name,'range selection, hit, reward, exit, reopen, garage, inventory, lounge, race, save');
 }finally{await browser.close()}
}
try{
 if(process.env.TEST_BROWSER!=='webkit')await check(chromium,'desktop-three',{width:960,height:540},'?quality=mobile','three');
 if(process.env.TEST_BROWSER!=='chromium')await check(webkit,'mobile-fallback',{width:844,height:390},'?soft=1','canvas');
}finally{server.close()}

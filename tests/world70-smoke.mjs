import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const routes={'/':'index.html','/range-70.js':'range-70.js','/range-visual-70.mjs':'range-visual-70.mjs','/graphics-63.mjs':'graphics-63.mjs','/vendor/three.module.min.js':'vendor/three.module.min.js'};
const server=createServer(async(req,res)=>{const file=routes[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404);res.end();return}try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript');res.end(await readFile(file))}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
await mkdir('test-results',{recursive:true});
async function check(browserType,name,size,query,renderer){
 const browser=await browserType.launch(browserType===chromium?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}:{});try{
 const page=await browser.newPage({viewport:size,hasTouch:true,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url+query);await page.locator('#menuRange').waitFor();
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
 assert.equal(await page.locator('#range70').isVisible(),false);
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1'))).bank,1030);
 await page.locator('#menuRange').click();assert.equal(await page.locator('#rangeStart').isVisible(),true);await page.locator('#rangeClose').click();
 await page.locator('[data-mode="race"]').click();await page.locator('#play').click();
 await page.clock.runFor(2500);await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>5);
 assert.equal(await page.locator('[data-hold="brake"]').evaluate(b=>!b.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true}))),true);
 await page.screenshot({path:'test-results/'+name+'-race.png'});
 await page.locator('#home').click();await page.reload();await page.locator('#menuRange').waitFor();
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('neon-city-6-save-v1'))).bank,1030);
 assert.deepEqual(errors,[]);console.log('PASS',name,'range selection, hit, reward, exit, reopen, race, save');
 }finally{await browser.close()}
}
try{
 await check(chromium,'desktop-three',{width:1280,height:720},'?quality=high','three');
 await check(webkit,'mobile-fallback',{width:844,height:390},'?soft=1','canvas');
}finally{server.close()}

import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const base=process.cwd();
const server=createServer(async(req,res)=>{
  try{const p=resolve(base,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));if(!p.startsWith(base+'/'))throw Error('path');const b=await readFile(p);res.writeHead(200,{'Content-Type':extname(p)==='.html'?'text/html; charset=utf-8':'text/javascript; charset=utf-8'});res.end(b)}catch(e){res.writeHead(404);res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const results=[];
async function check(browser,label,viewport,query,expected,failModule=false){
  const ctx=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1});
  if(failModule)await ctx.route('**/realistic-renderer.js',r=>r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url+'/'+query);await page.locator('#play').waitFor();
  await page.waitForFunction(e=>document.querySelector('#game').dataset.renderer===e,expected,{timeout:25000});
  if(expected==='three')await page.waitForFunction(()=>document.querySelector('#realisticScene')?.style.visibility==='visible',null,{timeout:25000});
  await page.locator('[data-mode=free]').click();await page.locator('#graphicsQuality').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('neon-city-graphics')),'high');
  await page.locator('#play').click();await page.waitForTimeout(500);
  assert.equal(await page.locator('#overlay').evaluate(x=>getComputedStyle(x).display),'none');
  const brake=page.locator('[data-hold=brake]');
  await brake.dispatchEvent('contextmenu',{bubbles:true,cancelable:true});
  assert.equal(await brake.evaluate(b=>!b.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true}))),true);
  const pos=await brake.boundingBox();assert(pos&&pos.x>=0&&pos.y>=0&&pos.x+pos.width<=viewport.width+1&&pos.y+pos.height<=viewport.height+1);
  await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);await page.mouse.down();await page.waitForTimeout(250);
  assert(await brake.evaluate(b=>b.classList.contains('active')));
  await page.mouse.up();assert(!(await brake.evaluate(b=>b.classList.contains('active'))));
  await page.locator('#pause').click();await page.waitForTimeout(50);
  assert.equal(await page.locator('#pause').textContent(),'▶');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('neon-city-6-save-v1')).bank),1000);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'test-'+label+'.png'});results.push({label,renderer:expected,viewport,errors:errors.length});
  await ctx.close();
}
try{
 await check(browser,'three-landscape',{width:844,height:390},'?test=1','three');
 await check(browser,'three-portrait',{width:390,height:844},'?test=1','three');
 await check(browser,'classic',{width:844,height:390},'?classic=1','classic');
 await check(browser,'module-fallback',{width:844,height:390},'?test=1','classic',true);
 await check(browser,'software',{width:390,height:844},'?soft=1','software');
 const wk=await webkit.launch();try{await check(wk,'webkit-software',{width:844,height:390},'?soft=1','software')}finally{await wk.close()}
 console.log(JSON.stringify(results,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r))}

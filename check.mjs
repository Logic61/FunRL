import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const base=process.argv[2]||'http://127.0.0.1:8846/'
const capture=process.argv.includes('--capture')
const options={headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']}
if(process.env.BROWSER_PROXY)options.proxy={server:process.env.BROWSER_PROXY}
const browser=await chromium.launch(options)
fs.mkdirSync('.test',{recursive:true})
fs.mkdirSync('docs/images',{recursive:true})
const demos={
  legs:'web/index.html',switch:'runs/coordination/index.html',coin:'runs/coordination/coin/index.html',
  seeds:'web/seeds.html',lab:'web/lab.html',withdraw:'web/withdrawal.html',wheels:'evo2/web/index.html',
  soft:'evo3_soft/web/index.html',graph:'evo4_graph/web/index.html',gaits:'evo4_graph/web/gaits.html',
  earth:'evolution/web/index.html',neural:'evolution/web/neural.html',field:'evolution/web/field.html',island:'evolution/web/island.html'
}
const errors=[]
try {
 for(const width of capture?[1240]:[1366,390]){
  const context=await browser.newContext({viewport:{width,height:width>500?860:844},reducedMotion:'reduce'})
  for(const [name,path] of Object.entries(capture?demos:{home:'index.html',...demos})){
   if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))continue
   const page=await context.newPage()
   page.on('pageerror',e=>errors.push(name+': '+e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(name+' '+r.status()+' '+r.url())})
   try{
    await page.goto(base+path,{timeout:90000})
    await page.waitForSelector('canvas',{timeout:8000})
    await page.waitForTimeout(350)
    const boxes=await page.locator('canvas').evaluateAll(list=>list.map((c,i)=>({i,w:c.clientWidth,h:c.clientHeight,id:c.id})).sort((a,b)=>b.w*b.h-a.w*a.h))
    const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
    console.log(width,name,extra,JSON.stringify(boxes.slice(0,2)))
    if(extra>2)errors.push(name+' overflow '+extra)
    if(capture&&['legs','switch','coin','wheels','soft','graph','island','earth','neural'].includes(name)){
     if(name==='earth')await page.locator('#mark').screenshot({path:'docs/mark.png'})
     await page.locator('canvas').nth(boxes[0].i).screenshot({path:'docs/images/'+name+'.jpg',quality:87,timeout:8000})
    }else if(name==='home'){
     assert.equal(await page.locator('main a[href$=".html"]').count()>=14,true)
     await page.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
     await page.screenshot({path:'.test/home'+width+'.png',fullPage:true})
     const before=await page.locator('#seek').inputValue()
     await page.locator('#play').click()
     await page.waitForTimeout(550)
     assert.notEqual(await page.locator('#seek').inputValue(),before)
     await page.locator('#play').click()
     await page.locator('[data-filter="body"]').click()
     assert.equal(await page.locator('[data-topic="social"]:visible').count(),0)
     await page.locator('[data-filter="all"]').click()
    }else{
     assert.equal(await page.locator('.funrl-nav a').count(),1)
     if(name==='gaits'){
      await page.selectOption('#seed','42')
      await page.selectOption('#style','xray')
      assert.equal(await page.locator('article canvas').count(),3)
     }
    }
   }catch(e){errors.push(name+' '+String(e).slice(0,280))}
   await page.close()
  }
  await context.close()
 }
}finally{await browser.close()}
console.log([...new Set(errors)].slice(0,30))
process.exitCode=errors.length?1:0

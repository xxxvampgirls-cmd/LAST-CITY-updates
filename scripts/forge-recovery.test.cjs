const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
const root=fs.realpathSync(process.argv[2])
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
try{
const page=await b.newPage({viewport:{width:375,height:812},serviceWorkers:'block'})
page.setDefaultTimeout(8000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',x=>{if(x.type()==='error')console.log(x.text().slice(0,115))})
await page.route('**/*',r=>{
 const u=new URL(r.request().url()),p=path.resolve(root,'.'+u.pathname)
 if(u.origin!=='http://localhost'||!p.startsWith(root+path.sep)||!fs.existsSync(p)||!/\.(m?js|html|glb)$/.test(p))return r.abort()
 return r.fulfill({path:p,contentType:p.endsWith('js')?'text/javascript':p.endsWith('.html')?'text/html;charset=utf-8':'model/gltf-binary'})
})
await page.goto('http://localhost/forge/index.html')
await page.waitForSelector('#editor:visible')
await page.fill('#seed','Fjord')
await page.click('#roll')
for(const [k,v] of Object.entries({armor:'Barbarian',pet:'owl',weapon:'1H_Axe',heroClip:'Running_A',petClip:'fly'}))await page.selectOption('#'+k,v)
await page.click('#save')
await page.waitForFunction(()=>document.querySelector('output').textContent.includes('Сохранено'))
for(const id of ['download','glb']){
 const [d]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)])
 await d.saveAs(path.join(process.argv[3],'Fjord.'+(id==='glb'?'glb':'json')))
}
await page.reload()
await page.waitForFunction(()=>document.querySelector('#seed').value==='Fjord')
for(const [k,v] of Object.entries({armor:'Barbarian',pet:'owl',weapon:'1H_Axe'}))assert.equal(await page.inputValue('#'+k),v)
await page.screenshot({path:path.join(process.argv[3],'forge.png')})
await page.click('#fight')
await page.click('#heavy')
await page.waitForTimeout(400)
await page.screenshot({path:path.join(process.argv[3],'duel.png')})
await page.click('#back')
assert.deepEqual(errors,[])
console.log('Forge recipe, save, download, reload, duel/return PASS')
}finally{await b.close()}
})()

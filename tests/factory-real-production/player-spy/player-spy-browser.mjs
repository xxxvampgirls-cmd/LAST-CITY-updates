// Local integration test only. Never ingest its frames as game evidence.
import {captureClassic} from './capture-classic.mjs'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {sha} from './player-spy.mjs'
const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
const dir=mkdtempSync(join(tmpdir(),'spy-test-'))
try{
  const page=await browser.newPage()
  await page.setContent('<canvas id="artScene" width="320" height="240"></canvas><canvas id="lobby"></canvas>')
  await page.addScriptTag({path:process.argv[2]||'arena/vendor/evolution/babylon-9.39.0.js'})
  await page.evaluate(async()=>{
    const B=BABYLON
    function setup(id){
      const engine=new B.Engine(document.getElementById(id))
      const scene=new B.Scene(engine)
      const camera=new B.FreeCamera('cam',new B.Vector3(0,0,-5),scene)
      new B.HemisphericLight(id,B.Vector3.Up(),scene)
      B.MeshBuilder.CreateBox('probe',{},scene)
      engine.runRenderLoop(()=>scene.render())
      return scene
    }
    const game=setup('artScene')
    setup('lobby')
    window.LAST_CITY_TEST={state:()=>({time:3}),performance:()=>({stats:{
      cameraPosition:game.activeCamera.position,cameraMode:game.activeCamera.mode,dayNight:{phase:'day'}}})}
    await game.whenReadyAsync()
  })
  const frame=await captureClassic(page,dir,'probe','unit','a'.repeat(40))
  assert.equal(frame.light.lights[0][0],'artScene')
  assert.equal(frame.sha256,sha(readFileSync(join(dir,frame.name))))
  await page.evaluate(()=>document.getElementById('artScene').hidden=true)
  await assert.rejects(captureClassic(page,dir,'hidden','unit','a'.repeat(40)),/ambiguous/)
  console.log('PASS two Babylon scenes, selected game, PNG digest, hidden canvas rejected')
} finally {
  await browser.close()
  rmSync(dir,{recursive:true,force:true})
}

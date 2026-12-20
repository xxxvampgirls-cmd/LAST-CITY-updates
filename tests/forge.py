import os
from playwright.sync_api import sync_playwright

p = sync_playwright().start()
browser = p.chromium.launch(
    executable_path="/usr/bin/chromium",
    args=["--no-sandbox", "--enable-unsafe-swiftshader"],
)
page = browser.new_page(
    ignore_https_errors=bool(os.environ.get("STUDIO_CDN")),
    viewport={"width": 375, "height": 812},
)
page.on("pageerror", lambda e: print("ERR", e))
page.on("console", lambda m: print(m.text[:200]) if m.type != "warning" else None)

if os.environ.get("STUDIO_CDN"):
    page.route(
        "https://**",
        lambda route: route.fulfill(
            path=os.path.join(
                os.environ["STUDIO_CDN"], route.request.url.split("/")[-1]
            ),
            content_type="text/javascript",
        ),
    )
page.goto("http://localhost:8055/monster-studio.html")
page.locator('a[href="forge/index.html"]').click()
page.wait_for_function(
    "document.querySelector('output').textContent.includes('LAST CITY')"
)
print(page.locator("output").text_content())
page.screenshot(path="/tmp/a.png")
page.context.set_offline(True)
print(
    "rebuild",
    page.evaluate("""async()=>{
 const start=performance.now()
 for(let i=0;i<100;i++)document.querySelector('#randomHero').click()
 const build=performance.now()-start
 const intervals=[]
 let last=performance.now()
 for(let i=0;i<20;i++){
 await new Promise(requestAnimationFrame)
 const now=performance.now();intervals.push(now-last);last=now
 }
 return {build,median:intervals.sort((a,b)=>a-b)[10],max:intervals[19],width:document.documentElement.scrollWidth}
}"""),
)
page.fill("#seed", "Fjord")
page.click("#roll")
for k, v in dict(
    head="Barbarian",
    armor="Barbarian",
    hat="Barbarian_Hat",
    weapon="1H_Axe",
    pet="owl",
    shield="—",
    cape="Barbarian_Cape",
    heroClip="Running_A",
    petClip="fly",
).items():
    page.select_option("#" + k, v)
for key in ["Eyes", "Face", "Body"]:
    page.locator("#" + key).press("End")
for i in range(4):
    page.screenshot(path=f"/tmp/turn{i}.png")
    page.click("#turn")
for k, v in dict(hero0=30, companion0=5).items():
    page.fill("#" + k, str(v))
page.click("#fight")
assert "100" in page.inner_text("output")
page.fill("#hero1", "45")
page.click("#save")
assert "30" in page.inner_text("output")
page.fill("#companion1", "15")
page.click("#save")
page.wait_for_function(
    "document.querySelector('output').textContent.includes('Сохранено')"
)


def take(key, ext):
    with page.expect_download() as f:
        page.click("#" + key)
    f.value.save_as("/tmp/hero." + ext)


take("download", "json")
take("glb", "glb")
page.context.set_offline(False)
page.reload()
page.wait_for_function("document.querySelector('output').textContent.includes('Fjord')")
print("restore ms", page.evaluate("performance.now()"))
page.screenshot(path="/tmp/restore.png")
import json

recipe = json.load(open("/tmp/hero.json"))
for k in [
    "seed",
    "head",
    "armor",
    "hat",
    "weapon",
    "pet",
    "shield",
    "cape",
    "Eyes",
    "Face",
    "Body",
]:
    assert page.input_value("#" + k) == str(recipe[k])
for k in ["hero", "companion"]:
    assert [int(page.input_value("#" + k + str(i))) for i in range(3)] == recipe[k]
page.click("#fight")
page.click("#block")
page.wait_for_timeout(1300)
page.keyboard.down("ArrowRight")
page.wait_for_timeout(750)
page.keyboard.up("ArrowRight")
page.keyboard.down(" ")
page.wait_for_timeout(900)
page.screenshot(path="/tmp/battle.png")
page.wait_for_function(
    "document.querySelector('output').textContent.includes('Победа')", timeout=45000
)
print(page.inner_text("output"))
page.keyboard.up(" ")
page.wait_for_function("document.querySelector('output').textContent.includes('160')")
page.click("#back")
page.click("#fight")
page.click("#back")
page.set_viewport_size({"width": 1280, "height": 760})
page.set_input_files("#file", "/tmp/hero.json")
page.wait_for_timeout(300)
page.screenshot(path="/tmp/desk.png")
page.click("a")
page.wait_for_load_state("load")
page.wait_for_function('document.title.includes("0.12")')
page.set_input_files("#glbfile", "/tmp/hero.glb")
page.wait_for_function('document.querySelector("#clips").options.length > 70')
print("Studio", page.inner_text("#status"), page.locator("#clips option").count())
page.screenshot(path="/tmp/studio.png")
browser.close()

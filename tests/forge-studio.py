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
page.wait_for_function('document.title.includes("0.12")')
page.evaluate("E.stopRenderLoop()")
page.on("dialog", lambda d: (print(d.message), d.dismiss()))
page.select_option("#rigged", "juk_rigged.glb")
page.wait_for_function("imported&&!loading", polling=200, timeout=90000)
print("juk", page.locator("#clips option").count())
page.get_by_text("Кадр +", exact=True).click()
print("timeline", page.locator("input[aria-label=Кадр]").first.input_value())
assert float(page.get_by_label("Кадр", exact=True).input_value()) > 50
page.set_input_files("#glbfile", "/tmp/hero.glb")
page.wait_for_function('document.querySelector("#clips").options.length===76')
with page.expect_download(timeout=60000) as f:
    page.get_by_text("Экспорт GLB", exact=True).click()
f.value.save_as("/tmp/back.glb")
page.set_input_files("#glbfile", "/tmp/back.glb")
page.wait_for_function("modelKey==='back.glb'&&!loading")
print(
    page.evaluate(
        "[imported.skeletons.length,imported.animationGroups.length,imported.meshes.map(m=>m.name)]"
    )
)
assert page.evaluate(
    "imported.skeletons.length===1&&imported.animationGroups.length===76&&imported.meshes.some(m=>m.name==='1H_Axe')"
)
browser.close()

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']); pg=b.new_page()
    pg.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})")
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8766/index.html', wait_until='commit'); pg.wait_for_timeout(4000)
    print('擋自動播放：沒有提示文字 =', pg.evaluate("!document.getElementById('bootTap')"), ' 小知識 =', pg.evaluate("document.getElementById('bootLore').textContent.length>5"), ' 遊戲已建立 =', pg.evaluate("!!window.__fengshen.game"))
    pg.screenshot(path='/tmp/boot_tap.png')
    pg.mouse.click(400,300); pg.wait_for_timeout(1500)
    print('點一下畫面後自動播放 =', pg.evaluate("(()=>{const s=window.__fengshen.Bgm.stream; return s&&!s.el.paused})()"))
    pg.wait_for_function("document.getElementById('bootTxt').textContent==='讀取完成'", timeout=180000)
    pg.click('#bootGo'); pg.wait_for_timeout(800)
    print('進入遊戲後主題曲繼續 =', pg.evaluate("(()=>{const s=window.__fengshen.Bgm.stream; return s&&!s.el.paused&&s.el.currentTime>1})()"), ' 錯誤 =', errs[:2])

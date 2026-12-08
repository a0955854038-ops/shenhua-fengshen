from playwright.sync_api import sync_playwright
R=[]
def ck(n,ok): R.append(ok); print(('PASS ' if ok else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':1100,'height':700},accept_downloads=True)
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d: d.accept())
    prog='{"schemaVersion":1,"stage1":{"cleared":true,"best":300},"stage2":{"cleared":true,"best":400},"stage3":{"cleared":true}}'
    pg.goto('http://localhost:3099/index.html',wait_until='commit',timeout=120000)
    pg.evaluate(f"localStorage.setItem('fengshen.progress.v1',JSON.stringify({prog}))"); pg.reload(wait_until='commit')
    pg.wait_for_selector('#sbOpen',timeout=120000); pg.wait_for_timeout(8000)
    for _ in range(5):
        if pg.evaluate("getComputedStyle(document.getElementById('select')).display!=='none'"): break
        pg.wait_for_timeout(4000); 
        if pg.is_visible('#bootGo'): pg.click('#bootGo')
    pg.click('#sbOpen'); pg.wait_for_timeout(300)
    ck('開啟備份視窗：'+pg.inner_text('#sbMsg'), pg.is_visible('#saveBackup') and '3 關' in pg.inner_text('#sbMsg'))
    pg.screenshot(path='/tmp/sb_panel.png')
    with pg.expect_download() as d: pg.click('#sbDownload')
    dl=d.value; path='/tmp/'+dl.suggested_filename; dl.save_as(path); ck('下載備份檔 '+dl.suggested_filename, '3 關' not in path and open(path).read().count('stage3')==1)
    pg.click('#sbCopy'); pg.wait_for_timeout(300); code=pg.input_value('#sbCode'); ck('產生備份碼', code.startswith('FSSAVE1:'))
    # wipe
    pg.evaluate("localStorage.removeItem('fengshen.progress.v1')"); 
    pg.fill('#sbCode', code); pg.click('#sbPaste'); pg.wait_for_timeout(3000)
    ck('備份碼還原', pg.evaluate("(JSON.parse(localStorage.getItem('fengshen.progress.v1')||'{}').stage3||{}).cleared===true"))
    pg.evaluate("localStorage.removeItem('fengshen.progress.v1')"); pg.wait_for_timeout(500)
    pg.wait_for_selector('#sbFile',state='attached',timeout=120000)
    pg.set_input_files('#sbFile', path); pg.wait_for_timeout(3000)
    ck('備份檔還原', pg.evaluate("(JSON.parse(localStorage.getItem('fengshen.progress.v1')||'{}').stage2||{}).best===400"))
    pg.wait_for_timeout(3000); pg.wait_for_selector('#sbOpen',timeout=120000); pg.wait_for_timeout(5000); pg.evaluate("document.getElementById('saveBackup').style.display='flex'"); pg.fill('#sbCode','亂打的字'); pg.click('#sbPaste'); pg.wait_for_timeout(300)
    ck('錯誤備份碼會提示：'+pg.inner_text('#sbMsg'), '失敗' in pg.inner_text('#sbMsg'))
    ck('暫停選單有備份按鈕', pg.evaluate("!!document.getElementById('pSave')")); ck('沒有 JS 錯誤 '+str(errs[:2]), not errs)
print(sum(R),'/',len(R))

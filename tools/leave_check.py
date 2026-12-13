# 離開關卡：左上角⇤與暫停選單「離開關卡」→ 確認視窗 → 回主畫面，神魂不減少
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'; res = []
def check(n, ok): res.append((n, bool(ok))); print(('PASS ' if ok else 'FAIL ') + n, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for vp in [dict(viewport={'width': 1100, 'height': 650}), dict(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)]:
        tag = '手機' if vp.get('is_mobile') else '電腦'
        c = b.new_context(**vp); c.add_init_script("localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');localStorage.setItem('fengshen.shenhun.v1','{\"v\":157}');")
        errs = []; pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        tap = (lambda s: pg.tap(s)) if vp.get('is_mobile') else (lambda s: pg.click(s))
        pg.goto('http://localhost:8766/index.html?stage=1&start=1&fast=1', wait_until='domcontentloaded'); pg.wait_for_function(f"window.__fengshen && {G} && {G}.story && {G}.mode==='story'", timeout=180000)
        for i in range(80):
            pg.evaluate(f"(()=>{{const s={G}.story; if(s&&s.cutscene&&s.advance) s.advance();}})()"); pg.wait_for_timeout(150)
            if pg.evaluate(f"!{G}.story.cutscene && {G}.story.phase!=='intro'"): break
        pg.wait_for_timeout(800)
        check(f'{tag}：遊戲畫面左上角有離開關卡鍵', pg.evaluate("(()=>{const r=document.getElementById('btnLeave').getBoundingClientRect(); return r.width>0 && r.top>=0 && r.bottom<innerHeight})()"))
        tap('#btnLeave'); pg.wait_for_timeout(400)
        check(f'{tag}：跳出確認視窗、遊戲暫停、說明神魂不會減少', pg.evaluate(f"getComputedStyle(document.getElementById('leaveAsk')).display==='flex' && {G}.paused && /不會減少神魂/.test(document.getElementById('leaveMsg').textContent)"))
        tap('#leaveNo'); pg.wait_for_timeout(300)
        check(f'{tag}：按「繼續戰鬥」回到遊戲', pg.evaluate(f"!{G}.paused && {G}.mode==='story' && getComputedStyle(document.getElementById('leaveAsk')).display==='none'"))
        pg.evaluate(f"{G}.setPaused(true)"); pg.wait_for_timeout(300)
        check(f'{tag}：暫停選單有「離開關卡」', pg.evaluate("getComputedStyle(document.getElementById('pLeave')).display!=='none'"))
        tap('#pLeave'); pg.wait_for_timeout(300); tap('#leaveYes'); pg.wait_for_timeout(800)
        check(f'{tag}：離開後回到主畫面', pg.evaluate(f"{G}.mode==='select' && document.body.classList.contains('menu') && !{G}.paused"))
        check(f'{tag}：離開不減少神魂（157）', pg.evaluate(f"{G}.shenhun.value") == 157)
        check(f'{tag}：沒有 JS 錯誤 ' + ' | '.join(errs[:2]), not errs)
        c.close()
    b.close()
print(sum(ok for _, ok in res), '/', len(res))

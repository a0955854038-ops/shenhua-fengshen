# 遊玩統計端到端測試：三位玩家（過關／倒下兩次後離開／第二關進行中、一位手機）→ 檢查 /api/stats 與 /stats.html
# 需要 Cloudflare 的本機模擬器：npx wrangler pages dev dist --port 8788（wrangler.toml 綁 D1 變數 DB、ADMIN_KEY=test123）
from playwright.sync_api import sync_playwright
G='window.__fengshen.game'; BASE='http://127.0.0.1:8788'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pages=[]
    for i,(stage,soul) in enumerate([(1,'yangjian'),(1,'yangjian'),(2,'yangjian')]):
        c=b.new_context(viewport={'width':800,'height':500}, is_mobile=(i==2), has_touch=(i==2))
        c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');")
        pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'{BASE}/index.html?stage={stage}&soul={soul}&start=1&fast=1', wait_until='domcontentloaded', timeout=120000)
        pg.wait_for_function(f"window.__fengshen && {G} && {G}.story && {G}.stats && {G}.stats.vid", timeout=180000)
        print('player',i,'vid',pg.evaluate(f"[{G}.stats.uid.slice(0,6), {G}.stats.stage, {G}.stats.off]"), errs[:1]); pages.append(pg)
    pages[0].wait_for_timeout(20000)
    for pg in pages: pg.evaluate(f"{G}.stats.send('hb')")
    pages[0].wait_for_timeout(15000)
    for pg in pages: pg.evaluate(f"{G}.stats.send('hb')")
    pages[0].wait_for_timeout(1500)
    pages[0].evaluate(f"{G}.onStageClear('stage1')")              # 玩家 0：過關
    pages[1].evaluate(f"{G}.stats.death(); {G}.stats.death()")   # 玩家 1：倒下兩次後回選單
    pages[1].wait_for_timeout(500); pages[1].evaluate(f"{G}.openSelect()")
    pages[0].wait_for_timeout(2000)
    st=pages[0].evaluate("fetch('/api/stats?key=test123').then(r=>r.json())")
    import json; print(json.dumps({k:st[k] for k in ['online','total','today','stages','souls','devices']}, ensure_ascii=False, indent=1))
    # 後台頁面
    c=b.new_context(viewport={'width':1200,'height':1500}); c.add_init_script("localStorage.setItem('fengshen.statsKey','test123')")
    sp=c.new_page(); sp.goto(f'{BASE}/stats.html'); sp.wait_for_selector('.tiles',timeout=30000); sp.wait_for_timeout(800)
    sp.hover('#cStage .hit'); sp.wait_for_timeout(300)
    sp.screenshot(path='/tmp/tr/stats_page.png', full_page=True)
    m=b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True); m.add_init_script("localStorage.setItem('fengshen.statsKey','test123')")
    mp=m.new_page(); mp.goto(f'{BASE}/stats.html'); mp.wait_for_selector('.tiles',timeout=30000); mp.wait_for_timeout(500); mp.screenshot(path='/tmp/tr/stats_mobile.png', full_page=True)

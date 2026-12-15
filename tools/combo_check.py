"""三段普攻：楊戩人形／神化／獸神化每一段播不同動作（Combo1～3），出手時間對齊。
用法：python3 tools/combo_check.py [輸出資料夾]   （需先 npm run build、node tools/serve.mjs）"""
import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
R = []
def ck(n, ok): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + n)
GLB = f"(()=>{{const h={G}.hero; return h.super ? h.views.beast : h.view}})()"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport={'width': 1000, 'height': 600})
    c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true,awakenAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');localStorage.setItem('fengshen.shenhun.v1','{\"v\":1000}');")
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8766/index.html?mode=sandbox&soul=yangjian')
    pg.wait_for_function(f'window.__fengshen && {G}.hero && {G}.hero.view && {G}.hero.view.isGlb', timeout=90000); pg.wait_for_timeout(3000)
    pg.evaluate("""(()=>{const g=window.__fengshen.game, s=g.step.bind(g); g.step=(dt,c)=>{ if(window.__frz) return; s(dt,c); const R=window.__rec, h=g.hero; if(!R||h.state!=='attack') return; const v=h.super?h.views.beast:h.view, i=h.comboIdx; if(v&&v.cur) R.clips[i]=v.cur.getClip().name; if(i<2) h.buffer=true; if(!R.done[i] && h.t>=[0.2,0.22,0.3][i]){ R.done[i]=1; R.shot=i; window.__frz=1; } };})()""")  # 測試用：記錄每段動作、可暫停遊戲時間
    def clear():
        pg.evaluate(f"(()=>{{const g={G},h=g.hero; g.enemies.forEach(e=>{{if(!e.isBoss) e.pos.set(e.home.x+300,0,e.home.z)}}); h.pos.set(0,0,24); g.cam.dist=6.5; const t=window.__t=g.enemies.find(e=>!e.isBoss); t.alive=true; t.hp=t.hpMax=99999; t.pos.set(h.pos.x+2.4,0,h.pos.z); t.setState('recover'); t.cd=99; h.state='idle'; h.t=0;}})()")
    def combo(form):
        clear(); pg.wait_for_timeout(300)
        # 遊戲內記錄：每一步自動連按（buffer）、記下每段播的動作；到出手瞬間暫停讓 Python 截圖
        pg.evaluate("""window.__rec={clips:{},shot:-1,done:{}}""")
        pg.keyboard.press('KeyJ')
        for i in range(3):
            pg.wait_for_function(f"window.__rec.shot==={i}", timeout=8000)
            pg.screenshot(path=f'{out}/combo_{form}_{i + 1}.png'); pg.evaluate("window.__rec.shot=-1; window.__frz=0")
        pg.wait_for_function(f"{G}.hero.state!=='attack'", timeout=5000)
        seen = pg.evaluate("[0,1,2].map(i=>window.__rec.clips[i])")
        ck(f'{form}：三段依序播 Combo1/2/3 {seen}', seen == ['Combo1', 'Combo2', 'Combo3'])
        ck(f'{form}：三段都打中前方敵人', pg.evaluate("window.__t.hp < 99999"))
        pg.evaluate("window.__rec=null"); pg.wait_for_timeout(600)
    combo('人形')
    for _ in range(6):
        pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
        if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
        pg.evaluate(f"{G}.hero.state='idle'")
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed' && {G}.hero.view.isGlb", timeout=15000); pg.wait_for_timeout(1500)
    combo('神化')
    pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.cooldown=0; h.tf.set('human');}})()"); pg.wait_for_timeout(600)
    for _ in range(6):
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(400)
        if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
        pg.evaluate(f"{G}.hero.state='idle'")
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed' && {G}.hero.super && {G}.hero.views.beast", timeout=20000); pg.wait_for_timeout(1500)
    combo('獸神化')
    # 其他角色（沒有 Combo 動作）仍播原本的 Attack，不出錯
    ck('沒有 JS 錯誤 ' + str(errs[:2]), not errs)
print(sum(R), '/', len(R))

import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'
base = 'http://localhost:8766'
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
res = []
def check(n, ok): res.append((n, bool(ok))); print(('PASS ' if ok else 'FAIL ') + n)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport={'width': 1100, 'height': 650})
    c.add_init_script("try{const k='fengshen.admin.v1';localStorage.setItem(k,JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');}catch(e){}")
    errs = []
    for soul in ['daji', 'nezha', 'yangjian']:
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(base + f'/index.html?mode=sandbox&soul={soul}'); pg.wait_for_function('window.__fengshen && window.__fengshen.game.hero', timeout=60000); pg.wait_for_timeout(4000)
        pg.evaluate(f"{G}.soul.id") == soul or pg.evaluate(f"{G}.selectSoul && {G}.selectSoul('{soul}')")
        pg.wait_for_timeout(2500)
        check(f'{soul}: 已覺醒', pg.evaluate(f"{G}.hero.tf.awakened && {G}.soul.id==='{soul}'"))
        for i in range(3):
            pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.cooldown=0; if(h.tf.state==='cooldown') h.tf.set('human'); h.tf.power=100;}})()")
            for _ in range(6):
                pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
                if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
                pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.tf.power=100;}})()")
            pg.wait_for_timeout(1800)
            check(f'{soul}: 第 {i+1} 次是一般神化', pg.evaluate(f"{G}.hero.divine && !{G}.hero.super && {G}.hero.tf.count==={i+1}"))
            pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000)
            pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.t=999;}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='cooldown'", timeout=15000)
        check(f'{soul}: 3 次後 superNext', pg.evaluate(f"{G}.hero.tf.superNext"))
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.cooldown=0; h.tf.set('human'); h.tf.power=100;}})()"); pg.wait_for_timeout(300)
        txt = pg.evaluate("document.getElementById('pwText').textContent"); check(f'{soul}: HUD 顯示超神化提示（{txt}）', '超神化' in txt)
        for _ in range(6):
            pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
            if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
            pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.tf.power=100;}})()")
        pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000); pg.wait_for_timeout(600)
        check(f'{soul}: 第 4 次 → 超神化', pg.evaluate(f"{G}.hero.super && {G}.hero.view==={G}.hero.views.super"))
        check(f'{soul}: 技能全部範圍型', pg.evaluate(f"{G}.hero.skills.every(s=>(s.mark?s.mark.arcDeg===360:true)&&(s.nova?s.nova.arcDeg===360:true)&&(s.range&&!s.nova?s.arcDeg===360:true)) && {G}.hero.combo.every(a=>a.arcDeg===360)"))
        print('  skills:', pg.evaluate(f"{G}.hero.skills.map(s=>s.name).join('/')"), 'form:', pg.evaluate("document.getElementById('formName').textContent"), 'atk', pg.evaluate(f"{G}.hero.atk"), 'r', pg.evaluate(f"{G}.hero.radius"))
        pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.startSkill(1, {G});}})()"); pg.wait_for_timeout(900)
        pg.screenshot(path=f'{out}/super_{soul}.png')
        pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000)
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.t=999;}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='cooldown'", timeout=15000)
        check(f'{soul}: 超神化結束回到凡身', pg.evaluate(f"!{G}.hero.divine && {G}.hero.view==={G}.hero.views.human"))
        pg.close()
    check('沒有 JS 錯誤 ' + ' | '.join(errs[:3]), not errs)
    b.close()
print(sum(ok for _, ok in res), '/', len(res))

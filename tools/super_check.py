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
    for soul in ['daji', 'nezha', 'yangjian', 'leizhenzi', 'aobing', 'huangtianhua']:
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(base + f'/index.html?mode=sandbox&soul={soul}'); pg.wait_for_function('window.__fengshen && window.__fengshen.game.hero', timeout=60000); pg.wait_for_timeout(4000)
        pg.evaluate(f"{G}.soul.id") == soul or pg.evaluate(f"{G}.selectSoul && {G}.selectSoul('{soul}')")
        pg.wait_for_timeout(2500)
        check(f'{soul}: 已覺醒', pg.evaluate(f"{G}.hero.tf.awakened && {G}.soul.id==='{soul}'"))
        # 普通神化不消耗神魂值；神魂值未滿三條時按 G 只是一般神化
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.soulPts=150; h.tf.power=100;}})()")
        for _ in range(6):
            pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
            if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
            pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.tf.power=100;}})()")
        pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000)
        check(f'{soul}: 神魂未滿 → 一般神化', pg.evaluate(f"{G}.hero.divine && !{G}.hero.super"))
        pg.evaluate(f"{G}.hero.gainPower(50)"); check(f'{soul}: 神化中神魂值仍累積', pg.evaluate(f"{G}.hero.tf.soulPts>150"))
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.t=999;}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='cooldown'", timeout=15000)
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.cooldown=0; h.tf.set('human'); h.tf.power=0; h.tf.soulPts=300;}})()"); pg.wait_for_timeout(400)
        check(f'{soul}: 神魂三條滿 → superNext（不需神力）', pg.evaluate(f"{G}.hero.tf.superNext && {G}.hero.tf.ready"))
        check(f'{soul}: HUD 神魂條顯示', pg.evaluate("document.getElementById('soulG').style.display!=='none' && document.getElementById('soulG').classList.contains('full')"))
        txt = pg.evaluate("document.getElementById('pwText').textContent"); check(f'{soul}: HUD 顯示獸神化提示（{txt}）', '獸神化' in txt)
        for _ in range(6):
            pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
            if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
            pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.tf.power=100;}})()")
        pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000); pg.wait_for_timeout(600)
        check(f'{soul}: 按 G → 獸神化，神魂歸零', pg.evaluate(f"{G}.hero.super && {G}.hero.view==={G}.hero.views.super && {G}.hero.tf.soulPts===0"))
        check(f'{soul}: 獸神化專屬技能＋普攻 360 度', pg.evaluate(f"{G}.hero.skills.every(s=>s.aoe) && {G}.hero.combo.every(a=>a.arcDeg===360)"))
        check(f'{soul}: 血量＝神化 2 倍', pg.evaluate(f"Math.abs({G}.hero.hpMax - {G}.hero.hpBase*{G}.soul.transform.hpMul*2) < 1"))
        # 第一個專屬技能打得到前方敵人
        pg.evaluate(f"(()=>{{const g={G},h=g.hero,t=window.__tg=g.enemies.find(e=>e.alive&&!e.isBoss); g.enemies.forEach(e=>{{if(e!==t&&!e.isBoss) e.pos.set(e.home.x+300,0,e.home.z)}}); t.alive=true; t.hp=t.hpMax=99999; t.pos.set(h.pos.x+Math.sin(h.yaw)*4,0,h.pos.z+Math.cos(h.yaw)*4); t.setState('recover'); t.cd=99; h.state='idle'; h.divineCd.fill(0);}})()")
        pg.keyboard.press('Digit1'); pg.wait_for_timeout(1500)
        check(f'{soul}: 專屬技能 1 命中（{pg.evaluate("window.__tg.hp")}）', pg.evaluate("window.__tg.hp < 99999"))
        # 走路 3 秒：粒子數量要有上限（硬體負擔）
        pg.keyboard.down('KeyW'); mx=0
        for _ in range(10):
            pg.wait_for_timeout(300); mx=max(mx, pg.evaluate(f"{G}.fx.vfx.list.length"))
        pg.keyboard.up('KeyW'); check(f'{soul}: 走路特效粒子 ≤ 300（最多 {mx}）', mx <= 300)
        print('  skills:', pg.evaluate(f"{G}.hero.skills.map(s=>s.name).join('/')"), 'form:', pg.evaluate("document.getElementById('formName').textContent"), 'atk', pg.evaluate(f"{G}.hero.atk"), 'r', pg.evaluate(f"{G}.hero.radius"))
        pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.startSkill(1, {G});}})()"); pg.wait_for_timeout(900)
        pg.screenshot(path=f'{out}/super_{soul}.png')
        pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000)
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.t=999;}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='cooldown'", timeout=15000)
        check(f'{soul}: 獸神化結束回到凡身', pg.evaluate(f"!{G}.hero.divine && {G}.hero.view==={G}.hero.views.human"))
        pg.close()
    check('沒有 JS 錯誤 ' + ' | '.join(errs[:3]), not errs)
    b.close()
print(sum(ok for _, ok in res), '/', len(res))

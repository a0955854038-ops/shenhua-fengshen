# 第一關神化教學：神魂夠＋身邊有妖怪 → 暫停並提示神化鍵；點「立刻神化」→ 神化、扣神魂；只出現一次；之後提示神化技能
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'; base = 'http://localhost:8766'; res = []
def check(n, ok): res.append((n, bool(ok))); print(('PASS ' if ok else 'FAIL ') + n)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for vp in [dict(viewport={'width': 1100, 'height': 650}), dict(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)]:
        c = b.new_context(**vp); c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.clear();}localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');}catch(e){}")
        errs = []; pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        tag = '手機' if vp.get('is_mobile') else '電腦'
        pg.goto(base + '/index.html?stage=1'); pg.wait_for_function('window.__fengshen && window.__fengshen.game.hero', timeout=60000); pg.wait_for_timeout(2000)
        pg.evaluate(f"{G}.startStory()"); pg.wait_for_function(f"{G}.story && {G}.mode==='story'", timeout=60000)
        for i in range(120):
            pg.evaluate(f"(()=>{{const s={G}.story; if(s&&s.cutscene&&s.advance) s.advance(); }})()"); pg.wait_for_timeout(150)
            if pg.evaluate(f"{G}.story && !{G}.story.cutscene && {G}.story.phase!=='intro'"): break
        pg.wait_for_timeout(2500)
        pg.evaluate(f"(()=>{{const g={G}; const e=g.enemies.find(e=>e.alive&&!e.isBoss); e.pos.set(g.hero.pos.x+3,0,g.hero.pos.z+3); g.hero.state='idle';}})()")
        pg.wait_for_timeout(3500)
        check(f'{tag}：打小怪時不跳神化教學（留到 Boss 戰）', not pg.evaluate("document.getElementById('tutTf').classList.contains('show')") and pg.evaluate(f"{G}.hero.tf.ready"))
        pg.evaluate(f"(()=>{{const g={G},S=g.story,h=g.hero; S.phase='boss'; S.boss=S.spawnBoss('daji','神化妲己・九尾天狐',h.pos.x,h.pos.z-10); S.boss.setState('chase'); h.state='idle';}})()")
        try: pg.wait_for_function("document.getElementById('tutTf').classList.contains('show')", timeout=10000); ok = True
        except Exception: ok = False; print(pg.evaluate(f"[{G}.story.phase,{G}.story.cutscene,{G}.story.freeze,{G}.story.time,{G}.hero.tf.ready,{G}.hero.state]"))
        check(f'{tag}：Boss 戰開始 → 跳出神化教學、神化鍵發亮', ok and pg.evaluate("document.getElementById('bTf').classList.contains('tut')"))
        pg.screenshot(path=f'/tmp/tut_{tag}.png')
        t0 = pg.evaluate(f"{G}.story.time"); pg.wait_for_timeout(1000)
        check(f'{tag}：教學時遊戲暫停', pg.evaluate(f"{G}.tutHold") and abs(pg.evaluate(f"{G}.story.time") - t0) < 0.05)
        sv = pg.evaluate(f"{G}.shenhun.value")
        if vp.get('is_mobile'): pg.tap('#tutTfGo')
        else: pg.click('#tutTfGo')
        pg.wait_for_timeout(600)
        check(f'{tag}：點「立刻神化」→ 神化、扣 40', pg.evaluate(f"{G}.hero.tf.state!=='human'") and pg.evaluate(f"{G}.shenhun.value") == sv - 40 and not pg.evaluate(f"{G}.tutHold"))
        pg.wait_for_timeout(1500)
        check(f'{tag}：神化後提示神化技能', pg.evaluate("document.getElementById('tutSk').classList.contains('show')"))
        pg.screenshot(path=f'/tmp/tut_{tag}_sk.png')
        pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.t=999;}})()"); pg.wait_for_timeout(500); pg.evaluate(f"(()=>{{const tf={G}.hero.tf; tf.cooldown=0; tf.set('human');}})()"); pg.wait_for_timeout(1500)
        check(f'{tag}：教學只出現一次', not pg.evaluate("document.getElementById('tutTf').classList.contains('show')") and pg.evaluate("JSON.parse(localStorage.getItem('fengshen.tut.v1')).tf")==1)
        check(f'{tag}：沒有 JS 錯誤 ' + ' | '.join(errs[:2]), not errs)
        c.close()
    b.close()
print(sum(ok for _, ok in res), '/', len(res))

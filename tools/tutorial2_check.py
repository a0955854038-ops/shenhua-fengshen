"""第一關：格擋／閃避／離開關卡／食物教學，以及補血食物。
用法：python3 tools/tutorial2_check.py [輸出資料夾]   （需先 npm run build、node tools/serve.mjs）"""
import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'; base = 'http://localhost:8766'
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
R = []
def ck(n, ok): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + n)
CARD = "document.getElementById('tutCard').classList.contains('show')"
NUMS = "[...document.querySelectorAll('.dmg')].map(e=>e.textContent).join('|')"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for vp in [dict(viewport={'width': 1100, 'height': 650}), dict(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)]:
        tag = '手機' if vp.get('is_mobile') else '電腦'
        c = b.new_context(**vp)
        # 全新玩家（教學都沒看過），只關掉神化教學避免干擾
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.clear();}localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');}catch(e){}")
        errs = []; pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(base + '/index.html?stage=1'); pg.wait_for_function(f'window.__fengshen && {G}.hero', timeout=90000); pg.wait_for_timeout(1500)
        pg.evaluate(f"{G}.startStory()"); pg.wait_for_function(f"{G}.story && {G}.mode==='story'", timeout=60000)
        for i in range(150):
            pg.evaluate(f"(()=>{{const s={G}.story; if(s&&s.cutscene&&s.advance) s.advance(); }})()"); pg.wait_for_timeout(120)
            if pg.evaluate(f"{G}.story && !{G}.story.cutscene && {G}.story.phase==='defend'"): break
        pg.wait_for_timeout(800)
        # ---- 食物 ----
        n = pg.evaluate(f"{G}.food ? {G}.food.items.filter(i=>i.alive).length : -1")
        ck(f'{tag}：第一關擺好 10 個食物（{n}）', n == 10)
        prog0 = pg.evaluate(f"{G}.renderer.info.programs.length")
        # 先把食物教學看掉（站到包子旁邊、體力滿 → 只提示不吃）
        pg.evaluate(f"(()=>{{const g={G},h=g.hero; g.enemies.forEach(e=>{{if(!e.isBoss){{e.pos.set(e.pos.x+200,0,e.pos.z); e.setState&&e.setState('idle');}}}}); h.hp=h.hpMax; h.pos.set(-2,0,33.5); h.state='idle';}})()")
        try: pg.wait_for_function(f"{CARD} && {G}._tutOpen==='food'", timeout=6000); food_tut = True
        except Exception: food_tut = False
        ck(f'{tag}：看到食物 → 提示「補體力」（不暫停遊戲）', food_tut and not pg.evaluate(f"{G}.tutHold"))
        pg.wait_for_timeout(800)
        ck(f'{tag}：體力滿的時候不吃，食物留著', pg.evaluate(f"{G}.food.items.filter(i=>i.alive).length") == 10)
        pg.evaluate(f"{G}.closeTut()")
        pg.evaluate(f"(()=>{{const h={G}.hero; h.hp=Math.round(h.hpMax*0.4); window.__hp0=h.hp; h.pos.set(-2,0,32);}})()"); pg.wait_for_timeout(600)
        hp1, left, nums = pg.evaluate(f"[{G}.hero.hp, {G}.food.items.filter(i=>i.alive).length, {NUMS}]")
        hp0 = pg.evaluate("window.__hp0"); hpMax = pg.evaluate(f"{G}.hero.hpMax")
        ck(f'{tag}：走到包子上 → 補 30% 體力（{hp0}→{hp1}／{hpMax}）、包子消失、顯示「包子 +」', hp1 - hp0 == round(hpMax * 0.3) and left == 9 and '包子 +' in nums)
        nd = pg.evaluate(f"(()=>{{const g={G}; let n=0; const add=g.food.add.bind(g.food); g.food.add=(...a)=>{{n++; return add(...a)}}; for(let i=0;i<5000;i++) g.food.maybeDrop({{hpMax:500,pos:g.hero.pos}}); g.food.add=add; return n;}})()")
        ck(f'{tag}：敵人不會掉食物（{nd}）', nd == 0)
        pg.wait_for_timeout(500)
        prog1 = pg.evaluate(f"{G}.renderer.info.programs.length")
        lights = pg.evaluate(f"(()=>{{let n=0; {G}.food.items.forEach(i=>i.root.traverse(o=>{{if(o.isLight) n++}})); return n;}})()")
        ck(f'{tag}：吃食物不會重新編譯 shader（不卡頓）：程式數 {prog0}→{prog1}、食物燈光 {lights}', prog1 == prog0 and lights == 0)
        # ---- 格擋教學 ----
        pg.wait_for_timeout(2800)
        def threat():
            pg.evaluate(f"""(()=>{{const g={G},h=g.hero; h.hp=h.hpMax; h.state='idle'; if(g.pet) g.pet.update=()=>{{}}; /* 嘯天犬別把測試用的小妖咬死 */ const e=window.__e=g.enemies.find(e=>e.alive&&!e.isBoss); e.hp=e.hpMax=99999; e.pos.set(h.pos.x,0,h.pos.z-2.2); h.yaw=Math.PI; e.yaw=0; e.cd=0; e.setState('windup');}})()""")
        threat()
        try: pg.wait_for_function(f"{CARD} && {G}._tutOpen==='guard'", timeout=6000); ok = True
        except Exception: ok = False; print(pg.evaluate(f"[{G}._tutOpen, window.__e.state, {G}.story.phase, {G}.story.cutscene]"))
        glow = pg.evaluate("document.getElementById('tBlock').classList.contains('tutGlow')") if vp.get('is_mobile') else True
        ck(f'{tag}：小妖要出手 → 跳出格擋教學、遊戲暫停' + ('、格擋鍵發亮' if vp.get('is_mobile') else ''), ok and pg.evaluate(f"{G}.tutHold") and glow)
        pg.screenshot(path=f'{out}/tut_guard_{tag}.png')
        # 按住格擋 → 卡片關掉、擋下攻擊、顯示「格擋成功！」
        if vp.get('is_mobile'):
            pg.evaluate("document.getElementById('tBlock').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'touch'}))")
        else: pg.keyboard.down('KeyK')
        try: pg.wait_for_function(f"!{CARD}", timeout=3000); closed = True
        except Exception: closed = False
        try: pg.wait_for_function(f"({NUMS}).includes('格擋成功')", timeout=6000); praised = True
        except Exception: praised = False; print(pg.evaluate(f"[{NUMS}, {G}.hero.blocking, window.__e.state]"))
        ck(f'{tag}：按格擋 → 教學關掉、擋下攻擊顯示「格擋成功！」', closed and praised)
        if vp.get('is_mobile'):
            pg.evaluate("document.getElementById('tBlock').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerType:'touch'}))")
        else: pg.keyboard.up('KeyK')
        # ---- 閃避教學（格擋教學後至少 5 秒，下一次小妖出手）----
        pg.wait_for_timeout(5500); ok = False
        for _ in range(6):  # 小妖出手很快，若剛好錯過就再讓牠出手一次
            threat()
            try: pg.wait_for_function(f"{CARD} && {G}._tutOpen==='dodge'", timeout=1800); ok = True; break
            except Exception: pass
        if not ok: print(pg.evaluate(f"[{G}._tutOpen, window.__e.state]"))
        sel = '#tDodge' if vp.get('is_mobile') else ".sk[data-dodge]"
        ck(f'{tag}：下一次小妖出手 → 跳出閃避教學、閃避鍵發亮', ok and pg.evaluate(f"{G}.tutHold") and pg.evaluate(f"document.querySelector('{sel}').classList.contains('tutGlow')"))
        pg.screenshot(path=f'{out}/tut_dodge_{tag}.png')
        if vp.get('is_mobile'): pg.evaluate("(()=>{const el=document.getElementById('tDodge'); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'touch'})); setTimeout(()=>el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch'})),120);})()")
        else: pg.keyboard.press('ShiftLeft')
        try: pg.wait_for_function(f"!{CARD}", timeout=3000); closed = True
        except Exception: closed = False
        pg.wait_for_timeout(300)
        ck(f'{tag}：按閃避 → 教學關掉、角色翻滾', closed and pg.evaluate(f"{G}.hero.state==='dodge' || {G}.hero.dodgeCd>0"))
        # ---- 離開關卡教學（神化教學看過之後、體力低於 35%）----
        pg.wait_for_timeout(2800)
        pg.evaluate(f"(()=>{{const g={G}; g.setTutDone('tf'); g.enemies.forEach(e=>{{if(!e.isBoss) e.pos.set(e.pos.x+200,0,e.pos.z);}}); g.hero.hp=Math.round(g.hero.hpMax*0.3);}})()")
        try: pg.wait_for_function(f"{CARD} && {G}._tutOpen==='leave'", timeout=6000); ok = True
        except Exception: ok = False
        ck(f'{tag}：體力剩三成 → 教「⇤ 離開關卡」、⇤ 鍵發亮、遊戲暫停', ok and pg.evaluate("document.getElementById('btnLeave').classList.contains('tutGlow')") and pg.evaluate(f"{G}.tutHold"))
        pg.screenshot(path=f'{out}/tut_leave_{tag}.png')
        if vp.get('is_mobile'): pg.tap('#tutCardOk')
        else: pg.click('#tutCardOk')
        pg.wait_for_timeout(300)
        ck(f'{tag}：按「知道了」→ 教學關掉、遊戲繼續、⇤ 不再發亮', not pg.evaluate(CARD) and not pg.evaluate(f"{G}.tutHold") and not pg.evaluate("document.getElementById('btnLeave').classList.contains('tutGlow')"))
        t = pg.evaluate("JSON.parse(localStorage.getItem('fengshen.tut.v1')||'{}')")
        ck(f'{tag}：四種教學都記住看過（只出現一次）{sorted(t)}', all(t.get(k) for k in ['guard', 'dodge', 'leave', 'food']))
        ck(f'{tag}：沒有 JS 錯誤 {errs[:2]}', not errs)
        c.close()
print(sum(R), '/', len(R))

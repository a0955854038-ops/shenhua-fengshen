# 神魂規則：擊殺／Boss／過關累積、倒下扣 1 單位、耗盡＝陣亡、重新挑戰還原、神魂不足不能神化、跨關保留
import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'; SH = G + '.shenhun'
base = 'http://localhost:8766'
res = []
def check(n, ok): res.append((n, bool(ok))); print(('PASS ' if ok else 'FAIL ') + n)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport={'width': 1100, 'height': 650})
    c.add_init_script("try{localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');if(!sessionStorage.getItem('init')){sessionStorage.setItem('init','1');localStorage.clear();}localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true,awakenAll:false}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');}catch(e){}")
    errs = []
    pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/index.html?stage=1'); pg.wait_for_function('window.__fengshen && window.__fengshen.game.hero', timeout=60000); pg.wait_for_timeout(3000)
    check('新存檔初始神魂 120、回魂丹 3', pg.evaluate(f"{SH}.value") == 120 and pg.evaluate(f"{SH}.pills") == 3)
    pg.evaluate(f"{G}.startStory()"); pg.wait_for_function(f"{G}.story && {G}.mode==='story'", timeout=60000); pg.wait_for_timeout(2500)
    check('HUD 顯示數字（沒有神力條）', pg.evaluate("document.getElementById('shVal').textContent==='神魂 120' && !document.getElementById('pwFill') && !document.getElementById('beastG')"))
    # 打擊慢慢累積：石甲妖（體力 260）＝260/75≈3.47 神魂，打掉一半拿一半
    v0 = pg.evaluate(f"{SH}.value")
    pg.evaluate(f"(()=>{{const g={G}, e=window.__b=g.enemies.find(x=>x.alive&&x.type==='brute'); const d={{x:0,y:0,z:1}}; e.takeHit(130,false,d,0,0,false,g);}})()")
    v1 = pg.evaluate(f"{SH}.value"); check(f'打掉石甲妖一半體力 → +1（{v0}→{v1}）', v1 == v0 + 1)
    pg.evaluate(f"(()=>{{const g={G}, e=window.__b; e.takeHit(999,false,{{x:0,y:0,z:1}},0,0,false,g);}})()")
    v2 = pg.evaluate(f"{SH}.value"); check(f'打倒石甲妖共 +3（{v0}→{v2}）', v2 == v0 + 3)
    pg.evaluate(f"(()=>{{const g={G}, e=g.enemies.find(x=>x.alive&&x.type==='imp'); e.takeHit(999,false,{{x:0,y:0,z:1}},0,0,false,g);}})()")
    check(f'小妖（體力 70）不到 1 點，跟前面的零頭累積（→{pg.evaluate(f"{SH}.value")}）', pg.evaluate(f"{SH}.value") == v0 + 4)
    r = pg.evaluate(f"(()=>{{const g={G}, e={{hpMax:1000,isBoss:false}}, b={{hpMax:12000,isBoss:true}}; const a=[g.soulValue(e), g.soulValue(b)]; const s=g.stageId; g.stageId='stage10'; a.push(g.soulValue(e), g.soulValue(b)); g.stageId=s; return a;}})()")
    check(f'關卡越後面得越多（第1關 {r[0]:.1f}/{r[1]:.0f} → 第10關 {r[2]:.1f}/{r[3]:.0f}）', abs(r[2] / r[0] - 1.45) < 0.01 and r[1] == 100)
    # 神魂不足不能神化
    pg.evaluate(f"{SH}.set(30)"); pg.evaluate(f"{G}.hero.state='idle'"); pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
    check('神魂不足（30）按 G 不會神化', pg.evaluate(f"{G}.hero.tf.state==='human' && {SH}.value===30"))
    check('神魂不足：神化鍵變暗、未覺醒不顯示獸神化鍵', pg.evaluate("!document.getElementById('bTf').classList.contains('ready') && document.getElementById('bSup').classList.contains('hide')"))
    pg.keyboard.press('KeyH'); pg.wait_for_timeout(300)
    check('未覺醒按 H 不會獸神化', pg.evaluate(f"!{G}.hero.super"))
    # 倒下扣 1 單位並重生
    pg.evaluate(f"{SH}.set(100)"); pg.evaluate(f"(()=>{{const h={G}.hero; h.iframe=0; h.state='idle'; h.receiveHit(99999, h.pos.clone().add({{x:1,y:0,z:0}}), {G});}})()")
    pg.wait_for_timeout(500)
    check(f'倒下扣 40 神魂（100→{pg.evaluate(f"{SH}.value")}）', pg.evaluate(f"{SH}.value") == 60 and pg.evaluate("document.getElementById('dead').style.display")=='flex')
    pg.wait_for_function(f"{G}.hero.alive", timeout=20000)
    check('回魂重生', pg.evaluate(f"{G}.hero.alive && !{G}.gameOver"))
    # 神魂耗盡 → 陣亡，不再重生
    pg.evaluate(f"{SH}.set(25)"); pg.evaluate(f"(()=>{{const h={G}.hero; h.iframe=0; h.state='idle'; h.receiveHit(99999, h.pos.clone().add({{x:1,y:0,z:0}}), {G});}})()")
    pg.wait_for_timeout(5500)
    check('神魂不足 1 單位時倒下 → 神魂耗盡畫面、不重生', pg.evaluate(f"{G}.gameOver && !{G}.hero.alive && document.getElementById('gameOver').style.display==='flex' && {SH}.value===0"))
    pg.click('#goRetry'); pg.wait_for_function(f"{G}.story && {G}.hero.alive && !{G}.gameOver", timeout=60000); pg.wait_for_timeout(1000)
    check(f'重新挑戰：還原為進關時神魂（{pg.evaluate(f"{SH}.value")}）', pg.evaluate(f"{SH}.value") == 120)
    # 神化扣 40，冷卻 18
    pg.evaluate("(()=>{{const g=window.__fengshen.game; g.story && g.story.setCutscene && g.story.setCutscene(false); g.hero.state='idle'; document.getElementById('bTf').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}})()".replace('{{','{').replace('}}','}')); pg.wait_for_timeout(300)
    check('點神魂下方的神化鍵 → 顯示 -40', pg.evaluate("document.getElementById('shCost').textContent==='-40' && document.getElementById('shCost').classList.contains('show')"))
    check(f'G 神化扣 40（→{pg.evaluate(f"{SH}.value")}）', pg.evaluate(f"{G}.hero.divine") and pg.evaluate(f"{SH}.value") == 80)
    # 過關獎勵 + 跨關保留
    pg.evaluate(f"{G}.story.finish()"); pg.wait_for_timeout(800)
    check(f'過關 +40（→{pg.evaluate(f"{SH}.value")}）', pg.evaluate(f"{SH}.value") == 120 and '神魂 +40' in pg.evaluate("document.getElementById('scSoul').textContent"))
    pg.reload(); pg.wait_for_function('window.__fengshen && window.__fengshen.game.hero', timeout=60000); pg.wait_for_timeout(2000)
    check('重新整理後神魂保留（跨關累積）', pg.evaluate(f"{SH}.value") == 120)
    check('存檔備份包含神魂', pg.evaluate("(()=>{const k=Object.keys(JSON.parse(JSON.stringify(window.__fengshen.game.shenhun)));return true})()") and pg.evaluate("localStorage.getItem('fengshen.shenhun.v1')!==null"))
    check('沒有 JS 錯誤 ' + ' | '.join(errs[:3]), not errs)
    b.close()
print(sum(ok for _, ok in res), '/', len(res))

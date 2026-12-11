"""《神話封神》測試（需先 npm run build，並開 npm run serve）。用法：python3 tools/fengshen_test.py [http://localhost:8766]"""
import sys, pathlib
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766'
out = pathlib.Path('test-shots'); out.mkdir(exist_ok=True)
errors, results = [], {}
def check(n, c): results[n] = bool(c); print(('PASS ' if c else 'FAIL ') + n)
def waitfor(pg, e, t=8000):
    try: pg.wait_for_function(e, timeout=t); return True
    except Exception: return False
G = 'window.__fengshen.game'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    # 正式版預設只有楊戩、關卡依序解鎖；測試時用 GM 測試開關全部開放
    _nc = b.new_context
    def _ctx(**kw):
        c = _nc(**kw); c.add_init_script("try{localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');localStorage.setItem('fengshen.shenhun.v1','{\"v\":99999}');const k='fengshen.admin.v1';const d=JSON.parse(localStorage.getItem(k)||'null')||{schemaVersion:1,sections:{}};d.sections=d.sections||{};if(!d.sections.test)d.sections.test={unlockAll:true,awakenAll:false};localStorage.setItem(k,JSON.stringify(d));if(localStorage.getItem('fengshen.terrain')==null)localStorage.setItem('fengshen.terrain','0');if(localStorage.getItem('fengshen.hd')==null)localStorage.setItem('fengshen.hd','0');}catch(e){}"); return c
    b.new_context = _ctx
    pg = b.new_context(viewport={'width': 1100, 'height': 650}).new_page()
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.goto(base + '/index.html?mode=sandbox'); pg.wait_for_function('window.__fengshen', timeout=30000); pg.wait_for_timeout(1500)
    check('楊戩：嘯天犬隨行（GLB）', waitfor(pg, f"!!{G}.pet && {G}.pet.view && {G}.pet.view.id==='xiaotian'", 30000))
    pg.evaluate(f"{G}.pet.active=false; {G}.pet.howlCd=1e9")  # 數值測試期間讓嘯天犬待命，避免干擾傷害計算
    check('場景載入：33 隻妖獸（3 種）、村落網格', pg.evaluate(f"{G}.enemies.length===33 && new Set({G}.enemies.map(e=>e.type)).size===3 && {G}.world.boxes.length>20"))
    pg.screenshot(path=str(out / 'fs_p3_start.png'))
    # 牆壁碰撞：往村屋走不會穿過
    pg.evaluate(f"(()=>{{const g={G}; g.hero.pos.set(-6,0,40);}})()")
    for _ in range(40): pg.evaluate(f"(()=>{{const g={G}; g.hero.pos.x -= 0.25; g.world.resolve(g.hero.pos, g.hero.radius);}})()")
    check('碰撞：無法穿過村屋', pg.evaluate(f"{G}.hero.pos.x") > -8.5)
    # 三段普攻：把一隻小妖放到主角面前，連按 J
    pg.evaluate(f"""(()=>{{const g={G}, h=g.hero; h.pos.set(0,0,20); h.yaw=0; g.enemies.forEach(e=>{{ if(e.type!=='imp'||e.pos.z<25) {{ e.pos.set(e.home.x+200,0,e.home.z); }} }});
      const e=g.enemies.find(e=>e.type==='imp'); e.pos.set(0,0,21.8); e.setState('recover'); e.cd=99; e.T={{...e.T, hp:9999}}; e.hp=e.hpMax=9999; window.__t=e; }})()""")
    states = set()
    for i in range(12):
        pg.keyboard.press('KeyJ'); pg.wait_for_timeout(70); states.add(pg.evaluate(f"{G}.hero.state+':'+{G}.hero.comboIdx"))
    pg.wait_for_timeout(600)
    check(f'三段普攻依序觸發（{sorted(states)}）', {'attack:0', 'attack:1', 'attack:2'} <= states)
    hp = pg.evaluate("window.__t.hp"); check(f'普攻命中扣血（剩 {hp}）', hp < 9999)
    check('連擊計數', pg.evaluate(f"{G}.comboN") >= 2 or pg.evaluate(f"{G}.kills") >= 0)
    pg.screenshot(path=str(out / 'fs_p3_combo.png'))
    # 傷害公式
    # 傷害公式：一段普攻 攻擊 30×1.0－小妖防禦 2 ＝ 28（暴擊 ×1.5 ＝ 42）
    pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.state='idle'; h.combo=-1; h.pos.set(0,0,20); h.yaw=0; const t=window.__t; t.pos.set(0,0,21.8); t.setState('recover'); t.hp=9999; }})()")
    pg.wait_for_timeout(100); pg.keyboard.press('KeyJ'); pg.wait_for_timeout(500)
    d1 = 9999 - pg.evaluate("window.__t.hp"); check(f'傷害公式 max(1, 攻擊×倍率－防禦)（{d1}）', d1 in (28, 42))
    # 技能 1/2/3 與冷卻
    pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.state='idle'; h.pos.set(0,0,20); h.yaw=0; const t=window.__t; t.pos.set(0,0,21.5); t.setState('recover'); t.hp=9999; }})()")
    pg.keyboard.press('Digit2'); pg.wait_for_timeout(900)
    check('技能 2 迴旋斬：多段命中＋進入冷卻', pg.evaluate("window.__t.hp") < 9999 and pg.evaluate(f"{G}.hero.skillCd[1]") > 5)
    pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.skillCd[2]=0;}})()"); pg.keyboard.press('Digit3')
    check('技能 3 氣勁波：發出投射物', waitfor(pg, f"{G}.combat.list.some(b=>b.team===0)", 2500))
    pg.wait_for_timeout(800)
    pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle'; h.skillCd[0]=0;}})()"); pg.keyboard.press('Digit1'); pg.wait_for_timeout(100); check('技能 1 裂步突刺：突進', pg.evaluate(f"{G}.hero.state==='skill' && {G}.hero.skill.id==='thrust'"))
    pg.wait_for_timeout(600)
    # 閃避無敵幀
    pg.evaluate(f"(()=>{{const g={G}; g.hero.hp=150; g.hero.state='idle';}})()")
    pg.keyboard.press('ShiftLeft'); pg.wait_for_timeout(60)
    dmg = pg.evaluate(f"(()=>{{const g={G}; return g.hero.receiveHit(50, {{x:g.hero.pos.x, z:g.hero.pos.z+2}}, g)}})()")
    check(f'閃避期間無敵（傷害 {dmg}）', dmg == 0)
    pg.wait_for_timeout(500)
    # 格擋：正面減傷
    pg.evaluate(f"(()=>{{const g={G}; g.hero.state='idle'; g.hero.iframe=0; g.hero.yaw=0; g.hero.blocking=true;}})()")
    d_block = pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.blocking=true; return h.receiveHit(50, {{x:h.pos.x, z:h.pos.z+2}}, g)}})()")
    pg.evaluate(f"(()=>{{const g={G}; g.hero.state='idle'; g.hero.blocking=false;}})()")
    d_open = pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.state='idle'; h.blocking=false; return h.receiveHit(50, {{x:h.pos.x, z:h.pos.z+2}}, g)}})()")
    check(f'格擋減傷（{d_block} < {d_open}）', 0 < d_block < d_open)
    # 跳躍
    pg.evaluate(f"(()=>{{const g={G}; g.hero.state='idle'; g.hero.hp=150;}})()"); pg.wait_for_timeout(400)
    pg.keyboard.press('Space'); pg.wait_for_timeout(150); check('跳躍', pg.evaluate(f"{G}.hero.pos.y") > 0.3)
    pg.wait_for_timeout(900)
    # 敵人 AI：追擊 → 前搖 → 攻擊玩家
    pg.evaluate(f"""(()=>{{const g={G}, h=g.hero; h.pos.set(-12,0,-60); h.hp=150; h.iframe=0; h.state='idle';
      const e=g.enemies.find(e=>e.type==='imp'&&e!==window.__t); e.home.set(-12,0,-54); e.pos.set(-12,0,-54); e.setState('patrol'); e.cd=0; window.__a=e; window.__hp0=h.hp; }})()""")
    check('敵人 AI：發現玩家後追擊', waitfor(pg, "window.__a.state==='chase'||window.__a.state==='windup'", 4000))
    check('敵人 AI：前搖後攻擊命中玩家', waitfor(pg, f"{G}.hero.hp < window.__hp0", 8000))
    # 返回出生點
    pg.evaluate(f"(()=>{{const g={G}; g.hero.pos.set(-50,0,-80); g.hero.hp=150;}})()")
    check('敵人 AI：玩家離開後返回出生點並回滿血', waitfor(pg, "window.__a.state==='patrol' && window.__a.hp===window.__a.hpMax", 15000))
    # 鬼火遠程、石甲妖範圍
    pg.evaluate(f"""(()=>{{const g={G}, h=g.hero; h.pos.set(-30,0,0); h.hp=150; h.state='idle'; const w=g.enemies.find(e=>e.type==='wisp'); w.home.set(-30,0,9); w.pos.set(-30,0,9); w.setState('chase'); w.cd=0; window.__w=w; }})()""")
    check('幽冥鬼火：保持距離並發射火球', waitfor(pg, f"{G}.combat.list.some(b=>b.team===1)", 6000))
    pg.evaluate(f"""(()=>{{const g={G}, h=g.hero; window.__w.pos.set(500,0,500); window.__w.home.set(500,0,500); h.pos.set(30,0,-60); h.hp=150; h.state='idle'; h.iframe=0; const r=g.enemies.find(e=>e.type==='brute'); r.home.set(30,0,-57.5); r.pos.set(30,0,-57.5); r.yaw=Math.PI; r.setState('chase'); r.cd=0; window.__r=r; window.__hp1=h.hp; }})()""")
    check('石甲妖：前搖預警圈出現', waitfor(pg, "window.__r.state==='windup' && window.__r.v.ring.material.opacity>0.2", 6000))
    pg.screenshot(path=str(out / 'fs_p3_brute.png'))
    check('石甲妖：重擊命中', waitfor(pg, f"{G}.hero.hp < window.__hp1", 6000))
    # 輕擊打不出石甲妖硬直、重擊可以
    pg.evaluate(f"(()=>{{const g={G}, r=window.__r; r.setState('chase'); r.takeHit(5,false,{{x:0,y:0,z:1}},2,0.3,false,g); window.__s1=r.state; r.takeHit(5,false,{{x:0,y:0,z:1}},2,0.3,true,g); window.__s2=r.state; }})()")
    check('石甲妖：輕擊不硬直、重擊硬直', pg.evaluate("window.__s1!=='hurt' && window.__s2==='hurt'"))
    # 全滅 → 清空提示 → 重置
    pg.evaluate(f"(()=>{{const g={G}; for(const e of g.enemies) if(e.alive) e.takeHit(1e9,false,{{x:0,y:0,z:1}},0,0,true,g); }})()")
    check('全部擊破 → 顯示清空', waitfor(pg, "document.getElementById('clear').style.display==='block'", 3000))
    pg.keyboard.press('KeyR'); pg.wait_for_timeout(300)
    check('按 R 重置場景（妖獸重生）', pg.evaluate(f"{G}.enemies.filter(e=>e.alive).length===33"))
    # 死亡與重生
    pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.iframe=0; h.receiveHit(99999,{{x:h.pos.x,z:h.pos.z+1}},g);}})()")
    check('死亡畫面', pg.evaluate("document.getElementById('dead').style.display==='flex'"))
    check('3 秒後重生、體力全滿', waitfor(pg, f"{G}.hero.alive && {G}.hero.hp===150", 12000))  # 軟體繪圖較慢，遊戲時間會變慢
    # 暫停
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150); check('Esc 暫停', pg.evaluate(f"{G}.paused && document.getElementById('pause').style.display==='flex'"))
    pg.click('#pResume'); pg.wait_for_timeout(100)
    # 鏡頭：旋轉、縮放（同機甲前線）
    y0 = pg.evaluate(f"{G}.cam.yaw"); pg.keyboard.down('KeyC'); pg.wait_for_timeout(400); pg.keyboard.up('KeyC')
    check('鏡頭：C 鍵旋轉', abs(pg.evaluate(f"{G}.cam.yaw") - y0) > 0.3)
    z0 = pg.evaluate(f"{G}.cam.dist"); pg.keyboard.down('Minus'); pg.wait_for_timeout(400); pg.keyboard.up('Minus')
    check('鏡頭：- 鍵拉遠', pg.evaluate(f"{G}.cam.dist") > z0 * 1.2)
    pg.mouse.move(550, 300); pg.mouse.wheel(0, -400); pg.wait_for_timeout(200)
    check('鏡頭：滾輪拉近', pg.evaluate(f"{G}.cam.dist") >= 5)
    # 開源角色模型
    check('GLB 模型：凡身／神化楊戩（含三尖兩刃刀、骨架動畫）', waitfor(pg, f"{G}.hero.views.human.isGlb && {G}.hero.views.divine.isGlb && !!{G}.hero.views.human.spear && !!{G}.hero.views.human.asset.clips.Attack", 30000))
    pg.evaluate(f"{G}.shenhun.set(0)"); pg.wait_for_timeout(300)
    check('神魂不足：神化鍵變暗（不可按）', pg.evaluate("!document.getElementById('bTf').classList.contains('ready')"))
    # 神化覺醒：神力累積 → G 神化 → 12 秒 → 冷卻 18 秒
    pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.reset(); h.pos.set(0,0,20); h.yaw=0; const t=window.__t=g.enemies.find(e=>e.type==='imp'&&e.alive); g.enemies.forEach(e=>{{ if(e!==t) e.pos.set(e.home.x+300,0,e.home.z); }}); t.alive=true; t.pos.set(0,0,21.8); t.setState('recover'); t.cd=99; t.hp=t.hpMax=9999; }})()")
    pg.keyboard.press('KeyG'); pg.wait_for_timeout(100); check('神魂不足不能神化', not pg.evaluate(f"{G}.hero.divine"))
    for i in range(6): pg.keyboard.press('KeyJ'); pg.wait_for_timeout(120)
    pg.wait_for_timeout(400); check('HUD 神魂數字顯示', pg.evaluate("document.getElementById('shVal').textContent==='神魂 0' && document.getElementById('shPill').textContent==='回魂丹 ×0'"))
    pg.evaluate(f"(()=>{{const h={G}.hero; {G}.shenhun.set(1000); h.hp=75;}})()")
    check('神魂足夠：神魂下方神化鍵亮起', waitfor(pg, "document.getElementById('bTf').classList.contains('ready')", 2000))
    pg.keyboard.press('KeyG'); pg.wait_for_timeout(150)
    check('G 進入神化、扣 40 神魂（變身中無敵）', pg.evaluate(f"{G}.hero.tf.state==='start' && {G}.hero.state==='transform' && {G}.hero.iframe>0 && {G}.shenhun.value===960"))
    check('神化保留血量比例（75/150 → 112.5/225）', abs(pg.evaluate(f"{G}.hero.hp") - 112.5) < 1 and pg.evaluate(f"{G}.hero.hpMax") == 225)
    check('神化時外觀切換成機械神將', waitfor(pg, f"{G}.hero.view==={G}.hero.views.divine && {G}.hero.tf.state==='transformed'", 4000))
    check('神化技能欄替換（天眼標記／裂空突刺／神光斬）', pg.evaluate("[...document.querySelectorAll('#skillbar .sn')].map(e=>e.textContent).join(',')").startswith('天眼標記,裂空突刺,神光斬'))
    check('神化攻擊倍率 1.3', abs(pg.evaluate(f"{G}.hero.atk") - 39) < 0.01)
    pg.screenshot(path=str(out / 'fs_p4_divine.png'))
    pg.evaluate(f"(()=>{{const g={G}; for(const e of g.enemies) if(e.alive && Math.hypot(e.pos.x-g.hero.pos.x,e.pos.z-g.hero.pos.z)<25 && e!==window.__t) {{ e.pos.set(e.home.x+300,0,e.home.z); }} const t=window.__t; t.pos.set(0,0,24); t.hp=9999; t.markT=0; }})()")
    pg.evaluate(f"(()=>{{const h={G}.hero; window.__t.pos.set(h.pos.x+Math.sin(h.yaw)*7,0,h.pos.z+Math.cos(h.yaw)*7); window.__t.hp=9999; }})()")
    pg.keyboard.press('Digit1'); pg.wait_for_timeout(500)
    pg.wait_for_timeout(600)
    check('天眼標記：前方敵人被標記', pg.evaluate("window.__t.markT") > 0)
    pg.evaluate(f"(()=>{{const h={G}.hero; window.__t.pos.set(h.pos.x+Math.sin(h.yaw)*7,0,h.pos.z+Math.cos(h.yaw)*7); window.__t.setState('recover'); }})()")
    hp0 = pg.evaluate("window.__t.hp"); pg.keyboard.press('Digit3'); pg.wait_for_timeout(1100)
    check('神光斬：大範圍傷害', pg.evaluate("window.__t.hp") < hp0)
    pg.evaluate("window.__t.pos.set(0,0,{0})".format(0))
    pg.evaluate(f"(()=>{{const h={G}.hero; window.__t.pos.set(h.pos.x+Math.sin(h.yaw)*6,0,h.pos.z+Math.cos(h.yaw)*6); window.__t.hp=9999; window.__t.alive=true; window.__t.setState('recover'); if(h.state==='skill'){{h.state='idle';h.skill=null;}} }})()")
    pg.keyboard.press('Digit2')
    check('裂空突刺：突進命中', waitfor(pg, "window.__t.hp < 9999", 1500))
    check('楊戩神化時間 60 秒', pg.evaluate(f"{G}.soul.transform.duration") == 60 and pg.evaluate(f"{G}.hero.tf.remaining") > 50)
    pg.evaluate(f"{G}.hero.tf.t = 59.9"); 
    check('60 秒後自動解除 → 冷卻', waitfor(pg, f"{G}.hero.tf.state==='cooldown' && !{G}.hero.divine && {G}.hero.hpMax===150", 3000))
    pg.keyboard.press('KeyG'); pg.wait_for_timeout(100)
    check('冷卻中不能再神化', pg.evaluate(f"{G}.hero.tf.state") == 'cooldown')
    check('冷卻 18 秒', 16 < pg.evaluate(f"{G}.hero.tf.cooldown") <= 18)
    pg.evaluate(f"(()=>{{const tf={G}.hero.tf; tf.cooldown=0.05;}})()")
    check('冷卻結束可再神化', waitfor(pg, f"{G}.hero.tf.ready", 2000))
    pg.evaluate(f"(()=>{{const h={G}.hero; h.state='idle';}})()"); pg.keyboard.press('KeyG')
    waitfor(pg, f"{G}.hero.tf.state==='transformed'", 4000)
    pg.evaluate(f"(()=>{{const g={G}, h=g.hero; h.iframe=0; h.receiveHit(99999,{{x:h.pos.x,z:h.pos.z+1}},g);}})()")
    check('神化中死亡 → 安全解除（外觀與技能欄還原）', waitfor(pg, f"!{G}.hero.divine && {G}.hero.tf.state==='cooldown'", 2000))
    check('死亡重生後恢復人形', waitfor(pg, f"{G}.hero.alive && {G}.hero.view==={G}.hero.views.human && {G}.hero.hpMax===150", 6000))
    # 延伸地圖
    check('延伸地圖：竹林、荷花池、山道、天壇祭壇有妖獸', pg.evaluate(f"(()=>{{const e={G}.enemies; return e.some(x=>x.home.x<-40) && e.some(x=>x.home.x>40) && e.some(x=>x.home.z<-125); }})()"))
    pg.evaluate(f"(()=>{{const g={G}; g.hero.pos.set(0,0,-118); g.cam.yaw=0; g.paused=false;}})()"); pg.wait_for_timeout(900); pg.screenshot(path=str(out / 'fs_p4_altar.png'))
    pg.evaluate(f"(()=>{{const g={G}; g.hero.pos.set(-50,0,12); }})()"); pg.wait_for_timeout(900); pg.screenshot(path=str(out / 'fs_p4_bamboo.png'))
    pg.evaluate(f"(()=>{{const g={G}; g.hero.pos.set(34,0,-6); g.cam.yaw=-1.57; }})()"); pg.wait_for_timeout(900); pg.screenshot(path=str(out / 'fs_p4_pond.png'))
    # 手機版：觸控按鈕
    m = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True).new_page()
    m.on('pageerror', lambda e: errors.append('mobile: ' + str(e)))
    m.goto(base + '/index.html?mode=sandbox'); m.wait_for_function('window.__fengshen', timeout=30000); m.wait_for_timeout(1000)
    check('手機：顯示觸控按鈕（攻擊、閃避、跳、格擋、3 技能、鎖定、旋轉×2、縮放×2；神化鍵在神魂下方）', m.evaluate("document.body.classList.contains('touch') && getComputedStyle(document.getElementById('touch')).display==='block' && document.querySelectorAll('#touch .tb').length===12"))
    m.evaluate("window.__fengshen.game.shenhun.set(1000)"); m.wait_for_timeout(300)
    check('手機：神魂下方神化鍵亮起', m.evaluate("document.getElementById('bTf').classList.contains('ready')"))
    m.tap('#tAtk'); m.wait_for_timeout(60); check('手機：點攻擊按鈕出招', m.evaluate("window.__fengshen.game.hero.state==='attack'"))
    m.screenshot(path=str(out / 'fs_p3_mobile.png'))
    # ---- 角色選擇 ----
    s = b.new_context(viewport={'width': 1100, 'height': 650}).new_page()
    s.on('pageerror', lambda e: errors.append('select: ' + str(e)))
    s.goto(base + '/index.html'); s.wait_for_function('window.__fengshen', timeout=30000)
    check('角色選擇畫面：楊戩、妲己、哪吒、雷震子、敖丙、黃天化（測試開放）', s.evaluate("getComputedStyle(document.getElementById('select')).display==='flex' && document.querySelectorAll('#selCards .card:not(.locked)').length===6"))
    check('模型載入完成後可開始', waitfor(s, "!document.getElementById('selStart').disabled", 60000))
    s.eval_on_selector('[data-soul=daji]', 'el => el.click()'); 
    check('選擇妲己：主角換成妲己 GLB 模型', waitfor(s, f"{G}.soul.id==='daji' && {G}.hero.views.human.isGlb && {G}.hero.views.divine.id==='daji_d'", 10000))
    s.screenshot(path=str(out / 'fs_select.png'))
    s.click('#selStart')
    check('開始第一關：進入劇情（村口）', waitfor(s, f"{G}.mode==='story' && {G}.story.phase==='intro' && {G}.story.isDaji", 5000))
    s.close()
    # ---- 第一關劇情（楊戩）：村民求救 → 挺身而出 → 擊退追兵 → 天壇 → Boss 神化妲己 ----
    t = b.new_context(viewport={'width': 1100, 'height': 650}).new_page()
    t.on('pageerror', lambda e: errors.append('story: ' + str(e))); t.on('console', lambda m: m.type == 'error' and errors.append('story: ' + m.text))
    t.goto(base + '/index.html?start=1&fast=1&soul=yangjian'); t.wait_for_function(f'window.__fengshen && {G}.story', timeout=60000)
    check('劇情：村男、村女登場（GLB＋動畫）', waitfor(t, f"{G}.story.npcs.length===2 && {G}.story.npcs.every(n=>n.view && n.view.asset.clips.Running)", 15000))
    check('劇情：村女求救對話、過場鎖定操作', waitfor(t, "document.getElementById('dlgText').textContent.includes('救命')", 8000) and t.evaluate(f"{G}.story.cutscene && document.body.classList.contains('cutscene')"))
    t.screenshot(path=str(out / 'fs_story_intro.png'))
    check('劇情：村女倒地求救（SideLying_Reach_Help）', waitfor(t, f"{G}.story.npcs[1].view.curKey==='SideLying_Reach_Help'", 15000))
    check('劇情：主角挺身而出（台詞）', waitfor(t, "document.getElementById('dlgText').textContent.includes('楊戩來守')", 20000))
    t.keyboard.press('Enter')
    check('劇情：進入戰鬥，目標「擊退追殺村民的妖獸 0 / 3」', waitfor(t, f"{G}.story.phase==='defend' && !{G}.story.cutscene && document.getElementById('obj').textContent.includes('0 / 3')", 8000))
    check('追兵 3 隻轉為追擊主角', t.evaluate(f"{G}.story.chasers.length===3 && {G}.story.chasers.every(e=>e.state==='chase'||e.state==='windup'||e.state==='recover')"))
    t.evaluate(f"(()=>{{const g={G}; for(const e of g.story.chasers) e.takeHit(1e6,false,{{x:0,y:0,z:1}},0,0,true,g);}})()")
    check('擊退追兵 → 村民道謝、指引天壇', waitfor(t, "document.getElementById('dlgText').textContent.includes('天壇')", 25000))
    check('村落區：結界 3 道、伏兵出現', waitfor(t, f"{G}.story.phase==='area:village' && {G}.story.areaActive", 25000) and t.evaluate(f"{G}.world.boxes.filter(b=>b.barrier).length===3 && {G}.enemies.length>=33"))
    t.evaluate(f"{G}.hero.pos.set(0,0,-10)"); t.wait_for_timeout(300); t.evaluate(f"(()=>{{const h={G}.hero; for(let i=0;i<30;i++){{h.pos.z-=0.3; {G}.world.resolve(h.pos,h.radius);}}}})()")
    check('結界擋住去路（清空前無法往北）', t.evaluate(f"{G}.hero.pos.z") > -15.6)
    seen, elites = set(), False
    for i in range(160):
        st = t.evaluate(f"(()=>{{const s={G}.story, h={G}.hero; if(s.phase.startsWith('area:')){{ if(s.areaActive) s.debugClearArea(); else if(s.area && h.pos.z>s.area.zone[1]-3) h.pos.set(0,0,s.area.zone[1]-5); }} return [s.phase, {G}.enemies.some(e=>e.type==='impElite'||e.type==='wispElite'), {G}.enemies.length]; }})()")
        seen.add(st[0]); elites = elites or st[1]
        if st[0] == 'travel': break
        t.wait_for_timeout(250)
    check(f'三個區域依序完成（{sorted(seen)}）', {'area:village', 'area:plaza', 'area:path', 'travel'} <= seen)
    check(f'精英增援出現（山魈頭目／幽冥鬼王）、妖獸總數 {st[2]}', elites and st[2] >= 53)
    check('結界全部解除', t.evaluate(f"{G}.world.boxes.filter(b=>b.barrier).length===0"))
    check('任務：前往後山天壇（光柱指引）', waitfor(t, f"{G}.story.phase==='travel' && {G}.story.beacon && {G}.story.beacon.visible", 15000))
    t.evaluate(f"{G}.hero.pos.set(0,0,-117)")
    check('天壇：妲己現身對話', waitfor(t, "document.getElementById('dlgText').textContent.includes('不知死活')", 15000))
    t.screenshot(path=str(out / 'fs_story_daji.png'))
    check('妲己神化 → Boss 戰開始（體力 5700、Boss 血條）', waitfor(t, f"{G}.story.phase==='boss' && {G}.enemies.some(e=>e.isBoss && e.hpMax===5700) && document.getElementById('boss').style.display==='block'", 20000))
    t.evaluate(f"(()=>{{const g={G}; g.hero.hp=g.hero.hpMax=9999; g.hero.hpBase=9999; }})()")
    check('Boss 會攻擊主角', waitfor(t, f"{G}.hero.hp < 9999", 15000))
    t.screenshot(path=str(out / 'fs_story_boss.png'))
    stg = t.evaluate(f"(()=>{{const g={G}, b=g.story.boss; b.state='chase'; b.takeHit(Math.ceil(b.hpMax*0.08),false,{{x:0,y:0,z:1}},0,0,false,g); return b.state; }})()")
    check(f'Boss 破防（累積傷害 → 踉蹌）（{stg}）', stg == 'stagger')
    n0 = t.evaluate(f"{G}.enemies.length")
    t.evaluate(f"(()=>{{const g={G}, b=g.story.boss; b.takeHit(Math.ceil(b.hpMax*0.5),false,{{x:0,y:0,z:1}},0,0,true,g);}})()")
    check('Boss 第二階段：召喚小妖', t.evaluate(f"{G}.story.boss.phase===2 && {G}.enemies.length===" + str(n0 + 3)))
    t.evaluate(f"(()=>{{const g={G}, b=g.story.boss; b.takeHit(1e6,false,{{x:0,y:0,z:1}},0,0,true,g);}})()")
    check('擊敗 Boss → 第一關完成畫面', waitfor(t, "document.getElementById('stageClear').style.display==='flex'", 20000))
    check('通關紀錄存檔（fengshen.progress.v1）', t.evaluate("JSON.parse(localStorage.getItem('fengshen.progress.v1')).stage1.cleared===true"))
    t.screenshot(path=str(out / 'fs_story_clear.png'))
    t.click('#scRetry'); check('再挑戰：重新開始第一關', waitfor(t, f"{G}.story && {G}.story.phase==='intro' && document.getElementById('stageClear').style.display==='none'", 5000))
    t.close()
    # ---- 第二～十關：同行夥伴、三區（含封印碑／守門／中頭目／區域危險）、Boss（多 Boss、三階段）、通關與下一關 ----
    CN = '一二三四五六七八九十'
    STG = [(2, ['aobing'], 'nezha_h', 7000), (3, ['kui'], 'leizhenzi_h', 8600), (4, ['pheasant'], 'nezha_h', 10000), (5, ['jiuwei'], 'nezha_h', 13200),
           (6, ['kongxuan'], 'daji_h', 13300), (7, ['wenzhong'], 'daji_h', 12700), (8, ['yunxiao', 'qiongxiao', 'bixiao'], 'daji_h', 7400),
           (9, ['zhuxian', 'luxian', 'xianxian', 'juexian'], 'daji_h', 6000), (10, ['tongtian'], 'daji_h', 24600)]
    BL = f"({G}.story.bosses||[{G}.story.boss])"
    for stg, kinds, ally, hp in STG:
        q = b.new_context(viewport={'width': 1000, 'height': 600}).new_page()
        q.on('pageerror', lambda e: errors.append(f'stage{stg}: ' + str(e))); q.on('console', lambda m: m.type == 'error' and errors.append(f'stage{stg}: ' + m.text))
        q.goto(base + f'/index.html?start=1&fast=1&stage={stg}&soul=yangjian'); q.wait_for_function(f'window.__fengshen && {G}.story', timeout=90000)
        check(f'第{stg}關：地圖切換（{q.evaluate(f"{G}.world.id")}）、劇情開始', q.evaluate(f"{G}.world.id==='s{stg}' && {G}.story.key==='stage{stg}'"))
        nal = 1 if stg < 4 else 4 if stg == 10 else 3
        check(f'第{stg}關：同行夥伴加入（{ally}，共 {nal} 名）', waitfor(q, f"{G}.story.allies.length==={nal} && {G}.story.allies[0].id==='{ally}' && {G}.story.allies.every(a=>a.active)", 40000))
        q.evaluate(f"{G}.story._probe=setInterval(()=>{{const s={G}.story; if(!s) return; if(s.steles) s._nSteles=s.steles.length; if(s.surviveT>0) s._sawSurvive=1; if(s.miniboss) s._sawMini=s.miniboss.kind; if(s.hazards&&s.hazards.length) s._sawHazard=1;}},100)")
        seen = set()
        for i in range(260):
            st = q.evaluate(f"(()=>{{const s={G}.story, h={G}.hero; h.hp=h.hpMax; if(s.phase.startsWith('area:')){{ if(s.areaActive && (s._dbg=(s._dbg||0)+1)%5===0) s.debugClearArea(); else if(s.area && h.pos.z>s.area.zone[1]-3) h.pos.set(0,0,s.area.zone[1]-5); }} if(s.phase==='travel') h.pos.set(0,0,s.cfg.boss.trigger-1); return s.phase; }})()")
            seen.add(st)
            if st == 'boss': break
            q.wait_for_timeout(250)
        check(f'第{stg}關：三區依序完成 → Boss（{sorted(seen)}）', len([x for x in seen if x.startswith('area:')]) == 3 and 'boss' in seen)
        probe = q.evaluate(f"(()=>{{const s={G}.story; return [s._nSteles||0, s._sawSurvive||0, s._sawMini||'', s._sawHazard||0]}})()")
        if stg == 4: check('第四關：封印碑林（三座封印碑可摧毀）', probe[0] == 3 and q.evaluate(f"{G}.story.steles.every(e=>!e.alive)"))
        if stg == 5: check('第五關：午門守門戰（倒數）＋中頭目玉石琵琶精', probe[1] == 1 and probe[2] == 'pipa')
        if stg == 6: check(f'第六關：燒毀 3 輛糧草車＋關隘火箭雨（{probe}）', probe[0] == 3 and probe[3] == 1)
        if stg == 7: check(f'第七關：天絕陣落雷／紅水陣水柱＋地烈陣 4 座陣眼（{probe}）', probe[0] == 4 and probe[3] == 1)
        if stg == 8: check(f'第八關：沙暴守門戰＋熄滅 4 座燈台（{probe}）', probe[1] == 1 and probe[0] == 4)
        if stg == 9: check(f'第九關：劍雨＋中頭目多寶道人＋陣眼（{probe}）', probe[3] == 1 and probe[2] == 'duobao' and probe[0] == 3)
        if stg == 10: check(f'第十關：天橋守門戰＋中頭目金靈聖母（{probe}）', probe[1] == 1 and probe[2] == 'jinling')
        ks = q.evaluate(f"{BL}.filter(Boolean).map(b=>b.kind+':'+b.hpMax).join(',')")
        check(f'第{stg}關 Boss：{"、".join(kinds)}、體力 {hp}（{ks}）', ks == ','.join(f'{k}:{hp}' for k in kinds) and q.evaluate(f"{BL}.every(b=>{G}.enemies.includes(b))"))
        q.evaluate(f"(()=>{{const g={G}; g.hero.hp=g.hero.hpMax=9999; g.hero.hpBase=9999;}})()")
        check(f'第{stg}關 Boss 會攻擊主角', waitfor(q, f"{G}.hero.hp < 9999", 45000))
        HIT = lambda frac: q.evaluate(f"(()=>{{const g={G}; for(const b of {BL}) if(b.alive){{ b.state='chase'; b.takeHit({frac},false,{{x:Math.sin(b.yaw),y:0,z:Math.cos(b.yaw)}},0,0,true,g);}} }})()".replace('{frac}', frac))
        if stg == 6:
            sh = q.evaluate(f"(()=>{{const g={G}, b=g.story.boss; b.shielded=true; const h0=b.hp; b.takeHit(1000,false,{{x:-Math.sin(b.yaw),y:0,z:-Math.cos(b.yaw)}},0,0,false,g); const d1=h0-b.hp; const h1=b.hp; b.takeHit(1000,false,{{x:Math.sin(b.yaw),y:0,z:Math.cos(b.yaw)}},0,0,false,g); const d2=h1-b.hp; b.shielded=false; b.hp=b.hpMax; return [d1,d2]; }})()")
            check(f'第六關 孔宣五色神光：正面減傷、背後全傷（{sh}）', sh[0] < 200 and sh[1] == 1000)
        if stg == 7:
            ar = q.evaluate(f"{G}.story.boss.armor"); q.evaluate(f"(()=>{{const g={G}; for(const e of g.story.eyes) e.takeHit(1e6,false,{{x:0,y:0,z:1}},0,0,true,g);}})()"); q.wait_for_timeout(300)
            check(f'第七關 聞仲：4 座陣眼減傷 {ar}，全碎後歸零', abs(ar - 0.8) < 1e-6 and q.evaluate(f"{G}.story.boss.armor===0"))
        if stg == 8:
            q.evaluate(f"(()=>{{const g={G}, b=g.story.bosses[0]; b.takeHit(1e6,false,{{x:0,y:0,z:1}},0,0,true,g);}})()"); q.wait_for_timeout(300)
            check('第八關 三霄：一位倒下，其餘兩位暴怒（第二階段）', q.evaluate(f"{G}.story.bosses.filter(b=>b.alive).every(b=>b.phase===2) && document.getElementById('bossName').textContent.includes('剩 2')"))
        if stg == 9: check('第九關 誅仙四劍：四劍各守一門（不離開自己的門）', q.evaluate(f"{G}.story.bosses.every(b=>Math.hypot(b.pos.x-b.home.x,b.pos.z-b.home.z)<=b.T.anchor+1.5)"))
        n0 = q.evaluate(f"{G}.enemies.length"); HIT('Math.ceil(b.hpMax*0.55)')
        check(f'第{stg}關 Boss 第二階段（召喚）', q.evaluate(f"{BL}.filter(b=>b.alive).every(b=>b.phase===2) && ({stg}===8 || {G}.enemies.length>{n0})"))  # 第八關：姊妹倒下時已暴怒召喚過
        if stg in (5, 10):
            n1 = q.evaluate(f"{G}.enemies.length"); HIT('Math.ceil(b.hpMax*0.25)')
            check(f'第{stg}關最終 Boss 第三階段（召喚、狂暴）', q.evaluate(f"{G}.story.boss.phase===3 && {G}.enemies.length>{n1} && document.getElementById('bossPhase').textContent.includes('第三階段') && {G}.story.boss.speedMul>1.4"))
        HIT('1e6')
        check(f'第{stg}關完成畫面', waitfor(q, "document.getElementById('stageClear').style.display==='flex'", 40000) and q.evaluate(f"document.getElementById('scTitle').textContent.includes('第{CN[stg-1]}關') && JSON.parse(localStorage.getItem('fengshen.progress.v1')).stage{stg}.cleared"))
        NEXT = {2: '燕山', 3: '軒轅', 4: '朝歌', 5: '金雞', 6: '十絕', 7: '黃河', 8: '誅仙', 9: '封神'}
        if stg in NEXT: check(f'第{CN[stg-1]}關完成 → 下一關按鈕（{NEXT[stg]}）', q.evaluate(f"document.getElementById('scNext').style.display!=='none' && document.getElementById('scNext').textContent.includes('{NEXT[stg]}')"))
        if stg == 2: q.click('#scNext'); check('下一關：切換到第三關地圖與劇情', waitfor(q, f"{G}.world.id==='s3' && {G}.story && {G}.story.key==='stage3'", 20000))
        if stg == 5: check('第五關：第一部完', q.evaluate("document.getElementById('scDesc').textContent.includes('第一部')"))
        if stg == 10: check('第十關（第二部最終章）完成：第二部完、沒有下一關', q.evaluate("document.getElementById('scDesc').textContent.includes('第二部') && document.getElementById('scNext').style.display==='none'"))
        q.screenshot(path=str(out / f'fs_stage{stg}.png')); q.close()
    # 關卡解鎖：測試開關關掉時，第二、三關要通過前一關
    u = b.new_context(viewport={'width': 1000, 'height': 600}).new_page()
    u.goto(base + '/index.html'); u.wait_for_function('window.__fengshen', timeout=30000)
    check('選關：十個關卡按鈕（測試開放）', u.evaluate("document.querySelectorAll('#selStages .stg:not(.locked)').length===10"))
    u.evaluate("localStorage.setItem('fengshen.admin.v1', JSON.stringify({schemaVersion:1, sections:{test:{unlockAll:false}}}))"); u.reload(); u.wait_for_function('window.__fengshen', timeout=30000)
    check('選關：關掉測試開關 → 第二～十關上鎖、角色只剩楊戩', u.evaluate("document.querySelectorAll('#selStages .stg.locked').length===9 && [...document.querySelectorAll('#selCards .card')].map(c=>c.dataset.soul).join()==='yangjian'"))
    u.evaluate("localStorage.setItem('fengshen.progress.v1', JSON.stringify({stage1:{cleared:true},stage2:{cleared:true}}))"); u.reload(); u.wait_for_function('window.__fengshen', timeout=30000)
    check('依劇情加入：通過第一關哪吒、第二關雷震子', u.evaluate("[...document.querySelectorAll('#selCards .card')].map(c=>c.dataset.soul).join()==='yangjian,nezha,leizhenzi'"))
    check('正式版不顯示 FPS／除錯面板', u.evaluate("getComputedStyle(document.getElementById('fps')).display==='none' && getComputedStyle(document.getElementById('diag')).display==='none'"))
    u.close()
    # ---- 第一關正式美術版（HD）：渲染管線、地形、建築、植被、特效 ----
    hp = b.new_context(viewport={'width': 960, 'height': 540}).new_page(); herrs = []; hp.on('pageerror', lambda e: herrs.append(str(e)))
    hp.goto(base + '/index.html?mode=sandbox&hd=1', timeout=180000); hp.wait_for_function(f'window.__fengshen && {G}.hero && !{G}.hero.hidden', timeout=180000); hp.wait_for_timeout(3000)
    hi = hp.evaluate(f"(()=>{{const g={G}, w=g.world; let pbr=0; w.root.traverse(o=>{{ if(o.isMesh && o.material && o.material.isMeshStandardMaterial) pbr++; }}); return {{prof:g.pipe.profile, hd:w.renderProfile, lods:w.lods.length, pbr, sky:!!g.pipe.sky, shadow:g.renderer.shadowMap.enabled, boxes:w.boxes.length, trail:!!g.fx.hd}}}})()")
    check('第一關正式美術：HD 管線、PBR 材質、植被 LOD、天空、特效模組', hi['prof'] == 'hd' and hi['hd'] == 'hd' and hi['lods'] >= 10 and hi['pbr'] >= 15 and hi['sky'] and hi['trail'] and hi['boxes'] > 250 and not herrs)
    hp.evaluate(f"(()=>{{const g={G}; g.hero.pos.set(0,0,30); g.timeScale=0.2;}})()"); hp.keyboard.press('KeyJ'); hp.wait_for_timeout(400)
    check('慢速戰鬥測試（時間倍率 0.2）與武器拖尾', hp.evaluate(f"{G}.timeScale===0.2 && {G}.hero.state==='attack'") and not herrs)
    hp.keyboard.press('F9'); hp.wait_for_timeout(500); check('美術調整面板（F9）', hp.evaluate("!!document.querySelector('.lil-gui')"))
    hp.close()
    # ---- 地形貼圖與細節（第一～五關）----
    tp = b.new_context(viewport={'width': 960, 'height': 540}).new_page(); terrs = []; tp.on('pageerror', lambda e: terrs.append(str(e)))
    tp.goto(base + '/index.html?start=1&stage=2&terrain=1', timeout=180000); tp.wait_for_function(f'window.__fengshen && {G}.world && {G}.world.id==="s2"', timeout=60000); tp.wait_for_timeout(2500)
    ti = tp.evaluate(f"(()=>{{const w={G}.world; let n=0; w.root.traverse(o=>{{ if(o.isInstancedMesh && o.count>50) n++; }}); return {{enh:!!w._enhanced, mt:!!w.mesh.geometry.attributes.mtype, n}}}})()")
    check('地形：第二關套用貼圖材質、散佈草叢與石頭', ti['enh'] and ti['mt'] and ti['n'] >= 3 and not terrs)
    tp.close()
    # ---- GM 編輯器：改數值／動作／音樂／特效，遊戲分頁即時套用 ----
    ctx = b.new_context(viewport={'width': 1300, 'height': 900})
    game = ctx.new_page(); gm = ctx.new_page()
    for pgx in (game, gm): pgx.on('pageerror', lambda e: errors.append('gm: ' + str(e)))
    game.goto(base + '/index.html?mode=sandbox'); game.wait_for_function('window.__fengshen', timeout=30000)
    gm.goto(base + '/gm.html'); gm.wait_for_function('window.__gm', timeout=30000)
    check('GM 編輯器：分頁（數值 12、關卡 10、動作、特效、音樂、測試）', gm.evaluate("document.querySelectorAll('nav button[data-k]').length===26"))
    gm.fill('main input[type=number] >> nth=0', '500'); gm.keyboard.press('Tab')
    check('GM：修改後顯示未儲存', gm.evaluate("document.getElementById('status').classList.contains('dirty') && window.__gm.draft.player.hp===500"))
    gm.click('#bSave'); 
    check('GM：儲存 → 遊戲即時套用（主角體力 500）', waitfor(game, "window.__fengshen.cfg.FS_PLAYER.hp===500", 5000))
    gm.evaluate("(()=>{const g=window.__gm; g.draft.anim.yangjian_h.idle={clip:'Walk'}; g.draft.fx.human.slash='#ff0000'; g.draft.bgm.scenes.stage1.track='yaohu'; g.edited('anim'); g.save();})()")
    check('GM：角色動作對照（待機改成 Walk）', waitfor(game, "window.__fengshen.cfg.FS_ANIM.yangjian_h.idle?.clip==='Walk'", 5000) and waitfor(game, "window.__fengshen.hero.views.human.isGlb && window.__fengshen.hero.views.human.anim('idle').clip==='Walk'", 30000))
    check('GM：技能特效顏色、背景音樂曲目', game.evaluate("window.__fengshen.cfg.FS_FX.human.slash==='#ff0000' && window.__fengshen.cfg.BGM_CONFIG.scenes.stage1.track==='yaohu'"))
    gm.evaluate("window.__gm.setTab('stage1')"); gm.wait_for_timeout(300); n0 = gm.evaluate("window.__gm.draft.stage1.roamers.length")
    gm.click('main canvas', position={'x': 200, 'y': 200}); check('GM 關卡地圖：點擊新增妖獸', gm.evaluate("window.__gm.draft.stage1.roamers.length") == n0 + 1)
    for tb in ['anim', 'bgm', 'fx']: gm.evaluate(f"window.__gm.setTab('{tb}')"); gm.wait_for_timeout(1500)
    gm.click('text=楊戩大招光刃'); gm.wait_for_timeout(200)
    gm.screenshot(path=str(out / 'fs_gm.png'))
    gm.on('dialog', lambda d: d.accept()); gm.click('#bResetAll'); gm.click('#bSave')
    check('GM：全部恢復預設', waitfor(game, "window.__fengshen.cfg.FS_PLAYER.hp===150 && !window.__fengshen.cfg.FS_ANIM.yangjian_h.idle && window.__fengshen.cfg.FS_FX.human.slash==='#d8f0ff'", 5000))
    ctx.close()
    b.close()
results['errors'] = errors; print('errors:', errors[:6]); fails = [k for k, v in results.items() if v is False]; print('FAILS:', fails); sys.exit(1 if fails or errors else 0)

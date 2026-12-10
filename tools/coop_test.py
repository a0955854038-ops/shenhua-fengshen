# 連線測試：先 npm run build，再 PORT=3001 node server/index.mjs，然後 python tools/coop_test.py（2 人：體力加成、換關跟隨、第十關）
from playwright.sync_api import sync_playwright
fails = []
def check(name, ok): print(('PASS ' if ok else 'FAIL ') + name); ok or fails.append(name)
G='window.__fengshen.game'
B='http://localhost:3001/index.html'
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errs=[]
    A=br.new_context(viewport={'width':800,'height':500}).new_page(); A.on('pageerror',lambda e: errs.append('A '+str(e)))
    Bp=br.new_context(viewport={'width':800,'height':500}).new_page(); Bp.on('pageerror',lambda e: errs.append('B '+str(e)))
    A.goto(B+'?room=test1&soul=yangjian&fast=1'); A.wait_for_function(f"window.__fengshen && {G}.coop.active", timeout=90000)
    A.wait_for_timeout(1500)
    Bp.goto(B+'?room=test1&soul=nezha&fast=1'); Bp.wait_for_function(f"window.__fengshen && {G}.coop.active", timeout=90000)
    Bp.wait_for_timeout(2500)
    check('大廳：先進房的是房主、名單 2 人', A.evaluate(f"{G}.coop.isHost") and not Bp.evaluate(f"{G}.coop.isHost") and A.evaluate(f"{G}.coop.roster().length") == 2)
    A.click('#coopStart'); 
    Bp.wait_for_function(f"{G}.mode==='story' && {G}.story", timeout=60000); check('房主開始 → 其他玩家自動進同一關', Bp.evaluate(f"{G}.stageId") == 'stage1')
    A.wait_for_timeout(6000)
    check('一般玩家看到房主的妖怪（傀儡）', Bp.evaluate(f"{G}.enemies.length") >= 20)
    try: A.wait_for_function(f"[...{G}.coop.remotes.values()].some(r=>r.soul&&r.alive)", timeout=30000); ok=True
    except Exception: ok=False
    check('房主看到其他玩家的角色', ok)
    r = A.evaluate(f"(()=>{{const g={G}; const e=g.enemies.find(e=>e.alive&&!e.isBoss&&e.type==='imp'); return e?[e.hpMax, window.__fengshen.cfg && 0]:null}})()")
    check(f'2 人連線：妖怪體力 ×1.6（山魈小妖 70 → {r and r[0]}）', r and r[0] == 112)
    # skip cutscenes on host
    for i in range(60):
        A.evaluate(f"(()=>{{const s={G}.story; if(s.cutscene) s.advance(); }})()"); A.wait_for_timeout(150)
        if not A.evaluate(f"{G}.story.cutscene"): break
    A.wait_for_timeout(1500)
    # guest hits puppet
    r=Bp.evaluate(f"(()=>{{const g={G}; const e=g.enemies.find(e=>e.alive&&!e.isBoss); if(!e) return 'none'; g.hero.pos.set(e.pos.x, 0, e.pos.z-1.5); e.takeHit(25,false,{{x:0,y:0,z:1}},0,0,false,g); return e.nid; }})()")
    A.wait_for_timeout(1500)
    check('一般玩家打妖怪 → 房主那邊扣血', r != 'none' and A.evaluate(f"(()=>{{const e={G}.enemies.find(e=>e.nid==={r}); return !!e && e.hp<e.hpMax}})()"))
    # host enemies attack B: move host enemy near B
    hp0=Bp.evaluate(f"{G}.hero.hp")
    A.evaluate(f"(()=>{{const g={G}; const r=[...g.coop.remotes.values()][0]; for(const e of g.enemies.filter(e=>e.alive&&!e.isBoss).slice(0,3)) {{ e.pos.set(r.pos.x+1, 0, r.pos.z+1); e.setState('chase'); e.cd=0; }} g.hero.pos.set(r.pos.x+30,0,r.pos.z); }})()")
    A.wait_for_timeout(5000)
    check('房主的妖怪會攻擊其他玩家（對方扣血）', Bp.evaluate(f"{G}.hero.hp") < hp0)
    
    # 房客看到的 Boss 要是正式模型（不是替代物）
    A.evaluate(f"(()=>{{const g={G}; window.__db=g.story.spawnBoss('daji','神化妲己',g.hero.pos.x,g.hero.pos.z-12); window.__db.setState('idle');}})()")
    try: Bp.wait_for_function(f"{G}.enemies.some(e=>e.isBoss&&e.netPuppet&&e.kind==='daji'&&e.view&&e.view.asset)", timeout=60000); ok=True
    except Exception: ok=False; print(Bp.evaluate(f"{G}.enemies.filter(e=>e.isBoss).map(e=>[e.kind,!!e.view,e.view&&!!e.view.asset])"))
    check('房客看到的妲己 Boss 是正式模型', ok)
    A.evaluate("(()=>{const b=window.__db; b.alive=false; b.setState('dead'); b.g.visible=false;})()")
    # 過關 → 房主按下一關 → 其他玩家跟著進第二關
    A.evaluate(f"{G}.story.finish()"); A.wait_for_timeout(3000)
    check('房主過關 → 一般玩家也看到過關畫面', Bp.evaluate("document.getElementById('stageClear').style.display")=='flex')
    A.click('#scNext')
    try: Bp.wait_for_function(f"{G}.stageId==='stage2' && {G}.mode==='story' && {G}.story && {G}.world && {G}.world.id==='s2'", timeout=90000); ok=True
    except Exception as ex: ok=False; print('guest state', Bp.evaluate(f"[{G}.stageId,{G}.mode,{G}.coop.myRun,JSON.stringify(({G}.coop.hostPeer()||{{}}).p&&{G}.coop.hostPeer().p.run), {G}.world&&{G}.world.id]"))
    check('房主按下一關 → 一般玩家自動跟進第二關', ok)
    # 一般玩家也能按下一關（請房主開下一關）
    for i in range(40):
        A.evaluate(f"(()=>{{const s={G}.story; if(s&&s.cutscene) s.advance(); }})()"); A.wait_for_timeout(150)
        if not A.evaluate(f"{G}.story && {G}.story.cutscene"): break
    A.evaluate(f"{G}.story.finish()"); Bp.wait_for_function("document.getElementById('stageClear').style.display==='flex'", timeout=20000)
    check('一般玩家過關畫面有「下一關」', Bp.evaluate("document.getElementById('scNext').style.display!=='none'"))
    Bp.click('#scNext')
    try: A.wait_for_function(f"{G}.stageId==='stage3' && {G}.story", timeout=60000); Bp.wait_for_function(f"{G}.stageId==='stage3' && {G}.mode==='story' && {G}.story", timeout=90000); ok=True
    except Exception: ok=False
    check('一般玩家按下一關 → 房主開第三關，兩人一起進', ok)
    # 第十關 + Boss 體力加成
    A.evaluate(f"{G}.coop.hostStart('stage10')")
    try: Bp.wait_for_function(f"{G}.stageId==='stage10' && {G}.story && {G}.world && {G}.world.id==='s10'", timeout=120000); A.wait_for_function(f"{G}.stageId==='stage10' && {G}.story", timeout=120000); ok=True
    except Exception: ok=False
    check('連線第十關：兩人一起進', ok)
    A.evaluate(f"(()=>{{const g={G}; window.__bb=g.story.spawnBoss('tongtian','通天教主',0,-150); window.__bb.setState('idle');}})()"); A.wait_for_timeout(800)
    check(f'連線第十關 Boss 體力 ×1.6（{A.evaluate("window.__bb.hpMax")}）', abs(A.evaluate("window.__bb.hpMax") - A.evaluate("window.__fengshen.game.coop && 24600*1.6")) < 2)
    sv0 = Bp.evaluate(f"{G}.shenhun.value")
    Bp.wait_for_timeout(1500); Bp.evaluate(f"(()=>{{const g={G}; const e=g.enemies.find(e=>e.alive&&!e.isBoss); if(e) e.takeHit(300,false,{{x:0,y:0,z:1}},0,0,false,g);}})()")
    check(f'一般玩家打妖怪也會累積神魂（{sv0}→{Bp.evaluate(f"{G}.shenhun.value")}）', Bp.evaluate(f"{G}.shenhun.value") > sv0)
    check(f'沒有錯誤 {errs[:3]}', not errs)
    print('FAILS:', fails)
import sys; sys.exit(1 if fails else 0)

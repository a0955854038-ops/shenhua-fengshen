# 四人連線測試：先 npm run build，再 PORT=3001 node server/index.mjs，然後 python tools/coop_test.py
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
    check('房主看到其他玩家的角色（哪吒）', A.evaluate(f"[...{G}.coop.remotes.values()].some(r=>r.soul&&r.soul.id==='nezha'&&r.alive)"))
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
    
    check(f'沒有錯誤 {errs[:3]}', not errs)
    print('FAILS:', fails)
import sys; sys.exit(1 if fails else 0)

# 連線：房主帶房客進房客還沒解鎖的關卡（第七關）— 不寫通關紀錄、不跳關解鎖、沒有著色器錯誤
# 先 npm run build，再 PORT=3001 node server/index.mjs
from playwright.sync_api import sync_playwright
G='window.__fengshen.game'; B='http://localhost:3001/index.html'
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errs=[]
    A=br.new_context(viewport={'width':800,'height':500}).new_page(); A.on('pageerror',lambda e: errs.append('A '+str(e)))
    Bp=br.new_context(viewport={'width':800,'height':500}).new_page(); Bp.on('pageerror',lambda e: errs.append('B '+str(e))); Bp.on('console', lambda m: m.type=='error' and errs.append('Bc '+m.text))
    A.goto(B+'?room=lk1&fast=1'); A.wait_for_function(f"window.__fengshen && {G}.coop.active", timeout=90000); A.wait_for_timeout(1500)
    Bp.goto(B+'?room=lk1&fast=1'); Bp.wait_for_function(f"window.__fengshen && {G}.coop.active", timeout=90000); Bp.wait_for_timeout(2500)
    print('guest progress before', Bp.evaluate("localStorage.getItem('fengshen.progress.v1')"), 'guest stage7 unlocked?', Bp.evaluate(f"{G}.stageUnlocked('stage7')"))
    A.evaluate(f"{G}.coop.hostStart('stage7')")
    Bp.wait_for_function(f"{G}.stageId==='stage7' && {G}.story && {G}.world && {G}.world.id==='s7'", timeout=120000)
    A.wait_for_timeout(8000)
    print('guest puppets', Bp.evaluate(f"{G}.enemies.length"), 'guest soul', Bp.evaluate(f"{G}.soul.id"))
    A.evaluate(f"(()=>{{const g={G}; window.__bb=g.story.spawnBoss('wenzhong','聞仲',g.hero.pos.x,g.hero.pos.z-12); window.__bb.setState('idle');}})()"); A.wait_for_timeout(4000)
    print('guest boss', Bp.evaluate(f"{G}.enemies.filter(e=>e.isBoss).map(e=>[e.kind,!!e.view])"))
    A.evaluate(f"{G}.story.finish()"); Bp.wait_for_function("document.getElementById('stageClear').style.display==='flex'", timeout=30000)
    print('guest clear text', Bp.evaluate("document.getElementById('scUnlock').textContent"))
    print('guest progress after', Bp.evaluate("localStorage.getItem('fengshen.progress.v1')"))
    print('guest unlocked stage8', Bp.evaluate(f"{G}.stageUnlocked('stage8')"), 'stage2', Bp.evaluate(f"{G}.stageUnlocked('stage2')"))
    print('guest awakened', Bp.evaluate(f"['yangjian','daji','nezha','leizhenzi'].map(i=>[i,{G}.isUnlocked(i),{G}.isAwakened(i)])"))
    print('errors', errs[:5])

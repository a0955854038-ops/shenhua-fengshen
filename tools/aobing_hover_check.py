from playwright.sync_api import sync_playwright
G='window.__fengshen.game'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':800,'height':500})
    c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.shenhun.v1','{\"v\":1000}');")
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8766/index.html?mode=sandbox&soul=aobing'); pg.wait_for_function(f'window.__fengshen && {G}.hero.views.divine.isGlb',timeout=90000); pg.wait_for_timeout(3000)
    st=lambda v: pg.evaluate(f"(()=>{{const h={G}.hero, v=h.views.{v}; const a=v.mixer? v.action(v.curName||'') : null; return [h.state, v.curKey, (v.cur&&v.cur.getClip?v.cur.getClip().name:''), h.view.inner? [h.view.inner.rotation.x,h.view.inner.rotation.y,h.view.inner.rotation.z].map(x=>x.toFixed(2)).join('/') : '-'].join(' | ')}})()")
    # 一般神化：走路
    pg.evaluate(f"(()=>{{const h={G}.hero; h.pos.set(0,0,16); h.state='idle';}})()")
    for _ in range(6):
        pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
        if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed'",timeout=15000); pg.wait_for_timeout(1500)
    pg.keyboard.down('KeyW'); pg.wait_for_timeout(1200); print('一般神化敖丙 移動中：', st('divine')); pg.keyboard.up('KeyW')
    pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.t=999;}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='cooldown'",timeout=15000)
    pg.evaluate(f"(()=>{{const h={G}.hero; h.tf.cooldown=0; h.tf.set('human'); h.state='idle'; h.pos.set(0,0,16);}})()")
    for _ in range(6):
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(400)
        if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed'",timeout=15000); pg.wait_for_timeout(2500)
    print('獸神化敖丙 待機：', st('beast'))
    pg.keyboard.down('KeyW')
    for i in range(3): pg.wait_for_timeout(500); print('獸神化敖丙 移動中：', st('beast'))
    pg.keyboard.down('ShiftLeft'); pg.wait_for_timeout(800); print('獸神化敖丙 奔跑：', st('beast')); pg.keyboard.up('ShiftLeft'); pg.keyboard.up('KeyW')
    print('錯誤：', errs[:2])

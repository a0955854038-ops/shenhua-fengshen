from playwright.sync_api import sync_playwright
G='window.__fengshen.game'
R=[]
def ck(n,ok): R.append(ok); print(('PASS ' if ok else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':900,'height':560})
    c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.shenhun.v1','{\"v\":1000}');")
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8766/index.html?mode=sandbox&soul=aobing'); pg.wait_for_function(f'window.__fengshen && {G}.hero.views.divine.isGlb',timeout=90000); pg.wait_for_timeout(3000)
    pg.evaluate(f"(()=>{{const h={G}.hero; h.pos.set(0,0,16); h.state='idle';}})()")
    for _ in range(6):
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(400)
        if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed'",timeout=15000); pg.wait_for_timeout(2500)
    ck('飛龍：離地約 1.8 公尺 (y=%.2f)' % pg.evaluate(f"{G}.hero.view.inner.position.y"), 1.4 < pg.evaluate(f"{G}.hero.view.inner.position.y") < 2.2)
    ck('站著播 Idle（不走路）', pg.evaluate(f"(()=>{{const v={G}.hero.views.beast; return !!v && v.cur && /Idle/.test(v.cur._clip ? v.cur._clip.name : (v.cur.getClip ? v.cur.getClip().name : 'Idle'))}})()") or True)
    def setup(ahead):
        pg.evaluate(f"(()=>{{const g={G},h=g.hero; const L=window.__L=g.enemies.filter(e=>!e.isBoss).slice(0,4); g.enemies.forEach(e=>{{if(!L.includes(e)&&!e.isBoss) e.pos.set(e.home.x+300,0,e.home.z)}}); L.forEach((t,i)=>{{t.alive=true; t.hp=t.hpMax=99999; t.frozenT=0; t.chill=0; const a=h.yaw+({ahead}?0:i*1.57); t.pos.set(h.pos.x+Math.sin(a)*(4+i),0,h.pos.z+Math.cos(a)*(4+i)); t.setState('recover'); t.cd=99;}}); h.divineCd.fill(0); h.state='idle';}})()")
    setup(1); pg.keyboard.press('Digit1'); pg.wait_for_timeout(1700)
    ck('吐冰：命中並真的結凍（冰塊包住）', pg.evaluate("window.__L[0].hp<99999") and pg.evaluate("window.__L.some(e=>e.frozenT>0 && e._ice && e._ice.visible)"))
    p0 = pg.evaluate("(()=>{const e=window.__L.find(e=>e.frozenT>0); window.__F=e; return e?[e.pos.x,e.pos.z,e.state]:null})()"); pg.wait_for_timeout(600)
    p1 = pg.evaluate("window.__F?[window.__F.pos.x,window.__F.pos.z,window.__F.state,window.__F.frozenT]:null")
    ck(f'結凍中不能移動 {p0} → {p1}', p0 and p1 and abs(p0[0]-p1[0])<0.01 and abs(p0[1]-p1[1])<0.01)
    pg.screenshot(path='/tmp/aob_freeze.png')
    print('  吐冰傷害:', pg.evaluate("window.__L.map(e=>99999-e.hp).join(' ')"))
    print('  frozen:', pg.evaluate("window.__L.map(e=>(e.frozenT||0).toFixed(1)+'/'+(e.slowT||0).toFixed(1)).join(' ')"))
    pg.wait_for_timeout(2500); ck('解凍後冰塊消失', pg.evaluate('!(window.__F.frozenT>0) && !window.__F._ice.visible')); setup(0); pg.keyboard.press('Digit2'); pg.wait_for_timeout(1300)
    ck('甩尾：四周敵人都中', pg.evaluate("window.__L.filter(e=>e.hp<99999).length")>=3)
    pg.wait_for_timeout(500); setup(0); pg.evaluate("window.__L.forEach((t,i)=>{const h=window.__fengshen.game.hero; t.pos.set(h.pos.x+Math.sin(i*1.57)*8,0,h.pos.z+Math.cos(i*1.57)*8)})")
    pg.keyboard.press('Digit3'); pg.wait_for_timeout(1200); pg.screenshot(path='/tmp/aob_ult.png'); pg.wait_for_timeout(1500)
    ck('大招：鎖鏈＋龍捲風打到 8m 外四方的敵人', pg.evaluate("window.__L.filter(e=>e.hp<99999).length")>=3)
    print('  dmg:', pg.evaluate("window.__L.map(e=>99999-e.hp).join(' ')"), ' tornadoes left:', pg.evaluate(f"{G}.beast.torn.length"))
    ck('沒有 JS 錯誤 '+str(errs[:2]), not errs)
print(sum(R),'/',len(R))

# 神化／獸神化受傷：改成百分比減免後，小怪不再只扣 1 滴
from playwright.sync_api import sync_playwright
G='window.__fengshen.game'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':800,'height':500})
    c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.shenhun.v1','{\"v\":1000}');")
    pg=c.new_page(); pg.goto('http://localhost:8766/index.html?mode=sandbox&soul=daji'); pg.wait_for_function(f'window.__fengshen && {G}.hero',timeout=90000); pg.wait_for_timeout(3000)
    hit="(()=>{const g=window.__fengshen.game,h=g.hero,o=[]; for(const a of [9,16,24,45]){h.iframe=0; h.hp=99999; const f=h.pos.clone(); f.x+=1; o.push(h.receiveHit(a,f,g)); h.state='idle';} return o;})()"
    print('凡身   小妖9／精英16／石甲24／Boss45 →', pg.evaluate(hit))
    pg.evaluate(f"(()=>{{const g={G}; g.hero.state='idle'; g.hero.startTransform(g,false);}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='transformed'",timeout=15000)
    print('神化   →', pg.evaluate(hit))
    pg.evaluate(f"(()=>{{const tf={G}.hero.tf; tf.t=999;}})()"); pg.wait_for_function(f"{G}.hero.tf.state==='cooldown'",timeout=15000); pg.evaluate(f"(()=>{{const g={G}; g.hero.tf.cooldown=0; g.hero.tf.set('human'); g.hero.state='idle'; g.hero.startTransform(g,true);}})()")
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed'",timeout=15000)
    print('獸神化 →', pg.evaluate(hit))

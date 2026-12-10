# 獸神化雷震子：待機、移動、奔跑都用同一段飛行待機動作（不播走路、不擺動）
import sys
from playwright.sync_api import sync_playwright
G='window.__fengshen.game'; out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':800,'height':500})
    c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.shenhun.v1','{\"v\":1000}');")
    pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8766/index.html?mode=sandbox&soul=leizhenzi'); pg.wait_for_function(f'window.__fengshen && {G}.hero.views.divine.isGlb',timeout=90000); pg.wait_for_timeout(3000)
    pg.evaluate(f"(()=>{{const h={G}.hero; h.pos.set(0,0,16); h.state='idle';}})()")
    for _ in range(6):
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(400)
        if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
    pg.wait_for_function(f"{G}.hero.tf.state==='transformed' && {G}.hero.views.beast", timeout=20000); pg.wait_for_timeout(2500)
    st=lambda: pg.evaluate(f"(()=>{{const h={G}.hero, v=h.views.beast, p=v.pivot; return [h.state, v.curKey, v.cur&&v.cur.getClip?v.cur.getClip().name:'', v.cur?+v.cur.timeScale.toFixed(2):0, +p.rotation.x.toFixed(3), +p.rotation.z.toFixed(3)]}})()")
    res=[]
    r=st(); print('待機', r); res.append(r); pg.screenshot(path=f'{out}/lzz_idle.png')
    pg.keyboard.down('KeyW')
    for i in range(3): pg.wait_for_timeout(500); r=st(); print('移動', r); res.append(r)
    pg.screenshot(path=f'{out}/lzz_move.png')
    pg.keyboard.down('ShiftLeft'); pg.wait_for_timeout(800); r=st(); print('奔跑', r); res.append(r); pg.keyboard.up('ShiftLeft'); pg.keyboard.up('KeyW')
    clips={x[2] for x in res}; keys={x[1] for x in res}; ts={x[3] for x in res}
    ok = len(clips)==1 and 'Walk' not in clips and 'Run' not in clips and keys=={'hover'} and len(ts)==1 and all(abs(x[4])<0.01 and abs(x[5])<0.01 for x in res)
    print(('PASS' if ok else 'FAIL'), '獸神化雷震子：待機／移動／奔跑都是同一段飛行待機動作', clips, keys, ts)
    print('錯誤：', errs[:2])

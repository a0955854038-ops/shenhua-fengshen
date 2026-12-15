"""六位角色的武器模型：人形、神化都拿在右手（敖丙神化是龍形不拿），攻擊時武器跟著揮。
用法：python3 tools/weapons_check.py [輸出資料夾]   （需先 npm run build、node tools/serve.mjs）"""
import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
R = []
def ck(n, ok): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + n)
WPN = {'yangjian': 'wpn_yangjian', 'nezha': 'wpn_nezha', 'daji': 'wpn_daji', 'aobing': 'wpn_aobing', 'leizhenzi': 'wpn_leizhenzi', 'huangtianhua': 'wpn_huangtianhua'}
# 武器在手上：武器原點（握把）離手骨很近，而且武器有實際網格
HELD = """(v=>{ if(!v||!v.spear) return null; const s=v.spear, hp=new (s.position.constructor)(), wp=new (s.position.constructor)(); s.parent.getWorldPosition(hp); s.getWorldPosition(wp); let n=0; s.traverse(o=>{ if(o.isMesh) n++; }); return [hp.distanceTo(wp), n, v.weaponKind]; })"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport={'width': 900, 'height': 600})
    c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true,awakenAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');localStorage.setItem('fengshen.shenhun.v1','{\"v\":1000}');")
    errs = []
    for soul, wid in WPN.items():
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://localhost:8766/index.html?mode=sandbox&soul={soul}')
        pg.wait_for_function(f'window.__fengshen && {G}.hero && {G}.hero.views.human && {G}.hero.views.human.isGlb && {G}.hero.views.divine', timeout=90000); pg.wait_for_timeout(2500)
        pg.evaluate(f"(()=>{{const g={G},h=g.hero; h.pos.set(0,0,24); h.yaw=Math.PI/2; g.cam.dist=4.2; g.enemies.forEach(e=>{{if(!e.isBoss) e.pos.set(e.home.x+300,0,e.home.z)}}); h.state='idle';}})()"); pg.wait_for_timeout(800)
        hv = pg.evaluate(f"{HELD}({G}.hero.views.human)")
        if soul == 'nezha': ck('nezha 人形：用模型自帶的小槍（不另外掛武器）', hv is None)
        elif soul in ('leizhenzi', 'huangtianhua'): ck(f'{soul} 人形：用原本的程序化武器（{hv and hv[2]}）', hv and hv[2] in ('staff', 'hammer') and pg.evaluate(f"!{G}.hero.views.human.spear.children.some(c=>c.isGroup&&c.children.some(m=>m.isMesh&&m.name.startsWith('wpn_')))"))
        else: ck(f'{soul} 人形：右手拿 {wid}（握把離手骨 {hv and round(hv[0], 3)}m、{hv and hv[1]} 塊網格、{hv and hv[2]}）', hv and hv[0] < 0.05 and hv[1] > 0 and pg.evaluate(f"{G}.hero.views.human.spear.children[0].children.length>0"))
        pg.screenshot(path=f'{out}/wpn_{soul}_human.png')
        pg.keyboard.press('KeyJ'); pg.wait_for_timeout(160); pg.screenshot(path=f'{out}/wpn_{soul}_human_atk.png'); pg.wait_for_timeout(900)
        for _ in range(6):
            pg.keyboard.press('KeyG'); pg.wait_for_timeout(400)
            if pg.evaluate(f"{G}.hero.tf.state!=='human'"): break
            pg.evaluate(f"{G}.hero.state='idle'")
        pg.wait_for_function(f"{G}.hero.tf.state==='transformed'", timeout=15000); pg.wait_for_timeout(1800)
        dv = pg.evaluate(f"{HELD}({G}.hero.views.divine)")
        if soul == 'aobing': ck(f'{soul} 神化：龍形不拿武器', dv is None)
        else: ck(f'{soul} 神化：右手拿 {wid}（握把離手骨 {dv and round(dv[0], 3)}m）', dv and dv[0] < 0.05 and dv[1] > 0)
        pg.screenshot(path=f'{out}/wpn_{soul}_divine.png')
        pg.close()
    ck('沒有 JS 錯誤 ' + str(errs[:2]), not errs)
print(sum(R), '/', len(R))

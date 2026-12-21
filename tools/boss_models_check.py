# 第 5 關中頭目琵琶精、第 6～10 關 Boss 正式模型：載入 GLB、招式動作、第二階段換真身（孔宣→五色神雀、聞仲→騎墨麒麟、通天→紫黑劍龍＋四把飛劍）
import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'; out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'; res = []
def check(n, ok): res.append((n, bool(ok))); print(('PASS ' if ok else 'FAIL ') + n, flush=True)
CASES = [(5, 'pipa', 'pipa_boss', None), (5, 'jiuwei', 'daji_s', None), (6, 'kongxuan', 'kongxuan_boss', 'kongxuan_s2'), (7, 'wenzhong', 'wenzhong_boss', 'wenzhong_s2'), (8, 'yunxiao', 'yunxiao_boss', None), (8, 'qiongxiao', 'qiongxiao_boss', None), (8, 'bixiao', 'bixiao_boss', None), (9, 'duobao', 'duobao_boss', None), (10, 'jinling', 'jinling_boss', None), (10, 'tongtian', 'tongtian_boss', 'tongtian_s2')]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for st, kind, m1, m2 in CASES:
        c = b.new_context(viewport={'width': 900, 'height': 560}); c.add_init_script("localStorage.setItem('fengshen.admin.v1',JSON.stringify({schemaVersion:1,sections:{test:{unlockAll:true}}}));localStorage.setItem('fengshen.terrain','0');localStorage.setItem('fengshen.hd','0');localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');")
        errs = []; pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://localhost:8766/index.html?stage={st}&soul=yangjian&start=1&fast=1', wait_until='domcontentloaded', timeout=120000)
        pg.wait_for_function(f"window.__fengshen && {G} && {G}.story && {G}.stageId==='stage{st}'", timeout=180000); pg.wait_for_timeout(3000)
        pg.evaluate(f"(()=>{{const g={G},S=g.story,h=g.hero; S.update=()=>{{}}; S.cutscene=false; S.freeze=false; S.cam=null; h.hp=99999; h.hpMax=99999; const B=window.__B=S.spawnBoss('{kind}',null,h.pos.x,h.pos.z-9); B.yaw=0; B.setState('idle'); B.cd=999; g.cam.yaw=h.yaw+Math.PI; g.cam.dist=12; }})()")
        try: pg.wait_for_function(f"window.__B.modelId==='{m1}'", timeout=60000); ok = True
        except Exception: ok = False
        check(f'第{st}關 {kind}：載入正式模型 {m1}', ok and pg.evaluate("!!(window.__B.view && window.__B.view.asset)"))
        HY = "(()=>{const B=window.__B; let bone=null; B.view.root.traverse(o=>{ if(!bone && o.isBone) bone=o; }); const q=bone.getWorldQuaternion(new bone.quaternion.constructor()); const f={x:0,y:0,z:1}; const v=new (bone.position.constructor)(0,0,1).applyQuaternion(q); return Math.atan2(v.x,v.z) - B.yaw; })()"
        pg.wait_for_timeout(800); y0 = pg.evaluate(HY)
        pg.evaluate("(()=>{const B=window.__B,g=window.__fengshen.game; B.startMove(Object.keys(B.T.moves)[0], g);})()"); pg.wait_for_timeout(500)
        clip = pg.evaluate("(()=>{const v=window.__B.view; return v.cur&&v.cur.getClip?v.cur.getClip().name:''})()")
        check(f'第{st}關 {kind}：出招播放設計的動作（{clip}）', clip in ('Attack', 'Attack2', 'Cast', 'Run'))
        pg.screenshot(path=f'{out}/boss_{kind}_1.jpg', type='jpeg', quality=80)
        for _ in range(3):
            pg.evaluate("(()=>{const B=window.__B,g=window.__fengshen.game; B.cd=999; for(const k of Object.keys(B.T.moves)) {} })()"); pg.wait_for_timeout(1500)
            pg.evaluate("(()=>{const B=window.__B,g=window.__fengshen.game; if(B.state==='idle'||B.state==='chase'||B.state==='recover') B.startMove(Object.keys(B.T.moves)[Math.floor(Math.random()*Object.keys(B.T.moves).length)], g);})()")
        pg.evaluate("(()=>{const B=window.__B; B.cd=999;})()")
        try: pg.wait_for_function("['idle','chase'].includes(window.__B.state)", timeout=15000)
        except Exception: pass
        pg.wait_for_timeout(1500)
        import math
        y1 = pg.evaluate(HY); d = abs((y1 - y0 + math.pi) % (2 * math.pi) - math.pi)
        check(f'第{st}關 {kind}：出招後身體轉回正面（偏 {math.degrees(d):.0f}°）{pg.evaluate("(()=>{const B=window.__B,v=B.view; return [B.state, v.cur&&v.cur.getClip().name, v.cur&&v.cur.time.toFixed(2), Object.keys(B.T.moves).join()]})()")}', d < math.radians(15))
        if m2:
            pg.evaluate("(()=>{const B=window.__B,g=window.__fengshen.game; B.cd=999; B.setState('idle'); B.hp=B.hpMax*0.3; B.takeHit && B.takeHit(1,false,{x:0,y:0,z:1},0,0,false,g);})()")
            try: pg.wait_for_function(f"window.__B.modelId==='{m2}'", timeout=60000); ok = True
            except Exception: ok = False
            check(f'第{st}關 {kind}：第二階段換成 {m2}', ok and pg.evaluate("window.__B.phase>=2"))
            pg.wait_for_timeout(1500)
            if kind == 'tongtian': check('通天教主第二階段：身後四把飛劍', pg.evaluate("!!(window.__B.swords && window.__B.swords.visible && window.__B.swords.children.length===4)"))
            pg.screenshot(path=f'{out}/boss_{kind}_2.jpg', type='jpeg', quality=80)
        pg.evaluate("(()=>{const B=window.__B,g=window.__fengshen.game; B.hp=1; B.takeHit(99999,false,{x:0,y:0,z:1},0,0,false,g);})()"); pg.wait_for_timeout(1200)
        clip = pg.evaluate("(()=>{const v=window.__B.view; return v.cur&&v.cur.getClip?v.cur.getClip().name:''})()")
        check(f'第{st}關 {kind}：倒下播 Death（{clip}）', clip == 'Death')
        check(f'第{st}關 {kind}：沒有 JS 錯誤 ' + ' | '.join(errs[:2]), not errs)
        c.close()
    b.close()
print(sum(ok for _, ok in res), '/', len(res))

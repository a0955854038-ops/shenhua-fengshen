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
    # ---- 第二～十關：同行夥伴、三區（含封印碑／守門／中頭目／區域危險）、Boss（多 Boss、三階段）、通關與下一關 ----
    CN = '一二三四五六七八九十'
    STG = [(2, ['aobing'], 'nezha_h', 7000), (3, ['kui'], 'leizhenzi_h', 8600), (4, ['pheasant'], 'nezha_h', 10000), (5, ['jiuwei'], 'nezha_h', 13200),
           (6, ['kongxuan'], 'daji_h', 13300), (7, ['wenzhong'], 'daji_h', 12700), (8, ['yunxiao', 'qiongxiao', 'bixiao'], 'daji_h', 7400),
           (9, ['zhuxian', 'luxian', 'xianxian', 'juexian'], 'daji_h', 6000), (10, ['tongtian'], 'daji_h', 24600)]
    STG = [x for x in STG if x[0] >= 6]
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
    print('FAILS:', [k for k,v in results.items() if not v]); print('errors:', errors[:5])

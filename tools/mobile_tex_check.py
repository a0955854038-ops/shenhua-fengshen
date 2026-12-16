"""手機第一關正式美術版：貼圖記憶體在預算內（不會讓手機瀏覽器崩潰），角色正常顯示。
用法：python3 tools/mobile_tex_check.py [輸出資料夾]   （需先 npm run build、node tools/serve.mjs）"""
import sys
from playwright.sync_api import sync_playwright
G = 'window.__fengshen.game'
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
R = []
def ck(n, ok): R.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + n)
TEX = f"""(()=>{{const g={G}; let mb=0; const seen=new Set(); g.scene.traverse(o=>{{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]; ms.forEach(m=>{{for(const k in m){{const t=m[k]; if(t&&t.isTexture&&!seen.has(t)){{seen.add(t); const im=t.image; if(im&&im.width&&!im.data) mb+=im.width*im.height*4*1.33/1e6;}}}}}})}}); return Math.round(mb);}})()"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for tag, url in [('手機', 'index.html?stage=1'), ('電腦（tex=full）', 'index.html?stage=1&tex=full')]:
        c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        # 測試機很慢：關掉「太卡自動降畫質」，才量得到正式美術版
        c.add_init_script("const __iv=setInterval(()=>{const g=window.__fengshen&&window.__fengshen.game; if(g){g.autoDowngrade=()=>{}; clearInterval(__iv);}},5);localStorage.setItem('fengshen.hd','1');localStorage.setItem('fengshen.tut.v1','{\"tf\":1,\"sk\":1}');")
        pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://localhost:8766/{url}'); pg.wait_for_function(f'window.__fengshen && {G}.hero && !{G}.hero.hidden && {G}.hero.view.isGlb', timeout=300000); pg.wait_for_timeout(12000)
        mb = pg.evaluate(TEX); world = pg.evaluate(f"{G}.world.renderProfile")
        if tag == '手機':
            ck(f'{tag}：第一關是正式美術版（{world}）', world == 'hd')
            ck(f'{tag}：貼圖約 {mb}MB（預算 200MB 以內；原本約 600MB）', mb < 200)
            ck(f'{tag}：角色模型顯示中', pg.evaluate(f"{G}.hero.obj.visible && {G}.hero.view.id==='yangjian_h'"))
        else:
            ck(f'{tag}：電腦不縮貼圖（{mb}MB）', mb > 400)
        pg.screenshot(path=f'{out}/mobile_tex_{"m" if tag == "手機" else "pc"}.png')
        ck(f'{tag}：沒有 JS 錯誤 {errs[:2]}', not errs); c.close()
print(sum(R), '/', len(R))

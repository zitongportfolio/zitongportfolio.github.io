import asyncio, sys, base64, os
from playwright.async_api import async_playwright
# suit_capflow.py port outdir N [query] -> outdir/q{q}_j{j}_{A|B}.png : each neighbouring photograph's own projection at
# the in-between angles (serve dist/ first: python3 -m http.server -d dist <port>). Then: python3 tools/suit_flow.py outdir N
# dist/media/tailoring-flow.png. Needs Python with playwright (Chrome), numpy, Pillow and opencv. Re-run both whenever the
# tailoring shell, sleeves or landmarks change.
async def main():
    port,out,N=sys.argv[1],sys.argv[2],int(sys.argv[3]); q=sys.argv[4] if len(sys.argv)>4 else ''
    os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1200,'height':1000},device_scale_factor=2);errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(f'http://127.0.0.1:{port}/index.html{q}#studio');await pg.wait_for_timeout(6000)
        el=pg.locator('.tailoring-turn').first; await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(1500)
        for qd in range(4):
            for j in range(1,N+1):
                v=qd+j/(N+1)
                for tag,k in (('A',qd),('B',(qd+1)%4)):
                    url=await el.evaluate(f"e=>{{e._phys={{lag1:0,lag2:0,flare:0,time:0}};const c=e.querySelector('canvas.gl');c._only={k};e.setAngle({v});const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);c._only=-1;return o.toDataURL('image/png')}}")
                    open(f'{out}/q{qd}_j{j:02d}_{tag}.png','wb').write(base64.b64decode(url.split(',')[1]))
        print(errs or 'ok');await b.close()
asyncio.run(main())

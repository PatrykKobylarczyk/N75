import asyncio, base64, json, sys
from playwright.async_api import async_playwright
uid, out = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1400,'height':1100}, device_scale_factor=1)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('http://127.0.0.1:8765/nowa/makieta.html', wait_until='load')
        for i in range(60):
            if await pg.evaluate("!!(window.N75MkEnv && N75MkEnv.ready())"): break
            await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(3000)
        u=await pg.evaluate(f"N75MkEnv.unit('{uid}')"); L=u[0]
        xs=[q[0] for P in L['p'] for q in P]; zs=[q[1] for P in L['p'] for q in P]
        eye=[(min(xs)+max(xs))/2, L['z0']+1.6, (min(zs)+max(zs))/2]
        faces=await pg.evaluate(f"N75MkEnv.cube({json.dumps(eye)}, 1024)")
        for i,f in enumerate(faces): open(f'{out}/face{i}.jpg','wb').write(base64.b64decode(f.split(',')[1]))
        json.dump({'eye':eye}, open(f'{out}/eye.json','w'))
        print('eye', eye, 'errors', errs)
        await b.close()
asyncio.run(main())

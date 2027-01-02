"""Local browser-only Studio to private MP4 integration against a demo backend."""
import os
from playwright.sync_api import sync_playwright
web=os.environ.get('MEEM_CONNECT_WEB_URL','http://127.0.0.1:8089/')
assert web.startswith(('http://127.0.0.1:','http://localhost:'))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--no-proxy-server','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        page.goto(web,wait_until='domcontentloaded')
        page.get_by_text('Aarav · 2028 / Development',exact=True).click(timeout=30000)
        page.get_by_role('button',name='Sign in',exact=True).click()
        page.get_by_text('Community feed',exact=True).wait_for(timeout=30000)
        page.get_by_text('Reels',exact=True).click()
        page.get_by_role('button',name='Create a reel',exact=True).click()
        page.get_by_role('radio',name='My team · Development',exact=True).click()
        page.get_by_role('button',name='Create reel with Studio',exact=True).click()
        page.get_by_text('Reel Studio',exact=True).wait_for(timeout=15000)
        page.get_by_role('button',name='Text',exact=True).click()
        page.get_by_label('Artwork text').fill('Meem Connect')
        page.get_by_role('button',name='Add text',exact=True).click()
        page.get_by_role('button',name='Attach artwork',exact=True).click()
        page.get_by_text('Clip duration',exact=True).wait_for(timeout=30000)
        page.get_by_role('button',name='3s',exact=True).click()
        page.get_by_role('button',name='Slow zoom',exact=True).click()
        page.get_by_label('Post caption').fill('Studio browser test')
        with page.expect_response(lambda r:r.url.endswith('/posts/studio-reel') and r.request.method=='POST',timeout=60000) as result:
            page.get_by_role('button',name='Publish to Development team',exact=True).click()
        assert result.value.status==201,result.value.text()
        page.get_by_text('Studio browser test',exact=True).wait_for(timeout=30000)
        page.wait_for_function("document.querySelectorAll('video').length===1 && document.querySelector('video').readyState>=2",timeout=30000)
        assert page.evaluate("document.querySelector('video').videoWidth===720 && document.querySelector('video').videoHeight===1280")
        assert not errors,errors
        print('STUDIO ARTWORK -> ACTUAL PRIVATE 9:16 REEL: PASS')
    finally:
        browser.close()

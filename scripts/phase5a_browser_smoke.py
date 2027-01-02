"""Actual loopback browser offline text queue + reconnect. Web queue is session-memory."""
import os
from playwright.sync_api import sync_playwright
web=os.environ.get('MEEM_CONNECT_WEB_URL','http://127.0.0.1:8089/')
assert web.startswith(('http://127.0.0.1:','http://localhost:'))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--no-proxy-server','--disable-gpu'])
    context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=context.new_page()
    try:
        page.goto(web,wait_until='domcontentloaded')
        page.get_by_text('Aarav · 2028 / Development',exact=True).click(timeout=30000)
        page.get_by_role('button',name='Sign in',exact=True).click()
        page.get_by_text('Community feed',exact=True).wait_for(timeout=30000)
        page.get_by_text('Create',exact=True).click()
        page.get_by_label("Post caption").wait_for(timeout=30000)
        context.set_offline(True)
        page.wait_for_function('navigator.onLine === false',timeout=10000)
        page.evaluate("window.dispatchEvent(new Event('offline'))")
        page.get_by_text('Offline · text updates can be queued; media requires a connection.',exact=True).wait_for(timeout=15000)
        page.get_by_label('Post caption').fill('Synthetic offline browser queue')
        page.get_by_role('button',name='Queue text update',exact=True).click()
        page.get_by_text('Synthetic offline browser queue',exact=True).wait_for(timeout=15000)
        page.get_by_text('Text update queued. It will send when connected.',exact=True).wait_for()
        context.set_offline(False)
        page.wait_for_function('navigator.onLine === true',timeout=10000)
        page.evaluate("window.dispatchEvent(new Event('online'))")
        page.get_by_text('Synthetic offline browser queue',exact=True).wait_for(state='hidden',timeout=30000)
        page.get_by_text('Home',exact=True).click()
        page.get_by_text('Synthetic offline browser queue',exact=True).wait_for(timeout=30000)
        assert page.get_by_text('Synthetic offline browser queue',exact=True).count()==1
        print('WEB OFFLINE TEXT QUEUE + RECONNECT: PASS',flush=True)
    finally:
        browser.close()

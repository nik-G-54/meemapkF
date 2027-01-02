"""Loopback-only actual HTTP and browser regression for private reels."""
from pathlib import Path
import os,tempfile,subprocess
from playwright.sync_api import sync_playwright

web=os.environ.get('MEEM_CONNECT_WEB_URL','http://127.0.0.1:8089/')
assert web.startswith(('http://127.0.0.1:','http://localhost:'))
out=Path(os.environ.get('MEEM_CONNECT_SMOKE_DIR') or tempfile.mkdtemp(prefix='meem-reels-browser-'))
out.mkdir(parents=True,exist_ok=True)
# Entirely original silent synthetic test clips; no external media.
for color,name in [('0x176b5d','team'),('0x9e6831','community')]:
    subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-f','lavfi','-i',f'color=c={color}:s=240x420:r=12','-vf',"drawbox=x=40:y=80:w=160:h=260:c=white@0.6:t=5,drawbox=x=90:y=150:w=60:h=120:c=white:t=fill",'-t','4','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-movflags','+faststart','-y',str(out/(name+'.mp4'))],check=True,timeout=30)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--no-proxy-server','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    requests=[];errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url) if '/api/connect/' in r.url and r.url.endswith('/video') else None)
    page.goto(web,wait_until='domcontentloaded')
    def sign_in(label):
        page.get_by_text(label,exact=True).click(timeout=30000)
        page.get_by_role('button',name='Sign in',exact=True).click()
        page.get_by_text('Community feed',exact=True).wait_for(timeout=30000)
    def sign_out():
        page.get_by_text('Profile',exact=True).click()
        page.get_by_role('button',name='Sign out / switch account').click()
        page.get_by_text('Interview demo accounts').wait_for(timeout=30000)
    def reels():
        page.get_by_text('Reels',exact=True).click()
        page.get_by_text('Private reels',exact=True).wait_for(timeout=30000)
    def active_clip():
        page.wait_for_function("document.querySelectorAll('video').length === 1 && !document.querySelector('video').paused && document.querySelector('video').readyState >= 2",timeout=30000)
        assert page.evaluate("document.querySelector('video').muted")
    def create(name,audience,caption,publish):
        page.get_by_role('button',name='Create a reel',exact=True).click()
        page.get_by_text('Short video · 3–60 seconds',exact=True).wait_for()
        page.get_by_role('radio',name=audience,exact=True).click()
        page.get_by_label('Post caption').fill(caption)
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button',name='Attach MP4 video',exact=True).click()
        chooser.value.set_files(str(out/(name+'.mp4')))
        page.get_by_text(name+'.mp4',exact=True).wait_for()
        page.get_by_text('Automatic cover preview',exact=True).wait_for()
        page.get_by_role('button',name=publish,exact=True).click()
        page.get_by_text('Private reels',exact=True).wait_for(timeout=45000)
        page.get_by_text(caption,exact=True).wait_for(timeout=45000)
        active_clip()
    try:
        sign_in('Aarav · 2028 / Development')
        reels()
        page.get_by_text('Moments worth sharing',exact=True).wait_for(timeout=30000)
        create('team','My team · Development','Development team reel','Publish to Development team')
        page.get_by_text('Team · Development · 0:04',exact=True).wait_for()
        print('TEAM REEL: actual upload, cover, audience and duration, muted autoplay PASS',flush=True)
        # The actual video element must occupy the same viewport as the reel,
        # not render at its intrinsic MP4 pixel size over the cover.
        dims=page.locator('video').bounding_box();assert dims['width']>=380 and dims['height']>=650,dims
        page.screenshot(path=str(out/'team-reel.png'))
        create('community','Entire organization','Organization reel','Publish to community')
        print('SECOND REEL: actual upload, dedicated feed and autoplay PASS',flush=True)
        before=len(requests)
        # Accessible previous/next controls and actual viewport scroll are both tested.
        page.get_by_role('button',name='Next reel',exact=True).first.click()
        page.get_by_text('2 / 2',exact=True).wait_for(timeout=15000)
        active_clip()
        assert len(requests)>before,'A new private video must be fetched only when visible'
        page.get_by_role('button',name='Pause reel',exact=True).click()
        page.wait_for_function("document.querySelector('video').paused")
        page.get_by_role('button',name='Play reel',exact=True).click()
        active_clip()
        page.get_by_role('button',name='Unmute reel',exact=True).click()
        page.wait_for_function("!document.querySelector('video').muted")
        page.get_by_role('button',name='Mute reel',exact=True).click()
        # Exercise physical browser scrolling in addition to accessible controls.
        page.mouse.move(190,300);page.mouse.wheel(0,-750)
        page.get_by_text('1 / 2',exact=True).wait_for(timeout=15000)
        active_clip()
        page.mouse.move(190,300);page.mouse.wheel(0,750)
        page.get_by_text('2 / 2',exact=True).wait_for(timeout=15000)
        active_clip()
        print('ONE VISIBLE PLAYER, VIEWPORT SCROLL, PAGE NAVIGATION, PAUSE/PLAY AND MUTE PASS',flush=True)
        # Click the active card rather than a virtualized neighbor.
        card=page.get_by_label('Reel by Aarav Sharma',exact=True).filter(has_text='Development team reel')
        card.get_by_role('button',name='Like reel',exact=True).click()
        card.get_by_role('button',name='Unlike reel',exact=True).wait_for()
        card.get_by_role('button',name='Open reel comments',exact=True).click()
        page.get_by_text('Comments',exact=True).wait_for(timeout=30000)
        page.wait_for_function("document.querySelectorAll('video').length===0",timeout=15000)
        page.get_by_label('Write a comment').fill('Great reel')
        page.get_by_role('button',name='Send',exact=True).click()
        page.get_by_text('Great reel',exact=True).wait_for()
        page.go_back(wait_until='domcontentloaded')
        page.get_by_text('Private reels',exact=True).wait_for(timeout=30000)
        active_clip()
        print('LIKE, COMMENT, BLUR RELEASE AND RETURN PLAYBACK PASS',flush=True)
        page.get_by_text('Home',exact=True).click()
        page.get_by_text('Community feed',exact=True).wait_for()
        page.wait_for_function("document.querySelectorAll('video').length===0",timeout=15000)
        assert page.get_by_text('Development team reel',exact=True).count()==0
        assert page.get_by_text('Organization reel',exact=True).count()==0
        print('HOME FEED EXCLUDES REELS; TAB CHANGE RELEASES PLAYER PASS',flush=True)
        sign_out();sign_in('Dev · 2030 / Development');reels()
        page.get_by_text('Organization reel',exact=True).wait_for(timeout=30000)
        active_clip()
        page.get_by_role('button',name='Next reel',exact=True).first.click()
        page.get_by_text('2 / 2',exact=True).wait_for(timeout=15000)
        page.get_by_text('Development team reel',exact=True).wait_for()
        active_clip()
        sign_out();sign_in('Riya · 2028 / Design');reels()
        page.get_by_text('Organization reel',exact=True).wait_for(timeout=30000)
        page.get_by_text('1 / 1',exact=True).wait_for()
        assert page.get_by_text('Development team reel',exact=True).count()==0
        active_clip()
        sign_out();sign_in('Sam · Other organization');reels()
        page.get_by_text('Moments worth sharing',exact=True).wait_for(timeout=30000)
        assert page.locator('video').count()==0
        print('ACCOUNT SWITCH: DEV ALLOWED, RIYA TEAM DENIED, SAM TENANT ISOLATED PASS',flush=True)
        assert not errors,errors
        print('PHASE 4B BROWSER REGRESSION PASS',flush=True)
    except BaseException:
        page.screenshot(path=str(out/'failure.png'))
        print(page.locator('body').inner_text()[:3000],flush=True)
        print('PAGE ERRORS',errors,flush=True)
        print('Playback state',page.evaluate("({visibility:document.visibilityState,check:Array.from(document.querySelectorAll('[aria-label]')).filter(e=>['Revalidating reel membership','Measuring reel viewport'].includes(e.getAttribute('aria-label'))).map(e=>e.getAttribute('aria-label')),videos:Array.from(document.querySelectorAll('video')).map(v=>({paused:v.paused,ready:v.readyState,error:v.error?.message,muted:v.muted}))})"),flush=True)
        raise
    finally:
        browser.close()

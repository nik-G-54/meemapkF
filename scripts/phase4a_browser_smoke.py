from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,tempfile
# Run against the isolated fictional demo API only. Never point at production.
p=Path(os.environ.get('MEEM_CONNECT_SMOKE_DIR') or tempfile.mkdtemp(prefix='meem-connect-smoke-'))
p.mkdir(parents=True,exist_ok=True)
fixture=Path(os.environ['MEEM_CONNECT_VIDEO_FIXTURE']).resolve()
assert fixture.is_file(), 'Set MEEM_CONNECT_VIDEO_FIXTURE to the backend synthetic short.mp4 fixture.'
web_url=os.environ.get('MEEM_CONNECT_WEB_URL','http://127.0.0.1:8087/')
assert web_url.startswith(('http://127.0.0.1:','http://localhost:')), 'Use the isolated loopback demo.'
print('Smoke screenshot directory:',p)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--no-proxy-server','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    video_requests=[]
    preview_requests=[]
    poster_requests=[]
    page.on('pageerror',lambda e: print('PAGEERROR',e))
    if os.environ.get('MEEM_CONNECT_TEST_ONLINE_GIF')=='1':
        page.route('https://giphy.com/**',lambda route:route.abort())
    def response(r):
        if '/api/connect/' in r.url and r.request.method!='OPTIONS':
            print('API',r.status,r.request.method,r.url)
            if r.request.method=='GET' and r.url.endswith('/video'): video_requests.append((r.status,r.url))
            if r.request.method=='GET' and r.url.endswith('/poster'): poster_requests.append((r.status,r.url))
            if r.request.method=='GET' and r.url.endswith('/preview'): preview_requests.append((r.status,r.url))
    page.on('response',response)
    page.goto(web_url,wait_until='domcontentloaded',timeout=30000)
    def sign_in(label):
        page.get_by_text('Interview demo accounts').wait_for(timeout=25000)
        page.get_by_text(label,exact=True).click()
        page.get_by_role('button',name='Sign in',exact=True).click()
        page.get_by_text('Community feed',exact=True).wait_for(timeout=30000)
    def sign_out():
        page.get_by_text('Profile',exact=True).click()
        page.get_by_role('button',name='Sign out / switch account').click()
        page.get_by_text('Interview demo accounts').wait_for(timeout=30000)
    sign_in('Aarav · 2028 / Development')
    page.get_by_text('Create',exact=True).click()
    page.get_by_text('Meme Studio',exact=True).click()
    page.get_by_role('button',name='Stickers',exact=True).click()
    page.get_by_role('button',name='Add 🔥',exact=True).click()
    page.get_by_label('Canvas layer 🔥',exact=True).wait_for(timeout=15000)
    page.get_by_role('button',name='Larger',exact=True).click()
    page.get_by_text('Size 120%',exact=True).wait_for()
    page.get_by_role('button',name='Smaller',exact=True).click()
    page.get_by_text('Size 100%',exact=True).wait_for()
    page.get_by_role('button',name='Undo',exact=True).click()
    page.get_by_text('Size 120%',exact=True).wait_for()
    page.get_by_role('button',name='Redo',exact=True).click()
    page.get_by_text('Size 100%',exact=True).wait_for()
    print('EXPLICIT SIZE, UNDO, REDO PASS')
    position=page.get_by_text('Position ',exact=False).inner_text()
    page.get_by_role('button',name='Move right',exact=True).click()
    assert page.get_by_text('Position ',exact=False).inner_text()!=position
    page.get_by_role('button',name='Undo',exact=True).click()
    assert page.get_by_text('Position ',exact=False).inner_text()==position
    page.get_by_role('button',name='Redo',exact=True).click()
    assert page.get_by_text('Position ',exact=False).inner_text()!=position
    before_drag=page.get_by_text('Position ',exact=False).inner_text()
    bounds=page.get_by_label('Canvas layer 🔥',exact=True).bounding_box()
    x=bounds['x']+bounds['width']/2;y=bounds['y']+bounds['height']/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+40,y+20,steps=10);page.mouse.up()
    page.wait_for_function("(before)=>!document.body.innerText.includes(before)",arg=before_drag,timeout=5000)
    print('REAL POINTER DRAG UPDATES LAYER POSITION PASS')
    page.get_by_role('button',name='Shapes',exact=True).click()
    page.get_by_role('button',name='Circle',exact=True).click()
    page.get_by_label('Canvas layer circle',exact=True).wait_for()
    page.get_by_role('button',name='Delete layer',exact=True).click()
    assert page.get_by_label('Canvas layer circle',exact=True).count()==0
    page.get_by_role('button',name='Undo',exact=True).click()
    page.get_by_label('Canvas layer circle',exact=True).wait_for()
    page.get_by_role('button',name='GIFs',exact=True).click()
    page.get_by_role('button',name='Add GIF Heart',exact=True).click()
    page.get_by_label('Canvas layer GIF sticker',exact=True).wait_for()
    page.get_by_role('button',name='Larger',exact=True).click()
    page.get_by_text('Size 120%',exact=True).wait_for()
    page.get_by_role('button',name='GIFs',exact=True).click()
    page.get_by_role('button',name='Import GIF file',exact=True).wait_for()
    print('BUILT-IN GIF INSERTION AND RESIZING PASS')
    gif_file=Path(__file__).resolve().parent.parent/'assets/gifs/heart.gif'
    with page.expect_file_chooser() as gif_chooser:
        page.get_by_role('button',name='Import GIF file',exact=True).click()
    gif_chooser.value.set_files(str(gif_file))
    page.get_by_text('Size 100%',exact=True).wait_for()
    assert page.get_by_label('Canvas layer GIF sticker',exact=True).count()==2
    print('LOCAL GIF FILE IMPORT PASS')
    page.get_by_role('button',name='GIFs',exact=True).click()
    if os.environ.get('MEEM_CONNECT_TEST_ONLINE_GIF')=='1':
        # Never send a real API request or use a real API key in this test.
        page.route('https://media.giphy.com/**',lambda route:route.fulfill(status=200,content_type='image/gif',body=gif_file.read_bytes()))
        def giphy(route):
            assert 'rating=g' in route.request.url
            route.fulfill(status=200,content_type='application/json',body=json.dumps({'data':[{'id':'mock','title':'Mock heart','username':'demo_creator','url':'https://giphy.com/gifs/mock','images':{'downsized':{'url':'https://media.giphy.com/media/mock/giphy.gif'},'fixed_height_small':{'url':'https://media.giphy.com/media/mock/200.gif'}}}]}),headers={'access-control-allow-origin':'*'})
        page.route('https://api.giphy.com/**',giphy)
        page.get_by_label('Search online GIFs',exact=True).fill('heart')
        page.get_by_role('button',name='Search GIFs',exact=True).click()
        page.get_by_role('button',name='Add online GIF Mock heart',exact=True).click()
        page.get_by_text('Powered by GIPHY · @demo_creator',exact=True).wait_for()
        assert page.get_by_label('Canvas layer GIF sticker',exact=True).count()==3
        print('MOCK ONLINE GIF SEARCH, LAYER AND ATTRIBUTION PASS')
    page.screenshot(path=str(p/'screen-studio.png'))
    print('STUDIO LAYER ADD, MOVEMENT CONTROLS, DELETE, UNDO/REDO PASS')
    # React Native Web Alert is not a native confirmation UI; reload to close editor
    # and sign in again because the web demo keeps sessions in memory.
    page.reload(wait_until='domcontentloaded')
    sign_in('Aarav · 2028 / Development')
    page.get_by_text('Create',exact=True).click()
    page.get_by_role('radio',name='My team · Development',exact=True).click()
    page.get_by_label('Post caption').fill('Development team video demo')
    with page.expect_file_chooser() as chooser:
        page.get_by_text('Attach MP4 video',exact=True).click()
    chooser.value.set_files(str(fixture))
    page.get_by_text('short.mp4',exact=True).wait_for(timeout=15000)
    page.get_by_text('short.mp4',exact=True).scroll_into_view_if_needed()
    page.get_by_text('MP4 · 36 KB · 4 s · Private upload',exact=True).wait_for(timeout=15000)
    page.get_by_text('Automatic cover preview',exact=True).wait_for(timeout=15000)
    page.locator('video').wait_for(timeout=15000)
    page.wait_for_function("document.querySelector('video')?.readyState >= 2",timeout=15000)
    page.get_by_text('0:04',exact=True).wait_for(timeout=15000)
    print('LOCAL AUTOMATIC DRAFT PREVIEW AND MEASURED DURATION PASS')
    page.get_by_role('button',name='Choose cover',exact=True).click()
    page.get_by_text('Choose video cover',exact=True).wait_for()
    page.get_by_role('button',name='Use selected cover').wait_for()
    page.wait_for_function("document.querySelector('video')?.readyState >= 2",timeout=30000)
    for i in range(4):page.get_by_role('button',name='Next half second',exact=True).click()
    page.get_by_text('0:02.0 / 0:04',exact=True).wait_for()
    page.wait_for_function("Math.abs(document.querySelector('video').currentTime-2.0)<0.25",timeout=10000)

    page.screenshot(path=str(p/'screen-cover.png'))
    page.get_by_role('button',name='Use selected cover').click()
    page.get_by_text('Choose cover · ',exact=False).wait_for()
    assert 'Automatic' not in page.get_by_text('Choose cover · ',exact=False).inner_text()
    page.screenshot(path=str(p/'screen-upload.png'))
    print('VIDEO COVER PICKER PASS')
    def stale_info(route):
        route.fulfill(status=200,content_type='application/json',body=json.dumps({'app':'meem-connect','demo':True,'phase':3}),headers={'access-control-allow-origin':'*'})
    page.route('**/api/connect/info',stale_info)
    page.get_by_role('button',name='Publish to Development team').click()
    page.get_by_text('Video preview backend is outdated.',exact=False).wait_for(timeout=15000)
    assert page.get_by_label('Post caption').input_value()=='Development team video demo'
    page.unroute('**/api/connect/info')
    print('OLD BACKEND VERSION BLOCKS INCOMPLETE UPLOAD PASS')
    def reject_save(route):
        if route.request.method=='OPTIONS':route.continue_()
        else:route.fulfill(status=503,content_type='application/json',body=json.dumps({'error':'Synthetic upload failure'}),headers={'access-control-allow-origin':'*'})
    page.route('**/posts/video',reject_save)
    page.get_by_role('button',name='Publish to Development team').click()
    page.get_by_text('Synthetic upload failure',exact=True).wait_for(timeout=20000)
    assert page.get_by_label('Post caption').input_value()=='Development team video demo'
    assert page.get_by_text('short.mp4',exact=True).count()==1
    page.unroute('**/posts/video')
    with page.expect_response(lambda r:r.request.method=='POST' and r.url.endswith('/posts/video') and r.status==201) as uploaded:
        page.get_by_role('button',name='Publish to Development team').click()
    assert uploaded.value.json()['post']['videoCoverMs']==2000
    page.get_by_text('Development team video demo',exact=True).wait_for(timeout=30000)
    page.get_by_role('button',name='Watch video',exact=True).wait_for(timeout=30000)
    assert len(video_requests)==0, 'Feed should not preload private video bytes'
    page.get_by_text('0:04',exact=True).wait_for(timeout=15000)
    page.wait_for_timeout(800)
    assert poster_requests and poster_requests[-1][0]==200
    page.get_by_text('0:04',exact=True).wait_for()
    page.get_by_role('button',name='Watch video',exact=True).scroll_into_view_if_needed()
    page.get_by_role('button',name='Watch video',exact=True).screenshot(path=str(p/'screen-feed-card.png'))
    page.screenshot(path=str(p/'screen-feed-cover.png'))
    print('AUTHENTICATED FEED POSTER AND MEASURED DURATION PASS')
    print('UPLOAD, FAILED SAVE RETRY, LAZY VIDEO FETCH PASS')
    def reject_video(route):
        if route.request.method=='OPTIONS':route.continue_()
        else:route.fulfill(status=503,body='synthetic playback failure',headers={'access-control-allow-origin':'*'})
    page.route('**/posts/*/video',reject_video)
    page.get_by_role('button',name='Watch video',exact=True).click()
    page.get_by_text('Private video',exact=True).wait_for(timeout=30000)
    page.get_by_text('Could not load video',exact=True).wait_for(timeout=30000)
    page.unroute('**/posts/*/video')
    page.get_by_role('button',name='Retry',exact=True).click()
    print('PLAYBACK FAILURE AND RETRY PASS')
    page.locator('video').wait_for(timeout=30000)
    page.wait_for_function("document.querySelector('video')?.readyState >= 2",timeout=30000)
    page.get_by_role('button',name='Play video',exact=True).click()
    page.wait_for_function("document.querySelector('video')?.currentTime > 0.12",timeout=10000)
    page.get_by_role('button',name='Pause video',exact=True).click()
    page.evaluate("document.querySelector('video').currentTime=2.0")
    page.wait_for_function("Math.abs(document.querySelector('video').currentTime-2.0)<0.25",timeout=10000)
    page.screenshot(path=str(p/'screen-player.png'))
    assert video_requests and video_requests[-1][0]==200
    print('REAL AUTHENTICATED BLOB PLAY, PAUSE, SEEK PASS')
    page.go_back()
    page.get_by_text('Community feed',exact=True).wait_for(timeout=30000)
    assert page.locator('video').count()==0
    sign_out()
    sign_in('Riya · 2028 / Design')
    page.get_by_text('From the first circuit',exact=False).wait_for(timeout=30000)
    assert page.get_by_text('Development team video demo',exact=True).count()==0
    sign_out()
    sign_in('Dev · 2030 / Development')
    page.get_by_text('Development team video demo',exact=True).wait_for(timeout=30000)
    page.get_by_role('button',name='Watch video',exact=True).click()
    page.locator('video').wait_for(timeout=30000)
    page.wait_for_function("document.querySelector('video')?.readyState >= 2",timeout=30000)
    page.go_back()
    page.get_by_text('Community feed',exact=True).wait_for(timeout=30000)
    sign_out()
    sign_in('Sam · Other organization')
    page.get_by_text('Studio North internal discussion',exact=False).wait_for(timeout=30000)
    assert page.get_by_text('Development team video demo',exact=True).count()==0
    print('SAME-TEAM PLAYBACK; OTHER TEAM/TENANT ISOLATION PASS')
    sign_out()
    sign_in('Aarav · 2028 / Development')
    page.get_by_text('Create',exact=True).click()
    page.get_by_label('Post caption').fill('Automatic cover regression')
    with page.expect_file_chooser() as chooser:
        page.get_by_text('Attach MP4 video',exact=True).click()
    chooser.value.set_files(str(fixture))
    page.get_by_text('Automatic cover preview',exact=True).wait_for(timeout=15000)
    # The backend truly computes the automatic cover; suppress the feed metadata
    # once to exercise client repair. A separate backend test covers legacy rows.
    def hide_metadata(route):
        response=route.fetch()
        data=response.json()
        for post in data.get('posts',[]):
            if post.get('caption')=='Automatic cover regression':
                post.update(hasPoster=False,videoDurationMs=0,videoCoverMs=0)
        route.fulfill(response=response,json=data)
    page.route('**/feed?page=*',hide_metadata)
    with page.expect_response(lambda r:r.request.method=='POST' and r.url.endswith('/posts/video') and r.status==201) as uploaded:
        page.get_by_role('button',name='Publish to community').click()
    auto=uploaded.value.json()['post'];assert auto['hasPoster'] and auto['videoCoverMs']==400 and auto['videoDurationMs']==4000
    page.get_by_text('Automatic cover regression',exact=True).wait_for(timeout=20000)
    page.wait_for_function("document.body.innerText.includes('Automatic cover regression')",timeout=10000)
    page.wait_for_timeout(1700)
    assert any(status==200 and auto['id'] in url for status,url in preview_requests),preview_requests
    assert any(status==200 and auto['id'] in url for status,url in poster_requests),poster_requests
    print('AUTOMATIC POSTER, DURATION AND CLIENT METADATA RECOVERY PASS')
    browser.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1.5)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_default_timeout(10000)
 page.route('http://localhost:3000/',lambda r:r.fulfill(body=Path('dist/index.html').read_text(),content_type='text/html'))
 page.goto('http://localhost:3000/')
 def tap(k):page.locator('[data-id="'+k+'"]').first.tap()
 def snap(k):
  page.wait_for_timeout(450)
  page.screenshot(path='screenshots/'+k+'.jpg',quality=92)
  assert not errors,errors
 def read():return page.evaluate("JSON.parse(localStorage.getItem('stellar-raid.v1'))")
 snap("menu3")
 old=dict(gold=93551,core=173,parts=120,lv=[15,6,4,11],ship=0,best=[200,30,0,0,0,0],clear=4,music=45,fx=30,shake=True)
 page.evaluate("v=>localStorage.setItem('stellar-raid.v1',JSON.stringify(v))",old)
 page.reload();page.wait_for_selector('[data-id=hangar]')
 v=read()
 assert v['lv']==old['lv']+[0] and all(v[k]==old[k] for k in old if k not in ('lv','best'))
 tap('hangar');snap("dock2")
 for i,level in enumerate([1,5,10,15,20,30]):
  tap('tier'+str(level));snap('phase'+str(i))
 tap('ship4');tap('tier30');snap('dragon2');tap('lab');tap('dummy2');tap('mod1');tap('mod7');snap('lab2');tap('fly')
 session=page.context.new_cdp_session(page)
 for typ,x,y in [('touchStart',200,220),('touchMove',250,255),('touchEnd',250,255)]:
  session.send('Input.dispatchTouchEvent',dict(type=typ,touchPoints=[] if typ=='touchEnd' else [dict(x=x,y=y)]))
 tap('skill');page.wait_for_timeout(700);snap('wyrm2');tap('config');tap('backdock')
 assert v==read()
 tap('upgrade');snap('up2');tap('backdock');tap('bulk');page.wait_for_timeout(600);snap('break2');tap('backdock')
 assert read()['lv'][4]==5
 tap('equip');tap('start');page.wait_for_timeout(500);tap('pause');tap('resume');tap('pause');tap('quit');tap('home');tap('settings');tap("quality");tap("fps");tap("numbers");tap("particles");tap("cinematic");assert not read()["cinematic"];tap("numbers");tap("particles");tap("cinematic");tap('home')
 page.set_viewport_size({'width':390,'height':844});tap('hangar');snap('portrait2')
 print('Migration, trial isolation, upgrades, battle, pause, touch, settings OK',errors)
 old.update(clear=5,best=[0,0,0,0,0,987])
 page.evaluate("v=>localStorage.setItem('stellar-raid.v1',JSON.stringify(v))",old)
 page.reload();page.wait_for_selector('[data-id=hangar]')
 assert read()['best'][8]==987
 page.set_viewport_size({"width":844,"height":390})
 tap('stages');snap('campaign3');tap('home')
 tap('hangar')
 for i in [5,6]:
  tap("ship"+str(i));page.wait_for_timeout(550);snap("hangar35-"+str(i));tap("inspect");tap("more");snap("zoom35-"+str(i));tap("backdock")
  assert page.locator('[data-id=upgrade]').count()==0
  assert page.evaluate("document.querySelector('.specs').getBoundingClientRect().bottom >= document.querySelector('[data-id=demo]').getBoundingClientRect().bottom")
  tap("demo");page.wait_for_timeout(480);snap("demo35-"+str(i));tap('config');tap('backdock')
 tap('home');tap('raids');snap('raids');tap('raid2');snap('raid3')
 assert not errors,errors
 print('V3 legends, trials, raid and endless score migration passed')
 b.close()

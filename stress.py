from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1.5)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_default_timeout(10000)
 def tap(k):page.locator('[data-id="'+k+'"]:enabled').tap()
 def snap(k):
  page.wait_for_timeout(400)
  page.screenshot(path='screenshots/v4'+k+'.jpg',quality=93)
 url='http://127.0.0.1:3000/'
 # Compile an instrumented copy in memory only.
 source=Path('src/main.ts').read_text()+'''
 Object.assign(window,{battle:()=>game,launch:(s:number,i=2)=>{data.ship=i;data.lv[2]=30;stage=s;act('start')},stress:()=>{
 const g=game!;g.zone=4;g.boss=g.spawn(4,1040,360,true);g.boss.t=3;g.boss.fire=.5;g.boss.hp=g.boss.max=1000000;g.inv=60
 for(let j=0;j<7;j++)g.fan({x:650,y:j%2?145:565},j,60,.105,20+j*4)
 for(let i of [0,1,1,2,2,3,7,7,13,14])g.gain(i)
 }})'''
 js=subprocess.run(['node_modules/.bin/esbuild','--loader=ts','--bundle'],cwd='.',input=source.replace('from "./','from "./src/'),text=True,capture_output=True,check=True).stdout
 html=Path('dist/index.html').read_text().split(';</script>')[0]
 html=html[:html.index('};',html.index('const assets='))+2]+js+'</script></html>'
 page.route(url,lambda route:route.fulfill(body=html,content_type="text/html"))
 page.goto(url)
 page.wait_for_timeout(900);snap("home");tap("hangar");tap("ship7");page.wait_for_timeout(600);snap("dragon");tap("demo");tap("epoch");snap("epoch");tap("config");tap("backdock");tap("home")
 tap('stages');tap('start')
 page.evaluate("battle().xp=100")
 snap('pick');tap('refresh');tap('refresh')
 assert page.locator('[data-id=refresh]').is_disabled()
 tap('pick1')
 page.evaluate("const g=battle();g.m[3]=2;g.m[7]=1;g.m[13]=2;g.roll();g.offers=[3,7,13];g.state='pick'")
 snap("evolution");tap("pick0")
 for i in [5,6,7]:
  page.evaluate('i=>{launch(i,i);const g=battle();g.boss=g.spawn(i,1040,360,true);g.boss.fire=.35;g.boss.t=1.1}',i)
  page.wait_for_timeout(800);tap('skill');page.wait_for_timeout(340);snap('battle'+str(i))
  page.evaluate('i=>{launch(4,i);stress()}',i)
  snap('stress'+str(i));assert page.evaluate('battle().id')==i
  print('Ship',i,page.evaluate("""async()=>{let t=[],n=0;for(let i=0;i<=180;i++){t.push(await new Promise(requestAnimationFrame));n+=battle().foes.items.length}return [180000/(t.at(-1)-t[0]),Math.max(...t.slice(1).map((v,j)=>v-t[j])),n/t.length]}"""))
 page.evaluate("launch(4);stress()")
 snap('stress')
 print(page.evaluate("""async()=>{let times=[],n=0;for(let i=0;i<181;i++){times.push(await new Promise(requestAnimationFrame));n+=battle().foes.items.length}return [180000/(times.at(-1)-times[0]),Math.max(...times.slice(1).map((t,i)=>t-times[i])),n/181]}"""))
 page.evaluate("launch(4);stress();battle().foes.items.length=0;battle().m.fill(0);battle().volley=3")
 page.wait_for_timeout(450);snap('danger')
 page.evaluate("battle().finish(false)")
 tap("home");page.evaluate("const k='stellar-raid.v1';let v=JSON.parse(localStorage.getItem(k));v.clear=8;v.dragon=200;v.ship=7;localStorage.setItem(k,JSON.stringify(v))");page.reload();tap("exp");tap("begin");snap("map");tap("way0");page.reload();tap("exp");tap("fight")
 page.evaluate("(()=>{const g=battle();g.run.kind=7;g.wave=8;g.delay=0;g.boss=g.spawn(5,1040,360,true);g.boss.fire=.1})()");snap("boss")
 cdp=page.context.new_cdp_session(page)
 def touch(kind,pts):
  cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[{"x":x,"y":y,"id":i} for i,(x,y) in enumerate(pts)]})
 rect=page.locator("#skill").bounding_box()
 touch("touchStart",[(170,170)])
 touch("touchMove",[(200,165)])
 touch("touchStart",[(200,165),(rect['x']+30,rect['y']+10)])
 touch("touchEnd",[])
 assert page.evaluate("battle().cd>0&&battle().x>200")
 print("Double touch OK")
 page.evaluate("(()=>{let k='stellar-raid.v1',v=JSON.parse(localStorage[k]);v.run.route=[];localStorage[k]=JSON.stringify(v)})()")
 page.reload();tap('exp');tap('fight')
 assert page.evaluate("battle().run.step===0")
 print("Recovery OK")
 for i in [11,12,13,14]:
  page.evaluate("""i=>{const g=battle();g.inv=60;g.run.step=[5,11,17,3][i-11];g.run.kind=i===14?6:7;g.zone=[5,6,7,9][i-11];g.wave=8;g.boss=g.spawn(g.zone,1040,360,true);g.boss.phase=i===14?4:2;g.boss.fire=.02;g.volley=0;g.boss.hp=g.boss.max=1e7;g.m.fill(0);g.bullets.items.length=0;g.foes.items.length=0;g.enemies.items=[g.boss];g.zones=[];g.lanes=[]}""",i)
  snap("boss"+str(i))
  assert page.evaluate("battle().bossId") == i
 print("All boss renders OK")
 print('errors',errors)
 assert not errors
 b.close()

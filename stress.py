from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1.5)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_default_timeout(10000)
 def tap(k):page.locator('[data-id="'+k+'"]').tap()
 def snap(k):
  page.wait_for_timeout(400)
  page.screenshot(path='screenshots/v35'+k+'.jpg',quality=93)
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
 tap('stages');tap('start')
 page.evaluate("battle().xp=100")
 snap('pick');tap('refresh');tap('refresh')
 assert page.locator('[data-id=refresh]').is_disabled()
 tap('pick1')
 for i in [5,6]:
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
 print('errors',errors)
 assert not errors
 b.close()

"""Check camera continuity against the running local Vite app.

Requires Python Playwright and Microsoft Edge.
Usage: npm run dev, then python tools/check_camera_motion.py
"""
from playwright.sync_api import sync_playwright
import math

def sub(a,b):return [x-y for x,y in zip(a,b)]
def norm(a):return math.sqrt(sum(x*x for x in a))
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True)
 for width,height in [(1280,900),(390,844)]:
  page=b.new_page(viewport={'width':width,'height':height})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:5175/?seek=0&pause',wait_until='networkidle')
  page.wait_for_function('document.fonts.size>=30')
  page.evaluate('''async()=>{const gsapUrl=performance.getEntriesByType('resource').map(r=>r.name).find(u=>u.includes('/gsap.js'));const {gsap}=await import(gsapUrl);window.tl=gsap.globalTimeline.getChildren().find(t=>Math.abs(t.duration()-35.2)<.01);const fiberUrl=performance.getEntriesByType('resource').map(r=>r.name).find(u=>u.includes('/@react-three_fiber.js'));const {_roots}=await import(fiberUrl);window.s=_roots.get(document.querySelector('canvas')).store.getState();s.scene.traverse(o=>{if(o.geometry?.isInstancedBufferGeometry)window.u=o.material.uniforms})}''')
  def at(t):
   return page.evaluate('''async t=>{tl.time(t,false);u.uTime.value=t;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {eye:s.camera.position.toArray(),q:s.camera.quaternion.toArray(),bloom:u.uBloom.value}}''',t)
  approach=page.evaluate("async()=> (await import('/src/animations/growthTimeline.js')).WORD_APPROACH_START")
  stats=[]
  for t in [10,approach,20.1,20.65,22.45,28.8,30.7,33.2]:
   h=.005;a,c,d=[at(v) for v in [t-h,t,t+h]]
   left=[v/h for v in sub(c['eye'],a['eye'])];right=[v/h for v in sub(d['eye'],c['eye'])]
   stats.append({'time':t,'speed_before':round(norm(left),3),'speed_after':round(norm(right),3),'velocity_change':round(norm(sub(left,right)),3)})
   assert norm(sub(left,right))<.3,stats[-1]
   # Quaternion signs are equivalent; align them before comparing rotation rates.
   qa,qc,qd=a['q'],c['q'],d['q']
   if sum(x*y for x,y in zip(qa,qc))<0:qa=[-x for x in qa]
   if sum(x*y for x,y in zip(qd,qc))<0:qd=[-x for x in qd]
   qleft=[x/h for x in sub(qc,qa)];qright=[x/h for x in sub(qd,qc)]
   assert norm(sub(qleft,qright))<.15,('rotation discontinuity',t,qleft,qright)
   if t>=approach:assert norm(left)>.025 and norm(right)>.025,stats[-1]
   if t==approach:assert .699<c['bloom']<.701
   if t in [approach,20.1,20.65,22.45]:
    aa,dd=at(t-2*h),at(t+2*h)
    acceleration_before=[(x-2*y+z)/(h*h) for x,y,z in zip(c['eye'],a['eye'],aa['eye'])]
    acceleration_after=[(x-2*y+z)/(h*h) for x,y,z in zip(dd['eye'],d['eye'],c['eye'])]
    assert norm(sub(acceleration_before,acceleration_after))<.8,('braking jerk',t,acceleration_before,acceleration_after)
   if t in [20.1,20.65,22.45]:assert min(norm(left),norm(right))>.2,('reading almost stops',t)
  print(width,stats,flush=True)
  # A former lookAt singularity at ~21.9s flipped the English approach by
  # almost 180 degrees. Checking only the rail endpoints cannot detect it.
  frames=[at(20.65+i*.025) for i in range(73)]
  turns=[2*math.acos(min(1,abs(sum(x*y for x,y in zip(a['q'],b['q'])))))/.025
    for a,b in zip(frames,frames[1:])]
  assert max(turns)<4,('English approach rotation spike',max(turns))
  print(width,'English maximum turn',round(max(turns),3),'rad/s',flush=True)
  # Fresh forward seek around the intentional cut. Both rise and orbit begin on frame one.
  a=at(23.1);c=at(23.11);d=at(23.2)
  assert c['eye'][1]-a['eye'][1]>.005 and d['eye'][1]-a['eye'][1]>.07
  assert norm(sub(c['eye'],a['eye']))>.01
  # Check every frame after the cut, not just the first upward displacement.
  frames=[at(23.1+i/60) for i in range(25)]
  speeds=[60*norm(sub(v['eye'],u['eye'])) for u,v in zip(frames,frames[1:])]
  assert min(speeds)>1 and max(speeds)/min(speeds)<1.15,('uneven base rise',speeds)
  assert all(v['eye'][1]>u['eye'][1] for u,v in zip(frames,frames[1:])), 'base rise stopped'
  assert not errors,errors
  page.close()
 b.close()
print('PASS: bloom70 start, continuous velocity/phrase acceleration, no English rotation flip, moving reading beats, even immediate base rise, desktop/mobile',flush=True)

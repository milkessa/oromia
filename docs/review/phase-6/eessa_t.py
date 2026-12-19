import json, datetime, urllib.parse, sys
from playwright.sync_api import sync_playwright
B='http://localhost:8767'
T=datetime.date.today(); D=lambda n:(T+datetime.timedelta(days=n)).isoformat()
FIX={"events":[
 {"id":"buna-sat","title":"Coffee and Afaan Oromoo practice","type":"coffee","date":D(-7),"repeat":"weekly","start":"18:00","end":"20:00","city":"finfinnee","venue":"Test café, Piassa","free":True,"about":"A relaxed weekly coffee where learners and speakers practise together.","languages":"Afaan Oromoo, English","audience":"Everyone","group":"https://t.me/example","organiser":"Test organiser","contact":"@example"},
 {"id":"football-adama","title":"Five-a-side football","type":"sport","date":D(3),"start":"07:30","city":"adama","venue":"Test pitch","free":False,"price":"50 birr","about":"Friendly football for anyone who wants a game, all levels welcome.","audience":"Young people"},
 {"id":"online-diaspora","title":"Diaspora video call","type":"diaspora","date":D(6),"start":"21:00","online":True,"free":True,"about":"Meet others planning a trip home this year and share tips."},
 {"id":"old","title":"Past event","type":"music","date":D(-3),"start":"10:00","city":"jimma","venue":"x","free":True,"about":"should not show at all in the list"}]}
errs=[]; posted=[]; ok=lambda c,m: print(('PASS ' if c else 'FAIL ')+m)
with sync_playwright() as p:
  b=p.chromium.launch()
  def page(fix=True, **kw):
    c=b.new_context(service_workers='block', **kw); pg=c.new_page()
    pg.on('console', lambda m: m.type=='error' and 'fonts.g' not in m.text and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    if fix: pg.route('**/data/meetups.json*', lambda r: r.fulfill(body=json.dumps(FIX), content_type='application/json'))
    pg.route('**/docs.google.com/**', lambda r: (posted.append(r.request.post_data), r.fulfill(status=200, body='ok')))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    return c,pg
  c,pg=page(viewport={'width':1280,'height':900}, timezone_id='Africa/Addis_Ababa')
  pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-card')
  ok(pg.locator('.eessa-card').count()==3, 'three upcoming events, past one hidden: %d'%pg.locator('.eessa-card').count())
  ok(pg.locator('.eessa-card').first.get_attribute('id')=='e-buna-sat', 'weekly event comes first, today')
  pg.get_by_role('button', name='Today', exact=True).click(); ok(pg.locator('.eessa-card').count()==1, 'Today filter')
  pg.get_by_role('button', name='Any time', exact=True).click()
  pg.check('#f-free'); ok(pg.locator('.eessa-card').count()==2, 'Free only'); pg.uncheck('#f-free')
  pg.select_option('#f-city','online'); ok(pg.locator('.eessa-card').count()==1, 'Online filter'); pg.select_option('#f-city','')
  pg.select_option('#f-type','sport'); ok(pg.locator('.eessa-card').count()==1, 'Kind filter'); pg.select_option('#f-type','')
  card=pg.locator('#e-buna-sat')
  ok('12:00 Ethiopian time, evening' in card.inner_text(), 'Ethiopian time shown')
  card.get_by_role('button', name='I’m going').click()
  ok(pg.locator('#e-buna-sat [aria-pressed="true"]').count()==1 and pg.is_visible('#mine'), 'Going marked, My plans visible')
  pg.locator('#e-buna-sat').get_by_role('button', name='Invite friends').click()
  wa=pg.locator('#e-buna-sat .eessa-share a').first.get_attribute('href')
  ok('wa.me' in wa and 'eessa%23e%3Dbuna-sat' in wa, 'WhatsApp invite has link')
  pg.locator('#e-buna-sat summary').click()
  g=pg.locator('#e-buna-sat .eessa-cal-menu a').first.get_attribute('href')
  ok('T150000Z' in g and 'T170000Z' in g, 'Google Calendar time in UTC (18:00 EAT = 15:00Z)')
  with pg.expect_download() as dl: pg.locator('#e-buna-sat .eessa-cal-menu a').nth(1).click()
  ics=open(dl.value.path()).read(); ok('RRULE:FREQ=WEEKLY' in ics and 'DTSTART:' in ics, 'ics file with weekly repeat')
  ok(pg.locator('#e-buna-sat a[href="https://t.me/example"]').count()==1, 'group chat link')
  pg.reload(); pg.wait_for_selector('.eessa-card')
  ok('Coffee and Afaan' in pg.inner_text('#mine'), 'Going kept after reload')
  pg.goto(B+'/my'); pg.wait_for_timeout(800); ok('Coffee and Afaan' in pg.inner_text('main'), 'My Oromiyaa shows the plan')
  pg.goto(B+'/eessa#e=online-diaspora'); pg.wait_for_selector('.is-target'); ok(pg.locator('#e-online-diaspora.is-target').count()==1, 'deep link highlights')
  # form
  pg.goto(B+'/eessa#add'); pg.wait_for_selector('.eessa-form')
  pg.get_by_role('button', name='Send for review').click(); ok('Give your event a name' in pg.inner_text('.eessa-msg'), 'empty form message')
  pg.fill('#a-title','Test hike to Wanchi'); pg.select_option('#a-type','outdoors'); pg.fill('#a-date',D(10)); pg.fill('#a-start','06:30')
  pg.select_option('#a-city','other'); ok(pg.is_visible('#a-town'), 'other town box'); pg.fill('#a-town','Waliso'); pg.fill('#a-venue','Bus station gate')
  pg.uncheck('#a-free'); pg.get_by_role('button', name='Send for review').click(); ok('price' in pg.inner_text('.eessa-msg'), 'price needed')
  pg.fill('#a-price','300 birr transport'); pg.fill('#a-about','A day hike with lunch by the crater lake, back by evening.')
  pg.locator('.eessa-form .pill', has_text='English').click()
  pg.fill('#a-org','Test Org'); pg.fill('#a-priv','0911000000'); pg.check('#a-agree')
  pg.get_by_role('button', name='Send for review').click(); pg.wait_for_selector('.eessa-sent')
  body=urllib.parse.unquote_plus(posted[-1] or '')
  ok('PRIVATE, do not publish: 0911000000' in body and 'id: test-hike-to-wanchi-' in body and 'Event (Eessa haa deemnu)' in body, 'form sent with structured details')
  ok('sent for review' in pg.inner_text('#mine').lower(), 'pending event shown in My plans')
  # holiday prefill
  pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-day'); pg.locator('.eessa-day .linkish').first.click()
  ok(pg.input_value('#a-date')!='' and pg.input_value('#a-title').endswith('meetup'), 'Plan a meetup prefills form')
  c.close()
  # real empty list
  c,pg=page(fix=False, viewport={'width':390,'height':844}); pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-empty')
  ok('No community events listed yet' in pg.inner_text('#list'), 'empty state on real data'); c.close()
  # screenshots
  out='/tmp/claude-0/s/510739532487/scratchpad/p6/'
  for name,kw,lang in [('phone-light',{'color_scheme':'light'},'en'),('phone-dark',{'color_scheme':'dark'},'en'),('phone-om',{'color_scheme':'light'},'om'),('phone-ar',{'color_scheme':'dark'},'ar')]:
    c,pg=page(viewport={'width':390,'height':844}, device_scale_factor=2, **kw)
    pg.add_init_script("localStorage.setItem('oromia.lang', JSON.stringify('%s')); localStorage.setItem('oromia.going', JSON.stringify({'buna-sat':{title:'Coffee and Afaan Oromoo practice',date:'%s',start:'18:00',where:''}}))"%(lang,D(0)))
    pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-card'); pg.wait_for_timeout(900)
    w=pg.evaluate('document.documentElement.scrollWidth'); ok(w<=390, name+' no sideways scroll (%d)'%w)
    pg.screenshot(path=out+name+'.png', full_page=True); c.close()
  b.close()
print('ERRORS', errs)

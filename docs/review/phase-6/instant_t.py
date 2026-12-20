import json, datetime, urllib.parse, csv, io
from playwright.sync_api import sync_playwright
B='http://localhost:8767'
T=datetime.date.today(); D=lambda n:(T+datetime.timedelta(days=n)).isoformat()
US=lambda n:(T+datetime.timedelta(days=n)).strftime('%-m/%-d/%Y')
CSVURL='https://docs.google.com/spreadsheets/d/e/TEST/pub?gid=1&single=true&output=csv'
FORM='https://docs.google.com/forms/d/e/TESTFORM/viewform?usp=pp_url&'+'&'.join('entry.%d=x'%(1000+i) for i in range(19))
hdr=['Sent','Title','Kind','Date','Repeat','Start','End','Online','City','Venue','Map link','Free','Price','About','Languages','Audience','Group chat link','Organiser','Public contact']
rows=[hdr,
 ['12/19/2026 10:00:00','Jimma coffee, "buna" circle','coffee',D(2),'once','17:30','','no','jimma','Hotel garden','https://maps.app.goo.gl/abc','yes','','Line one\nLine two, with a comma.','Afaan Oromoo','Everyone','https://t.me/jimmabuna','Caalaa','@caalaa'],
 ['12/19/2026 11:00:00','US-format date and PM time','music',US(4),'once','6:30:00 PM','','no','adama','Hall','','no','100 birr','Music night for everyone in town.','','Everyone','https://evil.example.com/join','Org',''],
 ['12/19/2026 12:00:00','Broken row','sport','not a date','','','','no','','','','yes','','x','','','','',''],
 ['12/19/2026 12:00:00','Weird kind','hacking',D(5),'','09:00','','yes','','','','yes','','Online thing for everyone.','','Admins','','X','']]
buf=io.StringIO(); csv.writer(buf).writerows(rows); CSVTXT=buf.getvalue()
posted=[]; errs=[]; ok=lambda c,m: print(('PASS ' if c else 'FAIL ')+m)
with sync_playwright() as p:
  b=p.chromium.launch()
  def ctx(instant=True, **kw):
    c=b.new_context(service_workers='block', **kw); pg=c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    if instant:
      def cj(r):
        d=json.loads(r.fetch().text()); d['events_form_link']=FORM; d['events_csv']=CSVURL
        r.fulfill(body=json.dumps(d), content_type='application/json')
      pg.route('**/data/contribute.json*', cj)
    def g(r):
      if 'output=csv' in r.request.url: r.fulfill(body=CSVTXT, content_type='text/csv', headers={'Access-Control-Allow-Origin':'*'})
      else: posted.append((r.request.url, r.request.post_data)); r.fulfill(status=200, body='ok')
    pg.route('**/docs.google.com/**', g)
    return c,pg
  c,pg=ctx(viewport={'width':1280,'height':900}, timezone_id='Africa/Addis_Ababa')
  pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-card'); pg.wait_for_timeout(500)
  titles=pg.locator('.eessa-card h3').all_inner_texts()
  ok(titles==['Jimma coffee, "buna" circle','US-format date and PM time','Weird kind'], 'sheet events parsed, broken row dropped: %s'%titles)
  ok('Not checked by the team' in pg.inner_text('.eessa-card >> nth=0'), 'community label shown')
  ok('Line one\nLine two, with a comma.' in pg.inner_text('.eessa-card >> nth=0'), 'quoted CSV with newline and comma')
  c2=pg.locator('.eessa-card').nth(1).inner_text()
  ok('18:30' in c2 and 'Join the group chat' not in c2, 'PM time converted; bad group link dropped')
  c3=pg.locator('.eessa-card').nth(2).inner_text()
  ok('Everyone' not in pg.locator('.eessa-card').nth(2).locator('.eessa-tags').inner_text() and 'Admins' not in c3, 'unknown audience/kind not shown')
  ok('as soon as you send it' in pg.inner_text('#add-lede'), 'form says it goes on the page at once')
  # deep link to a sheet event
  cid=pg.locator('.eessa-card').first.get_attribute('id')
  pg.goto(B+'/eessa#'+'e='+cid[2:]); pg.wait_for_selector('.is-target'); ok(pg.locator('#'+cid+'.is-target').count()==1, 'deep link to sheet event')
  # send one
  pg.goto(B+'/eessa#add'); pg.wait_for_selector('.eessa-form'); pg.wait_for_timeout(400)
  pg.fill('#a-title','Ambo hike'); pg.select_option('#a-type','outdoors'); pg.fill('#a-date',D(9)); pg.fill('#a-start','07:00')
  pg.select_option('#a-city','ambo') if pg.locator('#a-city option[value="ambo"]').count() else pg.select_option('#a-city','adama')
  pg.fill('#a-venue','Ambo University gate'); pg.fill('#a-about','Morning hike to the hot springs and back by lunch.')
  pg.fill('#a-group','https://evil.example.com/x'); pg.fill('#a-org','Gammachuu'); pg.fill('#a-priv','0911000000'); pg.check('#a-agree')
  pg.get_by_role('button', name='Add it to the page').click(); ok('Telegram, WhatsApp or Facebook' in pg.inner_text('.eessa-msg'), 'odd group link refused')
  pg.fill('#a-group','https://t.me/ambohike'); pg.get_by_role('button', name='Add it to the page').click(); pg.wait_for_selector('.eessa-sent')
  url,body=posted[-1]; q=urllib.parse.parse_qs(body)
  ok('TESTFORM/formResponse' in url and q['entry.1000']==['Ambo hike'] and q['entry.1001']==['outdoors'] and q['entry.1018']==['0911000000'] and q['entry.1006']==['no'], 'posted to events form in order')
  ok('Your event is on the page' in pg.inner_text('.eessa-sent'), 'instant success message')
  ok(pg.locator('.eessa-card h3', has_text='Ambo hike').count()==1 and 'Just added by you' in pg.inner_text('.eessa-card:has-text("Ambo hike")'), 'own event shows at once')
  pg.locator('.eessa-sent a').click(); pg.wait_for_timeout(600); ok(pg.locator('.eessa-card.is-target h3').inner_text()=='Ambo hike', 'See your event jumps to it')
  # after reload: from local copy; and dedupe when the sheet has it
  rows.append(['12/20/2026 10:00:00','Ambo hike','outdoors',D(9),'once','07:00','','no','adama','Ambo University gate','','yes','','Morning hike to the hot springs and back by lunch.','','Everyone','https://t.me/ambohike','Gammachuu',''])
  buf=io.StringIO(); csv.writer(buf).writerows(rows); CSVTXT=buf.getvalue()
  pg.reload(); pg.wait_for_selector('.eessa-card'); pg.wait_for_timeout(600)
  ok(pg.locator('.eessa-card h3', has_text='Ambo hike').count()==1 and 'Just added' not in pg.inner_text('.eessa-card:has-text("Ambo hike")'), 'no duplicate once the sheet has it')
  ok('added by you' in pg.inner_text('#mine').lower(), 'My plans: Added by you')
  c.close()
  # sheet unreachable: page still works
  c,pg=ctx(viewport={'width':390,'height':844}); pg.unroute('**/docs.google.com/**'); pg.route('**/docs.google.com/**', lambda r: r.abort())
  pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-empty'); ok(True, 'sheet down: empty state, no crash'); c.close()
  # screenshot
  c,pg=ctx(viewport={'width':390,'height':844}, device_scale_factor=2)
  pg.goto(B+'/eessa'); pg.wait_for_selector('.eessa-card'); pg.wait_for_timeout(800)
  pg.screenshot(path='/tmp/claude-0/s/510739532487/scratchpad/p6/instant-phone.png', full_page=True); c.close()
  b.close()
print('PAGE ERRORS', errs)

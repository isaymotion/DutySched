"""Rules model test (1.10.0+): three duty rows with weekend hours, OPU calendar on set weekdays, monthly posts, week calendar, published copy. Made-up names only.
Usage: python3 qa/rules_test.py /path/to/checkout    Pass = every line ok, FAILED [], ERRORS []."""
import subprocess, sys, os, json, time
from playwright.sync_api import sync_playwright
APP = os.path.abspath(sys.argv[1]); OUT = os.environ.get('QA_OUT', '/tmp/qa'); os.makedirs(OUT, exist_ok=True); URL = 'http://localhost:8770'; errs = []; fails = []
def ok(n, c, x=''): print(('ok   ' if c else 'FAIL ') + n, x); c or fails.append(n)
def R(i, n, y, **k): return dict(dict(id=i, name=n, short='', email='', year=y, activeFrom='', activeUntil='', chiefFrom='', chiefUntil='', note=''), **k)
NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa']
ROS = [R('r%d' % i, 'Test ' + n, 1 + i % 3) for i, n in enumerate(NAMES)] + [R('x', 'Test Chief', 3, chiefFrom='2027-01-01')]   # r0, r3, … first years; r1, r4, … second; r2, r5, … third
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8770', '-d', APP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    def dev(w, h):
        c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', accept_downloads=True); c.add_init_script("if(!localStorage.getItem('duty:v1:roster')){localStorage.setItem('duty:v1:roster',%s);}" % json.dumps(json.dumps(ROS)))
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('dialog', lambda d: d.accept()); g.goto(URL + '/#/month/2027-01'); g.wait_for_timeout(500); return g
    def tap(g, key): g.locator('[data-duty="%s"]:visible' % key).first.click(); g.wait_for_timeout(150)
    def row(g, who): return g.locator('.ddlg [data-who="%s"]' % who)
    def done(g): g.locator('.ddlg [data-close]').click(); g.wait_for_timeout(150)
    def get(g, k): return json.loads(g.evaluate("localStorage.getItem('duty:v1:%s')" % k) or 'null')
    for name, g in (('desk', dev(1280, 900)), ('phone', dev(390, 844))):
        # January 2027: 19 working days and 12 weekend or holiday days. JROD 1 31 + JROD 2 12 + SROD 31 = 74; OPU rows on 15 Mon/Tue/Wed/Fri working days x 3 = 45
        ok(name + ' default rows add up', '0 of 119' in g.inner_text('.dstat'), g.inner_text('.dstat'))
        if name == 'desk':
            ok('desk two grids: 3 duty rows, 3 OPU rows without weekends', g.locator('#dgrid tbody tr').count() == 3 and g.locator('.dgrid').nth(1).locator('tbody tr').count() == 3 and g.locator('.dgrid').nth(1).locator('thead th').count() == 20)
            ok('desk row shows both sets of hours', '17:00–08:00 · weekends, holidays 08:00–08:00' in g.inner_text('#dgrid'))
        tap(g, 's-jrod1|2027-01-05'); ok(name + ' weekday duty: 5 pm to 8 am', '17:00–08:00' in g.inner_text('.ddlg__head')); ok(name + ' third year warned off JROD', 'not set to take JROD 1' in row(g, 'r2').inner_text()); row(g, 'r0').click(); done(g)
        tap(g, 's-jrod1|2027-01-09'); ok(name + ' Saturday duty: 8 am to 8 am', '08:00–08:00' in g.inner_text('.ddlg__head')); done(g)
        tap(g, 's-jrod2|2027-01-05'); ok(name + ' second JROD on a weekday can be added', '0 of 0' in g.inner_text('.ddlg__head') and 'Already has JROD 1' in row(g, 'r0').inner_text()); row(g, 'r3').click(); done(g)
        ok(name + ' extra JROD does not change the count', '1 of 119' in g.inner_text('.dstat') and get(g, 'duty')['2027-01']['a']['s-jrod2|2027-01-05'] == ['r3'])
        tap(g, 's-opu-sr|2027-01-05'); ok(name + ' OPU the same day as a duty is fine', row(g, 'r0').count() == 1 and 'Already' not in row(g, 'r1').inner_text() and 'first year is not set' in row(g, 'r0').inner_text()); row(g, 'r1').click(); done(g)
        ok(name + ' no OPU cell on Thursday or holiday', g.locator('[data-duty="s-opu-sr|2027-01-07"]:visible').count() == (1 if name == 'desk' else 0) and g.locator('[data-duty="s-opu-sr|2027-01-11"]:visible').count() == 0)
        # posts of the month
        ok(name + ' 14 default posts', g.locator('[data-post]').count() == 14)
        g.locator('[data-post="er-triage"]').click(); g.wait_for_timeout(150); pw = lambda w: g.locator('.ddlg [data-pwho="%s"]' % w)
        ok(name + ' chief can hold a post', pw('x').count() == 1); pw('r2').click(); pw('r2').click(); pw('r5').click(); pw('r5').click(); pw('r5').click(); pw('r8').click()
        ok(name + ' tap goes round: whole month, 1-15, 16-31', '1–15' in pw('r2').inner_text() and '16–31' in pw('r5').inner_text() and 'whole month' in pw('r8').inner_text())
        pw('r8').click(); pw('r8').click(); pw('r8').click(); ok(name + ' fourth tap takes it off', pw('r8').get_attribute('aria-pressed') == 'false'); done(g)
        a = get(g, 'duty')['2027-01']['a']; ok(name + ' posts saved with the month', a.get('p-er-triage~a|2027-01-01') == ['r2'] and a.get('p-er-triage~b|2027-01-16') == ['r5'] and 'p-er-triage|2027-01-01' not in a)
        ok(name + ' shown on the post', 'Test Charlie (1–15), Test Foxtrot (16–31)' in g.locator('[data-post="er-triage"]').inner_text().replace('\n', ' '))
        g.click('#d-auto'); g.wait_for_timeout(1500); a = get(g, 'duty')['2027-01']['a']
        ok(name + ' auto-draft fills both calendars', '119 of 119' in g.inner_text('.dstat') and '0 warnings' in g.inner_text('.dstat'), g.inner_text('.dstat') + ' | ' + g.inner_text('#d-astatus'))
        ok(name + ' weekdays get one JROD, weekends two', sum(k.startswith('s-jrod2') for k in a) == 13 and all(len(v) == 1 for k, v in a.items() if k.startswith('s-')))
        ok(name + ' SROD only second and third years; senior screener too', all(int(w[1:]) % 3 != 0 for k, v in a.items() if k.startswith(('s-srod', 's-opu-sr')) for w in v))
        ok(name + ' OPU never on Thursday, weekend or holiday', not any(k.startswith('s-opu') and k[-10:] in ('2027-01-07', '2027-01-14', '2027-01-21', '2027-01-28', '2027-01-01', '2027-01-11', '2027-01-09') for k in a))
        t = [r.split('\t') for r in g.inner_text('.dtally').split('\n')][1:]; du = [int(r[1]) for r in t]; ok(name + ' tally: duties and OPU apart', sum(du) == 75 and sum(int(r[4]) for r in t) == 45 and max(du) - min(du) <= 3, sorted(du))
        txt = g.input_value('#d-text'); ok(name + ' text has the duties and the posts', '*Sat 9 Jan*\nJROD 1: Test ' in txt and 'Senior Screener: Test ' in txt and '*Posts this month*\nER/Triage: Test Charlie (1–15), Test Foxtrot (16–31)' in txt)
        g.select_option('#d-who', 'r2'); ok(name + ' own text ends with own post', g.input_value('#d-text').rstrip().endswith('*Posts this month*\nER/Triage (1–15)'))
        g.select_option('#d-who', '')
        with g.expect_download() as d: g.click('#d-ics')
        ics = open(d.value.path(), newline='').read(); ok(name + ' calendar file: weekday 5 pm (09:00 UTC) to next 8 am, Saturday from 8 am, OPU 8 to 5', 'DTSTART:20270105T090000Z\r\nDTEND:20270106T000000Z\r\nSUMMARY:Duty: JROD 1' in ics and 'DTSTART:20270109T000000Z\r\nDTEND:20270110T000000Z\r\nSUMMARY:Duty: JROD 1' in ics and 'DTSTART:20270105T000000Z\r\nDTEND:20270105T090000Z\r\nSUMMARY:Duty: Senior Screener' in ics and 'post' not in ics.lower().replace('postal', ''))
        if name == 'desk':
            wk = g.locator('.wk'); ok('desk week calendar: Monday to Sunday, then OPU Monday to Friday', wk.count() == 2 and wk.nth(0).locator('thead th').count() == 8 and wk.nth(1).locator('thead th').count() == 6 and wk.nth(0).locator('.wk__dates').count() == 5 and 'Monday' in wk.nth(0).inner_text())
            ok('desk by-resident uses short codes', 'J1 = JROD 1' in g.inner_text('.dwho-h') and g.locator('.dwho td.is-on').first.inner_text() in ('J1', 'J2', 'S', 'SS', 'JS', 'T', 'J1 SS', 'J1 JS', 'J1 T', 'S SS', 'S JS', 'S T', 'J2 JS', 'J2 T'))
            g.locator('.dwk').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/rules-cal-desk.png', full_page=True)
            g.emulate_media(media='print'); g.pdf(path=OUT + '/rules-print.pdf', prefer_css_page_size=True); g.emulate_media(media='screen')
        else: ok('phone week calendar is for print only', not g.locator('.dwk').is_visible()); g.screenshot(path=OUT + '/rules-phone.png')
        pub = g.evaluate("(function(){var d=JSON.parse(localStorage.getItem('duty:v1:duty'))['2027-01'].a; return Object.keys(d).length})()")
        g.click('#d-clear'); g.wait_for_timeout(300); a = get(g, 'duty')['2027-01']['a']; ok(name + ' clear keeps the posts', sorted(a) == ['p-er-triage~a|2027-01-01', 'p-er-triage~b|2027-01-16'])
        g.goto(URL + '/#/rules'); g.wait_for_timeout(300); ok(name + ' editor: 6 rows, weekend hours, weekdays, posts list', g.locator('[data-slot]').count() == 6 and g.locator('[data-slot="s-jrod1"] [name=startOff]').input_value() == '08:00' and not g.locator('[data-slot="s-opu-tc"] [name=d4]').is_checked() and g.locator('[data-slot="s-srod"] [name=d4]').is_checked() and g.input_value('#d-posts').count('\n') == 13)
        g.locator('[data-slot="s-opu-tc"] [name=d4]').check(); g.locator('[data-slot="s-jrod1"] [name=endOff]').fill('07:00'); g.fill('#d-posts', 'Wards\nER/Triage\n\nwards'); g.locator('[data-confirm]').click(); g.wait_for_timeout(300); r = get(g, 'rules')
        ok(name + ' editor saves them', [x for x in r['slots'] if x['id'] == 's-opu-tc'][0]['days'] == [] and r['slots'][0]['endOff'] == '07:00' and r['slots'][0]['group'] == 'duty' and r['posts'] == [{'id': 'wards', 'name': 'Wards'}, {'id': 'er-triage', 'name': 'ER/Triage'}], r['posts'])
        ok(name + ' saving rules keeps the posts of the month', 'p-er-triage~a|2027-01-01' in get(g, 'duty')['2027-01']['a'])
        g.goto(URL + '/#/month/2027-01'); g.wait_for_timeout(300); ok(name + ' month follows: Thursday teleconsult counts, 2 posts', '0 of 123' in g.inner_text('.dstat') and g.locator('[data-post]').count() == 2, g.inner_text('.dstat'))
        ok(name + ' no sideways scroll', not g.evaluate('document.documentElement.scrollWidth>innerWidth'))
    # a resident reading a published month: posts arrive inside the shifts list
    DOC = {'v': 1, 'month': '2027-01', 'published': '2026-12-26T02:00:00.000Z', 'by': 'u', 'note': '', 'slots': [{'id': 's-jrod1', 'post': 'JROD 1', 'group': 'duty', 'type': 'night', 'start': '17:00', 'end': '08:00', 'startOff': '08:00', 'endOff': '08:00', 'need': 1, 'needOff': 1, 'years': [1, 2], 'days': []}],
           'people': [{'key': 'k1', 'name': 'Test Alpha', 'short': 'Alpha', 'year': 1}, {'key': 'k2', 'name': 'Test Bravo', 'short': 'Bravo', 'year': 2}],
           'shifts': [{'date': '2027-01-05', 'slot': 's-jrod1', 'post': 'JROD 1', 'type': 'night', 'start': '17:00', 'end': '08:00', 'who': ['k1']}, {'date': '2027-01-16', 'slot': 'p-opu~b', 'post': 'OPU', 'type': 'post', 'start': '', 'end': '', 'who': ['k2']}, {'date': '2027-01-01', 'slot': 'p-fw-inf-ccu', 'post': 'FW/Inf/CCU', 'type': 'post', 'start': '', 'end': '', 'who': ['k1']}]}
    c = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block'); c.route('**/vendor/**', lambda r: r.abort()); c.add_init_script("localStorage.setItem('duty:v1:cloud',%s);localStorage.setItem('duty:v1:pubs',%s);" % (json.dumps(json.dumps({'state': 'member', 'code': 'TESTCODE', 'admin': False, 'name': 'Test'})), json.dumps(json.dumps({'2027-01': DOC}))))
    g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL + '/#/month/2027-01'); g.wait_for_timeout(700); m = g.inner_text('main')
    ok('reader: duty, posts and calendar from the published copy, nothing to tap', 'Published' in m and g.locator('.dpost').count() == 2 and 'Bravo (16–31)' in g.inner_text('.dposts').replace('\n', ' ') and g.locator('[data-post]').count() == 0 and g.locator('[data-duty]').count() == 0 and g.locator('#d-auto').count() == 0 and g.locator('.wk').count() == 1 and 'Alpha' in g.inner_text('.wk'))
    ok('reader: own text has duty and post', (g.select_option('#d-who', 'k1'), g.input_value('#d-text'))[1].strip().endswith('*Tue 5 Jan* JROD 1 17:00–08:00\n*Posts this month*\nFW/Inf/CCU'), g.input_value('#d-text'))
    b.close()
finally: srv.terminate()
print('FAILED', fails); print('ERRORS', errs); sys.exit(1 if fails or errs else 0)

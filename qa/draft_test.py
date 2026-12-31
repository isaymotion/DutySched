"""Auto-draft and outputs test (1.9.0+): auto-draft, undo, clear, by-resident table, Viber text, calendar file, print. Made-up names only.
Usage: python3 qa/draft_test.py /path/to/checkout    Pass = every line ok, FAILED [], ERRORS []."""
import subprocess, sys, os, json, time, re
from playwright.sync_api import sync_playwright
APP = os.path.abspath(sys.argv[1]); OUT = os.environ.get('QA_OUT', '/tmp/qa'); os.makedirs(OUT, exist_ok=True); URL = 'http://localhost:8769'; errs = []; fails = []
def ok(n, c, x=''): print(('ok   ' if c else 'FAIL ') + n, x); c or fails.append(n)
def R(i, n, y, **k): return dict(dict(id=i, name=n, short='', email='', year=y, activeFrom='', activeUntil='', chiefFrom='', chiefUntil='', note=''), **k)
NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet']
ROS = [R('r%d' % i, 'Test ' + n, 1 + i % 3) for i, n in enumerate(NAMES)] + [R('x', 'Test Chief', 3, chiefFrom='2027-01-01')]
UN = [{'id': 'u1', 'rid': 'r2', 'from': '2027-01-08', 'to': '2027-01-12', 'kind': 'conference', 'note': ''}]
SL = lambda i, p, t, a, b, yrs: {'id': i, 'post': p, 'type': t, 'start': a, 'end': b, 'need': 1, 'needOff': 1, 'years': yrs}
RULES = {'confirmed': '', 'minGap': 2, 'maxNights': 0, 'slots': [SL('s-a', 'ER', '24h', '08:00', '08:00', [1, 2, 3]), SL('s-b', 'MW', 'night', '17:00', '08:00', [2, 3])]}
DUTY = {'2027-01': {'a': {'s-a|2027-01-05': ['r0']}, 'pub': None}}
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8769', '-d', APP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    def dev(w, h):
        c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', accept_downloads=True, permissions=['clipboard-read', 'clipboard-write']); c.add_init_script("if(!localStorage.getItem('duty:v1:roster')){" + ''.join("localStorage.setItem('duty:v1:%s',%s);" % (k, json.dumps(json.dumps(v))) for k, v in {'roster': ROS, 'unavail': UN, 'rules': RULES, 'duty': DUTY}.items()) + "}")
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('dialog', lambda d: d.accept()); g.goto(URL + '/#/month/2027-01'); g.wait_for_timeout(500); return g
    def get(g, k): return json.loads(g.evaluate("localStorage.getItem('duty:v1:%s')" % k) or 'null')
    for name, g in (('desk', dev(1280, 900)), ('phone', dev(390, 844))):
        ok(name + ' starts with 1 of 62', '1 of 62' in g.inner_text('.dstat')); ok(name + ' no undo yet', g.locator('#d-undo').count() == 0)
        g.click('#d-auto'); g.wait_for_timeout(400); a = get(g, 'duty')['2027-01']['a']
        ok(name + ' every duty filled, no warnings', '62 of 62' in g.inner_text('.dstat') and '0 warnings' in g.inner_text('.dstat'), g.inner_text('.dstat'))
        ok(name + ' says what it did', 'Filled 61' in g.inner_text('#d-astatus'), g.inner_text('#d-astatus'))
        ok(name + ' kept what was assigned', a['s-a|2027-01-05'] == ['r0'])
        ok(name + ' chief gets nothing', not any('x' in v for v in a.values()))
        ok(name + ' leave respected, and the night before it', not any('r2' in v for k, v in a.items() if '2027-01-07' <= k[-10:] <= '2027-01-12'))
        ok(name + ' year levels respected', all(int(w[1:]) % 3 != 0 for k, v in a.items() if k.startswith('s-b') for w in v))
        per = {}; off = {}
        for k, v in a.items():
            for w in v: per[w] = per.get(w, 0) + 1
        ok(name + ' shared evenly', max(per.values()) - min(per.values()) <= 2 and len(per) == 10, sorted(per.values()))
        ok(name + ' auto-draft button off when full', g.locator('#d-auto').is_disabled())
        ok(name + ' by-resident table: one row each, hours', g.locator('.dwho tbody tr').count() == 10 and g.locator('.dwho td.is-on').count() == 62)
        t0 = g.input_value('#d-text'); ok(name + ' text for everyone', t0.startswith('DUTY SCHEDULE, JANUARY 2027') and '*Fri 1 Jan (New Year' in t0 and 'ER: Test ' in t0 and t0.count('MW: Test') == 31, t0[:90])
        g.select_option('#d-who', 'r0'); t1 = g.input_value('#d-text'); ok(name + ' text for one resident', t1.startswith('TEST ALPHA: DUTIES') and '*Tue 5 Jan* ER 08:00' in t1 and t1.count('\n') == per['r0'], t1[:80])
        g.click('#d-copy'); g.wait_for_timeout(200); ok(name + ' copied', g.evaluate('navigator.clipboard.readText()') == t1 and 'Copied' in g.inner_text('#d-sstatus'))
        with g.expect_download() as d: g.click('#d-ics')
        ics = open(d.value.path(), newline='').read(); ev = ics.count('BEGIN:VEVENT')
        ok(name + ' calendar file: own duties only', d.value.suggested_filename == 'duty-2027-01-mine.ics' and ev == per['r0'] and ics.startswith('BEGIN:VCALENDAR\r\n') and ics.endswith('END:VCALENDAR\r\n'))
        ok(name + ' calendar times: 08:00 Manila is 00:00 UTC, 24 hours long', 'DTSTART:20270105T000000Z\r\nDTEND:20270106T000000Z\r\nSUMMARY:Duty: ER\r\n' in ics, re.findall('DT\\w+:\\S+', ics)[:3])
        g.select_option('#d-who', ''); 
        with g.expect_download() as d: g.click('#d-ics')
        ics = open(d.value.path(), newline='').read(); ok(name + ' calendar file for everyone, overnight ends next morning', ics.count('BEGIN:VEVENT') == 62 and 'DTSTART:20270101T090000Z\r\nDTEND:20270102T000000Z\r\nSUMMARY:Duty: MW: Test' in ics)
        g.screenshot(path=OUT + '/draft-%s.png' % name, full_page=True)
        g.emulate_media(media='print'); ok(name + ' print: grid, by-resident and tally only', g.locator('.wk').first.is_visible() and not g.locator('.dgrid').first.is_visible() and g.locator('.dwho').is_visible() and not g.locator('.cal').is_visible() and not g.locator('.dshare').is_visible() and not g.locator('.topbar').is_visible() and 'Duty schedule' in g.inner_text('h1'))
        if name == 'desk': g.pdf(path=OUT + '/draft-print.pdf', prefer_css_page_size=True)
        g.emulate_media(media='screen')
        g.click('#d-undo'); g.wait_for_timeout(300); ok(name + ' undo puts the month back', get(g, 'duty')['2027-01']['a'] == DUTY['2027-01']['a'] and g.locator('#d-undo').count() == 0)
        g.click('#d-clear'); g.wait_for_timeout(300); ok(name + ' clear empties the month', '2027-01' not in (get(g, 'duty') or {}) and g.locator('.dshare').count() == 0)
        g.click('#d-undo'); g.wait_for_timeout(300); ok(name + ' clear can be undone', get(g, 'duty')['2027-01']['a'] == DUTY['2027-01']['a'])
        r = get(g, 'rules'); r['minGap'] = 9; g.evaluate("v=>localStorage.setItem('duty:v1:rules',v)", json.dumps(r)); g.reload(); g.wait_for_timeout(400); g.click('#d-auto'); g.wait_for_timeout(400)
        ok(name + ' impossible rules: fills what it can, breaks nothing, says how many stay open', '0 warnings' in g.inner_text('.dstat') and 'stay open' in g.inner_text('#d-astatus'), g.inner_text('#d-astatus'))
        ok(name + ' no sideways scroll', not g.evaluate('document.documentElement.scrollWidth>innerWidth'))
    b.close()
finally: srv.terminate()
print('FAILED', fails); print('ERRORS', errs); sys.exit(1 if fails or errs else 0)

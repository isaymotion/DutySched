"""1.11.0 test: several residents at once, paste from Google Sheets, Work Schedule form, My duties on Home. Made-up names only.
Usage: python3 qa/feat_test.py /path/to/checkout    Pass = every line ok, FAILED [], ERRORS [].
To try real pasted text without putting it in a repo, point QA_ROSTER, QA_DUTY and QA_OPU at private text files and set QA_ME to a
short name: the made-up checks that depend on exact names are then skipped and only the counts are checked."""
import subprocess, sys, os, json, time, re
from playwright.sync_api import sync_playwright
APP = os.path.abspath(sys.argv[1]); OUT = os.environ.get('QA_OUT', '/tmp/qa'); os.makedirs(OUT, exist_ok=True); URL = 'http://localhost:8771'; errs = []; fails = []
def ok(n, c, x=''): print(('ok   ' if c else 'FAIL ') + n, x); c or fails.append(n)
T = '\t'
ROSTER = '\n'.join(['Test Chief, MD | 3 | Chief | chief 2027-01-01', 'Ana B. Alpha, MD | 3 | Alpha', 'Ben C. Bravo, MD | third year', 'Cara D. Dela Rosa, MD | 2', 'Dan E. Echo, Jr., MD | 2 | Echo',
                    'Eve X. Cruz, MD | 1 | E. Cruz', 'Finn G. Cruz, MD | 1 | F. Cruz | finn@example.org', 'Gia H. Golf, MD | 1 | Golf | from 2027-01-01', 'Old I. India, MD | 2 | until 2026-12-31'])
def week(days, j1, j2, sr, side=''):
    return [T.join([''] + [str(d) if d else '' for d in days]) + side, T.join(['JROD 1'] + j1) + side, T.join(['JROD 2'] + j2), T.join(['SROD'] + sr)]
E = ['', '', '', '', '', '', '']
DUTY = '\n'.join(['January 2027', T.join(['DUTY', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Thurs Admitting', 'Thurs OPU'])] +
    week([0, 0, 0, 0, 1, 2, 3], ['', '', '', '', 'Golf', 'Echo', 'Cruz'], E, ['', '', '', '', 'Alpha', 'Bravo', 'Dela Rosa'], T + 'Golf' + T + 'Echo') +
    week(range(4, 11), ['Golf', 'E. Cruz', 'F. Cruz', 'Zulu', 'Golf', 'Echo', '"Golf\nE. Cruz"'], ['', 'Echo', '', '', '', '-', ''], ['Alpha', 'Bravo', 'Dela Rosa', 'Alpha', 'Bravo', 'Dela Rosa', 'Alpha']) +
    week([25, 26, 27, 28, 29, 30, 31], ['Golf', 'Finn', 'Golf', 'Echo', 'Golf', 'Echo', 'Golf'], E, ['Alpha', 'Bravo', 'Alpha', 'Bravo', 'Alpha', 'Bravo', 'Alpha']) +
    week([1, 2, 3, 4, 5, 6, 7], ['Echo'] * 7, E, ['Bravo'] * 7))          # the first week of February must be left out
OPU = '\n'.join([T.join(['DUTY', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']), T.join(['', '4', '5', '6', '7', '8']), T.join(['Senior Screener', 'Alpha', 'Bravo', 'Dela Rosa', '', '']),
                 T.join(['Junior Screener', 'Golf', 'Echo', 'Golf', '', '']), T.join(['Teleconsult', 'Echo', 'Golf', 'Echo', '', ''])])
real = bool(os.environ.get('QA_DUTY'))
if real: ROSTER, DUTY, OPU = [open(os.environ[k]).read() for k in ('QA_ROSTER', 'QA_DUTY', 'QA_OPU')]
def cells(text): return sum(1 for ln in text.split('\n')[1:] for c in ln.split(T)[1:8] if re.match(r'^[A-Za-z]', c))   # one name a cell
FIX = "(function(){var D=Date,t0=new D(2027,0,1,9,0,0).getTime();function F(){if(!(this instanceof F))return new D(t0).toString();var a=[].slice.call(arguments);return a.length?new (Function.prototype.bind.apply(D,[null].concat(a)))():new D(t0);}F.prototype=D.prototype;F.now=function(){return t0;};F.parse=D.parse;F.UTC=D.UTC;window.Date=F;})();"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8771', '-d', APP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    def dev(w, h, seed=None, block=False):
        c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', permissions=['clipboard-read', 'clipboard-write']); c.add_init_script(FIX)
        if seed: c.add_init_script("if(!localStorage.getItem('duty:v1:roster')){" + ''.join("localStorage.setItem('duty:v1:%s',%s);" % (k, json.dumps(json.dumps(v))) for k, v in seed.items()) + "}")
        if block: c.route('**/js/cloud.js', lambda r: r.abort()); c.route('**/vendor/**', lambda r: r.abort())
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('dialog', lambda d: d.accept()); g.goto(URL + '/#/roster'); g.wait_for_timeout(500); return g
    def get(g, k): return json.loads(g.evaluate("localStorage.getItem('duty:v1:%s')" % k) or 'null')
    def go(g, h): g.goto(URL + '/' + h); g.wait_for_timeout(350)
    saved = None
    for name, g in (('desk', dev(1280, 900)), ('phone', dev(390, 844))):
        # --- several residents at once
        n = len([l for l in ROSTER.split('\n') if l.strip()])
        g.click('.bulk summary'); g.fill('#bulk-text', ROSTER); g.click('#bulk-add'); g.wait_for_timeout(300); ros = get(g, 'roster')
        ok(name + ' bulk: every line added', len(ros) == n and ('Added %d' % n) in g.inner_text('#bulk-status'), g.inner_text('#bulk-status'))
        g.click('.bulk summary') if not g.locator('#bulk-text').is_visible() else None; g.fill('#bulk-text', ROSTER.split('\n')[1] + '\nNew J. Juliet | 1'); g.click('#bulk-add'); g.wait_for_timeout(300)
        ok(name + ' bulk: a name already there is skipped', len(get(g, 'roster')) == n + 1 and 'Skipped 1' in g.inner_text('#bulk-status'), g.inner_text('#bulk-status'))
        ros = get(g, 'roster'); by = {r['name']: r for r in ros}
        if not real:
            ok(name + ' bulk: year, short name, email and dates read', by['Test Chief, MD']['chiefFrom'] == '2027-01-01' and by['Ben C. Bravo, MD']['year'] == 3 and by['Dan E. Echo, Jr., MD']['short'] == 'Echo' and by['Finn G. Cruz, MD']['email'] == 'finn@example.org' and by['Gia H. Golf, MD']['activeFrom'] == '2027-01-01' and by['Old I. India, MD']['activeUntil'] == '2026-12-31' and by['Cara D. Dela Rosa, MD']['year'] == 2)
        # --- paste from Google Sheets
        go(g, '#/month/2027-01'); ok(name + ' month page links to paste and form', g.locator('a[href="#/import/2027-01"]').count() == 1 and g.locator('a[href="#/form/2027-01"]').count() == 1)
        go(g, '#/import/2027-01'); g.click('#imp-read'); ok(name + ' paste: empty box is refused', 'Paste the cells first' in g.inner_text('#imp-status'))
        g.fill('#imp-text', DUTY); g.click('#imp-read'); g.wait_for_timeout(300); found = g.inner_text('#imp-found')
        if real:
            ok(name + ' paste: every name cell found', ('%d duties' % cells(DUTY)) in found and 'JROD 1, JROD 2, SROD' in found, found[:120])
            ok(name + ' paste: every name matches one resident', g.locator('[data-imp]').count() == 0 and 'match one resident each' in found, found)
        else:
            ok(name + ' paste: duties counted, side tables and next month left out', '36 duties on 17 days' in found and 'JROD 1, JROD 2, SROD' in found, found[:120])
            ok(name + ' paste: asks only about names it cannot place', sorted(s.get_attribute('data-imp') for s in g.locator('[data-imp]').all()) == ['cruz', 'zulu'], found)
            ok(name + ' paste: candidates come first', 'Cruz' in g.locator('[data-imp="cruz"] option').nth(1).inner_text())
            g.select_option('[data-imp="cruz"]', by['Eve X. Cruz, MD']['id'])
        g.click('#imp-apply'); g.wait_for_timeout(500); a = get(g, 'duty')['2027-01']['a']
        ok(name + ' paste: lands on the month and says what it did', '#/month/2027-01' in g.url and 'Put in' in g.inner_text('#d-astatus'), g.inner_text('#d-astatus'))
        if real: ok(name + ' paste: every duty stored', sum(len(v) for v in a.values()) == cells(DUTY))
        else:
            idn = {r['id']: r['name'].split(',')[0].split()[-1] for r in ros}; nm = lambda k: [idn[x] for x in a.get(k, [])]
            ok(name + ' paste: surname, two-word surname, short name, first name', nm('s-srod|2027-01-03') == ['Rosa'] and nm('s-jrod1|2027-01-05') == ['Cruz'] and a['s-jrod1|2027-01-06'] == [by['Finn G. Cruz, MD']['id']] and a['s-jrod1|2027-01-26'] == [by['Finn G. Cruz, MD']['id']] and nm('s-jrod2|2027-01-05') == ['Echo'])
            ok(name + ' paste: two names in one cell, the unknown one left out', len(a['s-jrod1|2027-01-10']) == 2 and 's-jrod1|2027-01-07' not in a and 'left out' in g.inner_text('#d-astatus'))
            ok(name + ' paste: the choice is remembered', get(g, 'alias') == {'cruz': by['Eve X. Cruz, MD']['id']})
            ok(name + ' paste: nothing from February', not any(k[-10:] > '2027-01-31' for k in a) and not get(g, 'duty').get('2027-02'))
        before = dict(a); go(g, '#/import/2027-01'); g.fill('#imp-text', OPU); g.click('#imp-read'); g.wait_for_timeout(300); g.click('#imp-apply'); g.wait_for_timeout(500); a = get(g, 'duty')['2027-01']['a']
        ok(name + ' paste: OPU calendar added, duty rows kept', all(a.get(k) == v for k, v in before.items()) and sum(len(v) for k, v in a.items() if k.startswith('s-opu')) == (cells(OPU) if real else 9))
        g.click('#d-undo'); g.wait_for_timeout(300); ok(name + ' paste: undo puts the month back', get(g, 'duty')['2027-01']['a'] == before)
        go(g, '#/import/2026-12'); g.fill('#imp-text', DUTY); g.click('#imp-read'); g.wait_for_timeout(300); ok(name + ' paste: wrong month is noticed', 'right month' in g.inner_text('#imp-found'))
        # --- Work Schedule form
        go(g, '#/form/2027-01'); rows = g.locator('.dform tbody tr'); act = [r for r in get(g, 'roster') if not (r['activeUntil'] and r['activeUntil'] < '2027-01-01')]
        ok(name + ' form: one row for each resident of the month, chief first', rows.count() == len(act) and ('Chief' in rows.nth(0).inner_text() or real), rows.nth(0).inner_text()[:30])
        duty = {}
        for k, v in before.items():
            if not k.startswith('s-opu'):
                for w in v: duty.setdefault(w, set()).add(k[-10:])
        rid = max(duty, key=lambda k: len(duty[k])); cell = lambda d: g.locator('[data-fc="%s|2027-01-%02d"]' % (rid, d))
        row = g.locator('.dform tbody tr', has=g.locator('[data-fc="%s|2027-01-01"]' % rid)); tot = lambda: float(row.locator('.ftotal').inner_text())
        d0 = int(sorted(duty[rid])[0][-2:]); free = [d for d in (5, 6, 7, 12, 13, 14, 19, 20) if '2027-01-%02d' % d not in duty[rid]][0]; wk = [d for d in (2, 3, 9, 10, 16, 17) if '2027-01-%02d' % d not in duty[rid]][0]
        ok(name + ' form: 24 on a duty day, 8 on a weekday, X on a free weekend', cell(d0).inner_text() == '24' and cell(free).inner_text() == '8' and cell(wk).inner_text() == 'X', [cell(d0).inner_text(), cell(free).inner_text(), cell(wk).inner_text()])
        want = sum(24 if '2027-01-%02d' % d in duty[rid] else 0 if (d in (1, 2, 3, 9, 10, 11, 16, 17, 23, 24, 30, 31)) else 8 for d in range(1, 32)) / 8
        ok(name + ' form: working days are hours over 8', tot() == want or real, [tot(), want])
        t0 = tot(); cell(wk).dispatch_event('click'); g.wait_for_timeout(200); g.click('.ddlg [data-code="A8"]'); g.wait_for_timeout(300)
        ok(name + ' form: a cell can be changed, and the total follows', cell(wk).inner_text() == '8' and 'fc--a8' in cell(wk).get_attribute('class') and 'is-set' in cell(wk).get_attribute('class') and tot() == t0 + 1 and get(g, 'duty')['2027-01']['a']['f-A8|2027-01-%02d' % wk] == [rid])
        cell(free).dispatch_event('click'); g.wait_for_timeout(200); g.fill('.ddlg [name=code]', 'slp'); g.click('.ddlg .fcode button'); g.wait_for_timeout(300)
        ok(name + ' form: a leave code can be typed', cell(free).inner_text() == 'SLP' and tot() == t0)
        cell(free).dispatch_event('click'); g.wait_for_timeout(200); g.click('.ddlg [data-code=""]'); g.wait_for_timeout(300); ok(name + ' form: Automatic puts it back', cell(free).inner_text() == '8' and tot() == t0 + 1 and not any(k.startswith('f-SLP') for k in get(g, 'duty')['2027-01']['a']))
        g.fill('#f-first', '13'); g.dispatch_event('#f-first', 'change'); g.wait_for_timeout(300); g.click('#f-copy'); g.wait_for_timeout(300); tsv = g.evaluate('navigator.clipboard.readText()').split('\n')
        ok(name + ' form: copy gives one line each, numbered, 31 days and the total', len(tsv) == len(act) and tsv[0].startswith('13\t') and all(len(l.split('\t')) == 4 + 31 + 1 for l in tsv) and tsv[0].split('\t')[2:4] == ['Psych/OPU/Wards', 'N/A'], tsv[0][:60])
        g.screenshot(path=OUT + '/form-%s.png' % name, full_page=True)
        g.emulate_media(media='print'); ok(name + ' form print: table only', g.locator('.dform').is_visible() and not g.locator('#f-copy').is_visible() and not g.locator('.topbar').is_visible())
        if name == 'desk': g.pdf(path=OUT + '/form-print.pdf', prefer_css_page_size=True)
        g.emulate_media(media='screen'); ok(name + ' form: no sideways scroll', not g.evaluate('document.documentElement.scrollWidth>innerWidth'))
        go(g, '#/month/2027-01'); stat = g.inner_text('.dstat'); g.click('#d-clear'); g.wait_for_timeout(300); a2 = get(g, 'duty')['2027-01']['a']
        ok(name + ' form changes are not duties: kept by Clear, not counted', list(a2) == ['f-A8|2027-01-%02d' % wk] and g.locator('#d-clear').count() == 0, list(a2)[:3])
        g.click('#d-undo'); g.wait_for_timeout(300)
        # --- My duties on Home
        me = os.environ.get('QA_ME') or 'Golf'; mid = [r['id'] for r in get(g, 'roster') if r['short'] == me or r['name'].startswith('Gia')][0]
        go(g, '#/'); ok(name + ' home: asks who you are', g.locator('#me-pick').count() == 1 and g.locator('#me-pick option').count() == len(get(g, 'roster')) + 1)
        g.select_option('#me-pick', mid); g.wait_for_timeout(300); mine = g.inner_text('#mine'); nd = sum(1 for k, v in get(g, 'duty')['2027-01']['a'].items() if mid in v and k.startswith('s-'))
        ok(name + ' home: my duties listed with times and duty mates', g.locator('#mine .list .item').count() == nd and 'draft, not published yet' in mine and (real or ('On duty today: JROD 1 08:00–08:00' in mine and 'with SROD Alpha' in mine)), mine[:160])
        g.screenshot(path=OUT + '/home-%s.png' % name, full_page=True)
        g.click('#mine a.btn'); g.wait_for_timeout(500); ok(name + ' home: link opens the month with my name chosen', g.input_value('#d-who') == mid and g.url.endswith('/me'))
        go(g, '#/'); g.click('#me-change'); g.wait_for_timeout(200); ok(name + ' home: Change asks again', g.locator('#me-pick').count() == 1 and get(g, 'me') is None)
        ok(name + ' no sideways scroll', not g.evaluate('document.documentElement.scrollWidth>innerWidth'))
        saved = {'roster': get(g, 'roster'), 'a': get(g, 'duty')['2027-01']['a'], 'me': mid}
    # --- a resident (reader): published month only, no form, no paste
    sl = lambda i, p, grp: {'id': i, 'post': p, 'group': grp, 'type': 'night', 'start': '17:00', 'end': '08:00', 'startOff': '08:00', 'endOff': '08:00', 'need': 1, 'needOff': 1, 'years': [], 'days': []}
    pub = {'v': 1, 'month': '2027-01', 'published': '2026-12-26T02:00:00.000Z', 'by': 'x', 'note': '', 'slots': [sl('s-jrod1', 'JROD 1', 'duty'), sl('s-srod', 'SROD', 'duty')],
           'people': [{'key': r['id'], 'name': r['name'], 'short': r['short'], 'year': r['year']} for r in saved['roster']],
           'shifts': [{'date': k[-10:], 'slot': k[:-11], 'post': 'JROD 1' if 'jrod1' in k else 'SROD', 'type': 'night', 'start': '17:00', 'end': '08:00', 'who': v} for k, v in saved['a'].items() if k.startswith('s-jrod1') or k.startswith('s-srod')] +
                     [{'date': '2027-01-01', 'slot': 'p-opu', 'post': 'OPU', 'type': 'post', 'start': '', 'end': '', 'who': [saved['me']]}]}
    g = dev(390, 844, {'roster': saved['roster'], 'cloud': {'state': 'member', 'code': 'TESTCODE', 'admin': False, 'last': '2027-01-01T00:00:00.000Z'}, 'pubs': {'2027-01': pub}, 'me': saved['me']}, block=True)
    go(g, '#/'); mine = g.inner_text('#mine'); nd = sum(1 for s in pub['shifts'] if saved['me'] in s['who'] and s['type'] != 'post')
    ok('reader home: published duties and post, not marked draft', g.locator('#mine .list .item').count() == nd and nd > 0 and 'draft' not in mine and 'OPU' in mine, mine[:140])
    go(g, '#/form/2027-01'); ok('reader: no Work Schedule form', g.locator('.dform').count() == 0)
    go(g, '#/import/2027-01'); ok('reader: no paste page', g.locator('#imp-text').count() == 0)
    go(g, '#/roster'); ok('reader: cannot add residents', g.locator('.bulk').count() == 0)
    errs[:] = [e for e in errs if 'DS_CLOUD' not in e and 'firebase' not in e.lower()]
    b.close()
finally: srv.terminate()
print('FAILED', fails); print('ERRORS', errs); sys.exit(1 if fails or errs else 0)

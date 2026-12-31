"""Cloud sync test for DutySched 1.7.0+: an owner, a chief and a resident on separate "devices", against a mock cloud.
The mock (in this file) refuses what firestore.rules refuses. It does not test the real rules: that needs a live two-account test.
Usage: python3 qa/cloud_test.py /path/to/DutySched-checkout    Pass = every line starts with ok, then 'ERRORS []'. Made-up names only."""
import subprocess, sys, os, json, time
from playwright.sync_api import sync_playwright
APP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.'); OUT = os.environ.get('QA_OUT', '/tmp/qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://localhost:8766'; OWNER = 'isaymotion@gmail.com'
DB = {'spaces': {}, 'requests': {}, 'members': {}, 'private': None, 'shared': None, 'drafts': {}, 'months': {}, 'old': True}; errs = []; fails = []; sent = {}
def deny(): return {'error': 'permission-denied'}
def call(who, op, a):
    uid, email = who['uid'], who['email']; own = email == OWNER; mem = DB['members'].get(uid); adm = own or bool(mem and mem['admin'])
    if op == 'space': return DB['spaces'].get(a[0])
    if op == 'mine': return list(DB['spaces'].values()) if own else deny()
    if op == 'create':
        if not own: return deny()
        DB['spaces'][a[0]] = {'code': a[0], 'name': a[1]}; DB['members'][uid] = {'name': who['name'], 'email': email, 'admin': True}; return None
    if op == 'status': return {'state': 'member', 'admin': mem['admin']} if mem else {'state': 'pending' if uid in DB['requests'] else 'none', 'admin': False}
    if op == 'request': DB['requests'][uid] = {'name': who['name'], 'email': email, 'created': 1}; return None
    if op == 'cancel': DB['requests'].pop(uid, None); return None
    if op == 'leave': DB['members'].pop(uid, None); return None
    if op in ('requests', 'members'): return [dict(v, uid=k) for k, v in DB[op].items()] if adm else deny()
    if op == 'approve':
        if not adm: return deny()
        DB['members'][a[1]['uid']] = {'name': a[1]['name'], 'email': a[1]['email'], 'admin': False}; DB['requests'].pop(a[1]['uid'], None); return None
    if op == 'setAdmin':
        if not own: return deny()
        DB['members'][a[1]]['admin'] = a[2]; return None
    if op == 'remove':
        if not (own or (adm and not DB['members'][a[1]]['admin'])): return deny()
        DB['members'].pop(a[1]); return None
    if op == 'pull':
        if a[1] and not adm or not (mem or own): return deny()
        r = DB['private' if a[1] else 'shared']; sent.setdefault(uid, []).append(json.dumps(r)); return r
    if op in ('drafts', 'putDraft', 'months', 'publish', 'unpublish') and DB['old']: return deny()   # security rules older than 1.8.0
    if op == 'drafts': return [dict(v, id=k) for k, v in DB['drafts'].items()] if adm else deny()
    if op == 'putDraft':
        if not adm or a[2] != DB['drafts'].get(a[1], {'rev': 0})['rev'] + 1: return deny()
        DB['drafts'][a[1]] = {'rev': a[2], 'd': a[3]}; return None
    if op == 'months':
        if not (mem or own): return deny()
        sent.setdefault(uid, []).append(json.dumps(DB['months'])); return list(DB['months'].values())
    if op == 'publish':
        if not adm or set(a[2]) - set('v month published by note slots people shifts'.split()): return deny()
        DB['months'][a[1]] = a[2]; return None
    if op == 'unpublish':
        if not adm: return deny()
        DB['months'].pop(a[1], None); return None
    if op == 'push':
        cur = DB['private']['rev'] if DB['private'] else 0
        if not adm or a[1] != cur + 1: return deny()
        DB['private'] = dict(a[2], rev=a[1]); DB['shared'] = dict(a[3], rev=a[1]); return None
MOCK = """window.DS_CLOUD=function(){var W=%s,on=localStorage.getItem('MOCKIN')==='1',api={};
api.user=function(){return on?{uid:W.uid,email:W.email,name:W.name,owner:W.email==='%s'}:null};api.ready=function(){return Promise.resolve(api.user())};
api.signIn=function(){on=true;localStorage.setItem('MOCKIN','1');return api.ready()};api.signOut=function(){on=false;localStorage.removeItem('MOCKIN');return Promise.resolve()};
'space mine create status request cancel requests members approve decline setAdmin remove leave pull push drafts putDraft months publish unpublish'.split(' ').forEach(function(m){api[m]=function(){return window.__cloud(W,m,[].slice.call(arguments)).then(function(r){if(r&&r.error)throw{code:r.error};return r})}});return api};"""
def ok(name, cond, extra=''):
    print(('ok   ' if cond else 'FAIL ') + name, extra); cond or fails.append(name)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8766', '-d', APP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
def R(i, n, y, **k): return dict(dict(id=i, name=n, short='', email='', year=y, activeFrom='', activeUntil='', chiefFrom='', chiefUntil='', note=''), **k)
SEED = {'roster': [R('r-one', 'Test Resident One', 1, email='res@example.com', note='SECRETNOTE'), R('r-chief', 'Test Chief', 3, chiefFrom='2027-01-01')],
        'unavail': [{'id': 'u1', 'rid': 'r-one', 'from': '2027-01-08', 'to': '2027-01-10', 'kind': 'conference', 'note': 'SECRETREASON'}]}
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    def device(uid, email, name, seed=None, vp=(390, 844)):
        c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, service_workers='block'); c.expose_function('__cloud', lambda w, op, a: call(w, op, a))
        c.add_init_script(MOCK % (json.dumps({'uid': uid, 'email': email, 'name': name}), OWNER))
        if seed: c.add_init_script("if(!localStorage.getItem('S')){localStorage.setItem('S','1');" + ''.join("localStorage.setItem('duty:v1:%s',%s);" % (k, json.dumps(json.dumps(v))) for k, v in seed.items()) + "}")
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('dialog', lambda d: d.accept()); g.goto(URL + '/#/sync'); g.wait_for_timeout(700); return g
    def go(g, h): g.goto(URL + '/#/' + h); g.wait_for_timeout(400)
    def click(g, s, w=500): g.locator(s).first.click(); g.wait_for_timeout(w)
    def ls(g): return g.evaluate("JSON.stringify(Object.assign({},localStorage))")
    o = device('U-own', OWNER, 'Owner', SEED); click(o, '#sy-in'); click(o, '#sy-create button[type=submit]', 900)
    code = list(DB['spaces'])[0]; ok('owner creates the space and uploads', DB['private'] and len(DB['private']['roster']) == 2 and DB['private']['rev'] == 1)
    pub = json.dumps(DB['shared']); ok('residents\' copy has no email, note or reason', not any(x in pub for x in ('example.com', 'SECRET', 'conference')))
    r = device('U-res', 'res@example.com', 'Res One'); click(r, '#sy-in'); r.fill('#sy-join [name=code]', 'WRONG222'); click(r, '#sy-join button[type=submit]')
    ok('wrong code refused', 'No program has that code' in r.inner_text('#sy-status'))
    r.fill('#sy-join [name=code]', code[:4].lower() + '-' + code[4:]); click(r, '#sy-join button[type=submit]'); ok('resident waits for approval, sees no names', 'U-res' in DB['requests'] and 'Test Resident' not in ls(r))
    c = device('U-chf', 'chief@example.com', 'Chief', vp=(1280, 900)); click(c, '#sy-in'); c.fill('#sy-join [name=code]', code); click(c, '#sy-join button[type=submit]')
    click(o, '#sy-reload', 700); ok('request shows roster email match', 'Email matches Test Resident One' in o.inner_text('#sy-people')); o.screenshot(path=OUT + '/sync-owner.png', full_page=True)
    click(o, '[data-pp=approve][data-uid=U-res]', 700); click(o, '[data-pp=approve][data-uid=U-chf]', 700); click(o, '[data-pp=admin][data-uid=U-chf]', 700)
    click(r, '#sy-check', 900); go(r, 'roster'); ok('resident gets the roster, read-only', r.locator('a.item').count() == 2 and r.locator('a[href="#/resident/new"]').count() == 0)
    ok('nothing private reached the resident', not any(x in ls(r) + ''.join(sent['U-res']) for x in ('SECRET', 'conference', 'res@example.com"')))
    go(r, 'resident/r-one'); ok('resident page has no form', r.locator('form').count() == 0 and 'Jan' in r.inner_text('main')); go(r, 'month/2027-01'); r.screenshot(path=OUT + '/month-resident.png', full_page=True)
    click(c, '#sy-check', 900); go(c, 'resident/new'); ok('chief can edit', c.locator('form[data-form=resident]').count() == 1)
    c.fill('form[data-form=resident] [name=name]', 'Test Resident New'); click(c, 'form[data-form=resident] button[type=submit]', 100)
    go(o, 'resident/r-one'); o.fill('form[data-form=resident] [name=short]', 'One'); click(o, 'form[data-form=resident] button[type=submit]', 3200); c.wait_for_timeout(3200); o.wait_for_timeout(300)
    n = {x['name']: x['short'] for x in DB['private']['roster']}; ok('edits from two admins at once are merged', n.get('Test Resident New') == '' and n.get('Test Resident One') == 'One', DB['private']['rev'])
    go(r, 'sync'); click(r, '#sy-now', 900); go(r, 'roster'); ok('resident sees the new resident', 'Test Resident New' in r.inner_text('main'))
    ok('no sideways scroll', not any(g.evaluate('document.documentElement.scrollWidth>innerWidth') for g in (o, r, c)))
    # ---- duty grid (1.8.0) ----
    def assign(g, key, who): g.locator('[data-duty="%s"]:visible' % key).first.click(); g.locator('.ddlg [data-who="%s"]' % who).click(); g.locator('.ddlg [data-close]').click(); g.wait_for_timeout(100)
    def sync(g): h = g.evaluate('location.hash'); go(g, 'sync'); click(g, '#sy-now', 900); g.goto(URL + '/' + h); g.wait_for_timeout(300)
    new = [x['id'] for x in DB['private']['roster'] if x['name'] == 'Test Resident New'][0]
    go(o, 'month/2027-01'); assign(o, 's-jrod1|2027-01-05', 'r-one'); o.wait_for_timeout(3200)
    ok('old security rules: grid stays on the device and says so, roster still syncs', 'only on this device' in o.inner_text('main') and o.locator('#d-pub').is_disabled() and not json.loads(json.loads(ls(o))['duty:v1:cloud'])['err'])
    DB['old'] = False; sync(o); sync(c); go(c, 'month/2027-01')
    ok('draft reaches the other admin', '1 of 119' in c.inner_text('.dstat') and DB['drafts']['2027-01']['rev'] == 1)
    assign(o, 's-srod|2027-01-06', new); assign(c, 's-jrod1|2027-01-07', 'r-one'); o.wait_for_timeout(3400); c.wait_for_timeout(800); sync(c); sync(o)
    ok('two admins filling different days are merged', len(DB['drafts']['2027-01']['d']['a']) == 3 and '3 of 119' in o.inner_text('.dstat'))
    sync(r); go(r, 'month/2027-01'); ok('resident sees no draft', 'Not published yet' in r.inner_text('main') and r.locator('[data-duty]').count() == 0 and 's-jrod1|' not in ls(r))
    click(c, '#d-pub', 1200); ok('published', '2027-01' in DB['months'] and 'is published' in c.inner_text('#d-status'), c.inner_text('.dpub').replace('\n', ' | '))
    pub = json.dumps(DB['months']); ok('published copy has no email, note or reason', not any(x in pub for x in ('example.com', 'SECRET', 'conference')))
    sync(r); go(r, 'month/2027-01'); ok('resident sees the published month, read-only', r.locator('.dday .dcell').count() == 3 and r.locator('[data-duty]').count() == 0); r.screenshot(path=OUT + '/grid-resident.png')
    assign(c, 's-opu-tc|2027-01-08', new); ok('chief is told the published copy is old', 'changed it since' in c.inner_text('.dpub')); c.wait_for_timeout(3400); sync(r); go(r, 'month/2027-01'); ok('resident still sees the published version', r.locator('.dday .dcell').count() == 3)
    # a tap made while a sync is under way must survive
    go(o, 'sync'); click(o, '#sy-now', 900); go(o, 'month/2027-01'); o.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); assign(o, 's-opu-sr|2027-01-12', new); o.wait_for_timeout(3600); ok('tap during a sync is kept', 's-opu-sr|2027-01-12' in DB['drafts']['2027-01']['d']['a'])
    click(c, '#d-unpub', 1200); sync(r); go(r, 'month/2027-01'); ok('taken back', not DB['months'] and 'Not published yet' in r.inner_text('main'))
    go(c, 'sync'); go(o, 'sync')
    r.evaluate("localStorage.setItem('dutysched:undo-import',JSON.stringify({saved:'2026-12-24T00:00:00Z',data:{roster:'[{\"name\":\"Test Resident Undo\"}]'}}))")
    go(o, 'sync'); click(o, '#sy-reload', 700); click(o, '[data-pp=remove][data-uid=U-res]', 700); go(r, 'sync'); click(r, '#sy-now', 900)
    ok('removed resident: names leave the device, undo copy too', 'Test Resident' not in ls(r)); r.screenshot(path=OUT + '/sync-removed.png', full_page=True)
    go(c, 'sync'); click(c, '#sy-out', 1200); ok('sign-out clears the device, cloud keeps the roster', 'Test Resident' not in ls(c) and len(DB['private']['roster']) == 3)
    b.close()
finally: srv.terminate()
print('FAILED', fails); print('ERRORS', errs); sys.exit(1 if fails or errs else 0)

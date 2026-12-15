"""Functional browser test of DutySched's screens (roster, leave, holidays, month, search).
Usage: python3 qa/screens_test.py /path/to/DutySched-checkout   (needs: pip install playwright; python3 -m playwright install chromium)
Passing result: prints counts, 'save: Saved.', 'off status: Added.', 'bad order: The start date must come before the end date.', overflow False on both widths, and ERRORS []."""
import subprocess, time, sys, os
APP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
OUT = os.environ.get('QA_OUT', '/tmp/qa'); os.makedirs(OUT, exist_ok=True)
PORT = '8765'; URL = 'http://localhost:' + PORT
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', PORT, '-d', APP], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); errs = []
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp in [('desk', {'width': 1280, 'height': 900}), ('phone', {'width': 390, 'height': 844})]:
      pg = b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
      pg.goto(URL + '/#/'); pg.wait_for_timeout(500)
      print(name, 'home:', pg.inner_text('.checklist').replace('\n', ' | ')[:300])
      if name == 'desk':
        pg.goto(URL + '/#/roster'); pg.wait_for_timeout(300)
        print('roster items', pg.locator('a.item').count(), 'chief pills', pg.locator('.pill--chief').count(), 'out', pg.locator('.pill--muted').count())
        pg.goto(URL + '/#/resident/r-reyes'); pg.wait_for_timeout(300)
        f = pg.locator('form[data-form=off]'); f.locator('[name=from]').fill('2027-01-08'); f.locator('[name=to]').fill('2027-01-10'); f.locator('[name=kind]').select_option('conference'); f.locator('[name=note]').fill('PPA convention'); f.locator('button[type=submit]').click(); pg.wait_for_timeout(300)
        print('off status:', pg.inner_text('#off-status'), '| list:', pg.locator('.list .item').count())
        f = pg.locator('form[data-form=resident]'); f.locator('[name=year]').select_option('2'); f.locator('[name=email]').fill('Joseph.Reyes@Gmail.com'); f.locator('button[type=submit]').click(); pg.wait_for_timeout(300)
        print('save:', pg.inner_text('#form-status'), pg.input_value('[name=email]'))
        f = pg.locator('form[data-form=off]'); f.locator('[name=from]').fill('2027-01-20'); f.locator('[name=to]').fill('2027-01-10'); f.locator('button[type=submit]').click(); pg.wait_for_timeout(200)
        print('bad order:', pg.inner_text('#off-status'))
        pg.goto(URL + '/#/resident/r-jimenez'); pg.wait_for_timeout(300)
        f = pg.locator('form[data-form=resident]'); f.locator('[name=email]').fill('joseph.reyes@gmail.com'); f.locator('button[type=submit]').click(); pg.wait_for_timeout(200)
        print('dup email:', pg.inner_text('#form-status'))
        pg.goto(URL + '/#/holidays/2027'); pg.wait_for_timeout(300)
        n0 = pg.locator('.list .item').count()
        f = pg.locator('form[data-form=hol]'); f.locator('[name=date]').fill('2027-01-19'); f.locator('[name=name]').fill('Test local holiday'); f.locator('button[type=submit]').click(); pg.wait_for_timeout(300)
        print('holidays', n0, '->', pg.locator('.list .item').count())
        pg.locator('[data-act=toggle-hol]').first.click(); pg.wait_for_timeout(200)
        print('hidden', pg.locator('.item.is-past').count())
        pg.goto(URL + '/#/search/jimenez'); pg.wait_for_timeout(300); print('search jimenez:', pg.locator('.result').count())
      pg.goto(URL + '/#/month/2027-01'); pg.wait_for_timeout(400)
      print(name, 'month:', pg.inner_text('.page__head p'), '| hol days', pg.locator('.cal__day.is-holiday').count())
      print(name, 'overflow', pg.evaluate('document.documentElement.scrollWidth > window.innerWidth'))
      pg.screenshot(path=f'{OUT}/month-{name}.png', full_page=True)
    b.close()
finally:
  srv.terminate()
print('ERRORS', errs)

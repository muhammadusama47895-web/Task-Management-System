/**
 * Existing-frontend feature checks + responsive layout checks in a real browser.
 * It CREATES data (a project, an employee, status changes), so run it only against a test/isolated stack:
 *   E2E_BASE_URL=http://localhost:4174 E2E_API_URL=http://localhost:5055 node e2e/features-responsive.cjs [screenshotDir]
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const BASE = process.env.E2E_BASE_URL || 'http://localhost:5173';
const API = process.env.E2E_API_URL || BASE;
const SHOTS = process.argv[2] || path.join(__dirname, '..', 'docs', 'evidence', 'audit', 'screenshots');
const ADMIN = ['admin@taskflow.com', process.env.E2E_ADMIN_PASSWORD || 'Admin123!'];
const VIEWPORTS = { mobile: { width: 375, height: 812, isMobile: true, hasTouch: true }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } };
const RUN = Date.now() % 100000; // unique names so the test can be re-run
const PAGES = ['/dashboard', '/tasks', '/projects', '/kanban', '/employees', '/reports', '/settings'];

let failed = 0;
let passed = 0;
const check = (ok, msg) => { if (ok) passed += 1; else failed += 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bodyHas = (page, t, timeout = 6000) => page.waitForFunction((s) => document.body.innerText.includes(s), { timeout }, t).then(() => true, () => false);
const setValue = (page, sel, value) => page.$eval(sel, (el, v) => {
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}, value);
const clickButton = (page, text) => page.evaluate((t) => {
  const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim().includes(t) && x.offsetParent !== null);
  if (!b) throw new Error(`button "${t}" not found`);
  b.click();
}, text);
const api = (page, p) => page.evaluate(async (base, url) => {
  const t = JSON.parse(localStorage.getItem('tf_token') || sessionStorage.getItem('tf_token'));
  return (await (await fetch(base + '/api' + url, { headers: { Authorization: `Bearer ${t}` } })).json()).data;
}, API, p);

async function signIn(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle0' });
  await page.type('#email', ADMIN[0]);
  await page.type('#password', ADMIN[1]);
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });
  await sleep(500);
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: process.env.CI ? ['--no-sandbox'] : [],
  });
  const errors = [];
  try {
    // ======================= FEATURES (desktop, admin) =======================
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport(VIEWPORTS.desktop);
    await signIn(page);
    const adminToken = await page.evaluate(() => localStorage.getItem('tf_token') || sessionStorage.getItem('tf_token'));

    // F1 global search
    await page.type('input[placeholder^="Search tasks, projects"]', 'Mobile Banking');
    check(await bodyHas(page, 'Mobile Banking App'), 'F1 navbar global search shows matching project');
    await page.keyboard.press('Escape');

    // F2 task search filter
    await page.goto(`${BASE}/tasks`, { waitUntil: 'networkidle0' });
    await page.type('input[placeholder^="Search tasks by title"]', 'Android');
    await sleep(400);
    const rows = await page.$$eval('tbody tr', (trs) => trs.map((r) => r.innerText));
    // The search matches title OR description ("Regression testing" mentions Android builds in its description).
    const all = (await api(page, '/tasks')).length;
    const ok = rows.length > 0 && rows.length < all && rows.some((r) => r.includes('Fix login crash on Android 12'))
      && (await api(page, '/tasks')).filter((t) => /android/i.test(t.title + ' ' + t.description)).length === rows.length;
    check(ok, `F2 task search filters the table (${rows.length} of ${all} tasks match "Android" in title/description)`);

    // F3 table/cards view toggle
    await page.click('button[role="tab"][title="Cards"]');
    await sleep(300);
    const cards = await page.evaluate(() => !document.querySelector('main table') && document.body.innerText.includes('Fix login crash on Android 12'));
    await page.click('button[role="tab"][title="Table"]');
    await sleep(300);
    check(cards && (await page.$('main table')) !== null, 'F3 tasks view toggles between cards and table');

    // F4 create a project through the form
    await page.goto(`${BASE}/projects`, { waitUntil: 'networkidle0' });
    await clickButton(page, 'New project');
    await page.waitForSelector('#p-name');
    await setValue(page, '#p-name', `Audit Project ${RUN}`);
    await setValue(page, '#p-desc', 'Created by the feature audit test.');
    await setValue(page, '#p-start', '2026-12-01');
    await setValue(page, '#p-due', '2027-03-31');
    const mgr = await page.$eval('#p-manager', (s) => [...s.options].find((o) => o.value).value);
    await setValue(page, '#p-manager', mgr);
    await page.evaluate(() => document.querySelector('form input[type="checkbox"]').click());
    await clickButton(page, 'Create project');
    const shown = await bodyHas(page, `Audit Project ${RUN}`);
    const stored = (await api(page, '/projects')).some((p) => p.name === `Audit Project ${RUN}`);
    check(shown && stored, 'F4 project created via the form appears in the UI and in the API/database');

    // F5 add an employee through the form
    await page.goto(`${BASE}/employees`, { waitUntil: 'networkidle0' });
    await clickButton(page, 'Add employee');
    await page.waitForSelector('#e-name');
    await setValue(page, '#e-name', `Audit Person ${RUN}`);
    await setValue(page, '#e-email', `audit.person${RUN}@taskflow.com`);
    await setValue(page, '#e-dept', 'Design');
    await setValue(page, '#e-title', 'Designer');
    await page.evaluate(() => [...document.querySelectorAll('button[type="submit"]')].find((b) => b.innerText.includes('Add employee')).click());
    const empShown = await bodyHas(page, `Audit Person ${RUN}`);
    const empStored = (await api(page, '/users')).some((u) => u.email === `audit.person${RUN}@taskflow.com`);
    check(empShown && empStored, 'F5 employee added via the form appears in the UI and in the API/database');

    // F6 Kanban: keyboard drag (dnd-kit) from Pending to In Progress
    const target = (await api(page, '/tasks')).find((t) => t.status === 'Pending'); // whichever task is pending now (re-runnable)
    await page.goto(`${BASE}/kanban`, { waitUntil: 'networkidle0' });
    // Real mouse drag: press on the card, move past the 6px activation distance, drop on the "In Progress" column.
    const card = await page.evaluateHandle((title) => [...document.querySelectorAll('[aria-label]')].find((el) => el.getAttribute('aria-label').startsWith(`${title}.`)), target.title);
    const from = await card.boundingBox();
    const to = await page.evaluate(() => {
      const heading = [...document.querySelectorAll('h2, h3')].find((h) => h.innerText.trim().startsWith('In Progress'));
      const col = heading.closest('section') || heading.parentElement.parentElement;
      const r = col.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 300) };
    });
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2 + 10, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 15 });
    await page.mouse.up();
    await sleep(1200);
    const moved = (await api(page, `/tasks/${target.id}`)).status;
    check(target.status === 'Pending' && moved === 'In Progress', `F6 Kanban mouse drag-and-drop changes status (Pending → ${moved})`);

    // F7 notifications: mark all as read
    // Precondition (makes the test re-runnable): the employee completes one of their tasks → admins get an unread notification.
    await page.evaluate(async (base) => {
      const login = await (await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'employee@taskflow.com', password: 'Employee123!' }) })).json();
      const h = { Authorization: `Bearer ${login.data.token}`, 'Content-Type': 'application/json' };
      const mine = (await (await fetch(`${base}/api/tasks`, { headers: h })).json()).data.find((t) => t.status !== 'Completed');
      await fetch(`${base}/api/tasks/${mine.id}`, { method: 'PATCH', headers: h, body: JSON.stringify({ status: 'Completed' }) });
    }, API);
    await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle0' });
    const unreadBefore = (await api(page, '/notifications')).filter((n) => !n.read).length;
    await clickButton(page, 'Mark all as read');
    await sleep(800);
    const unreadAfter = (await api(page, '/notifications')).filter((n) => !n.read).length;
    check(unreadBefore > 0 && unreadAfter === 0, `F7 "Mark all as read" (unread ${unreadBefore} → ${unreadAfter})`);

    // F8 settings persist on the server (compact density) – then restored
    await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle0' });
    const sw = 'button[role="switch"]';
    const switchFor = (label) => page.evaluateHandle((l) => [...document.querySelectorAll('button[role="switch"]')].find((b) => b.closest('div').parentElement.innerText.includes(l)), label);
    let compact = await switchFor('Compact density');
    const before = await compact.evaluate((b) => b.getAttribute('aria-checked'));
    await compact.click();
    await sleep(800);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForSelector(sw);
    compact = await switchFor('Compact density');
    const after = await compact.evaluate((b) => b.getAttribute('aria-checked'));
    const htmlCompact = await page.evaluate(() => document.documentElement.classList.contains('compact'));
    check(before === 'false' && after === 'true' && htmlCompact, 'F8 setting saved to the account survives a reload and is applied');
    await compact.click(); // restore
    await sleep(500);

    // F9 reports CSV export: capture the file the app generates (blob + download name)
    await page.goto(`${BASE}/reports`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => {
      window.__csv = null;
      const orig = URL.createObjectURL;
      URL.createObjectURL = (blob) => { window.__csvBlob = blob; return orig.call(URL, blob); };
      HTMLAnchorElement.prototype.click = function capture() { window.__csvName = this.download; };
    });
    await clickButton(page, 'Export CSV');
    await sleep(500);
    const csv = await page.evaluate(async () => {
      if (!window.__csvBlob) return null;
      const bytes = [...new Uint8Array(await window.__csvBlob.arrayBuffer())];
      return { name: window.__csvName, bom: bytes.slice(0, 3), lines: new TextDecoder().decode(new Uint8Array(bytes.slice(3))).split(String.fromCharCode(10)).length };
    });
    check(!!csv && csv.name.endsWith('.csv') && csv.bom.join() === '239,187,191' && csv.lines > 5, `F9 Reports "Export CSV" produces a UTF-8 CSV file (${csv ? csv.name + ', ' + csv.lines + ' lines' : 'none'})`);

    // F10 logout
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle0' });
    await clickButton(page, 'Logout');
    await page.waitForFunction(() => location.pathname === '/login', { timeout: 5000 }).catch(() => {});
    const tokenGone = await page.evaluate(() => !localStorage.getItem('tf_token') && !sessionStorage.getItem('tf_token'));
    check(new URL(page.url()).pathname === '/login' && tokenGone, 'F10 logout returns to login and removes the token');
    await ctx.close();

    // ======================= RESPONSIVE =======================
    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      const c = await browser.createBrowserContext();
      const p = await c.newPage();
      p.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
      await p.setViewport(vp);
      await p.goto(`${BASE}/login`, { waitUntil: 'networkidle0' });
      const loginOverflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(loginOverflow <= 1, `R [${name} ${vp.width}px] /login no horizontal overflow`);
      if (name === 'mobile') await p.screenshot({ path: path.join(SHOTS, `responsive-${name}-login.png`) });
      // Reuse the admin session (sign-in itself is covered above; login is rate-limited to 20 attempts / 15 min / IP).
      await p.evaluate((t) => localStorage.setItem('tf_token', t), adminToken);
      for (const route of PAGES) {
        await p.goto(`${BASE}${route}`, { waitUntil: 'networkidle0' });
        await sleep(route === '/dashboard' ? 1800 : 300); // let chart animations finish before screenshots
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(overflow <= 1, `R [${name} ${vp.width}px] ${route.padEnd(11)} no horizontal overflow${overflow > 1 ? ` (+${overflow}px)` : ''}`);
        if (route === '/dashboard' || route === '/tasks') await p.screenshot({ path: path.join(SHOTS, `responsive-${name}${route.replace('/', '-')}.png`) });
      }
      // Sidebar behaviour: hidden behind a menu button on small screens, always visible on desktop.
      await p.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle0' });
      const linkVisible = () => p.evaluate(() => [...document.querySelectorAll('aside a[href="/projects"]')].some((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.right > 0 && r.left < window.innerWidth; }));
      const menuBtn = await p.$('button[aria-label="Open navigation menu"]');
      const menuVisible = menuBtn ? await menuBtn.evaluate((b) => b.offsetParent !== null) : false;
      if (name === 'desktop') {
        check((await linkVisible()) && !menuVisible, `R [${name}] sidebar always visible, no menu button`);
      } else {
        const hiddenFirst = !(await linkVisible());
        await menuBtn.click();
        await sleep(500);
        const opened = await linkVisible();
        await p.screenshot({ path: path.join(SHOTS, `responsive-${name}-menu-open.png`) });
        await p.evaluate(() => [...document.querySelectorAll('aside a[href="/projects"]')].find((a) => a.offsetParent !== null).click());
        await sleep(600);
        const closedAfterNav = location => location === '/projects';
        const navigated = closedAfterNav(new URL(p.url()).pathname) && !(await linkVisible());
        check(menuVisible && hiddenFirst && opened && navigated, `R [${name}] menu button opens the sidebar drawer; choosing a page navigates and closes it`);
      }
      await c.close();
    }
  } catch (err) {
    check(false, `Unexpected error: ${err.message}`);
  } finally {
    await browser.close();
  }
  check(errors.length === 0, `no console/page errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();

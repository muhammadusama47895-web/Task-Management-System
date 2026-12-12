/**
 * Route smoke test: signs in as each role and opens every route in a real browser, checking that the page
 * renders (has a heading, no error boundary) and that no console/page errors occur.
 *   E2E_BASE_URL=http://localhost:8080 node e2e/route-smoke.cjs
 */
const puppeteer = require('puppeteer-core');
const BASE = process.env.E2E_BASE_URL || 'http://localhost:5173';
const API = process.env.E2E_API_URL || BASE;
const USERS = {
  admin: ['admin@taskflow.com', process.env.E2E_ADMIN_PASSWORD || 'Admin123!'],
  employee: ['employee@taskflow.com', process.env.E2E_EMPLOYEE_PASSWORD || 'Employee123!'],
};
let failed = 0;
const check = (ok, msg) => { if (!ok) failed += 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: process.env.CI ? ['--no-sandbox'] : [], // Linux CI runners need this
  });
  for (const [role, [email, password]] of Object.entries(USERS)) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));

    // Deep link while signed out → login → back to the requested page.
    await page.goto(`${BASE}/reports`, { waitUntil: 'networkidle0' });
    check(new URL(page.url()).pathname === '/login', `[${role}] signed-out deep link /reports redirects to /login`);
    await page.type('#email', email);
    await page.type('#password', password);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => location.pathname !== '/login', { timeout: 10000 });
    check(new URL(page.url()).pathname === '/reports', `[${role}] after sign-in returns to /reports`);

    const token = await page.evaluate(() => JSON.parse(localStorage.getItem('tf_token') || sessionStorage.getItem('tf_token')));
    const projects = await page.evaluate(async (api, t) => (await (await fetch(`${api}/api/projects`, { headers: { Authorization: `Bearer ${t}` } })).json()).data, API, token);
    const routes = ['/dashboard', '/projects', `/projects/${projects[0].id}`, '/tasks', '/kanban', '/employees', '/reports', '/notifications', '/profile', '/settings', '/this-page-does-not-exist'];
    for (const route of routes) {
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle0' });
      const info = await page.evaluate(() => ({ h1: document.querySelector('h1')?.innerText || '', text: document.body.innerText }));
      let expectation = info.h1.length > 0;
      let note = `h1 "${info.h1}"`;
      if (route === '/employees' && role === 'employee') { expectation = /access/i.test(info.text); note = 'access restricted'; }
      if (route === '/this-page-does-not-exist') { expectation = /not found|404/i.test(info.text); note = '404 page'; }
      check(expectation, `[${role}] ${route.padEnd(36)} ${note}`);
    }
    // Client-side navigation via the sidebar (no full reload).
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle0' });
    // Click the visible sidebar link (the mobile drawer contains a hidden duplicate).
    await page.evaluate(() => [...document.querySelectorAll('a[href="/tasks"]')].find((a) => a.offsetParent !== null).click());
    await page.waitForFunction(() => location.pathname === '/tasks', { timeout: 5000 });
    check(true, `[${role}] sidebar link navigates client-side to /tasks`);
    check(errors.length === 0, `[${role}] no console/page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
    await ctx.close();
  }
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

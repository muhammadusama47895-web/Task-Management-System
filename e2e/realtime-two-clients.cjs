/**
 * Two-browser end-to-end test of real-time updates (run with the API + frontend running):
 *   npm run test:e2e
 * Env: E2E_BASE_URL (default http://localhost:5173), E2E_API_URL (only if the API is on another origin),
 *      CHROME_PATH (path to Chrome/Chromium).
 * Saves screenshots to docs/evidence/screenshots/.
 */
// End-to-end check of the running app (Vite :5173 → API :5000 → MongoDB) with two isolated browser sessions.
const puppeteer = require('puppeteer-core');
const BASE = process.env.E2E_BASE_URL || 'http://localhost:5173';
// API origin when the frontend and API are on different hosts (e.g. Vercel + Render). Empty = same origin.
const API = process.env.E2E_API_URL || '';
const SHOTS = process.argv[2] || require('path').join(__dirname, '..', 'docs', 'evidence', 'screenshots');
const TITLE = `E2E realtime task ${Date.now() % 100000}`;
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };

const textOnPage = (page, t, timeout = 8000) => page.waitForFunction((s) => document.body.innerText.includes(s), { timeout }, t).then(() => true, () => false);
async function clickText(page, selector, text) {
  const handles = await page.$$(selector);
  for (const h of handles) if ((await h.evaluate((n) => n.innerText)).includes(text)) { await h.click(); return true; }
  throw new Error(`No ${selector} containing "${text}"`);
}
/** Set a value on a React-controlled input/select so react-hook-form sees it. */
const setValue = (page, sel, value) => page.$eval(sel, (el, v) => {
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}, value);

async function session(browser, label, demoButton, errors) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${label}] console: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && r.url().includes('/api/') && errors.push(`[${label}] HTTP ${r.status()} ${r.url()}`));
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle0' });
  await clickText(page, 'button', demoButton);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });
  return page;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: process.env.CI ? ['--no-sandbox'] : [], // Linux CI runners need this
  });
  const errors = [];
  try {
    const admin = await session(browser, 'admin', 'Admin demo', errors);
    check('Admin signs in via API and lands on dashboard', await textOnPage(admin, 'Live ·'));
    await new Promise((r) => setTimeout(r, 2000)); // let the chart entry animations finish
    await admin.screenshot({ path: `${SHOTS}/01-admin-dashboard.png` });

    const emp = await session(browser, 'employee', 'Employee demo', errors);
    check('Employee signs in (separate session)', true);
    await emp.goto(`${BASE}/tasks`, { waitUntil: 'networkidle0' });
    check('Employee task list loads from API', await textOnPage(emp, 'Fix login crash on Android 12'));
    check('Employee does NOT see other employees\' tasks', !(await emp.evaluate(() => document.body.innerText.includes('Card freeze & unfreeze'))));
    check('Footer shows 2 users online (presence over WebSocket)', await textOnPage(emp, 'Live · 2 online'));
    await emp.screenshot({ path: `${SHOTS}/02-employee-tasks-before.png` });

    // ---- Admin creates a task through the real form ----
    await admin.goto(`${BASE}/tasks`, { waitUntil: 'networkidle0' });
    await clickText(admin, 'button', 'New task');
    await admin.waitForSelector('#t-title');
    await setValue(admin, '#t-title', TITLE);
    await setValue(admin, '#t-desc', 'Created by the automated end-to-end test to prove real-time delivery.');
    const projectValue = await admin.$eval('#t-project', (s) => [...s.options].find((o) => o.text === 'Website Redesign').value);
    await setValue(admin, '#t-project', projectValue);
    const assigneeValue = await admin.$eval('#t-assignee', (s) => [...s.options].find((o) => o.text.includes('Daniel Carter')).value);
    await setValue(admin, '#t-assignee', assigneeValue);
    const due = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    await setValue(admin, '#t-due', due);
    await setValue(admin, '#t-priority', 'High');
    await admin.screenshot({ path: `${SHOTS}/03-admin-create-task-form.png` });
    const t0 = Date.now();
    await clickText(admin, 'button', 'Create task');

    // ---- Employee receives it without refreshing ----
    const arrived = await textOnPage(emp, TITLE);
    check('Employee sees the new task WITHOUT refreshing (Socket.IO task:created)', arrived, `${Date.now() - t0} ms`);
    check('Employee gets a real-time "New task assigned" toast', await textOnPage(emp, 'New task assigned'));
    await emp.screenshot({ path: `${SHOTS}/04-employee-realtime-new-task.png` });

    // ---- Employee changes status → admin sees it live ----
    await emp.evaluate((title) => {
      const row = [...document.querySelectorAll('tr')].find((r) => r.innerText.includes(title));
      row.querySelector('select[aria-label="Change task status"]').setAttribute('data-e2e', 'status');
    }, TITLE);
    // Admin filters their (paginated) list to the test task so its row is on screen.
    await admin.type('input[placeholder^="Search tasks by title"]', TITLE);
    await admin.waitForFunction((t) => [...document.querySelectorAll('tr')].some((r) => r.innerText.includes(t)), { timeout: 5000 }, TITLE);
    const toastWait = textOnPage(admin, 'Task completed'); // start watching before the change (toasts vanish after ~4 s)
    const t1 = Date.now();
    await setValue(emp, 'select[data-e2e="status"]', 'Completed');
    const adminSaw = await admin.waitForFunction((title) => {
      const row = [...document.querySelectorAll('tr')].find((r) => r.innerText.includes(title));
      const sel = row && row.querySelector('select');
      return row && ((sel && sel.value === 'Completed') || row.innerText.includes('Completed'));
    }, { timeout: 8000 }, TITLE).then(() => true, () => false);
    check('Admin sees the status change WITHOUT refreshing (Socket.IO task:updated)', adminSaw, `${Date.now() - t1} ms`);
    check('Admin gets a real-time "Task completed" notification toast', await toastWait);
    await admin.screenshot({ path: `${SHOTS}/05-admin-realtime-status-update.png` });

    // ---- Persistence: reload both pages ----
    await emp.reload({ waitUntil: 'networkidle0' });
    const persisted = await emp.evaluate((title) => {
      const row = [...document.querySelectorAll('tr')].find((r) => r.innerText.includes(title));
      return !!row && row.querySelector('select').value === 'Completed';
    }, TITLE);
    check('After reload the task + status are still there (persisted in MongoDB)', persisted);

    // ---- Role enforcement in the UI ----
    await emp.goto(`${BASE}/employees`, { waitUntil: 'networkidle0' });
    check('Employee opening /employees gets "access restricted" page', await textOnPage(emp, 'ccess'));

    // ---- Clean up the test task through the API (admin token from storage) ----
    await admin.evaluate(async (title, api) => {
      const token = JSON.parse(localStorage.getItem('tf_token'));
      const h = { Authorization: `Bearer ${token}` };
      const { data } = await (await fetch(`${api}/api/tasks`, { headers: h })).json();
      const t = data.find((x) => x.title === title);
      if (t) await fetch(`${api}/api/tasks/${t.id}`, { method: 'DELETE', headers: h });
    }, TITLE, API);
    const removedLive = await emp.goto(`${BASE}/tasks`, { waitUntil: 'networkidle0' }).then(() => emp.evaluate((t) => !document.body.innerText.includes(t), TITLE));
    check('Deleted test task is gone for the employee', removedLive);
  } catch (err) {
    check(`Unexpected error: ${err.message}`, false);
  } finally {
    await browser.close();
  }
  console.log('\nConsole / network errors:', errors.length ? '\n  ' + errors.join('\n  ') : 'none');
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();

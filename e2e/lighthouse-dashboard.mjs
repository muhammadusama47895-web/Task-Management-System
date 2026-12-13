// Lighthouse audit of a signed-in dashboard. Usage (stack running):
//   CHROME_PATH=... node e2e/lighthouse-dashboard.mjs http://localhost:8080 docs/evidence/lighthouse/my-run admin|employee
// Demo passwords below are the public demo values from .env.example.
// Lighthouse audit of the signed-in dashboard (token placed in storage the same way the app does after login).
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import { startFlow } from 'lighthouse';

const [base, outPrefix, role] = process.argv.slice(2);
const creds = role === 'employee' ? ['employee@taskflow.com', 'Employee123!'] : ['admin@taskflow.com', 'Admin123!'];
const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: creds[0], password: creds[1] }) });
const { data } = await res.json();

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const page = await browser.newPage();
await page.goto(`${base}/login`);
await page.evaluate((t) => localStorage.setItem('tf_token', JSON.stringify(t)), data.token);

const flow = await startFlow(page, { name: `TaskFlow ${role} dashboard`, config: { extends: 'lighthouse:default', settings: { formFactor: 'desktop', screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }, throttlingMethod: 'simulate', throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 } } } });
await flow.navigate(`${base}/dashboard`, { stepName: 'Dashboard (signed in)' });
const [step] = (await flow.createFlowResult()).steps;
const lhr = step.lhr;
fs.writeFileSync(`${outPrefix}.report.json`, JSON.stringify(lhr, null, 1));
fs.writeFileSync(`${outPrefix}.flow.html`, await flow.generateReport());
const c = lhr.categories;
console.log(role, 'dashboard (desktop):', ['performance', 'accessibility', 'best-practices', 'seo'].map((k) => `${c[k].title}: ${Math.round(c[k].score * 100)}`).join(' | '), '| LCP', lhr.audits['largest-contentful-paint'].displayValue, '| TBT', lhr.audits['total-blocking-time'].displayValue, '| final URL', lhr.finalDisplayedUrl);
const bad = Object.values(c).flatMap((cat) => cat.auditRefs.filter((a) => a.weight > 0).map((a) => lhr.audits[a.id]).filter((a) => a.score !== null && a.score < 0.9));
for (const a of bad) console.log('   below 0.9:', a.id, a.displayValue || '');
await browser.close();

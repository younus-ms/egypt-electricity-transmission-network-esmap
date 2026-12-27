/* Real-browser self-test: opens the app with ?selftest=1, lets the page click
   every screen, control, map layer and analysis in both languages, and fails
   if any JavaScript error or empty analysis shows up. */
import puppeteer from 'puppeteer-core';
const APP = process.env.APP || 'file:///workspace/od-egypt/app/Egypt-Transmission-Network.html';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'], headless: 'new' });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.goto(APP + '?selftest=1', { waitUntil: 'load', timeout: 90000 });
await new Promise(r => setTimeout(r, 4000));
const rep = await p.evaluate(() => window.__SELFTEST__ || null);
await b.close();
if (!rep) { console.log('FAIL: no self-test report'); process.exit(1); }
console.log('steps:', rep.steps, '| counts:', JSON.stringify(rep.counts));
for (const [lg, v] of Object.entries(rep.langs)) console.log(lg, JSON.stringify({ analyses: v.analyses, explanations: v.details, charts: v.charts, tables: v.tables }));
const bad = rep.errors.concat(errs);
console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS: zero JavaScript errors, every analysis rendered with formula and conclusion');
process.exit(bad.length ? 1 : 0);

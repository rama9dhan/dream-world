import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
const W = (ms) => page.waitForTimeout(ms);
await page.goto('http://localhost:4173/'); await W(3500);
await page.screenshot({ path: './shots/20_m_menu.png' });
await page.tap('[data-a="new"]'); await W(4200);
await page.tap('.crt-screen'); await W(200); await page.tap('.crt-screen'); await W(1200);
await page.screenshot({ path: './shots/21_m_play.png' });
console.log('vc visible', await page.evaluate(() => window.__game.input.virtual.visible));
// drive left stick up via CDP touch
const box = await page.locator('.vc-left').boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
const cdp = await ctx.newCDPSession(page);
const p0 = await page.evaluate(() => ({ ...window.__game.player.position }));
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + 50, y: cy, id: 1 }] });
await W(1200);
await page.screenshot({ path: './shots/22_m_moving.png' });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
const p1 = await page.evaluate(() => ({ ...window.__game.player.position }));
console.log('touch move dx', (p1.x - p0.x).toFixed(2), 'dz', (p1.z - p0.z).toFixed(2));
// press circle on terminal → noCard message
await page.evaluate(() => { const g = window.__game; g.player.place(-2.8, 4.3, Math.PI); g.cameraCtl.snapBehind(g.player); });
await W(400);
await page.tap('.vc-cir'); await W(1500);
await page.screenshot({ path: './shots/23_m_crt.png' });
console.log('modal', await page.evaluate(() => window.__game.ui.modal?.type));
await page.tap('.crt-screen'); await W(300); await page.tap('.crt-screen'); await W(400);
// puzzle on mobile layout
await page.evaluate(async () => { const g = window.__game; g.state.give('id_card'); g.state.flags.add('met_sup'); });
await page.tap('.vc-cir'); await W(1200);
await page.tap('[data-frag="key"]'); await W(300);
await page.screenshot({ path: './shots/24_m_puzzle.png' });
console.log(errors.join('\n'));
await browser.close();

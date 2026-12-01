import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => {
  window.__pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [{ id: 'fake', connected: true, mapping: 'standard', axes: window.__pad.axes, buttons: window.__pad.buttons }];
});
const W = (ms) => page.waitForTimeout(ms);
await page.goto('http://localhost:4173/'); await W(3000);
const btn = async (i) => { await page.evaluate((i) => { window.__pad.buttons[i] = { pressed: true, value: 1 }; }, i); await W(120); await page.evaluate((i) => { window.__pad.buttons[i] = { pressed: false, value: 0 }; }, i); await W(200); };
// menu: dpad down to "New Game" then cross
console.log('focused:', await page.evaluate(() => document.activeElement?.dataset?.a));
await btn(0); await W(4000);
await btn(1); await W(300); await btn(1); await W(800); // advance CRT with circle
const p0 = await page.evaluate(() => ({ ...window.__game.player.position }));
await page.evaluate(() => { window.__pad.axes[1] = 1; }); await W(1000); await page.evaluate(() => { window.__pad.axes[1] = 0; });
const p1 = await page.evaluate(() => ({ ...window.__game.player.position }));
console.log('pad move dz', (p1.z - p0.z).toFixed(2), 'device', await page.evaluate(() => window.__game.input.lastDevice));
const y0 = await page.evaluate(() => window.__game.cameraCtl.yaw);
await page.evaluate(() => { window.__pad.axes[2] = 1; }); await W(500); await page.evaluate(() => { window.__pad.axes[2] = 0; });
console.log('cam yaw change', (await page.evaluate(() => window.__game.cameraCtl.yaw) - y0).toFixed(2));
await btn(4); console.log('focus on:', await page.evaluate(() => window.__game.focusOn));
await btn(9); console.log('modal after START:', await page.evaluate(() => window.__game.ui.modal?.type));
await btn(1); console.log('modal after circle(back):', await page.evaluate(() => window.__game.ui.modal?.type), 'mode', await page.evaluate(() => window.__game.mode));
await browser.close();

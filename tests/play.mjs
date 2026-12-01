import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const url = 'http://localhost:4173/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
const shot = (n) => page.screenshot({ path: `./shots/${n}.png` });
const W = (ms) => page.waitForTimeout(ms);
const st = () => page.evaluate(() => window.__game.state.serialize());
const tp = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const g = window.__game; g.player.place(x, z, yaw); g.cameraCtl.snapBehind(g.player); }, [x, z, yaw]);
const modal = () => page.evaluate(() => window.__game.ui.modal?.type || (window.__game.episodeMgr.busy ? 'busy' : null));
async function press(k, n = 1) { for (let i = 0; i < n; i++) { await page.keyboard.down(k); await W(60); await page.keyboard.up(k); await W(140); } }
async function drain(max = 30) { for (let i = 0; i < max; i++) { const m = await modal(); if (!m) return; if (m === 'busy') { await W(300); continue; } await press('KeyE'); await W(250); } }
const cand = () => page.evaluate(() => window.__game.interaction.current?.def?.id || window.__game.interaction.current?.npc?.id || null);

await page.goto(url); await W(3500);
await page.click('[data-a="new"]'); await W(4000);
await drain();
// walk test: hold W for 1.2s
const p0 = await page.evaluate(() => ({ ...window.__game.player.position }));
await page.keyboard.down('KeyW'); await W(1200); await page.keyboard.up('KeyW');
const p1 = await page.evaluate(() => ({ ...window.__game.player.position }));
console.log('walked from', p0.z.toFixed(2), 'to', p1.z.toFixed(2), '(desk should block at ~3.7)');
// card
await tp(-9.0, 4.3, -Math.PI / 2); await W(500);
console.log('cand at reception:', await cand());
await shot('10_reception');
await press('KeyE'); await W(400); await drain();
console.log('inv', (await st()).inventory, 'obj', (await st()).objectives.active);
// supervisor
await tp(0.3, -4.6, Math.PI); await W(500);
console.log('cand at sup:', await cand());
await press('KeyE'); await W(900); await shot('11_dialogue'); await drain();
console.log('obj', (await st()).objectives.active);
// terminal
await tp(-2.8, 4.3, Math.PI); await W(500);
console.log('cand at desk:', await cand());
await press('KeyE'); await W(800);
await shot('12_puzzle0');
// wrong answer first on umbrella
await page.click('[data-frag="umbrella"]'); await W(200);
await page.click('.dc-look'); await W(1200);
await page.click('[data-cat="void"]'); await W(400); await shot('13_puzzle_wrong'); await W(1400);
const answers = { umbrella: 'shadow', key: 'name', stairs: 'void', balloon: 'name', chair: 'void', boat: 'shadow' };
for (const [f, c] of Object.entries(answers)) { await page.click(`[data-frag="${f}"]`); await W(150); await page.click(`[data-cat="${c}"]`); await W(350); }
await W(2000); await drain();
console.log('flags', (await st()).flags);
// back to supervisor
await tp(0.3, -4.6, Math.PI); await W(400); await press('KeyE'); await W(300); await drain();
// wren
await tp(5.8, -1.9, 0); await W(500); console.log('cand at wren:', await cand());
await press('KeyE'); await W(900); await shot('14_wren'); await drain();
console.log('obj', (await st()).objectives.active);
// focus + clock
await tp(0.8, -8.2, Math.PI); await page.evaluate(() => { window.__game.cameraCtl.pitch = -0.1; }); await press('KeyF'); await W(1200);
console.log('cand clock:', await cand());
await shot('15_focus_clock');
await press('KeyE'); await W(500); await drain(); await W(500);
// photo
await tp(1.1, -4.85, Math.PI); await W(500); console.log('cand photo:', await cand());
await press('KeyE'); await W(500); await drain(); await W(600);
// wren repeat
await press('KeyF'); await tp(5.8, -1.9, 0); await W(500); await press('KeyE'); await W(300); await drain(); await W(1500); await drain();
console.log('anoms', (await st()).anomalies, 'flags', (await st()).flags, 'obj', (await st()).objectives.active);
await tp(-9.6, -7.4, Math.PI); await W(1800); await shot('16_door');
console.log('cand door:', await cand());
await press('KeyE'); await W(9000); await shot('17_end');
console.log('saved?', await page.evaluate(() => !!localStorage.getItem('dreamworld.save.v1')));
console.log('ERRORS:', errors.join('\n'));
await browser.close();

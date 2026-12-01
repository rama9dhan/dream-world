// Scripted browser checks. usage: node tests/run.mjs <scenario>
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const BASE = process.env.BASE || 'http://localhost:5173/';
const scenario = process.argv[2] || 'menu';
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH });
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { const tx = m.text(); if (['error', 'warning'].includes(m.type()) && !/AudioContext|GPU stall/.test(tx)) logs.push(`${m.type()}: ${tx}`); });
page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message + '\n' + e.stack));
const shot = (n) => page.screenshot({ path: `./shots/${scenario}_${n}.png` });
const sleep = (ms) => page.waitForTimeout(ms);
const G = (fn, arg) => page.evaluate(fn, arg);
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await sleep(120); } };
const advance = async (n = 8) => { for (let i = 0; i < n; i++) { const m = await G(() => window.__game.ui.modal?.type); if (m !== 'bubble' && m !== 'crt') break; await key('KeyE'); await sleep(250); await key('KeyE'); await sleep(250); } };
// start an interaction in-page and keep advancing dialogue until it finishes
const interact = async (id, { focus = false } = {}) => {
  const ok = await G(({ id, focus }) => {
    const g = window.__game;
    const c = g.interaction.candidates().find((x) => (x.npc ? x.npc.id : x.def.id) === id);
    if (!c) return false;
    g.teleport(c.anchor.x + 0.8, c.anchor.z + 0.8);
    if (focus && !g.focusOn) g.toggleFocus(true);
    window.__busy = true;
    g.interaction.interact(c, g.focusOn).finally(() => { window.__busy = false; });
    return true;
  }, { id, focus });
  if (!ok) { console.log('!! no candidate', id); return false; }
  for (let i = 0; i < 60; i++) {
    await sleep(200);
    const st = await G(() => ({ busy: window.__busy, modal: window.__game.ui.modal?.type }));
    if (!st.busy && !st.modal) break;
    if (st.modal === 'bubble' || st.modal === 'crt' || st.modal === 'document') { await key(st.modal === 'document' ? 'Escape' : 'KeyE'); await sleep(120); await key('KeyE'); }
    if (st.modal === 'puzzle') return 'puzzle';
    if (st.modal && st.modal.startsWith('sub-menu')) return st.modal;
    if (st.modal === 'end') return 'end';
  }
  return true;
};
const store = (ns) => G((ns) => JSON.parse(localStorage.getItem(`dreamworld.progress.${ns}.v2`) || 'null'), ns);
const info = () => G(() => { const g = window.__game; return { mode: g.mode, ep: g.episode.id, lvl: g.state.level, world: g.worldId, obj: g.state.objectives.active, modal: g.ui.modal?.type, mg: g.minigame?.def.id, dev: g.devEnabled, flags: [...g.state.flags] }; });

const S = {
  async menu() {
    await page.goto(BASE); await sleep(3500); await shot('1_menu');
    await page.click('[data-a="episodes"]'); await sleep(800); await shot('2_select');
    await page.click('[data-ep="1"]'); await sleep(500); await shot('3_select_ep2');
    console.log(await info());
  },
  async kampung() {
    await page.goto(BASE + '?debug=1&panel=0&episode=ep02&level=l1'); await sleep(5000);
    await shot('1_intro'); await advance(3); await sleep(1200); await shot('2_arrive');
    console.log(await info());
    await G(() => { const g = window.__game; g.cameraCtl.yaw = Math.PI + 0.6; });
    await page.keyboard.down('KeyW'); await sleep(1800); await page.keyboard.up('KeyW'); await sleep(600); await shot('3_walk');
    await G(() => window.__game.teleport(-4.6, 0.8, -Math.PI / 2)); await sleep(800); await shot('4_plaza');
    await G(() => window.__game.dev.toggle(true)); await sleep(600); await shot('5_devpanel');
    console.log(await G(() => window.__game.env.batchInfo));
  },
  async taplak() {
    await page.goto(BASE + '?debug=1&panel=0&episode=ep02&level=l2&minigame=1'); await sleep(5000);
    await shot('1_setup'); console.log(await info());
    // short match, solo, easy
    await page.click('[data-o="mode"][data-v="duo"]'); await sleep(200);
    await page.click('[data-o="length"][data-v="short"]'); await sleep(200);
    await page.click('[data-rules]'); await sleep(300); await shot('2_setup_rules');
    await G(() => { window.__game.maxDt = 0.25; });
    await page.click('[data-go]'); await sleep(2500); await shot('3_aim');
    // dev autoplay: perfect inputs for the player
    await G(() => { window.__autoT = setInterval(() => { const m = window.__game.minigame; if (m) m.autoplay = true; }, 50); });
    let lastPhase = '';
    const seen = new Set();
    for (let i = 0; i < 600; i++) {
      await sleep(250);
      const st = await G(() => { const m = window.__game.minigame; return m ? { ph: m.phase, who: m.active?.id, box: m.parts?.map((q) => q.box).join(','), done: m.done } : { gone: true, modal: window.__game.ui.modal?.type }; });
      if (st.gone) { console.log('ended', st); break; }
      const k = st.ph + ':' + st.who;
      if (k !== lastPhase) { lastPhase = k; if (!seen.has(st.ph) && ['hop', 'pickup', 'npc', 'wait', 'power'].includes(st.ph)) { seen.add(st.ph); await shot('4_' + st.ph); } }
      if (i % 20 === 0) console.log(JSON.stringify(st));
    }
    await sleep(800); await shot('5_result'); console.log(await info());
    // press "Lanjut" on the result screen
    await page.click('[data-a="continue"]').catch(() => {}); await sleep(1500);
    await advance(6); await sleep(800); await shot('6_after'); console.log(await info());
  },
  async congklak() {
    await page.goto(BASE + '?debug=1&panel=0&episode=ep02&level=l3&minigame=1'); await sleep(5000);
    await G(() => { window.__game.maxDt = 0.25; });
    await page.click('[data-o="seeds"][data-v="4"]'); await sleep(200);
    await page.click('[data-go]'); await sleep(2500); await shot('1_board');
    for (let i = 0; i < 40; i++) {
      const st = await G(() => { const m = window.__game.minigame; if (!m) return { gone: true }; return { turn: m.turn, anim: !!m.anim, board: m.board.join(','), over: m.over }; });
      if (st.gone || st.over) { console.log('state', st); break; }
      if (st.turn === 'p' && !st.anim) { await page.click('.ck-pit.can').catch(() => {}); }
      await sleep(700);
      if (i === 3) await shot('2_mid');
      if (i % 5 === 0) console.log(JSON.stringify(st));
    }
    await sleep(3000); await shot('3_end'); console.log(await info());
  },
  async gasing() {
    await page.goto(BASE + '?debug=1&panel=0&episode=ep02&level=l4&minigame=1'); await sleep(5000);
    await G(() => { window.__game.maxDt = 0.1; });
    await page.click('[data-o="opponents"][data-v="2"]'); await sleep(200);
    await page.click('[data-go]'); await sleep(2000); await shot('1_aim');
    await key('Space'); await sleep(600); await shot('2_power');
    await key('Space'); await sleep(1500); await shot('3_battle');
    await page.keyboard.down('KeyW'); await sleep(1500); await page.keyboard.up('KeyW'); await key('Space'); await sleep(2500); await shot('4_battle2');
    for (let i = 0; i < 40; i++) { const st = await G(() => { const m = window.__game.minigame; return m ? { ph: m.phase, spins: m.tops.map((t) => t.spin.toFixed(2) + (t.out ? 'X' : '')).join(' ') } : { gone: true }; }); if (i % 5 === 0) console.log(JSON.stringify(st)); if (st.gone) break; await sleep(1000); }
    await shot('5_end'); console.log(await info());
  },
  async ep01() {
    await page.goto(BASE); await sleep(3500);
    await G(() => { localStorage.clear(); });
    await page.reload(); await sleep(3500);
    await G(() => { window.__game.maxDt = 0.25; });
    await page.click('[data-a="new"]'); await sleep(2500); await advance(4); await sleep(500);
    console.log('L1', await info());
    await interact('id_card'); await sleep(400);
    console.log('after card', await info(), (await store('player')).episodes.ep01.completed);
    await interact('supervisor');
    const pz = await interact('terminal');
    console.log('terminal ->', pz);
    // solve the classification puzzle through the UI
    const answers = { umbrella: 'shadow', key: 'name', stairs: 'void', balloon: 'name', chair: 'void', boat: 'shadow' };
    for (const [f, cat] of Object.entries(answers)) {
      await page.click(`[data-frag="${f}"]`); await sleep(250);
      await page.click('.dc-look'); await sleep(400);
      await page.click(`.dc-cat[data-cat="${cat}"]`); await sleep(500);
    }
    await shot('1_puzzle_done');
    for (let i = 0; i < 20; i++) { await sleep(300); const m = await G(() => window.__game.ui.modal?.type); if (!m) break; await key('KeyE'); }
    await interact('supervisor');
    console.log('after sup2', await info(), (await store('player')).episodes.ep01.completed);
    await interact('coworker');
    await interact('clock', { focus: true }); await interact('photo', { focus: true }); await interact('coworker');
    await sleep(800); await advance(4);
    console.log('after anomalies', await info());
    await shot('2_door');
    await interact('hidden_door'); await sleep(3000); await advance(4); await sleep(500);
    console.log('archive', await info()); await shot('3_archive');
    await interact('cab_a'); await interact('cab_b'); await interact('cab_c'); await sleep(500); await advance(3);
    await interact('archive_terminal'); await sleep(2500);
    console.log('terminal done', await info()); await shot('4_obsdoor');
    await interact('obs_door'); await sleep(3000); await advance(3);
    console.log('observation', await info()); await shot('5_observation');
    await interact('obs_window'); await sleep(500); await shot('6_window');
    const r = await interact('supervisor_obs');
    console.log('end ->', r);
    await sleep(6000); await shot('7_end');
    await page.click('.end .mbtn').catch(() => {}); await sleep(2500);
    const ps = await store('player');
    console.log('player store ep01:', ps.episodes.ep01.completed, 'ep02 unlocked:', JSON.stringify(ps.episodes.ep02));
    await page.click('[data-a="episodes"]'); await sleep(800); await page.click('[data-ep="1"]'); await sleep(400); await shot('8_ep2_open');
  },
  async iso() {
    await page.goto(BASE); await sleep(3000);
    await G(() => localStorage.clear()); await page.reload(); await sleep(3500);
    await G(() => { window.__game.maxDt = 0.25; });
    await page.click('[data-a="new"]'); await sleep(2500); await advance(4);
    await interact('id_card'); await sleep(500);
    await G(() => window.__game.save());
    const before = await G(() => localStorage.getItem('dreamworld.progress.player.v2'));
    console.log('player before:', JSON.parse(before).episodes.ep01.completed, JSON.parse(before).last);
    // Developer Mode session
    await page.goto(BASE + '?debug=1&panel=1'); await sleep(4000);
    const beforeDev = await G(() => localStorage.getItem('dreamworld.progress.player.v2'));
    await G(() => { window.__game.maxDt = 0.25; });
    await page.click('[data-act="unlockLvls"]'); await sleep(300);
    await G(() => { window.__game.loadLevel('ep02', 'l3', { fresh: true }); }); await sleep(4000); await advance(5);
    await G(() => { window.__game.completeAllObjectives(); }); await sleep(1500); await advance(4);
    await page.click('[data-act="mgStart"]').catch(() => {}); await sleep(5000);
    await page.click('[data-go]').catch(() => {}); await sleep(2500);
    await page.click('[data-act="win"]'); await sleep(2500); await shot('1_dev_result');
    const after = await G(() => localStorage.getItem('dreamworld.progress.player.v2'));
    const dev = await store('dev');
    console.log('player unchanged by dev mode:', beforeDev === after, '| completed', JSON.parse(after).episodes.ep01.completed, 'ep02', JSON.stringify(JSON.parse(after).episodes.ep02 || null));
    console.log('dev store ep02:', JSON.stringify(dev.episodes.ep02), 'unlockAll', dev.unlockAll);
    // language switch mid-game
    await page.click('[data-a="continue"]').catch(() => {}); await sleep(1500); await advance(5);
    const objId = await G(() => document.querySelector('.hud-obj-t').textContent);
    await G(() => { const el = window.__game.dev.el.querySelector('[data-sel="lang"]'); el.value = 'en'; el.dispatchEvent(new Event('change')); });
    await sleep(1500); await shot('2_english');
    const objEn = await G(() => document.querySelector('.hud-obj-t').textContent);
    console.log('objective ID:', objId, '| EN:', objEn, '| missing EN:', await G(() => window.__game.dev.el.textContent.match(/Missing translations: \d+/)?.[0]));
    await G(() => { window.__game.dev.toggle(false); });
    await key('Escape'); await sleep(800); await shot('3_pause_en');
    await key('Escape'); await sleep(400);
    await G(() => { const s = window.__game.dev.el.querySelector('[data-sel="lang"]'); }); 
    console.log(await info());
  },
  async mobile() {
    await page.goto(BASE); await sleep(3500); await shot('1_menu');
    await page.tap('[data-a="episodes"]'); await sleep(800); await shot('2_select');
    await page.tap('[data-act="back"]'); await sleep(500);
    await page.goto(BASE + '?debug=1&panel=0&episode=ep02&level=l1'); await sleep(5000); await advance(4); await sleep(600);
    await shot('3_play_pad');
    // controller editor via settings
    await G(() => { window.__game.ui.settings(window.__game.settings); }); await sleep(600); await shot('4_settings');
    await page.tap('[data-pad]'); await sleep(600);
    // drag the left stick up and right
    const box = await page.locator('.vc-left').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
    await page.mouse.move(box.x + 160, box.y - 40, { steps: 6 }); await page.mouse.up(); await sleep(300);
    await shot('5_pad_edit');
    await page.tap('.vc-editbtns .pri'); await sleep(400);
    await page.tap('[data-a="back"]').catch(() => {}); await sleep(400);
    console.log('layout', await G(() => localStorage.getItem('dreamworld.padlayout.v1')));
    await shot('6_pad_moved');
    await G(() => { window.__game.testMinigame('taplak'); }); await sleep(5000); await shot('7_mg_setup');
    await page.tap('[data-go]'); await sleep(3000); await shot('8_taplak');
  },
};
S[scenario] ? await S[scenario]() : console.log('no scenario');
console.log(logs.slice(0, 30).join('\n'));
await browser.close();
export {};

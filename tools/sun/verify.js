#!/usr/bin/env node
'use strict';
// 日照百分比表の検証: 深度マップ方式（Walk.SunTable）と Raycaster 直接射線を同じ取樣點で比較する。
// node tools/sun/verify.js [house=ideal_c] [--runs N] [--json out.json]
const path = require('path');
const B = require('../qa/lib/browser');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), house = args.find(a => !a.startsWith('-') && !/^\d+$/.test(a) && !a.endsWith('.json')) || 'ideal_c';
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const RUNS = +(opt('--runs') || 1), OUT = opt('--json'), NORAY = args.includes('--noray'), SIZE = opt('--size');   // --size: 深度圖の解像度を差し替えて比べる

async function main() {
  const srv = await B.serve({ root: ROOT, port: 8790 });
  const browser = await B.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    if (SIZE) await page.route(/\/lib\/suntable\.js/, async route => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace('cfg.size||2048', 'cfg.size||' + SIZE) }); });
    const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
    await page.goto(srv.url + '/' + house + '.html?v=verify#debug', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__sunTable && window.__walk, null, { timeout: 180000, polling: 500 });
    const results = [];
    for (let r = 0; r < RUNS; r++) {
      await page.evaluate(() => { const t = window.__sunTable; t.el.open = false; t.last = null; });
      await page.evaluate(() => window.__sunTable.run());
      await page.waitForFunction(() => window.__sunTable.last, null, { timeout: 300000, polling: 500 });
      results.push(await page.evaluate(collect, NORAY));
    }
    const out = { runs: results, errors };
    if (OUT) require('fs').writeFileSync(OUT, JSON.stringify(out));
    else console.log(JSON.stringify(out));
  } finally { await browser.close(); await srv.close(); }
}

// ページ内: 表の値と、同じ取樣點・同じ時刻の Raycaster 結果を返す
function collect(noray) {
  const T = window.__sunTable, M = window.__sunMap, W = window.__walk, S = Walk.Sun, ctrl = window.__sunCtl;
  const E = M.__E || null;
  const rows = T.last.rows;
  const casters = M.gatherCasters({ furn: true });
  const saved = casters.map(m => m.material), sides = new Map();
  casters.forEach(m => { [].concat(m.material).forEach(mt => { if (!sides.has(mt)) sides.set(mt, mt.side); }); });
  sides.forEach((_, mt) => { mt.side = THREE.DoubleSide; });
  casters.forEach(m => { m.layers.enable(0); m.updateWorldMatrix(true, false); });
  const rc = new THREE.Raycaster(); rc.near = 0; rc.far = 400;
  const seasons = [{ mo: 12, d: 22 }, { mo: 3, d: 20 }, { mo: 6, d: 21 }];
  const out = { targets: T.targets.map(t => t.name), seasons: [] };
  const samples = T.targets.map(T.samplePoints);
  seasons.forEach((se, si) => {
    const mins = Object.keys(rows[si]).map(Number).sort((a, b) => a - b), list = [];
    mins.forEach(m => {
      const date = S.jstDate(2026, se.mo, se.d, Math.floor(m / 60), m % 60), p = S.sunPosition(date, ctrl.lat, ctrl.lon), dir = S.sunDirection(THREE, p.azimuth, p.altitude);
      const depth = rows[si][m].v, ray = noray ? depth : samples.map((s, k) => {
        const n = s.n, face = n[0] * dir.x + n[1] * dir.y + n[2] * dir.z > 0.02; if (!face) return -1;
        const cnt = s.pts.length / 3; let lit = 0;
        for (let i = 0; i < cnt; i++) {
          rc.set(new THREE.Vector3(s.pts[i * 3], s.pts[i * 3 + 1], s.pts[i * 3 + 2]), dir);
          if (rc.intersectObjects(casters, false).length === 0) lit++;
        }
        return cnt ? lit / cnt : 0;
      });
      list.push({ min: m, az: p.azimuth, alt: p.altitude, depth, ray });
    });
    out.seasons.push({ se, list });
  });
  sides.forEach((s, mt) => { mt.side = s; });
  out.casters = casters.length; out.points = T.last.points;
  return out;
}
main().catch(e => { console.error(e); process.exit(1); });

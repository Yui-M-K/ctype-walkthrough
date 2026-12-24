'use strict';
// node tools/sun/report.js result.json : 深度マップ(D)と Raycaster(R) の差を表にする
const d = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), run = d.runs[0], T = run.targets;
console.log('casters', run.casters, 'points', run.points);
run.seasons.forEach(s => {
  console.log('\n' + s.se.mo + '/' + s.se.d + '  (D=depth R=ray, %)');
  const h = s.list.filter(r => r.min % 30 === 0 && r.min >= 420 && r.min <= 1020);
  console.log(['time', 'alt', 'az'].concat(T).join('\t'));
  h.forEach(r => console.log([Math.floor(r.min / 60) + ':' + String(r.min % 60).padStart(2, '0'), r.alt.toFixed(1), r.az.toFixed(0)].concat(r.depth.map((v, k) => v < 0 ? 'back' : Math.round(v * 100) + '/' + Math.round(r.ray[k] * 100))).join('\t')));
  const mx = T.map((_, k) => Math.max.apply(0, s.list.map(r => r.depth[k] < 0 ? 0 : Math.abs(r.depth[k] - r.ray[k]) * 100)));
  console.log('maxdiff', mx.map(v => v.toFixed(0)).join('\t'));
});

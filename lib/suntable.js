/* 日照百分比表（通用）。Plain script, exposes Walk.SunTable.create(cfg)。需要 lib/sun.js、lib/sunmap.js（逐點量測模式）。
   做法：每個目標面在一個平行四邊形上取 14×8 個取樣點（沿面的法線外移 3 cm），冬至・春分・夏至的每 15 分用 Walk.SunMap 的深度圖比對判斷各點看不看得到太陽；
   面朝向背對太陽時不算（顯示「背向」）。百分比 = 看得到太陽的取樣點 ÷ 全部取樣點。每日日照時數 = 15 分步長的百分比累加（日出到日落）。
   cfg:
     THREE, sun（Walk.Sun.attach 的 ctrl）, map（Walk.SunMap.create 的回傳）, north（同 sunDirection）, mount: 面板插在這個元素之前
     targets: [{name, get: function(){ return {c:[x,y,z], u:[x,y,z], v:[x,y,z], n:[x,y,z], inside:function(x,z){…}（選填）}; }}]
       c = 平行四邊形的一個角，u・v = 兩條邊向量（引擎座標 m），n = 面向的單位法線；14 點沿 u、8 點沿 v（u 較短時對調成 14 點沿較長邊）
     seasons: [{name, mo, d}]（預設冬至 12/22、春分 3/20、夏至 6/21）；furn: 家具是否擋光（預設 true） */
(function(root){
  'use strict';
  const Walk=root.Walk=root.Walk||{};
  const NU=14, NV=8, OFF=0.03, FACE_MIN=0.02, STEP_MIN=15, YEAR=2026, T0=5*60, T1=19*60, SHOW0=7*60, SHOW1=17*60, SHOW_STEP=30;
  const SEASONS=[{name:'冬至',mo:12,d:22},{name:'春分',mo:3,d:20},{name:'夏至',mo:6,d:21}];

  function samplePoints(t){
    const g=t.get(), len=function(a){ return Math.hypot(a[0],a[1],a[2]); }, swap=len(g.u)<len(g.v), a=swap?g.v:g.u, b=swap?g.u:g.v, out=[];
    for(let j=0;j<NV;j++) for(let i=0;i<NU;i++){
      const fa=(i+0.5)/NU, fb=(j+0.5)/NV, p=[0,1,2].map(function(k){ return g.c[k]+a[k]*fa+b[k]*fb; });
      if(g.inside&&!g.inside(p[0],p[2])) continue;
      out.push(p[0]+g.n[0]*OFF,p[1]+g.n[1]*OFF,p[2]+g.n[2]*OFF);
    }
    return {pts:out,n:g.n};
  }
  function pad(n){ return (n<10?'0':'')+n; }
  function hm(min){ return Math.floor(min/60)+':'+pad(min%60); }

  function create(cfg){
    const THREE=cfg.THREE, S=Walk.Sun, ctrl=cfg.sun, map=cfg.map, seasons=cfg.seasons||SEASONS, targets=cfg.targets;
    if(!document.getElementById('stCss')){
      const css=document.createElement('style'); css.id='stCss'; css.textContent=
        '#sunPct{margin:10px 0 4px}#sunPct>summary{cursor:pointer;font-weight:600;padding:6px 0}#sunPct .st{font-size:12px;color:var(--muted)}'
        +'#sunPct .go{display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap}#sunPct .go .tog{min-height:40px}'
        +'#sunPct .bar{height:6px;border-radius:3px;background:rgba(128,128,128,.25);overflow:hidden;margin:6px 0}#sunPct .bar i{display:block;height:100%;width:0;background:#e0a23a}'
        +'#sunPct table{border-collapse:collapse;font-size:12px;width:100%;margin:6px 0;font-variant-numeric:tabular-nums}#sunPct th,#sunPct td{border:1px solid #cfc7bb;padding:3px 5px;text-align:center;white-space:nowrap}#sunPct td:first-child,#sunPct th:first-child{text-align:left}'
        +'#sunPct .hot{background:#f6c9c2;font-weight:600}#sunPct .mid{background:#fbe6c8}#sunPct .na{color:var(--muted)}#sunPct tr.sum td{font-weight:600;border-top:2px solid #9a8f80}#sunPct .tw{overflow-x:auto}';
      document.head.appendChild(css);
    }
    const det=document.createElement('details'); det.id='sunPct';
    det.innerHTML='<summary>日照百分比表（各目標的直射面積，7:00–17:00 每 30 分）</summary>'
      +'<p class="help">從各目標面上 14×8 個取樣點朝太陽射線，牆、天花、屋頂與屋簷、鄰棟、家具會擋，玻璃不擋，庭院樹葉不算。東京（北緯 35.57°），門窗為目前狀態。「背向」表示該面背對太陽，「—」為太陽在地平線下。'
      +'每日日照時數 = 日出到日落每 15 分的百分比累加，只是看得到太陽的面積比，不代表照進室內的熱量。</p>'
      +'<div class="go"><button type="button" class="tog" data-a="calc">計算</button><span class="st" data-k="msg">打開時自動計算</span></div><div class="bar" data-k="bar" hidden><i></i></div><div data-k="out"></div>';
    cfg.mount.parentNode.insertBefore(det,cfg.mount);
    const q=function(s){ return det.querySelector(s); }, msg=q('[data-k=msg]'), bar=q('[data-k=bar]'), out=q('[data-k=out]'), btn=q('[data-a=calc]');
    let busy=false, done=false;

    function run(){
      if(busy) return; busy=true; btn.disabled=true; bar.hidden=false; msg.textContent='計算中 0%';
      const samples=targets.map(samplePoints), counts=samples.map(function(s){ return s.pts.length/3; }), all=[];
      samples.forEach(function(s){ for(let i=0;i<s.pts.length;i++) all.push(s.pts[i]); });
      const pts=new Float32Array(all), times=[], meta=[];
      seasons.forEach(function(se,si){
        for(let m=T0;m<=T1;m+=STEP_MIN){
          const date=S.jstDate(YEAR,se.mo,se.d,Math.floor(m/60),m%60), p=S.sunPosition(date,ctrl.lat,ctrl.lon);
          if(p.altitude<=0) continue;
          const dir=S.sunDirection(THREE,p.azimuth,p.altitude,cfg.north);
          times.push(date.getTime()); meta.push({si:si,min:m,alt:p.altitude,dir:[dir.x,dir.y,dir.z]});
        }
      });
      const t0=performance.now();
      map.compute({mo:seasons[1].mo,d:seasons[1].d,times:times,points:pts,furn:cfg.furn!==false,size:cfg.size||2048,onProgress:function(f){ const pc=Math.round(f*100); msg.textContent='計算中 '+pc+'%'; bar.firstChild.style.width=pc+'%'; }}).then(function(res){
        const total=pts.length/3, rows=seasons.map(function(){ return {}; });
        meta.forEach(function(mt,ti){
          let off=0;
          const r=targets.map(function(_,k){
            const n=samples[k].n, face=n[0]*mt.dir[0]+n[1]*mt.dir[1]+n[2]*mt.dir[2]>FACE_MIN;
            let lit=0; for(let i=0;i<counts[k];i++) lit+=res.probe[ti*total+off+i]; off+=counts[k];
            return face?(counts[k]?lit/counts[k]:0):-1;
          });
          rows[mt.si][mt.min]={alt:mt.alt,v:r};
        });
        render(rows); busy=false; done=true; btn.disabled=false; btn.textContent='重新計算'; bar.hidden=true;
        msg.textContent='完成（'+((performance.now()-t0)/1000).toFixed(1)+' 秒，'+times.length+' 個時刻×'+total+' 點）'+(res.neighbors?'，鄰棟已計入':'，鄰棟未計入');
        api.last={rows:rows,ms:performance.now()-t0,steps:times.length,points:total,neighbors:res.neighbors};
      }).catch(function(e){ busy=false; btn.disabled=false; bar.hidden=true; msg.textContent='計算失敗：'+(e&&e.message||e); console.warn('suntable',e); });
    }

    function hours(rowsOfSeason,k){ let h=0; Object.keys(rowsOfSeason).forEach(function(m){ const v=rowsOfSeason[m].v[k]; if(v>0) h+=v*STEP_MIN/60; }); return h; }
    function cell(v){ return v<0?'<td class="na">背向</td>':'<td'+(v>=0.5?' class="hot"':v>=0.2?' class="mid"':'')+'>'+Math.round(v*100)+'%</td>'; }
    function render(rows){
      const head='<tr><th>時刻</th><th>高度</th>'+targets.map(function(t){ return '<th>'+t.name+'</th>'; }).join('')+'</tr>';
      let h='<h4 style="margin:10px 0 4px">每日日照時數（小時）</h4><div class="tw"><table><tr><th>目標</th>'+seasons.map(function(s){ return '<th>'+s.name+' '+s.mo+'/'+s.d+'</th>'; }).join('')+'</tr>'
        +targets.map(function(t,k){ return '<tr><td>'+t.name+'</td>'+rows.map(function(r){ return '<td>'+hours(r,k).toFixed(1)+'</td>'; }).join('')+'</tr>'; }).join('')+'</table></div>';
      seasons.forEach(function(se,si){
        h+='<h4 style="margin:12px 0 4px">'+se.name+' '+se.mo+'/'+se.d+'</h4><div class="tw"><table>'+head;
        for(let m=SHOW0;m<=SHOW1;m+=SHOW_STEP){
          const r=rows[si][m];
          h+='<tr><td>'+hm(m)+'</td>'+(r?'<td>'+(Math.round(r.alt*10)/10)+'°</td>'+r.v.map(cell).join(''):'<td class="na">—</td>'+targets.map(function(){ return '<td class="na">—</td>'; }).join(''))+'</tr>';
        }
        h+='<tr class="sum"><td>日照時數</td><td></td>'+targets.map(function(_,k){ return '<td>'+hours(rows[si],k).toFixed(1)+' h</td>'; }).join('')+'</tr></table></div>';
      });
      out.innerHTML=h;
    }

    btn.addEventListener('click',run);
    det.addEventListener('toggle',function(){ if(det.open&&!done&&!busy) setTimeout(run,0); });
    const api={el:det,run:run,targets:targets,samplePoints:samplePoints,last:null,isDone:function(){ return done; }};
    return api;
  }
  Walk.SunTable={create:create};
})(typeof window!=='undefined'?window:globalThis);

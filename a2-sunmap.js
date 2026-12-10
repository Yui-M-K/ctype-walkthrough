/* A2 日照熱力圖（只給 a2.html 用）：把 A2.PLAN 的房間・牆換成引擎座標，交給 lib/sunmap.js。
   引擎座標：x = 北 n，z = 東 e，單位 m；平面 cm 為 [e, n]。 */
(function(){
  'use strict';
  function ready(cb){
    var n=0, t=setInterval(function(){
      if(window.__a2E&&window.__a2Sun&&window.THREE&&window.A2&&window.Walk&&Walk.Sun&&Walk.SunMap&&document.getElementById('sunNote')){ clearInterval(t); cb(); }
      else if(++n>1200) clearInterval(t);
    },100);
  }
  ready(function(){
    var E=window.__a2E, PLAN=window.A2.PLAN, FT=PLAN.features;
    function rectM(q){ return [q[1]/100,q[0]/100,q[3]/100,q[2]/100]; }       // [e0,n0,e1,n1] cm -> [x0,z0,x1,z1] m
    function roomsOf(L,l){
      var map={}, out=[];
      L.rooms.forEach(function(r){
        if(r.kind==='void') return;
        var o=map[r.name]; if(!o){ o=map[r.name]={name:r.name,kind:r.kind==='garage'&&l===0?'outdoor':r.kind,rects:[]}; out.push(o); }
        r.rects.forEach(function(q){ o.rects.push(rectM(q)); });
      });
      return out;
    }
    function wallsOf(L){
      return L.walls.map(function(w){ var t=(w.t||15)/200, e0=Math.min(w.a[0],w.b[0])/100, e1=Math.max(w.a[0],w.b[0])/100, n0=Math.min(w.a[1],w.b[1])/100, n1=Math.max(w.a[1],w.b[1])/100;
        return [n0-t,e0-t,n1+t,e1+t]; });
    }
    var rooms1=roomsOf(PLAN.levels[1],1);
    rooms1.push({name:'陽台',kind:'outdoor',rects:[rectM(FT.balcony.rect)]});
    var surfaces=[
      {label:'1F',grp:0,y:function(){ return E.base(0); },rooms:roomsOf(PLAN.levels[0],0),walls:wallsOf(PLAN.levels[0])},
      {label:'2F',grp:1,y:function(){ return E.base(1); },rooms:rooms1,walls:wallsOf(PLAN.levels[1])},
      {label:'1F',grp:0,y:function(){ return E.base(0)+0.40; },rooms:[{name:'出窗平台',kind:'bay',rects:[rectM(FT.bayWindow.platformRect)]}],walls:[]},
      {label:'1F',grp:0,y:function(){ return E.base(0)-0.04; },rooms:[{name:'緣側',kind:'outdoor',rects:[rectM(FT.engawa.rect)]}],walls:[]}
    ];
    window.__a2SunMap=Walk.SunMap.create({THREE:window.THREE,E:E,sun:window.__a2Sun,north:window.A2.NORTH.arrowDeg,surfaces:surfaces,
      mount:document.getElementById('sunNote'),nbrToggle:document.getElementById('tNbr'),legendLevels:[1,2]});
  });
})();

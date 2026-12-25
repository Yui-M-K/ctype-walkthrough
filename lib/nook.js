/* A small 3F room with two interchangeable fit-outs: a cosy den (fabric tent, bean bag, shaggy rug, fairy lights) and a two-mat tea room.
   Walk.nookPlan() hands the page the room, note, spot and menu entries (their names follow the chosen version); Walk.Nook builds both versions and switches between them. */
(function(root){
  const Walk=root.Walk=root.Walk||{};
  const KEY='idealNook', KINDS=['tent','tea'];
  const TEXT={
    tent:{n:'小窩',j:'約 2.4 帖・帳篷＋懶骨頭',t:'走廊盡頭約 2.4 × 1.6 m 的小房間，選單「家具」可和「茶齋」互換。裡面是 1.15 m 見方的棉麻小帳篷（四支櫸木桿，門簾可放下或綁起），鋪著絎縫墊、抱枕和毛毯；懶骨頭在東南角，旁邊矮書架放蘑菇燈和馬克杯；地上鋪滿長毛地毯。串燈、帳篷裡的小燈傍晚自動亮，睡眠模式會關；西窗附紗窗和亞麻窗簾。門是收進牆裡的拉門，不佔室內'},
    tea:{n:'茶齋',j:'約 2.4 帖・二疊＋床の間',t:'走廊盡頭約 2.4 × 1.6 m 的小房間，選單「家具」可和「小窩」互換。西側是兩張特別訂做的小尺寸榻榻米（每張 149 × 74.5 cm，比一般江戸間 176 × 88 cm 小），中間一張矮茶桌、兩個座布團，窗下是電熱式的瓶掛和鐵壺；進門正對面是踏込床，掛一幅水墨和一枝山茶。土壁、杉木竿緣天花、障子，和紙吊燈與行燈傍晚自動亮，睡眠模式會關'}
  };
  function saved(){ let v=null; try{ v=localStorage.getItem(KEY); }catch(_){} return KINDS.indexOf(v)>=0?v:'tent'; }

  Walk.nookPlan=function(){
    const P={kind:saved(),room:{l:2,x0:0,y0:690,x1:245,y1:850,w:'dress'},note:[2,120,770,'',''],spot:['',216,717,2,2,2.0,-0.24]};
    P.name=function(k){ const q=TEXT[k]; P.kind=k; P.room.n=q.n; P.room.j=q.j; P.note[3]=q.n+'（3F）'; P.note[4]=q.t; P.spot[0]=q.n; };
    P.name(P.kind); return P;
  };

  Walk.Nook=function(THREE,E,plan){
    const T=THREE, L=2, M=E.M, bx=E.bx, PLI=E.PLI, W=2.34, D=1.49, H=E.CH, V2=T.Vector2, V3=T.Vector3, PI=Math.PI, oc={cast:false};
    const X0=E.WX(L,0)+E.TE/2, Z0=E.WZ(L,690)+E.TI/2, Y0=E.base(L);           // room corner: local x runs east from the outer wall, z south from the hall wall, y up from the floor
    const WIN={z0:E.WZ(L,725)-Z0,z1:E.WZ(L,815)-Z0,y0:1.0,y1:2.1}, DOOR={x0:E.WX(L,145)-X0,x1:E.WX(L,240)-X0,h:2.05};
    /* point lights cast no shadows, so the ceiling lamps of the storey below would shine up through this floor: materials made here skip every lamp under it */
    const FLOOR='#include <lights_fragment_begin>', own=function(m){ m.onBeforeCompile=function(sh){ const c=T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color *= step( '+Y0.toFixed(3)+', cameraPosition.y + dot( pointLight.position, viewMatrix[ 1 ].xyz ) );'); sh.fragmentShader=sh.fragmentShader.replace(FLOOR,c); }; m.customProgramCacheKey=function(){ return 'nook'; }; return m; };
    const lam=function(c,o){ return own(E.lam(c,o)); };
    let sd=11; const rnd=function(){ sd=(sd*16807)%2147483647; return sd/2147483647; };
    const clamp=function(v,a,b){ return Math.max(a,Math.min(b,v)); }, smooth=function(a,b,v){ const t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }, mix=function(a,b,t){ return a+(b-a)*t; };
    const spow=function(v,p){ return Math.sign(v)*Math.pow(Math.abs(v),p); };
    const vn=function(x,y,z){ const xi=Math.floor(x), yi=Math.floor(y), zi=Math.floor(z), s=function(t){ return t*t*(3-2*t); }, fx=s(x-xi), fy=s(y-yi), fz=s(z-zi), h=function(a,b,c){ const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453; return v-Math.floor(v); };
      const l=function(a,b){ return mix(mix(h(xi,yi+a,zi+b),h(xi+1,yi+a,zi+b),fx),0,0); }; return mix(mix(l(0,0),l(1,0),fy),mix(l(0,1),l(1,1),fy),fz)*2-1; };   // smooth value noise, -1..1

    /* ---------- groups: per version a static finish group, a static furniture group and one kept group for what moves ---------- */
    const ceilings=new T.Group(); E.LG[L].add(ceilings); E.lightFixtures.push(ceilings);   // fixtures are hidden in the overview, so the room can be seen from above
    const V={}; KINDS.forEach(function(k){ const mk=function(par,keep){ const g=new T.Group(); g.position.set(X0,Y0,Z0); if(keep) g.userData.keep=true; par.add(g); return g; };
      V[k]={fin:mk(E.LG[L]),top:mk(ceilings),fur:mk(E.furnG[L]),live:mk(E.furnG[L],true),cols:[]}; });
    const now=function(){ return plan.kind; };
    const mesh=function(g,geo,mat,x,y,z,o){ const m=new T.Mesh(geo,mat); m.position.set(x||0,y||0,z||0); m.castShadow=!(o&&o.cast===false); m.receiveShadow=true; g.add(m); return m; };
    const bake=function(src,dst){ src.updateMatrixWorld(true); src.traverse(function(o){ if(!o.isMesh) return; const m=new T.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld),o.material); m.castShadow=o.castShadow; m.receiveShadow=o.receiveShadow; m.renderOrder=o.renderOrder; dst.add(m); }); };   // flattens a posed prop so the engine can merge its parts by material
    const posed=function(dst,x,y,z,ry,build){ const g=new T.Group(); g.position.set(x,y,z); g.rotation.y=ry||0; build(g); bake(g,dst); };
    const lathe=function(g,pts,mat,x,y,z,n){ return mesh(g,new T.LatheGeometry(pts.map(function(q){ return new V2(q[0],q[1]); }),n||36),mat,x,y,z); };
    const tube=function(g,pts,r,mat,n,s,closed){ return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function(q){ return q.isVector3?q:new V3(q[0],q[1],q[2]); }),!!closed),n||20,r,s||8,!!closed),mat); };
    const rod=function(g,a,b,r0,r1,mat,s){ const A=new V3(a[0],a[1],a[2]), B=new V3(b[0],b[1],b[2]), d=B.clone().sub(A), m=mesh(g,new T.CylinderGeometry(r1,r0,d.length(),s||16),mat); m.position.copy(A).addScaledVector(d,0.5); m.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize()); return m; };
    const rbox=function(g,x0,x1,z0,z1,y0,y1,r,mat){ return E.rbox(g,x0,x1,z0,z1,y0,y1,r,mat); };
    const surf=function(nu,nv,f,su,sv){                                        // a grid sheet: f(u,v) -> [x,y,z], u and v in 0..1; uv in metres when su, sv give the sheet's size
      const g=new T.PlaneGeometry(1,1,nu,nv), p=g.attributes.position, uv=g.attributes.uv; for(let i=0;i<p.count;i++){ const a=uv.getX(i), b=uv.getY(i), q=f(a,b); p.setXYZ(i,q[0],q[1],q[2]); uv.setXY(i,a*(su||1),b*(sv||1)); }
      g.computeVertexNormals(); return g; };
    const weld=function(g,nu,nv){ const n=g.attributes.normal; for(let j=0;j<=nv;j++){ const a=j*(nu+1), b=a+nu, x=n.getX(a)+n.getX(b), y=n.getY(a)+n.getY(b), z=n.getZ(a)+n.getZ(b), l=Math.hypot(x,y,z)||1; n.setXYZ(a,x/l,y/l,z/l); n.setXYZ(b,x/l,y/l,z/l); } n.needsUpdate=true; return g; };   // one smooth normal along the seam of a closed sheet
    const canvasTex=function(w,h,rep,draw,srgb){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); if(srgb!==false) t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; if(rep){ t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(1/rep[0],1/rep[1]); } return t; };
    const pbr=function(c,name,s,o){ return E.FIN.pbrMaps(lam(c,{roughness:0.95}),name,s,s,Object.assign({roughness:1,normalScale:0.3},o||{})); };
    const col=function(k,x0,x1,z0,z1,y1){ const c={l:L,kind:'f',x0:X0+x0,x1:X0+x1,z0:Z0+z0,z1:Z0+z1,y0:Y0,y1:Y0+y1}; V[k].cols.push(c); E.furnCols.push(c); };
    const at=function(x,z){ return [X0+x,Z0+z]; };
    const act=function(k,o){ const on=o.on; o.l=L; o.on=function(){ return now()===k&&(!on||on()); }; E.furnThings.push(o); return o; };
    const stepper=function(speed,f){ let cur=0, tg=0, last=null; E.furnAnims.push({live:function(){ return cur!==tg; },f:function(t){ if(last===null) last=t; const dt=Math.min(0.05,t-last); last=t; const d=tg-cur; cur=Math.abs(d)<=dt*speed?tg:cur+Math.sign(d)*dt*speed; if(cur===tg) last=null; f(cur*cur*(3-2*cur)); return true; }});
      return {get on(){ return !!tg; },set:function(v){ tg=v?1:0; last=null; }}; };

    /* ---------- lights: on from dusk, off in sleep mode; a hand switch holds until the next change of dusk, dawn or sleep ---------- */
    const lamps=[];
    const lampSet=function(k,label,pt,part,change){ let man=null, prev=null, shown=null; const auto=function(){ return !E.sleepOn&&(E.hour>=16.5||E.hour<6.5); }, on=function(){ return now()===k&&(man===null?auto():man); };
      const s={on:on}; lamps.push(s);
      E.furnAnims.push({live:function(){ const a=auto(); if(prev!==a){ prev=a; man=null; } return shown!==on(); },f:function(){ shown=on(); change(shown); return true; }});
      act(k,{obj:part,pt:pt,label:function(){ return (on()?'關掉':'點亮')+label; },act:function(){ man=!on(); }}); return s; };
    const point=function(k,x,y,z,c,dist){ const p=new T.PointLight(c,0,dist,2); p.position.set(x,y,z); V[k].live.add(p); return p; };
    const glowMat=function(lit,off){ const m=lam(off,{roughness:0.5}); m.userData.noMerge=true; m.userData.set=function(v){ m.color.setHex(v?0:off); m.emissive.setHex(v?lit:0); }; return m; };

    /* ---------- wall skins with the door and window left open ---------- */
    const slab=function(g,x0,x1,z0,z1,y0,y1,mat){ const m=bx(g,x0,x1,z0,z1,y0,y1,mat,oc), p=m.geometry.attributes.position, n=m.geometry.attributes.normal, uv=m.geometry.attributes.uv; for(let i=0;i<p.count;i++){ const x=p.getX(i)+m.position.x, y=p.getY(i)+m.position.y, z=p.getZ(i)+m.position.z; uv.setXY(i,Math.abs(n.getX(i))>0.5?z:x,Math.abs(n.getY(i))>0.5?z:y); } return m; };   // room-space uv, so the texture runs on across neighbouring pieces
    const skin=function(g,mat,y0,y1,d,only){ const S=function(n){ return !only||only.indexOf(n)>=0; };
      if(S('S')) slab(g,0,W,D-d,D,y0,y1,mat); if(S('E')) slab(g,W-d,W,d,D-d,y0,y1,mat);
      if(S('N')){ slab(g,0,DOOR.x0,0,d,y0,Math.min(y1,DOOR.h),mat); if(y1>DOOR.h) slab(g,0,W,0,d,Math.max(y0,DOOR.h),y1,mat); }
      if(S('W')){ slab(g,0,d,d,WIN.z0,y0,y1,mat); slab(g,0,d,WIN.z1,D-d,y0,y1,mat); if(y0<WIN.y0) slab(g,0,d,WIN.z0,WIN.z1,y0,Math.min(y1,WIN.y0),mat); if(y1>WIN.y1) slab(g,0,d,WIN.z0,WIN.z1,Math.max(y0,WIN.y1),y1,mat); } };
    const casing=function(g,mat,w,d){                                          // flat trim round the window and the door
      [[WIN.z0-w,WIN.z0,WIN.y0-w,WIN.y1+w],[WIN.z1,WIN.z1+w,WIN.y0-w,WIN.y1+w],[WIN.z0,WIN.z1,WIN.y1,WIN.y1+w]].forEach(function(q){ bx(g,0,d,q[0],q[1],q[2],q[3],mat,oc); });
      bx(g,0,d+0.02,WIN.z0-w-0.01,WIN.z1+w+0.01,WIN.y0-0.022,WIN.y0,mat,oc);
      bx(g,DOOR.x0-w,DOOR.x0,0,d,0,DOOR.h+w,mat,oc); bx(g,DOOR.x0,W,0,d,DOOR.h,DOOR.h+w,mat,oc); };

    /* ---------- shared fabrics ---------- */
    const weave=function(n,a,b){ return canvasTex(256,256,[0.16,0.16],function(g,w,h){ g.fillStyle='#808080'; g.fillRect(0,0,w,h); const s=w/n; for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const v=((i+j)%2?a:b)+(rnd()-0.5)*34; g.fillStyle='rgb('+(v|0)+','+(v|0)+','+(v|0)+')'; g.fillRect(i*s,j*s,s,s); } },false); };
    const linenB=weave(64,150,104);
    const cloth=function(c,o){ const m=new T.MeshPhysicalMaterial(Object.assign({roughness:0.95,sheen:0.6,sheenRoughness:0.6,envMapIntensity:0.45,side:T.DoubleSide,bumpMap:linenB,bumpScale:0.6},o||{})); m.color.setHex(c); m.sheenColor=new T.Color(c).lerp(new T.Color(0xffffff),0.35); return own(m); };
    /* a filled cushion: thick in the middle, thin at the seam, the edges drawn in between the corners */
    const cushion=function(g,w,h,t,mat,pipe,o){ o=o||{}; const N=22, pin=o.pin===undefined?0.07:o.pin, k=o.k||0.42, seed=rnd()*50, f=function(s,z){ return function(a,b){ const x=a*2-1, y=b*2-1, e=Math.pow(Math.max(0,(1-Math.pow(Math.abs(x),2.6))*(1-Math.pow(Math.abs(y),2.6))),k);
        const px=x*w/2*(1-pin*(1-y*y)), py=y*h/2*(1-pin*(1-x*x)), wr=e*t*0.05*vn(px*14+seed,py*14,z*3)+(1-e)*0.004*Math.sin(x*11+y*13+seed), tf=o.tuft?-0.36*t*Math.exp(-(x*x+y*y)/0.012):0; return [s*px,t/2*e*z+wr*z+tf*z*(z>0?1:0),py]; }; };
      mesh(g,surf(N,N,f(-1,1),w,h),mat); mesh(g,surf(N,N,f(1,-1),w,h),mat);
      if(pipe){ const pts=[]; for(let e=0;e<4;e++) for(let i=0;i<10;i++){ const u=i/10*2-1, q=[[u,-1],[1,u],[-u,1],[-1,-u]][e], x=q[0], y=q[1]; pts.push(new V3(x*w/2*(1-pin*(1-y*y)),0,y*h/2*(1-pin*(1-x*x)))); } tube(g,pts,o.pr||0.0035,pipe,90,6,true); } };

    /* ================================================================ A. tent den ================================================================ */
    (function(){
      const K='tent', G=V[K].fin, F=V[K].fur, LV=V[K].live;
      const cream=pbr(0xe3d3bb,'limewash',1.7,{color:0xf4e3c8,normalScale:0.25}), sage=pbr(0x8d9379,'limewash',1.3,{color:0x9ca386,normalScale:0.25}), oakL=lam(0xe2c79e,{roughness:0.55,map:M.oak.map||null});
      skin(G,sage,0.06,1.0,0.004); skin(G,cream,1.0,H,0.004); bx(V.tent.top,0,W,0,D,H-0.006,H-0.003,cream,oc);   // two-tone lime paint, the split level with the window sill
      [[0,W,D-0.014,D],[W-0.014,W,0,D-0.014],[0,DOOR.x0-0.045,0,0.014],[0,0.014,0.014,WIN.z0-0.05],[0,0.014,WIN.z1+0.05,D-0.014]].forEach(function(r){ bx(G,r[0],r[1],r[2],r[3],0.988,1.004,oakL,oc); });   // slim oak dado cap
      casing(G,oakL,0.045,0.014);
      bx(G,W-0.008,W-0.004,E.WZ(L,712)-Z0-0.08,E.WZ(L,712)-Z0+0.08,1.1375,1.2625,M.trim,oc);   // packs the light switch out to the thickness of the tea room's plaster

      const plank=pbr(0xd2b48a,'oak_planks',1.2,{color:0xf0dcbc,normalScale:0.6,roughness:1.1}); bx(G,0.012,W,0.012,D-0.012,0.0032,0.0045,plank,oc);

      /* shaggy Berber rug: a printed backing and shells of pile */
      const rug={x0:0.05,x1:2.24,z0:0.06,z1:1.44}, rw=rug.x1-rug.x0, rd=rug.z1-rug.z0;
      const rugMap=canvasTex(1024,646,null,function(g,w,h){ g.fillStyle='#efe5d3'; g.fillRect(0,0,w,h); g.lineWidth=11; g.strokeStyle='#7d6552'; g.lineJoin='round'; const s=w/5.5;
        for(let k=-4;k<9;k++){ [1,-1].forEach(function(d){ g.beginPath(); for(let i=0;i<=40;i++){ const y=i/40*h, x=(k*s)+(d>0?y:h-y)*0.95+Math.sin(i*1.7+k)*4; if(i) g.lineTo(x,y); else g.moveTo(x,y); } g.stroke(); }); }
        for(let i=0;i<5000;i++){ g.fillStyle='rgba('+(rnd()<0.5?'255,250,240':'150,130,108')+',0.12)'; g.fillRect(rnd()*w,rnd()*h,3,3); } });
      const pile=canvasTex(512,512,[0.34,0.34],function(g,w,h){ g.fillStyle='#000'; g.fillRect(0,0,w,h); for(let i=0;i<5200;i++){ const x=rnd()*w, y=rnd()*h, r=2.2+rnd()*2.6, v=90+rnd()*165|0; [0,w].forEach(function(ox){ [0,h].forEach(function(oy){ const q=g.createRadialGradient(x-ox,y-oy,0,x-ox,y-oy,r); q.addColorStop(0,'rgb('+v+','+v+','+v+')'); q.addColorStop(1,'rgba('+v+','+v+','+v+',0)'); g.fillStyle=q; g.fillRect(x-ox-r,y-oy-r,2*r,2*r); }); }); } },false);
      const rs=new T.Shape(), rr=0.05; rs.moveTo(-rw/2+rr,-rd/2); rs.lineTo(rw/2-rr,-rd/2); rs.quadraticCurveTo(rw/2,-rd/2,rw/2,-rd/2+rr); rs.lineTo(rw/2,rd/2-rr); rs.quadraticCurveTo(rw/2,rd/2,rw/2-rr,rd/2); rs.lineTo(-rw/2+rr,rd/2); rs.quadraticCurveTo(-rw/2,rd/2,-rw/2,rd/2-rr); rs.lineTo(-rw/2,-rd/2+rr); rs.quadraticCurveTo(-rw/2,-rd/2,-rw/2+rr,-rd/2);
      const rugGeo=new T.ShapeGeometry(rs,8), ru=rugGeo.attributes.uv, rp=rugGeo.attributes.position, uv1=new Float32Array(ru.count*2); for(let i=0;i<ru.count;i++){ const x=rp.getX(i), y=rp.getY(i); ru.setXY(i,x/rw+0.5,y/rd+0.5); uv1[i*2]=x; uv1[i*2+1]=y; } rugGeo.setAttribute('uv1',new T.BufferAttribute(uv1,2)); pile.channel=1;
      const NS=8; for(let i=0;i<=NS;i++){ const s=i/NS, m=lam(0xffffff,{map:rugMap,roughness:1,envMapIntensity:0.3}); m.color.setScalar(0.52+0.36*s); if(i){ m.alphaMap=pile; m.alphaTest=0.06+0.5*s*s; } const q=mesh(F,rugGeo,m,(rug.x0+rug.x1)/2,0.005+0.0165*s,(rug.z0+rug.z1)/2,oc); q.rotation.x=-PI/2; }

      /* ---- tent: four crossing poles, canvas sides hung between them, two front curtains ---- */
      const TC={x:0.665,z:0.75}, A=0.575, HC=1.46, HT=1.385, HY=1.02;
      const CS=[[1,-1],[1,1],[-1,1],[-1,-1]], beech=lam(0xd8b98c,{roughness:0.6,map:M.oak.map||null}), rope=cloth(0xcdb88f,{bumpScale:1});
      const pole=function(i,h){ const k=1-h/HC, o=[[0.012,0.006],[-0.006,0.012],[-0.012,-0.006],[0.006,-0.012]][i]; return [TC.x+CS[i][0]*A*k+o[0]*h/HC,h,TC.z+CS[i][1]*A*k+o[1]*h/HC]; };
      const canvasMap=canvasTex(512,512,[0.5,0.5],function(g,w,h){ g.fillStyle='#f6efe2'; g.fillRect(0,0,w,h); for(let i=0;i<2600;i++){ const v=rnd()<0.5; g.fillStyle=v?'rgba(214,198,170,'+(0.05+rnd()*0.16)+')':'rgba(255,255,252,'+(0.08+rnd()*0.16)+')'; const l=20+rnd()*90; if(rnd()<0.5) g.fillRect(rnd()*w,rnd()*h,l,1); else g.fillRect(rnd()*w,rnd()*h,1,l); } });   // slubby cotton-linen
      const canvasM=cloth(0xe6d9c1,{map:canvasMap,emissive:0xffb873,emissiveIntensity:0}); canvasM.userData.noMerge=true;
      const hemM=cloth(0xe6d8bd);
      const side=function(i,j,h0,h1,nx,nz,seed){ return surf(40,44,function(s,t){ const h=mix(h0,h1,t), a=pole(i,h), b=pole(j,h), e=4*s*(1-s), wide=1-h/HC;   // hangs in slightly between the poles, folds fanning out from the crossing
          const sag=e*(0.05*Math.sin(PI*clamp(h/HC,0,1))+0.012), fold=e*wide*(0.010*Math.sin(s*PI*9+seed)+0.007*Math.sin(s*PI*15+seed*2.3))*(0.35+0.65*wide)+0.006*e*vn(s*5+seed,h*4,seed), hem=h<0.09?(0.09-h)/0.09*0.016*Math.sin(s*PI*13+seed):0, d=-sag+fold+hem+0.014;
          return [mix(a[0],b[0],s)+nx*d,Math.max(0.026,h+e*0.012*Math.sin(s*PI*7+seed)*(h<0.05?1:0)),mix(a[2],b[2],s)+nz*d]; },1.15,h1-h0); };
      const tentG=new T.Group(); LV.add(tentG);
      [[1,2,0,1,1.3],[2,3,-1,0,4.1],[3,0,0,-1,2.2]].forEach(function(q){ mesh(tentG,side(q[0],q[1],0.024,HT,q[2],q[3],q[4]),canvasM); });
      mesh(tentG,side(0,1,HY,HT,1,0,3.4),canvasM);
      [0,1,2,3].forEach(function(i){ rod(F,pole(i,0.022),pole(i,1.72),0.0135,0.012,beech,14); const e=pole(i,1.72); mesh(F,new T.SphereGeometry(0.0122,12,8),beech,e[0],e[1],e[2]);
        mesh(tentG,new T.TubeGeometry(new T.LineCurve3(new V3().fromArray(pole(i,0.06)),new V3().fromArray(pole(i,HT))),20,0.0185,12),canvasM); });   // the pole runs in a sewn sleeve
      for(let i=0;i<7;i++){ const t=mesh(F,new T.TorusGeometry(0.031+0.004*Math.sin(i*2.1),0.0048,8,26),rope,TC.x,HC-0.028+i*0.0085,TC.z); t.rotation.set(PI/2+0.16*Math.sin(i*1.7),0.16*Math.cos(i*2.3),0); }
      tube(F,[[TC.x+0.03,HC,TC.z+0.02],[TC.x+0.055,HC-0.05,TC.z+0.03],[TC.x+0.075,HC-0.13,TC.z+0.026],[TC.x+0.085,HC-0.2,TC.z+0.03]],0.003,rope,16,6); tube(F,[[TC.x+0.03,HC,TC.z+0.03],[TC.x+0.05,HC-0.06,TC.z+0.05],[TC.x+0.068,HC-0.16,TC.z+0.055]],0.003,rope,16,6);
      tube(tentG,[0,0.25,0.5,0.75,1].map(function(s){ const a=pole(0,HY), b=pole(1,HY), e=4*s*(1-s); return [mix(a[0],b[0],s)+0.018-e*0.045,HY,mix(a[2],b[2],s)]; }),0.006,hemM,24,8);   // bound edge over the opening
      const TIE=0.56;
      const flap=function(sg){ const NU=44, NV=40, i=sg<0?0:1, seed=sg<0?0.7:2.9;
        const place=function(open){ return function(s,t){ const h=mix(0.03,HY,t), p=pole(i,h), hw=A*(1-h/HC)*1.05, e=4*0.5*s*(1-0.5*s);
          let k=1, pl=0; if(open){ k=h>TIE?mix(0.15,1,Math.pow((h-TIE)/(HY-TIE),1.7)):mix(0.15,0.36,smooth(0,TIE,TIE-h)); pl=1-k; }
          const amp=open?0.004+0.021*pl*smooth(0,0.12,HY-h):0.010*smooth(0,0.5,HY-h), n=open?6:4, w=0.5+0.5*Math.sin(s*2*PI*n+seed+h*(open?1.2:0.8));
          return [p[0]+0.018-e*0.045*(open?k:1)+amp*w*(open?1.7:1.2)+(open?0:0.006*s),h,p[2]-sg*hw*s*k+(open?0.004*Math.cos(s*2*PI*n)*pl:0)]; }; };
        const g=surf(NU,NV,place(false),0.6,1), a=Float32Array.from(g.attributes.position.array), b=Float32Array.from(surf(NU,NV,place(true),0.6,1).attributes.position.array), m=mesh(tentG,g,canvasM);
        const p=pole(i,TIE), band=mesh(tentG,new T.TorusGeometry(0.036,0.0085,10,28),hemM,p[0]+0.032,TIE,p[2]-sg*0.034); band.rotation.x=PI/2; band.scale.set(1,1.15,1.6);
        const bow=new T.Group(); bow.position.set(p[0]+0.075,TIE,p[2]-sg*0.034); [[-1,1],[1,1]].forEach(function(q){ tube(bow,[[0,0,0],[0.004,0.018,q[0]*0.022],[0.002,0.006,q[0]*0.038],[0,-0.006,q[0]*0.02],[0,0,0]],0.0032,hemM,18,6); tube(bow,[[0,0,0],[0.006,-0.03,q[0]*0.010],[0.004,-0.075,q[0]*0.016]],0.003,hemM,12,6); }); tentG.add(bow);
        return function(v){ const q=g.attributes.position.array; for(let n=0;n<q.length;n++) q[n]=a[n]+(b[n]-a[n])*v; g.attributes.position.needsUpdate=true; g.computeVertexNormals(); g.computeBoundingSphere(); band.visible=bow.visible=v>0.9; m.userData.v=v; }; };
      const flaps=[flap(-1),flap(1)], setFlap=function(v){ flaps.forEach(function(f){ f(1-v); }); }; setFlap(0);
      const door=stepper(1.5,setFlap);
      act(K,{obj:tentG,pt:at(TC.x+A+0.04,TC.z-0.1),label:function(){ return door.on?'綁起帳篷門簾':'放下帳篷門簾'; },act:function(){ door.set(!door.on); }});
      col(K,TC.x-A,TC.x+A,TC.z-A,TC.z+A,1.5);

      /* inside the tent: a quilted floor cushion, pillows, a rumpled throw, a book and a lantern */
      const quiltM=cloth(0xd3c1a3), rust=cloth(0xb9694a), mustard=cloth(0xd0a04c), sageC=cloth(0x8d9a7b), ivory=cloth(0xe3d6c0);
      const ty=0.022, mt=0.075;
      mesh(F,surf(70,70,function(a,b){ const x=a*2-1, y=b*2-1, e=Math.pow(Math.max(0,(1-Math.pow(Math.abs(x),14))*(1-Math.pow(Math.abs(y),14))),0.4), q=Math.abs(Math.sin(a*PI*6)*Math.sin(b*PI*6)); return [TC.x-0.005+x*0.52,ty+0.004+(mt-0.026)*e+0.024*Math.pow(q,0.45)*e,TC.z-y*0.52]; },1.04,1.04),quiltM);
      [[-0.52,-0.518,-0.52,0.52],[0.516,0.518,-0.52,0.52],[-0.52,0.518,-0.52,-0.518],[-0.52,0.518,0.518,0.52]].forEach(function(r){ bx(F,TC.x-0.005+r[0],TC.x-0.005+r[1],TC.z+r[2],TC.z+r[3],ty,ty+0.012,quiltM,oc); });
      const pillow=function(x,y,z,ry,rx,rz,w,h,t,m,p){ posed(F,x,y,z,ry,function(g){ const q=new T.Group(); q.rotation.set(rx,0,rz); cushion(q,w,h,t,m,p); g.add(q); }); };
      pillow(0.375,0.225,0.60,-0.20,0,-1.02,0.36,0.34,0.13,rust,cloth(0x9c5539)); pillow(0.375,0.225,0.915,0.20,0,-1.02,0.36,0.34,0.13,ivory,cloth(0xc9b99b)); pillow(0.50,0.195,0.75,0.05,0,-0.95,0.30,0.25,0.11,sageC,cloth(0x727f61));
      const knitB=canvasTex(256,256,[0.09,0.09],function(g,w,h){ g.fillStyle='#303030'; g.fillRect(0,0,w,h); const n=6, s=w/n; for(let i=0;i<n;i++) for(let j=0;j<n;j++){ [-1,1].forEach(function(d){ g.save(); g.translate((i+0.5+d*0.23)*s,(j+0.5)*s); g.rotate(d*0.5); const q=g.createRadialGradient(0,0,1,0,0,s*0.52); q.addColorStop(0,'#fff'); q.addColorStop(1,'rgba(48,48,48,0)'); g.scale(0.52,1.12); g.fillStyle=q; g.beginPath(); g.arc(0,0,s*0.52,0,7); g.fill(); g.restore(); }); } },false);   // stockinette stitches
      const knit=function(c){ return cloth(c,{bumpMap:knitB,bumpScale:3.2,roughness:1}); };
      (function(){ const m=knit(0xd9b98a), N=46;   // throw left in soft ridges on the quilt
        mesh(F,surf(N,N,function(a,b){ const x=0.74+0.40*(a-0.5)+0.05*Math.sin(b*5), z=1.05+0.44*(b-0.5)+0.04*Math.sin(a*6+1), r=Math.max(0,0.5+0.5*Math.sin(a*15+b*3+Math.sin(b*7)))*0.036+0.016*vn(a*5,b*5,3)+0.012*Math.sin(b*19+a*4), e=smooth(0,0.09,Math.min(a,b,1-a,1-b)); return [x,ty+mt+0.004+0.012+Math.max(0,r)*e,z]; },0.62,0.6),m);
        for(let i=0;i<26;i++){ const b=i/25, x=0.74+0.20+0.05*Math.sin(b*5), z=1.05+0.44*(b-0.5)+0.04*Math.sin(7); tube(F,[[x-0.003,ty+mt+0.017,z],[x+0.018,ty+mt+0.013,z+0.004*Math.sin(i*2)],[x+0.036,ty+mt+0.008,z+0.007*Math.sin(i*3)]],0.0022,m,6,5); } })();
      const paper=lam(0xf6f0e2,{roughness:0.9}), pageT=canvasTex(256,176,null,function(g,w,h){ g.fillStyle='#f8f2e4'; g.fillRect(0,0,w,h); g.fillStyle='rgba(80,70,60,0.42)'; for(let i=0;i<11;i++){ g.fillRect(16,20+i*13,96-(i%4===3?34:rnd()*10),2.4); if(i>5) g.fillRect(144,20+i*13,94-rnd()*20,2.4); } g.fillStyle='#b9c7ae'; g.beginPath(); g.ellipse(190,58,40,28,0,0,7); g.fill(); g.fillStyle='#8c9a78'; g.beginPath(); g.moveTo(152,78); g.lineTo(178,40); g.lineTo(200,66); g.lineTo(212,50); g.lineTo(230,78); g.fill(); });
      posed(F,0.93,ty+mt+0.012,0.55,-0.55,function(g){ const pm=lam(0xffffff,{map:pageT,roughness:0.9,side:T.DoubleSide}); mesh(g,surf(24,2,function(a,b){ const x=(a-0.5)*2; return [x*0.125,0.006+0.017*Math.pow(1-Math.abs(x),0.5)*Math.min(1,Math.abs(x)*9)*(1-0.3*Math.abs(x)),(0.5-b)*0.175]; }),pm); bx(g,-0.13,0.13,-0.091,0.091,0,0.004,lam(0x54708a,{roughness:0.7})); [-1,1].forEach(function(s){ bx(g,s>0?0.004:-0.124,s>0?0.124:-0.004,-0.0865,0.0865,0.004,0.0085,paper,oc); }); });
      const lanternG=glowMat(0xffcf8a,0xe9dcc4);
      posed(F,0.93,ty+mt+0.008,0.34,0,function(g){ const blk=lam(0x3b3a36,{roughness:0.5,metalness:0.5}); lathe(g,[[0,0],[0.042,0],[0.044,0.006],[0.036,0.014],[0,0.014]],blk); lathe(g,[[0,0.102],[0.034,0.102],[0.036,0.108],[0.018,0.124],[0.006,0.13],[0,0.13]],blk); for(let i=0;i<4;i++){ const a=i*PI/2+0.4; rod(g,[Math.cos(a)*0.036,0.012,Math.sin(a)*0.036],[Math.cos(a)*0.032,0.104,Math.sin(a)*0.032],0.0017,0.0017,blk,6); } tube(g,[[-0.024,0.112,0],[-0.03,0.145,0],[0,0.172,0],[0.03,0.145,0],[0.024,0.112,0]],0.0016,blk,20,6); });
      lathe(LV,[[0,0.02],[0.016,0.02],[0.018,0.03],[0.017,0.075],[0.012,0.084],[0,0.085]],lanternG,0.93,ty+mt+0.008,0.34,20);

      /* ---- bean bag: slumped shape with a sat-in hollow, corduroy, piped seams ---- */
      const BG=new T.Group(); BG.position.set(1.945,0.02,1.095); BG.rotation.y=-0.62; LV.add(BG);   // local +x is the raised back, facing the tent and the door
      const bagAt=function(ph,th,sit){ const c=Math.cos(th), s=Math.max(0,Math.sin(th)), R=0.355*(1+0.035*Math.sin(ph*2+0.6)+0.02*Math.sin(ph*3+1.9)+0.02*sit), low=th>PI/2, r=R*Math.pow(s,low?0.42:0.74)*(low?1:1+0.03*Math.sin(th*2)), ym=0.135-0.012*sit;
        let x=r*Math.cos(ph), z=r*Math.sin(ph)*0.98, y;
        if(low) y=ym*(1-Math.pow(-c,0.55)); else { const bk=smooth(-0.10,0.30,x), dx=x+0.07, d2=dx*dx/(0.19*0.19)+z*z/(0.2*0.2), top=0.325+0.27*bk*(1-0.55*Math.pow(Math.abs(z)/0.36,2))-(0.118+0.060*sit)*Math.exp(-d2)-0.05*sit*bk; y=ym+(top-ym)*Math.pow(Math.max(0,c),0.62); x-=0.035*bk*Math.pow(Math.max(0,c),0.5)*(top-0.3)/0.27; }
        const band=Math.sin(clamp(th/PI,0,1)*PI), fold=0.0065*band*(Math.sin(ph*11+5*vn(ph*1.3,th*2,1))*smooth(0.9,1.9,th)+0.8*vn(Math.cos(ph)*5,th*6,Math.sin(ph)*5)), cr=low?0:0.006*Math.sin(Math.hypot(x+0.07,z)*70+3*vn(x*9,z*9,5))*Math.exp(-Math.pow((Math.hypot(x+0.07,z)-0.2)/0.07,2));
        return [x+Math.cos(ph)*fold,Math.max(0,y+cr+fold*0.4*(low?0:1)),z+Math.sin(ph)*fold]; };
      const cordB=canvasTex(256,32,[0.054,0.054],function(g,w,h){ for(let x=0;x<w;x++){ const v=Math.pow(Math.abs(Math.sin(x/w*PI*6)),0.55)*225+20|0; g.fillStyle='rgb('+v+','+v+','+v+')'; g.fillRect(x,0,1,h); } },false);
      const bagM=cloth(0xa9643f,{bumpMap:cordB,bumpScale:0.9,sheen:1,sheenRoughness:0.4,side:T.FrontSide}), pipeM=cloth(0x82492d), NU=112, NVB=72;
      const bagGeo=function(sit){ return weld(surf(NU,NVB,function(a,b){ return bagAt(-a*2*PI,(1-b)*PI,sit); },2.3,1.1),NU,NVB); }, bagG=bagGeo(0), pa=Float32Array.from(bagG.attributes.position.array), pb=Float32Array.from(bagGeo(1).attributes.position.array); mesh(BG,bagG,bagM);
      const seams=[0.55,1.6,2.65,3.7,4.75,5.8].map(function(ph){ const line=function(sit){ const o=[]; for(let i=0;i<=26;i++){ const p=bagAt(ph,0.12+i/26*2.25,sit); o.push(new V3(p[0]*1.004,p[1]+0.0015,p[2]*1.004)); } return o; }; const mk=function(sit){ return new T.TubeGeometry(new T.CatmullRomCurve3(line(sit)),60,0.0034,6); }, g=mk(0); mesh(BG,g,pipeM,0,0,0,oc); return [g,Float32Array.from(g.attributes.position.array),Float32Array.from(mk(1).attributes.position.array)]; });
(function(){ const a=bagAt(-0.10,0.86,0), b=bagAt(0.10,0.86,0); tube(BG,[[a[0]-0.004,a[1]-0.012,a[2]],[a[0]+0.020,a[1]+0.022,a[2]+0.004],[(a[0]+b[0])/2+0.034,(a[1]+b[1])/2+0.034,0],[b[0]+0.020,b[1]+0.022,b[2]-0.004],[b[0]-0.004,b[1]-0.012,b[2]]],0.0062,pipeM,24,8); })();   // carrying loop
      const throwAt=function(a,b,sit){ const zc=-0.150+0.035*Math.sin(b*4.2+0.4), hw=0.105+0.012*Math.sin(b*7), z=zc+(a-0.5)*2*hw, R=0.350, xe=Math.sqrt(Math.max(0.01,R*R-z*z)), s=0.05+b*0.55+0.012*Math.sin(a*9); let ph, th; if(s<xe-0.004){ const r=Math.hypot(s,z); ph=Math.atan2(z,s); th=Math.asin(clamp(Math.pow(r/R,1/0.74),0,1)); } else { ph=Math.atan2(z,xe); th=PI/2+(s-xe)*1.6; }
        const p=bagAt(ph,th,sit), up=Math.max(0.15,Math.cos(th)), sd=Math.sin(th), n=new V3(Math.cos(ph)*sd,up,Math.sin(ph)*sd).normalize();
        const edge=Math.pow(Math.abs(a*2-1),6), o=0.011+(1-edge)*(0.005+0.0085*(0.5+0.5*Math.sin(a*PI*5+b*2.2+Math.sin(b*9)))); return [p[0]+n.x*o,Math.max(0.006,p[1]+n.y*o),p[2]+n.z*o]; };   // a folded throw hung over one side of the back, in lengthwise folds
      const throwM=knit(0xd9c8a8), tGeo=function(sit){ return surf(40,54,function(a,b){ return throwAt(a,b,sit); },0.30,0.62); }, tg=tGeo(0), ta=Float32Array.from(tg.attributes.position.array), tb=Float32Array.from(tGeo(1).attributes.position.array); mesh(BG,tg,throwM);
      const fringe=[]; [0,1].forEach(function(e){ for(let i=0;i<24;i++){ const a=(i+0.5)/24, mk=function(sit){ const p=new V3().fromArray(throwAt(a,e?0.995:0.005,sit)), q=new V3().fromArray(throwAt(a,e?0.93:0.07,sit)), d=p.clone().sub(q).normalize().multiplyScalar(0.034), m=p.clone().addScaledVector(d,0.5), z=p.clone().add(d); m.z+=0.003*Math.sin(i*2.7); z.z+=0.006*Math.sin(i*3.1); if(!e){ m.y+=0.004; z.y+=0.002; } return new T.TubeGeometry(new T.CatmullRomCurve3([p,m,z]),6,0.0021,5); }, g=mk(0); fringe.push([g,Float32Array.from(g.attributes.position.array),Float32Array.from(mk(1).attributes.position.array)]); mesh(BG,g,throwM,0,0,0,oc); } });
      const setBag=function(v){ [[bagG,pa,pb],[tg,ta,tb]].concat(seams,fringe).forEach(function(q){ const p=q[0].attributes.position; for(let i=0;i<p.array.length;i++) p.array[i]=q[1][i]+(q[2][i]-q[1][i])*v; p.needsUpdate=true; q[0].computeVertexNormals(); }); weld(bagG,NU,NVB); };
      const sink=stepper(3,setBag), seatB=new T.Object3D(); seatB.position.set(1.93,0,1.10); seatB.rotation.y=-2.12; LV.add(seatB);   // looks at the tent
      act(K,{obj:BG,pt:at(1.86,1.0),on:function(){ return !E.seat; },label:function(){ return '坐進懶骨頭'; },act:function(){ E.sitAt(seatB,new V3(0,0.93,0),new V3(-0.33,0,0.70),'窩進懶骨頭了，往任一方向移動就會站起來'); sink.set(true); }});
      E.furnAnims.push({live:function(){ return sink.on&&!E.seat; },f:function(){ sink.set(false); return true; }});
      col(K,1.60,2.31,0.76,1.47,0.5);
      const seatT=new T.Object3D(); seatT.position.set(0.52,0,0.75); seatT.rotation.y=PI/2; LV.add(seatT);
      act(K,{obj:tentG,pt:at(TC.x+A+0.04,TC.z+0.05),on:function(){ return !E.seat&&!door.on; },label:function(){ return '鑽進帳篷坐下'; },act:function(){ E.sitAt(seatT,new V3(0,0.80,0),new V3(0.28,0,1.0),'坐在帳篷裡，往任一方向移動就會出來'); }});

      /* ---- low bookcase between the tent and the bean bag, with a mushroom lamp and a mug of cocoa ---- */
      const bk={x0:1.275,x1:1.575,z0:1.265,z1:1.476,h:0.56}, t=0.016, f0=0.0;
      bx(F,bk.x0,bk.x0+t,bk.z0,bk.z1,f0,bk.h,oakL); bx(F,bk.x1-t,bk.x1,bk.z0,bk.z1,f0,bk.h,oakL); bx(F,bk.x0+t,bk.x1-t,bk.z1-0.008,bk.z1,0.05,bk.h-t,oakL); [0.05,0.30].forEach(function(y){ bx(F,bk.x0+t,bk.x1-t,bk.z0+0.004,bk.z1-0.008,y,y+t,oakL); }); rbox(F,bk.x0-0.004,bk.x1+0.004,bk.z0-0.004,bk.z1,bk.h-t,bk.h+0.004,0.004,oakL); bx(F,bk.x0+t,bk.x1-t,bk.z0+0.02,bk.z0+0.032,f0,0.05,oakL);
      const covers=[0x8a4b3a,0xd9c7a4,0x5d7387,0x9aa583,0xc99a4b,0xe9e0d0,0x6b5b7a,0x3f5a55,0xc98d7a,0xb7c3c9].map(function(c){ return lam(c,{roughness:0.75}); });
      [[0.066,0.20],[0.316,0.19]].forEach(function(r,ri){ let x=bk.x0+t+0.004, n=ri*3; while(x<bk.x1-t-(ri?0.03:0.075)){ const w=0.014+rnd()*0.017, h=r[1]*(0.74+rnd()*0.26), d=0.125+rnd()*0.03, z=bk.z0+0.018+rnd()*0.008, m=covers[n++%10]; if(x+w>bk.x1-t) break;
          bx(F,x,x+0.0018,z,z+d,r[0],r[0]+h,m); bx(F,x+w-0.0022,x+w-0.0004,z,z+d,r[0],r[0]+h,m); bx(F,x+0.0018,x+w-0.0022,z+0.004,z+d-0.004,r[0]+0.003,r[0]+h-0.003,paper,oc);
          const sp=mesh(F,new T.CylinderGeometry(w/2-0.0002,w/2-0.0002,h,10,1,false,PI/2,PI),m,x+w/2-0.0002,r[0]+h/2,z+0.0005); sp.scale.z=0.45; if(rnd()<0.6) bx(F,x+0.001,x+w-0.0014,z-w*0.225-0.0008,z,r[0]+h*0.78,r[0]+h*0.8,lam(0xd8bf86,{roughness:0.5,metalness:0.3}),oc); x+=w+0.0008; } });
      posed(F,bk.x1-t-0.036,0.066,bk.z0+0.08,0.2,function(g){ lathe(g,[[0,0],[0.03,0],[0.032,0.004],[0.034,0.05],[0.036,0.056],[0.032,0.056],[0.03,0.01],[0,0.01]],lam(0xe7ddcb,{roughness:0.7})); for(let i=0;i<9;i++){ const a=i*2.4, r=i?0.013:0, s=mesh(g,new T.SphereGeometry(0.011,10,8),lam(0x8aa57f,{roughness:0.6}),Math.cos(a)*r,0.06+(i?0:0.006),Math.sin(a)*r); s.scale.set(0.7,1.2,1.4); s.rotation.set(0.6,a,0); } });
      const lampG=new T.Group(); lampG.position.set(1.355,bk.h+0.004,1.385); LV.add(lampG); const shadeM=lam(0xfaf1e0,{roughness:0.35,emissive:0xffc279,emissiveIntensity:0});
      lathe(lampG,[[0,0],[0.040,0],[0.042,0.004],[0.036,0.010],[0.015,0.020],[0.011,0.05],[0.012,0.11],[0,0.11]],lam(0xf3e8d4,{roughness:0.4})); lathe(lampG,[[0.012,0.106],[0.060,0.102],[0.066,0.103]].concat(Array.from({length:15},function(_,i){ const t=i/14*PI/2; return [0.071*Math.cos(t),0.110+0.063*Math.sin(t)]; })),shadeM,0,0,0,48);
      const mugOf=function(g,m,inside){ lathe(g,[[0,0],[0.030,0],[0.034,0.004],[0.037,0.03],[0.037,0.078],[0.0355,0.08],[0.034,0.078],[0.034,0.012],[0,0.01]],m); tube(g,[[0.035,0.064,0],[0.056,0.062,0],[0.062,0.042,0],[0.054,0.022,0],[0.035,0.02,0]],0.0048,m,24,10); mesh(g,new T.CircleGeometry(0.0342,28),inside,0,0.066,0,oc).rotation.x=-PI/2; };
      posed(F,1.505,bk.h+0.004,1.345,0.7,function(g){ mugOf(g,lam(0x7f8d74,{roughness:0.35}),lam(0x6a4128,{roughness:0.3})); [[0.006,0.004,0.3],[-0.012,-0.008,1.1],[-0.004,0.016,2]].forEach(function(q){ const m=mesh(g,new T.CylinderGeometry(0.007,0.007,0.010,12),lam(0xfdf6ec,{roughness:0.9}),q[0],0.069,q[1]); m.rotation.set(0.3,q[2],0.4); }); });
      col(K,bk.x0,bk.x1,bk.z0,bk.z1,0.6);

      /* ---- picture ledge over the bean bag, books facing out ---- */
      const lx0=1.50, lx1=2.26, ly=1.23; bx(F,lx0,lx1,D-0.092,D-0.004,ly,ly+0.014,oakL); bx(F,lx0,lx1,D-0.092,D-0.082,ly+0.014,ly+0.034,oakL); bx(F,lx0,lx1,D-0.014,D-0.004,ly+0.014,ly+0.05,oakL);
      const scene=[function(g,w,h){ g.fillStyle='#2f4358'; g.fillRect(0,0,w,h); g.fillStyle='#f4dfa4'; g.beginPath(); g.arc(w*0.66,h*0.3,34,0,7); g.fill(); g.fillStyle='#2f4358'; g.beginPath(); g.arc(w*0.74,h*0.27,29,0,7); g.fill(); g.fillStyle='#fff6dc'; for(let i=0;i<34;i++) g.fillRect(rnd()*w,rnd()*h*0.6,2.4,2.4); g.fillStyle='#22333f'; g.beginPath(); g.moveTo(0,h); g.lineTo(0,h*0.74); g.quadraticCurveTo(w*0.3,h*0.6,w*0.55,h*0.76); g.quadraticCurveTo(w*0.8,h*0.86,w,h*0.7); g.lineTo(w,h); g.fill(); },
        function(g,w,h){ g.fillStyle='#ecd9bd'; g.fillRect(0,0,w,h); g.fillStyle='#c4704a'; g.beginPath(); g.arc(w/2,h*0.42,46,0,7); g.fill(); g.fillStyle='#f7f1e6'; g.beginPath(); g.ellipse(w/2,h*0.72,52,34,0,0,7); g.fill(); g.beginPath(); g.arc(w*0.36,h*0.60,25,0,7); g.fill(); g.beginPath(); g.moveTo(w*0.24,h*0.55); g.lineTo(w*0.25,h*0.44); g.lineTo(w*0.34,h*0.51); g.moveTo(w*0.40,h*0.51); g.lineTo(w*0.48,h*0.44); g.lineTo(w*0.49,h*0.56); g.fill(); g.strokeStyle='#5a4638'; g.lineWidth=3; g.beginPath(); g.arc(w*0.31,h*0.6,5,0.2,2.9); g.stroke(); g.beginPath(); g.arc(w*0.42,h*0.6,5,0.2,2.9); g.stroke(); g.fillStyle='#c98a78'; g.beginPath(); g.arc(w*0.365,h*0.635,2.6,0,7); g.fill(); },
        function(g,w,h){ g.fillStyle='#a9bda6'; g.fillRect(0,0,w,h); [['#8aa38b',0.52],['#6d8a74',0.66],['#4f6d5c',0.8]].forEach(function(q,k){ g.fillStyle=q[0]; g.beginPath(); g.moveTo(0,h); for(let i=0;i<=12;i++) g.lineTo(i/12*w,h*q[1]+Math.sin(i*0.9+k*2)*16); g.lineTo(w,h); g.fill(); }); g.fillStyle='#f6ecd4'; g.beginPath(); g.moveTo(w*0.42,h*0.84); g.lineTo(w*0.56,h*0.62); g.lineTo(w*0.70,h*0.84); g.fill(); g.fillStyle='#d58f4f'; g.beginPath(); g.moveTo(w*0.52,h*0.84); g.lineTo(w*0.56,h*0.70); g.lineTo(w*0.60,h*0.84); g.fill(); }];
      [[1.60,0.15,0.20,0,0x26343f],[1.835,0.19,0.19,1,0xcaa77c],[2.09,0.16,0.215,2,0x567260]].forEach(function(q){ posed(F,q[0],ly+0.0145,D-0.058,PI,function(g){ const p=new T.Group(); p.rotation.x=-0.13; g.add(p); const tx=canvasTex(224,Math.round(224*q[2]/q[1]),null,scene[q[3]]); bx(p,-q[1]/2,q[1]/2,-0.007,0.007,0,q[2],lam(q[4],{roughness:0.7})); mesh(p,new T.PlaneGeometry(q[1]-0.002,q[2]-0.002),lam(0xffffff,{map:tx,roughness:0.55}),0,q[2]/2,0.0075,oc); }); });

      /* ---- fairy lights: three soft swags under the ceiling, a fine strand round the tent's opening ---- */
      const wire=lam(0x5b4a38,{roughness:0.7}), copper=lam(0xb98552,{metalness:0.7,roughness:0.4}), bulbM=glowMat(0xffc56e,0xd9ccb0), LG2=new T.Group(); LV.add(LG2);
      const bulbs=[], tiny=[], swag=function(a,b,s,step){ const A3=new V3().fromArray(a), B3=new V3().fromArray(b), P=[]; for(let i=0;i<=16;i++){ const u=i/16, p=A3.clone().lerp(B3,u); p.y-=s*4*u*(1-u); P.push(p); } const c=new T.CatmullRomCurve3(P); mesh(LG2,new T.TubeGeometry(c,48,0.0017,5),wire,0,0,0,oc); const n=Math.round(c.getLength()/step); for(let i=1;i<n;i++) bulbs.push(c.getPointAt(i/n)); };
      const HK=[[0.02,2.30,0.10],[1.30,2.36,D-0.02],[W-0.02,2.34,0.30],[0.02,2.30,1.40]]; swag(HK[0],HK[1],0.17,0.125); swag(HK[1],HK[2],0.14,0.125); swag(HK[3],HK[1],0.13,0.125);
      HK.forEach(function(h){ mesh(LG2,new T.SphereGeometry(0.007,10,8),M.steel,h[0],h[1],h[2]); });
      const inst=function(geo,mat,pts,dy){ const m=new T.InstancedMesh(geo,mat,pts.length), o=new T.Matrix4(); pts.forEach(function(p,i){ m.setMatrixAt(i,o.makeTranslation(p.x,p.y+dy,p.z)); }); m.castShadow=false; LG2.add(m); return m; };
      inst(new T.SphereGeometry(0.0125,14,10),bulbM,bulbs,-0.026); inst(new T.CylinderGeometry(0.0046,0.0058,0.017,10),wire,bulbs,-0.008);
      [0,1].forEach(function(i){ const P=[]; for(let k=0;k<=64;k++){ const h=0.05+k/64*1.28, p=pole(i,h), a=k*0.62; P.push(new V3(p[0]+Math.cos(a)*0.0225,h,p[2]+Math.sin(a)*0.0225)); } const c=new T.CatmullRomCurve3(P); mesh(LG2,new T.TubeGeometry(c,200,0.0008,4),copper,0,0,0,oc); for(let k=1;k<24;k++) tiny.push(c.getPointAt(k/24)); });
      (function(){ const P=[]; for(let k=0;k<=20;k++){ const s=k/20, a=pole(0,HY), b=pole(1,HY), e=4*s*(1-s); P.push(new V3(mix(a[0],b[0],s)+0.03-e*0.045,HY-0.004-0.035*Math.abs(Math.sin(s*PI*4)),mix(a[2],b[2],s))); } const c=new T.CatmullRomCurve3(P); mesh(LG2,new T.TubeGeometry(c,60,0.0008,4),copper,0,0,0,oc); for(let k=1;k<13;k++) tiny.push(c.getPointAt(k/13)); })();
      inst(new T.SphereGeometry(0.0042,8,6),bulbM,tiny,0);
      const haloT=canvasTex(64,64,null,function(g){ const q=g.createRadialGradient(32,32,0,32,32,32); q.addColorStop(0,'rgba(255,214,150,0.95)'); q.addColorStop(0.25,'rgba(255,190,110,0.35)'); q.addColorStop(1,'rgba(255,170,90,0)'); g.fillStyle=q; g.fillRect(0,0,64,64); });
      const halos=[[bulbs,0.17,-0.026,0.55],[tiny,0.055,0,0.75]].map(function(q){ const m=new T.Points(new T.BufferGeometry().setFromPoints(q[0].map(function(p){ return new V3(p.x,p.y+q[2],p.z); })),new T.PointsMaterial({map:haloT,size:q[1],transparent:true,opacity:q[3],blending:T.AdditiveBlending,depthWrite:false})); m.renderOrder=2; m.visible=false; LG2.add(m); return m; });
      const pIn=point(K,TC.x+0.05,0.62,TC.z,0xffb467,2.4), pStr=point(K,1.35,2.02,0.85,0xffcb8e,4.2), pLamp=point(K,1.36,0.80,1.28,0xffbe78,1.8);
      lampSet(K,'串燈',at(1.45,0.95),LG2,function(v){ bulbM.userData.set(v); halos.forEach(function(h){ h.visible=v; }); pStr.intensity=v?0.22*PLI:0; });
      lampSet(K,'小夜燈',at(1.42,1.16),lampG,function(v){ shadeM.emissiveIntensity=v?1.0:0; lanternG.userData.set(v); pLamp.intensity=v?0.10*PLI:0; pIn.intensity=v?0.13*PLI:0; canvasM.emissiveIntensity=v?0.16:0; });

      /* ---- linen curtain on the west window ---- */
      const C=E.Catalog.curtains(WIN.z1-WIN.z0,0.87,2.2,{color:0xe3d5ba,tie:true}), CG=new T.Group(); CG.position.set(0.075,0,(WIN.z0+WIN.z1)/2); CG.rotation.y=PI*1.5; CG.add(C.group); LV.add(CG); E.curtainSets.push(C);
      C.anims.forEach(function(f){ E.furnAnims.push({live:function(){ return now()===K; },f:f}); });
      C.actions.forEach(function(a){ act(K,{obj:CG,pt:at(0.6,0.62),label:a.label,act:a.act}); });
      /* a felt ball for the cat */
      posed(F,1.50,0.058,0.86,0,function(g){ mesh(g,new T.SphereGeometry(0.032,20,14),cloth(0x7f8fa0,{bumpScale:2})); tube(g,[[0.024,0.018,0.008],[0.045,0.010,0.012],[0.07,-0.026,0.004],[0.11,-0.030,0.03],[0.135,-0.031,0.005]],0.0016,cloth(0x7f8fa0),24,5); });
    })();

    /* ================================================================ B. two-mat tea room ================================================================ */
    (function(){
      const K='tea', G=V[K].fin, F=V[K].fur, LV=V[K].live, SK=0.014;
      const mudB=canvasTex(512,512,[0.7,0.7],function(g,w,h){ g.fillStyle='#808080'; g.fillRect(0,0,w,h); for(let i=0;i<9000;i++){ const v=60+rnd()*150|0; g.fillStyle='rgba('+v+','+v+','+v+',0.5)'; g.fillRect(rnd()*w,rnd()*h,1+rnd()*2.4,1+rnd()*2.4); } },false);
      const mud=function(a,b,c){ return canvasTex(1024,1024,[1.4,1.4],function(g,w,h){ g.fillStyle='rgb('+a+','+b+','+c+')'; g.fillRect(0,0,w,h); for(let i=0;i<70;i++){ const x0=rnd()*w, y0=rnd()*h, r=60+rnd()*150, v=rnd()<0.5?'255,240,205':'110,82,48'; [-w,0,w].forEach(function(ox){ [-h,0,h].forEach(function(oy){ const x=x0+ox, y=y0+oy; if(x+r<0||x-r>w||y+r<0||y-r>h) return; const q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba('+v+',0.07)'); q.addColorStop(1,'rgba('+v+',0)'); g.fillStyle=q; g.fillRect(x-r,y-r,2*r,2*r); }); }); }
        for(let i=0;i<14000;i++){ g.fillStyle=rnd()<0.5?'rgba(90,66,38,0.12)':'rgba(255,242,212,0.13)'; g.fillRect(rnd()*w,rnd()*h,2,2); }
        for(let i=0;i<620;i++){ g.strokeStyle='rgba('+(rnd()<0.6?'226,200,146':'120,90,54')+',0.42)'; g.lineWidth=1.1; const x=rnd()*w, y=rnd()*h, q=rnd()*7, l=5+rnd()*13; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(q)*l,y+Math.sin(q)*l); g.stroke(); } }); };   // earth plaster flecked with chopped straw
      const wallM=lam(0xffffff,{map:mud(184,158,116),bumpMap:mudB,bumpScale:0.8,roughness:1,envMapIntensity:0.25}), tokoM=lam(0xffffff,{map:mud(146,118,84),bumpMap:mudB,bumpScale:0.9,roughness:1,envMapIntensity:0.25}), washiW=lam(0xe9e2d0,{roughness:0.95}), skirtP=lam(0x7d8179,{roughness:0.95});
      const cedar=lam(0xb98d61,{roughness:0.62,map:M.oak.map||null}), cedarD=lam(0x7b5638,{roughness:0.55,map:M.oak.map||null}), boards=pbr(0xb48a60,'hinoki_pale',2.3,{color:0xc99d70,normalScale:0.5});
      skin(G,wallM,0,H,SK);
      bx(G,0.0145,1.49,D-SK-0.0012,D-SK,0.02,0.29,skirtP,oc); bx(G,0.0145,DOOR.x0-0.045,SK,SK+0.0012,0.02,0.29,skirtP,oc); bx(G,SK,SK+0.0012,SK,D-SK,0.02,0.29,skirtP,oc);   // 腰張り: paper along the foot of the wall behind the guests
      casing(G,cedar,0.045,0.024);
      [[SK,SK+0.03,SK,SK+0.03],[SK,SK+0.03,D-SK-0.03,D-SK],[W-SK-0.03,W-SK,D-SK-0.03,D-SK]].forEach(function(r){ bx(G,r[0],r[1],r[2],r[3],0,H,cedar,oc); });   // corner posts

      /* floor: two small-size mats with plain dark borders, an adzed chestnut board by the door */
      const TX=1.49, nag=canvasTex(512,512,[0.36,0.36],function(g,w,h){ g.fillStyle='#777'; g.fillRect(0,0,w,h); for(let j=0;j<9;j++) for(let i=0;i<4;i++){ const x=(i+(j%2)*0.5+0.12*Math.sin(j*3+i))*w/4, y=(j+0.5)*h/9; [0,w].forEach(function(o){ g.save(); g.translate(x-o,y); g.scale(1,0.42); const q=g.createRadialGradient(0,0,4,0,0,w/7); q.addColorStop(0,'#2c2c2c'); q.addColorStop(0.9,'#a5a5a5'); q.addColorStop(1,'rgba(160,160,160,0)'); g.fillStyle=q; g.beginPath(); g.arc(0,0,w/7,0,7); g.fill(); g.restore(); }); } },false);
      const chest=lam(0x9a6d45,{roughness:0.5,map:M.oak.map||null,bumpMap:nag,bumpScale:2.6}); [0,1,2,3].forEach(function(i){ const w=(D-0.0)/4; bx(G,TX+0.045,W,i*w+0.0008,(i+1)*w-0.0008,0.004,0.0135,chest,oc); });
      bx(G,TX,TX+0.045,0,D,0.004,0.0215,cedarD,oc);   // threshold strip between board and mats
      const igusa=function(bump){ return canvasTex(512,512,[0.12,0.12],function(g,w,h){ g.fillStyle=bump?'#8a8a8a':'#b9b382'; g.fillRect(0,0,w,h); const rows=8, s=h/rows; for(let j=0;j<rows;j++) for(let x=0;x<w;x+=4){ const v=rnd(); if(bump){ const e=170+v*60|0; g.fillStyle='rgb('+e+','+e+','+e+')'; } else g.fillStyle=['#b7b17c','#c1bb8a','#aca672','#bdb888','#b3ae7e'][v*5|0]; g.fillRect(x,j*s+1,3.4,s-3); }
        for(let j=0;j<=rows;j++){ const q=g.createLinearGradient(0,j*s-9,0,j*s+9); const c=bump?'20,20,20':'84,78,42'; q.addColorStop(0,'rgba('+c+',0)'); q.addColorStop(0.5,'rgba('+c+','+(bump?0.9:0.5)+')'); q.addColorStop(1,'rgba('+c+',0)'); g.fillStyle=q; g.fillRect(0,j*s-9,w,18); } },!bump); };   // rush runs across the mat, the warp furrows every 1.5 cm along it
      const tat=lam(0xffffff,{map:igusa(false),bumpMap:igusa(true),bumpScale:1.1,roughness:0.85,envMapIntensity:0.3}), heri=cloth(0x2c3530,{side:T.FrontSide});
      [0,1].forEach(function(i){ const z0=i*D/2+(i?0.0008:SK), z1=(i+1)*D/2-(i?SK:0.0008); bx(G,SK,TX-0.0008,z0,z1,0.004,0.0185,tat,oc); bx(G,SK,TX-0.0008,z0,z0+0.028,0.0185,0.0196,heri,oc); bx(G,SK,TX-0.0008,z1-0.028,z1,0.0185,0.0196,heri,oc); });
      const fy=0.0196;

      /* ceiling: cedar boards on battens over the mats, a plain papered ceiling over the entrance */
      bx(V.tea.top,0,TX,0,D,H-0.062,H-0.052,boards,oc); for(let i=0;i<=5;i++){ const z=SK+0.012+i*(D-2*SK-0.024)/5; bx(V.tea.top,0,TX,z-0.011,z+0.011,H-0.080,H-0.062,cedar,oc); }
      bx(V.tea.top,TX,TX+0.045,0,D,H-0.115,H,cedar,oc); bx(V.tea.top,TX+0.045,W,0,D,H-0.006,H-0.003,washiW,oc);
      [[TX+0.045,W,SK,SK+0.018],[TX+0.045,W,D-SK-0.018,D-SK],[W-SK-0.018,W-SK,SK,D-SK]].forEach(function(r){ bx(V.tea.top,r[0],r[1],r[2],r[3],H-0.03,H-0.006,cedar,oc); });

      /* tokonoma facing the door: a raised board, a polished log post, a lintel, a hanging scroll and one camellia */
      const kx0=TX+0.045, kx1=W-SK, kz=1.19, kh=0.12, kl=1.92;
      bx(G,TX,kx0,kz+0.03,D,0.02,H-0.115,wallM); bx(G,kx0,kx1,D-SK-0.003,D-SK,kh,kl+0.1,tokoM,oc); bx(G,kx0,kx0+0.003,kz+0.03,D-SK,kh,kl+0.1,tokoM,oc); bx(G,kx1-0.003,kx1,kz+0.02,D-SK,kh,kl+0.1,tokoM,oc);
      const keya=lam(0x8a5a35,{roughness:0.28,map:M.oak.map||null,envMapIntensity:0.8}), lacq=lam(0x1d1512,{roughness:0.18,envMapIntensity:1});
      rbox(G,kx0,kx1,kz-0.004,kz+0.05,0.0135,kh+0.004,0.005,lacq); bx(G,kx0,kx1,kz+0.05,D-SK,kh-0.02,kh,keya);
      bx(G,kx0,kx1,kz+0.004,kz+0.040,kl,kl+0.055,cedar); bx(G,kx0,kx1,kz+0.012,kz+0.032,kl+0.055,H-0.006,wallM,oc);
      const logM=lam(0x9a6b46,{roughness:0.42,map:M.oak.map||null,envMapIntensity:0.7}); mesh(G,weld(surf(36,60,function(a,b){ const h=b*(H-0.115-0.0135), q=-a*2*PI, r=0.037+0.0022*vn(Math.cos(q)*1.5,h*3.1,Math.sin(q)*1.5)+0.0012*Math.sin(h*7+q)-0.0024*b; return [TX+0.022+Math.cos(q)*r,0.0135+h,kz+0.012+Math.sin(q)*r]; },0.23,2.4),36,60),logM);
      [[0.62,0.6],[1.36,2.4],[2.02,1.5]].forEach(function(q){ const m=mesh(G,new T.SphereGeometry(0.009,12,8),lam(0x6d4529,{roughness:0.5}),TX+0.022+Math.sin(q[1])*0.0335,q[0],kz+0.012-Math.abs(Math.cos(q[1]))*0.0335,oc); m.scale.set(1,1.5,0.5); });   // knots
      const ink=canvasTex(360,820,null,function(g,w,h){ const q=g.createLinearGradient(0,0,0,h); q.addColorStop(0,'#efe6d0'); q.addColorStop(1,'#e7dcc2'); g.fillStyle=q; g.fillRect(0,0,w,h);
        g.strokeStyle='rgba(60,54,46,0.35)'; g.lineWidth=2; g.beginPath(); g.arc(w*0.68,h*0.2,40,0,7); g.stroke();
        const hill=function(y,amp,a,s){ const p=[]; for(let i=0;i<=60;i++){ const u=i/60; p.push([u*w,y-amp*(0.55*Math.pow(Math.sin(u*PI*1.1+s),2)+0.3*(vn(u*5+s*7,1,2)+0.4)+0.1*vn(u*17,s,4))]); } const gr=g.createLinearGradient(0,y-amp,0,y+60); gr.addColorStop(0,'rgba(38,36,34,'+a+')'); gr.addColorStop(1,'rgba(38,36,34,0)'); g.fillStyle=gr; g.beginPath(); g.moveTo(0,y+60); p.forEach(function(c){ g.lineTo(c[0],c[1]); }); g.lineTo(w,y+60); g.fill(); };
        hill(h*0.46,130,0.22,0.6); hill(h*0.58,120,0.36,2.1); hill(h*0.71,80,0.6,3.6);
        g.strokeStyle='rgba(30,28,26,0.8)'; g.lineCap='round'; [[0.17,0.80,-0.05],[0.23,0.82,0.04],[0.12,0.815,0.02]].forEach(function(t){ g.lineWidth=5; g.beginPath(); g.moveTo(w*t[0],h*t[1]); g.quadraticCurveTo(w*(t[0]+t[2]),h*(t[1]-0.06),w*(t[0]+t[2]*0.6),h*(t[1]-0.12)); g.stroke(); g.lineWidth=3; for(let i=0;i<16;i++){ const y=h*(t[1]-0.03-i*0.006), x=w*(t[0]+t[2]*0.7), l=(17-i)*2.2; g.globalAlpha=0.5; g.beginPath(); g.moveTo(x-l,y+5); g.quadraticCurveTo(x,y-6,x+l,y+4); g.stroke(); g.globalAlpha=1; } });
        g.strokeStyle='rgba(40,38,36,0.3)'; g.lineWidth=1.6; for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(w*(0.38+rnd()*0.2),h*(0.83+i*0.016)); g.lineTo(w*(0.68+rnd()*0.25),h*(0.83+i*0.016)); g.stroke(); }
        g.fillStyle='rgba(30,28,26,0.75)'; g.beginPath(); g.moveTo(w*0.6,h*0.856); g.quadraticCurveTo(w*0.67,h*0.874,w*0.75,h*0.853); g.quadraticCurveTo(w*0.68,h*0.864,w*0.6,h*0.856); g.fill(); g.fillStyle='#a63a2a'; g.fillRect(w*0.08,h*0.925,17,17); });   // ink landscape: moon, hills, pines, a boat, a plain red seal
      const brocade=canvasTex(128,128,[0.05,0.05],function(g,w,h){ g.fillStyle='#6d7a72'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(214,196,140,0.5)'; g.lineWidth=2.5; [[0,0],[64,64],[128,0],[0,128],[128,128]].forEach(function(c){ [14,26].forEach(function(r){ g.beginPath(); g.arc(c[0],c[1],r,0,7); g.stroke(); }); }); });
      (function(){ const sx=(kx0+kx1)/2+0.045, z=D-SK-0.010, y1=1.80, y0=0.66, w=0.31, silk=lam(0xffffff,{map:brocade,roughness:0.7}), inner=lam(0xd9cfb4,{roughness:0.8});
        mesh(F,surf(6,40,function(a,b){ return [sx+(0.5-a)*w,mix(y0,y1,b),z-0.0015*Math.sin(b*9)]; },w,y1-y0),silk); mesh(F,surf(2,24,function(a,b){ return [sx+(0.5-a)*(w-0.05),mix(0.86,1.60,b),z-0.002-0.0015*Math.sin((0.86+0.74*b-y0)/(y1-y0)*9)]; }),inner,0,0,0,oc); mesh(F,surf(2,24,function(a,b){ return [sx+(0.5-a)*(w-0.062),mix(0.885,1.575,b),z-0.0028-0.0015*Math.sin((0.885+0.69*b-y0)/(y1-y0)*9)]; }),lam(0xffffff,{map:ink,roughness:0.95}),0,0,0,oc);
        [-0.075,0.075].forEach(function(d){ bx(F,sx+d-0.006,sx+d+0.006,z-0.0045,z-0.003,1.62,y1,inner,oc); });   // the two hanging bands
        rod(F,[sx-w/2-0.018,y0,z-0.004],[sx+w/2+0.018,y0,z-0.004],0.011,0.011,lam(0x3a2418,{roughness:0.35})); [-1,1].forEach(function(s){ rod(F,[sx+s*(w/2+0.004),y0,z-0.004],[sx+s*(w/2+0.022),y0,z-0.004],0.0125,0.0125,lam(0xeee3cc,{roughness:0.4})); }); rod(F,[sx-w/2,y1,z],[sx+w/2,y1,z],0.005,0.005,cedarD,8);
        const cord=lam(0x7c6a4a,{roughness:0.8}); tube(F,[[sx-0.085,y1,z],[sx,y1+0.062,z+0.002]],0.0016,cord,6,5); tube(F,[[sx+0.085,y1,z],[sx,y1+0.062,z+0.002]],0.0016,cord,6,5); rod(F,[sx,y1+0.062,z-0.008],[sx,y1+0.062,D-SK],0.0025,0.0025,M.steel,8); })();
      (function(){ const vx=kx0+0.155, vz=kz+0.135, bam=lam(0xa98a55,{roughness:0.45}), leaf=lam(0x2f4f33,{roughness:0.28,side:T.DoubleSide,envMapIntensity:0.9}), stem=lam(0x5b4630,{roughness:0.8}), red=lam(0xb3283a,{roughness:0.55,side:T.DoubleSide});
        rbox(F,vx-0.075,vx+0.075,vz-0.06,vz+0.06,kh,kh+0.012,0.003,lacq); lathe(F,[[0,0],[0.031,0],[0.033,0.003],[0.0315,0.05],[0.0335,0.056],[0.0335,0.060],[0.031,0.066],[0.030,0.15],[0.0325,0.157],[0.0325,0.161],[0.030,0.167],[0.0295,0.215],[0.024,0.215],[0.024,0.12],[0,0.12]],bam,vx,kh+0.012,vz,32);   // a cut bamboo node as the vase
        const b0=kh+0.13, stemP=[[vx,b0,vz],[vx+0.012,b0+0.13,vz-0.01],[vx+0.05,b0+0.21,vz-0.022],[vx+0.09,b0+0.265,vz-0.02]]; tube(F,stemP,0.0026,stem,24,7); tube(F,[[vx+0.014,b0+0.13,vz-0.01],[vx-0.012,b0+0.18,vz-0.02],[vx-0.05,b0+0.205,vz-0.03]],0.0018,stem,16,6);
        const lf=function(x,y,z,ry,rx,rz,s){ const g=new T.Group(); g.position.set(x,y,z); g.rotation.set(rx,ry,rz); mesh(g,surf(8,14,function(a,b){ const v=a*2-1, w=0.021*Math.pow(Math.sin(PI*Math.pow(b,0.85)),0.8); return [v*w*s,(0.004*v*v-0.012*b*b)*s,-b*0.072*s]; }),leaf); return g; };
        const all=new T.Group(); [[0.03,0.17,-0.018,0.7,0.2,0.3,1],[0.055,0.215,-0.02,2.6,0.35,-0.2,1.05],[0.075,0.245,-0.02,-1.4,0.25,0.35,1],[-0.02,0.185,-0.022,1.9,0.15,0.2,0.95],[-0.05,0.205,-0.03,2.3,-0.1,0.4,0.9],[-0.05,0.205,-0.03,0.6,0.3,-0.3,0.85]].forEach(function(q){ all.add(lf(vx+q[0],b0+q[1],vz+q[2],q[3],q[4],q[5],q[6])); }); bake(all,F);
        posed(F,vx+0.098,b0+0.275,vz-0.028,0.35,function(g){ const c=new T.Group(); c.rotation.set(-1.05,0,-0.25); g.add(c); for(let r=0;r<2;r++) for(let i=0;i<(r?5:6);i++){ const p=new T.Group(); p.rotation.y=i/(r?5:6)*2*PI+r*0.5; c.add(p); mesh(p,surf(8,8,function(a,b){ const v=a*2-1, w=(r?0.016:0.021)*Math.pow(Math.sin(PI*(0.16+0.74*b)),0.7), o=(r?0.021:0.031)*b; return [v*w,0.004+(r?0.026:0.019)*Math.pow(b,0.7)-0.004*v*v+(b>0.85?-0.003:0),o]; }),red); } const yel=lam(0xe9b93f,{roughness:0.8}); for(let i=0;i<14;i++){ const a=i*2.4, q=0.0018*Math.sqrt(i); rod(c,[q,0.004,0],[Math.cos(a)*q*1.3,0.021,Math.sin(a)*q*1.3],0.0007,0.0013,yel,5); } mesh(c,new T.SphereGeometry(0.009,12,8),lam(0x6f8a4b,{roughness:0.6}),0,0,0); });
        const bud=mesh(F,new T.SphereGeometry(0.0095,14,10),red,vx-0.056,b0+0.212,vz-0.034); bud.scale.set(0.85,1.25,0.85); })();
      const tokoL=glowMat(0xffdca8,0xcabd9f); bx(LV,kx0+0.05,kx1-0.05,kz+0.046,kz+0.058,kl+0.02,kl+0.026,tokoL,oc);
      col(K,TX,W,kz-0.01,D,H);

      /* shoji inside the window: two panels on a grooved track */
      const SH=new T.Group(); LV.add(SH); const paperM=lam(0xf0e7d3,{roughness:0.95,emissive:0xfff0d6,emissiveIntensity:0,side:T.DoubleSide}), sa=WIN.z0-0.012, sb=WIN.z1+0.012, sm=(sa+sb)/2, sw=(sb-sa)/2+0.012, sy0=WIN.y0+0.004, sy1=WIN.y1+0.012;
      bx(G,0.024,0.088,sa-0.03,sb+0.03,WIN.y0-0.030,WIN.y0+0.002,cedar,oc); bx(G,0.024,0.088,sa-0.03,sb+0.03,sy1+0.002,sy1+0.034,cedar,oc); [[sa-0.03,sa],[sb,sb+0.03]].forEach(function(r){ bx(G,0.024,0.088,r[0],r[1],WIN.y0+0.002,sy1+0.002,cedar,oc); });
      const kum=lam(0xd6b98f,{roughness:0.6}), leaf=function(x,z0){ const g=new T.Group(); g.position.set(x,0,z0); const f=0.022; bx(g,-0.009,0.009,0,f,sy0,sy1,kum); bx(g,-0.009,0.009,sw-f,sw,sy0,sy1,kum); bx(g,-0.009,0.009,f,sw-f,sy0,sy0+0.03,kum); bx(g,-0.009,0.009,f,sw-f,sy1-f,sy1,kum);
        for(let i=1;i<4;i++){ const z=f+(sw-2*f)*i/4; bx(g,-0.004,0.007,z-0.0035,z+0.0035,sy0+0.03,sy1-f,kum,oc); } for(let i=1;i<7;i++){ const y=sy0+0.03+(sy1-f-sy0-0.03)*i/7; bx(g,-0.004,0.007,f,sw-f,y-0.0035,y+0.0035,kum,oc); }
        bx(g,-0.006,-0.0045,f*0.6,sw-f*0.6,sy0+0.012,sy1-0.01,paperM); SH.add(g); return g; };
      leaf(0.046,sa); const mv=leaf(0.070,sb-sw), mz=mv.position.z, shoji=stepper(1.7,function(v){ mv.position.z=mz-(sw-0.026)*v; });
      mesh(mv,new T.CylinderGeometry(0.014,0.014,0.002,20),cedarD,0.0095,1.42,0.011).rotation.z=PI/2;
      act(K,{obj:SH,pt:at(0.55,0.62),label:function(){ return shoji.on?'拉上障子':'拉開障子'; },act:function(){ shoji.set(!shoji.on); }});
      let day=null; E.furnAnims.push({live:function(){ return now()===K&&day!==(E.sleepOn?-1:E.hour); },f:function(){ day=E.sleepOn?-1:E.hour; paperM.emissiveIntensity=day<0?0:0.42*clamp((day-5.5)/2,0,1)*clamp((18.4-day)/1.8,0,1); return false; }});   // daylight through the paper

      /* low table with a waney edge, two floor cushions */
      const tx=0.77, tz=0.745, tw=0.60, td=0.35, th=0.27, wal=lam(0x7a5236,{roughness:0.38,map:M.oak.map||null,envMapIntensity:0.7});
      (function(){ const s=new T.Shape(), n=26, e=function(u,k){ return td/2-0.008+0.009*vn(u*5+k*9,k,1)+0.004*vn(u*14,k,2); }; for(let i=0;i<=n;i++){ const u=i/n; if(i) s.lineTo((u-0.5)*tw,-e(u,1)); else s.moveTo(-tw/2,-e(0,1)); } for(let i=n;i>=0;i--) s.lineTo((i/n-0.5)*tw,e(i/n,2)); s.closePath();
        const g=new T.ExtrudeGeometry(s,{depth:0.020,bevelEnabled:true,bevelThickness:0.004,bevelSize:0.004,bevelSegments:3}); g.rotateX(-PI/2); mesh(F,g,wal,tx,fy+th-0.024,tz); [-1,1].forEach(function(k){ rbox(F,tx+k*0.215-0.014,tx+k*0.215+0.014,tz-0.125,tz+0.125,fy,fy+th-0.026,0.004,wal); }); bx(F,tx-0.202,tx+0.202,tz-0.012,tz+0.012,fy+0.15,fy+0.18,wal); })();
      col(K,tx-tw/2,tx+tw/2,tz-td/2,tz+td/2,0.45);
      const indigo=cloth(0x3e5063,{side:T.FrontSide}), moss=cloth(0x77775a,{side:T.FrontSide}); [[0.262,indigo,cloth(0x2f3e4e)],[1.228,moss,cloth(0x5f5f45)]].forEach(function(q){ posed(F,tx,fy+0.026,q[0],0.02,function(g){ cushion(g,0.47,0.43,0.062,q[1],q[2],{pin:0.025,k:0.3,tuft:1,pr:0.0028}); [[0.018,0],[-0.018,0],[0,0.018],[0,-0.018]].forEach(function(c){ rod(g,[0,0.0205,0],[c[0],0.0245,c[1]],0.0014,0.0011,q[2],5); }); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){ for(let i=0;i<4;i++) rod(g,[c[0]*0.233,0,c[1]*0.213],[c[0]*(0.262+0.004*i),-0.018,c[1]*(0.232+0.008*(3-i))],0.0012,0.0016,q[2],5); }); }); });

      /* tea things: bamboo tray, side-handled pot, two cups, whisked-tea bowl with whisk and scoop, caddies, a sweet */
      const ttop=fy+th, bamM=lam(0xc8a768,{roughness:0.5}), clay=lam(0x7d3f2c,{roughness:0.42,envMapIntensity:0.6}), glaze=lam(0xe4e2d4,{roughness:0.22,envMapIntensity:0.9}), sip=lam(0xb9b04e,{roughness:0.12,transparent:true,opacity:0.92,envMapIntensity:1});
      const TR={x:tx+0.075,z:tz,w:0.30,d:0.20}; rbox(F,TR.x-TR.w/2,TR.x+TR.w/2,TR.z-TR.d/2,TR.z+TR.d/2,ttop,ttop+0.018,0.006,lam(0x6b4a30,{roughness:0.5})); for(let i=0;i<13;i++){ const z=TR.z-TR.d/2+0.016+i*(TR.d-0.032)/12; bx(F,TR.x-TR.w/2+0.012,TR.x+TR.w/2-0.012,z-0.0052,z+0.0052,ttop+0.018,ttop+0.0225,bamM,oc); }
      const ty=ttop+0.0225, cupPts=[[0,0],[0.018,0],[0.0185,0.006],[0.026,0.012],[0.033,0.030],[0.0355,0.052],[0.0345,0.053],[0.0315,0.031],[0.023,0.014],[0,0.011]], cups=[[TR.x+0.085,TR.z-0.045],[TR.x+0.085,TR.z+0.048]];
      const tea=cups.map(function(c){ lathe(F,cupPts,glaze,c[0],ty,c[1],32); const m=mesh(LV,new T.CircleGeometry(1,28),sip,c[0],ty+0.013,c[1],oc); m.rotation.x=-PI/2; m.visible=false; return m; });
      const pot=new T.Group(), potIn=new T.Group(); pot.add(potIn); LV.add(pot); const PH=[TR.x-0.055,ty,TR.z];
      lathe(potIn,[[0,0],[0.030,0],[0.032,0.003],[0.045,0.014],[0.052,0.032],[0.048,0.050],[0.036,0.062],[0.030,0.064],[0.029,0.060],[0,0.058]],clay,0,0,0,44); lathe(potIn,[[0.031,0.063],[0.032,0.066],[0.022,0.072],[0.007,0.075],[0.005,0.080],[0.0085,0.086],[0.006,0.091],[0,0.092]],clay,0,0,0,32);
      mesh(potIn,new T.TubeGeometry(new T.QuadraticBezierCurve3(new V3(0.040,0.030,0),new V3(0.066,0.036,0),new V3(0.078,0.062,0)),16,0.0072,12),clay); rod(potIn,[0,0.036,0.046],[0,0.058,0.112],0.0085,0.0115,clay,18); mesh(potIn,new T.SphereGeometry(0.0115,16,10),clay,0,0.058,0.112).scale.set(1,1,0.6);   // spout toward the cups, the hollow handle at a right angle to it
      pot.position.fromArray(PH);
      posed(F,tx-0.185,ttop,tz-0.075,0.4,function(g){ const raku=lam(0x2a2420,{roughness:0.32,envMapIntensity:0.7}); mesh(g,weld(surf(48,26,function(a,b){ const P=[[0.0,0.008],[0.026,0.008],[0.028,0],[0.031,0.001],[0.032,0.010],[0.050,0.018],[0.057,0.036],[0.0575,0.062],[0.0585,0.074],[0.0555,0.075],[0.0535,0.060],[0.052,0.038],[0.043,0.022],[0,0.016]], q=(1-b)*(P.length-1), i=Math.min(P.length-2,Math.floor(q)), t=q-i, r=mix(P[i][0],P[i+1][0],t), y=mix(P[i][1],P[i+1][1],t), an=a*2*PI, k=1+(r>0.04?0.022*Math.sin(an*2+0.5)+0.012*Math.sin(an*5):0); return [Math.cos(an)*r*k,y+(y>0.05?0.0022*Math.sin(an*3):0),Math.sin(an)*r*k]; }),48,26),Object.assign(raku,{side:T.DoubleSide})); });
      posed(F,tx-0.215,ttop,tz+0.085,0,function(g){ const b=lam(0xdcc48e,{roughness:0.6}); lathe(g,[[0,0],[0.0125,0],[0.0128,0.045],[0.0118,0.052],[0,0.052]],b,0,0.052,0,20); for(let i=0;i<44;i++){ const a=i/44*2*PI, c=Math.cos(a), s=Math.sin(a), o=i%2; tube(g,[[c*0.0112,0.054,s*0.0112],[c*(o?0.026:0.016),0.030,s*(o?0.026:0.016)],[c*(o?0.027:0.013),0.010,s*(o?0.027:0.013)],[c*(o?0.0215:0.010),0.001,s*(o?0.0215:0.010)]],0.00055,b,8,3); } const th2=lam(0x2a2a30,{roughness:0.8}); [0.0525,0.055].forEach(function(y){ const t=mesh(g,new T.TorusGeometry(0.0122,0.0011,6,24),th2,0,y,0); t.rotation.x=PI/2; }); });   // whisk standing on its tines
      tube(F,[[tx-0.135,ttop+0.0025,tz+0.150],[tx-0.06,ttop+0.0035,tz+0.140],[tx-0.02,ttop+0.0035,tz+0.136],[tx+0.012,ttop+0.007,tz+0.132],[tx+0.022,ttop+0.013,tz+0.131]],0.0024,bamM,30,6);
      const bark=canvasTex(256,128,null,function(g,w,h){ g.fillStyle='#5a2a1a'; g.fillRect(0,0,w,h); for(let i=0;i<120;i++){ g.fillStyle=rnd()<0.6?'rgba(30,12,8,0.35)':'rgba(170,96,60,0.35)'; g.fillRect(rnd()*w,rnd()*h,14+rnd()*50,1+rnd()*2); } for(let i=0;i<9;i++){ g.fillStyle='rgba(205,150,104,0.55)'; g.fillRect(rnd()*w,rnd()*h,18+rnd()*18,3); } });

      /* floating shelf on the hall wall: caddies, a lacquer tea container, spare bowls */
      const sy=1.18, q0=0.36, q1=1.14; rbox(F,q0,q1,SK,SK+0.150,sy,sy+0.020,0.003,wal); [q0+0.12,q1-0.12].forEach(function(x){ bx(F,x-0.008,x+0.008,SK,SK+0.11,sy-0.018,sy,wal,oc); });
      const barkM=lam(0xffffff,{map:bark,roughness:0.35,envMapIntensity:0.7}), sz=SK+0.078; [[0.43,0.036,0.105],[0.52,0.032,0.080]].forEach(function(c){ mesh(F,new T.CylinderGeometry(c[1],c[1],c[2]*0.66,30),barkM,c[0],sy+0.020+c[2]*0.33,sz); mesh(F,new T.CylinderGeometry(c[1]+0.0012,c[1]+0.0012,c[2]*0.34,30),barkM,c[0],sy+0.020+c[2]*0.83,sz); });
      lathe(F,[[0,0],[0.022,0],[0.030,0.010],[0.034,0.030],[0.0342,0.042],[0.0345,0.0425],[0.034,0.056],[0.026,0.066],[0,0.070]],lacq,0.62,sy+0.020,sz);
      [[0.74,0x8e9a86,1],[0.875,0xc9a98a,0.96],[1.02,0x51606b,1.02]].forEach(function(c){ const m=lam(c[1],{roughness:0.3,envMapIntensity:0.8}); lathe(F,[[0,0.007],[0.024,0.007],[0.026,0],[0.029,0.001],[0.030,0.010],[0.048,0.024],[0.056,0.046],[0.059,0.070],[0.057,0.071],[0.052,0.044],[0.040,0.024],[0,0.018]].map(function(p){ return [p[0]*c[2],p[1]*c[2]]; }),m,c[0],sy+0.020,sz,40); });
      posed(F,tx+0.245,ttop,tz-0.135,0.3,function(g){ lathe(g,[[0,0.003],[0.024,0.003],[0.026,0],[0.028,0.002],[0.042,0.009],[0.041,0.0105],[0.028,0.005],[0,0.005]],lam(0x2e2a2a,{roughness:0.4})); const m=lam(0xf0c9c4,{roughness:0.75}); mesh(g,weld(surf(60,20,function(a,b){ const an=a*2*PI, ph=b*PI/2, r=0.021*Math.cos(ph)*(1+0.10*Math.pow(Math.abs(Math.sin(an*6)),0.5)*(1-b*0.6)); return [Math.cos(-an)*r,0.005+0.019*Math.pow(Math.sin(ph),0.75)-(b>0.86?0.002*(b-0.86)/0.14:0),Math.sin(-an)*r]; }),60,20),m); mesh(g,new T.SphereGeometry(0.0034,10,8),lam(0xe9c65a,{roughness:0.8}),0,0.0235,0); });   // a chrysanthemum nerikiri

      /* iron kettle on an electric brazier under the window */
      const kX=0.235, kZ=0.745, iron=lam(0x2b2a29,{roughness:0.62,metalness:0.45,envMapIntensity:0.7}), dots=canvasTex(512,128,null,function(g,w,h){ g.fillStyle='#303030'; g.fillRect(0,0,w,h); for(let j=0;j<7;j++) for(let i=0;i<40;i++){ const x=(i+(j%2)*0.5)*w/40+3, y=(j+0.5)*h/7, q=g.createRadialGradient(x,y,0,x,y,4.6); q.addColorStop(0,'#fff'); q.addColorStop(1,'rgba(48,48,48,0)'); g.fillStyle=q; g.fillRect(x-5,y-5,10,10); } },false);
      const arare=lam(0x2b2a29,{roughness:0.62,metalness:0.45,envMapIntensity:0.7,bumpMap:dots,bumpScale:5}), cer=lam(0x5d6a66,{roughness:0.28,envMapIntensity:0.8});
      lathe(F,[[0,0.012],[0.088,0.012],[0.090,0],[0.100,0],[0.104,0.010],[0.122,0.060],[0.128,0.110],[0.124,0.150],[0.128,0.160],[0.126,0.166],[0.114,0.166],[0.110,0.150],[0.110,0.120],[0,0.118]],cer,kX,fy,kZ,48); mesh(F,new T.CircleGeometry(0.111,36),lam(0xb7afa1,{roughness:1}),kX,fy+0.126,kZ,oc).rotation.x=-PI/2;
      const coil=glowMat(0xff6a2a,0x4a4038); [0.030,0.052,0.074].forEach(function(r){ const t=mesh(LV,new T.TorusGeometry(r,0.0035,8,36),coil,kX,fy+0.130,kZ,oc); t.rotation.x=PI/2; }); [0.3,2.4,4.5].forEach(function(a){ rod(F,[kX+Math.cos(a)*0.090,fy+0.126,kZ+Math.sin(a)*0.090],[kX+Math.cos(a)*0.070,fy+0.178,kZ+Math.sin(a)*0.070],0.0045,0.0045,iron,8); });
      const kb=fy+0.176; lathe(F,[[0,0],[0.052,0],[0.066,0.006],[0.074,0.018]],iron,kX,kb,kZ,44); lathe(F,[[0.074,0.018],[0.081,0.036],[0.083,0.054],[0.079,0.076],[0.068,0.094],[0.052,0.105]],arare,kX,kb,kZ,44); lathe(F,[[0.052,0.105],[0.043,0.109],[0.042,0.114],[0.040,0.114],[0.036,0.1125],[0.014,0.118],[0.006,0.120],[0.005,0.126],[0.0095,0.132],[0.007,0.139],[0,0.140]],iron,kX,kb,kZ,36);
      mesh(F,new T.TubeGeometry(new T.QuadraticBezierCurve3(new V3(kX,kb+0.060,kZ+0.074),new V3(kX,kb+0.066,kZ+0.104),new V3(kX,kb+0.098,kZ+0.114)),14,0.011,12),iron); tube(F,[[kX,kb+0.098,kZ-0.064],[kX,kb+0.140,kZ-0.078],[kX,kb+0.196,kZ-0.056],[kX,kb+0.214,kZ],[kX,kb+0.196,kZ+0.056],[kX,kb+0.140,kZ+0.078],[kX,kb+0.098,kZ+0.064]],0.0055,iron,48,10);
      col(K,kX-0.13,kX+0.13,kZ-0.13,kZ+0.13,0.45);

      /* washi lamps: a round pendant over the table, a standing lantern in the corner */
      const PG=new T.Group(); LV.add(PG); const washi=lam(0xe9ddc4,{roughness:0.95,emissive:0xffc27c,emissiveIntensity:0,side:T.DoubleSide});
      const pcy=2.03, prx=0.155, pry=0.115; mesh(PG,weld(surf(64,60,function(a,b){ const v=mix(-0.93,0.93,b), r=prx*Math.sqrt(1-v*v)*(1-0.016*Math.pow(Math.abs(Math.sin(b*PI*15)),0.6))+0.004, q=-a*2*PI; return [tx+Math.cos(q)*r,pcy+v*pry,tz+Math.sin(q)*r]; }),64,60),washi);
      for(let i=0;i<=15;i++){ const v=mix(-0.93,0.93,i/15), r=prx*Math.sqrt(1-v*v)+0.0042, t=mesh(PG,new T.TorusGeometry(r,0.0009,5,48),bamM,tx,pcy+v*pry,tz,oc); t.rotation.x=PI/2; } rod(PG,[tx,pcy+pry*0.9,tz],[tx,H-0.070,tz],0.002,0.002,lam(0x2b2622),6); lathe(PG,[[0,0],[0.032,0],[0.034,0.006],[0.030,0.016],[0,0.018]],cedarD,tx,H-0.082,tz,24);
      const AN=new T.Group(); AN.position.set(0.185,fy,0.165); AN.rotation.y=0.2; LV.add(AN); (function(){ const s=0.095, h=0.40; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){ bx(AN,c[0]*s-0.007,c[0]*s+0.007,c[1]*s-0.007,c[1]*s+0.007,0,h,cedarD); }); [0.045,h-0.016].forEach(function(y){ [-1,1].forEach(function(c){ bx(AN,-s,s,c*s-0.005,c*s+0.005,y,y+0.012,cedarD); bx(AN,c*s-0.005,c*s+0.005,-s,s,y,y+0.012,cedarD); }); }); bx(AN,-s,s,-s,s,0.045,0.052,cedarD);
        [-1,1].forEach(function(c){ bx(AN,-s,s,c*(s-0.004)-0.0006,c*(s-0.004)+0.0006,0.057,h-0.016,washi,oc); bx(AN,c*(s-0.004)-0.0006,c*(s-0.004)+0.0006,-s,s,0.057,h-0.016,washi,oc); [0.17,0.28].forEach(function(y){ bx(AN,-s,s,c*s-0.003,c*s+0.003,y,y+0.005,cedarD,oc); bx(AN,c*s-0.003,c*s+0.003,-s,s,y,y+0.005,cedarD,oc); }); }); })();
      col(K,0.08,0.29,0.06,0.27,0.45);
      const pP=point(K,tx,1.92,tz,0xffd3a0,4.0), pA=point(K,0.26,0.36,0.24,0xffbe7c,2.2), pK=point(K,(kx0+kx1)/2,1.80,kz+0.10,0xffd6a4,1.9);
      lampSet(K,'和紙燈',at(0.95,0.5),PG,function(v){ washi.emissiveIntensity=v?0.62:0; tokoL.userData.set(v); pP.intensity=v?0.24*PLI:0; pA.intensity=v?0.07*PLI:0; pK.intensity=v?0.13*PLI:0; });

      /* making tea: the pot lifts, fills both cups and goes home while the kettle steams */
      const stream=mesh(LV,new T.CylinderGeometry(0.0014,0.0022,1,8),sip,0,0,0,oc); stream.visible=false;
      const puffT=canvasTex(64,64,null,function(g){ const q=g.createRadialGradient(32,32,0,32,32,32); q.addColorStop(0,'rgba(255,255,255,0.55)'); q.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=q; g.fillRect(0,0,64,64); }), puffs=[0,1,2,3,4,5].map(function(i){ const s=new T.Sprite(new T.SpriteMaterial({map:puffT,transparent:true,depthWrite:false,opacity:0})); s.renderOrder=2; s.visible=false; LV.add(s); return s; });
      const level=function(m,v){ m.visible=v>0.01; m.position.y=ty+0.013+0.030*v; m.scale.setScalar(0.0215+0.0115*Math.pow(v,0.6)); };
      const KF=[[0,PH[0],PH[1],PH[2],0],[0.9,cups[0][0]-0.092,ty+0.085,cups[0][1],0.1],[1.4,cups[0][0]-0.080,ty+0.092,cups[0][1],0.62],[2.9,cups[0][0]-0.080,ty+0.092,cups[0][1],0.72],[3.4,cups[0][0]-0.090,ty+0.095,(cups[0][1]+cups[1][1])/2,0.15],[3.9,cups[1][0]-0.080,ty+0.092,cups[1][1],0.62],[5.4,cups[1][0]-0.080,ty+0.092,cups[1][1],0.72],[5.9,cups[1][0]-0.095,ty+0.080,cups[1][1],0.05],[6.8,PH[0],PH[1],PH[2],0]];
      let run=null, full=0, drain=null, t0=0, lastT=0; const END=8.5, tip=new V3();
      const frame=function(s){ let i=0; while(i<KF.length-2&&s>KF[i+1][0]) i++; const a=KF[i], b=KF[i+1], u=smooth(a[0],b[0],s); pot.position.set(mix(a[1],b[1],u),mix(a[2],b[2],u),mix(a[3],b[3],u)); potIn.rotation.z=-mix(a[4],b[4],u);
        const f=[smooth(1.4,3.0,s),smooth(3.9,5.5,s)]; tea.forEach(function(m,k){ level(m,f[k]); }); const p=(s>1.35&&s<2.95)?0:(s>3.85&&s<5.45)?1:-1; stream.visible=p>=0;
        if(p>=0){ LV.updateMatrixWorld(true); tip.set(0.079,0.062,0); LV.worldToLocal(potIn.localToWorld(tip)); const yb=ty+0.013+0.03*f[p], h=Math.max(0.004,tip.y-yb); stream.scale.y=h; stream.position.set(tip.x+0.002,yb+h/2,tip.z); }
        puffs.forEach(function(q,k){ const u2=((s*0.55+k/6)%1), e=smooth(0,0.8,s)*(1-smooth(6.8,8.3,s)); q.visible=e>0.01; q.position.set(kX+0.012*Math.sin(k*2+u2*5),kb+0.10+u2*0.30,kZ+0.114+0.02*Math.sin(k+u2*4)); q.scale.setScalar(0.03+0.11*u2); q.material.opacity=e*0.55*Math.sin(PI*u2); }); };
      act(K,{obj:pot,pt:at(tx,tz-0.05),label:function(){ return run!==null?'泡茶中…':full?'收拾茶杯':'泡茶'; },act:function(){ if(run!==null||drain!==null) return; if(full){ full=0; drain=1; lastT=0; } else { run=0; lastT=0; coil.userData.set(true); } }});
      E.furnAnims.push({live:function(){ return run!==null||drain!==null; },f:function(t){ const dt=lastT?Math.min(0.05,t-lastT):0; lastT=t; if(drain!==null){ drain=Math.max(0,drain-dt*1.4); tea.forEach(function(m){ level(m,drain); }); if(drain===0) drain=null; return true; }
        run+=dt; if(run>=END){ frame(END); run=null; full=1; coil.userData.set(false); puffs.forEach(function(q){ q.visible=false; }); } else frame(run); return true; }});
      const seatC=new T.Object3D(); seatC.position.set(tx,0,1.24); seatC.rotation.y=PI; LV.add(seatC); const seatN=new T.Object3D(); seatN.position.set(tx,0,0.24); LV.add(seatN);
      act(K,{pt:at(1.16,1.1),on:function(){ return !E.seat; },label:function(){ return '在南側座布團坐下'; },act:function(){ E.sitAt(seatC,new V3(0,0.86,0),new V3(-0.62,0,0.32),'坐在座布團上，往任一方向移動就會站起來'); }});
      act(K,{pt:at(1.16,0.3),on:function(){ return !E.seat; },label:function(){ return '在北側座布團坐下'; },act:function(){ E.sitAt(seatN,new V3(0,0.86,0),new V3(0.62,0,0.12),'坐在座布團上，往任一方向移動就會站起來'); }});
    })();

    /* ---------- switching ---------- */
    const show=function(){ KINDS.forEach(function(k){ const on=k===plan.kind; [V[k].fin,V[k].top,V[k].fur,V[k].live].forEach(function(g){ g.visible=on; }); }); E.renderer.shadowMap.needsUpdate=true; };
    const label=function(){                                                     // the room's name plate in the overview is a sprite drawn once at start-up
      const x=E.WX(L,(plan.room.x0+plan.room.x1)/2), z=(E.WZ(L,plan.room.y0)+E.WZ(L,plan.room.y1))/2, sp=E.labelGroups[L].children.find(function(s){ return Math.abs(s.position.x-x)<0.01&&Math.abs(s.position.z-z)<0.01; }); if(!sp) return;
      const c=sp.material.map.image, g=c.getContext('2d'); g.clearRect(0,0,320,96); g.fillStyle='rgba(20,30,40,.84)'; g.fillRect(0,0,320,96); g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#ffffff'; g.font='700 34px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; g.fillText(plan.room.n,160,34); g.fillStyle='#9fd0f0'; g.font='500 20px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; g.fillText(plan.room.j,160,71,304); sp.material.map.needsUpdate=true; };
    const buttons=function(){ document.querySelectorAll('#nookBtns [data-n]').forEach(function(b){ b.setAttribute('aria-pressed',String(b.dataset.n===plan.kind)); }); };
    const apply=function(k,first){
      const old=plan.spot[0]; plan.name(k);
      KINDS.forEach(function(q){ V[q].cols.forEach(function(c){ c.mvOff=q!==k; }); });
      if(!first){ try{ localStorage.setItem(KEY,k); }catch(_){}
        document.querySelectorAll('#spots button').forEach(function(b){ if(b.textContent===old) b.textContent=plan.spot[0]; });
        E.doors.forEach(function(d){ if(d.l===L) d.__rooms=null; });   // door labels cache the names of the rooms on either side
        const p=E.player, x=p.x-X0, z=p.z-Z0; if(E.levelOf(p.py)===L&&x>0&&x<W&&z>0&&z<D){ if(E.seat||V[k].cols.some(function(c){ return p.x>c.x0-E.R&&p.x<c.x1+E.R&&p.z>c.z0-E.R&&p.z<c.z1+E.R; })){ E.seat=null; p.x=E.WX(L,plan.spot[1]); p.z=E.WZ(L,plan.spot[2]); } }
        const q=document.getElementById('noteQ'); if(q) q.dispatchEvent(new Event('input'));   // redraws the equipment notes
        E.curRoom=null; show(); label(); }
      E.rebuild(); buttons();
    };
    document.querySelectorAll('#nookBtns [data-n]').forEach(function(b){ b.addEventListener('click',function(){ if(b.dataset.n!==plan.kind) apply(b.dataset.n); }); });
    apply(plan.kind,true); Promise.resolve().then(function(){ show(); label(); });   // both versions stay visible until the engine has merged its static meshes in this same run
    return {set:apply};
  };
})(window);

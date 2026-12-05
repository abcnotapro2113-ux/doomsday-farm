'use strict';
/* 末日农场 · 背包、搜刮小游戏、尸体、地上的包裹、仓库、撬锁、接线 */

/* ---------- 网格背包 ---------- */
const itW=it=>it.r?ITEM[it.id].h:ITEM[it.id].w,itH=it=>it.r?ITEM[it.id].w:ITEM[it.id].h;
function newBag(lv){const s=[[6,4],[7,5],[8,6]][lv||0];return {w:s[0],h:s[1],lv:lv||0,items:[]};}
function gFits(g,it,x,y){const w=itW(it),h=itH(it);if(x<0||y<0||x+w>g.w||y+h>g.h)return false;
  for(const o of g.items){if(o===it)continue;if(x<o.x+itW(o)&&x+w>o.x&&y<o.y+itH(o)&&y+h>o.y)return false;}return true;}
function gAuto(g,it,rand){
  const d=ITEM[it.id],rots=d.w===d.h?[false]:[false,true];
  for(const r of rots){it.r=r;const spots=[];for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++)if(gFits(g,it,x,y))spots.push([x,y]);
    if(spots.length){const [x,y]=rand?spots[Math.floor(Math.random()*spots.length)]:spots[0];it.x=x;it.y=y;g.items.push(it);return true;}}
  it.r=false;return false;
}
function gRemove(g,it){const i=g.items.indexOf(it);if(i>=0)g.items.splice(i,1);}
function gUsed(g){let n=0;for(const o of g.items)n+=itW(o)*itH(o);return n;}
function gAt(g,cx,cy){for(const o of g.items)if(cx>=o.x&&cx<o.x+itW(o)&&cy>=o.y&&cy<o.y+itH(o))return o;return null;}
/* 先叠到同类堆上，再占新格子；返回放不下的数量 */
function gAddN(g,id,n){
  const d=ITEM[id];
  for(const o of g.items){if(n<=0)break;if(o.id===id&&!o.note&&o.n<d.max){const k=Math.min(n,d.max-o.n);o.n+=k;n-=k;}}
  while(n>0){const k=Math.min(n,d.max),it={id,n:k,x:0,y:0,r:false};if(!gAuto(g,it))break;n-=k;}
  return n;
}
function gCount(g,res){let n=0;for(const o of g.items)if(ITEM[o.id].res===res)n+=o.n;return n;}
function gTake(g,res,n){const list=g.items.filter(o=>ITEM[o.id].res===res).sort((a,b)=>a.n-b.n);
  for(const o of list){if(n<=0)break;const k=Math.min(n,o.n);o.n-=k;n-=k;if(o.n<=0)gRemove(g,o);}return n;}
function gRepack(g){const list=g.items.splice(0).sort((a,b)=>itW(b)*itH(b)-itW(a)*itH(a)||a.id.localeCompare(b.id));const left=[];for(const it of list){if(!gAuto(g,it))left.push(it);}return left;}

/* ---------- 营地与资源 ---------- */
function campDist(){const c=G.world.core;return Math.hypot(P.x-(c.x+1.5)*TS,P.y-(c.y+1)*TS)/TS;}
function inCamp(){if(!G||!P)return false;const sc=scOf(P);if(sc!==G.world)return sc.kind==='cabin';return campDist()<CAMP_R;}
function avail(res){return have(res);}
function spend(res,n){pay({[res]:n});}
/* 玩家亲手采集：营地里直接入库，野外装进背包，装不下掉在地上 */
function gain(L,x,y,quiet,map){
  if(inCamp()){give(L,x,y,quiet);return;}
  const lost=[],txt=[];
  for(const k in L){const n=Math.round(L[k]);if(n<=0)continue;const id=(map&&map[k])||RES_ITEM[k],left=gAddN(G.bag,id,n);if(n-left>0)txt.push(`${ITEM[id].name}+${n-left}`);let lf=left;while(lf>0){const k=Math.min(lf,ITEM[id].max);lost.push({id,n:k});lf-=k;}}
  if(txt.length&&x!==undefined){const f=FXS;FXS=scOf(P);addText(x,y,txt.join(' '),'#c8f0ff');FXS=f;}
  if(txt.length&&!quiet)sfx('pickup');
  if(lost.length){dropPile(x===undefined?P.x:x,(y===undefined?P.y:y)+14,lost.map(o=>({id:o.id,n:o.n,x:0,y:0,r:false})),scOf(P),true);msg('背包满了！放不下的东西掉在了地上。回营地会自动卸货。','warn');UI.bagFlash=1.5;}
}
function bagUnload(why){
  const B=G.bag;if(!B.items.length)return;const L={};
  for(const it of [...B.items]){const d=ITEM[it.id];
    if(d.res){L[d.res]=(L[d.res]||0)+it.n;gRemove(B,it);}}
  const parts=Object.keys(L).map(k=>`${RES_NAMES[k]}+${L[k]}`);
  for(const k in L)G.res[k]+=L[k];
  if(parts.length){msg(`${why==='cabin'?'把背包里的东西放进小屋':'回到营地，卸下背包'}：${parts.join(' ')}`,'good');sfx('zip');UI.bagFlash=0;}
}

/* ---------- 地上的包裹 ---------- */
function dropPile(x,y,items,sc,noSfx){
  sc=sc||scOf(P);let p=G.piles.find(q=>q.sc===sc&&Math.hypot(q.x-x,q.y-y)<16);
  if(!p){p={x,y,sc,cont:{w:5,h:3,items:[],dirt:null,glass:[],name:'地上的包裹',kind:'pile'}};G.piles.push(p);}
  for(const it of items){let tries=0;while(!gAuto(p.cont,it)&&tries++<12)p.cont.h++;}
  if(!noSfx)sfx('drop');return p;
}
/* ---------- 尸体 ---------- */
function addCorpse(z){
  if(ZT[z.type].boom)return;const sc=scOf(z);
  const c={x:z.x,y:z.y,sc,type:z.type,look:z.look,dir:z.dir,t:G.time,cont:null,keep:z.type==='pilot'||z.type==='boss',fake:z.type==='walker'&&Math.random()<.07};
  G.corpses.push(c);
  const same=G.corpses.filter(q=>q.sc===sc&&!q.keep);if(same.length>40)G.corpses.splice(G.corpses.indexOf(same[0]),1);
  return c;
}
function corpseTick(){if(G.corpses.length&&Math.random()<.02){const lo=UI.loot&&UI.loot.src;G.corpses=G.corpses.filter(c=>c.keep||c===lo||G.time-c.t<300);}}
function lootableAt(wx,wy,rad){
  const sc=scOf(P);let best=null,bd=rad;
  for(const c of G.corpses){if(c.sc!==sc)continue;const d=Math.hypot(c.x-wx,c.y-4-wy);if(d<bd){bd=d;best=c;}}
  for(const p of G.piles){if(p.sc!==sc)continue;const d=Math.hypot(p.x-wx,p.y-4-wy);if(d<bd){bd=d;best=p;}}
  return best;
}

/* ---------- 容器生成 ---------- */
function genCont(kind,extra){
  const T=LOOT_T[kind]||LOOT_T.crate,[w,h]=T.size,c={kind,w,h,items:[],dirt:new Array(w*h).fill(1),glass:[],name:T.name};
  const m=(G.mods.loot||1)*G.D.res,want=[];
  for(const [id,a,b,ch] of T.rolls){if(Math.random()>ch)continue;const n=Math.max(1,Math.round(rint(a,b)*(id==='medkit'?1:m)));want.push({id,n});}
  if(extra)want.unshift(...extra);
  for(const wt of want){let n=wt.n||1;const max=ITEM[wt.id].max;
    while(n>0){const k=Math.min(n,max),it={id:wt.id,n:k,x:0,y:0,r:false};if(wt.note)it.note=wt.note;
      if(!gAuto(c,it,true)){if(wt.must){c.h++;c.dirt.push(...new Array(c.w).fill(1));continue;}break;}n-=k;}}
  const gl=T.glass;if(gl&&Math.random()<gl){const k=Math.random()<.35?2:1;for(let i=0;i<k;i++){const cell=Math.floor(Math.random()*c.w*c.h);if(!c.glass.includes(cell))c.glass.push(cell);}}
  return c;
}
function diaryExtra(){
  G.notesFound=G.notesFound||[];const pool=['diary1','diary2','diary3'].filter(n=>!G.notesFound.includes(n));
  return pool.length&&Math.random()<.14?[{id:'note',n:1,note:pool[Math.floor(Math.random()*pool.length)]}]:[];
}
function contFor(src){
  if(src.cont)return src.cont;
  let c;
  if(src.kind==='furn'){
    if(src.special==='radio')c=genCont('desk',[{id:'radiopart',n:1,must:true}]);
    else c=genCont(src.t==='safe'?'safe':src.loot,['desk','wardrobe','shelf'].includes(src.loot)?diaryExtra():null);
  } else if(src.kind==='ruin'){
    const ex=[];if(src.v==='truck')ex.push({id:'note',n:1,note:'lab',must:true});
    if(src.v==='wreck'){ex.push({id:'blackbox',n:1,must:true},{id:'note',n:1,note:'flight',must:true});}
    c=genCont(src.v,ex);
  } else if(src.type){ // 尸体
    const ex=src.type==='pilot'?[{id:'key',n:1,must:true},{id:'note',n:1,note:'pilot',must:true}]:null;
    c=genCont('z_'+src.type,ex);c.corpse=true;
  }
  if(src.fuel){const it={id:'fuel',n:1,x:0,y:0,r:false};let t=0;while(!gAuto(c,it,true)&&t++<6){c.h++;c.dirt.push(...new Array(c.w).fill(1));}}
  src.cont=c;return c;
}
function markSearchedIfEmpty(src){
  const c=src.cont;if(!c||c.items.length)return;
  if(src.kind==='furn'||src.kind==='ruin'){src.searched=true;if(scOf(P)===G.world)G.world.mapDirty=true;}
  if(src.kind==='ruin'&&src.v!=='wreck')G.world.mapDirty=true;
}
/* 物品进入背包时：任务道具与纸条 */
function onBagIn(it){
  const d=ITEM[it.id];
  if(it.note){gRemove(G.bag,it);G.notesFound=G.notesFound||[];if(!G.notesFound.includes(it.note))G.notesFound.push(it.note);sfx('rummage');setTimeout(()=>UI.openNote(it.note),30);return;}
  if(d.quest&&d.quest!=='fuel'){gRemove(G.bag,it);storyFlag(d.quest);UI.banner(`找到了${d.name}！`,'#9fe0ff');sfx('catch');msg(`获得：${d.name}`,'good');return;}
  if(d.quest==='fuel'){msg('拿到一桶燃油！背到坠机点，点直升机就能加油。','good');}
  sfx('pickup');
}

/* ================= 搜刮界面（不暂停游戏：僵尸会打断你） ================= */
const LT={el:null,cv:null,g:null,C:36,dpr:1};
function ltScale(){return Math.round(Math.max(32,Math.min(58,window.innerHeight/16,window.innerWidth/30)));}
function openLootable(src){
  if(src.kind==='furn'&&src.t==='safe'&&src.locked){openLock(src);return;}
  if(src.type&&src.fake&&!src.cont){ // 装死的行尸
    src.fake=false;const sc=src.sc,i=G.corpses.indexOf(src);if(i>=0)G.corpses.splice(i,1);
    const z=makeZombie('walker',src.x,src.y,sc===G.world?'seek':'indoor',sc);z.look=src.look;z.chaseCd=0;z.acd=.6;sc.zombies.push(z);
    playerHurt(8,z);msg('它还没死透！','bad');UI.banner('它还没死透！','#ff6050');sfx('groan');shake(3);return;
  }
  const c=contFor(src);
  const title=src.kind==='furn'?(LOOT_T[src.t==='safe'?'safe':src.loot]||{name:'柜子'}).name:src.kind==='ruin'?(LOOT_T[src.v]||{}).name||RUIN_NAME[src.v]:c.name;
  ltOpen({mode:'loot',src,cont:c,title});sfx('rummage');
}
function openBagView(){
  if(UI.loot){closeLoot();return;}
  const p={x:P.x,y:P.y+6,sc:scOf(P),cont:{w:5,h:4,items:[],dirt:null,glass:[],name:'地上',kind:'pile'},temp:true};
  ltOpen({mode:'bag',src:p,cont:p.cont,title:'背包'});sfx('zip');
}
function openStash(){ltOpen({mode:'stash',src:null,cont:null,title:'小屋仓库'});sfx('zip');}
function ltOpen(o){
  closeLoot(true);
  P.chan=null;P.fish=null;M.down=false;K[' ']=false;
  LT.el=$('lootBox');LT.cv=$('ltC');LT.g=LT.cv.getContext('2d');LT.C=ltScale();
  UI.loot=Object.assign({hold:null,mx:-1,my:-1,lastT:performance.now(),parts:[],flash:0,lock:null,wire:null},o);
  LT.el.classList.remove('hidden');$('ltTitle').textContent=o.title;ltLayout();ltButtons();
}
function closeLoot(silent){
  const L=UI.loot;if(!L)return;
  if(L.hold)ltDropBack();
  if(L.src&&L.src.temp&&L.cont.items.length){const p=dropPile(L.src.x,L.src.y,L.cont.items.splice(0),L.src.sc,true);if(!silent)msg('东西丢在了地上。');}
  if(L.src&&L.src.cont&&L.mode==='loot'){markSearchedIfEmpty(L.src);if(!L.src.kind&&!L.src.type&&!L.src.cont.items.length){const i=G.piles.indexOf(L.src);if(i>=0)G.piles.splice(i,1);}}
  UI.loot=null;if(LT.el)LT.el.classList.add('hidden');
}
function ltLayout(){
  const L=UI.loot,C=LT.C,pad=Math.round(C*.5),top=Math.round(C*.9),gap=Math.round(C*1.1);
  L.grids=[];let x=pad;
  $('ltLeft').innerHTML='';$('ltLeft').classList.add('hidden');
  if(L.mode==='loot'||L.mode==='bag'){L.grids.push({g:L.cont,x0:x,y0:top,label:L.mode==='bag'?'地上（拖到这里丢掉）':L.cont.name,cont:true});x+=L.cont.w*C+gap;}
  if(L.mode==='stash'){ltStashList();}
  if(L.mode==='loot'||L.mode==='bag'||L.mode==='stash'){L.grids.push({g:G.bag,x0:x,y0:top,label:'背包',bag:true});x+=G.bag.w*C+pad;}
  let w=x,h=top+Math.max(...L.grids.map(gr=>gr.g.h))*C+pad;
  if(L.mode==='lock'){w=C*11;h=C*8;}
  if(L.mode==='wire'){w=C*13;h=C*(3+L.wire.n*1.25);}
  LT.dpr=window.devicePixelRatio||1;LT.cv.width=Math.round(w*LT.dpr);LT.cv.height=Math.round(h*LT.dpr);LT.cv.style.width=w+'px';LT.cv.style.height=h+'px';L.W=w;L.H=h;
}
function ltButtons(){
  const L=UI.loot,b=[];
  if(L.mode==='loot')b.push('<button class="btn sm" data-act="ltAll">全部拿走（F）</button>');
  if(L.mode!=='lock'&&L.mode!=='wire')b.push('<button class="btn sm" data-act="ltPack">整理背包</button>');
  if(L.mode==='stash')b.push('<button class="btn sm" data-act="stashAll">全部存入仓库</button>');
  b.push(`<button class="btn sm" data-act="ltClose">${L.mode==='wire'?'先不修了':'关闭'}（E）</button>`);
  $('ltBtns').innerHTML=b.join('');
  const hint={loot:'按住左键来回擦，拨开杂物 · 看到闪光的碎玻璃先点掉，别乱擦 · 拖进背包，右键/R 旋转，双击快速放',bag:'拖到左边就是丢在地上 · 右键/R 旋转 · 回营地自动卸货',stash:'左边取出物资装进背包，出远门用 · 进营地或进小屋会自动卸货',
    lock:'移动鼠标找角度，按住左键（或空格）转动锁芯。锁芯转不动还硬拧，发卡会断（断一根耗 1 废料）',wire:'把左边的线头拖到右边同颜色的接口。接错会触电！'}[L.mode];
  $('ltHint').textContent=hint;
}
function ltStashList(){
  const el=$('ltLeft');el.classList.remove('hidden');
  el.innerHTML=RES_KEYS.map(k=>`<div class="st-row">${icon(k,24)}<span>${RES_NAMES[k]}</span><b>${Math.floor(G.res[k])}</b><button class="btn sm" data-take="${k}" ${G.res[k]>=1?'':'disabled'}>取一组</button></div>`).join('');
}
function stashTake(k){
  const n=Math.min(Math.floor(G.res[k]),ITEM[RES_ITEM[k]].max);if(n<1)return;
  const left=gAddN(G.bag,RES_ITEM[k],n);G.res[k]-=n-left;if(left===n)UI.toast('背包放不下了');else sfx('pickup');ltStashList();
}
function ltCellAt(mx,my){
  const L=UI.loot,C=LT.C;
  for(const gr of L.grids){const cx=Math.floor((mx-gr.x0)/C),cy=Math.floor((my-gr.y0)/C);if(cx>=0&&cy>=0&&cx<gr.g.w&&cy<gr.g.h)return {gr,cx,cy};}
  return null;
}
function revealed(c,it){if(!c.dirt)return true;for(let y=it.y;y<it.y+itH(it);y++)for(let x=it.x;x<it.x+itW(it);x++)if(c.dirt[y*c.w+x]>.35)return false;return true;}
function glassOn(c,it){if(!c.glass||!c.glass.length)return -1;for(const cell of c.glass){const x=cell%c.w,y=(cell/c.w)|0;if(x>=it.x&&x<it.x+itW(it)&&y>=it.y&&y<it.y+itH(it))return cell;}return -1;}
function glassCut(c,cell){
  c.glass.splice(c.glass.indexOf(cell),1);const L=UI.loot;L.flash=.35;
  P.hp=Math.max(1,P.hp-7);P.lastHurt=G.time;UI.hurtFlash=.3;sfx('glassCut');
  if(!P.wound&&Math.random()<.3){P.wound=newWound();msg('手被碎玻璃扎破了！伤口里有碎片，要去医院处理。','bad');}else msg('被碎玻璃划了一下！慢一点擦。','warn');
}
function ltDown(e){
  const L=UI.loot;if(!L)return;const r=LT.cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;L.mx=mx;L.my=my;
  if(e.button===2){if(L.hold){ltRotate();}return;}
  if(L.mode==='lock'){L.lock.turning=true;return;}
  if(L.mode==='wire'){wireDown(mx,my);return;}
  L.down=true;L.lastT=performance.now();
  const hit=ltCellAt(mx,my);if(!hit)return;const {gr,cx,cy}=hit,g=gr.g;
  if(gr.cont&&g.glass&&g.glass.length){const cell=cy*g.w+cx;if(g.glass.includes(cell)&&(!g.dirt||g.dirt[cell]<.55)){g.glass.splice(g.glass.indexOf(cell),1);sfx('glassTink');msg('小心地把碎玻璃挑了出来。');L.down=false;return;}}
  const it=gAt(g,cx,cy);if(!it)return;
  if(gr.cont&&!revealed(g,it))return;
  if(gr.cont){const gc=glassOn(g,it);if(gc>=0){glassCut(g,gc);L.down=false;return;}}
  L.hold={it,from:gr,ox:mx-(gr.x0+it.x*LT.C),oy:my-(gr.y0+it.y*LT.C),x:it.x,y:it.y,r:it.r};gRemove(g,it);L.down=false;sfx('click');
}
function ltMove(e){
  const L=UI.loot;if(!L||!LT.cv)return;const r=LT.cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
  const now2=performance.now(),dt=Math.max(1,now2-L.lastT)/1000,d=Math.hypot(mx-L.mx,my-L.my),sp=d/dt;
  if(L.mode==='lock'){L.lock.ang=Math.max(0,Math.min(180,(mx/L.W)*200-10));if(Math.abs(L.lock.ang-(L.lock.lastTick||0))>6){L.lock.lastTick=L.lock.ang;sfx('lockTick');}}
  if(L.mode==='wire'){L.mx=mx;L.my=my;return;}
  if(L.down&&!L.hold&&L.mx>=0&&(e.buttons&1)){
    const hit=ltCellAt(mx,my);
    if(hit&&hit.gr.cont&&hit.gr.g.dirt){const g=hit.gr.g,cell=hit.cy*g.w+hit.cx;
      if(g.dirt[cell]>0){g.dirt[cell]=Math.max(0,g.dirt[cell]-d*.011*(36/LT.C));sfx('brush');
        if(Math.random()<.5)L.parts.push({x:mx,y:my,vx:(Math.random()-.5)*60,vy:-Math.random()*50,life:.5,col:g.corpse?'#5a5040':'#8a7458'});
        if(g.glass.includes(cell)&&g.dirt[cell]<.8&&sp>650*(LT.C/36))glassCut(g,cell);}}
  }
  L.mx=mx;L.my=my;L.lastT=now2;
}
function ltUp(e){
  const L=UI.loot;if(!L)return;L.down=false;
  if(L.mode==='lock'){if(L.lock)L.lock.turning=false;return;}
  if(L.mode==='wire'){wireUp();return;}
  if(!L.hold)return;
  const H=L.hold,it=H.it,C=LT.C,px=L.mx-H.ox+C/2,py=L.my-H.oy+C/2,hit=ltCellAt(px,py);
  if(hit){const g=hit.gr.g;
    const other=gAt(g,hit.cx,hit.cy);
    if(other&&other.id===it.id&&!it.note&&!other.note&&other.n<ITEM[it.id].max){const k=Math.min(it.n,ITEM[it.id].max-other.n);other.n+=k;it.n-=k;sfx('pickup');if(it.n<=0){L.hold=null;if(hit.gr.bag)onBagMaybe(other);return;}}
    if(gFits(g,it,hit.cx,hit.cy)){it.x=hit.cx;it.y=hit.cy;g.items.push(it);L.hold=null;sfx('drop');if(hit.gr.bag&&!H.from.bag)onBagIn(it);return;}
  }
  ltDropBack();
}
function onBagMaybe(it){if(ITEM[it.id].quest||it.note)onBagIn(it);}
function ltDropBack(){const L=UI.loot,H=L.hold;if(!H)return;const it=H.it;it.x=H.x;it.y=H.y;it.r=H.r;if(!gFits(H.from.g,it,it.x,it.y)){if(!gAuto(H.from.g,it))dropPile(P.x,P.y+6,[it]);}else H.from.g.items.push(it);L.hold=null;}
function ltRotate(){const L=UI.loot;if(!L||!L.hold)return;const it=L.hold.it,d=ITEM[it.id];if(d.w===d.h)return;it.r=!it.r;const t=L.hold.ox;L.hold.ox=L.hold.oy;L.hold.oy=t;sfx('click');}
function ltDbl(e){
  const L=UI.loot;if(!L||L.mode==='lock'||L.mode==='wire')return;const r=LT.cv.getBoundingClientRect(),hit=ltCellAt(e.clientX-r.left,e.clientY-r.top);if(!hit)return;
  const {gr}=hit,it=gAt(gr.g,hit.cx,hit.cy);if(!it)return;if(gr.cont&&!revealed(gr.g,it))return;if(gr.cont&&glassOn(gr.g,it)>=0){glassCut(gr.g,glassOn(gr.g,it));return;}
  const to=L.grids.find(x=>x!==gr);if(!to)return;
  gRemove(gr.g,it);
  if(to.bag&&!it.note&&!ITEM[it.id].quest){const left=gAddN(to.g,it.id,it.n);if(left>0){it.n=left;gr.g.items.push(it);UI.toast('背包放不下了');}else sfx('pickup');return;}
  if(gAuto(to.g,it)){sfx('pickup');if(to.bag)onBagIn(it);}else{gr.g.items.push(it);UI.toast(to.bag?'背包放不下了':'放不下了');}
}
function ltTakeAll(){
  const L=UI.loot;if(!L||L.mode!=='loot')return;const c=L.cont;let took=0,full=false,glass=false;
  for(const it of [...c.items].sort((a,b)=>itW(b)*itH(b)-itW(a)*itH(a))){
    if(!revealed(c,it))continue;if(glassOn(c,it)>=0){glass=true;continue;}
    gRemove(c,it);
    if(!it.note&&!ITEM[it.id].quest){const left=gAddN(G.bag,it.id,it.n);if(left>0){it.n=left;c.items.push(it);full=true;}if(left<it.n||left===0)took++;}
    else if(gAuto(G.bag,it)){took++;onBagIn(it);}else{c.items.push(it);full=true;}
  }
  if(took)sfx('pickup');
  if(full)UI.toast('背包满了');else if(glass)UI.toast('有东西压在碎玻璃下面，先把玻璃挑出来');else if(!took)UI.toast(c.items.length?'还有东西埋在杂物下面，擦开看看':'什么都没有了');
}
/* ---------- 撬锁 ---------- */
function openLock(src){
  ltOpen({mode:'lock',src,cont:null,title:'撬保险柜',lock:{sweet:20+Math.random()*140,w:src.lockW||14,ang:90,turn:0,turning:false,stress:0,shake:0,lastTick:90}});
  UI.loot.lock=UI.loot.lock||{};ltLayout();
}
function lockTick(dt){
  const L=UI.loot,k=L.lock;if(!k)return;const turning=k.turning||K[' '];
  const off=Math.abs(k.ang-k.sweet),maxT=off<k.w/2?1:Math.max(0,1-(off-k.w/2)/55);
  if(turning){k.turn=Math.min(maxT,k.turn+dt*1.6);
    if(k.turn>=maxT-.001&&maxT<1){k.stress+=dt;k.shake=.1;if(Math.random()<.3)sfx('lockStrain');
      if(k.stress>.85){k.stress=0;k.turn=0;k.turning=false;
        if(avail('scrap')>=1){spend('scrap',1);sfx('pickBreak');msg('发卡断了！又掰了一根（废料 -1）。','warn');L.flash=.3;}
        else{sfx('pickBreak');UI.toast('没有废料做发卡了');closeLoot();return;}}}
    else if(maxT>=1&&k.turn>=1){sfx('unlock');const src=L.src;src.locked=false;msg('咔哒——保险柜开了！','good');closeLoot(true);openLootable(src);return;}
  } else {k.turn=Math.max(0,k.turn-dt*3);k.stress=Math.max(0,k.stress-dt);}
  if(k.shake>0)k.shake-=dt;
  if(off<k.w/2+8&&!k.hinted){k.hinted=true;sfx('lockHint');}if(off>k.w/2+20)k.hinted=false;
}
/* ---------- 接线 ---------- */
const WIRE_COL=['#e04a3a','#3a8ae0','#f0c040','#5ac04a','#c060e0','#f08a30','#e8e8e8'];
function openWire(title,n,onDone){
  const order=[...Array(n).keys()].sort(()=>Math.random()-.5);
  ltOpen({mode:'wire',src:null,cont:null,title,wire:{n,order,done:new Array(n).fill(false),drag:-1,onDone,shockT:0}});
  ltLayout();
}
function wirePos(i,right){const L=UI.loot,C=LT.C,n=L.wire.n,y=C*1.6+i*C*1.25;return right?[L.W-C*1.6,y]:[C*1.6,y];}
function wireDown(mx,my){const W2=UI.loot.wire;for(let i=0;i<W2.n;i++){if(W2.done[i])continue;const [x,y]=wirePos(i,false);if(Math.hypot(mx-x,my-y)<LT.C*.6){W2.drag=i;sfx('click');return;}}}
function wireUp(){
  const L=UI.loot,W2=L.wire;if(W2.drag<0)return;const i=W2.drag;W2.drag=-1;
  for(let j=0;j<W2.n;j++){const [x,y]=wirePos(j,true);if(Math.hypot(L.mx-x,L.my-y)<LT.C*.7){
    if(W2.order[j]===i){W2.done[i]=true;sfx('wireOk');if(W2.done.every(Boolean)){const cb=W2.onDone;setTimeout(()=>{closeLoot(true);if(cb)cb();},350);}}
    else{sfx('shock');L.flash=.35;P.hp=Math.max(1,P.hp-4);UI.hurtFlash=.25;msg('接错了，被电了一下！','warn');}
    return;}}
}
/* ---------- 绘制 ---------- */
function ltTick(dt){
  const L=UI.loot;if(!L||!LT.g)return;
  if(L.mode==='lock'){lockTick(dt);if(!UI.loot)return;}
  const g=LT.g,C=LT.C;g.setTransform(LT.dpr,0,0,LT.dpr,0,0);g.imageSmoothingEnabled=false;
  g.fillStyle='#f7d58f';g.fillRect(0,0,L.W,L.H);
  g.font=`${Math.round(C*.42)}px ${FONT}`;g.textBaseline='middle';
  if(L.mode==='lock')drawLock(g,L,C);
  else if(L.mode==='wire')drawWire(g,L,C);
  else for(const gr of L.grids)drawGrid(g,gr,C,L);
  // 拿在手上的物品
  if(L.hold){const it=L.hold.it,x=L.mx-L.hold.ox,y=L.my-L.hold.oy,px=x+C/2,py=y+C/2,hit=ltCellAt(px,py);
    if(hit){const ok=gFits(hit.gr.g,it,hit.cx,hit.cy)||(()=>{const o=gAt(hit.gr.g,hit.cx,hit.cy);return o&&o.id===it.id&&o.n<ITEM[it.id].max;})();
      g.fillStyle=ok?'rgba(98,196,74,.35)':'rgba(224,64,48,.35)';g.fillRect(hit.gr.x0+hit.cx*C,hit.gr.y0+hit.cy*C,itW(it)*C,itH(it)*C);}
    g.globalAlpha=.9;drawItem(g,it,x,y,C);g.globalAlpha=1;}
  // 灰尘
  for(const p of L.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=120*dt;g.globalAlpha=Math.max(0,p.life*2);g.fillStyle=p.col;g.fillRect(p.x,p.y,3,3);}
  g.globalAlpha=1;L.parts=L.parts.filter(p=>p.life>0);
  if(L.flash>0){L.flash-=dt;g.fillStyle=`rgba(220,40,30,${L.flash})`;g.fillRect(0,0,L.W,L.H);}
  if(L.mode==='bag'||L.mode==='loot'||L.mode==='stash'){const B=G.bag;$('ltTitle').textContent=`${L.title} · 背包 ${gUsed(B)}/${B.w*B.h} 格`;}
}
function drawItem(g,it,x,y,C){
  const d=ITEM[it.id],w=itW(it)*C,h=itH(it)*C,ic=SPR.icon[d.ic];
  g.fillStyle=d.quest?'#bfe8ff':it.note?'#fff4d8':'#fbe3b0';g.fillRect(x+2,y+2,w-4,h-4);g.strokeStyle=d.quest?'#3a8ae0':'#b3611d';g.lineWidth=2;g.strokeRect(x+2,y+2,w-4,h-4);
  const s=Math.min(w,h)*.78,n=Math.max(1,Math.round(Math.max(w,h)/Math.min(w,h)));
  for(let i=0;i<n;i++){const cx=w>h?x+w*(i+.5)/n:x+w/2,cy=h>w?y+h*(i+.5)/n:y+h/2;g.drawImage(ic,cx-s/2,cy-s/2,s,s);}
  if(d.max>1){g.font=`${Math.round(C*.38)}px ${FONT}`;g.textAlign='right';g.fillStyle='#2b1b12';g.fillText('×'+it.n,x+w-4,y+h-C*.22);g.fillStyle='#ffffff';g.fillText('×'+it.n,x+w-5,y+h-C*.24);g.textAlign='left';}
}
function drawGrid(g,gr,C,L){
  const G2=gr.g,x0=gr.x0,y0=gr.y0;
  g.fillStyle='#5a2d0c';g.textAlign='left';g.font=`${Math.round(C*.42)}px ${FONT}`;g.fillText(gr.label,x0,y0-C*.4);
  g.fillStyle=gr.bag?'#c99a5e':'#b8894a';g.fillRect(x0-3,y0-3,G2.w*C+6,G2.h*C+6);
  for(let y=0;y<G2.h;y++)for(let x=0;x<G2.w;x++){g.fillStyle=(x+y)%2?'#e9c98a':'#e2bf7c';g.fillRect(x0+x*C+1,y0+y*C+1,C-2,C-2);}
  for(const it of G2.items){if(gr.cont&&G2.dirt&&!revealed(G2,it)){g.globalAlpha=.3;drawItem(g,it,x0+it.x*C,y0+it.y*C,C);g.globalAlpha=1;}else drawItem(g,it,x0+it.x*C,y0+it.y*C,C);}
  if(gr.cont&&G2.dirt){
    for(let y=0;y<G2.h;y++)for(let x=0;x<G2.w;x++){const dd=G2.dirt[y*G2.w+x];if(dd<=0)continue;const X=x0+x*C,Y=y0+y*C;
      g.globalAlpha=Math.min(1,dd*1.15);g.fillStyle=G2.corpse?'#4e4a3a':'#7a6448';g.fillRect(X,Y,C,C);
      const h=(x*73+y*151)>>>0;g.fillStyle=G2.corpse?'#3a382a':'#5e4a34';for(let i=0;i<5;i++)g.fillRect(X+((h*(i+3))%C),Y+((h*(i+7)*3)%C),C*.18,C*.08);
      g.fillStyle=G2.corpse?'#6a6450':'#a08460';for(let i=0;i<3;i++)g.fillRect(X+((h*(i+11))%C),Y+((h*(i+5)*7)%C),C*.12,C*.12);g.globalAlpha=1;}
  }
  if(gr.cont&&G2.glass)for(const cell of G2.glass){const x=cell%G2.w,y=(cell/G2.w)|0,dd=G2.dirt?G2.dirt[cell]:0,X=x0+x*C,Y=y0+y*C;
    if(dd<.55){g.fillStyle='rgba(200,235,255,.9)';g.beginPath();g.moveTo(X+C*.2,Y+C*.8);g.lineTo(X+C*.5,Y+C*.15);g.lineTo(X+C*.75,Y+C*.7);g.closePath();g.fill();
      g.fillStyle='rgba(150,200,230,.9)';g.beginPath();g.moveTo(X+C*.55,Y+C*.85);g.lineTo(X+C*.8,Y+C*.45);g.lineTo(X+C*.9,Y+C*.9);g.closePath();g.fill();
      if(Math.sin(performance.now()/180+cell)>.6){g.fillStyle='#fff';g.fillRect(X+C*.48,Y+C*.25,2,C*.3);g.fillRect(X+C*.38,Y+C*.38,C*.22,2);}}
    else if(dd<.85&&Math.sin(performance.now()/230+cell*3)>.93){g.fillStyle='rgba(255,255,255,.9)';g.fillRect(X+C*.5,Y+C*.45,2,2);}}
}
function drawLock(g,L,C){
  const k=L.lock,cx=L.W/2,cy=L.H*.48,R=C*2.6,sh=k.shake>0?(Math.random()-.5)*4:0;
  g.fillStyle='#5a6068';g.beginPath();g.arc(cx,cy,R+C*.5,0,7);g.fill();g.fillStyle='#7a828a';g.beginPath();g.arc(cx,cy,R+C*.3,0,7);g.fill();
  g.fillStyle='#c8a040';g.beginPath();g.arc(cx,cy,R,0,7);g.fill();g.fillStyle='#f0d070';g.beginPath();g.arc(cx-R*.2,cy-R*.2,R*.5,0,7);g.fill();
  g.save();g.translate(cx+sh,cy);g.rotate(k.turn*Math.PI/2);g.fillStyle='#2a1a0a';g.fillRect(-C*.2,-R*.6,C*.4,R*1.1);g.beginPath();g.arc(0,-R*.55,C*.38,0,7);g.fill();g.restore();
  const a=Math.PI+(k.ang/180)*Math.PI;g.save();g.translate(cx+sh,cy);g.rotate(a);g.fillStyle='#9aa0a6';g.fillRect(0,-2,R*1.6,4);g.fillStyle='#c8ccd0';g.fillRect(R*1.2,-4,R*.4,8);g.restore();
  g.fillStyle='#e8e8e0';g.save();g.translate(cx,cy);g.rotate(Math.PI/2);g.fillRect(-3,-R*1.5,6,R*.6);g.restore();
  g.fillStyle='#2b1b12';g.fillRect(C,L.H-C*1.2,L.W-C*2,C*.4);g.fillStyle=k.stress>.5?'#e04a3a':'#f0c040';g.fillRect(C,L.H-C*1.2,(L.W-C*2)*Math.min(1,k.stress/.85),C*.4);
  g.fillStyle='#5a2d0c';g.textAlign='center';g.fillText(`发卡受力 · 可用废料 ${Math.floor(avail('scrap'))}`,L.W/2,L.H-C*.45);g.textAlign='left';
}
function drawWire(g,L,C){
  const W2=L.wire;g.fillStyle='#3a3a3a';g.fillRect(C*.8,C*.6,L.W-C*1.6,L.H-C*1.2);g.fillStyle='#4a4a4a';g.fillRect(C,C*.8,L.W-C*2,L.H-C*1.6);
  g.fillStyle='#f0c040';g.textAlign='center';g.fillText(L.title,L.W/2,C*1.05);g.textAlign='left';
  for(let i=0;i<W2.n;i++){const [x,y]=wirePos(i,false),col=WIRE_COL[i];
    g.fillStyle=col;g.fillRect(C*.8,y-C*.18,x-C*.8,C*.36);g.fillStyle='#c8a040';g.beginPath();g.arc(x,y,C*.32,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(x,y,C*.2,0,7);g.fill();
    const j=W2.order.indexOf(i),[rx,ry]=wirePos(j,true);g.fillStyle=col;g.fillRect(rx,ry-C*.18,L.W-C*.8-rx,C*.36);g.fillStyle='#c8a040';g.beginPath();g.arc(rx,ry,C*.32,0,7);g.fill();g.fillStyle=W2.done[i]?col:'#2a2a2a';g.beginPath();g.arc(rx,ry,C*.2,0,7);g.fill();
    if(W2.done[i]){g.strokeStyle=col;g.lineWidth=C*.28;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+C*3,y,rx-C*3,ry,rx,ry);g.stroke();}}
  if(W2.drag>=0){const [x,y]=wirePos(W2.drag,false);g.strokeStyle=WIRE_COL[W2.drag];g.lineWidth=C*.28;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+C*2,y,L.mx-C*2,L.my,L.mx,L.my);g.stroke();}
}
/* 事件 */
document.addEventListener('mousedown',e=>{if(UI.loot&&LT.cv&&e.target===LT.cv){e.preventDefault();ltDown(e);}});
window.addEventListener('mousemove',e=>{if(UI.loot)ltMove(e);});
window.addEventListener('mouseup',e=>{if(UI.loot)ltUp(e);});
document.addEventListener('dblclick',e=>{if(UI.loot&&e.target===LT.cv)ltDbl(e);});
document.addEventListener('contextmenu',e=>{if(UI.loot&&e.target===LT.cv)e.preventDefault();});

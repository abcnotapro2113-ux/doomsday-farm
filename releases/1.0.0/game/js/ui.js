'use strict';
/* 末日农场 · 输入、界面、主循环 */
const K={},M={x:0,y:0,wx:0,wy:0,down:false,rdown:false,paint:false,lastT:-1};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(n,sz)=>`<img src="${iconURL(n)}" style="width:${sz||32}px;height:${sz||32}px;vertical-align:middle;image-rendering:pixelated">`;
const costHTML=(c,sz)=>Object.keys(c).map(k=>`<span>${icon(k,sz||12)}${c[k]}</span>`).join('')||'<span>免费</span>';
const PORT=new Map();
function portrait(look){const k=JSON.stringify(look);if(!PORT.has(k))PORT.set(k,charSprites(look).n[0][0].toDataURL());return PORT.get(k);}

const UI={
  mode:'title',modal:null,buildMode:false,sel:'wall_wood',hurtFlash:0,dirtyLog:true,showNames:false,typing:false,tickT:0,hotKey:'',
  banner(t,col){const b=$('banner');b.textContent=t;b.style.color=col||'#ffe0a0';b.classList.add('show');clearTimeout(this._bt);this._bt=setTimeout(()=>b.classList.remove('show'),2600);},
  toast(t){const el=$('toast');el.textContent=t;el.style.left=(M.x+18)+'px';el.style.top=(M.y+10)+'px';el.classList.add('show');clearTimeout(this._tt);this._tt=setTimeout(()=>el.classList.remove('show'),1400);},
  open(html,closable=true,onClose){this.modal={closable,onClose};$('modalBox').innerHTML=html;$('modal').classList.remove('hidden');M.down=M.rdown=false;for(const k in K)K[k]=false;},
  close(){if(!this.modal)return;const cb=this.modal.onClose;this.modal=null;$('modal').classList.add('hidden');$('modalBox').innerHTML='';if(cb)cb();},
  /* ---- HUD ---- */
  initHUD(){
    document.querySelectorAll('img[data-ic]').forEach(i=>i.src=iconURL(i.dataset.ic));
    $('resBox').innerHTML=RES_KEYS.map(k=>`<div id="res_${k}" title="${RES_NAMES[k]}">${icon(k)}<b>0</b></div>`).join('');
    this.buildBottom();
  },
  buildBottom(){
    const b=$('bottom');
    if(this.buildMode){
      b.innerHTML=`<div class="bottom-col"><div class="hint">左键放置（墙可拖动连续建造） · 滚轮/数字键切换 · 右键或 B 退出</div><div class="slots">${BUILD_ORDER.map((t,i)=>{
        const nm=t==='repair'?'修理':t==='remove'?'拆除':BLD[t].name;const img=t==='repair'?iconURL('wrench'):t==='remove'?iconURL('x'):ghostSprite(t).img.toDataURL();
        const cost=t==='repair'?'<span>花材料</span>':t==='remove'?'<span>返还一半</span>':costHTML(costOf(t));
        return `<div class="slot" data-b="${t}" title="${esc(t==='repair'?'点击受损的建筑或小屋修好它':t==='remove'?'拆掉建筑或耕地，返还一半材料':BLD[t].desc)}"><span class="key">${(i+1)%10}</span><img src="${img}"><span class="nm">${nm}</span><span class="cost">${cost}</span></div>`;}).join('')}</div></div>`;
    } else {
      b.innerHTML=`<div class="bottom-col"><div class="hint">左键：砍树 挖矿 搜刮 种田 钓鱼 攻击 · 右键：弹弓 · E：面前互动</div><div class="bar-btns"><button class="btn" data-act="build">${icon('hammer',24)} 建造 B</button><button class="btn" data-act="surv">${icon('person',24)} 幸存者 Tab</button><button class="btn" data-act="pause">菜单 Esc</button></div></div>`;
    }
    this.hotKey='';
  },
  tick(dt){
    this.tickT-=dt;if(this.tickT>0)return;this.tickT=.1;
    if(!G||G.demo)return;
    $('hpFill').style.width=(P.hp/P.maxHp*100)+'%';$('hpTxt').textContent=`${Math.ceil(P.hp)}/${P.maxHp}`;
    const c=G.world.core;$('coreFill').style.width=(c.hp/c.maxHp*100)+'%';$('coreTxt').textContent=`${Math.ceil(c.hp)}/${c.maxHp}`;
    const team=G.survivors.filter(s=>s.recruited);$('survTxt').textContent=team.length;$('killTxt').textContent=G.stats.kills;
    const night=G.phase==='night',cl=G.clock%1440,h=Math.floor(cl/60),m=Math.floor(cl%60/10)*10;
    $('dayTxt').textContent=(night?`第 ${G.day} 夜`:`第 ${G.day} 天`)+(G.endless?' · 无尽':'')+` / ${WIN_NIGHTS}`;
    $('clockTxt').textContent=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
    const ic=night?'moon':'sun';if($('phaseIc').dataset.ic!==ic){$('phaseIc').dataset.ic=ic;$('phaseIc').src=iconURL(ic);}
    if(night){const left=G.zombies.length+G.spawnQ.length;$('phaseTxt').textContent=`剩余僵尸 ${left}`;}
    else{const ml=Math.max(0,18*60-G.clock);$('phaseTxt').textContent=`${G.rain?'下雨 · ':''}距天黑 ${Math.floor(ml/60)}:${String(Math.floor(ml%60)).padStart(2,'0')}`;}
    $('dirTxt').textContent=(G.bloodMoon?'血月 · ':'')+`尸潮：${G.spawnDirs.map(d=>DIR_NAME[d]).join('')}`;
    for(const k of RES_KEYS){const el=$('res_'+k).querySelector('b');const v=String(Math.floor(G.res[k]));if(el.textContent!==v){el.textContent=v;}}
    drawMinimap($('minimap'));
    // 目标
    const ob=$('objectives');
    if(G.day<=3){const o=G.obj,items=[[`砍倒 3 棵树（${Math.min(3,o.trees)}/3）`,o.trees>=3],['建一座箭塔（B 键）',o.tower>=1],['搜刮一处废墟',o.search>=1],['招募一名幸存者',o.recruit>=1]];
      if(items.every(i=>i[1]))ob.classList.add('hidden');else{ob.classList.remove('hidden');const html='<h4>新手目标</h4>'+items.map(i=>`<div class="${i[1]?'done':''}">· ${i[0]}</div>`).join('');if(ob.innerHTML!==html)ob.innerHTML=html;}}
    else ob.classList.add('hidden');
    // 消息
    const now=performance.now();const L=$('log');const show=G.msgs.filter(m=>now-m.time<9000);
    const key=show.map(m=>m.time).join(',');if(key!==this.logKey){this.logKey=key;L.innerHTML=show.map(m=>`<div class="${m.type}">${esc(m.t)}</div>`).join('');}
    [...L.children].forEach((d,i)=>{const m=show[i];if(m)d.style.opacity=now-m.time>7000?.0:1;});
    // 建造栏
    if(this.buildMode){const hk=this.sel+'|'+RES_KEYS.map(k=>G.res[k]).join(',');if(hk!==this.hotKey){this.hotKey=hk;document.querySelectorAll('.slot').forEach(el=>{const t=el.dataset.b;el.classList.toggle('sel',t===this.sel);el.classList.toggle('no',BLD[t]?!afford(costOf(t)):false);});}}
  },
  setBuild(on){if(on&&(P.fish||P.down))return;this.buildMode=on;if(on){P.chan=null;}$('hud').classList.toggle('building',on);this.buildBottom();},
  /* ---- 弹窗 ---- */
  openDawn(rep){
    const opts=rollPerks(3);
    const cards=opts.map((p,i)=>`<div class="card" data-perk="${i}"><span class="rar" style="background:${RARITY[p.r].col}">${RARITY[p.r].name}</span><div class="nm">${esc(p.name)}</div><div class="ds">${esc(p.desc)}</div><div class="lv">已拥有 ${G.perks[p.id]||0}/${p.max}</div></div>`).join('');
    this.open(`<h2>第 ${G.day} 天 · 黎明</h2><div class="report">${rep.map(r=>`<div>${esc(r)}</div>`).join('')}</div>
      ${opts.length?`<h3>选择一项强化（每晚之后选一次）</h3><div class="cards">${cards}</div>`:`<div class="row-btns"><button class="btn" data-act="dawnok">继续</button></div>`}`,false);
    this._perks=opts;
  },
  afterDawn(){rollEvent();saveGame();this.banner(`第 ${G.day} 天`);msg(`新的一天。今晚尸潮从【${G.spawnDirs.map(d=>DIR_NAME[d]).join('、')}】来，早做准备。`);},
  openPerkPick(){
    const opts=rollPerks(3);this._perks2=opts;
    this.open(`<h2>神秘卷轴</h2><p>选择一项强化：</p><div class="cards">${opts.map((p,i)=>`<div class="card" data-perk2="${i}"><span class="rar" style="background:${RARITY[p.r].col}">${RARITY[p.r].name}</span><div class="nm">${esc(p.name)}</div><div class="ds">${esc(p.desc)}</div><div class="lv">已拥有 ${G.perks[p.id]||0}/${p.max}</div></div>`).join('')}</div>`,false);
  },
  openRecruit(s){
    this._rec=s;
    this.open(`<h2>遇到幸存者</h2><div class="recruit"><img src="${portrait(s.look)}"><div><div style="font-size:36px">${esc(s.name)}</div>
      <p>特长：<b>${TRAITS[s.trait].name}</b> —— ${TRAITS[s.trait].desc}</p><p>「${esc(s.quote)}」</p><p class="note">每个幸存者每天吃 1 份食物，可以派去采集、种田、守卫或远征。</p></div></div>
      <div class="row-btns"><button class="btn" data-act="recruit">让 TA 加入营地</button><button class="btn" data-act="close">先不了</button></div>`);
  },
  openSurvivors(){
    const team=G.survivors.filter(s=>s.recruited);
    const rows=team.map(s=>{
      let st=s.away?`远征中，第 ${s.returnDay} 天早上回来`:s.inside?'在小屋里躲着':s.injured>0?'受伤休养中（效率减半）':s.job==='explore'?'正在出发……':'在营地'+(G.phase==='night'&&s.job!=='guard'?'（夜里会进屋）':'');
      const jobs=Object.keys(JOBS).map(j=>{const dis=s.away||(j==='explore'&&(G.phase==='night'||s.injured>0));return `<button class="btn sm ${s.job===j?'on':''}" data-job="${j}" data-sid="${s.id}" ${dis?'disabled':''}>${JOBS[j]}</button>`;}).join('');
      return `<div class="surv"><img class="pt" src="${portrait(s.look)}"><div><div class="nm">${esc(s.name)} <span class="tr">${TRAITS[s.trait].name}：${TRAITS[s.trait].desc}</span></div><div class="hpb"><i style="width:${s.hp/s.maxHp*100}%"></i></div><div class="st">${st}</div></div><div class="jobs">${jobs}</div></div>`;}).join('');
    this.open(`<h2>幸存者（${team.length} 人）</h2>
      <p class="note">采集：自动砍营地附近的树和石头 · 种田：浇水、收获、补种 · 守卫：守在小屋旁射箭，夜里也不进屋 · 远征：今天出发，明早带物资回来（可能受伤，偶尔带回新人） · 休息：在营地待着</p>
      ${rows||'<p>还没有幸存者。去野外找头顶有「！」的人，或搜刮废墟碰碰运气。</p>'}
      <div class="row-btns"><button class="btn" data-act="close">关闭</button></div>`);
  },
  openMerchant(){
    const m=G.merchant;if(!m)return;
    const rows=m.offers.map((o,i)=>{const get=o.get.perk?'一项随机强化（三选一）':Object.keys(o.get).map(k=>`${icon(k,24)}${RES_NAMES[k]}×${o.get[k]}`).join(' ');
      const can=o.left>0&&afford(o.give);
      return `<div class="trade"><div>${Object.keys(o.give).map(k=>`${icon(k,24)}${RES_NAMES[k]}×${o.give[k]}`).join(' ')} → ${get}<div class="note">剩 ${o.left} 次</div></div><button class="btn sm" data-buy="${i}" ${can?'':'disabled'}>交换</button></div>`;}).join('');
    this.open(`<h2>流浪商人</h2><p>「末世里，东西换东西才公平。天黑我就走。」</p>${rows}<div class="row-btns"><button class="btn" data-act="close">离开</button></div>`);
  },
  openSleep(){
    this.open(`<h2>小屋</h2><p>天还没黑。要直接休息到傍晚吗？</p><p class="note">已浇水的作物照常生长，采集和种田的幸存者也会照常干活。</p>
      <div class="row-btns"><button class="btn" data-act="sleep">休息到傍晚</button><button class="btn" data-act="close">再忙一会</button></div>`);
  },
  openPause(){
    const night=G.phase==='night';
    this.open(`<h2>菜单</h2><div class="kv"><span>难度</span><span>${G.D.name}</span><span>已击杀</span><span>${G.stats.kills}</span><span>钓到的鱼</span><span>${G.stats.fish}</span><span>建造</span><span>${G.stats.built}</span></div>
      <div class="row-btns" style="flex-direction:column;align-items:center">
      <button class="btn" data-act="close">继续游戏</button>
      <button class="btn" data-act="save" ${night?'disabled':''}>${night?'夜里不能存档':'保存游戏'}</button>
      <button class="btn" data-act="music">音乐：${AU.musOn?'开':'关'}</button><button class="btn" data-act="sound">音效：${AU.sfxOn?'开':'关'}</button>
      <button class="btn" data-act="help">玩法说明</button><button class="btn" data-act="totitle">${night?'返回标题（本夜不保存）':'保存并返回标题'}</button></div>`);
  },
  helpHTML(){
    return `<h2>玩法说明</h2><div class="help">
      <div><b>目标</b>：撑过 ${WIN_NIGHTS} 个夜晚等来救援。营地小屋被拆掉就失败；你倒下只会在小屋醒来。</div>
      <div><b>白天</b>：砍树、挖石头、摘浆果、种田、钓鱼，去远处搜刮废墟（汽车、房子、箱子），找头顶有「！」的幸存者。</div>
      <div><b>夜晚</b>：18 点开始尸潮来袭，方向早上就会告诉你（屏幕边缘有红色箭头）。天亮时剩下的僵尸会被阳光烧掉。</div>
      <div><b>建造</b>：按 B。木栅栏和石墙挡路，木门只拦僵尸；箭塔、石炮塔自动开火；尖刺陷阱放在路上；火把照亮黑夜。修理和拆除也在这里。</div>
      <div><b>种田</b>：建造栏里开垦耕地 → 点击播种 → 每天浇一次水 → 成熟后点击收获，会返还种子。</div>
      <div><b>钓鱼</b>：点击水面抛竿，看到「！」马上点击，然后按住左键/空格让绿条罩住鱼，进度满了就钓上来。</div>
      <div><b>幸存者</b>：Tab 打开名单分配工作。每人每天黎明吃 1 份食物，食物不够会有人受伤甚至离开。</div>
      <div><b>肉鸽强化</b>：每守住一夜，从三张强化卡里选一张。每局地图、事件、强化都不一样。</div>
      <div><b>操作</b>：WASD 移动 · 左键 行动/攻击 · 右键或 F 弹弓（耗石头） · E/空格 面前互动 · B 建造 · Tab 幸存者 · N 显示名字 · M 音乐 · Esc 菜单 · F11 全屏</div>
      </div><div class="row-btns"><button class="btn" data-act="${this.mode==='play'?'pause':'close'}">返回</button></div>`;
  },
  openEnd(win,n){
    const s=G.stats;
    this.open(`<h2>${win?'救援直升机到了！':'营地失守'}</h2><p>${win?`你带着 ${G.survivors.filter(x=>x.recruited).length} 名幸存者撑过了 ${WIN_NIGHTS} 个夜晚。`:`小屋被尸潮攻破。你坚持了 ${n} 个夜晚。`}</p>
      <div class="kv"><span>难度</span><span>${G.D.name}</span><span>击杀僵尸</span><span>${s.kills}</span><span>招募幸存者</span><span>${s.recruited}</span><span>建造</span><span>${s.built}</span><span>钓到的鱼</span><span>${s.fish}</span><span>搜刮废墟</span><span>${s.searched}</span></div>
      <div class="row-btns">${win?'<button class="btn" data-act="endless">继续无尽模式</button>':''}<button class="btn" data-act="again">再来一局</button><button class="btn" data-act="totitle2">返回标题</button></div>`,false);
  },
  /* ---- 标题 ---- */
  showTitle(){
    this.mode='title';this.close();this.buildMode=false;$('hud').classList.add('hidden');$('title').classList.remove('hidden');
    newGame('normal',true);decorateDemo();
    const info=saveInfo();
    $('titleBtns').innerHTML=(info?`<button class="btn" data-act="continue">继续游戏（第 ${info.day} 天 · ${info.diff}）</button>`:'')+
      `<button class="btn" data-act="newgame">新游戏</button><button class="btn" data-act="help">玩法说明</button><button class="btn" data-act="quit">退出游戏</button>`;
    let best=[];try{for(const k of Object.keys(DIFF)){const b=localStorage.getItem('mrnc_best_'+k);if(b)best.push(`${DIFF[k].name} ${b} 夜`);}}catch(e){}
    $('bestTxt').textContent=best.length?'最佳纪录：'+best.join(' · '):'';
    $('verTxt').textContent='版本 '+(window.GAME_VERSION||'dev')+' · 字体 Fusion Pixel（OFL）';
  },
  openNewGame(){
    this.open(`<h2>选择难度</h2><div class="cards">
      <div class="card" data-diff="easy"><div class="nm">休闲</div><div class="ds">僵尸更少更弱，资源更多。适合先熟悉玩法。</div></div>
      <div class="card" data-diff="normal"><div class="nm">普通</div><div class="ds">推荐。白天抓紧时间，夜里认真布防。</div></div>
      <div class="card" data-diff="hard"><div class="nm">噩梦</div><div class="ds">尸潮更多更硬，资源更紧。每个决定都要算计。</div></div></div>
      ${hasSave()?'<p class="note" style="color:#c8402f;text-align:center">开始新游戏会覆盖现有存档。</p>':''}<div class="row-btns"><button class="btn" data-act="close">返回</button></div>`);
  },
  startGame(diff,load){
    this.close();
    if(load){if(!loadGame()){this.toast('存档读取失败');return;}}else{clearSave();newGame(diff);}
    this.mode='play';$('title').classList.add('hidden');$('hud').classList.remove('hidden');this.buildMode=false;this.initHUD();
    camX=P.x;camY=P.y;
    if(load){this.banner(`第 ${G.day} 天`);msg('读取存档成功。','good');}
    else{this.banner('第 1 天');msg('欢迎来到末日农场。白天收集物资，天黑前把营地守住！','good');msg('左键点树砍树、点石头挖矿、点水面钓鱼。按 B 打开建造。');
      setTimeout(()=>{if(G&&!G.demo&&G.day===1)msg('远处有头顶「！」的幸存者，靠近点击就能招募。小地图上的黄点就是他们。');},12000);}
  },
};
function decorateDemo(){
  const W=G.world;const put=(t,x,y)=>{const o=W.at(x,y);if(o)W.remove(o);W.place({kind:'bld',type:t,x,y,hp:100,maxHp:100,cd:0,ang:-.8});};
  for(let x=CX-4;x<=CX+4;x++){if(x!==CX)put('wall_wood',x,CY-4);}put('gate',CX,CY-4);
  put('tower_arrow',CX-5,CY-4);put('tower_arrow',CX+5,CY-4);put('tower_cannon',CX+4,CY+3);put('torch',CX+3,CY+1);
  for(const o of W.objects)if(o.kind==='plot')o.crop={g:Math.random()};
  for(let i=0;i<3;i++){const s=makeSurvivor((CX-2+i*2)*TS+8,(CY+2)*TS+8,true);s.dir=i%4;G.survivors.push(s);}
  G.zombies.push(makeZombie('walker',(CX+2)*TS,(CY-8)*TS,'wander'),makeZombie('brute',(CX-3)*TS,(CY-9)*TS,'wander'));
  G.clock=17.5*60;W.computeFlow();
}
function skipToDusk(){
  const skip=17.95*60-G.clock;if(skip<=0)return;const frac=skip/720;
  const team=G.survivors.filter(s=>s.recruited&&!s.away&&!s.inside);
  if(team.some(s=>s.job==='farm'))for(const o of G.world.objects)if(o.kind==='plot'&&o.crop)o.watered=true;
  for(const o of G.world.objects)if(o.kind==='plot'&&o.crop&&o.watered)o.crop.g=Math.min(1,o.crop.g+frac/1.25*G.mods.crop);
  let wood=0,stone=0;for(const s of team)if(s.job==='gather'&&!s.injured){wood+=Math.round(frac*10*eff(s));stone+=Math.round(frac*4*eff(s));}
  if(wood||stone){give({wood,stone},undefined,undefined,true);msg(`采集队带回了 木材+${wood} 石头+${stone}。`,'good');}
  const d=doorPos();P.x=d.x;P.y=d.y;P.fish=null;P.chan=null;G.clock=17.95*60;
  msg(`天快黑了！今晚尸潮从【${G.spawnDirs.map(d=>DIR_NAME[d]).join('、')}】来袭！`,'warn');sfx('alarm');
}

/* ---- 事件绑定 ---- */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act],[data-perk],[data-perk2],[data-job],[data-buy],[data-diff],[data-b]');if(!t)return;
  auInit();auResume();sfx('click');
  if(t.dataset.b){UI.sel=t.dataset.b;UI.hotKey='';return;}
  if(t.dataset.diff){UI.startGame(t.dataset.diff,false);return;}
  if(t.dataset.perk!==undefined){const p=UI._perks[+t.dataset.perk];UI.close();takePerk(p);UI.afterDawn();return;}
  if(t.dataset.perk2!==undefined){const p=UI._perks2[+t.dataset.perk2];UI.close();takePerk(p);msg(`获得强化：${p.name}`,'good');return;}
  if(t.dataset.job){const s=G.survivors.find(x=>x.id===+t.dataset.sid);if(s){if(s.task&&s.task.obj)s.task.obj.res=0;s.job=t.dataset.job;s.task=null;s.path=null;s.post=null;s.leaving=false;if(s.job==='explore')msg(`${s.name} 准备出发远征。`);}UI.openSurvivors();return;}
  if(t.dataset.buy!==undefined){const o=G.merchant.offers[+t.dataset.buy];if(o.left>0&&afford(o.give)){pay(o.give);o.left--;sfx('coin');if(o.get.perk){UI.openPerkPick();return;}give(o.get);}UI.openMerchant();return;}
  switch(t.dataset.act){
    case 'close':UI.close();break;
    case 'build':UI.setBuild(!UI.buildMode);break;
    case 'surv':UI.openSurvivors();break;
    case 'pause':UI.openPause();break;
    case 'dawnok':UI.close();UI.afterDawn();break;
    case 'recruit':{const s=UI._rec;s.recruited=true;s.job='gather';G.stats.recruited++;G.obj.recruit++;UI.close();msg(`${s.name} 加入了营地！按 Tab 给 TA 安排工作。`,'good');sfx('perk');break;}
    case 'sleep':UI.close();skipToDusk();break;
    case 'save':{UI.close();const ok=saveGame();msg(ok?'游戏已保存。':'保存失败。',ok?'good':'bad');break;}
    case 'music':AU.musOn=!AU.musOn;UI.openPause();break;
    case 'sound':AU.sfxOn=!AU.sfxOn;UI.openPause();break;
    case 'help':UI.open(UI.helpHTML());break;
    case 'totitle':if(G.phase==='day')saveGame();UI.showTitle();break;
    case 'totitle2':UI.showTitle();break;
    case 'again':{const d=G.diff;UI.startGame(d,false);break;}
    case 'endless':G.over=false;G.endless=true;UI.close();UI.openDawn([`你选择留下继续战斗。尸潮会越来越凶。`]);break;
    case 'continue':UI.startGame(null,true);break;
    case 'newgame':UI.openNewGame();break;
    case 'quit':try{window.close();}catch(e){}UI.toast('请直接关闭窗口');break;
  }
});
window.addEventListener('keydown',e=>{
  const k=e.key.length===1?e.key.toLowerCase():e.key.toLowerCase();
  if(k==='tab'||k===' '||k.startsWith('arrow'))e.preventDefault();
  auInit();auResume();
  if(k==='f11'){e.preventDefault();try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();}catch(er){}return;}
  if(UI.modal){if(k==='escape'&&UI.modal.closable)UI.close();return;}
  if(UI.mode!=='play'||!G||G.demo)return;
  if(e.repeat&&(k==='b'||k==='tab'||k==='escape'||k==='e'))return;
  K[k]=true;
  if(k==='escape'){if(UI.buildMode)UI.setBuild(false);else UI.openPause();return;}
  if(k==='b'){UI.setBuild(!UI.buildMode);return;}
  if(k==='tab'){UI.openSurvivors();return;}
  if(k==='h'){UI.open(UI.helpHTML());return;}
  if(k==='m'){AU.musOn=!AU.musOn;UI.toast(AU.musOn?'音乐：开':'音乐：关');return;}
  if(k==='n'){UI.showNames=!UI.showNames;return;}
  if(UI.buildMode&&/^[0-9]$/.test(k)){const i=(+k+9)%10;UI.sel=BUILD_ORDER[i];UI.hotKey='';return;}
  if(k===' '&&P.fish&&P.fish.ph!=='game'){K[' ']=false;fishClick();return;}
  if(k==='e'){if(P.fish&&P.fish.ph!=='game'){fishClick();return;}if(!UI.buildMode)tryAction(false);return;}
  if(k==='f'&&!UI.buildMode){M.rdown=true;shootSling();M.rdown=false;}
});
window.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key.toLowerCase();K[k]=false;});
window.addEventListener('blur',()=>{for(const k in K)K[k]=false;M.down=M.rdown=M.paint=false;});
window.addEventListener('mousemove',e=>{M.x=e.clientX;M.y=e.clientY;});
cv.addEventListener('mousedown',e=>{
  auInit();auResume();
  if(UI.mode!=='play'||UI.modal||!G||G.demo)return;
  if(e.button===0){
    if(UI.buildMode){M.paint=true;M.lastT=-1;paintBuild(true);return;}
    if(P.fish&&P.fish.ph!=='game'){fishClick();return;}
    M.down=true;
  } else if(e.button===2){if(UI.buildMode){UI.setBuild(false);return;}M.rdown=true;}
});
window.addEventListener('mouseup',e=>{if(e.button===0){M.down=false;M.paint=false;}if(e.button===2)M.rdown=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(!UI.buildMode)return;const i=BUILD_ORDER.indexOf(UI.sel),n=BUILD_ORDER.length;UI.sel=BUILD_ORDER[(i+(e.deltaY>0?1:-1)+n)%n];UI.hotKey='';},{passive:true});
const PAINTABLE=new Set(['wall_wood','wall_stone','spikes','plot','torch','repair','remove']);
function paintBuild(first){
  const tx=Math.floor(M.wx/TS),ty=Math.floor(M.wy/TS),key=ty*MW+tx;
  if(!first&&(key===M.lastT||!PAINTABLE.has(UI.sel)))return;M.lastT=key;
  const sel=UI.sel;let err;
  if(sel==='repair')err=repairObj(G.world.at(tx,ty));else if(sel==='remove')err=removeObj(G.world.at(tx,ty));else err=placeBuilding(sel,tx,ty);
  if(err&&first)UI.toast(err);
}
window.addEventListener('resize',()=>{resize();});

/* ---- 主循环 ---- */
function updateCamera(dt){
  let tx,ty;
  if(G.demo){const t=G.time*.05;tx=(CX+.5+Math.cos(t)*6)*TS;ty=(CY-1+Math.sin(t*1.3)*3)*TS;}else{tx=P.x;ty=P.y-8;}
  if(UI._snap){camX=tx;camY=ty;UI._snap=false;}
  camX+=(tx-camX)*Math.min(1,dt*7);camY+=(ty-camY)*Math.min(1,dt*7);
  const hw=W/Z/2,hh=H/Z/2;
  camX=MW*TS>hw*2?Math.max(hw,Math.min(MW*TS-hw,camX)):MW*TS/2;camY=MH*TS>hh*2?Math.max(hh,Math.min(MH*TS-hh,camY)):MH*TS/2;
}
let lastT=performance.now();
function loop(now){
  const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
  try{
    if(G){
      if(G.demo)update(dt);else if(UI.mode==='play'&&!UI.modal)update(dt);
      updateCamera(dt);
      M.wx=(M.x*DPR-W/2)/Z+camX;M.wy=(M.y*DPR-H/2)/Z+camY;
      if(UI.mode==='play'&&!UI.modal&&UI.buildMode&&M.paint)paintBuild(false);
      if(UI.hurtFlash>0)UI.hurtFlash=Math.max(0,UI.hurtFlash-dt);
    }
    render(dt);
    if(UI.mode==='play')UI.tick(dt);
    musicPump();
  }catch(err){console.error(err);}
  requestAnimationFrame(loop);
}
function boot(){
  buildSprites();resize();UI.showTitle();UI._snap=true;requestAnimationFrame(loop);
  if(document.fonts&&document.fonts.load)document.fonts.load('12px Fusion').catch(()=>{});
}
boot();

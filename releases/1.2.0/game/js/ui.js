'use strict';
/* 末日农场 · 输入、界面、主循环 */
const K={},M={x:0,y:0,wx:0,wy:0,down:false,rdown:false,paint:false,lastT:-1};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(n,sz)=>`<img src="${iconURL(n)}" style="width:${sz||32}px;height:${sz||32}px;vertical-align:middle;image-rendering:pixelated" alt="">`;
const costHTML=(c,sz)=>Object.keys(c).map(k=>`<span>${icon(k,sz||16)}${c[k]}</span>`).join('')||'<span>免费</span>';
const resHTML=c=>Object.keys(c).map(k=>`${icon(k,24)}${RES_NAMES[k]}×${c[k]}`).join(' ');
const PORT=new Map();
function portrait(look){const k=JSON.stringify(look);if(!PORT.has(k))PORT.set(k,charSprites(look).n[0][0].toDataURL());return PORT.get(k);}
const SPR_URL=new Map();function sprURL(c){if(!SPR_URL.has(c))SPR_URL.set(c,c.toDataURL());return SPR_URL.get(c);}
const nameOf=pt=>pt===P?'你自己':pt.name;

const UI={
  mode:'title',modal:null,buildMode:false,cat:0,sel:'wall_wood',hurtFlash:0,showNames:false,tickT:0,hotKey:'',_tr:null,_dlg:null,
  banner(t,col){const b=$('banner');b.textContent=t;b.style.color=col||'#ffe0a0';b.classList.add('show');clearTimeout(this._bt);this._bt=setTimeout(()=>b.classList.remove('show'),2600);},
  toast(t){const el=$('toast');el.textContent=t;el.style.left=Math.min(innerWidth-300,M.x+18)+'px';el.style.top=(M.y+10)+'px';el.classList.add('show');clearTimeout(this._tt);this._tt=setTimeout(()=>el.classList.remove('show'),1600);},
  open(html,closable=true,onClose){this.modal={closable,onClose};$('modalBox').innerHTML=html;$('modal').classList.remove('hidden');M.down=M.rdown=false;for(const k in K)K[k]=false;},
  close(){if(!this.modal)return;const cb=this.modal.onClose;this.modal=null;$('modal').classList.add('hidden');$('modalBox').innerHTML='';if(this._tr){this._tr.T.destroy();this._tr=null;}if(cb)cb();},
  initHUD(){
    document.querySelectorAll('img[data-ic]').forEach(i=>i.src=iconURL(i.dataset.ic));
    $('resBox').innerHTML=RES_KEYS.map(k=>`<div id="res_${k}" title="${RES_NAMES[k]}">${icon(k)}<b>0</b></div>`).join('');this.buildBottom();
  },
  buildBottom(){
    const b=$('bottom');
    if(this.buildMode){
      const C=BUILD_CATS[this.cat];
      b.innerHTML=`<div class="bottom-col"><div class="hint">左键放置（墙可拖动连续建）· 数字键选 · Q 换分类 · 右键或 B 退出 · 黄框是屋顶会遮住的地方，不能有别的建筑</div>
        <div class="tabs">${BUILD_CATS.map((c,i)=>`<button class="btn sm ${i===this.cat?'on':''}" data-cat="${i}">${c.name}</button>`).join('')}</div>
        <div class="slots">${C.items.map((t,i)=>{const nm=t==='repair'?'修理':t==='remove'?'拆除':BLD[t].name,img=sprURL(ghostSprite(t)),
          cost=t==='repair'?'<span>花材料</span>':t==='remove'?'<span>返还一半</span>':costHTML(costOf(t)),
          tip=t==='repair'?'点击受损的建筑或小屋修好它':t==='remove'?'拆掉建筑或耕地，返还一半材料':BLD[t].desc+(BLD[t].w?`（占地 ${BLD[t].w}×${BLD[t].h}）`:'');
          return `<div class="slot" data-b="${t}" title="${esc(tip)}"><span class="key">${(i+1)%10}</span><img src="${img}" alt=""><span class="nm">${nm}</span><span class="cost">${cost}</span></div>`;}).join('')}</div></div>`;
    } else {
      b.innerHTML=`<div class="bottom-col"><div class="hint" id="hbTip"></div><div class="hb-wrap"><div class="hotbar">${HOTBAR.map((t,i)=>`<div class="hb" data-hb="${i}"><span class="key">${(i+1)%10}</span><img id="hbi${i}" alt=""><b id="hbn${i}"></b></div>`).join('')}</div>
        <div class="bar-btns2"><button class="btn sm" data-act="bag" id="bagBtn">${icon('bag',22)} <span id="bagTxt">背包</span> I</button><button class="btn sm" data-act="build">${icon('hammer',22)} 建造 B</button><button class="btn sm" data-act="surv">${icon('person',22)} 幸存者 Tab</button><button class="btn sm" data-act="pause">菜单 Esc</button></div></div></div>`;
      this.hbKey='';this.hbRefresh();
    }
    this.hotKey='';
  },
  hbIcon(t){
    if(t==='weapon')return SPR.tool[WEAPONS[G.weapon].spr];if(t==='axe')return SPR.tool[G.weapon==='fireaxe'?'faxe':'axe'];
    if(t==='ranged')return SPR.icon[G.ranged==='crossbow'?'xbow':'sling2'];if(t==='hoe')return SPR.icon.hoe2;if(t==='rod')return SPR.icon.rod2;
    if(t==='seed'||t==='med'||t==='food')return SPR.icon[t];return SPR.tool[t];
  },
  hbRefresh(){
    if(!G||this.buildMode||!$('hbi0'))return;
    const cnt={seed:'seed',ranged:'stone',med:'med',food:'food'},vals=HOTBAR.map(t=>cnt[t]?Math.floor(have(cnt[t])):-1);
    const key=(G.hb||0)+'|'+G.weapon+'|'+G.ranged+'|'+vals.join(',');if(key===this.hbKey)return;this.hbKey=key;
    HOTBAR.forEach((t,i)=>{const el=document.querySelector(`[data-hb="${i}"]`);if(!el)return;el.classList.toggle('sel',i===(G.hb||0));
      const img=$('hbi'+i),spr=this.hbIcon(t);if(spr){const u=sprURL(spr);if(img.dataset.u!==u){img.dataset.u=u;img.src=u;}}
      const n=$('hbn'+i);n.textContent=vals[i]>=0?vals[i]:'';el.classList.toggle('empty',vals[i]===0);
      el.title=`${HB_NAME[t]}：${HB_TIP[t]}`;});
    const t=HOTBAR[G.hb||0];$('hbTip').textContent=`${HB_NAME[t]}：${HB_TIP[t]} · 右键 ${RANGED[G.ranged].name} · 1-0 换工具`;
  },
  tick(dt){
    this.tickT-=dt;if(this.tickT>0)return;this.tickT=.1;if(!G||G.demo)return;
    storyTick();this.hbRefresh();
    if($('bagTxt')){const B=G.bag,u=gUsed(B),t=`背包 ${u}/${B.w*B.h}`;if($('bagTxt').textContent!==t)$('bagTxt').textContent=t;$('bagBtn').classList.toggle('full',u>=B.w*B.h||(this.bagFlash||0)>0);if(this.bagFlash>0)this.bagFlash-=.1;}
    $('hpFill').style.width=(P.hp/P.maxHp*100)+'%';$('hpTxt').textContent=`${Math.ceil(P.hp)}/${P.maxHp}${P.wound?' 伤':''}`;
    const c=G.world.core;$('coreFill').style.width=(c.hp/c.maxHp*100)+'%';$('coreTxt').textContent=`${Math.ceil(c.hp)}/${c.maxHp}`;
    $('survTxt').textContent=`${team().length}/${capacity()}`;$('killTxt').textContent=G.stats.kills;$('wpnTxt').textContent=`${WEAPONS[G.weapon].name} · ${RANGED[G.ranged].name}`;
    const night=G.phase==='night',cl=G.clock%1440,h=Math.floor(cl/60),m=Math.floor(cl%60/10)*10;
    const goal=G.mode==='challenge'?` / ${G.rule.nights}`:'';
    $('dayTxt').textContent=`${MODES[G.mode].name.slice(0,2)} · `+(night?`第 ${G.day} 夜`:`第 ${G.day} 天`)+goal;
    $('clockTxt').textContent=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
    const ic=night?'moon':'sun';if($('phaseIc').dataset.ic!==ic){$('phaseIc').dataset.ic=ic;$('phaseIc').src=iconURL(ic);}
    if(night)$('phaseTxt').textContent=`剩余僵尸 ${G.world.zombies.length+G.spawnQ.length}`;
    else{const ml=Math.max(0,18*60-G.clock);$('phaseTxt').textContent=`${G.rain?'下雨 · ':''}距天黑 ${Math.floor(ml/60)}:${String(Math.floor(ml%60)).padStart(2,'0')}`;}
    $('dirTxt').textContent=(G.bloodMoon?'血月 · ':'')+`尸潮：${G.spawnDirs.map(d=>DIR_NAME[d]).join('')}`;
    for(const k of RES_KEYS){const el=$('res_'+k).querySelector('b'),bc=gCount(G.bag,k),v=String(Math.floor(G.res[k]))+(bc?'+'+bc:'');if(el.textContent!==v){el.textContent=v;el.title=bc?`仓库 ${Math.floor(G.res[k])} · 背包 ${bc}`:'';}}
    drawMinimap($('minimap'));
    const ob=$('objectives');let html='';
    if(G.mode==='story'){const Q=storyQuest();if(Q)html=`<h4>${icon('quest',24)} ${G.story.q>=L2_START?'第二关 · ':''}第 ${questNo()} 章 · ${esc(Q.title)}</h4>`+Q.goals.map(g=>{const d=g.c(),pr=g.p?g.p():'';return `<div class="${d?'done':''}">· ${esc(g.t)}${pr&&!d?` <small>${pr}</small>`:''}</div>`;}).join('');}
    else if(G.day<=3){const o=G.obj,items=[[`砍倒 3 棵树（${Math.min(3,o.trees)}/3）`,o.trees>=3],['建一座箭塔（B 键）',o.tower>=1],['进民房搜刮一次',o.search>=1],['招募一名幸存者',o.recruit>=1]];
      if(!items.every(i=>i[1]))html='<h4>新手目标</h4>'+items.map(i=>`<div class="${i[1]?'done':''}">· ${i[0]}</div>`).join('');}
    if(!html)ob.classList.add('hidden');else{ob.classList.remove('hidden');if(ob.innerHTML!==html)ob.innerHTML=html;}
    const tnow=performance.now(),L=$('log'),show=G.msgs.filter(m=>tnow-m.time<9000),key=show.map(m=>m.time).join(',');
    if(key!==this.logKey){this.logKey=key;L.innerHTML=show.map(m=>`<div class="${m.type}">${esc(m.t)}</div>`).join('');}
    [...L.children].forEach((d,i)=>{const m=show[i];if(m)d.style.opacity=tnow-m.time>7000?0:1;});
    if(this.buildMode){const hk=this.sel+'|'+this.cat+'|'+RES_KEYS.map(k=>G.res[k]).join(',');if(hk!==this.hotKey){this.hotKey=hk;document.querySelectorAll('.slot').forEach(el=>{const t=el.dataset.b;el.classList.toggle('sel',t===this.sel);el.classList.toggle('no',BLD[t]?!afford(costOf(t)):false);});}}
  },
  setBuild(on){if(on&&(P.fish||P.down))return;if(on&&scOf(P)!==G.world){this.toast('只能在室外建造');return;}this.buildMode=on;if(on)P.chan=null;$('hud').classList.toggle('building',on);this.buildBottom();},
  selectBuild(t){this.sel=t;this.hotKey='';},
  /* ---- 黎明 ---- */
  perkCards(opts,attr){return opts.map((p,i)=>`<div class="card" data-${attr}="${i}"><span class="rar" style="background:${RARITY[p.r].col}">${RARITY[p.r].name}</span><div class="nm">${esc(p.name)}</div><div class="ds">${esc(p.desc)}</div><div class="lv">已拥有 ${G.perks[p.id]||0}/${p.max}</div></div>`).join('');},
  openDawn(rep){const opts=rollPerks(3);this._perks=opts;
    this.open(`<h2>第 ${G.day} 天 · 黎明</h2><div class="report">${rep.map(r=>`<div>${esc(r)}</div>`).join('')}</div>${opts.length?`<h3>选择一项强化</h3><div class="cards">${this.perkCards(opts,'perk')}</div>`:`<div class="row-btns"><button class="btn" data-act="dawnok">继续</button></div>`}`,false);},
  afterDawn(){rollEvent();saveGame();this.banner(`第 ${G.day} 天`);msg(`新的一天。今晚尸潮从【${G.spawnDirs.map(d=>DIR_NAME[d]).join('、')}】来，早做准备。`);},
  openPerkPick(){const opts=rollPerks(3);this._perks2=opts;this.open(`<h2>神秘卷轴</h2><p>选择一项强化：</p><div class="cards">${this.perkCards(opts,'perk2')}</div>`,false);},
  /* ---- 剧情对话 ---- */
  openDialog(lines,title,onDone){if(!lines||!lines.length){if(onDone)onDone();return;}this._dlg={lines,i:0,title,onDone};this.renderDialog();},
  renderDialog(){const d=this._dlg,[who,txt]=d.lines[d.i],last=d.i>=d.lines.length-1;
    const img=who===ME?portrait(PLAYER_LOOK):who===DOC?portrait(DOCTOR_LOOK):sprURL(SPR.furn.radiopart[0]);
    this.open(`<div class="dtitle">${esc(d.title||'')}</div><div class="dlg"><img class="dp" src="${img}" alt=""><div><div class="who">${esc(who)}</div><div class="txt">${esc(txt)}</div></div></div><div class="row-btns"><button class="btn" data-act="dlgNext">${last?'好':'继续'}（空格）</button></div>`,false);},
  dlgNext(){const d=this._dlg;if(!d)return;d.i++;if(d.i>=d.lines.length){this._dlg=null;this.close();if(d.onDone)d.onDone();}else this.renderDialog();},
  /* ---- 人物 ---- */
  openRecruit(s){this._rec=s;const full=team().length>=capacity(),no=G.rule.noRecruit;
    this.open(`<h2>${s.special==='doctor'?'找到了林医生！':'遇到幸存者'}</h2><div class="recruit"><img src="${portrait(s.look)}" alt=""><div><div style="font-size:36px">${esc(s.name)}</div>
      <p>特长：<b>${TRAITS[s.trait].name}</b> —— ${TRAITS[s.trait].desc}</p><p>「${esc(s.quote)}」</p>
      <p class="note">每人每天吃 1 份食物，需要床位（现在 ${team().length}/${capacity()}，宿舍可以加床位）。新来的人也可能带着看不出来的感染。</p></div></div>
      <div class="row-btns"><button class="btn" data-act="recruit" ${full||no?'disabled':''}>${no?'挑战规则：不能招募':full?'床位不够，先建宿舍':'让 TA 加入营地'}</button><button class="btn" data-act="close">先不了</button></div>`);},
  survStatus(s){
    if(s.away)return `远征中，第 ${s.returnDay} 天早上回来`;if(s.inside)return '在小屋里睡觉';const out=[];
    if(s.wound)out.push('<span class="bad">有伤口，要去医院</span>');if(s.infKnown)out.push(`<span class="bad">已感染（${infStage(s)===1?'发病':'潜伏'}）</span>`);else if(infStage(s)===1)out.push('<span class="warn">咳嗽、脸色发青</span>');
    if(scOf(s)!==G.world)out.push('正在回营地');return out.join(' · ')||'状态良好';
  },
  openSurvivors(){
    const tm=team();
    const rows=tm.map(s=>{const jobs=Object.keys(JOBS).map(j=>{const why=s.job===j?null:jobBlock(s,j);return `<button class="btn sm ${s.job===j?'on':''}" data-job="${j}" data-sid="${s.id}" ${why?`disabled title="${esc(why)}"`:''}>${JOBS[j]}</button>`;}).join('');
      return `<div class="surv"><img class="pt" src="${portrait(s.look)}" alt=""><div><div class="nm">${esc(s.name)} <span class="tr">${TRAITS[s.trait].name}：${TRAITS[s.trait].desc}</span></div><div class="hpb"><i style="width:${Math.max(0,s.hp/s.maxHp*100)}%"></i></div><div class="st">${this.survStatus(s)}</div></div><div class="jobs">${jobs}${s.infKnown?`<button class="btn sm" data-expel="${s.id}">驱逐</button>`:''}</div></div>`;}).join('');
    const caps=Object.keys(JOB_BLD).map(j=>`${JOBS[j]} ${jobCount(j)}/${jobCap(j)}`).join(' · ');
    this.open(`<h2>幸存者（${tm.length}/${capacity()} 床位）</h2>
      <p class="note">伐木要伐木场，钓鱼要渔夫房，工匠要木工坊（${caps}）。种田、守卫、远征、休息不需要建筑。夜里除了守卫都会进小屋睡觉。</p>
      ${rows||'<p>还没有幸存者。去野外找头顶有「！」的人，或者进房子里碰碰运气。</p>'}<div class="row-btns"><button class="btn" data-act="close">关闭</button></div>`);
  },
  openMerchant(){
    const m=G.merchant;if(!m)return;
    const rows=m.offers.map((o,i)=>{const get=o.get.perk?'一项随机强化（三选一）':resHTML(o.get),can=o.left>0&&afford(o.give);
      return `<div class="trade"><div>${resHTML(o.give)} → ${get}<div class="note">剩 ${o.left} 次</div></div><button class="btn sm" data-buy="${i}" ${can?'':'disabled'}>交换</button></div>`;}).join('');
    this.open(`<h2>流浪商人</h2><p>「末世里，东西换东西才公平。天黑我就走。」</p>${rows}<div class="row-btns"><button class="btn" data-act="close">离开</button></div>`);
  },
  openSleep(){this.open(`<h2>床</h2><p>天还没黑。要直接睡到傍晚吗？</p><p class="note">已浇水的作物照常生长，干活的幸存者也会照常干活。</p><div class="row-btns"><button class="btn" data-act="sleep">睡到傍晚</button><button class="btn" data-act="close">再忙一会</button></div>`);},
  /* ---- 建筑面板 ---- */
  openBuilding(o){
    this._bld=o;const b=BLD[o.type],hp=`<div class="note">生命 ${Math.ceil(o.hp)}/${o.maxHp}</div>`;
    if(o.type==='workshop'){
      const w=team().filter(s=>s.job==='craft').map(s=>s.name).join('、')||'无（在幸存者面板把人安排成「工匠」，会自动把木材加工成木板）';
      const rows=RECIPES.map(r=>{const owned=(r.weapon&&(G.weapon===r.weapon||WEAPONS[G.weapon].dmg>WEAPONS[r.weapon].dmg))||(r.ranged&&G.ranged===r.ranged)||(r.bag&&(G.bag.lv>=r.bag||G.bag.lv<r.bag-1));const can=afford(r.need)&&!owned;
        return `<div class="trade"><div><b>${r.name}</b> <span class="note">${r.desc}</span><div>${resHTML(r.need)}</div></div><div>${owned?'<span class="note">已拥有</span>':`<button class="btn sm" data-craft="${r.id}" ${can?'':'disabled'}>制作</button>${r.multi?` <button class="btn sm" data-craft5="${r.id}" ${afford(Object.fromEntries(Object.entries(r.need).map(([k,v])=>[k,v*5])))?'':'disabled'}>×5</button>`:''}`}</div></div>`;}).join('');
      this.open(`<h2>木工坊</h2>${hp}<p>工匠：${esc(w)}</p>${rows}<div class="row-btns"><button class="btn" data-act="close">关闭</button></div>`);return;
    }
    if(o.type==='hospital'){
      const checked=G.lastCheck===G.day,tm=team().filter(s=>!s.away);
      const sick=tm.filter(s=>s.infKnown),hurt=[...(P.wound?[P]:[]),...tm.filter(s=>s.wound&&!s.inside)];
      const doctor=tm.some(s=>s.trait==='medic');
      this.open(`<h2>医院</h2>${hp}<p>药品：${icon('med',24)} ${G.res.med} ${doctor?'· 有医生协助，病人不那么疼':''}</p>
        <h3>感染检查</h3><p class="note">被抓伤、远征回来、新来的人都可能悄悄感染，潜伏期看不出来。每天可以检查一次，上次检查：${G.lastCheck?`第 ${G.lastCheck} 天`:'从没查过'}。</p>
        <div class="row-btns" style="justify-content:flex-start"><button class="btn" data-act="check" ${checked||!tm.length?'disabled':''}>${checked?'今天已检查':'给大家做检查'}</button></div>
        ${sick.length?sick.map(s=>`<div class="trade"><div>${icon('virus',24)} <b>${esc(s.name)}</b> 已感染（${infStage(s)===1?'发病中，时间不多了':'潜伏期'}）</div><div><button class="btn sm" data-cure="${s.id}" ${G.res.med>=3?'':'disabled'}>打抗病毒针（3 药品）</button> <button class="btn sm" data-expel="${s.id}">驱逐</button></div></div>`).join(''):''}
        <h3>处理伤口</h3>${hurt.length?hurt.map(pt=>`<div class="trade"><div>${pt===P?'你自己':esc(pt.name)}：碎片 ${pt.wound.shards} · 需要消毒 · 缝 ${pt.wound.stitch} 针</div><button class="btn sm" data-treat="${pt===P?'me':pt.id}" ${G.res.med>=1?'':'disabled'}>开始治疗（1 药品）</button></div>`).join(''):'<p class="note">现在没有伤员。</p>'}
        <div class="row-btns"><button class="btn" data-act="close">关闭</button></div>`);return;
    }
    if(o.type==='lumber'||o.type==='fishery'){const job=b.job,ws=team().filter(s=>s.job===job).map(s=>s.name).join('、')||'无';
      this.open(`<h2>${b.name}</h2>${hp}<p>${b.desc}</p><p>${JOBS[job]}的人：${esc(ws)}（全营 ${jobCount(job)}/${jobCap(job)}）</p><p class="note">在幸存者面板（Tab）里把人安排成「${JOBS[job]}」。${o.type==='lumber'?'伐木工会砍伐木场 13 格内的树和石头，扛回来入库。':'渔夫会在渔夫房附近的水边钓鱼，鱼直接变成食物。'}</p><div class="row-btns"><button class="btn" data-act="surv">安排人手</button><button class="btn" data-act="close">关闭</button></div>`);return;}
    if(o.type==='dorm'){this.open(`<h2>宿舍</h2>${hp}<p>每座宿舍多住 4 人。现在床位：${team().length}/${capacity()}。</p><div class="row-btns"><button class="btn" data-act="close">关闭</button></div>`);return;}
    if(o.type==='radio'){const t=G.mode==='story'?(G.story.signalDay?`信号已经发出（第 ${G.story.signalDay} 天）。救援直升机在路上，坚持住！`:'信号塔已建成。'):'信号塔每天黎明会引来一个空投箱。';
      this.open(`<h2>信号塔</h2>${hp}<p>${t}</p><div class="row-btns"><button class="btn" data-act="close">关闭</button></div>`);return;}
  },
  openTreat(pt){
    if(G.res.med<1){this.toast('需要 1 份药品');return;}if(!pt.wound)return;G.res.med--;
    const doctor=team().some(s=>s.trait==='medic'&&!s.away);
    this.open(`<h2>治疗：${esc(nameOf(pt))}</h2><div id="trHint" class="trhint"></div><canvas id="trC" class="trc"></canvas><div class="note">疼痛条满了病人会疼晕，动作要轻、要稳。${doctor?'有医生在旁边协助。':''}</div>`,false);
    this._tr={T:Treatment($('trC'),pt,{doctor}),pt};
  },
  treatTick(dt){
    const tr=this._tr;if(!tr)return;tr.T.update(dt);tr.T.draw();const h=$('trHint');if(h)h.textContent=tr.T.hint();
    const S=tr.T.S;if((S.done||S.failed)&&S.endT<=0){const ok=S.done,pt=tr.pt;tr.T.destroy();this._tr=null;treatDone(pt,ok);if(!ok)msg('治疗失败了……再准备一份药品重试。','warn');this.close();const hsp=bldsOf('hospital')[0];if(hsp)this.openBuilding(hsp);}
  },
  openPause(){
    const night=G.phase==='night',inside=scOf(P)!==G.world;
    this.open(`<h2>菜单</h2><div class="kv"><span>模式</span><span>${MODES[G.mode].name}${G.mode==='challenge'?' · '+CHALLENGES.find(c=>c.id===G.chal).name:''}</span><span>难度</span><span>${G.D.name}</span><span>已击杀</span><span>${G.stats.kills}</span><span>钓到的鱼</span><span>${G.stats.fish}</span><span>建造</span><span>${G.stats.built}</span><span>治疗</span><span>${G.stats.treated}</span></div>
      <div class="row-btns" style="flex-direction:column;align-items:center"><button class="btn" data-act="close">继续游戏</button>
      <button class="btn" data-act="save" ${night?'disabled':''}>${night?'夜里不能存档':'保存游戏'}</button>
      <button class="btn" data-act="music">音乐：${AU.musOn?'开':'关'}</button><button class="btn" data-act="sound">音效：${AU.sfxOn?'开':'关'}</button>
      <button class="btn" data-act="voice">剧情语音：${VO.on?'开':'关'}${VO.on&&!VO.ok?'（没找到中文语音包）':''}</button><button class="btn" data-act="autotool">自动换工具：${G.autoTool!==false?'开':'关'}</button>
      <button class="btn" data-act="help">玩法说明</button><button class="btn" data-act="totitle">${night?'返回标题（本夜不保存）':'保存并返回标题'}</button></div>`);
  },
  helpHTML(){
    return `<h2>玩法说明</h2><div class="help">
      <div><b>目标</b>：剧情模式分两关：第一关修好收音机、建起信号塔呼叫救援；第二关救出机长、修好坠毁的直升机离开。挑战模式撑过指定夜数；自由模式没有终点。小屋被拆就失败，你倒下只会在小屋醒来。</div>
      <div><b>白天</b>：砍树、挖石、摘浆果、种田、钓鱼。民房、超市、诊所都能<b>走进室内</b>，翻家具找物资，小心屋里的僵尸。</div>
      <div><b>工具栏</b>：底部 10 格，数字键 1-0 或滚轮切换。打开「自动换工具」时，点树自动换斧头、点石头换镐子；关掉就得自己换。锄头能把草地开成耕地，药品和食物选中后左键就用。</div>
      <div><b>背包</b>：在营地外捡到的东西都进背包（I 键查看），背包会满，装不下的会掉在地上。回到营地或进小屋自动卸货。木工坊能做更大的背包。</div>
      <div><b>搜刮</b>：打开柜子后按住左键来回擦，拨开杂物才看得到东西；看到闪光的碎玻璃先点掉，擦太快会划伤手。把东西拖进背包，右键/R 旋转，F 全部拿走。搜的时候游戏不暂停，僵尸会过来。</div>
      <div><b>尸体与保险柜</b>：打死的僵尸可以搜，但有的会装死。保险柜要撬锁：移动鼠标找角度，按住左键转锁芯，转不动还硬拧发卡会断（耗废料）。</div>
      <div><b>夜晚</b>：18 点尸潮来袭，方向早上就会告诉你（屏幕边缘红箭头）。天亮时剩下的僵尸会被阳光烧掉。自爆者死的时候会炸开，别贴着它打。</div>
      <div><b>建造</b>：按 B，分三类。伐木场、渔夫房、木工坊、医院、宿舍是多格建筑，屋顶会遮住上面的格子（黄框），那里不能有别的建筑，所以不会叠在一起。</div>
      <div><b>幸存者</b>：Tab 分配工作。伐木要伐木场，钓鱼要渔夫房，工匠要木工坊。人数受床位限制，建宿舍加床位。</div>
      <div><b>感染</b>：被抓伤的人可能悄悄感染：先潜伏看不出来，然后咳嗽发青，最后尸变。定期去医院检查，查出来打针（3 药品）或者驱逐。</div>
      <div><b>伤口</b>：受伤的人血回不满、干活变慢、拖久了会恶化。去医院治疗（1 药品）：拔碎片 → 消毒 → 缝合，动作太猛病人会疼晕。</div>
      <div><b>木工坊</b>：木材加工成木板，打造砍刀、消防斧、弩，还能做急救包。</div>
      <div><b>钓鱼</b>：点击水面抛竿，看到「！」马上点击，按住左键/空格让绿条罩住鱼。</div>
      <div><b>操作</b>：WASD 移动 · 左键 用工具/攻击 · 右键或 F 射击（耗石头） · E/空格 面前互动 · 1-0/滚轮 换工具 · I 背包 · B 建造 · Q 换建造分类 · Tab 幸存者 · N 显示名字 · M 音乐 · Esc 菜单（剧情语音、自动换工具开关在这里） · F11 全屏 · 过场动画：空格下一句，Esc 跳过</div>
      </div><div class="row-btns"><button class="btn" data-act="${this.mode==='play'?'pause':'close'}">返回</button></div>`;
  },
  openEnd(win,n){
    const s=G.stats,title=win?(G.mode==='story'?'第二关通关！':'挑战成功！'):'营地失守';
    const body=win?(G.mode==='story'?`你开着修好的直升机，带着 ${team().length} 名幸存者飞离了农场。下一站：省城。`:`你在「${CHALLENGES.find(c=>c.id===G.chal).name}」中撑过了 ${n} 个夜晚。`):`小屋被尸潮攻破。你坚持了 ${n} 个夜晚。`;
    this.open(`<h2>${title}</h2><p>${body}</p><div class="kv"><span>模式</span><span>${MODES[G.mode].name}</span><span>难度</span><span>${G.D.name}</span><span>击杀僵尸</span><span>${s.kills}</span><span>招募幸存者</span><span>${s.recruited}</span><span>建造</span><span>${s.built}</span><span>治疗 / 治愈感染</span><span>${s.treated} / ${s.cured}</span><span>钓到的鱼</span><span>${s.fish}</span><span>搜刮</span><span>${s.searched}</span>${G.mode==='story'?`<span>找到的纸条</span><span>${(G.notesFound||[]).length}</span>`:''}</div>
      <div class="row-btns">${win&&G.mode!=='story'?'<button class="btn" data-act="endless">继续玩下去</button>':''}<button class="btn" data-act="again">再来一局</button><button class="btn" data-act="totitle2">返回标题</button></div>`,false);
  },
  /* ---- 标题 ---- */
  showTitle(){
    this.mode='title';this.close();this.buildMode=false;cineAbort();closeLoot(true);$('hud').classList.add('hidden');$('title').classList.remove('hidden');
    newGame('normal','free',null,true);decorateDemo();this._snap=true;
    const info=saveInfo();
    $('titleBtns').innerHTML=(info?`<button class="btn" data-act="continue">继续游戏（${info.mode} · 第 ${info.day} 天）</button>`:'')+
      `<button class="btn" data-act="mStory">剧情模式</button><button class="btn" data-act="mFree">自由模式</button><button class="btn" data-act="mChal">挑战模式</button><button class="btn" data-act="help">玩法说明</button><button class="btn" data-act="quit">退出游戏</button>`;
    $('bestTxt').textContent='';$('verTxt').textContent='版本 '+(window.GAME_VERSION||'dev')+' · 字体 Fusion Pixel（OFL）';
  },
  openLevels(){
    let c1=false;try{c1=localStorage.getItem('mrnc_l1_clear')==='1';}catch(e){}
    this.open(`<h2>剧情模式</h2><p>${MODES.story.desc}</p><div class="cards c2">
      <div class="card" data-level="1"><div class="nm">第一关 · 余烬</div><div class="ds">从泄漏事故讲起。修好收音机，救出林医生，建起信号塔，等待救援。</div><div class="lv">约 8~10 天</div></div>
      <div class="card ${c1?'':'locked'}" data-level="${c1?2:0}"><div class="nm">第二关 · 坠落</div><div class="ds">救援直升机坠毁在林子里。救出机长、找燃油、修好直升机，离开这里。</div><div class="lv">${c1?'带着现成的营地开始':'通关第一关后解锁'}</div></div></div>
      <div class="row-btns"><button class="btn" data-act="close">返回</button></div>`);
  },
  openNote(id){
    const n=NOTES[id];if(!n)return;
    this.open(`<div class="paper"><h2>${esc(n.title)}</h2><div class="ptxt">${esc(n.text)}</div></div><div class="row-btns"><button class="btn" data-act="close">收起</button></div>`);sfx('rummage');
  },
  openDiff(mode){
    this._mode=mode;
    this.open(`<h2>${MODES[mode].name}</h2><p>${MODES[mode].desc}</p><h3>选择难度</h3><div class="cards">
      <div class="card" data-diff="easy"><div class="nm">休闲</div><div class="ds">僵尸更少更弱，资源更多。</div></div>
      <div class="card" data-diff="normal"><div class="nm">普通</div><div class="ds">推荐。白天抓紧时间，夜里认真布防。</div></div>
      <div class="card" data-diff="hard"><div class="nm">噩梦</div><div class="ds">尸潮更多更硬，资源更紧。</div></div></div>
      ${hasSave()?'<p class="note" style="color:#c8402f;text-align:center">开始新游戏会覆盖现有存档。</p>':''}<div class="row-btns"><button class="btn" data-act="close">返回</button></div>`);
  },
  openChallenges(){
    const best=id=>{try{return +(localStorage.getItem('mrnc_best_c_'+id)||0);}catch(e){return 0;}};
    this.open(`<h2>挑战模式</h2><p>${MODES.challenge.desc}</p><div class="cards c2">${CHALLENGES.map(c=>`<div class="card" data-chal="${c.id}"><div class="nm">${c.name}</div><div class="ds">${c.desc}</div><div class="lv">${best(c.id)>=c.nights?'已通关':best(c.id)?`最好：${best(c.id)} 夜`:'未挑战'}</div></div>`).join('')}</div>
      ${hasSave()?'<p class="note" style="color:#c8402f;text-align:center">开始新游戏会覆盖现有存档。</p>':''}<div class="row-btns"><button class="btn" data-act="close">返回</button></div>`);
  },
  startGame(mode,diff,chal,load){
    this.close();
    if(load){if(!loadGame()){this.toast('存档读取失败');return;}}else{clearSave();newGame(diff,mode,chal,false,mode==='story'?(this._level||1):undefined);}
    closeLoot(true);if(CINE.on)cineEnd(true);
    this.mode='play';$('title').classList.add('hidden');$('hud').classList.remove('hidden');this.buildMode=false;$('hud').classList.remove('building');this.initHUD();this._snap=true;
    if(load){this.banner(`第 ${G.day} 天`);msg('读取存档成功。','good');}
    else{if(mode!=='story')this.banner(MODES[mode].name);
      if(mode==='challenge')msg(`挑战：${CHALLENGES.find(c=>c.id===chal).desc}`,'warn');
      msg('左键点树砍树、点石头挖矿、点水面钓鱼、点房子进屋。按 B 打开建造。');}
  },
};
function decorateDemo(){
  const W=G.world,put=(t,x,y)=>{const b=BLD[t],w=b.w||1,h=b.h||1;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=W.at(x+i,y+j);if(o)W.remove(o);}W.place({kind:'bld',type:t,x,y,w,h,hp:100,maxHp:100,cd:0,ang:-.8});};
  for(let x=CX-4;x<=CX+4;x++)if(x!==CX)put('wall_wood',x,CY-5);put('gate',CX,CY-5);
  put('tower_arrow',CX-5,CY-5);put('tower_ballista',CX+5,CY-5);put('lumber',CX+3,CY+2);put('torch',CX+2,CY+1);
  for(const o of W.objects)if(o.kind==='plot')o.crop={g:Math.random()};
  for(let i=0;i<3;i++){const s=makeSurvivor((CX-2+i*2)*TS+8,(CY+2)*TS+8,true);s.dir=i%4;G.survivors.push(s);}
  W.zombies.push(makeZombie('walker',(CX+2)*TS,(CY-9)*TS,'wander'),makeZombie('brute',(CX-3)*TS,(CY-10)*TS,'wander'));
  G.clock=17.5*60;W.computeFlow();
}
function skipToDusk(){
  const skip=17.95*60-G.clock;if(skip<=0)return;const frac=skip/720,tm=team().filter(s=>!s.away&&!s.inside);
  if(tm.some(s=>s.job==='farm'))for(const o of G.world.objects)if(o.kind==='plot'&&o.crop)o.watered=true;
  for(const o of G.world.objects)if(o.kind==='plot'&&o.crop&&o.watered)o.crop.g=Math.min(1,o.crop.g+frac/1.25*G.mods.crop*(G.rule.crop||1));
  let wood=0,stone=0,food=0,plank=0;
  for(const s of tm){const e=eff(s);if(s.job==='lumber'){wood+=Math.round(frac*14*e);stone+=Math.round(frac*5*e);}if(s.job==='fish')food+=Math.round(frac*9*e*(s.trait==='angler'?2:1));if(s.job==='craft'){const n=Math.min(Math.floor(G.res.wood/2),Math.round(frac*20*e));plank+=n;G.res.wood-=n*2;}}
  if(wood||stone||food||plank){give({wood,stone,food,plank},undefined,undefined,true);msg(`大家干了一下午活：${fmtRes({wood,stone,food,plank})}。`,'good');}
  if(scOf(P)!==G.world)exitInterior();const d=doorPos();P.x=d.x;P.y=d.y;P.fish=null;P.chan=null;G.clock=17.95*60;UI._snap=true;
  msg(`天快黑了！今晚尸潮从【${G.spawnDirs.map(d=>DIR_NAME[d]).join('、')}】来袭！`,'warn');sfx('alarm');
}

/* ---- 事件绑定 ---- */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-hb],[data-level],[data-take],[data-act],[data-perk],[data-perk2],[data-job],[data-buy],[data-diff],[data-b],[data-cat],[data-chal],[data-craft],[data-craft5],[data-cure],[data-expel],[data-treat]');if(!t)return;
  auInit();auResume();sfx('click');const ds=t.dataset;
  if(ds.b){UI.selectBuild(ds.b);return;}
  if(ds.hb!==undefined){setHB(+ds.hb);return;}
  if(ds.level!==undefined){if(ds.level==='0'){UI.toast('先通关第一关');return;}UI._level=+ds.level;UI.openDiff('story');return;}
  if(ds.take){stashTake(ds.take);return;}
  if(ds.cat!==undefined){UI.cat=+ds.cat;UI.sel=BUILD_CATS[UI.cat].items[0];UI.buildBottom();return;}
  if(ds.diff){UI.startGame(UI._mode,ds.diff,null,false);return;}
  if(ds.chal){UI.startGame('challenge','normal',ds.chal,false);return;}
  if(ds.perk!==undefined){const p=UI._perks[+ds.perk];UI.close();takePerk(p);UI.afterDawn();return;}
  if(ds.perk2!==undefined){const p=UI._perks2[+ds.perk2];UI.close();takePerk(p);msg(`获得强化：${p.name}`,'good');return;}
  if(ds.job){const s=G.survivors.find(x=>x.id===+ds.sid);if(s){const err=setJob(s,ds.job);if(err)UI.toast(err);}UI.openSurvivors();return;}
  if(ds.buy!==undefined){const o=G.merchant.offers[+ds.buy];if(o.left>0&&afford(o.give)){pay(o.give);o.left--;sfx('coin');if(o.get.perk){UI.openPerkPick();return;}give(o.get);}UI.openMerchant();return;}
  if(ds.craft||ds.craft5){const err=craft(ds.craft||ds.craft5,ds.craft5?5:1);if(err)UI.toast(err);UI.buildBottom();UI.openBuilding(UI._bld);return;}
  if(ds.cure){const s=G.survivors.find(x=>x.id===+ds.cure);if(s){const err=cureInfection(s);if(err)UI.toast(err);}UI.openBuilding(UI._bld);return;}
  if(ds.expel){const s=G.survivors.find(x=>x.id===+ds.expel);if(s)expel(s);if(UI._bld&&UI._bld.type==='hospital'&&$('modalBox').textContent.includes('医院'))UI.openBuilding(UI._bld);else UI.openSurvivors();return;}
  if(ds.treat){const pt=ds.treat==='me'?P:G.survivors.find(x=>x.id===+ds.treat);if(pt)UI.openTreat(pt);return;}
  switch(ds.act){
    case 'close':UI.close();break;
    case 'build':UI.setBuild(!UI.buildMode);break;
    case 'surv':UI.openSurvivors();break;
    case 'pause':UI.openPause();break;
    case 'dawnok':UI.close();UI.afterDawn();break;
    case 'dlgNext':UI.dlgNext();break;
    case 'recruit':{const s=UI._rec,err=recruit(s);if(err){UI.toast(err);break;}UI.close();msg(`${s.name} 加入了营地！按 Tab 给 TA 安排工作。`,'good');sfx('perk');break;}
    case 'check':{const r=infectionCheck();if(r.err)UI.toast(r.err);else msg(r.found.length?`检查结果：${r.found.map(s=>s.name).join('、')} 已经感染！`:'检查结果：大家都很健康。',r.found.length?'bad':'good');UI.openBuilding(UI._bld);break;}
    case 'sleep':UI.close();skipToDusk();break;
    case 'save':{UI.close();const ok=saveGame();msg(ok?'游戏已保存。':'保存失败。',ok?'good':'bad');break;}
    case 'music':AU.musOn=!AU.musOn;UI.openPause();break;
    case 'sound':AU.sfxOn=!AU.sfxOn;UI.openPause();break;
    case 'help':UI.open(UI.helpHTML());break;
    case 'totitle':if(G.phase==='day')saveGame();UI.showTitle();break;
    case 'totitle2':UI.showTitle();break;
    case 'again':UI.startGame(G.mode,G.diff,G.chal,false);break;
    case 'endless':G.over=false;G.endless=true;UI.close();UI.openDawn(['你选择留下继续战斗。尸潮会越来越凶。']);break;
    case 'continue':UI.startGame(null,null,null,true);break;
    case 'mStory':UI.openLevels();break;
    case 'voice':VO.on=!VO.on;if(!VO.on)VO.stop();try{localStorage.setItem('mrnc_vo',VO.on?'1':'0');}catch(er){}UI.openPause();break;
    case 'autotool':G.autoTool=G.autoTool===false;UI.openPause();break;
    case 'bag':openBagView();break;
    case 'ltAll':ltTakeAll();break;
    case 'ltPack':{const left=gRepack(G.bag);if(left.length){dropPile(P.x,P.y+6,left);UI.toast('有几样放不下，丢在了地上');}else sfx('zip');break;}
    case 'stashAll':bagUnload('cabin');if(UI.loot&&UI.loot.mode==='stash')ltStashList();break;
    case 'ltClose':closeLoot();break;case 'mFree':UI.openDiff('free');break;case 'mChal':UI.openChallenges();break;
    case 'quit':try{window.close();}catch(er){}UI.toast('请直接关闭窗口');break;
  }
});
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k==='tab'||k===' '||k.startsWith('arrow'))e.preventDefault();
  auInit();auResume();
  if(k==='f11'){e.preventDefault();try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();}catch(er){}return;}
  if(CINE.on&&UI.mode==='play'){e.preventDefault();if(e.repeat)return;if(k===' '||k==='enter')cineClick();else if(k==='escape')cineEnd(true);return;}
  if(UI.modal){if(UI._dlg&&(k===' '||k==='enter')){UI.dlgNext();return;}if(k==='escape'&&UI.modal.closable)UI.close();return;}
  if(UI.mode!=='play'||!G||G.demo)return;
  if(UI.loot&&!e.repeat){
    if(k==='r'){ltRotate();return;}if(k==='f'){ltTakeAll();return;}
    if(k==='e'||k==='escape'||k==='i'){closeLoot();return;}
  }
  if(e.repeat&&['b','tab','escape','e','q'].includes(k))return;
  K[k]=true;
  if(k==='escape'){if(UI.buildMode)UI.setBuild(false);else UI.openPause();return;}
  if(k==='b'){UI.setBuild(!UI.buildMode);return;}
  if(k==='tab'){UI.openSurvivors();return;}
  if(k==='h'){UI.open(UI.helpHTML());return;}
  if(k==='m'){AU.musOn=!AU.musOn;UI.toast(AU.musOn?'音乐：开':'音乐：关');return;}
  if(k==='n'){UI.showNames=!UI.showNames;return;}
  if(UI.buildMode&&k==='q'){UI.cat=(UI.cat+1)%BUILD_CATS.length;UI.sel=BUILD_CATS[UI.cat].items[0];UI.buildBottom();return;}
  if(UI.buildMode&&/^[0-9]$/.test(k)){const items=BUILD_CATS[UI.cat].items,i=(+k+9)%10;if(items[i])UI.selectBuild(items[i]);return;}
  if(k===' '&&P.fish&&P.fish.ph!=='game'){K[' ']=false;fishClick();return;}
  if(k==='e'){if(P.fish&&P.fish.ph!=='game'){fishClick();return;}if(!UI.buildMode)tryAction(false);return;}
  if(k==='i'&&!UI.buildMode){openBagView();return;}
  if(!UI.buildMode&&/^[0-9]$/.test(k)){setHB((+k+9)%10);return;}
  if(k==='f'&&!UI.buildMode)shootSling();
});
window.addEventListener('keyup',e=>{K[e.key.toLowerCase()]=false;});
window.addEventListener('blur',()=>{for(const k in K)K[k]=false;M.down=M.rdown=M.paint=false;});
window.addEventListener('mousemove',e=>{M.x=e.clientX;M.y=e.clientY;});
cv.addEventListener('mousedown',e=>{
  auInit();auResume();if(UI.mode!=='play'||!G||G.demo)return;
  if(CINE.on){if(e.button===0)cineClick();return;}
  if(UI.modal)return;
  if(e.button===0){if(UI.buildMode){M.paint=true;M.lastT=-1;paintBuild(true);return;}if(P.fish&&P.fish.ph!=='game'){fishClick();return;}M.down=true;}
  else if(e.button===2){if(UI.buildMode){UI.setBuild(false);return;}M.rdown=true;}
});
window.addEventListener('mouseup',e=>{if(e.button===0){M.down=false;M.paint=false;}if(e.button===2)M.rdown=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(UI.mode==='play'&&G&&!G.demo&&!UI.buildMode&&!UI.modal&&!CINE.on){setHB(((G.hb||0)+(e.deltaY>0?1:-1)+10)%10);return;}if(!UI.buildMode)return;const items=BUILD_CATS[UI.cat].items,i=items.indexOf(UI.sel),n=items.length;UI.selectBuild(items[(i+(e.deltaY>0?1:-1)+n)%n]);},{passive:true});
const PAINTABLE=new Set(['wall_wood','wall_plank','wall_stone','spikes','wire','plot','torch','repair','remove']);
function paintBuild(first){
  const tx=Math.floor(M.wx/TS),ty=Math.floor(M.wy/TS),key=ty*MW+tx;
  if(!first&&(key===M.lastT||!PAINTABLE.has(UI.sel)))return;M.lastT=key;
  const sel=UI.sel;let err;
  if(sel==='repair')err=repairObj(G.world.at(tx,ty));else if(sel==='remove')err=removeObj(G.world.at(tx,ty));else err=placeBuilding(sel,tx,ty);
  if(err&&first)UI.toast(err);
}
window.addEventListener('resize',()=>resize());

/* ---- 主循环 ---- */
function updateCamera(dt){
  const sc=viewScene();let tx,ty;
  const cc=CINE.on?cineCam():null;
  if(G.demo){const t=G.time*.05;tx=(CX+.5+Math.cos(t)*6)*TS;ty=(CY-1+Math.sin(t*1.3)*3)*TS;}else if(cc){tx=cc.x;ty=cc.y;}else{tx=P.x;ty=P.y-8;}
  if(UI._snap){camX=tx;camY=ty;UI._snap=false;}
  const ck=cc?CINE.camK:7;camX+=(tx-camX)*Math.min(1,dt*ck);camY+=(ty-camY)*Math.min(1,dt*ck);
  const hw=W/Z/2,hh=H/Z/2,SW=sc.w*TS,SH=sc.h*TS;
  camX=SW>hw*2?Math.max(hw,Math.min(SW-hw,camX)):SW/2;camY=SH>hh*2?Math.max(hh,Math.min(SH-hh,camY)):SH/2;
}
let lastT=performance.now();
function loop(t){
  const dt=Math.min(.05,(t-lastT)/1000);lastT=t;
  try{
    if(G){
      if(!G.demo&&(CINE.on||CINE.bars>.01||CINE.fade>0))cineTick(dt);
      if(G.demo)update(dt);else if(UI.mode==='play'&&!UI.modal)update(dt);
      updateCamera(dt);M.wx=(M.x*DPR-W/2)/Z+camX;M.wy=(M.y*DPR-H/2)/Z+camY;
      if(UI.mode==='play'&&!UI.modal&&UI.buildMode&&M.paint)paintBuild(false);
      if(UI.hurtFlash>0)UI.hurtFlash=Math.max(0,UI.hurtFlash-dt);
      if(UI.mode==='play'&&!G.demo){const sc=scOf(P);AU.indoor=!!sc.isInt;ambTick(dt,{indoor:AU.indoor,night:G.phase==='night'||G.clock>19*60,rain:G.rain&&G.phase==='day'});}else AU.indoor=false;
    }
    render(dt);
    if(UI.mode==='play')UI.tick(dt);
    if(UI._tr)UI.treatTick(dt);
    if(UI.loot){if(UI.mode!=='play'||!G||G.demo)closeLoot(true);else ltTick(dt);}
    musicPump();
  }catch(err){console.error(err);}
  requestAnimationFrame(loop);
}
function boot(){try{if(localStorage.getItem('mrnc_vo')==='0')VO.on=false;}catch(e){}VO.init();buildSprites();resize();UI.showTitle();requestAnimationFrame(loop);if(document.fonts&&document.fonts.load)document.fonts.load('12px Fusion').catch(()=>{});}
boot();

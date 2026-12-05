'use strict';
/* 末日农场 · 过场动画引擎、中文语音、过场脚本 */

/* ================= 中文语音（系统自带的中文语音包，没有就用像素“哔哔”声） ================= */
const SPEAKER={
  '你':{v:['Kangkang','Yunxi','Yunjian','Yunyang','Zhiwei'],pitch:1.05,rate:1.12,col:'#ffe0a0',blip:190},
  '林医生':{v:['Huihui','Xiaoxiao','Xiaoyi','Yaoyao'],pitch:1.12,rate:1.1,col:'#a8e0ff',blip:330},
  '收音机':{v:['Kangkang','Yunyang','Yunjian'],pitch:.78,rate:1.2,col:'#c8e8a0',radio:true,blip:150},
  '收音机F':{name:'收音机',v:['Yaoyao','Huihui','Xiaoxiao'],pitch:.9,rate:1.15,col:'#c8e8a0',radio:true,blip:300},
  '旁白':{v:['Yaoyao','Xiaoxiao','Huihui'],pitch:.95,rate:1.0,col:'#f0e8d8',blip:260},
  '陈机长':{v:['Kangkang','Yunjian','Yunyang'],pitch:.75,rate:1.02,col:'#e8c890',blip:140},
  '司机':{v:['Kangkang','Yunyang'],pitch:.62,rate:.92,col:'#c8d8c8',blip:120},
};
const spkName=w=>(SPEAKER[w]&&SPEAKER[w].name)||w;
const VO={on:true,list:[],ok:false,tok:0,blipT:null,
  init(){
    if(!('speechSynthesis' in window))return;
    const ld=()=>{try{const v=speechSynthesis.getVoices();this.list=v.filter(x=>/^zh/i.test(x.lang)||/Chinese|中文|普通话/i.test(x.name));this.ok=this.list.length>0;}catch(e){}};
    ld();try{speechSynthesis.addEventListener('voiceschanged',ld);}catch(e){speechSynthesis.onvoiceschanged=ld;}
  },
  voiceFor(sp){for(const p of sp.v||[]){const v=this.list.find(x=>x.name.includes(p));if(v)return v;}return this.list[0]||null;},
  clean(t){return t.replace(/（[^）]*）/g,'').replace(/[—]+/g,'，').replace(/…+/g,'，').replace(/[「」“”]/g,'').replace(/^[，\s]+/,'').trim();},
  stop(){this.tok++;clearInterval(this.blipT);this.blipT=null;try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}},
  say(who,text,done){
    this.stop();const tok=this.tok,sp=SPEAKER[who]||SPEAKER['旁白'],fin=()=>{if(tok===this.tok){this.tok++;clearInterval(this.blipT);if(done)done();}};
    const t=this.clean(text);
    if(sp.radio&&AU.sfxOn)sfx('static');
    if(!this.on||!AU.sfxOn||!t){setTimeout(fin,Math.max(900,text.length*110));return;}
    if(this.ok){
      try{
        const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';const v=this.voiceFor(sp);if(v)u.voice=v;u.pitch=sp.pitch;u.rate=sp.rate;u.volume=.95;
        u.onend=fin;u.onerror=fin;setTimeout(()=>{if(tok===this.tok)speechSynthesis.speak(u);},60);
        setTimeout(fin,4000+t.length*380);return;
      }catch(e){}
    }
    // 没有中文语音包：像素风“说话声”
    let i=0;this.blipT=setInterval(()=>{if(tok!==this.tok){clearInterval(this.blipT);return;}if(i>=t.length){fin();return;}
      if(!/[，。！？、]/.test(t[i]))tone(sp.blip*(1+((t.charCodeAt(i)%7)-3)*.04),.05,'square',.05);i++;},68);
  },
};

/* ================= 过场引擎 ================= */
const CINE={on:false,gen:null,w:null,actors:[],cam:null,follow:null,camK:3,sub:null,bars:0,fade:0,fadeTo:0,fadeSp:1.4,card:null,dark:0,rain:false,endFn:null,label:null,t:0,name:''};
const say=(w,t)=>({say:[w,t]}),wait=t=>({t}),until=(f,max)=>({until:f,max:max||30}),card=(a,b,T)=>({card:[a,b,T]});
function cinePlay(name,fn,endFn){
  if(CINE.on)cineEnd(true);
  if(UI.modal)UI.close();closeLoot(true);if(UI.buildMode)UI.setBuild(false);
  P.fish=null;P.chan=null;M.down=M.rdown=false;for(const k in K)K[k]=false;
  Object.assign(CINE,{on:true,hideWorld:false,name,gen:fn(),w:{t:0},actors:[],cam:null,follow:null,camK:3,sub:null,card:null,dark:0,rain:false,endFn,label:null,t:0,fadeTo:CINE.fade>0?CINE.fade:0,fadeSp:1.4});
  $('hud').classList.add('cine');
}
function cineEnd(skipped){
  if(!CINE.on)return;CINE.on=false;VO.stop();
  for(const s of G.survivors)s.hidden=false;
  Object.assign(CINE,{actors:[],sub:null,card:null,label:null,dark:0,rain:false,fade:0,fadeTo:0,cam:null,follow:null,hideWorld:false});
  $('hud').classList.remove('cine');UI._snap=true;
  const f=CINE.endFn;CINE.endFn=null;CINE.gen=null;if(f)try{f(!!skipped);}catch(e){console.error(e);}
}
function cineAbort(){if(!CINE.on&&CINE.fade<=0)return;CINE.on=false;VO.stop();Object.assign(CINE,{actors:[],sub:null,card:null,label:null,dark:0,rain:false,fade:0,fadeTo:0,bars:0,cam:null,follow:null,gen:null,endFn:null});const h=$('hud');if(h)h.classList.remove('cine');if(G)for(const s of G.survivors)s.hidden=false;}
function cineTick(dt){
  CINE.t+=dt;
  CINE.bars+=((CINE.on?1:0)-CINE.bars)*Math.min(1,dt*4);
  if(CINE.fade!==CINE.fadeTo){const s=CINE.fadeSp*dt;CINE.fade=CINE.fade<CINE.fadeTo?Math.min(CINE.fadeTo,CINE.fade+s):Math.max(CINE.fadeTo,CINE.fade-s);}
  if(!CINE.on)return;
  const f=FXS;FXS=G.world;for(const a of CINE.actors)if(a.update)a.update(dt);FXS=f;
  CINE.actors=CINE.actors.filter(a=>!a.dead);
  if(CINE.sub)subTick(dt);if(CINE.card)CINE.card.t+=dt;
  if(!CINE.gen)return;
  const w=CINE.w;
  if(w){
    if(w.t!==undefined&&w.t>0){w.t-=dt;return;}
    if(w.until){w.max-=dt;if(!w.until()&&w.max>0)return;}
    if(w.say&&CINE.sub&&!CINE.sub.done)return;
    if(w.card&&CINE.card&&CINE.card.t<CINE.card.T)return;
    if(w.say)CINE.sub=null;if(w.card)CINE.card=null;
  }
  let r;try{r=CINE.gen.next();}catch(e){console.error(e);r={done:true};}
  if(r.done){cineEnd(false);return;}
  CINE.w=r.value||{t:0};
  if(CINE.w.say)startSub(CINE.w.say[0],CINE.w.say[1]);
  if(CINE.w.card)CINE.card={a:CINE.w.card[0],b:CINE.w.card[1],T:CINE.w.card[2]||2.4,t:0};
}
function startSub(who,text){const s={who,text,n:0,t:0,done:false,vdone:false};CINE.sub=s;VO.say(who,text,()=>{s.vdone=true;});}
function subTick(dt){const s=CINE.sub;s.t+=dt;s.n=Math.min(s.text.length,s.n+dt*22);if(s.n>=s.text.length&&s.vdone&&s.t>.6)s.done=true;}
function cineClick(){if(!CINE.on)return;const s=CINE.sub;if(s){if(s.n<s.text.length)s.n=s.text.length;else{s.done=true;VO.stop();}}else if(CINE.card)CINE.card.t=CINE.card.T;}
function cineCam(){if(CINE.follow){const a=CINE.follow;return {x:a.x,y:a.y-(a.alt||0)-8};}return CINE.cam;}

/* ---------- 演员 ---------- */
function charActor(look,x,y,o){
  return Object.assign({kind:'char',look,x,y,dir:0,fr:0,anim:0,tx:null,ty:null,spd:34,alpha:1,jitter:0,tintCol:null,tintA:0,
    walkTo(x2,y2,sp){this.tx=x2;this.ty=y2;if(sp)this.spd=sp;},
    get arrived(){return this.tx===null;},
    update(dt){
      if(this.tx!==null){const dx=this.tx-this.x,dy=this.ty-this.y,d=Math.hypot(dx,dy);
        if(d<1.5){this.tx=null;this.fr=0;}else{const s=Math.min(d,this.spd*dt);this.x+=dx/d*s;this.y+=dy/d*s;setDirAnim(this,dx,dy,dt*this.spd/40);}}
      if(this.fadeOut){this.alpha-=dt*1.5;if(this.alpha<=0)this.dead=true;}
    },
    draw(c){
      const s=charSprites(this.look),j=this.jitter?(Math.random()-.5)*2*this.jitter:0;
      c.globalAlpha=this.alpha;drawShadow(this.x,this.y,s.W>20);
      let img=s.n[this.dir][this.fr];if(this.tintA>0)img=tint(img,this.tintCol,this.tintA*(.6+.4*Math.sin(G.time*20)));
      c.drawImage(img,Math.round(this.x-s.W/2+j),Math.round(this.y-s.H+2));c.globalAlpha=1;
    }},o||{});
}
function propActor(spr,x,y,o){return Object.assign({kind:'prop',spr,x,y,vx:0,vy:0,rot:0,vr:0,update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.rot+=this.vr*dt;const k=Math.pow(.2,dt);this.vx*=k;this.vy*=k;this.vr*=k;},
  draw(c){c.save();c.translate(Math.round(this.x),Math.round(this.y-this.spr.height/2));c.rotate(this.rot);c.drawImage(this.spr,-this.spr.width/2,-this.spr.height/2);c.restore();}},o||{});}
/* 冷链车：沿路点行驶，打滑侧翻 */
function truckActor(path,face){
  const [x,y]=path[0];
  return {kind:'truck',x,y,path:path.slice(1),face,rot:0,skidT:-1,spd:70,done:false,flip:0,
    update(dt){
      if(this.path.length){const [tx,ty]=this.path[0],dx=tx-this.x,dy=ty-this.y,d=Math.hypot(dx,dy),s=this.spd*dt;if(d<=s){this.x=tx;this.y=ty;this.path.shift();}else{this.x+=dx/d*s;this.y+=dy/d*s;}}
      else if(this.skidT<0&&!this.done){this.skidT=0;sfx('screech');}
      if(this.skidT>=0&&!this.done){this.skidT+=dt;this.x+=this.face*45*dt*Math.max(0,1-this.skidT);this.y+=18*dt;this.rot=Math.min(1,this.skidT/.7)*this.face*.4;
        if(this.skidT>.7){this.done=true;sfx('crash');shake(6);burst(this.x,this.y-8,['#e8e8e0','#9a9a92','#3f8f8a','#2a2a2a'],22,90,.9,2);}}
    },
    light(){return this.done?null:[this.x+this.face*30,this.y-6,58];},
    draw(c){if(this.done){c.drawImage(SPR.truck,Math.round(this.x-24),Math.round(this.y-30));return;}const s=this.face>0?SPR.truckSide:SPR.truckSideL;c.save();c.translate(Math.round(this.x),Math.round(this.y-12));c.rotate(this.rot);c.drawImage(s,-26,-14);c.restore();
      if(!this.done){c.fillStyle='rgba(255,240,170,.35)';c.beginPath();c.moveTo(this.x+this.face*24,this.y-8);c.lineTo(this.x+this.face*70,this.y-20);c.lineTo(this.x+this.face*70,this.y+6);c.fill();}}};
}
/* 直升机 */
function heliActor(x,y,alt){
  return {kind:'heli',top:true,x,y,alt,talt:alt,face:-1,rot:0,rotT:0,rotorSpd:1,smoke:false,spin:0,wobble:0,tx:null,ty:null,spd:80,thumpT:0,arrived:false,crashed:false,broken:false,alarmT:0,alarm:false,crashing:false,
    update(dt){
      if(this.tx!==null){const dx=this.tx-this.x,dy=this.ty-this.y,d=Math.hypot(dx,dy),s=this.spd*dt;if(Math.abs(dx)>2)this.face=dx<0?-1:1;
        if(this.crashing){if(this.d0===undefined)this.d0=d||1;this.alt=Math.max(0,this.a0*(d/this.d0));}
        if(d<=s){this.x=this.tx;this.y=this.ty;this.tx=null;this.arrived=true;if(this.crashing){this.crashed=true;this.alt=0;}}else{this.x+=dx/d*s;this.y+=dy/d*s;this.arrived=false;}}
      if(!this.crashing){const k=Math.min(1,dt*1.5);this.alt+=(this.talt-this.alt)*k;}
      this.rotT+=dt*this.rotorSpd*26;if(this.spin)this.rot+=dt*this.spin;else this.rot*=Math.pow(.1,dt);
      if(this.wobble)this.rot=Math.sin(G.time*9)*.12*this.wobble+(this.spin?this.rot:0);
      this.thumpT-=dt;if(this.thumpT<=0&&this.rotorSpd>.15){this.thumpT=.1/this.rotorSpd;const cc=cineCam()||{x:camX,y:camY},dd=Math.hypot(this.x-cc.x,this.y-cc.y);rotorThump(Math.max(0,1-dd/700)*Math.min(1,this.rotorSpd));}
      if(this.smoke&&Math.random()<.7)addPart(this.x+rnd(-8,8),this.y-this.alt-14,rnd(-10,10),-rnd(15,30),Math.random()<.6?'#3a3634':'#5a5450',1.6,3,-15);
      if(this.smoke&&Math.random()<.25)addPart(this.x+rnd(-5,5),this.y-this.alt-12,rnd(-10,10),-10,'#ff9a30',.4,2,0);
      if(this.alarm){this.alarmT-=dt;if(this.alarmT<=0){this.alarmT=.35;sfx('beep');}}
    },
    startCrash(tx,ty){this.tx=tx;this.ty=ty;this.crashing=true;this.a0=this.alt;this.d0=undefined;},
    draw(c){
      const sy=this.y,sh=Math.max(.35,1-this.alt/120);c.fillStyle=`rgba(0,0,0,${.28*sh})`;c.beginPath();c.ellipse(this.x,sy,30*sh,7*sh,0,0,7);c.fill();
      const spr=this.broken?(this.face<0?SPR.heliBL:SPR.heliB):(this.face<0?SPR.heliL:SPR.heli),Y=sy-this.alt;
      c.save();c.translate(Math.round(this.x),Math.round(Y-14));c.rotate(this.rot);c.drawImage(spr,-32,-16);
      const L=46*Math.abs(Math.cos(this.rotT)),mx=this.face<0?-6:6;c.fillStyle='rgba(40,40,40,.85)';c.fillRect(mx-L,-17,L*2,2);
      c.fillStyle='rgba(60,60,60,.35)';c.fillRect(mx-46,-17,92,1);c.restore();
    }};
}
/* 绿色雾气 */
function mistActor(x,y){return {kind:'fx',x,y,update(){if(Math.random()<.6)addPart(this.x+rnd(-14,14),this.y-rnd(0,8),rnd(-12,12),-rnd(4,14),Math.random()<.5?'#9be04a':'#6aa82a',2.4,2,-3);},draw(){}};}
function fireActor(x,y){return {kind:'fx',x,y,update(){if(Math.random()<.8)addPart(this.x+rnd(-16,16),this.y-rnd(2,14),rnd(-6,6),-rnd(18,36),Math.random()<.5?'#ff9a30':'#ffd060',.6,2,-10);if(Math.random()<.4)addPart(this.x+rnd(-10,10),this.y-20,rnd(-8,8),-rnd(15,25),'#4a4440',2,3,-12);},light(){return [this.x,this.y-10,70];},draw(){}};}

/* ================= 过场脚本 ================= */
function* scPrologue(S){
  CINE.fade=1;CINE.fadeTo=1;CINE.dark=.78;CINE.rain=true;CINE.hideWorld=true;
  yield card('末日农场','序章 · 泄漏',2.8);
  yield say('旁白','镇子北边的山里，有一座青岚生物研究所。');
  yield say('旁白','听说他们在研究一种药，能让再重的伤口一夜之间长好。');
  const tr=truckActor(S.path,S.face);CINE.actors.push(tr);CINE.follow=tr;CINE.camK=4;UI._snap=true;
  CINE.fadeSp=.8;CINE.fadeTo=0;
  yield say('旁白','三周前，一个下着暴雨的夜里。');
  yield say('旁白','青岚生物研究所的一辆冷链车，正连夜穿过这座小镇。');
  yield until(()=>tr.done,25);
  CINE.follow=null;CINE.cam={x:tr.x,y:tr.y-10};
  for(let i=0;i<3;i++){const p=propActor(SPR.canister,tr.x-S.face*8,tr.y-2,{vx:rnd(-50,50),vy:rnd(10,40),vr:rnd(-6,6)});CINE.actors.push(p);}
  CINE.actors.push(mistActor(tr.x,tr.y+6));
  yield wait(1.2);
  const dr=charActor(DRIVER_LOOK,tr.x+S.face*6,tr.y+12,{alpha:0});CINE.actors.push(dr);
  for(let i=0;i<10;i++){dr.alpha=Math.min(1,dr.alpha+.1);yield wait(.05);}
  dr.walkTo(dr.x+S.face*22,dr.y+6,16);sfx('cough');
  yield say('司机','咳……咳咳……罐子……罐子漏了……');
  sfx('cough');yield wait(.8);
  dr.tintCol='#7ab040';dr.tintA=.6;dr.jitter=1.2;sfx('heart');yield wait(.6);sfx('heart');yield wait(.6);
  dr.look=DRIVER_Z;dr.tintA=0;dr.jitter=0;sfx('groan');shake(2);
  yield say('旁白','没有人知道罐子里装的是什么。');
  dr.walkTo(S.town[0],S.town[1],14);
  yield say('旁白','第二天，镇上开始有人发高烧、咳嗽。');
  CINE.cam={x:S.town[0],y:S.town[1]};CINE.camK=1.3;
  for(let i=0;i<4;i++){const z=charActor(zombieLook('walker',Math.random),S.town[0]+rnd(-70,70),S.town[1]+rnd(-40,40),{spd:12});z.walkTo(z.x+rnd(-30,30),z.y+rnd(-20,20));CINE.actors.push(z);}
  yield wait(1.4);sfx('scream');
  yield say('旁白','第三天，他们开始咬人。被咬伤的人，也变成了他们。');
  sfx('groan');CINE.fadeSp=1;CINE.fadeTo=1;yield wait(1.1);
  CINE.actors=[];CINE.dark=0;CINE.rain=false;CINE.hideWorld=false;
  yield card('','三周后',2.2);
  CINE.cam={x:P.x,y:P.y-8};UI._snap=true;CINE.camK=3;CINE.fadeTo=0;
  yield wait(.8);
  yield say('你','又熬过一夜……收音机里还是只有杂音。');
  yield say('你','镇子没了，路也断了。只剩这间小屋，还有外面那些东西。');
}
function* scFirstZombie(z){
  const mid={x:(P.x+z.x)/2,y:(P.y+z.y)/2-8};CINE.cam=mid;CINE.camK=2.2;CINE.label={e:z,text:'老张'};
  faceTo(P,z);yield wait(.7);
  yield say('你','那是……隔壁的老张？');
  faceTo(z,P);sfx('groan');
  yield say('你','老张！你的脸怎么了？你听得见我说话吗？');
  const dx=P.x-z.x,dy=P.y-z.y,d=Math.hypot(dx,dy)||1;
  CINE.actors.push({t:0,update(dt){this.t+=dt;if(this.t<.45){moveEnt(z,dx/d*28*dt,dy/d*28*dt,'z');setDirAnim(z,dx,dy,dt*2);}else this.dead=true;},draw(){}});
  sfx('groan');shake(2.5);yield wait(.8);
  yield say('你','不对……它已经不是老张了。');
  yield say('你','收音机里说的“感染者”，就是这个。千万不能被它抓伤。');
  CINE.label=null;CINE.cam={x:P.x,y:P.y-8};yield wait(.3);
}
function* scDoctor(s){
  CINE.cam={x:(P.x+s.x)/2,y:(P.y+s.y)/2-8};CINE.camK=2.5;faceTo(P,s);
  yield wait(.4);faceTo(s,P);sfx('knife');shake(1.5);
  yield say('林医生','别过来！我……我手里有刀！');
  yield say('你','别怕！我是活人！我在收音机里听到了你的求救。');
  yield wait(.4);
  yield say('林医生','活人……真的是活人……');
  yield say('林医生','我在这里躲了三天。超市里的人……全都变成了那个样子。');
  yield say('林医生','我叫林雪，是镇医院的外科医生。这场病是从哪来的，我大概知道。');
  yield say('你','你知道？');
  yield say('林医生','出事前一周，青岚研究所送来一个运输员。高烧、咳嗽，六个小时后，他咬伤了护士。');
  yield say('林医生','他们在研究所里养着什么东西。先带我离开这里，路上我慢慢跟你说。');
}
function* scCrash(S){
  const c=G.world.core,home={x:(c.x+1.5)*TS,y:c.y*TS};CINE.cam=home;CINE.camK=3;UI._snap=true;
  const h=heliActor(S.from[0],S.from[1],90);h.tx=S.hover[0];h.ty=S.hover[1];h.spd=95;h.talt=70;CINE.actors.push(h);
  yield wait(1.2);
  yield say('收音机','这里是救援 07 号！看到你们的信号塔了，三分钟后降落！');
  yield say('你','直升机……真的是直升机！大家快出来！');
  yield until(()=>h.arrived,14);
  CINE.follow=h;CINE.camK=2.5;yield wait(.8);
  yield say('收音机','地面人员注意，准备降……等等，后舱怎么回事？小刘？');
  h.wobble=1;sfx('scream');
  yield say('收音机','小刘你干什么——啊！他咬我！放开！');
  h.smoke=true;h.alarm=true;h.wobble=0;h.spin=3.2;h.spd=78;h.startCrash(S.site[0],S.site[1]);
  yield say('收音机','失去控制……抓紧——！');
  yield until(()=>h.crashed,18);
  h.alarm=false;sfx('crash');setTimeout(()=>sfx('boom'),180);shake(9);G.flash.push({x:h.x,y:h.y,r:110,life:.45,sc:G.world});
  burst(h.x,h.y-10,['#ff9a30','#ffd060','#3a3634','#e8e8e0','#d8402f'],50,150,1.1,3);h.dead=true;
  storyPlaceWreck(S);CINE.actors.push(fireActor(S.site[0],S.site[1]));
  yield wait(1.8);
  CINE.follow=null;CINE.cam=home;CINE.camK=1.4;yield wait(1.4);
  yield say('你','不……直升机掉下去了！');
  if(team().some(t=>t.special==='doctor'))yield say('林医生','掉在林子里了！如果机长还活着，他需要急救！');
  else yield say('你','如果机长还活着，他需要急救！');
  yield say('你','这么大的动静，整片林子的僵尸都会被引过去……得赶在它们前面。');
  CINE.fadeTo=1;yield wait(.9);
  yield card('第二关','坠落',2.6);
  CINE.fadeTo=0;yield wait(.5);
}
function* scMutate(s){
  s.hidden=true;CINE.cam={x:s.x,y:s.y-12};CINE.camK=2.5;
  const a=charActor(PILOT_LOOK,s.x,s.y,{dir:s.dir});CINE.actors.push(a);faceTo(P,s);
  sfx('cough');yield wait(.7);
  yield say('陈机长','咳……咳咳……我好冷……');
  if(team().some(t=>t.special==='doctor'))yield say('林医生','他的伤口在发黑……陈机长，你被咬多久了？');
  else yield say('你','陈机长，你的伤口在发黑……你被咬多久了？');
  yield say('陈机长','两个钟头……是小刘咬的……对不起……我不想变成那样……');
  a.jitter=1;sfx('heart');yield wait(.5);sfx('heart');a.tintCol='#7ab040';a.tintA=.5;yield wait(.5);sfx('heart');
  yield say('陈机长','快……离我远点——！');
  sfx('roar');shake(8);G.flash.push({x:a.x,y:a.y-20,r:80,life:.4,sc:G.world});burst(a.x,a.y-20,['#6a7a4a','#7a1f1f','#9be04a','#e8e0c8'],40,120,1,2);
  a.look=MUTANT_LOOK;a.jitter=.6;a.tintA=0;
  yield wait(1.5);a.jitter=0;
  yield say('你','陈机长……对不起了。');
}
function* scEnding(S){
  const c=G.world.core,home={x:(c.x+1.5)*TS,y:c.y*TS};G.story.hideWreck=true;
  const h=heliActor(S.site[0],S.site[1],0);h.rotorSpd=.05;h.face=1;CINE.actors.push(h);CINE.follow=h;UI._snap=true;CINE.camK=3;
  yield wait(.6);
  yield say('你','钥匙插进去……拧。');
  sfx('whoosh');for(let i=0;i<20;i++){h.rotorSpd=Math.min(1,h.rotorSpd+.05);yield wait(.08);}
  yield say('你','她转起来了！我只在电视上看过人开直升机……大家抓稳了！');
  h.talt=55;yield until(()=>h.alt>45,6);
  h.tx=S.hover[0];h.ty=S.hover[1];h.spd=95;yield until(()=>h.arrived,20);
  h.talt=10;
  const tm=team().filter(t=>!t.away),acts=[];
  for(const t of tm){t.hidden=true;const sp=scOf(t)===G.world&&!t.inside?[t.x,t.y]:[(c.x+1)*TS+8,(c.y+c.h)*TS+9];const a=charActor(t.look,sp[0],sp[1],{spd:50});a.walkTo(h.x+rnd(-14,14),h.y+rnd(-4,6));acts.push(a);CINE.actors.push(a);}
  yield until(()=>h.alt<14,4);
  if(tm.some(t=>t.special==='doctor'))yield say('林医生','大家快上来！一个都不能落下！');else yield say('你','大家快上来！一个都不能落下！');
  yield until(()=>acts.every(a=>a.arrived),8);
  for(const a of acts)a.fadeOut=true;yield wait(.8);
  h.talt=70;yield wait(1.4);
  h.tx=h.x+40;h.ty=h.y-70*TS;h.spd=110;CINE.follow=null;CINE.cam=home;CINE.camK=.8;
  yield say('旁白','我们飞过烧焦的森林，飞过空荡荡的小镇。');
  if(tm.some(t=>t.special==='doctor'))yield say('林医生','青岚研究所在省城还有一个分部。如果真有解药，一定在那里。');
  yield say('你','那就去省城。');
  yield say('旁白','末日还没有结束。但至少今天，我们都还活着。');
  CINE.fadeTo=1;yield wait(1.2);
  yield card('末日农场','第二关 完 · 感谢游玩',3.4);
}

function* scRadio(){
  CINE.cam={x:P.x,y:P.y-8};CINE.camK=3;
  sfx('static');yield wait(.8);
  yield say('你','零件接上了……让我听听。');
  sfx('static');yield wait(.7);
  yield say('收音机F','（滋——）……有人吗……我是林……我被困在镇上的超市里……');
  yield say('收音机F','超市里全是那些东西……我的药快用完了……求求你们……（滋——）');
  yield wait(.4);
  yield say('你','有人活着！');
  yield say('你','超市……一个人去太危险了，得先找些帮手。');
}
function* scFirstNight(dir){
  const c=G.world.core,hx=(c.x+1.5)*TS,hy=(c.y+1)*TS,v={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]}[dir]||[0,-1];
  CINE.cam={x:P.x,y:P.y-8};CINE.camK=2;
  yield wait(.4);
  yield say('你','天黑了……林子里怎么这么安静。');
  const zs=[];
  for(let i=0;i<4;i++){const q=G.spawnQ.shift(),t=q?q.t:'walker',ox=v[1]?rnd(-70,70):0,oy=v[0]?rnd(-70,70):0,fp=freeSpotNear(G.world,hx+v[0]*22*TS+ox,hy+v[1]*22*TS+oy);
    const z=makeZombie(t,fp[0],fp[1],'seek');G.world.zombies.push(z);zs.push(z);}
  const cx=zs.reduce((a,z)=>a+z.x,0)/zs.length,cy=zs.reduce((a,z)=>a+z.y,0)/zs.length;
  CINE.cam={x:cx,y:cy-10};CINE.camK=1.1;
  CINE.actors.push({update(dt){for(const z of zs){const dx=hx-z.x,dy=hy-z.y,d=Math.hypot(dx,dy)||1;moveEnt(z,dx/d*11*dt,dy/d*11*dt,'z');setDirAnim(z,dx,dy,dt*.6);}},
    light(){let x=0,y=0;for(const z of zs){x+=z.x;y+=z.y;}return [x/zs.length,y/zs.length-10,95];},draw(){}});
  yield wait(1.8);sfx('groan');
  yield say('你','……是它们。不止一个。');
  sfx('groan');yield wait(.7);
  yield say('你','收音机说过，它们晚上会成群出来，冲着有光有人的地方。');
  yield say('你','回到箭塔旁边去，守住小屋！');
  CINE.cam={x:P.x,y:P.y-8};CINE.camK=2.5;yield wait(.6);
}
function* scSignal(o){
  const x=(o.x+o.w/2)*TS,top=(o.y-(BLD.radio.oh||3))*TS+4,y=(o.y+o.h)*TS;
  CINE.cam={x,y:top+30};CINE.camK=2.2;
  CINE.actors.push({x,y:y+1,t:0,update(dt){this.t+=dt;},light(){return [x,top+8,80+Math.sin(this.t*6)*16];},
    draw(c){const a=Math.min(1,this.t)*(.22+.12*Math.sin(this.t*6));c.fillStyle=`rgba(255,240,160,${a})`;c.beginPath();c.moveTo(x-3,top);c.lineTo(x-46,top-420);c.lineTo(x+46,top-420);c.lineTo(x+3,top);c.fill();
      if(Math.sin(this.t*8)>0){c.fillStyle='#ff5040';c.fillRect(x-2,top-2,4,4);}}});
  sfx('beep');yield wait(.5);sfx('beep');yield wait(.5);sfx('static');
  yield say('收音机','……地面信号收到！这里是救援 07 号，我们两天后到！坚持住！');
  CINE.cam={x,y:y-10};CINE.camK=1;
  sfx('groan');yield wait(.5);sfx('groan');yield wait(.5);
  yield say('你','听……四面八方都是它们的叫声。');
  yield say('你','信号塔在发光，整片林子的僵尸都会被引过来。最后两夜，拼了。');
}
/* ---------- 画面叠层 ---------- */
function wrapText(t,maxW){const out=[];let line='';for(const ch of t){if(ctx.measureText(line+ch).width>maxW&&line){out.push(line);line='';}line+=ch;}if(line)out.push(line);return out;}
function drawCineOverlay(){
  if(!CINE.on&&CINE.bars<.01&&CINE.fade<=0)return;
  ctx.setTransform(1,0,0,1,0,0);
  if(CINE.label&&CINE.on){const e=CINE.label.e,[sx,sy]=w2s(e.x,e.y-34);text(CINE.label.text,sx,sy,'#fff2c0',14*TK);}
  const bh=H*.12*CINE.bars;ctx.fillStyle='#000';ctx.fillRect(0,0,W,bh);ctx.fillRect(0,H-bh,W,bh);
  if(CINE.fade>0){ctx.fillStyle=`rgba(0,0,0,${CINE.fade})`;ctx.fillRect(0,0,W,H);}
  if(CINE.card){const c=CINE.card,a=Math.min(1,c.t*2,(c.T-c.t)*2);ctx.globalAlpha=Math.max(0,a);
    if(c.a)text(c.a,W/2,H/2-26*TK,'#ffe0a0',40*TK);if(c.b)text(c.b,W/2,H/2+(c.a?24:0)*TK,'#fff2c0',20*TK);ctx.globalAlpha=1;}
  if(CINE.sub){const s=CINE.sub,sp=SPEAKER[s.who]||{},fs=Math.round(16*TK);ctx.font=`${fs}px ${FONT}`;
    const lines=wrapText(s.text.slice(0,Math.floor(s.n)),Math.min(W*.8,900*DPR)),y0=H-bh-(lines.length+1)*fs*1.35-10*DPR;
    ctx.fillStyle='rgba(20,12,6,.72)';const bw=Math.min(W*.86,960*DPR);ctx.fillRect(W/2-bw/2,y0-fs*.9,bw,(lines.length+1)*fs*1.35+fs*.5);
    text(spkName(s.who),W/2-bw/2+fs*1.2,y0,sp.col||'#ffe0a0',fs,'left');
    lines.forEach((l,i)=>text(l,W/2-bw/2+fs*1.2,y0+(i+1)*fs*1.35,'#ffffff',fs,'left'));}
  if(CINE.on){const fs=Math.round(11*TK);text('空格/点击 继续 · Esc 跳过',W-14*DPR,H-bh/2,'#a89878',fs,'right');}
}

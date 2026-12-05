'use strict';
/* 末日农场 · 合成音效、环境音与背景音乐（WebAudio 实时生成） */
const AU={ctx:null,master:null,sfxG:null,musG:null,ambG:null,sfxOn:true,musOn:true,mode:'day',next:0,step:0,last:{},noise:null,mel:{},amb:{bird:2,cricket:1,creak:8,owl:20},rainSrc:null};
function auInit(){
  if(AU.ctx)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;AU.ctx=new C();
    AU.master=AU.ctx.createGain();AU.master.gain.value=.8;AU.master.connect(AU.ctx.destination);
    AU.sfxG=AU.ctx.createGain();AU.sfxG.gain.value=.45;AU.sfxG.connect(AU.master);
    AU.musG=AU.ctx.createGain();AU.musG.gain.value=.16;AU.musG.connect(AU.master);
    AU.ambG=AU.ctx.createGain();AU.ambG.gain.value=.5;AU.ambG.connect(AU.master);
    const len=AU.ctx.sampleRate*2,b=AU.ctx.createBuffer(1,len,AU.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noise=b;
    const r=mulberry32(7);
    AU.mel.day=Array.from({length:32},(_,i)=>i%8===7?-1:(r()<.72?Math.floor(r()*7):-1));
    AU.mel.night=Array.from({length:32},()=>r()<.28?Math.floor(r()*6):-1);
    AU.mel.indoor=Array.from({length:32},(_,i)=>i%4===0?Math.floor(r()*5):-1);
  }catch(e){AU.ctx=null;}
}
function auResume(){if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});}
const mtof=n=>440*Math.pow(2,(n-69)/12);
function tone(f,dur,type='square',vol=.3,slide=0,when=0,dest){
  const A=AU.ctx;if(!A)return;const t=when||A.currentTime;
  const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.linearRampToValueAtTime(Math.max(20,f+slide),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dest||AU.sfxG);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,vol,ft='bandpass',freq=800,q=1,when=0,dest){
  const A=AU.ctx;if(!A)return;const t=when||A.currentTime;
  const s=A.createBufferSource();s.buffer=AU.noise;const f=A.createBiquadFilter();f.type=ft;f.frequency.value=freq;f.Q.value=q;
  const g=A.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(dest||AU.sfxG);s.start(t,Math.random()*1.5);s.stop(t+dur+.02);
}
const now=()=>AU.ctx.currentTime;
const SFX={
  chop(){noise(.12,.6,'bandpass',500,2);tone(140,.09,'triangle',.35,-60);},
  mine(){noise(.08,.5,'highpass',2000);tone(900,.06,'square',.12,-300);tone(300,.1,'triangle',.25,-100);},
  treefall(){noise(.5,.4,'lowpass',400);tone(90,.4,'triangle',.25,-40,now()+.15);noise(.3,.3,'bandpass',1500,1,now()+.1);},
  swing(){noise(.13,.25,'bandpass',1400,.8);},
  hit(){noise(.07,.45,'lowpass',900);tone(110,.08,'square',.15,-40);},
  zdie(){noise(.25,.35,'lowpass',500);tone(160,.3,'sawtooth',.12,-110);},
  groan(){const f=70+Math.random()*40;tone(f,.55,'sawtooth',.07,-20);tone(f*1.5,.5,'sawtooth',.04,-30);},
  pickup(){tone(660,.07,'square',.12);tone(990,.1,'square',.12,0,now()+.06);},
  build(){noise(.1,.5,'lowpass',400);tone(90,.12,'triangle',.4,-30);},
  construct(){for(let i=0;i<4;i++){noise(.08,.45,'lowpass',500,1,now()+i*.12);tone(110,.08,'triangle',.3,-30,now()+i*.12);}},
  shoot(){tone(520,.12,'triangle',.18,-320);noise(.05,.15,'highpass',3000);},
  ballista(){tone(220,.2,'triangle',.3,-120);noise(.1,.3,'highpass',1500);},
  cannon(){noise(.4,.6,'lowpass',250);tone(60,.3,'sine',.4,-20);},
  sling(){tone(380,.1,'square',.1,-200);},
  boom(){noise(.6,.8,'lowpass',300);tone(70,.4,'sine',.5,-40);},
  splat(){noise(.4,.7,'lowpass',600);tone(90,.3,'sawtooth',.2,-50);noise(.3,.4,'bandpass',1800,2,now()+.05);},
  splash(){noise(.3,.35,'bandpass',1200,.7);},
  cast(){noise(.25,.25,'bandpass',2200,.6);tone(900,.18,'sine',.05,-500);},
  plop(){tone(500,.08,'sine',.25,-300);noise(.2,.25,'bandpass',1400,1.5,now()+.02);},
  bite(){tone(1200,.06,'square',.15);tone(1500,.06,'square',.15,0,now()+.08);noise(.15,.3,'bandpass',1600,2);},
  reel(){noise(.03,.18,'highpass',4000);tone(2400,.02,'square',.04);},
  flop(){noise(.08,.35,'bandpass',900,2);noise(.08,.3,'bandpass',700,2,now()+.12);noise(.06,.25,'bandpass',800,2,now()+.22);},
  catch(){[0,4,7,12].forEach((n,i)=>tone(mtof(72+n),.14,'square',.12,0,now()+i*.07));},
  fail(){tone(300,.25,'square',.12,-150);},
  hurt(){tone(240,.18,'square',.2,-140);noise(.08,.3,'lowpass',800);},
  perk(){[0,7,12,16,19].forEach((n,i)=>tone(mtof(76+n),.18,'triangle',.15,0,now()+i*.06));},
  dawn(){[0,4,7,11,14].forEach((n,i)=>tone(mtof(67+n),.35,'triangle',.14,0,now()+i*.12));},
  night(){[0,3,6].forEach((n,i)=>tone(mtof(45+n),1.4,'sawtooth',.06,0,now()+i*.05));noise(1.2,.15,'lowpass',200);},
  water(){noise(.25,.2,'bandpass',2500,1.5);},
  plant(){noise(.08,.3,'lowpass',600);tone(400,.06,'triangle',.1,100);},
  harvest(){tone(523,.08,'triangle',.18);tone(784,.12,'triangle',.18,0,now()+.07);},
  click(){tone(800,.04,'square',.08);},
  break(){noise(.3,.6,'lowpass',700);tone(120,.2,'square',.12,-60);},
  spit(){noise(.15,.3,'bandpass',1800,3);},
  coin(){tone(988,.06,'square',.1);tone(1319,.14,'square',.1,0,now()+.06);},
  alarm(){tone(440,.25,'square',.08);tone(440,.25,'square',.08,0,now()+.35);},
  stepGrass(){noise(.05,.12,'bandpass',1800+Math.random()*600,1.2);},
  stepDirt(){noise(.05,.16,'bandpass',900+Math.random()*300,1.5);},
  stepWood(){tone(180+Math.random()*40,.05,'triangle',.12,-40);noise(.04,.08,'lowpass',900);},
  door(){tone(220,.35,'sawtooth',.05,90);noise(.12,.25,'lowpass',500,1,now()+.3);tone(90,.08,'triangle',.25,-20,now()+.32);},
  rummage(){for(let i=0;i<3;i++)noise(.07,.2,'bandpass',1200+i*500,1.5,now()+i*.09);},
  cough(){noise(.12,.3,'bandpass',700,2);noise(.1,.25,'bandpass',600,2,now()+.18);},
  saw(){for(let i=0;i<4;i++)noise(.09,.25,'bandpass',2600,4,now()+i*.11);},
  pull(){noise(.15,.15,'bandpass',600,3);},
  tink(){tone(2600,.12,'sine',.12);tone(3400,.1,'sine',.08,0,now()+.04);},
  swab(){noise(.08,.12,'highpass',3000);},
  stitch(){tone(1400,.03,'square',.06);noise(.05,.15,'bandpass',1000,3);},
};
const SFX_GAP={groan:.5,hit:.04,zdie:.05,chop:.05,shoot:.04,boom:.08,cannon:.1,ballista:.08,reel:.05,swab:.06,cough:.4,saw:.3,flop:.2};
function sfx(n){
  if(!AU.ctx||!AU.sfxOn)return;const t=AU.ctx.currentTime;
  if(SFX_GAP[n]&&AU.last[n]&&t-AU.last[n]<SFX_GAP[n])return;AU.last[n]=t;try{SFX[n]&&SFX[n]();}catch(e){}
}
/* 环境音 */
function ambTick(dt,st){
  if(!AU.ctx||!AU.sfxOn)return;const A=AU.amb,dest=AU.ambG;
  if(st.rain&&!AU.rainSrc){const s=AU.ctx.createBufferSource();s.buffer=AU.noise;s.loop=true;const f=AU.ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1600;f.Q.value=.5;const g=AU.ctx.createGain();g.gain.value=st.indoor?.03:.08;s.connect(f);f.connect(g);g.connect(dest);s.start();AU.rainSrc={s,g};}
  if(AU.rainSrc){if(!st.rain){try{AU.rainSrc.s.stop();}catch(e){}AU.rainSrc=null;}else AU.rainSrc.g.gain.value=st.indoor?.03:.08;}
  if(st.indoor){A.creak-=dt;if(A.creak<=0){A.creak=8+Math.random()*9;tone(70+Math.random()*30,.5,'sawtooth',.025,25,0,dest);}return;}
  if(!st.night){A.bird-=dt;if(A.bird<=0){A.bird=1.5+Math.random()*4;const f=2200+Math.random()*1800,n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)tone(f*(1+i*.08),.07,'sine',.035,Math.random()*600-200,now()+i*.11,dest);}}
  else{A.cricket-=dt;if(A.cricket<=0){A.cricket=.5+Math.random()*1.2;const f=4200+Math.random()*600;for(let i=0;i<5;i++)tone(f,.025,'square',.008,0,now()+i*.045,dest);}
    A.owl-=dt;if(A.owl<=0){A.owl=15+Math.random()*20;tone(420,.35,'sine',.04,-40,0,dest);tone(380,.5,'sine',.04,-40,now()+.45,dest);}}
}
const MUS={day:{bpm:92,scale:[0,2,4,7,9,12,14,16],root:67,wave:'triangle',bass:'sine',prog:[0,5,-3,7]},
  night:{bpm:66,scale:[0,3,5,7,10,12],root:57,wave:'sine',bass:'triangle',prog:[0,-4,-2,-5]},
  indoor:{bpm:60,scale:[0,3,7,10,12],root:57,wave:'sine',bass:'sine',prog:[0,0,-2,-2]}};
function musicPump(){
  if(!AU.ctx)return;const A=AU.ctx,mode=AU.indoor?'indoor':AU.mode,M=MUS[mode],spb=60/M.bpm/2,t0=A.currentTime;
  if(AU.next<t0)AU.next=t0+.05;AU.musG.gain.value=AU.musOn?(mode==='indoor'?.1:.16):0;
  while(AU.next<t0+.3){const s=AU.step%32,m=AU.mel[mode][s],bar=(AU.step>>3)%4;
    if(m>=0){const n=M.root+M.scale[m]+(mode==='day'&&bar===2?-2:0);tone(mtof(n),spb*1.7,M.wave,.22,0,AU.next,AU.musG);}
    if(s%4===0){tone(mtof(M.root-24+M.prog[bar]),spb*3.6,M.bass,.32,0,AU.next,AU.musG);}
    if(mode==='day'&&s%4===2)tone(mtof(M.root-12+M.prog[bar]+7),spb*1.2,'triangle',.08,0,AU.next,AU.musG);
    AU.next+=spb;AU.step++;}
}
/* v1.2 新音效 */
Object.assign(SFX,{
  till(){noise(.12,.45,'lowpass',500);noise(.08,.25,'bandpass',1200,1,now()+.05);},
  brush(){noise(.06,.08,'bandpass',2600+Math.random()*1500,1.2);},
  glassCut(){tone(3200,.08,'square',.06,-800);noise(.1,.3,'highpass',5000);tone(240,.18,'square',.15,-120,now()+.04);},
  glassTink(){tone(3800,.09,'sine',.1);tone(4600,.08,'sine',.07,0,now()+.05);},
  zip(){noise(.18,.18,'bandpass',3500,4);},
  drop(){noise(.1,.3,'lowpass',500);tone(140,.08,'triangle',.2,-40);},
  eat(){for(let i=0;i<3;i++)noise(.05,.2,'bandpass',900,2,now()+i*.12);},
  pills(){tone(1800,.04,'square',.05);tone(1600,.04,'square',.05,0,now()+.06);noise(.06,.12,'highpass',4000,1,now()+.1);},
  lockTick(){tone(2200+Math.random()*400,.025,'square',.05);},
  lockHint(){tone(1500,.05,'triangle',.12);},
  lockStrain(){noise(.06,.12,'bandpass',2400,6);},
  pickBreak(){tone(2600,.06,'square',.15,-1500);noise(.12,.35,'highpass',3000);},
  unlock(){tone(900,.05,'square',.15);tone(600,.08,'square',.15,0,now()+.08);noise(.15,.3,'lowpass',700,1,now()+.12);},
  spark(){noise(.15,.5,'highpass',2500);tone(120,.15,'sawtooth',.15,60);},
  wireOk(){tone(660,.06,'square',.1);tone(990,.09,'square',.1,0,now()+.05);},
  crash(){noise(.9,.9,'lowpass',260);tone(50,.7,'sine',.5,-25);noise(.5,.5,'bandpass',1400,1,now()+.05);for(let i=0;i<5;i++)tone(300+Math.random()*900,.12,'square',.05,-200,now()+.1+i*.07);},
  roar(){tone(85,1.2,'sawtooth',.22,-35);tone(130,1,'sawtooth',.12,-50);noise(1,.35,'lowpass',500);tone(60,1.3,'square',.08,-15);},
  scream(){tone(900,.7,'sawtooth',.07,-450);tone(1300,.5,'sawtooth',.04,-500,now()+.05);},
  heart(){tone(55,.12,'sine',.5,-10);tone(50,.14,'sine',.4,-10,now()+.18);},
  screech(){tone(1700,.6,'sawtooth',.06,-500);noise(.6,.25,'bandpass',2500,4);},
  knife(){tone(3000,.2,'sine',.06,1200);noise(.12,.15,'highpass',4500);},
  beep(){tone(1200,.08,'square',.08);},
  static(){noise(.35,.12,'bandpass',2200,.6);},
  thud(){noise(.25,.6,'lowpass',200);tone(70,.2,'sine',.4,-30);},
  whoosh(){noise(.35,.3,'bandpass',900,.7);},
  shock(){noise(.2,.6,'highpass',2000);tone(90,.25,'sawtooth',.2,40);},
});
Object.assign(SFX_GAP,{brush:.045,lockTick:.05,lockStrain:.12,static:.25,beep:.15});
function rotorThump(v){if(!AU.ctx||!AU.sfxOn||v<.01)return;noise(.07,.5*v,'lowpass',260,1);tone(48,.06,'sine',.35*v,-8);}
function crackle(v){if(!AU.ctx||!AU.sfxOn||v<.01)return;noise(.04,.25*v,'bandpass',1800+Math.random()*1500,2);}

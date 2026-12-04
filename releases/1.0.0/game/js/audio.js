'use strict';
/* 末日农场 · 合成音效与背景音乐（WebAudio 实时生成） */
const AU={ctx:null,master:null,sfxG:null,musG:null,sfxOn:true,musOn:true,mode:'day',next:0,step:0,last:{},noise:null,mel:{}};
function auInit(){
  if(AU.ctx)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;AU.ctx=new C();
    AU.master=AU.ctx.createGain();AU.master.gain.value=.8;AU.master.connect(AU.ctx.destination);
    AU.sfxG=AU.ctx.createGain();AU.sfxG.gain.value=.45;AU.sfxG.connect(AU.master);
    AU.musG=AU.ctx.createGain();AU.musG.gain.value=.16;AU.musG.connect(AU.master);
    const len=AU.ctx.sampleRate;const b=AU.ctx.createBuffer(1,len,AU.ctx.sampleRate);const d=b.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noise=b;
    const r=mulberry32(7);
    AU.mel.day=Array.from({length:32},(_, i)=>i%8===7?-1:(r()<.72?Math.floor(r()*7):-1));
    AU.mel.night=Array.from({length:32},(_, i)=>r()<.28?Math.floor(r()*6):-1);
  }catch(e){AU.ctx=null;}
}
function auResume(){if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});}
const mtof=n=>440*Math.pow(2,(n-69)/12);
function tone(f,dur,type='square',vol=.3,slide=0,when=0,dest){
  const A=AU.ctx;if(!A)return;const t=when||A.currentTime;
  const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.linearRampToValueAtTime(Math.max(20,f+slide),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(g);g.connect(dest||AU.sfxG);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,vol,ft='bandpass',freq=800,q=1,when=0){
  const A=AU.ctx;if(!A)return;const t=when||A.currentTime;
  const s=A.createBufferSource();s.buffer=AU.noise;const f=A.createBiquadFilter();f.type=ft;f.frequency.value=freq;f.Q.value=q;
  const g=A.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  s.connect(f);f.connect(g);g.connect(AU.sfxG);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
}
const SFX={
  chop(){noise(.12,.6,'bandpass',500,2);tone(140,.09,'triangle',.35,-60);},
  mine(){noise(.08,.5,'highpass',2000);tone(900,.06,'square',.12,-300);tone(300,.1,'triangle',.25,-100);},
  swing(){noise(.13,.25,'bandpass',1400,.8);},
  hit(){noise(.07,.45,'lowpass',900);tone(110,.08,'square',.15,-40);},
  zdie(){noise(.25,.35,'lowpass',500);tone(160,.3,'sawtooth',.12,-110);},
  groan(){const f=70+Math.random()*40;tone(f,.55,'sawtooth',.07,-20);tone(f*1.5,.5,'sawtooth',.04,-30);},
  pickup(){tone(660,.07,'square',.12);tone(990,.1,'square',.12,0,AU.ctx.currentTime+.06);},
  build(){noise(.1,.5,'lowpass',400);tone(90,.12,'triangle',.4,-30);},
  shoot(){tone(520,.12,'triangle',.18,-320);noise(.05,.15,'highpass',3000);},
  sling(){tone(380,.1,'square',.1,-200);},
  boom(){noise(.6,.8,'lowpass',300);tone(70,.4,'sine',.5,-40);},
  splash(){noise(.3,.35,'bandpass',1200,.7);},
  bite(){tone(1200,.06,'square',.15);tone(1500,.06,'square',.15,0,AU.ctx.currentTime+.08);},
  catch(){[0,4,7,12].forEach((n,i)=>tone(mtof(72+n),.14,'square',.12,0,AU.ctx.currentTime+i*.07));},
  fail(){tone(300,.25,'square',.12,-150);},
  hurt(){tone(240,.18,'square',.2,-140);noise(.08,.3,'lowpass',800);},
  perk(){[0,7,12,16,19].forEach((n,i)=>tone(mtof(76+n),.18,'triangle',.15,0,AU.ctx.currentTime+i*.06));},
  dawn(){[0,4,7,11,14].forEach((n,i)=>tone(mtof(67+n),.35,'triangle',.14,0,AU.ctx.currentTime+i*.12));},
  night(){[0,3,6].forEach((n,i)=>tone(mtof(45+n),1.4,'sawtooth',.06,0,AU.ctx.currentTime+i*.05));noise(1.2,.15,'lowpass',200);},
  water(){noise(.25,.2,'bandpass',2500,1.5);},
  plant(){noise(.08,.3,'lowpass',600);tone(400,.06,'triangle',.1,100);},
  harvest(){tone(523,.08,'triangle',.18);tone(784,.12,'triangle',.18,0,AU.ctx.currentTime+.07);},
  click(){tone(800,.04,'square',.08);},
  break(){noise(.3,.6,'lowpass',700);tone(120,.2,'square',.12,-60);},
  spit(){noise(.15,.3,'bandpass',1800,3);},
  coin(){tone(988,.06,'square',.1);tone(1319,.14,'square',.1,0,AU.ctx.currentTime+.06);},
  alarm(){tone(440,.25,'square',.08);tone(440,.25,'square',.08,0,AU.ctx.currentTime+.35);},
};
const SFX_GAP={groan:.5,hit:.04,zdie:.05,chop:.05,shoot:.04,boom:.08};
function sfx(n){
  if(!AU.ctx||!AU.sfxOn)return;const now=AU.ctx.currentTime;
  if(SFX_GAP[n]&&AU.last[n]&&now-AU.last[n]<SFX_GAP[n])return;AU.last[n]=now;
  try{SFX[n]&&SFX[n]();}catch(e){}
}
const MUS={day:{bpm:92,scale:[0,2,4,7,9,12,14,16],root:67,wave:'triangle',bass:'sine',prog:[0,5,-3,7]},
           night:{bpm:66,scale:[0,3,5,7,10,12],root:57,wave:'sine',bass:'triangle',prog:[0,-4,-2,-5]}};
function musicPump(){
  if(!AU.ctx)return;
  const A=AU.ctx,M=MUS[AU.mode],spb=60/M.bpm/2,now=A.currentTime;
  if(AU.next<now)AU.next=now+.05;
  AU.musG.gain.value=AU.musOn?.16:0;
  while(AU.next<now+.3){
    const s=AU.step%32,m=AU.mel[AU.mode][s],bar=(AU.step>>3)%4;
    if(m>=0){const n=M.root+M.scale[m]+(AU.mode==='day'&&bar===2?-2:0);tone(mtof(n),spb*1.7,M.wave,.22,0,AU.next,AU.musG);}
    if(s%4===0){const bn=M.root-24+M.prog[bar];tone(mtof(bn),spb*3.6,M.bass,.32,0,AU.next,AU.musG);}
    if(AU.mode==='day'&&s%4===2)tone(mtof(M.root-12+M.prog[bar]+7),spb*1.2,'triangle',.08,0,AU.next,AU.musG);
    AU.next+=spb;AU.step++;
  }
}

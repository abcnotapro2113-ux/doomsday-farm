'use strict';
/* 末日农场 · 医院治疗小游戏：拔玻璃碎片 → 消毒 → 缝合 */
function Treatment(cv,patient,opt){
  const g=cv.getContext('2d'),LW=240,LH=150;cv.width=LW;cv.height=LH;g.imageSmoothingEnabled=false;
  const look=patient===P?PLAYER_LOOK:patient.look,skin=look.skin,skinD=look.skinD,wd=patient.wound;
  const painMul=opt.doctor?.6:1,cut={x0:66,y0:86,x1:174,y1:70};
  const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const cdx=cut.x1-cut.x0,cdy=cut.y1-cut.y0,cl0=Math.hypot(cdx,cdy),nx=-cdy/cl0,ny=cdx/cl0;
  const S={phase:wd.shards>0?'shards':'clean',pain:0,done:false,failed:false,t:0,endT:0,flash:0,miss:0};
  const shards=[];for(let i=0;i<wd.shards;i++){const t=(i+1)/(wd.shards+1),bx=lerp(cut.x0,cut.x1,t),by=lerp(cut.y0,cut.y1,t)+rnd(-3,3),a=-Math.PI/2+rnd(-.7,.7),L=rnd(16,22);
    shards.push({bx,by,ux:Math.cos(a),uy:Math.sin(a),L,V:L*.45,p:0,out:false,fly:0});}
  const dirt=[];for(let i=0;i<wd.dirt;i++){const t=rnd(.05,.95),o=rnd(-18,18);dirt.push({x:lerp(cut.x0,cut.x1,t)+nx*o+rnd(-4,4),y:lerp(cut.y0,cut.y1,t)+ny*o,r:rnd(2.5,4.2),a:1,c:Math.random()<.5?'#6a5a3a':'#7a7a40'});}
  const K=wd.stitch,pts=[];for(let i=0;i<K;i++){const t=(i+.5)/K,s=i%2?6:-6;pts.push({x:lerp(cut.x0,cut.x1,t)+nx*s,y:lerp(cut.y0,cut.y1,t)+ny*s,done:false});}
  let si=0;const M2={x:120,y:75,down:false,grab:null,ox:0,oy:0,p0:0,lx:120,ly:75,moved:0};
  const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*LW,(e.clientY-r.top)/r.height*LH];};
  const tip=s=>[s.bx+s.ux*(s.V+s.p*(s.L-s.V)),s.by+s.uy*(s.V+s.p*(s.L-s.V))];
  const onArm=(x,y)=>y>40&&y<114&&x>8&&x<232;
  function down(e){e.preventDefault();if(S.done||S.failed)return;const [x,y]=pos(e);M2.down=true;M2.x=M2.lx=x;M2.y=M2.ly=y;
    if(S.phase==='shards'){for(const s of shards){if(s.out)continue;const [tx,ty]=tip(s);if(Math.hypot(tx-x,ty-y)<8){M2.grab=s;M2.ox=x;M2.oy=y;M2.p0=s.p;sfx('pull');return;}}if(onArm(x,y))hurt(6,'没夹到碎片');}
    else if(S.phase==='stitch'){const p=pts[si];if(Math.hypot(p.x-x,p.y-y)<6){p.done=true;si++;S.pain+=3*painMul;sfx('stitch');if(si>=pts.length)finish();}else if(onArm(x,y))hurt(12,'扎歪了！');}
  }
  function move(e){const [x,y]=pos(e);M2.x=x;M2.y=y;}
  function up(){M2.down=false;M2.grab=null;}
  function hurt(v,why){S.pain+=v*painMul;S.flash=.25;S.miss=1;S.missT=why;sfx('groan');}
  cv.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);
  function finish(){S.done=true;S.endT=1;sfx('catch');}
  function update(dt){
    if(S.done||S.failed){S.endT-=dt;return;}
    S.t+=dt;S.flash=Math.max(0,S.flash-dt);S.miss=Math.max(0,S.miss-dt);
    const mdx=M2.x-M2.lx,mdy=M2.y-M2.ly,md=Math.hypot(mdx,mdy),spd=md/Math.max(dt,.001);M2.lx=M2.x;M2.ly=M2.y;
    if(S.phase==='shards'){
      if(M2.grab&&M2.down){const s=M2.grab,dx=M2.x-M2.ox,dy=M2.y-M2.oy,along=dx*s.ux+dy*s.uy,perp=Math.abs(dx*s.uy-dy*s.ux);
        s.p=cl(Math.max(s.p,M2.p0+along/(s.L-s.V)),0,1);
        if(spd>230)S.pain+=(spd-230)*.012*painMul;if(perp>11)S.pain+=40*dt*painMul;
        if(s.p>=1){s.out=true;s.fly=1;M2.grab=null;sfx('tink');}}
      if(shards.every(s=>s.out))S.phase='clean';
    } else if(S.phase==='clean'){
      if(M2.down&&md>0){let any=false;for(const d of dirt)if(d.a>0&&Math.hypot(d.x-M2.x,d.y-M2.y)<d.r+5){d.a-=md*.035;any=true;}
        if(onArm(M2.x,M2.y))S.pain+=md*.02*painMul;if(any&&Math.random()<.15)sfx('swab');}
      if(dirt.every(d=>d.a<=0))S.phase='stitch';
    }
    for(const s of shards)if(s.fly>0)s.fly-=dt*1.5;
    S.pain=Math.max(0,S.pain-12*dt);if(S.pain>=100){S.pain=100;S.failed=true;S.endT=1.4;sfx('fail');}
  }
  function draw(){
    const p=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
    p('#2f6a5c',0,0,LW,LH);for(let y=0;y<LH;y+=6)for(let x=(y/6)%2*3;x<LW;x+=6)p('#357566',x,y,2,2);
    // 手臂
    p('#2b1b12',6,38,LW-12,78);p(skin,8,40,LW-16,74);p(shade(skin,.12),8,40,LW-16,8);p(skinD,8,104,LW-16,10);
    for(let i=0;i<20;i++)p(shade(skin,-.06),12+((i*53)%210),50+((i*31)%50),2,1);
    // 伤口
    const st=si/pts.length;
    for(let t=0;t<=1;t+=.01){const x=lerp(cut.x0,cut.x1,t),y=lerp(cut.y0,cut.y1,t)+Math.sin(t*40)*1.2;
      p(S.phase==='stitch'&&t<st?'#9a4040':'#c03030',x-1,y-2,3,5);p('#6a1414',x,y-1,1,3);}
    for(const d of dirt)if(d.a>0){g.globalAlpha=Math.min(1,d.a);g.fillStyle=d.c;g.beginPath();g.arc(d.x,d.y,d.r,0,7);g.fill();g.fillStyle='#4a3a20';g.fillRect(d.x-1,d.y-1,1,1);g.globalAlpha=1;}
    // 缝线
    g.strokeStyle='#1a1a1a';g.lineWidth=1;g.beginPath();let first=true;for(const q of pts){if(!q.done)break;if(first){g.moveTo(q.x,q.y);first=false;}else g.lineTo(q.x,q.y);}g.stroke();
    if(S.phase==='stitch'){for(let i=0;i<pts.length;i++){const q=pts[i];p(q.done?'#1a1a1a':'#f0e8d0',q.x-1,q.y-1,2,2);}
      const q=pts[si];if(q){const r=4+Math.sin(S.t*8)*1.5;g.strokeStyle='#ffe040';g.beginPath();g.arc(q.x,q.y,r,0,7);g.stroke();}}
    // 碎片
    for(const s of shards){
      if(s.out){if(s.fly>0){g.globalAlpha=s.fly;const k=(1-s.fly)*40;const [tx,ty]=tip(s);g.strokeStyle='#bfe8f0';g.lineWidth=2;g.beginPath();g.moveTo(tx+k*s.ux-s.ux*8,ty+k*s.uy-s.uy*8-k*.5);g.lineTo(tx+k*s.ux,ty+k*s.uy-k*.5);g.stroke();g.globalAlpha=1;}continue;}
      const [tx,ty]=tip(s);p('#a02020',s.bx-1,s.by,3,2);
      g.strokeStyle='#bfe8f0';g.lineWidth=3;g.beginPath();g.moveTo(s.bx,s.by);g.lineTo(tx,ty);g.stroke();
      g.strokeStyle='#ffffff';g.lineWidth=1;g.beginPath();g.moveTo(s.bx+s.uy,s.by-s.ux);g.lineTo(tx+s.uy,ty-s.ux);g.stroke();
      if(S.phase==='shards'&&!M2.grab){const r=3+Math.sin(S.t*7)*1;g.strokeStyle='rgba(255,230,80,.8)';g.beginPath();g.arc(tx,ty,r,0,7);g.stroke();}
    }
    // 疼痛条
    p('#2b1b12',58,6,176,10);p('#5a1a14',60,8,172,6);const pc=S.pain/100;p(pc>.7?'#ff3a2a':pc>.4?'#f0a030':'#f0d040',60,8,172*pc,6);p('#ffffff',60,8,172*pc,1);
    // 工具光标
    const x=M2.x,y=M2.y;
    if(S.phase==='shards'){g.strokeStyle='#c8ccd0';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y+16);g.moveTo(x+2,y);g.lineTo(x+16,y+14);g.stroke();p('#7a828a',x+13,y+13,4,4);}
    else if(S.phase==='clean'){p('#f0ece0',x+2,y+2,2,14);p('#ffffff',x-1,y-1,6,5);p('#8ac0ea',x,y,3,2);}
    else{g.strokeStyle='#c8ccd0';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+10,y+12);g.stroke();g.strokeStyle='#1a1a1a';g.beginPath();g.moveTo(x+10,y+12);g.quadraticCurveTo(x+22,y+8,x+20,y+22);g.stroke();}
    if(S.flash>0){g.fillStyle=`rgba(255,40,30,${S.flash})`;g.fillRect(0,0,LW,LH);}
    if(S.done){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(0,0,LW,LH);}
  }
  function hint(){
    if(S.failed)return '病人疼晕过去了……治疗失败，药品已经用掉。';
    if(S.done)return '缝合完成！伤口处理好了。';
    const why=S.miss>0?`（${S.missT}）`:'';
    if(S.phase==='shards')return `1/3 拔出玻璃碎片：按住碎片尖端，顺着它的方向慢慢往外拉 ${why}`;
    if(S.phase==='clean')return `2/3 消毒：按住鼠标，用酒精棉把伤口周围的脏东西擦干净 ${why}`;
    return `3/3 缝合：按顺序点击闪烁的针脚（${si}/${pts.length}） ${why}`;
  }
  function destroy(){cv.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);}
  return {update,draw,hint,destroy,S,dbg:{shards,dirt,pts,tip}};
}

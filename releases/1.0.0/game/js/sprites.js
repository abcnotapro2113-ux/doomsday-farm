'use strict';
/* 末日农场 · 像素美术（全部由代码绘制的原创素材） */
const TS = 16;

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let SR = mulberry32(20261204);
const sr = () => SR();
const sri = (a, b) => a + Math.floor(SR() * (b - a + 1));

function mk(w, h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function paint(w, h, fn){const c=mk(w,h);const g=c.getContext('2d');const p=(col,x,y,ww=1,hh=1)=>{g.fillStyle=col;g.fillRect(x|0,y|0,ww|0,hh|0);};fn(p,g,c);return c;}
function rgb(h){const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255];}
function outline(c, col='#2b1b12'){
  const w=c.width,h=c.height,g=c.getContext('2d'),id=g.getImageData(0,0,w,h),d=id.data;
  const a=new Uint8Array(w*h);for(let i=0;i<w*h;i++)a[i]=d[i*4+3]>40?1:0;
  const [r,gg,b]=rgb(col);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(a[i])continue;
    if((x>0&&a[i-1])||(x<w-1&&a[i+1])||(y>0&&a[i-w])||(y<h-1&&a[i+w])){d[i*4]=r;d[i*4+1]=gg;d[i*4+2]=b;d[i*4+3]=255;}}
  g.putImageData(id,0,0);return c;
}
function mirror(c){const m=mk(c.width,c.height),g=m.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return m;}
function tint(c,col,alpha){const m=mk(c.width,c.height),g=m.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=alpha;g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return m;}
function disc(p,col,cx,cy,r){for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){if((x+.5-cx)**2+(y+.5-cy)**2<=r*r)p(col,x,y);}}
// 一团团的球形叶簇 / 石块，带光影
function clumps(p,list,pal,noise=.28){
  let x0=999,y0=999,x1=-999,y1=-999;
  for(const c of list){x0=Math.min(x0,Math.floor(c.x-c.r));y0=Math.min(y0,Math.floor(c.y-c.r));x1=Math.max(x1,Math.ceil(c.x+c.r));y1=Math.max(y1,Math.ceil(c.y+c.r));}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let best=null;
    for(const c of list){const dx=x+.5-c.x,dy=y+.5-c.y;if(dx*dx+dy*dy<=c.r*c.r&&(!best||c.y>best.y))best=c;}
    if(!best)continue;
    const dx=(x+.5-best.x)/best.r,dy=(y+.5-best.y)/best.r,d=Math.hypot(dx,dy);
    let s=dx*.5+dy*.8+(sr()-.5)*noise;if(d>.8&&dy>.1)s+=.5;
    p(s<-.62?pal[0]:s<-.12?pal[1]:s<.42?pal[2]:pal[3],x,y);
  }
}

const PAL = {
  leaf:['#a8dc5e','#72b843','#4c9236','#2d6630'],
  aut:['#f7cf62','#eb9a3c','#c8662c','#8a3d22'],
  pine:['#7cbc5c','#4f9346','#317040','#1f4c2e'],
  bush:['#98d258','#64aa40','#408636','#295d2b'],
  rock:['#dcd8cf','#b3ada2','#8b857a','#625d55'],
};

/* ---------- 自然物 ---------- */
function sprOak(autumn){
  return outline(paint(32,46,p=>{
    const B='#6e4423',L='#8f5c2f',D='#4a2c16';
    p(B,13,26,6,17);p(L,13,26,2,17);p(D,18,26,1,17);
    p(B,11,41,10,2);p(L,11,41,2,1);p(D,19,42,3,1);p(D,10,42,2,1);
    for(let i=0;i<5;i++)p(D,14+sri(0,3),28+sri(0,12),1,2);
    const j=()=>(sr()-.5)*1.6;
    clumps(p,[{x:11,y:9,r:5.5},{x:21,y:9,r:5.5},{x:16+j(),y:13+j(),r:10.5},{x:9+j(),y:18+j(),r:7.5},{x:23+j(),y:18+j(),r:7.5},{x:16+j(),y:23.5,r:8}],autumn?PAL.aut:PAL.leaf);
    if(!autumn&&sr()<.5)for(let i=0;i<4;i++){const x=sri(7,24),y=sri(10,26);p('#e8504a',x,y);p('#ff9a8a',x,y-1);}
  }));
}
function sprPine(){
  return outline(paint(32,48,p=>{
    p('#5e3a1e',14,38,4,8);p('#7a4c28',14,38,1,8);p('#3e2512',17,38,1,8);
    const layers=[[3,15,6],[10,24,9],[18,33,12],[26,41,14]];
    for(const [t,b,hw] of layers){
      for(let y=t;y<=b;y++){
        const f=(y-t)/(b-t);const w=Math.max(1,Math.round(hw*f+1));
        for(let x=16-w;x<16+w;x++){
          if(y>=b-1&&((x+y)%3===0))continue;
          const dx=(x+.5-16)/w;const s=dx*.75+(f-.5)*.5+(sr()-.5)*.3;
          p(s<-.45?PAL.pine[0]:s<0?PAL.pine[1]:s<.45?PAL.pine[2]:PAL.pine[3],x,y);
        }
      }
    }
  }));
}
function sprStump(){return outline(paint(16,16,p=>{p('#7a4a25',4,8,8,5);p('#5a3418',10,8,2,5);p('#c99a5e',4,6,8,3);p('#c99a5e',5,5,6,1);p('#a8743f',6,6,4,2);p('#d8ae74',7,6,2,1);p('#5a3418',3,12,10,1);}));}
function sprRock(ore,big){
  return outline(paint(16,16,p=>{
    clumps(p,big?[{x:8,y:8,r:6.5},{x:4.5,y:10.5,r:4.5},{x:11.5,y:10.5,r:4.5}]:[{x:8,y:9,r:5.2},{x:5,y:11,r:3.8},{x:11,y:11,r:3.8}],PAL.rock,.2);
    p('#625d55',7,8,1,2);p('#625d55',8,10,1,1);
    if(ore)for(const [x,y] of [[5,10],[9,7],[11,11],[7,12]]){p('#d97a3a',x,y);p('#ffc36b',x,y-1);}
  }));
}
function sprBush(berries){
  return outline(paint(16,16,p=>{
    clumps(p,[{x:8,y:7.5,r:5.5},{x:4.5,y:10.5,r:4},{x:11.5,y:10.5,r:4}],PAL.bush,.25);
    if(berries)for(const [x,y] of [[5,7],[9,5],[11,9],[7,10],[3,10]]){p('#d23b3b',x,y,2,2);p('#ff8a8a',x,y);}
  }));
}

/* ---------- 废墟 ---------- */
function sprHouseRuin(){
  return outline(paint(32,40,p=>{
    const P1='#9b6b42',P2='#7a5030',P3='#5c3a22';
    p(P1,2,18,28,20);for(let y=20;y<38;y+=3)p(P2,2,y,28,1);
    p(P3,2,18,2,20);p(P3,28,18,2,20);
    // 坍塌的屋顶
    for(let y=4;y<=19;y++){const f=(y-4)/15,hw=Math.round(5+f*11),x0=16-hw,x1=16+hw;
      for(let x=x0;x<x1;x++){if(x>17&&y<12+((x*7)%4))continue;p(y%3===0?'#4f5d73':'#66758c',x,y);}}
    p('#2e2420',19,9,6,6);p('#2e2420',21,15,4,3);
    p('#3d3a40',0,19,32,1);
    // 门洞与窗户
    p('#2e2420',13,27,6,11);p('#1f1815',14,28,4,10);
    p('#2e2420',5,23,6,6);p('#d8eef8',5,23,1,1);p('#9b6b42',5,26,6,1);
    p('#2e2420',21,23,6,6);p('#b08050',20,24,8,2);p('#b08050',21,27,6,1);
    // 藤蔓与碎木
    for(let i=0;i<10;i++){p(sr()<.5?'#4c9236':'#72b843',2+sri(0,6),20+sri(0,16));}
    p('#8a6a4a',6,37,5,2);p('#a0a0a0',22,37,4,2);p('#7a5030',24,36,7,1);
  }));
}
function sprCar(){
  return outline(paint(32,22,p=>{
    const R1='#a5462f',R2='#7a3020',R3='#c96a45',RU='#b8743a';
    p(R1,1,6,30,11);p(R2,1,14,30,3);p(R3,1,6,30,1);
    p(R1,7,1,17,6);p(R3,7,1,17,1);
    p('#3d4a5a',9,2,6,4);p('#3d4a5a',17,2,6,4);p('#dfe8ee',10,2,2,1);p('#dfe8ee',20,4,1,1);p('#dfe8ee',19,3,1,1);
    p(RU,4,9,4,3);p(RU,22,11,5,2);p(RU,14,8,2,2);
    p('#e8d8a0',29,8,2,2);p('#5a5a5a',0,12,2,2);
    p('#1e1e22',4,16,6,5);p('#1e1e22',22,17,6,4);p('#555',6,18,2,1);p('#555',24,18,2,1);
  }));
}
function sprCrate(drop){
  return outline(paint(16,18,p=>{
    if(drop){
      p('#5f7a3a',1,4,14,13);p('#4a612c',1,4,14,2);p('#3a4d22',1,15,14,2);p('#3a4d22',1,9,14,1);
      p('#e8e8e0',6,7,4,1);p('#e8e8e0',7,6,2,3);p('#e8e8e0',6,12,4,1);p('#e8e8e0',7,11,2,3);
      p('#8a8a8a',1,4,2,2);p('#8a8a8a',13,4,2,2);p('#8a8a8a',1,15,2,2);p('#8a8a8a',13,15,2,2);
    } else {
      p('#b07a3e',1,4,14,13);p('#7a4e24',1,4,14,2);p('#7a4e24',1,15,14,2);p('#7a4e24',1,4,2,13);p('#7a4e24',13,4,2,13);
      for(let i=0;i<10;i++)p('#7a4e24',3+i,14-i,2,1);p('#c99a5e',3,6,10,1);
      p('#9aa0a6',1,4,1,1);p('#9aa0a6',14,4,1,1);
    }
  }));
}

/* ---------- 建筑 ---------- */
function sprWallWood(){
  return outline(paint(16,26,p=>{
    for(let i=0;i<4;i++){
      const x=i*4,top=sri(0,2);
      p('#8b5a2b',x,top+3,4,23-top);p('#b07a40',x,top+3,1,23-top);p('#5e3a1a',x+3,top+3,1,23-top);
      p('#8b5a2b',x+1,top+1,2,2);p('#b07a40',x+1,top+1,1,1);p('#d8b080',x+1,top,1,1);
    }
    p('#c8a060',0,14,16,2);p('#8a6a38',0,15,16,1);for(let x=1;x<16;x+=4)p('#6a4a20',x,14,1,2);
    p('#4a2e14',0,24,16,2);
  }),'#2b1b12');
}
function sprWallStone(){
  return outline(paint(16,24,p=>{
    p('#c4beb2',0,0,16,6);p('#d8d2c6',0,0,16,1);for(let i=0;i<5;i++)p('#aaa398',sri(0,14),sri(1,5),2,1);
    p('#9a948a',0,6,16,18);
    for(let r=0;r<5;r++){const y=6+r*4;p('#6f6a62',0,y,16,1);const off=r%2?0:4;for(let x=off;x<16;x+=8)p('#6f6a62',x,y,1,4);p('#b0aaa0',0,y+1,16,1);}
    p('#5a554e',0,22,16,2);
  }));
}
function sprGate(open){
  return outline(paint(16,26,p=>{
    for(const x of [0,13]){p('#7a4a22',x,2,3,24);p('#a06a35',x,2,1,24);p('#c08a50',x,1,3,1);}
    if(!open){
      p('#9c6a3a',3,6,10,20);for(let x=5;x<13;x+=3)p('#7a4e26',x,6,1,20);
      for(let i=0;i<9;i++)p('#6a4020',4+i,22-i*1.6,2,2);
      p('#3a3a3a',3,9,10,1);p('#3a3a3a',3,20,10,1);p('#c8c8c8',11,14,1,2);
    } else {p('#3e2a18',3,20,10,6);p('#9c6a3a',3,6,2,20);p('#7a4e26',4,6,1,20);}
    p('#4a2e14',0,24,16,2);
  }));
}
function sprTowerArrow(){
  return outline(paint(16,36,p=>{
    p('#6e4423',2,18,2,18);p('#6e4423',12,18,2,18);p('#8f5c2f',2,18,1,18);
    for(let i=0;i<8;i++){p('#5a3619',4+i,21+i*1.5,1,1);p('#5a3619',11-i,21+i*1.5,1,1);}
    p('#8b5a2b',0,14,16,4);p('#b07a40',0,14,16,1);p('#5e3a1a',0,17,16,1);
    p('#7a4e24',0,10,1,4);p('#7a4e24',15,10,1,4);p('#7a4e24',0,10,16,1);
    for(let y=0;y<=8;y++){const hw=Math.round(2+y*.8);p(y%3===2?'#8a3020':'#b5452f',8-hw,y,hw*2,1);}
    p('#d0603f',6,1,2,1);p('#5a2418',1,8,14,1);
    p('#4a2e14',2,34,12,2);
  }));
}
function sprTowerCannon(){
  return outline(paint(16,26,p=>{
    p('#8f8a80',1,8,14,17);for(let r=0;r<4;r++){const y=9+r*4;p('#6c675e',1,y,14,1);for(let x=(r%2?2:5);x<15;x+=6)p('#6c675e',x,y,1,4);p('#aaa49a',1,y+1,14,1);}
    p('#b3ada2',0,4,16,5);p('#d0cbc2',0,4,16,1);p('#3a3632',3,5,10,3);
    for(let x=0;x<16;x+=4)p('#b3ada2',x,2,2,2);
    p('#5a554e',1,23,14,2);
  }));
}
function sprSpikes(){
  return outline(paint(16,16,p=>{
    p('#6b4a2a',1,11,14,3);p('#58391e',2,13,12,1);
    for(const [x,y] of [[2,6],[7,4],[12,6],[4,9],[10,9]]){p('#8b5a2b',x,y,2,6);p('#d8c8a8',x,y-2,2,2);p('#ffffff',x,y-2,1,1);p('#5e3a1a',x+1,y,1,6);}
  }));
}
function sprTorch(){
  return outline(paint(16,22,p=>{p('#6e4423',7,8,2,13);p('#8f5c2f',7,8,1,13);p('#3a3a3a',6,7,4,2);p('#4a2e14',5,20,6,2);}));
}
function sprPlot(wet){
  return paint(16,16,p=>{
    const b=wet?'#5e3a22':'#8b5a33',d=wet?'#47291a':'#6e4426',l=wet?'#6e4630':'#a06a40';
    p(b,0,0,16,16);for(let y=2;y<16;y+=4){p(d,1,y,14,1);p(l,1,y+1,14,1);}
    p(d,0,0,16,1);p(d,0,0,1,16);p(l,15,0,1,16);p(l,0,15,16,1);
    if(wet){p('#8fb8d8',4,5);p('#8fb8d8',11,9);}
  });
}
function sprCrop(s){
  const c=paint(16,16,p=>{
    if(s===0){p('#d8b878',5,7);p('#d8b878',9,9);p('#d8b878',7,11);return;}
    const g1='#7cc04a',g2='#4c9236',g3='#a8dc5e';
    if(s===1){p(g2,7,9,1,3);p(g1,5,8,2,1);p(g1,8,7,2,1);p(g3,9,7);}
    if(s===2){p(g2,7,6,2,6);p(g1,4,6,3,2);p(g1,9,4,3,2);p(g1,3,9,3,2);p(g1,10,8,3,2);p(g3,10,4);p(g3,4,6);}
    if(s===3){p(g2,7,3,2,7);p(g1,3,3,4,2);p(g1,9,1,4,2);p(g1,2,6,4,2);p(g1,10,5,4,2);p(g3,11,1);p(g3,3,3);
      p('#f2e6ee',5,9,6,4);p('#e0b8cc',5,12,6,1);p('#c4528a',5,9,6,1);p('#ffffff',6,10);}
  });
  return s===0?c:outline(c,'#22331a');
}
function sprCabin(){
  return outline(paint(48,50,p=>{
    const W1='#b8804a',W2='#9a6535',W3='#7a4c26',R1='#c4503a',R2='#9c3a2a',R3='#e0704f';
    p(W1,3,25,42,24);for(let y=27;y<49;y+=3)p(W2,3,y,42,1);p(W3,3,25,2,24);p(W3,43,25,2,24);p(W3,3,48,42,1);
    p('#8a8580',33,0,6,14);p('#a8a39c',33,0,2,14);p('#5e5a55',32,0,8,2);
    for(let y=4;y<=27;y++){const f=(y-4)/23,hw=Math.round(8+f*16),x0=24-hw,x1=24+hw;
      p(y%3===0?R2:R1,x0,y,x1-x0,1);if(y%3===1)for(let x=x0+(((y/3)|0)%2)*2;x<x1;x+=4)p(R2,x,y,1,1);p(R3,x0,y,1,1);}
    p('#6b2a1e',0,27,48,2);p(R3,17,4,14,1);
    p('#4a2a12',19,33,10,16);p('#7a4a22',20,34,8,15);p('#6a3d1c',23,34,1,15);p('#f0c040',26,41,1,1);
    p('#9a958c',18,48,12,1);
    for(const wx of [7,32]){p('#e8dcb8',wx,32,9,8);p('#8fc8e6',wx+1,33,7,6);p('#e8dcb8',wx+4,33,1,6);p('#e8dcb8',wx+1,36,7,1);p('#c8eaf8',wx+1,33,2,1);
      p('#7a4a22',wx-1,40,11,2);for(let i=0;i<4;i++)p(['#f07090','#f0d040','#f07090','#a070e0'][i],wx+i*2+1,39);}
  }));
}

/* ---------- 人物 ---------- */
const SIZES={
  n:{W:16,H:24,hw:8,hh:8,bw:8,bh:7,lh:4,sh:2,aw:1},
  b:{W:24,H:30,hw:10,hh:9,bw:14,bh:10,lh:4,sh:2,aw:3},
  x:{W:32,H:40,hw:12,hh:11,bw:20,bh:13,lh:6,sh:3,aw:4},
};
function drawChar(o,dir,fr){
  const S=SIZES[o.size||'n'],side=dir>=2,up=dir===1;
  const c=paint(S.W,S.H,p=>{
    const cx=S.W>>1,feet=S.H-2,shoeTop=feet-S.sh+1,legTop=shoeTop-S.lh,bodyTop=legTop-S.bh,headTop=bodyTop-S.hh;
    const step=fr===0?0:fr===1?1:-1,lw=(S.bw>>1)-1,Z=o.zombie;
    // 腿
    if(!side){
      const lx=cx-lw,rx=cx,ll=step===1?1:0,rl=step===-1?1:0;
      p(o.pants,lx,legTop,lw,S.lh-ll);p(o.shoes,lx,shoeTop-ll,lw,S.sh);
      p(o.pants,rx,legTop,lw,S.lh-rl);p(o.shoes,rx,shoeTop-rl,lw,S.sh);
      p(o.pantsD,rx+lw-1,legTop,1,S.lh-rl);
    } else {
      const bx=cx-(lw>>1)-1;
      if(step===1){p(o.pantsD,bx+2,legTop,lw,S.lh);p(o.shoes,bx+2,shoeTop,lw,S.sh);p(o.pants,bx-2,legTop,lw,S.lh);p(o.shoes,bx-3,shoeTop,lw+1,S.sh);}
      else{const o2=step===-1?1:0;p(o.pants,bx,legTop,lw+1,S.lh);p(o.shoes,bx-1,shoeTop-o2,lw+2,S.sh);}
    }
    // 身体
    const bw=side?S.bw-2:S.bw,bx=cx-(bw>>1);
    p(o.shirt,bx,bodyTop,bw,S.bh-1);p(o.shirtD,bx+bw-1,bodyTop,1,S.bh-1);p(o.shirtD,bx,bodyTop+S.bh-2,bw,1);
    p(o.pantsD,bx,bodyTop+S.bh-1,bw,1);
    if(o.apron){p(o.apron,bx+1,bodyTop+2,bw-2,S.bh-3);}
    if(Z){p(o.skin,bx+1,bodyTop+2,1,2);p('#7a1f1f',bx+bw-3,bodyTop+S.bh-4,2,1);p(o.skinD,bx+2,bodyTop+S.bh-2,1,1);}
    // 手臂
    const sw=step;
    if(!side){
      if(Z&&!up){
        p(o.shirtD,bx-S.aw+1,bodyTop+1,S.aw,S.bh-1);p(o.shirtD,bx+bw-1,bodyTop+1,S.aw,S.bh-1);
        p(o.skin,bx-S.aw+1,bodyTop+S.bh,S.aw,2);p(o.skin,bx+bw-1,bodyTop+S.bh,S.aw,2);
      } else {
        const la=sw===1?1:0,ra=sw===-1?1:0;
        p(o.shirtD,bx-S.aw,bodyTop+la,S.aw,S.bh-2);p(o.skin,bx-S.aw,bodyTop+S.bh-2+la,S.aw,1);
        p(o.shirtD,bx+bw,bodyTop+ra,S.aw,S.bh-2);p(o.skin,bx+bw,bodyTop+S.bh-2+ra,S.aw,1);
      }
    } else {
      if(Z){const ay=bodyTop+1;p(o.shirtD,bx-4,ay,6,S.aw+1);p(o.skin,bx-6,ay,2,S.aw+1);}
      else{const ax=cx-(S.aw>>1)-sw;p(o.shirtD,ax,bodyTop+1,S.aw+1,S.bh-3);p(o.skin,ax,bodyTop+S.bh-2,S.aw+1,1);}
    }
    // 头
    const hx=cx-(S.hw>>1);
    p(o.skin,hx,headTop,S.hw,S.hh);p(o.skinD,hx,headTop+S.hh-1,S.hw,1);
    const ey=headTop+(S.hh>>1)+(o.size==='n'?0:0);
    const st=o.style||0;
    // 头发
    if(st===0||st===1){
      p(o.hair,hx+1,headTop-1,S.hw-2,1);p(o.hair,hx,headTop,S.hw,2);
      if(up)p(o.hair,hx,headTop,S.hw,S.hh-2+(st===1?3:0));
      else if(!side){p(o.hair,hx,headTop+2,1,st===1?S.hh:2);p(o.hair,hx+S.hw-1,headTop+2,1,st===1?S.hh:2);p(o.hair,hx+2,headTop+2,1,1);}
      else{p(o.hair,hx+S.hw-3,headTop+2,3,st===1?S.hh+1:S.hh-4);}
      p(o.hairD,hx+1,headTop+1,S.hw-2,1);
    }
    if(st===2){
      p(o.hat,hx,headTop-1,S.hw,3);p(o.hatD,hx,headTop+1,S.hw,1);
      if(dir===0)p(o.hatD,hx-1,headTop+2,S.hw+2,1);else if(side)p(o.hatD,hx-2,headTop+2,S.hw-2,1);
      if(up)p(o.hair,hx,headTop+2,S.hw,S.hh-4);else if(side)p(o.hair,hx+S.hw-2,headTop+3,2,S.hh-5);
    }
    if(st===4){
      if(up)p(o.hair,hx,headTop+2,S.hw,S.hh-3);else if(side)p(o.hair,hx+S.hw-2,headTop+3,2,S.hh-5);else{p(o.hair,hx,headTop+3,1,2);p(o.hair,hx+S.hw-1,headTop+3,1,2);}
      p('#e8c060',hx+1,headTop-2,S.hw-2,4);p('#f6dc8a',hx+1,headTop-2,S.hw-3,1);p('#c0392b',hx+1,headTop+1,S.hw-2,1);
      p('#d4a640',hx-2,headTop+2,S.hw+4,1);p('#f0cc70',hx-2,headTop+2,S.hw+1,1);
    }
    if(st===3&&Z){p(o.hair,hx+1,headTop,2,1);p(o.hair,hx+S.hw-3,headTop+1,2,1);}
    if(o.crown){p('#f0c040',hx+1,headTop-3,S.hw-2,2);for(let x=hx+1;x<hx+S.hw-1;x+=3)p('#f0c040',x,headTop-5,1,2);p('#e04040',cx,headTop-3);}
    // 脸
    if(!up){
      const eye=o.eye||'#2a1a14';
      if(!side){const e1=cx-Math.round(S.hw/4),e2=cx+Math.round(S.hw/4)-1;p(eye,e1,ey,1,2);p(eye,e2,ey,1,2);
        if(!Z){p('#f2a0a0',e1-1,ey+2);p('#f2a0a0',e2+1,ey+2);}else{p('#3a1a1a',cx-1,ey+3,2,1);if(o.size!=='n')p('#3a1a1a',cx-2,ey+3,4,1);}
        if(o.drool)p('#9be04a',cx,ey+4,1,2);}
      else{p(eye,hx+1,ey,1,2);if(Z)p('#3a1a1a',hx,ey+3,2,1);if(o.drool)p('#9be04a',hx,ey+4,1,2);}
    }
  });
  outline(c);
  return dir===3?mirror(c):c;
}
const CHAR_CACHE=new Map();
function charSprites(o){
  const key=o.key||(o.key=JSON.stringify(o));
  let s=CHAR_CACHE.get(key);
  if(!s){
    s={n:[],f:[]};
    for(let d=0;d<4;d++){s.n[d]=[];s.f[d]=[];for(let f=0;f<3;f++){const dd=d===3?2:d;const c=d===3?mirror(s.n[2][f]):drawChar(o,dd,f);s.n[d][f]=c;s.f[d][f]=null;}}
    s.flash=(d,f)=>s.f[d][f]||(s.f[d][f]=tint(s.n[d][f],'#ffffff',.85));
    s.W=SIZES[o.size||'n'].W;s.H=SIZES[o.size||'n'].H;
    CHAR_CACHE.set(key,s);
  }
  return s;
}
const SKINS=[['#f2c79a','#d9a676'],['#e8b48a','#c99268'],['#c98d5e','#a86f45'],['#8d5a3b','#6e4229']];
const HAIRS=[['#3b2416','#2a180e'],['#6b3e1f','#4f2c14'],['#a0622a','#7a481c'],['#d8b060','#b08c40'],['#222222','#111111'],['#8a8a8a','#6a6a6a'],['#b04a2a','#8a3418']];
const SHIRTS=[['#d0573a','#a3402a'],['#3f8f8a','#2d6b67'],['#5a6fc0','#4254a0'],['#e0b040','#b88a2a'],['#7a4fa0','#5c3a7a'],['#5aa050','#3f7a3a'],['#e8e0d0','#bdb4a4'],['#c05a8a','#94406a']];
const PANTS=[['#3b5ba8','#2c4580'],['#5a4a3a','#433628'],['#4a4a52','#35353c'],['#6a5a8a','#4f4268']];
function randomLook(rng){
  const pick=a=>a[Math.floor(rng()*a.length)];
  const sk=pick(SKINS),hr=pick(HAIRS),sh=pick(SHIRTS),pa=pick(PANTS);
  const style=[0,0,1,1,2][Math.floor(rng()*5)];
  const hat=pick([['#5a6a3a','#46542c'],['#a03a2a','#7a2a1e'],['#3a4a6a','#2a3650'],['#c8a060','#a07e44']]);
  return {skin:sk[0],skinD:sk[1],hair:hr[0],hairD:hr[1],shirt:sh[0],shirtD:sh[1],pants:pa[0],pantsD:pa[1],shoes:'#4a2f1c',style,hat:hat[0],hatD:hat[1]};
}
const PLAYER_LOOK={skin:'#f2c79a',skinD:'#d9a676',hair:'#6b3e1f',hairD:'#4f2c14',shirt:'#d0573a',shirtD:'#a3402a',pants:'#3b5ba8',pantsD:'#2c4580',shoes:'#4a2f1c',style:4};
const MERCHANT_LOOK={skin:'#e8b48a',skinD:'#c99268',hair:'#d8d8d8',hairD:'#aaaaaa',shirt:'#6a3a8a',shirtD:'#4e2a68',pants:'#4a3a5a',pantsD:'#36293f',shoes:'#3a2a1c',style:2,hat:'#4e2a68',hatD:'#3a1e4e',apron:'#c8a060'};
const ZLOOK={
  walker:[{skin:'#8fb36d',skinD:'#6f9152'},{skin:'#9aab7a',skinD:'#7a8a5e'},{skin:'#a3b886',skinD:'#82976a'}],
};
function zombieLook(type,rng){
  const pick=a=>a[Math.floor(rng()*a.length)];
  const sh=pick([['#6b6f8a','#4f5268'],['#7a5a4a','#5a4236'],['#5a7a6a','#42594d'],['#8a7a5a','#665a42'],['#7a4a4a','#5a3636']]);
  const pa=pick([['#3e4a5e','#2c3544'],['#4a3e30','#362d22'],['#4a4a4a','#363636']]);
  let o={zombie:true,shirt:sh[0],shirtD:sh[1],pants:pa[0],pantsD:pa[1],shoes:'#2e2a26',style:3,hair:'#3a3a2a',hairD:'#2a2a1e',eye:'#d83a2a',size:'n'};
  const sk=pick(ZLOOK.walker);o.skin=sk.skin;o.skinD=sk.skinD;
  if(type==='runner'){o.skin='#b8c4a0';o.skinD='#95a080';o.shirt='#5a4a6a';o.shirtD='#43374f';o.eye='#ff4a3a';o.style=0;o.hair='#4a4a3a';}
  if(type==='spitter'){o.skin='#b5c44e';o.skinD='#909c3a';o.shirt='#6a7a3a';o.shirtD='#4f5c2a';o.drool=true;o.eye='#f0e040';}
  if(type==='brute'){o.size='b';o.skin='#7d9d62';o.skinD='#5f7d48';o.shirt='#5d4a3a';o.shirtD='#45372b';}
  if(type==='boss'){o.size='x';o.skin='#6e8c5e';o.skinD='#506c44';o.shirt='#6a2a2a';o.shirtD='#4e1e1e';o.crown=true;o.eye='#ff3020';}
  return o;
}

/* ---------- 工具与图标 ---------- */
function sprTool(t){
  return outline(paint(16,16,p=>{
    const H='#8f5c2f',HD='#6e4423',M='#b8c0c8',MD='#7a828a';
    if(t!=='can'&&t!=='rod')for(let i=0;i<9;i++)p(i%3?H:HD,3+i,13-i);
    if(t==='axe'){p(M,9,1,4,5);p(MD,12,1,1,5);p('#e8eef2',9,1,1,4);}
    if(t==='pick'){for(let i=0;i<4;i++){p(M,7+i,2-((i>1)?0:0)+i*0,1,1);}p(M,6,3,3,1);p(M,8,2,4,2);p(M,12,3,2,2);p(M,13,5,1,2);p(M,5,4,1,2);p(MD,9,3,3,1);}
    if(t==='sword'){for(let i=0;i<7;i++){p('#dfe6ec',8+i,8-i);p(MD,9+i,8-i);}p('#c8a040',6,9,4,1);p('#c8a040',8,7,1,4);}
    if(t==='hoe'){p(M,10,1,4,3);p(MD,13,1,1,5);}
    if(t==='can'){p('#6a8aa8',3,7,8,6);p('#8aaccc',3,7,8,1);p('#4a6a88',3,12,8,1);p('#6a8aa8',11,8,3,1);p('#6a8aa8',13,6,1,2);p('#4a6a88',5,5,4,2);}
    if(t==='rod'){for(let i=0;i<12;i++)p(i<4?HD:H,2+i,14-i);p('#c8c8c8',13,2,1,1);}
    if(t==='sling'){p(H,6,7,2,8);p(H,4,3,2,5);p(H,8,3,2,5);p(H,5,6,4,2);p('#c8a080',4,3,6,1);}
  }));
}
function sprIcon(n){
  const c=paint(16,16,p=>{
    switch(n){
      case 'wood':p('#9b6a35',3,4,10,4);p('#7a4e24',3,7,10,1);p('#e0b878',12,4,3,4);p('#b8894a',13,5,1,2);
        p('#9b6a35',1,9,10,4);p('#7a4e24',1,12,10,1);p('#e0b878',10,9,3,4);p('#b8894a',11,10,1,2);break;
      case 'stone':clumps(p,[{x:8,y:9,r:5.5},{x:5,y:11,r:3.5},{x:11,y:11,r:3.5}],PAL.rock,.1);break;
      case 'scrap':disc(p,'#8a949c',8,8,5.6);for(const [x,y] of [[7,1],[7,13],[1,7],[13,7],[3,3],[11,3],[3,11],[11,11]])p('#8a949c',x,y,2,2);disc(p,'#b8c2ca',7,7,3);disc(p,'#3a3a3a',8,8,1.6);p('#c0703a',10,10,2,1);p('#c0703a',4,9,1,2);break;
      case 'food':disc(p,'#d8402f',8,9.5,5.3);disc(p,'#ff7a5a',6,7.5,1.6);p('#a02a20',10,13,2,1);p('#6e4423',8,2,1,3);p('#5aa040',9,2,3,2);break;
      case 'seed':p('#e8cf98',3,2,10,12);p('#c8a868',3,2,10,2);p('#c8a868',12,2,1,12);p('#4c9236',7,6,2,6);p('#7cc04a',5,6,2,2);p('#7cc04a',9,5,2,2);p('#a07a40',4,12,8,1);break;
      case 'fish':p('#5aa0d8',3,6,9,5);p('#8ac0ea',4,6,7,1);p('#3a78b0',3,10,9,1);p('#5aa0d8',12,5,3,2);p('#5aa0d8',12,9,3,2);p('#5aa0d8',12,7,1,2);p('#ffffff',5,7);p('#1a1a1a',5,8);break;
      case 'heart':p('#e0403a',2,4,5,5);p('#e0403a',9,4,5,5);p('#e0403a',3,9,10,2);p('#e0403a',5,11,6,2);p('#e0403a',7,13,2,1);p('#ff9a8a',3,5,2,2);p('#a02a20',10,9,3,1);break;
      case 'house':for(let y=2;y<8;y++)p('#c4503a',8-(y-1)-1,y,(y-1)*2+2,1);p('#b8804a',3,8,10,6);p('#7a4a22',7,10,3,4);p('#8fc8e6',4,9,2,2);break;
      case 'person':disc(p,'#f2c79a',8,5,3.2);p('#6b3e1f',5,2,6,2);p('#3f8f8a',3,9,10,5);p('#2d6b67',3,13,10,1);break;
      case 'sun':disc(p,'#ffd040',8,8,4.5);disc(p,'#fff0a0',7,7,1.6);for(const [x,y] of [[7,0],[7,14],[0,7],[14,7],[2,2],[12,2],[2,12],[12,12]])p('#ffb020',x,y,2,2);break;
      case 'moon':disc(p,'#f0f0d0',8,8,5.5);disc(p,'rgba(0,0,0,0)',10,6,4.5);break;
      case 'skull':disc(p,'#eeeae0',8,7,5);p('#eeeae0',5,10,6,4);p('#2a1a14',5,6,2,3);p('#2a1a14',9,6,2,3);p('#2a1a14',8,10,1,1);p('#2a1a14',6,13,1,1);p('#2a1a14',9,13,1,1);break;
      case 'hammer':for(let i=0;i<8;i++)p('#8f5c2f',4+i,13-i);p('#9aa0a6',8,2,7,4);p('#c8ccd0',8,2,7,1);break;
      case 'wrench':for(let i=0;i<8;i++)p('#9aa0a6',3+i,13-i,2,2);disc(p,'#9aa0a6',12,4,3);p('rgba(0,0,0,0)',12,2,2,3);break;
      case 'x':for(let i=0;i<10;i++){p('#d83a2a',3+i,3+i,2,2);p('#d83a2a',12-i,3+i,2,2);}break;
      case 'zombie':disc(p,'#8fb36d',8,6,4);p('#d83a2a',6,5,1,2);p('#d83a2a',9,5,1,2);p('#6b6f8a',4,10,8,5);break;
    }
  });
  if(n==='moon'){const g=c.getContext('2d');g.globalCompositeOperation='destination-out';g.beginPath();g.arc(10.5,6.5,4.5,0,7);g.fill();}
  return outline(c);
}
const ICON_URL={};
function iconURL(n){if(!ICON_URL[n]){ICON_URL[n]=SPR.icon[n].toDataURL();}return ICON_URL[n];}
function canvasURL(c){return c.toDataURL();}

/* ---------- 汇总 ---------- */
const SPR={};
function buildSprites(){
  SR=mulberry32(20261204);
  SPR.oak=[0,1,2,3].map(()=>sprOak(false));
  SPR.aut=[0,1].map(()=>sprOak(true));
  SPR.pine=[0,1,2].map(()=>sprPine());
  SPR.stump=sprStump();
  SPR.rock=[sprRock(false,false),sprRock(false,true)];
  SPR.ore=sprRock(true,false);
  SPR.bush=[sprBush(false),sprBush(true)];
  SPR.house=sprHouseRuin();SPR.car=sprCar();SPR.crate=sprCrate(false);SPR.drop=sprCrate(true);
  for(const k of ['house','car','crate','drop'])SPR[k+'S']=tint(SPR[k],'#2a2030',.38);
  SPR.wall_wood=[0,1,2].map(()=>sprWallWood());
  SPR.wall_stone=sprWallStone();SPR.gate=sprGate(false);SPR.gateOpen=sprGate(true);
  SPR.tower_arrow=sprTowerArrow();SPR.tower_cannon=sprTowerCannon();SPR.spikes=sprSpikes();SPR.torch=sprTorch();
  SPR.plot=sprPlot(false);SPR.plotWet=sprPlot(true);
  SPR.crop=[0,1,2,3].map(sprCrop);
  SPR.cabin=sprCabin();
  SPR.tool={};for(const t of ['axe','pick','sword','hoe','can','rod','sling'])SPR.tool[t]=sprTool(t);
  SPR.icon={};for(const n of ['wood','stone','scrap','food','seed','fish','heart','house','person','sun','moon','skull','hammer','wrench','x','zombie'])SPR.icon[n]=sprIcon(n);
  SPR.shadow=paint(14,5,p=>{p('rgba(0,0,0,.28)',2,0,10,5);p('rgba(0,0,0,.28)',0,1,14,3);});
  SPR.shadowBig=paint(26,7,p=>{p('rgba(0,0,0,.3)',3,0,20,7);p('rgba(0,0,0,.3)',0,2,26,3);});
}

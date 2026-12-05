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
function shade(h,f){const c=rgb(h).map(v=>Math.max(0,Math.min(255,Math.round(f>0?v+(255-v)*f:v*(1+f)))));return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');}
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
const PAL={
  leaf:['#a8dc5e','#72b843','#4c9236','#2d6630'],aut:['#f7cf62','#eb9a3c','#c8662c','#8a3d22'],
  pine:['#7cbc5c','#4f9346','#317040','#1f4c2e'],bush:['#98d258','#64aa40','#408636','#295d2b'],rock:['#dcd8cf','#b3ada2','#8b857a','#625d55'],
};

/* ================= 自然 ================= */
function sprOak(autumn){
  return outline(paint(32,46,p=>{
    const B='#6e4423',L='#8f5c2f',D='#4a2c16';
    p(B,13,26,6,17);p(L,13,26,2,17);p(D,18,26,1,17);p(B,11,41,10,2);p(L,11,41,2,1);p(D,19,42,3,1);p(D,10,42,2,1);
    for(let i=0;i<5;i++)p(D,14+sri(0,3),28+sri(0,12),1,2);
    const j=()=>(sr()-.5)*1.6;
    clumps(p,[{x:11,y:9,r:5.5},{x:21,y:9,r:5.5},{x:16+j(),y:13+j(),r:10.5},{x:9+j(),y:18+j(),r:7.5},{x:23+j(),y:18+j(),r:7.5},{x:16+j(),y:23.5,r:8}],autumn?PAL.aut:PAL.leaf);
    if(!autumn&&sr()<.5)for(let i=0;i<4;i++){const x=sri(7,24),y=sri(10,26);p('#e8504a',x,y);p('#ff9a8a',x,y-1);}
  }));
}
function sprPine(){
  return outline(paint(32,48,p=>{
    p('#5e3a1e',14,38,4,8);p('#7a4c28',14,38,1,8);p('#3e2512',17,38,1,8);
    for(const [t,b,hw] of [[3,15,6],[10,24,9],[18,33,12],[26,41,14]])for(let y=t;y<=b;y++){
      const f=(y-t)/(b-t),w=Math.max(1,Math.round(hw*f+1));
      for(let x=16-w;x<16+w;x++){if(y>=b-1&&((x+y)%3===0))continue;const dx=(x+.5-16)/w,s=dx*.75+(f-.5)*.5+(sr()-.5)*.3;p(s<-.45?PAL.pine[0]:s<0?PAL.pine[1]:s<.45?PAL.pine[2]:PAL.pine[3],x,y);}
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

/* ================= 野外废墟 ================= */
function sprHouseRuin(){
  return outline(paint(32,40,p=>{
    const P1='#9b6b42',P2='#7a5030',P3='#5c3a22';
    p(P1,2,18,28,20);for(let y=20;y<38;y+=3)p(P2,2,y,28,1);p(P3,2,18,2,20);p(P3,28,18,2,20);
    for(let y=4;y<=19;y++){const f=(y-4)/15,hw=Math.round(5+f*11),x0=16-hw,x1=16+hw;
      for(let x=x0;x<x1;x++){if(x>17&&y<12+((x*7)%4))continue;p(y%3===0?'#4f5d73':'#66758c',x,y);}}
    p('#2e2420',19,9,6,6);p('#2e2420',21,15,4,3);p('#3d3a40',0,19,32,1);
    p('#6b3f1e',12,27,8,11);p('#8a5a2e',13,28,6,10);p('#f0c040',17,33,1,1);
    p('#2e2420',5,23,6,6);p('#d8eef8',5,23,1,1);p('#9b6b42',5,26,6,1);
    p('#2e2420',22,23,6,6);p('#b08050',21,24,8,2);p('#b08050',22,27,6,1);
    for(let i=0;i<10;i++)p(sr()<.5?'#4c9236':'#72b843',2+sri(0,6),20+sri(0,16));
    p('#8a6a4a',5,37,5,2);p('#a0a0a0',22,37,4,2);
  }));
}
function sprMarket(){
  return outline(paint(48,40,p=>{
    p('#c8c0b0',1,14,46,25);p('#a8a090',1,37,46,2);p('#b0a898',1,14,2,25);p('#b0a898',45,14,2,25);
    p('#5a6a7a',0,10,48,5);p('#7a8a9a',0,10,48,1);
    for(let x=2;x<46;x+=4){p(x%8===2?'#d8402f':'#f0e8d8',x,15,4,4);}p('#8a2a20',2,19,44,1);
    p('#3a5a7a',4,22,16,12);p('#6a9aca',5,23,14,10);p('#c8e8f8',6,24,3,2);p('#2e2420',13,23,5,7);
    p('#3a5a7a',28,22,16,12);p('#6a9aca',29,23,14,10);p('#c8e8f8',30,24,3,2);
    p('#e0b040',30,28,3,3);p('#d8402f',35,27,3,4);p('#62c44a',39,28,3,3);
    p('#4a4a4a',21,22,6,17);p('#2a2a2a',22,23,4,15);
    p('#e8e0d0',14,4,20,7);p('#d8402f',15,5,18,5);p('#ffffff',17,6,2,3);p('#ffffff',21,6,2,3);p('#ffffff',25,6,2,3);p('#ffffff',29,6,2,3);
    p('#6a6a6a',16,11,2,3);p('#6a6a6a',30,11,2,3);
    for(let i=0;i<8;i++)p('#4c9236',sri(1,46),sri(30,37));
    p('#2e2420',34,25,4,3);
  }));
}
function sprClinic(){
  return outline(paint(48,40,p=>{
    p('#e8e8e0',1,12,46,27);p('#c8c8c0',1,37,46,2);p('#d0d0c8',1,12,2,27);
    p('#7a8a9a',0,9,48,4);p('#9aaaba',0,9,48,1);
    p('#d8402f',21,0,6,10);p('#d8402f',18,3,12,4);p('#ffffff',19,4,10,2);p('#ffffff',23,1,2,8);
    for(const wx of [5,33]){p('#5a7a9a',wx,17,10,9);p('#a8d0e8',wx+1,18,8,7);p('#e8f8ff',wx+1,18,2,1);p('#5a7a9a',wx+5,18,1,7);}
    p('#3a6a9a',20,24,8,15);p('#5a8aba',21,25,6,14);p('#e8f0f8',22,26,4,3);
    p('#2e2420',36,20,4,4);p('#c04040',8,30,12,2);p('#c04040',32,30,12,2);
    for(let i=0;i<7;i++)p('#4c9236',sri(1,46),sri(31,37));
  }));
}
function sprCar(){
  return outline(paint(32,22,p=>{
    const R1='#a5462f',R2='#7a3020',R3='#c96a45',RU='#b8743a';
    p(R1,1,6,30,11);p(R2,1,14,30,3);p(R3,1,6,30,1);p(R1,7,1,17,6);p(R3,7,1,17,1);
    p('#3d4a5a',9,2,6,4);p('#3d4a5a',17,2,6,4);p('#dfe8ee',10,2,2,1);p('#dfe8ee',20,4,1,1);p('#dfe8ee',19,3,1,1);
    p(RU,4,9,4,3);p(RU,22,11,5,2);p(RU,14,8,2,2);p('#e8d8a0',29,8,2,2);p('#5a5a5a',0,12,2,2);
    p('#1e1e22',4,16,6,5);p('#1e1e22',22,17,6,4);p('#555',6,18,2,1);p('#555',24,18,2,1);
  }));
}
function sprCrate(drop){
  return outline(paint(16,18,p=>{
    if(drop){p('#5f7a3a',1,4,14,13);p('#4a612c',1,4,14,2);p('#3a4d22',1,15,14,2);p('#3a4d22',1,9,14,1);
      p('#e8e8e0',6,7,4,1);p('#e8e8e0',7,6,2,3);p('#e8e8e0',6,12,4,1);p('#e8e8e0',7,11,2,3);
      for(const [x,y] of [[1,4],[13,4],[1,15],[13,15]])p('#8a8a8a',x,y,2,2);}
    else{p('#b07a3e',1,4,14,13);p('#7a4e24',1,4,14,2);p('#7a4e24',1,15,14,2);p('#7a4e24',1,4,2,13);p('#7a4e24',13,4,2,13);
      for(let i=0;i<10;i++)p('#7a4e24',3+i,14-i,2,1);p('#c99a5e',3,6,10,1);}
  }));
}

/* ================= 建筑 ================= */
function logs(p,x,y,w,h){p('#8b5a2b',x,y,w,h);p('#b07a40',x,y,1,h);p('#5e3a1a',x+w-1,y,1,h);}
function sprWallWood(){
  return outline(paint(16,26,p=>{
    for(let i=0;i<4;i++){const x=i*4,top=sri(0,2);logs(p,x,top+3,4,23-top);p('#8b5a2b',x+1,top+1,2,2);p('#d8b080',x+1,top,1,1);}
    p('#c8a060',0,14,16,2);p('#8a6a38',0,15,16,1);for(let x=1;x<16;x+=4)p('#6a4a20',x,14,1,2);p('#4a2e14',0,24,16,2);
  }));
}
function sprWallPlank(){
  return outline(paint(16,26,p=>{
    p('#7a4e24',0,10,16,16);p('#a8743f',0,8,16,3);p('#c99a5e',0,8,16,1);
    for(let r=0;r<4;r++){const y=11+r*3;p('#c08a50',0,y,16,2);p('#8a5a2e',0,y+2,16,1);}
    for(const x of [2,13])for(let r=0;r<4;r++)p('#d0d0d0',x,12+r*3,1,1);
    p('#6a4020',3,10,2,16);p('#6a4020',11,10,2,16);p('#4a2e14',0,24,16,2);
  }));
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
    for(const x of [0,13]){logs(p,x,2,3,24);p('#c08a50',x,1,3,1);}
    if(!open){p('#9c6a3a',3,6,10,20);for(let x=5;x<13;x+=3)p('#7a4e26',x,6,1,20);for(let i=0;i<9;i++)p('#6a4020',4+i,22-i*1.6,2,2);p('#3a3a3a',3,9,10,1);p('#3a3a3a',3,20,10,1);p('#c8c8c8',11,14,1,2);}
    else{p('#3e2a18',3,20,10,6);p('#9c6a3a',3,6,2,20);p('#7a4e26',4,6,1,20);}
    p('#4a2e14',0,24,16,2);
  }));
}
function sprTowerArrow(){
  return outline(paint(16,36,p=>{
    logs(p,2,18,2,18);logs(p,12,18,2,18);for(let i=0;i<8;i++){p('#5a3619',4+i,21+i*1.5,1,1);p('#5a3619',11-i,21+i*1.5,1,1);}
    p('#8b5a2b',0,14,16,4);p('#b07a40',0,14,16,1);p('#5e3a1a',0,17,16,1);p('#7a4e24',0,10,1,4);p('#7a4e24',15,10,1,4);p('#7a4e24',0,10,16,1);
    for(let y=0;y<=8;y++){const hw=Math.round(2+y*.8);p(y%3===2?'#8a3020':'#b5452f',8-hw,y,hw*2,1);}p('#d0603f',6,1,2,1);p('#5a2418',1,8,14,1);p('#4a2e14',2,34,12,2);
  }));
}
function sprTowerBallista(){
  return outline(paint(16,36,p=>{
    logs(p,1,16,3,20);logs(p,12,16,3,20);p('#5a3619',4,22,8,1);p('#5a3619',4,29,8,1);
    p('#7a4e24',0,12,16,5);p('#a8743f',0,12,16,1);p('#4a2e14',0,16,16,1);
    p('#9aa0a6',2,9,12,3);p('#c8ccd0',2,9,12,1);for(let x=2;x<14;x+=3)p('#6a7078',x,10,1,2);
    p('#4a2e14',2,34,12,2);
  }));
}
function sprTowerCannon(){
  return outline(paint(16,26,p=>{
    p('#8f8a80',1,8,14,17);for(let r=0;r<4;r++){const y=9+r*4;p('#6c675e',1,y,14,1);for(let x=(r%2?2:5);x<15;x+=6)p('#6c675e',x,y,1,4);p('#aaa49a',1,y+1,14,1);}
    p('#b3ada2',0,4,16,5);p('#d0cbc2',0,4,16,1);p('#3a3632',3,5,10,3);for(let x=0;x<16;x+=4)p('#b3ada2',x,2,2,2);p('#5a554e',1,23,14,2);
  }));
}
function sprSpikes(){
  return outline(paint(16,16,p=>{p('#6b4a2a',1,11,14,3);p('#58391e',2,13,12,1);
    for(const [x,y] of [[2,6],[7,4],[12,6],[4,9],[10,9]]){p('#8b5a2b',x,y,2,6);p('#d8c8a8',x,y-2,2,2);p('#ffffff',x,y-2,1,1);p('#5e3a1a',x+1,y,1,6);}}));
}
function sprWire(){
  return paint(16,16,p=>{
    p('#6e4423',1,4,2,11);p('#6e4423',13,4,2,11);p('#8f5c2f',1,4,1,11);
    for(const y of [6,10])for(let x=0;x<16;x++){p('#9aa0a6',x,y+((x>>1)%2),1,1);if(x%4===2){p('#c8ccd0',x,y-1);p('#c8ccd0',x,y+2);}}
  });
}
function sprTorch(){return outline(paint(16,22,p=>{p('#6e4423',7,8,2,13);p('#8f5c2f',7,8,1,13);p('#3a3a3a',6,7,4,2);p('#4a2e14',5,20,6,2);}));}
function roof(p,x0,x1,y0,y1,c1,c2,c3){for(let y=y0;y<=y1;y++){const f=(y-y0)/Math.max(1,y1-y0),inset=Math.round((1-f)*(x1-x0)*.28);p((y-y0)%3===2?c2:c1,x0+inset,y,x1-x0-inset*2,1);p(c3,x0+inset,y,1,1);}}
function sprLumber(){
  return outline(paint(32,48,p=>{
    logs(p,1,20,3,27);logs(p,28,20,3,27);roof(p,0,32,8,21,'#8a6a3a','#6a4e28','#b08a50');p('#4a3418',0,21,32,2);
    p('#5a3a1e',4,23,24,24);
    for(let r=0;r<3;r++)for(let i=0;i<4;i++){const x=6+i*6-(r%2)*3,y=36-r*5;if(x<5||x>25)continue;p('#9b6a35',x,y,6,5);disc(p,'#e0b878',x+1.5,y+2.5,2);p('#b8894a',x+1,y+2);}
    disc(p,'#b8c0c8',24,28,4);disc(p,'#7a828a',24,28,1.5);for(let a=0;a<8;a++)p('#e8eef2',Math.round(24+Math.cos(a*.8)*4),Math.round(28+Math.sin(a*.8)*4));
    p('#4a2e14',0,46,32,2);
  }));
}
function sprFishery(){
  return outline(paint(32,48,p=>{
    p('#a07a50',2,22,28,24);for(let y=24;y<46;y+=3)p('#86623e',2,y,28,1);
    roof(p,0,32,6,23,'#3a6a9a','#2a5078','#5a8aba');p('#24405e',0,23,32,2);
    p('#5a3a1e',13,32,7,14);p('#7a4e24',14,33,5,13);
    p('#e8dcb8',4,28,7,6);p('#8fc8e6',5,29,5,4);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++)p('#d8d0b8',22+i,28+j*2+(i%2));p('#c8b890',21,27,9,1);
    p('#5aa0d8',4,38,6,3);p('#3a78b0',3,39,1,1);p('#ffffff',8,39);p('#5aa0d8',22,40,6,3);
    p('#4a2e14',0,46,32,2);
  }));
}
function sprWorkshop(){
  return outline(paint(32,48,p=>{
    p('#b8804a',2,22,28,24);for(let y=24;y<46;y+=3)p('#9a6535',2,y,28,1);
    roof(p,0,32,6,23,'#7a5a3a','#5a4028','#9a7a52');p('#3e2c1c',0,23,32,2);
    p('#7a4a22',4,30,24,4);p('#a8743f',4,30,24,1);p('#5a3418',5,34,2,12);p('#5a3418',25,34,2,12);
    p('#c8ccd0',8,26,8,2);for(let x=8;x<16;x+=2)p('#7a828a',x,28);p('#6e4423',16,26,3,2);
    p('#9aa0a6',20,25,2,5);p('#6e4423',19,29,4,1);
    p('#c99a5e',10,36,10,2);p('#c99a5e',12,39,10,2);
    p('#4a2e14',0,46,32,2);
  }));
}
function sprHospital(){
  return outline(paint(48,48,p=>{
    p('#eeeee6',1,18,46,28);p('#d0d0c8',1,44,46,2);for(let y=20;y<44;y+=4)p('#dedad0',1,y,46,1);
    roof(p,0,48,6,19,'#9aa8b8','#7a8898','#b8c6d4');p('#5a6878',0,19,48,2);
    p('#d8402f',21,6,6,12);p('#d8402f',18,9,12,6);p('#ffffff',22,7,4,10);p('#ffffff',19,10,10,4);
    for(const wx of [4,36]){p('#5a7a9a',wx,24,9,8);p('#a8d0e8',wx+1,25,7,6);p('#e8f8ff',wx+1,25,2,1);}
    p('#3a6a9a',19,30,10,16);p('#5a8aba',20,31,8,15);p('#3a6a9a',23,31,2,15);p('#e8f0f8',20,32,3,3);
    p('#c04040',4,36,8,2);p('#c04040',36,36,8,2);
  }));
}
function sprDorm(){
  return outline(paint(32,48,p=>{
    p('#c8a878',2,18,28,28);for(let y=20;y<46;y+=3)p('#aa8a5c',2,y,28,1);
    roof(p,0,32,2,19,'#5a8a4a','#3f6a34','#7aaa60');p('#2f4f28',0,19,32,2);
    for(const [wx,wy] of [[5,23],[20,23],[5,33]]){p('#e8dcb8',wx,wy,7,6);p('#8fc8e6',wx+1,wy+1,5,4);p('#e8dcb8',wx+3,wy+1,1,4);}
    p('#6b3f1e',20,33,7,13);p('#8a5a2e',21,34,5,12);p('#f0c040',25,39);p('#9a958c',19,45,9,1);
  }));
}
function sprRadio(){
  return outline(paint(32,80,p=>{
    p('#8a8580',3,62,26,16);p('#a8a39c',3,62,26,1);p('#5e5a55',3,76,26,2);p('#3a5a7a',20,66,6,6);p('#6a9aca',21,67,4,4);
    for(let y=4;y<62;y++){const w=Math.round(3+(y/62)*10);p('#9aa0a6',16-w,y,1,1);p('#9aa0a6',16+w-1,y,1,1);if(y%6===0){p('#7a828a',16-w,y,w*2,1);}if(y%6<3)p('#7a828a',16-w+((y%6)*w/3|0),y,1,1);}
    p('#c8ccd0',15,0,2,6);p('#d8402f',14,0,4,2);p('#6a7078',8,20,4,3);p('#e8eef2',8,20,4,1);p('#6a7078',20,34,4,3);
  }));
}
function sprPlot(wet){
  return paint(16,16,p=>{
    const b=wet?'#5e3a22':'#8b5a33',d=wet?'#47291a':'#6e4426',l=wet?'#6e4630':'#a06a40';
    p(b,0,0,16,16);for(let y=2;y<16;y+=4){p(d,1,y,14,1);p(l,1,y+1,14,1);}p(d,0,0,16,1);p(d,0,0,1,16);p(l,15,0,1,16);p(l,0,15,16,1);
    if(wet){p('#8fb8d8',4,5);p('#8fb8d8',11,9);}
  });
}
function sprCrop(s){
  const c=paint(16,16,p=>{
    if(s===0){p('#d8b878',5,7);p('#d8b878',9,9);p('#d8b878',7,11);return;}
    const g1='#7cc04a',g2='#4c9236',g3='#a8dc5e';
    if(s===1){p(g2,7,9,1,3);p(g1,5,8,2,1);p(g1,8,7,2,1);p(g3,9,7);}
    if(s===2){p(g2,7,6,2,6);p(g1,4,6,3,2);p(g1,9,4,3,2);p(g1,3,9,3,2);p(g1,10,8,3,2);p(g3,10,4);p(g3,4,6);}
    if(s===3){p(g2,7,3,2,7);p(g1,3,3,4,2);p(g1,9,1,4,2);p(g1,2,6,4,2);p(g1,10,5,4,2);p(g3,11,1);p(g3,3,3);p('#f2e6ee',5,9,6,4);p('#e0b8cc',5,12,6,1);p('#c4528a',5,9,6,1);p('#ffffff',6,10);}
  });
  return s===0?c:outline(c,'#22331a');
}
function sprCabin(){
  return outline(paint(48,50,p=>{
    const W1='#b8804a',W2='#9a6535',W3='#7a4c26',R1='#c4503a',R2='#9c3a2a',R3='#e0704f';
    p(W1,3,25,42,24);for(let y=27;y<49;y+=3)p(W2,3,y,42,1);p(W3,3,25,2,24);p(W3,43,25,2,24);p(W3,3,48,42,1);
    p('#8a8580',33,0,6,14);p('#a8a39c',33,0,2,14);p('#5e5a55',32,0,8,2);
    for(let y=4;y<=27;y++){const f=(y-4)/23,hw=Math.round(8+f*16),x0=24-hw,x1=24+hw;p(y%3===0?R2:R1,x0,y,x1-x0,1);if(y%3===1)for(let x=x0+(((y/3)|0)%2)*2;x<x1;x+=4)p(R2,x,y,1,1);p(R3,x0,y,1,1);}
    p('#6b2a1e',0,27,48,2);p(R3,17,4,14,1);
    p('#4a2a12',19,33,10,16);p('#7a4a22',20,34,8,15);p('#6a3d1c',23,34,1,15);p('#f0c040',26,41,1,1);p('#9a958c',18,48,12,1);
    for(const wx of [7,32]){p('#e8dcb8',wx,32,9,8);p('#8fc8e6',wx+1,33,7,6);p('#e8dcb8',wx+4,33,1,6);p('#e8dcb8',wx+1,36,7,1);p('#c8eaf8',wx+1,33,2,1);
      p('#7a4a22',wx-1,40,11,2);for(let i=0;i<4;i++)p(['#f07090','#f0d040','#f07090','#a070e0'][i],wx+i*2+1,39);}
  }));
}

/* ================= 室内家具 ================= */
const FURN={
  bed:{w:1,h:2,dy:-4},hbed:{w:1,h:2,dy:-4},sofa:{w:2,h:1,dy:-6},tv:{w:1,h:1,dy:-6},table:{w:2,h:1,dy:-4},chair:{w:1,h:1,dy:-4},
  shelf:{w:1,h:1,dy:-10},wardrobe:{w:1,h:1,dy:-12},fridge:{w:1,h:1,dy:-12},stove:{w:1,h:1,dy:-5},counter:{w:1,h:1,dy:-4},
  desk:{w:2,h:1,dy:-4},plant:{w:1,h:1,dy:-6},rug:{w:2,h:2,dy:0,flat:true},shelfL:{w:3,h:1,dy:-8},register:{w:1,h:1,dy:-6},
  freezer:{w:2,h:1,dy:-4},medcab:{w:1,h:1,dy:-10},radiopart:{w:1,h:1,dy:-2},chest:{w:1,h:1,dy:-2},bag:{w:1,h:1,dy:0,flat:true},safe:{w:1,h:1,dy:-8},
};
function sprFurn(t,v){
  const F=FURN[t],w=F.w*16,h=F.h*16-F.dy;
  const c=paint(w,h,p=>{
    switch(t){
      case 'bed':case 'hbed':{const bl=t==='hbed'?'#7ab0d8':['#c84a4a','#4a7ac8','#5aa050','#c8a040'][v%4];
        if(t==='hbed'){p('#a8b0b8',1,2,14,34);p('#d8dce0',2,2,12,3);}else{p('#7a4a22',1,1,14,5);p('#9a6535',1,1,14,1);}
        p('#f0ece0',2,6,12,7);p('#ffffff',3,7,10,3);p(bl,1,12,14,22);p(shade(bl,.25),1,12,14,2);p(shade(bl,-.25),13,14,2,20);p('#5a3418',1,33,14,3);break;}
      case 'sofa':{const c1=['#8a5aa0','#5a8a7a','#b06a4a'][v%3];p(shade(c1,-.2),0,0,32,8);p(c1,1,1,30,6);p(c1,0,8,32,10);p(shade(c1,.2),3,8,12,5);p(shade(c1,.2),17,8,12,5);p(shade(c1,-.35),0,8,3,13);p(shade(c1,-.35),29,8,3,13);p('#3a2a20',2,20,3,2);p('#3a2a20',27,20,3,2);break;}
      case 'tv':p('#6e4423',2,14,12,8);p('#8f5c2f',2,14,12,1);p('#1a1a20',1,2,14,11);p('#3a4a6a',2,3,12,9);p('#8ab0e8',3,4,3,2);p('#2a2a30',7,13,2,2);break;
      case 'table':p('#9a6535',0,0,32,10);p('#b8804a',0,0,32,2);p('#7a4c26',0,9,32,2);p('#5a3418',2,11,2,9);p('#5a3418',28,11,2,9);p('#f0ece0',10,3,6,4);p('#d8402f',20,3,4,3);break;
      case 'chair':p('#7a4c26',3,0,10,9);p('#9a6535',4,1,8,7);p('#8a5a2e',2,9,12,5);p('#5a3418',3,14,2,6);p('#5a3418',11,14,2,6);break;
      case 'shelf':p('#6e4423',0,0,16,26);p('#4a2c16',1,1,14,24);for(const y of [1,9,17]){p('#8f5c2f',1,y+7,14,1);for(let x=2;x<14;x+=2)p(['#c84a4a','#4a7ac8','#e0b040','#5aa050','#a070e0'][(x+y+v)%5],x,y+1+(x%3),2,6-(x%3));}break;
      case 'wardrobe':p('#7a4c26',0,0,16,28);p('#9a6535',1,1,14,26);p('#7a4c26',7,2,2,24);p('#f0c040',5,13,1,2);p('#f0c040',10,13,1,2);p('#5a3418',0,26,16,2);break;
      case 'fridge':p('#c8ccd0',0,0,16,28);p('#e8eef2',1,1,14,26);p('#a8b0b8',1,10,14,1);p('#7a828a',12,4,1,4);p('#7a828a',12,13,1,8);p('#a8b0b8',0,26,16,2);break;
      case 'stove':p('#4a4a52',0,0,16,21);p('#6a6a72',1,1,14,6);for(const x of [3,9])disc(p,'#2a2a30',x+2,4,2);p('#2a2a30',2,9,12,9);p('#8a8a92',3,10,10,1);p('#ffa040',4,15,8,2);break;
      case 'counter':p('#c8c0b0',0,0,16,6);p('#e8e0d0',0,0,16,1);p('#9a6535',0,6,16,14);p('#7a4c26',7,7,1,12);p('#f0c040',5,12,1,1);p('#f0c040',9,12,1,1);break;
      case 'desk':p('#8a5a2e',0,0,32,8);p('#a8743f',0,0,32,1);p('#6e4423',0,8,32,12);p('#5a3418',14,9,1,10);p('#f0c040',7,13,2,1);p('#f0c040',23,13,2,1);p('#f0ece0',4,2,8,4);p('#3a3a3a',20,1,6,5);break;
      case 'plant':p('#a0583a',4,14,8,8);p('#c07050',4,14,8,1);clumps(p,[{x:8,y:7,r:4.5},{x:5,y:10,r:3},{x:11,y:10,r:3}],PAL.bush,.2);break;
      case 'rug':{const c1=['#a84040','#406aa8','#a88a40'][v%3];p(c1,1,1,30,30);p(shade(c1,.3),3,3,26,26);p(c1,5,5,22,22);for(let i=0;i<4;i++)p(shade(c1,.4),8+i*5,14,3,3);for(let x=1;x<31;x+=3){p('#f0e0c0',x,0,1,1);p('#f0e0c0',x,31,1,1);}break;}
      case 'shelfL':p('#7a828a',0,0,48,24);p('#5a6068',1,1,46,22);for(const y of [1,8,15]){p('#9aa0a6',1,y+6,46,1);for(let x=2;x<46;x+=3)if((x*7+y+v)%5)p(['#d8402f','#e0b040','#62c44a','#4a7ac8','#f0f0f0','#c86a3a'][(x+y)%6],x,y+1,2,5);}break;
      case 'register':p('#c8c0b0',0,6,16,16);p('#9a6535',0,10,16,12);p('#3a3a3a',3,0,10,8);p('#62c44a',4,1,6,2);p('#8a8a8a',4,4,8,3);break;
      case 'freezer':p('#e8eef2',0,0,32,20);p('#a8d0e8',2,2,28,6);p('#d8f0ff',3,2,6,1);p('#c8ccd0',0,9,32,1);p('#a8b0b8',0,18,32,2);for(let x=4;x<28;x+=5)p('#f0f0f0',x,4,3,3);break;
      case 'medcab':p('#e8eef2',0,0,16,26);p('#c8ccd0',1,1,14,24);p('#a8b0b8',7,2,2,22);p('#d8402f',4,8,2,6);p('#d8402f',2,10,6,2);p('#d8402f',11,8,2,6);p('#d8402f',9,10,6,2);break;
      case 'radiopart':p('#5a6068',3,6,10,10);p('#7a828a',3,6,10,2);p('#62c44a',5,10,2,2);p('#e0b040',9,10,2,2);p('#c8ccd0',11,0,1,7);break;
      case 'chest':p('#8a5a2e',1,4,14,12);p('#a8743f',1,4,14,4);p('#5a3418',1,8,14,1);p('#c8a040',7,7,2,3);break;
      case 'bag':p('#4a7a5a',2,3,12,11);p('#6a9a7a',3,3,10,3);p('#f0ece0',3,4,4,2);break;
    }
  });
  return F.flat?c:outline(c);
}

/* ================= 人物 ================= */
const SIZES={
  n:{W:16,H:27,hw:10,hh:9,bw:8,bh:8,lh:4,sh:2,aw:2},
  b:{W:24,H:33,hw:12,hh:10,bw:14,bh:10,lh:5,sh:2,aw:3},
  x:{W:32,H:44,hw:14,hh:12,bw:20,bh:13,lh:6,sh:3,aw:4},
};
function drawChar(o,dir,fr){
  const S=SIZES[o.size||'n'],side=dir>=2,up=dir===1,Z=!!o.zombie;
  const c=paint(S.W,S.H,p=>{
    const cx=S.W>>1,feet=S.H-2,shoeTop=feet-S.sh+1,legBase=shoeTop;
    const step=fr===1?1:fr===3?-1:0,bob=step?0:(fr===2?1:0);
    const bodyTop=legBase-S.lh-S.bh+bob,headTop=bodyTop-S.hh,lw=(S.bw>>1)-1;
    const sk=o.skin,skD=o.skinD,skL=shade(sk,.18);
    const shirt=o.shirt,shD=o.shirtD,shL=shade(shirt,.18),pants=o.pants,paD=o.pantsD;
    // 腿与鞋
    const leg=(x,w,lift,dark)=>{const y0=bodyTop+S.bh,y1=shoeTop-lift;p(dark?paD:pants,x,y0,w,y1-y0);if(!dark)p(paD,x+w-1,y0,1,y1-y0);p(o.shoes,x,y1,w,S.sh);p(shade(o.shoes,.25),x,y1,1,1);};
    if(!side){leg(cx-lw,lw,step===1?1:0,false);leg(cx,lw,step===-1?1:0,false);}
    else{const bx=cx-(lw>>1)-1;if(step){leg(bx+2,lw,0,true);leg(bx-2,lw,0,false);}else leg(bx,lw+1,bob?0:0,false);}
    // 身体
    const bw=side?S.bw-2:S.bw,bx=cx-(bw>>1);
    p(shirt,bx,bodyTop,bw,S.bh-1);p(shL,bx,bodyTop+1,1,S.bh-3);p(shD,bx+bw-1,bodyTop,1,S.bh-1);p(shD,bx,bodyTop+S.bh-2,bw,1);
    if(o.plaid)for(let y=bodyTop+1;y<bodyTop+S.bh-2;y+=3)p(shD,bx,y,bw,1);
    if(o.plaid)for(let x=bx+2;x<bx+bw-1;x+=3)p(shD,x,bodyTop,1,S.bh-2);
    if(o.overalls){p(pants,bx+1,bodyTop+3,bw-2,S.bh-3);p(paD,bx+bw-2,bodyTop+3,1,S.bh-3);if(!side){p(pants,bx+1,bodyTop,1,3);p(pants,bx+bw-2,bodyTop,1,3);p('#e0c040',bx+1,bodyTop+3,1,1);p('#e0c040',bx+bw-2,bodyTop+3,1,1);}}
    if(o.apron)p(o.apron,bx+1,bodyTop+2,bw-2,S.bh-3);
    if(o.coat){p(o.coat,bx,bodyTop,bw,S.bh);p(shade(o.coat,-.15),bx+bw-1,bodyTop,1,S.bh);if(!side&&!up){p(shirt,cx-1,bodyTop,2,S.bh-2);p('#d8402f',bx+1,bodyTop+2,1,2);}}
    if(!o.overalls&&!o.coat){p(paD,bx,bodyTop+S.bh-1,bw,1);if(!side&&!up&&!Z)p('#c8a040',cx-1,bodyTop+S.bh-1,2,1);}
    if(!up&&!side&&!Z){p(skD,cx-1,bodyTop,2,1);}
    if(o.bloat){disc(p,shade(sk,-.05),cx-.5,bodyTop+S.bh*.6,S.bw*.55);p('#b0d050',cx-3,bodyTop+4,2,2);p('#b0d050',cx+2,bodyTop+7,2,2);p('#e8f070',cx-2,bodyTop+9,1,1);}
    if(Z){p(sk,bx+1,bodyTop+2,1,2);p(sk,bx+bw-3,bodyTop+S.bh-4,2,1);p('#7a1f1f',bx+bw-3,bodyTop+2,2,1);p('#7a1f1f',bx+2,bodyTop+S.bh-3,1,1);}
    // 手臂
    if(!side){
      if(Z&&!up){p(shD,bx-S.aw+1,bodyTop+1,S.aw,S.bh-1);p(shD,bx+bw-1,bodyTop+2,S.aw,S.bh-2);p(sk,bx-S.aw+1,bodyTop+S.bh,S.aw,2);p(sk,bx+bw-1,bodyTop+S.bh,S.aw,2);p(skD,bx-S.aw+1,bodyTop+S.bh+1,S.aw,1);}
      else{const la=step===1?1:step===-1?-1:0;
        p(shD,bx-S.aw,bodyTop+1+la,S.aw,S.bh-3);p(sk,bx-S.aw,bodyTop+S.bh-2+la,S.aw,2);p(skD,bx-S.aw,bodyTop+S.bh-1+la,1,1);
        p(shD,bx+bw,bodyTop+1-la,S.aw,S.bh-3);p(sk,bx+bw,bodyTop+S.bh-2-la,S.aw,2);p(skD,bx+bw+S.aw-1,bodyTop+S.bh-1-la,1,1);}
    } else {
      if(Z){const ay=bodyTop+2;p(shD,bx-4,ay,6,S.aw);p(sk,bx-6,ay,2,S.aw);p(skD,bx-6,ay+S.aw-1,2,1);}
      else{const ax=cx-(S.aw>>1)-step*2;p(shD,ax,bodyTop+1,S.aw,S.bh-3);p(sk,ax,bodyTop+S.bh-2,S.aw,2);}
    }
    // 头
    const hx=cx-(S.hw>>1),hh=S.hh,hw=S.hw;
    p(sk,hx+1,headTop,hw-2,hh);p(sk,hx,headTop+1,hw,hh-2);p(skL,hx+1,headTop+1,2,2);
    p(skD,hx+1,headTop+hh-1,hw-2,1);if(!side)p(skD,hx+hw-1,headTop+2,1,hh-4);
    const ey=headTop+Math.floor(hh*.5),st=o.style||0,H1=o.hair,H2=o.hairD,HL=shade(o.hair,.25);
    // 脸
    if(!up){
      const eye=o.eye||'#2a1a14';
      if(!side){const e1=hx+2,e2=hx+hw-3;
        if(Z){p(skD,e1-1,ey-1,3,3);p(skD,e2-1,ey-1,3,3);p(eye,e1,ey,1,1);p(eye,e2,ey,1,1);p('#3a1010',cx-1,ey+2,3,2);p('#e8e0d0',cx,ey+2);}
        else{p(eye,e1,ey,1,2);p(eye,e2,ey,1,2);p('#ffffff',e1,ey,1,1);p('#ffffff',e2,ey,1,1);p(eye,e1,ey+1,1,1);p(H2,e1-1,ey-2,2,1);p(H2,e2,ey-2,2,1);p('#f2a0a0',e1-1,ey+2);p('#f2a0a0',e2+1,ey+2);p('#b0604a',cx-1,ey+3,2,1);}
        if(o.drool)p('#9be04a',cx,ey+4,1,2);
        if(o.glasses){p('#2a2a2a',e1-1,ey-1,3,3);p('#2a2a2a',e2-1,ey-1,3,3);p('#a8d0e8',e1,ey,1,1);p('#a8d0e8',e2,ey,1,1);p('#2a2a2a',e1+2,ey,e2-e1-3,1);}
      } else {const ex=hx+2;
        p(sk,hx-1,ey+1,1,1);
        if(Z){p(skD,ex-1,ey-1,3,3);p(eye,ex,ey,1,1);p('#3a1010',hx,ey+2,2,2);}
        else{p(eye,ex,ey,1,2);p('#ffffff',ex,ey,1,1);p(H2,ex-1,ey-2,2,1);p('#b0604a',hx,ey+3,2,1);p('#f2a0a0',ex+1,ey+2);}
        if(o.drool)p('#9be04a',hx,ey+4,1,2);
        if(o.glasses){p('#2a2a2a',ex-1,ey-1,3,3);p('#a8d0e8',ex,ey,1,1);p('#2a2a2a',ex+2,ey,4,1);}
      }
    }
    // 头发与帽子
    const hairTop=()=>{p(H1,hx+1,headTop-1,hw-2,1);p(H1,hx,headTop,hw,2);p(HL,hx+2,headTop-1,3,1);p(HL,hx+1,headTop,2,1);};
    if(st===0||st===1||st===5||st===6){
      hairTop();
      if(up){p(H1,hx,headTop+1,hw,hh-2);p(H2,hx,headTop+hh-2,hw,1);if(st===1)p(H1,hx,headTop+hh-1,hw,3);if(st===5){p(H1,cx-1,headTop+hh-1,3,4);p(H2,cx,headTop+hh+2,1,1);}}
      else if(!side){p(H1,hx,headTop+2,1,st===1?hh+1:3);p(H1,hx+hw-1,headTop+2,1,st===1?hh+1:3);p(H1,hx+1,headTop+2,3,1);p(H1,hx+hw-3,headTop+2,1,1);if(st===1){p(H1,hx-1,headTop+3,1,hh-1);p(H1,hx+hw,headTop+3,1,hh-1);}}
      else{p(H1,hx+hw-4,headTop+2,4,st===1?hh+1:hh-4);p(H2,hx+hw-1,headTop+2,1,hh-4);p(H1,hx+1,headTop+2,2,1);if(st===5){p(H1,hx+hw,headTop+3,2,4);p(H2,hx+hw+1,headTop+6,1,2);}}
      if(st===6){disc(p,H1,cx,headTop-2,2.2);p(HL,cx-1,headTop-3,1,1);}
    }
    if(st===2){p(o.hat,hx,headTop-1,hw,3);p(shade(o.hat,.2),hx+1,headTop-1,3,1);p(o.hatD,hx,headTop+1,hw,1);
      if(dir===0)p(o.hatD,hx-1,headTop+2,hw+2,1);else if(side)p(o.hatD,hx-2,headTop+2,hw-3,1);
      if(up)p(H1,hx,headTop+2,hw,hh-4);else if(side)p(H1,hx+hw-3,headTop+3,3,hh-5);else{p(H1,hx,headTop+3,1,2);p(H1,hx+hw-1,headTop+3,1,2);}}
    if(st===4){
      if(up)p(H1,hx,headTop+2,hw,hh-3);else if(side)p(H1,hx+hw-3,headTop+3,3,hh-5);else{p(H1,hx,headTop+3,1,3);p(H1,hx+hw-1,headTop+3,1,3);p(H1,hx+1,headTop+3,2,1);}
      p('#e8c060',hx+1,headTop-2,hw-2,4);p('#f6dc8a',hx+2,headTop-2,hw-5,1);p('#c0392b',hx+1,headTop+1,hw-2,1);
      p('#d4a640',hx-2,headTop+2,hw+4,1);p('#f0cc70',hx-2,headTop+2,hw+1,1);
    }
    if(st===3){p(H1,hx+1,headTop,3,1);p(H1,hx+hw-4,headTop+1,2,1);p(H1,hx+2,headTop-1,1,1);if(up)p(H1,hx+2,headTop+3,hw-4,2);}
    if(o.helmet){const HL2=shade(o.helmet,.3);p(o.helmet,hx,headTop-2,hw,4);p(o.helmet,hx-1,headTop-1,hw+2,4);p(HL2,hx+1,headTop-2,3,1);p(o.helmetD,hx-1,headTop+2,hw+2,1);
      if(!up){if(!side)p(o.visor,hx+1,headTop,hw-2,2);else p(o.visor,hx-1,headTop,4,2);}else p(o.helmetD,hx+1,headTop+1,hw-2,1);
      if(o.crack){p('#3a2a1a',cx,headTop-2,1,3);p('#3a2a1a',cx+1,headTop,1,2);p('#3a2a1a',cx-2,headTop-1,1,1);}}
    if(o.badge&&!up&&!side)p(o.badge,bx+1,bodyTop+1,2,2);
    if(o.claw){const bone='#e8e0c8';
      if(!side&&!up){p(skD,bx+bw,bodyTop,S.aw+2,S.bh+4);p(sk,bx+bw,bodyTop,S.aw+1,S.bh+3);for(let i=0;i<3;i++)p(bone,bx+bw+i*2,bodyTop+S.bh+4,1,3);}
      else if(side){p(skD,bx-6,bodyTop+3,8,S.aw+2);p(sk,bx-6,bodyTop+3,8,S.aw+1);p(bone,bx-7,bodyTop+3,1,1);p(bone,bx-7,bodyTop+5,1,1);p(bone,bx-7,bodyTop+7,1,1);}}
    if(o.spikes){const bone='#e8e0c8';p(bone,bx+1,bodyTop-3,1,3);p(bone,bx+bw-2,bodyTop-4,1,4);p(bone,cx,bodyTop-2,1,2);p(bone,bx+3,bodyTop-2,1,2);}
    if(o.crown){p('#f0c040',hx+1,headTop-3,hw-2,2);for(let x=hx+1;x<hx+hw-1;x+=3)p('#f0c040',x,headTop-5,1,2);p('#e04040',cx,headTop-3);}
  });
  outline(c);
  return dir===3?mirror(c):c;
}
const CHAR_CACHE=new Map();
function charSprites(o){
  const key=o.key||(o.key=JSON.stringify(o));
  let s=CHAR_CACHE.get(key);
  if(!s){
    s={n:[],f:[],g:[]};
    for(let d=0;d<4;d++){s.n[d]=[];s.f[d]=[];s.g[d]=[];for(let f=0;f<4;f++){s.n[d][f]=d===3?mirror(s.n[2][f]):drawChar(o,d,f);s.f[d][f]=null;s.g[d][f]=null;}}
    s.flash=(d,f)=>s.f[d][f]||(s.f[d][f]=tint(s.n[d][f],'#ffffff',.85));
    s.sick=(d,f)=>s.g[d][f]||(s.g[d][f]=tint(s.n[d][f],'#7ab040',.35));
    s.W=SIZES[o.size||'n'].W;s.H=SIZES[o.size||'n'].H;CHAR_CACHE.set(key,s);
  }
  return s;
}
const SKINS=[['#f2c79a','#d9a676'],['#e8b48a','#c99268'],['#c98d5e','#a86f45'],['#8d5a3b','#6e4229']];
const HAIRS=[['#3b2416','#2a180e'],['#6b3e1f','#4f2c14'],['#a0622a','#7a481c'],['#d8b060','#b08c40'],['#222222','#111111'],['#8a8a8a','#6a6a6a'],['#b04a2a','#8a3418']];
const SHIRTS=[['#d0573a','#a3402a'],['#3f8f8a','#2d6b67'],['#5a6fc0','#4254a0'],['#e0b040','#b88a2a'],['#7a4fa0','#5c3a7a'],['#5aa050','#3f7a3a'],['#e8e0d0','#bdb4a4'],['#c05a8a','#94406a']];
const PANTS=[['#3b5ba8','#2c4580'],['#5a4a3a','#433628'],['#4a4a52','#35353c'],['#6a5a8a','#4f4268']];
function randomLook(rng){
  const pick=a=>a[Math.floor(rng()*a.length)];
  const sk=pick(SKINS),hr=pick(HAIRS),sh=pick(SHIRTS),pa=pick(PANTS),hat=pick([['#5a6a3a','#46542c'],['#a03a2a','#7a2a1e'],['#3a4a6a','#2a3650'],['#c8a060','#a07e44']]);
  return {skin:sk[0],skinD:sk[1],hair:hr[0],hairD:hr[1],shirt:sh[0],shirtD:sh[1],pants:pa[0],pantsD:pa[1],shoes:pick(['#4a2f1c','#2e2a26','#6a3a2a']),
    style:[0,0,1,1,2,5,6][Math.floor(rng()*7)],hat:hat[0],hatD:hat[1],glasses:rng()<.15,plaid:rng()<.2};
}
const PLAYER_LOOK={skin:'#f2c79a',skinD:'#d9a676',hair:'#6b3e1f',hairD:'#4f2c14',shirt:'#d0573a',shirtD:'#a3402a',pants:'#3b5ba8',pantsD:'#2c4580',shoes:'#4a2f1c',style:4,plaid:true,overalls:true};
const MERCHANT_LOOK={skin:'#e8b48a',skinD:'#c99268',hair:'#d8d8d8',hairD:'#aaaaaa',shirt:'#6a3a8a',shirtD:'#4e2a68',pants:'#4a3a5a',pantsD:'#36293f',shoes:'#3a2a1c',style:2,hat:'#4e2a68',hatD:'#3a1e4e',apron:'#c8a060'};
const DOCTOR_LOOK={skin:'#f2c79a',skinD:'#d9a676',hair:'#3b2416',hairD:'#2a180e',shirt:'#5a8aba',shirtD:'#3a6a9a',pants:'#4a4a52',pantsD:'#35353c',shoes:'#2e2a26',style:0,glasses:true,coat:'#f0f0ea'};
function zombieLook(type,rng){
  const pick=a=>a[Math.floor(rng()*a.length)];
  const sh=pick([['#6b6f8a','#4f5268'],['#7a5a4a','#5a4236'],['#5a7a6a','#42594d'],['#8a7a5a','#665a42'],['#7a4a4a','#5a3636'],['#4a5a7a','#36425a']]);
  const pa=pick([['#3e4a5e','#2c3544'],['#4a3e30','#362d22'],['#4a4a4a','#363636']]);
  const sk=pick([['#8fb36d','#6f9152'],['#9aab7a','#7a8a5e'],['#a3b886','#82976a']]);
  let o={zombie:true,shirt:sh[0],shirtD:sh[1],pants:pa[0],pantsD:pa[1],shoes:'#2e2a26',style:pick([3,3,0]),hair:pick(['#3a3a2a','#5a4a3a','#6a6a5a']),hairD:'#2a2a1e',eye:'#e03a2a',size:'n',skin:sk[0],skinD:sk[1]};
  if(type==='runner'){o.skin='#b8c4a0';o.skinD='#95a080';o.shirt='#5a4a6a';o.shirtD='#43374f';o.eye='#ff4a3a';o.style=0;}
  if(type==='spitter'){o.skin='#b5c44e';o.skinD='#909c3a';o.shirt='#6a7a3a';o.shirtD='#4f5c2a';o.drool=true;o.eye='#f0e040';}
  if(type==='brute'){o.size='b';o.skin='#7d9d62';o.skinD='#5f7d48';o.shirt='#5d4a3a';o.shirtD='#45372b';}
  if(type==='bloater'){o.size='b';o.skin='#a8c070';o.skinD='#88a050';o.shirt='#7a7a4a';o.shirtD='#5a5a3a';o.bloat=true;o.eye='#f0e040';}
  if(type==='boss'){o.size='x';o.skin='#6e8c5e';o.skinD='#506c44';o.shirt='#6a2a2a';o.shirtD='#4e1e1e';o.crown=true;o.eye='#ff3020';}
  return o;
}

/* ================= 工具与图标 ================= */
function sprTool(t){
  return outline(paint(16,16,p=>{
    const H='#8f5c2f',HD='#6e4423',M='#b8c0c8',MD='#7a828a';
    if(['axe','pick','sword','hoe','faxe','club'].includes(t))for(let i=0;i<9;i++)p(i%3?H:HD,3+i,13-i);
    if(t==='axe'){p(M,9,1,4,5);p(MD,12,1,1,5);p('#e8eef2',9,1,1,4);}
    if(t==='faxe'){p('#d8402f',9,0,5,6);p('#a02a20',13,0,1,6);p(M,12,1,3,4);p('#e8eef2',14,1,1,4);}
    if(t==='pick'){p(M,6,3,3,1);p(M,8,2,4,2);p(M,12,3,2,2);p(M,13,5,1,2);p(M,5,4,1,2);p(MD,9,3,3,1);}
    if(t==='sword'){for(let i=0;i<7;i++){p('#dfe6ec',8+i,8-i);p(MD,9+i,8-i);}p('#c8a040',6,9,4,1);p('#c8a040',8,7,1,4);}
    if(t==='club'){p('#a8743f',10,1,4,5);p('#8a5a2e',12,2,2,4);}
    if(t==='can'){p('#6a8aa8',3,7,8,6);p('#8aaccc',3,7,8,1);p('#4a6a88',3,12,8,1);p('#6a8aa8',11,8,3,1);p('#6a8aa8',13,6,1,2);p('#4a6a88',5,5,4,2);}
    if(t==='rod'){for(let i=0;i<12;i++)p(i<4?HD:H,2+i,14-i);p('#c8c8c8',13,2,1,1);}
    if(t==='sling'){p(H,6,7,2,8);p(H,4,3,2,5);p(H,8,3,2,5);p(H,5,6,4,2);p('#c8a080',4,3,6,1);}
    if(t==='bow'){p(H,4,8,9,2);p('#6e4423',11,3,2,12);p('#e8e8e8',10,4,1,10);p(M,2,8,3,1);}
  }));
}
function sprIcon(n){
  const c=paint(16,16,p=>{
    switch(n){
      case 'wood':p('#9b6a35',3,4,10,4);p('#7a4e24',3,7,10,1);p('#e0b878',12,4,3,4);p('#b8894a',13,5,1,2);p('#9b6a35',1,9,10,4);p('#7a4e24',1,12,10,1);p('#e0b878',10,9,3,4);p('#b8894a',11,10,1,2);break;
      case 'plank':for(let i=0;i<3;i++){p('#c99a5e',1+i,3+i*4,13,3);p('#e0b878',1+i,3+i*4,13,1);p('#8a5a2e',1+i,5+i*4,13,1);p('#d0d0d0',3+i,4+i*4);p('#d0d0d0',12+i,4+i*4);}break;
      case 'stone':clumps(p,[{x:8,y:9,r:5.5},{x:5,y:11,r:3.5},{x:11,y:11,r:3.5}],PAL.rock,.1);break;
      case 'scrap':disc(p,'#8a949c',8,8,5.6);for(const [x,y] of [[7,1],[7,13],[1,7],[13,7],[3,3],[11,3],[3,11],[11,11]])p('#8a949c',x,y,2,2);disc(p,'#b8c2ca',7,7,3);disc(p,'#3a3a3a',8,8,1.6);p('#c0703a',10,10,2,1);break;
      case 'food':disc(p,'#d8402f',8,9.5,5.3);disc(p,'#ff7a5a',6,7.5,1.6);p('#a02a20',10,13,2,1);p('#6e4423',8,2,1,3);p('#5aa040',9,2,3,2);break;
      case 'seed':p('#e8cf98',3,2,10,12);p('#c8a868',3,2,10,2);p('#c8a868',12,2,1,12);p('#4c9236',7,6,2,6);p('#7cc04a',5,6,2,2);p('#7cc04a',9,5,2,2);p('#a07a40',4,12,8,1);break;
      case 'med':p('#f0f0ea',2,4,12,10);p('#d0d0c8',2,12,12,2);p('#d8402f',7,5,2,8);p('#d8402f',4,8,8,2);p('#a8a8a0',5,2,6,2);break;
      case 'fish':p('#5aa0d8',3,6,9,5);p('#8ac0ea',4,6,7,1);p('#3a78b0',3,10,9,1);p('#5aa0d8',12,5,3,2);p('#5aa0d8',12,9,3,2);p('#5aa0d8',12,7,1,2);p('#ffffff',5,7);p('#1a1a1a',5,8);break;
      case 'heart':p('#e0403a',2,4,5,5);p('#e0403a',9,4,5,5);p('#e0403a',3,9,10,2);p('#e0403a',5,11,6,2);p('#e0403a',7,13,2,1);p('#ff9a8a',3,5,2,2);p('#a02a20',10,9,3,1);break;
      case 'house':for(let y=2;y<8;y++)p('#c4503a',8-(y-1)-1,y,(y-1)*2+2,1);p('#b8804a',3,8,10,6);p('#7a4a22',7,10,3,4);p('#8fc8e6',4,9,2,2);break;
      case 'person':disc(p,'#f2c79a',8,5,3.2);p('#6b3e1f',5,2,6,2);p('#3f8f8a',3,9,10,5);p('#2d6b67',3,13,10,1);break;
      case 'sun':disc(p,'#ffd040',8,8,4.5);disc(p,'#fff0a0',7,7,1.6);for(const [x,y] of [[7,0],[7,14],[0,7],[14,7],[2,2],[12,2],[2,12],[12,12]])p('#ffb020',x,y,2,2);break;
      case 'moon':disc(p,'#f0f0d0',8,8,5.5);break;
      case 'skull':disc(p,'#eeeae0',8,7,5);p('#eeeae0',5,10,6,4);p('#2a1a14',5,6,2,3);p('#2a1a14',9,6,2,3);p('#2a1a14',8,10,1,1);p('#2a1a14',6,13,1,1);p('#2a1a14',9,13,1,1);break;
      case 'hammer':for(let i=0;i<8;i++)p('#8f5c2f',4+i,13-i);p('#9aa0a6',8,2,7,4);p('#c8ccd0',8,2,7,1);break;
      case 'wrench':for(let i=0;i<8;i++)p('#9aa0a6',3+i,13-i,2,2);disc(p,'#9aa0a6',12,4,3);break;
      case 'x':for(let i=0;i<10;i++){p('#d83a2a',3+i,3+i,2,2);p('#d83a2a',12-i,3+i,2,2);}break;
      case 'virus':disc(p,'#7ab040',8,8,4.5);for(const [x,y] of [[7,1],[7,13],[1,7],[13,7],[3,3],[11,3],[3,11],[11,11]])p('#5a8a2a',x,y,2,2);p('#c8f070',6,6,2,2);break;
      case 'bed':p('#7a4a22',1,5,14,8);p('#f0ece0',2,5,4,4);p('#4a7ac8',6,6,8,6);p('#5a3418',1,12,2,3);p('#5a3418',13,12,2,3);break;
      case 'quest':p('#f0c040',6,1,4,9);p('#f0c040',6,12,4,3);p('#fff0a0',7,2,1,6);break;
    }
  });
  if(n==='moon'){const g=c.getContext('2d');g.globalCompositeOperation='destination-out';g.beginPath();g.arc(10.5,6.5,4.5,0,7);g.fill();}
  return outline(c);
}
const ICON_URL={};
function iconURL(n){if(!ICON_URL[n]){ICON_URL[n]=SPR.icon[n].toDataURL();}return ICON_URL[n];}

/* ================= 汇总 ================= */
const SPR={};
function buildSprites(){
  SR=mulberry32(20261204);
  SPR.oak=[0,1,2,3].map(()=>sprOak(false));SPR.aut=[0,1].map(()=>sprOak(true));SPR.pine=[0,1,2].map(()=>sprPine());
  SPR.stump=sprStump();SPR.rock=[sprRock(false,false),sprRock(false,true)];SPR.ore=sprRock(true,false);SPR.bush=[sprBush(false),sprBush(true)];
  SPR.house=sprHouseRuin();SPR.market=sprMarket();SPR.clinic=sprClinic();SPR.car=sprCar();SPR.crate=sprCrate(false);SPR.drop=sprCrate(true);
  for(const k of ['house','market','clinic','car','crate','drop'])SPR[k+'S']=tint(SPR[k],'#2a2030',.38);
  SPR.wall_wood=[0,1,2].map(()=>sprWallWood());SPR.wall_plank=sprWallPlank();SPR.wall_stone=sprWallStone();SPR.gate=sprGate(false);SPR.gateOpen=sprGate(true);
  SPR.tower_arrow=sprTowerArrow();SPR.tower_ballista=sprTowerBallista();SPR.tower_cannon=sprTowerCannon();SPR.spikes=sprSpikes();SPR.wire=sprWire();SPR.torch=sprTorch();
  SPR.lumber=sprLumber();SPR.fishery=sprFishery();SPR.workshop=sprWorkshop();SPR.hospital=sprHospital();SPR.dorm=sprDorm();SPR.radio=sprRadio();
  SPR.plot=sprPlot(false);SPR.plotWet=sprPlot(true);SPR.crop=[0,1,2,3].map(sprCrop);SPR.cabin=sprCabin();
  SPR.furn={};for(const t in FURN)SPR.furn[t]=[0,1,2,3].map(v=>sprFurn(t,v));
  SPR.tool={};for(const t of ['axe','faxe','pick','sword','club','hoe','can','rod','sling','bow'])SPR.tool[t]=sprTool(t);
  SPR.icon={};for(const n of ['wood','plank','stone','scrap','food','seed','med','fish','heart','house','person','sun','moon','skull','hammer','wrench','x','virus','bed','quest'])SPR.icon[n]=sprIcon(n);
  SPR.shadow=paint(14,5,p=>{p('rgba(0,0,0,.28)',2,0,10,5);p('rgba(0,0,0,.28)',0,1,14,3);});
  SPR.shadowBig=paint(26,7,p=>{p('rgba(0,0,0,.3)',3,0,20,7);p('rgba(0,0,0,.3)',0,2,26,3);});
  SPR.log=outline(paint(12,6,p=>{p('#9b6a35',0,1,10,4);p('#7a4e24',0,4,10,1);p('#e0b878',9,1,3,4);p('#b8894a',10,2,1,2);}));
  buildSprites2();
}

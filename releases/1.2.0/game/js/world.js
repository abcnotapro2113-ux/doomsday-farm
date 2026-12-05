'use strict';
/* 末日农场 · 地图、室内、寻路 */
const MW=112,MH=112,CX=56,CY=56;
const GR=0,FO=1,DI=2,WA=3,FL=4,FT=5,IW=6,VD=7,DR=8;
function valueNoise(rng,scale,W,H){
  const gw=Math.ceil(W/scale)+2,gh=Math.ceil(H/scale)+2,v=new Float32Array(gw*gh);for(let i=0;i<v.length;i++)v[i]=rng();
  const sm=t=>t*t*(3-2*t);
  return (x,y)=>{const fx=x/scale,fy=y/scale,ix=Math.floor(fx),iy=Math.floor(fy),tx=sm(fx-ix),ty=sm(fy-iy);
    const a=v[iy*gw+ix],b=v[iy*gw+ix+1],c=v[(iy+1)*gw+ix],d=v[(iy+1)*gw+ix+1];return a+(b-a)*tx+(c-a)*ty+(a-b-c+d)*tx*ty;};
}
class Heap{
  constructor(){this.k=[];this.v=[];}
  get size(){return this.k.length;}
  push(key,val){const k=this.k,v=this.v;let i=k.length;k.push(key);v.push(val);while(i>0){const p=(i-1)>>1;if(k[p]<=k[i])break;[k[p],k[i]]=[k[i],k[p]];[v[p],v[i]]=[v[i],v[p]];i=p;}}
  pop(){const k=this.k,v=this.v,top=v[0],tk=k[0],lk=k.pop(),lv=v.pop();
    if(k.length){k[0]=lk;v[0]=lv;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<k.length&&k[l]<k[m])m=l;if(r<k.length&&k[r]<k[m])m=r;if(m===i)break;[k[m],k[i]]=[k[i],k[m]];[v[m],v[i]]=[v[i],v[m]];i=m;}}
    this.lastKey=tk;return top;}
}
const GROUNDLEVEL=o=>!o||o.kind==='plot'||o.kind==='stump'||(o.kind==='bld'&&(o.type==='spikes'||o.type==='wire'))||(o.kind==='furn'&&FURN[o.t].flat);
function isSolid(o,who){
  if(!o)return false;
  if(o.kind==='plot'||o.kind==='stump')return false;
  if(o.kind==='furn')return !FURN[o.t].flat;
  if(o.kind==='bld'){const t=o.type;if(t==='spikes'||t==='torch'||t==='wire'||t==='plot')return false;if(t==='gate')return who==='z';return true;}
  return true;
}
const DIRS8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

class Grid{
  constructor(w,h){this.w=w;this.h=h;this.g=new Uint8Array(w*h);this.obj=new Array(w*h).fill(null);this.cover=new Uint8Array(w*h);this.objects=new Set();this.zombies=[];this.mapDirty=true;this.flowDirty=true;this.groundDirty=true;}
  inb(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h;}
  at(x,y){return this.inb(x,y)?this.obj[y*this.w+x]:null;}
  ground(x,y){return this.inb(x,y)?this.g[y*this.w+x]:(this.isInt?VD:WA);}
  ohOf(o){if(o.kind==='bld')return BLD[o.type].oh||0;if(o.kind==='core')return 1;if(o.kind==='ruin')return (o.v==='house'||o.v==='market'||o.v==='clinic')?1:0;return 0;}
  place(o){o.w=o.w||1;o.h=o.h||1;const W=this.w;
    for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++)this.obj[(o.y+j)*W+o.x+i]=o;
    const oh=this.ohOf(o);for(let j=1;j<=oh;j++)for(let i=0;i<o.w;i++)if(this.inb(o.x+i,o.y-j))this.cover[(o.y-j)*W+o.x+i]++;
    this.objects.add(o);this.flowDirty=this.mapDirty=true;return o;}
  remove(o){const W=this.w;
    for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){const k=(o.y+j)*W+o.x+i;if(this.obj[k]===o)this.obj[k]=null;}
    const oh=this.ohOf(o);for(let j=1;j<=oh;j++)for(let i=0;i<o.w;i++)if(this.inb(o.x+i,o.y-j)){const k=(o.y-j)*W+o.x+i;if(this.cover[k])this.cover[k]--;}
    this.objects.delete(o);this.flowDirty=this.mapDirty=true;}
  walkG(g){return g!==WA&&g!==IW&&g!==VD;}
  free(x,y,w=1,h=1){for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(!this.inb(x+i,y+j)||!this.walkG(this.g[(y+j)*this.w+x+i])||this.obj[(y+j)*this.w+x+i])return false;}return true;}
  blocked(x,y,who){if(!this.inb(x,y))return true;if(!this.walkG(this.g[y*this.w+x]))return true;return isSolid(this.obj[y*this.w+x],who);}
  collides(x,y,r,who){const x0=Math.floor((x-r)/TS),x1=Math.floor((x+r)/TS),y0=Math.floor((y-r)/TS),y1=Math.floor((y+r)/TS);
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(this.blocked(tx,ty,who))return true;return false;}
  findPath(sx,sy,tx,ty,adj,who='p',maxN=7000){
    if(!this.inb(sx,sy))return null;const W=this.w;
    const goal=(x,y)=>adj?(Math.abs(x-tx)<=1&&Math.abs(y-ty)<=1&&!(x===tx&&y===ty)):(x===tx&&y===ty);
    const gAdj=(x,y)=>{if(!adj||typeof adj!=='object')return goal(x,y);return x>=adj.x-1&&x<=adj.x+adj.w&&y>=adj.y-1&&y<=adj.y+adj.h&&!(x>=adj.x&&x<adj.x+adj.w&&y>=adj.y&&y<adj.y+adj.h);};
    if(gAdj(sx,sy))return [];
    const open=new Heap(),came=new Map(),gs=new Map(),sk=sy*W+sx;gs.set(sk,0);open.push(0,sk);let n=0;
    while(open.size&&n++<maxN){
      const k=open.pop(),x=k%W,y=(k/W)|0;
      if(gAdj(x,y)){const path=[];let c=k;while(c!==sk){path.push([c%W,(c/W)|0]);c=came.get(c);}return path.reverse();}
      const gk=gs.get(k);
      for(const [dx,dy] of DIRS8){const nx=x+dx,ny=y+dy;if(this.blocked(nx,ny,who))continue;if(dx&&dy&&(this.blocked(x+dx,y,who)||this.blocked(x,y+dy,who)))continue;
        const nk=ny*W+nx,ng=gk+(dx&&dy?1.414:1);if(ng<(gs.has(nk)?gs.get(nk):Infinity)){gs.set(nk,ng);came.set(nk,k);open.push(ng+Math.max(Math.abs(nx-tx),Math.abs(ny-ty)),nk);}}
    }
    return null;
  }
  los(x0,y0,x1,y1,who){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/6);
    for(let i=1;i<n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n,tx=Math.floor(x/TS),ty=Math.floor(y/TS);if(this.blocked(tx,ty,who)){const o=this.at(tx,ty);if(!o||o.kind!=='bld')return false;}}return true;}
}

class World extends Grid{
  constructor(seed){super(MW,MH);this.seed=seed;this.rng=mulberry32(seed);this.flow=new Float32Array(MW*MH).fill(Infinity);this.core=null;this.survivorSpots=[];this.groundC=mk(MW*TS,MH*TS);this.towns=[];}
  placeRuin(v,x,y){
    const w=v==='house'?2:v==='market'||v==='clinic'?3:v==='car'?2:1,h=v==='house'||v==='market'||v==='clinic'?2:1;
    for(let j=-1;j<=h+1;j++)for(let i=-1;i<=w;i++){const xx=x+i,yy=y+j;if(!this.inb(xx,yy)||this.g[yy*MW+xx]===WA)return null;const o=this.at(xx,yy);if(o&&(o.kind==='ruin'||o.kind==='core'))return null;}
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(v!=='car'&&this.g[(y+j)*MW+x+i]===DI)return null;
    for(let j=-2;j<=h+1;j++)for(let i=-1;i<=w;i++){const o=this.at(x+i,y+j);if(o)this.remove(o);}
    if(v==='house'||v==='market'||v==='clinic')this.g[(y+h)*MW+x+(w>>1)]=DI;
    return this.place({kind:'ruin',v,x,y,w,h,searched:false});
  }
  generate(){
    const R=this.rng,forest=valueNoise(R,10,MW,MH),lakeN=valueNoise(R,5,MW,MH),rockN=valueNoise(R,7,MW,MH),dC=(x,y)=>Math.hypot(x-CX,y-CY);
    const lakes=[];const a0=R()*6.283,d0=10+R()*3;lakes.push({x:CX+Math.cos(a0)*d0,y:CY+Math.sin(a0)*d0,r:3.8+R()*1.4});
    for(let i=0;i<6;i++){const a=R()*6.283,d=20+R()*30;lakes.push({x:CX+Math.cos(a)*d,y:CY+Math.sin(a)*d,r:3+R()*4.5});}
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){let g=GR;for(const L of lakes)if(Math.hypot(x-L.x,y-L.y)<L.r*(.75+.5*lakeN(x,y)))g=WA;if(dC(x,y)<8)g=GR;this.g[y*MW+x]=g;}
    // 道路
    this.roads={};
    for(const [dx,dy,nm] of [[1,0,'E'],[-1,0,'W'],[0,1,'S'],[0,-1,'N']]){
      let x=CX,y=CY,lat=0;const pts=[];
      for(let s=0;s<80;s++){x+=dx;y+=dy;if(R()<.22)lat+=R()<.5?-1:1;lat=Math.max(-4,Math.min(4,lat));
        const px=dx?x:CX+lat,py=dy?y:CY+lat;pts.push([px,py]);
        for(let k=0;k<2;k++){const qx=px+(dy?k:0),qy=py+(dx?k:0);if(this.inb(qx,qy)&&this.g[qy*MW+qx]!==WA&&dC(qx,qy)>3)this.g[qy*MW+qx]=DI;}
        if(!this.inb(x,y))break;}
      this.roads[nm]=pts;
    }
    const core={kind:'core',x:CX-1,y:CY-1,w:3,h:2,hp:600,maxHp:600};this.core=this.place(core);
    for(let y=CY-3;y<=CY+2;y++)for(let x=CX-3;x<=CX+3;x++)if(this.g[y*MW+x]===DI)this.g[y*MW+x]=GR;
    this.g[(CY+1)*MW+CX]=DI;this.g[(CY+2)*MW+CX]=DI;
    // 小镇
    const dirs=['N','E','S','W'].sort(()=>R()-.5).slice(0,3),plans=[['market','clinic'],['clinic'],['market']];
    dirs.forEach((dn,ti)=>{
      const pts=this.roads[dn],idx=Math.min(pts.length-1,24+Math.floor(R()*12)),[tx,ty]=pts[idx];
      const town={x:tx,y:ty,r:9,name:['北','东','南','西'][['N','E','S','W'].indexOf(dn)]+'边小镇'};this.towns.push(town);
      const want=[...plans[ti],...Array(5+Math.floor(R()*3)).fill('house')];
      for(const v of want){for(let t=0;t<80;t++){const x=Math.round(tx+(R()-.5)*16),y=Math.round(ty+(R()-.5)*16);if(this.placeRuin(v,x,y))break;}}
    });
    const inTown=(x,y)=>this.towns.some(t=>Math.hypot(x-t.x,y-t.y)<t.r);
    for(const v of ['clinic','market']){let has=false;for(const o of this.objects)if(o.kind==='ruin'&&o.v===v)has=true;
      for(let t=0;t<3000&&!has;t++){const x=3+Math.floor(R()*(MW-8)),y=3+Math.floor(R()*(MH-7));if(dC(x,y)>15&&dC(x,y)<40&&this.placeRuin(v,x,y))has=true;}}
    // 零散废墟
    let n=0;for(let t=0;t<600&&n<7;t++){const x=3+Math.floor(R()*(MW-7)),y=3+Math.floor(R()*(MH-7));if(dC(x,y)>14&&this.placeRuin('house',x,y))n++;}
    n=0;for(let t=0;t<900&&n<14;t++){const x=3+Math.floor(R()*(MW-6)),y=3+Math.floor(R()*(MH-5));if(dC(x,y)>12&&(this.g[y*MW+x]===DI||R()<.25)&&this.placeRuin('car',x,y))n++;}
    n=0;for(let t=0;t<600&&n<12;t++){const x=3+Math.floor(R()*(MW-6)),y=3+Math.floor(R()*(MH-6));if(dC(x,y)>12&&this.placeRuin('crate',x,y))n++;}
    // 树、石头、灌木
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
      const g=this.g[y*MW+x],d=dC(x,y);if(g===WA||d<9)continue;const f=forest(x,y);
      if(f>.58&&g!==DI&&!inTown(x,y))this.g[y*MW+x]=FO;
      if(this.obj[y*MW+x]||this.cover[y*MW+x])continue;
      if(g===DI){if(R()<.003)this.place({kind:'rock',x,y,v:0,hp:4});continue;}
      if(inTown(x,y)){if(R()<.03)this.addTree(x,y,.5);continue;}
      if(f>.58&&R()<.5){this.addTree(x,y,f);continue;}
      if(R()<.028){this.addTree(x,y,f);continue;}
      if(R()<.016+(rockN(x,y)>.68?.12:0)){this.place({kind:'rock',x,y,v:R()<.3?1:0,ore:R()<.18,hp:4});continue;}
      if(R()<.012)this.place({kind:'bush',x,y,berries:true});
    }
    let added=0;for(let t=0;t<200&&added<8;t++){const a=R()*6.283,d=6+R()*3,x=Math.round(CX+Math.cos(a)*d),y=Math.round(CY+Math.sin(a)*d);if(this.free(x,y)&&!this.cover[y*MW+x]&&this.g[y*MW+x]!==DI&&Math.abs(x-CX)>1){added<6?this.addTree(x,y,.5):this.place({kind:'rock',x,y,v:0,hp:4});added++;}}
    for(let t=0;t<600&&this.survivorSpots.length<3;t++){const x=3+Math.floor(R()*(MW-6)),y=3+Math.floor(R()*(MH-6));if(dC(x,y)>18&&this.free(x,y)&&this.free(x,y+1))this.survivorSpots.push([x,y]);}
    for(const [x,y] of [[CX-6,CY+3],[CX-5,CY+3],[CX-6,CY+4],[CX-5,CY+4]]){const o=this.at(x,y);if(o)this.remove(o);this.g[y*MW+x]=GR;this.place({kind:'plot',x,y,watered:false,crop:null});}
    for(const [x,y] of [[CX-3,CY+1],[CX+3,CY+1]]){const o=this.at(x,y);if(o)this.remove(o);this.place({kind:'bld',type:'torch',x,y,hp:40,maxHp:40});}
    // 剧情目标
    const pickFar=v=>{let best=null,bd=1e9;for(const o of this.objects)if(o.kind==='ruin'&&o.v===v){const d=Math.abs(dC(o.x,o.y)-30);if(d<bd){bd=d;best=o;}}return best;};
    const c=pickFar('clinic'),m=pickFar('market');this.storyClinic=c?c.x+','+c.y:null;this.storyMarket=m?m.x+','+m.y:null;
    this.groundDirty=true;
  }
  addTree(x,y,f){const R=this.rng;const pine=f>.63?R()<.55:R()<.2;this.place({kind:'tree',x,y,t:pine?'pine':(R()<.14?'aut':'oak'),v:Math.floor(R()*4),hp:5});}
  addRandom(kind,minD,extra){
    const R=Math.random;for(let t=0;t<400;t++){const x=3+Math.floor(R()*(MW-6)),y=3+Math.floor(R()*(MH-6));
      if(Math.hypot(x-CX,y-CY)<minD||!this.free(x,y)||this.cover[y*MW+x])continue;return this.place(Object.assign({kind,x,y},extra));}
    return null;
  }
  renderGround(){const g=this.groundC.getContext('2d');for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)this.paintTile(g,x,y);this.groundDirty=false;}
  paintTile(g,x,y){
    const r=mulberry32((x*7919+y*104729+this.seed)|0),t=this.g[y*MW+x],X=x*TS,Y=y*TS;
    const p=(c,a,b,w=1,h=1)=>{g.fillStyle=c;g.fillRect(X+a,Y+b,w,h);};const ri=n=>Math.floor(r()*n);
    if(t===GR||t===FO){
      const P=t===GR?['#6aab3f','#5b9a36','#4a8530','#82c04f','#96d05e']:['#57943a','#4b8532','#3c6f29','#669f44','#78b04f'];
      p(P[0],0,0,16,16);for(let i=0;i<10;i++)p(P[1],ri(16),ri(16),1+ri(2),1);
      for(let i=0;i<4;i++){const a=ri(14),b=ri(13);p(P[2],a,b+1);p(P[2],a+2,b+1);p(P[2],a+1,b+2);p(P[3],a+1,b);}
      for(let i=0;i<3;i++)p(P[4],ri(16),ri(16));
      if(t===GR&&r()<.07){const a=1+ri(12),b=1+ri(12),fc=['#ffffff','#f5d442','#f08ab0','#a8c8ff'][ri(4)];p(fc,a,b);p(fc,a+2,b);p(fc,a+1,b-1);p(fc,a+1,b+1);p('#f0c040',a+1,b);}
      const nb=(dx,dy)=>this.ground(x+dx,y+dy);
      if(nb(0,-1)===WA){p('#7b5232',0,0,16,2);p('#5e3d24',0,2,16,1);}if(nb(-1,0)===WA)p('#7b5232',0,0,2,16);if(nb(1,0)===WA)p('#7b5232',14,0,2,16);
    } else if(t===DI){
      p('#c08a52',0,0,16,16);for(let i=0;i<8;i++)p('#a8743f',ri(16),ri(16),1+ri(2),1);for(let i=0;i<5;i++)p('#d4a06a',ri(16),ri(16));if(r()<.3)p('#8f8a80',ri(15),ri(15),2,1);
      for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const n=this.ground(x+dx,y+dy);if(n===GR||n===FO){for(let i=0;i<5;i++){const k=ri(16);if(dy===-1)p('#6aab3f',k,0,1,1+ri(2));if(dy===1)p('#6aab3f',k,15-ri(2),1,2);if(dx===-1)p('#6aab3f',0,k,1+ri(2),1);if(dx===1)p('#6aab3f',15-ri(2),k,2,1);}}}
    } else {
      p('#3b8fd6',0,0,16,16);for(let i=0;i<4;i++)p('#2f78bf',ri(14),ri(16),2+ri(3),1);for(let i=0;i<2;i++)p('#68b4ea',ri(13),ri(16),3,1);
      const nb=(dx,dy)=>this.ground(x+dx,y+dy)!==WA;
      if(nb(0,-1)){p('#2a6fae',0,0,16,2);p('#d8f0ff',0,2,16,1);}if(nb(0,1))p('#d8f0ff',0,15,16,1);if(nb(-1,0))p('#d8f0ff',0,0,1,16);if(nb(1,0))p('#d8f0ff',15,0,1,16);
    }
  }
  enterCost(x,y){
    if(this.g[y*MW+x]===WA)return Infinity;const o=this.obj[y*MW+x];if(!o)return 1;
    if(o.kind==='core')return 0;if(o.kind==='plot'||o.kind==='stump')return 1;
    if(o.kind==='bld'){if(!isSolid(o,'z'))return o.type==='wire'?2.5:1.3;return 2+o.hp/14;}
    return Infinity;
  }
  computeFlow(){
    const D=this.flow;D.fill(Infinity);const h=new Heap(),c=this.core;
    for(let j=0;j<c.h;j++)for(let i=0;i<c.w;i++){const k=(c.y+j)*MW+c.x+i;D[k]=0;h.push(0,k);}
    while(h.size){const k=h.pop(),d=h.lastKey;if(d>D[k])continue;const x=k%MW,y=(k/MW)|0,ck=this.enterCost(x,y);
      for(const [dx,dy] of DIRS8){const nx=x+dx,ny=y+dy;if(!this.inb(nx,ny))continue;const nk=ny*MW+nx;if(this.enterCost(nx,ny)===Infinity)continue;
        if(dx&&dy&&(this.blocked(x+dx,y,'z')||this.blocked(x,y+dy,'z')))continue;const nd=d+Math.max(ck,1)*(dx&&dy?1.414:1);if(nd<D[nk]){D[nk]=nd;h.push(nd,nk);}}}
    this.flowDirty=false;
  }
}

/* ================= 室内 ================= */
const INT_DIM={house:[14,11],market:[18,12],clinic:[16,11],cabin:[12,9]};
class Interior extends Grid{
  constructor(kind,key,seed){const [w,h]=INT_DIM[kind];super(w,h);this.isInt=true;this.kind=kind;this.key=key;this.seed=seed;this.rng=mulberry32(seed);this.groundC=mk(w*TS,h*TS);this.name=RUIN_NAME[kind];this.sleep=[];}
  put(t,x,y,extra){const F=FURN[t];if(!this.free(x,y,F.w,F.h))return null;return this.place(Object.assign({kind:'furn',t,x,y,w:F.w,h:F.h,v:Math.floor(this.rng()*4),searched:false},extra||{}));}
  gen(){
    const W=this.w,H=this.h,R=this.rng;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const edge=y<=1||x===0||x===W-1||y===H-1;this.g[y*W+x]=edge?IW:FL;}
    const dx=W>>1;this.g[(H-1)*W+dx]=DR;this.door={x:dx,y:H-1};
    const L=(t,x,y,loot)=>this.put(t,x,y,loot?{loot}:null);
    if(this.kind==='house'){
      for(let y=2;y<H-1;y++)if(y!==5&&y!==6)this.g[y*W+8]=IW;
      for(let y=2;y<5;y++)for(let x=9;x<W-1;x++)this.g[y*W+x]=FT;
      L('shelf',1,2,'shelf');L('tv',4,2);L('plant',6,2);L('rug',3,4);L('sofa',3,6);L(R()<.5?'table':'desk',1,8,R()<.5?'desk':null);L('chair',6,8);
      L('fridge',9,2,'fridge');L('stove',10,2);L('counter',11,2,'counter');L('wardrobe',12,2,'wardrobe');L('bed',12,6);L('desk',9,8,'desk');
      if(R()<.4)this.put('safe',12,8,{loot:'safe',locked:true,lockW:16});
    } else if(this.kind==='market'){
      for(let x=1;x<W-1;x++)if(x>=10)this.g[2*W+x]=FT;
      L('freezer',1,2,'freezer');L('freezer',4,2,'freezer');L('shelf',7,2,'shelf');L('fridge',10,2,'fridge');L('fridge',11,2,'fridge');L('freezer',13,2,'freezer');
      for(const y of [5,8])for(const x of [2,6,11])L('shelfL',x,y,'shelfL');
      L('register',3,H-3,'register');L('counter',4,H-3);L('plant',W-2,H-2);
      this.put('safe',W-2,2,{loot:'safe',locked:true,lockW:12});
    } else if(this.kind==='clinic'){
      for(let y=2;y<H-1;y++)if(y!==6&&y!==7)this.g[y*W+7]=IW;
      for(let y=2;y<H-1;y++)for(let x=8;x<W-1;x++)this.g[y*W+x]=FT;
      L('desk',1,2,'desk');L('plant',4,2);L('medcab',5,2,'medcab');L('chair',1,6);L('chair',2,6);L('chair',4,6);L('shelf',1,8,'shelf');
      L('medcab',8,2,'medcab');L('medcab',9,2,'medcab');L('hbed',11,2);L('hbed',13,2);L('hbed',11,6);L('hbed',13,6);L('counter',8,8,'counter');
      this.put('safe',5,8,{loot:'safe',locked:true,lockW:14});
    } else if(this.kind==='cabin'){
      for(const x of [1,3,5])L('bed',x,2);L('chest',7,2);L('stove',9,2);L('counter',10,2);L('rug',3,5);L('table',7,5);L('chair',9,5);L('plant',10,7);
      for(const x of [1,3,5])this.sleep.push([x*TS+8,4*TS+2,true]);
      for(const [x,y] of [[1,6],[2,7],[5,7],[8,7],[1,7],[3,7],[9,7],[4,7],[6,7],[8,6]])this.sleep.push([x*TS+8,y*TS+12,false]);
    }
    this.spawn={x:dx*TS+8,y:(H-2)*TS+10};
  }
  floorSpots(minDoor){const out=[];for(let y=2;y<this.h-1;y++)for(let x=1;x<this.w-1;x++){if(this.blocked(x,y,'z'))continue;if(Math.hypot(x-this.door.x,y-this.door.y)<minDoor)continue;out.push([x,y]);}return out;}
  lootLeft(){let n=0;for(const o of this.objects)if(o.kind==='furn'&&(o.loot||o.special)&&!o.searched)n++;return n;}
  renderGround(){
    const g=this.groundC.getContext('2d'),W=this.w,R=mulberry32(this.seed);
    const wallC={house:['#c9a27a','#b88f68'],market:['#d8d0b8','#c4bca4'],clinic:['#d8e8e8','#b8d0d0'],cabin:['#9a6535','#7a4c26']}[this.kind];
    for(let y=0;y<this.h;y++)for(let x=0;x<W;x++){
      const t=this.g[y*W+x],X=x*TS,Y=y*TS,p=(c,a,b,w=1,h=1)=>{g.fillStyle=c;g.fillRect(X+a,Y+b,w,h);};
      if(t===FL||t===DR){p('#b07a45',0,0,16,16);for(let r=0;r<4;r++){p('#9a6535',0,r*4+3,16,1);p('#c48a52',0,r*4,16,1);p('#8a5a2e',((x*5+r*7)%4)*4+2,r*4,1,3);}
        if(t===DR){p('#8a4a3a',2,2,12,10);p('#a85a48',3,3,10,8);p('#e8d8a0',0,13,16,3);}}
      else if(t===FT){for(let j=0;j<2;j++)for(let i=0;i<2;i++)p((i+j+x+y)%2?'#e8e0d0':'#d0c8b8',i*8,j*8,8,8);p('#bab2a2',0,0,16,1);p('#bab2a2',0,0,1,16);}
      else if(t===IW){
        const below=this.ground(x,y+1);
        if(below!==IW&&below!==VD){
          p(wallC[0],0,0,16,16);for(let i=0;i<16;i+=4)p(wallC[1],i,0,2,13);if(this.kind==='cabin')for(let j=1;j<13;j+=4)p(wallC[1],0,j,16,1);
          p('#6a4020',0,13,16,3);p('#8a5a2e',0,13,16,1);p(shade(wallC[0],-.3),0,0,16,1);
          if(R()<.22&&x>1&&x<W-2&&y<=1){p('#e8dcb8',3,2,10,9);p('#8fc8e6',4,3,8,7);p('#c8eaf8',4,3,3,2);p('#e8dcb8',7,3,1,7);p('#e8dcb8',4,6,8,1);}
        } else {p('#3a2a20',0,0,16,16);p('#4a3628',1,1,14,14);if(this.walkG(this.ground(x,y-1)))p('#6a4a34',0,0,16,1);if(this.walkG(this.ground(x-1,y)))p('#6a4a34',0,0,1,16);if(this.walkG(this.ground(x+1,y)))p('#2a1e16',15,0,1,16);}
      } else p('#140c08',0,0,16,16);
    }
    this.groundDirty=false;
  }
}

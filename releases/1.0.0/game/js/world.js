'use strict';
/* 末日农场 · 地图生成、地块、寻路 */
const MW=80,MH=80,CX=40,CY=40;
const GR=0,FO=1,DI=2,WA=3;

function valueNoise(rng,scale){
  const gw=Math.ceil(MW/scale)+2,gh=Math.ceil(MH/scale)+2,v=new Float32Array(gw*gh);
  for(let i=0;i<v.length;i++)v[i]=rng();
  const sm=t=>t*t*(3-2*t);
  return (x,y)=>{const fx=x/scale,fy=y/scale,ix=Math.floor(fx),iy=Math.floor(fy),tx=sm(fx-ix),ty=sm(fy-iy);
    const a=v[iy*gw+ix],b=v[iy*gw+ix+1],c=v[(iy+1)*gw+ix],d=v[(iy+1)*gw+ix+1];
    return a+(b-a)*tx+(c-a)*ty+(a-b-c+d)*tx*ty;};
}
class Heap{
  constructor(){this.k=[];this.v=[];}
  get size(){return this.k.length;}
  push(key,val){const k=this.k,v=this.v;let i=k.length;k.push(key);v.push(val);
    while(i>0){const p=(i-1)>>1;if(k[p]<=k[i])break;[k[p],k[i]]=[k[i],k[p]];[v[p],v[i]]=[v[i],v[p]];i=p;}}
  pop(){const k=this.k,v=this.v,top=v[0],tk=k[0],lk=k.pop(),lv=v.pop();
    if(k.length){k[0]=lk;v[0]=lv;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<k.length&&k[l]<k[m])m=l;if(r<k.length&&k[r]<k[m])m=r;if(m===i)break;[k[m],k[i]]=[k[i],k[m]];[v[m],v[i]]=[v[i],v[m]];i=m;}}
    this.lastKey=tk;return top;}
}
function isSolid(o,who){
  if(!o)return false;
  if(o.kind==='plot'||o.kind==='stump')return false;
  if(o.kind==='bld'){if(o.type==='spikes'||o.type==='torch')return false;if(o.type==='gate')return who==='z';return true;}
  return true;
}
const DIRS8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

class World{
  constructor(seed){
    this.seed=seed;this.rng=mulberry32(seed);
    this.g=new Uint8Array(MW*MH);this.obj=new Array(MW*MH).fill(null);this.objects=new Set();
    this.flow=new Float32Array(MW*MH).fill(Infinity);
    this.flowDirty=true;this.groundDirty=true;this.mapDirty=true;this.core=null;this.survivorSpots=[];
    this.groundC=mk(MW*TS,MH*TS);
  }
  inb(x,y){return x>=0&&y>=0&&x<MW&&y<MH;}
  at(x,y){return this.inb(x,y)?this.obj[y*MW+x]:null;}
  ground(x,y){return this.inb(x,y)?this.g[y*MW+x]:WA;}
  place(o){o.w=o.w||1;o.h=o.h||1;for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++)this.obj[(o.y+j)*MW+o.x+i]=o;this.objects.add(o);this.flowDirty=this.mapDirty=true;return o;}
  remove(o){for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){const k=(o.y+j)*MW+o.x+i;if(this.obj[k]===o)this.obj[k]=null;}this.objects.delete(o);this.flowDirty=this.mapDirty=true;}
  free(x,y,w=1,h=1){for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(!this.inb(x+i,y+j)||this.g[(y+j)*MW+x+i]===WA||this.obj[(y+j)*MW+x+i])return false;}return true;}
  blocked(x,y,who){if(!this.inb(x,y))return true;if(this.g[y*MW+x]===WA)return true;return isSolid(this.obj[y*MW+x],who);}
  collides(x,y,r,who){
    const x0=Math.floor((x-r)/TS),x1=Math.floor((x+r)/TS),y0=Math.floor((y-r)/TS),y1=Math.floor((y+r)/TS);
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(this.blocked(tx,ty,who))return true;return false;
  }
  generate(){
    const R=this.rng,forest=valueNoise(R,9),lakeN=valueNoise(R,5),rockN=valueNoise(R,7);
    const dC=(x,y)=>Math.hypot(x-CX,y-CY);
    // 湖泊
    const lakes=[];const a0=R()*Math.PI*2,d0=10+R()*3;
    lakes.push({x:CX+Math.cos(a0)*d0,y:CY+Math.sin(a0)*d0,r:3.6+R()*1.4});
    for(let i=0;i<3;i++){const a=R()*Math.PI*2,d=18+R()*18;lakes.push({x:CX+Math.cos(a)*d,y:CY+Math.sin(a)*d,r:3+R()*4});}
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
      let g=GR;for(const L of lakes){if(Math.hypot(x-L.x,y-L.y)<L.r*(.75+.5*lakeN(x,y)))g=WA;}
      if(dC(x,y)<7.5)g=GR;this.g[y*MW+x]=g;
    }
    // 土路：从营地向四方延伸
    const roads=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const [dx,dy] of roads){
      let x=CX,y=CY,lat=0;
      for(let s=0;s<60;s++){
        x+=dx;y+=dy;if(R()<.25)lat+=R()<.5?-1:1;lat=Math.max(-3,Math.min(3,lat));
        const px=dx?x:CX+lat,py=dy?y:CY+lat;
        for(let k=0;k<2;k++){const qx=px+(dy?k:0),qy=py+(dx?k:0);if(this.inb(qx,qy)&&this.g[qy*MW+qx]!==WA&&dC(qx,qy)>3)this.g[qy*MW+qx]=DI;}
        if(!this.inb(x,y))break;
      }
    }
    // 营地小屋
    const core={kind:'core',x:CX-1,y:CY-1,w:3,h:2,hp:600,maxHp:600};this.core=this.place(core);
    for(let y=CY-2;y<=CY+2;y++)for(let x=CX-3;x<=CX+3;x++)if(this.g[y*MW+x]===DI)this.g[y*MW+x]=GR;
    this.g[(CY+1)*MW+CX]=DI;this.g[(CY+2)*MW+CX]=DI;
    // 树、石头、灌木
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
      const g=this.g[y*MW+x],d=dC(x,y);if(g===WA||d<8)continue;
      const f=forest(x,y);
      if(f>.57&&g!==DI)this.g[y*MW+x]=FO;
      if(this.obj[y*MW+x])continue;
      if(g===DI){if(R()<.004)this.place({kind:'rock',x,y,v:0,hp:4});continue;}
      if(f>.57&&R()<.52){this.addTree(x,y,f);continue;}
      if(R()<.03){this.addTree(x,y,f);continue;}
      if(R()<.018+(rockN(x,y)>.68?.12:0)){this.place({kind:'rock',x,y,v:R()<.3?1:0,ore:R()<.18,hp:4});continue;}
      if(R()<.012)this.place({kind:'bush',x,y,berries:true});
    }
    // 营地附近的几棵树和石头，方便第一天
    let added=0;for(let t=0;t<200&&added<7;t++){const a=R()*6.28,d=5.5+R()*2.5,x=Math.round(CX+Math.cos(a)*d),y=Math.round(CY+Math.sin(a)*d);if(this.free(x,y)&&this.g[y*MW+x]!==DI&&Math.abs(x-CX)>1){added<5?this.addTree(x,y,.5):this.place({kind:'rock',x,y,v:0,hp:4});added++;}}
    // 废墟
    const kinds=['house','house','house','car','car','crate','crate'];let placed=0;
    for(let t=0;t<900&&placed<17;t++){
      const v=kinds[Math.floor(R()*kinds.length)],w=v==='house'?2:v==='car'?2:1,h=v==='house'?2:1;
      const x=2+Math.floor(R()*(MW-4-w)),y=2+Math.floor(R()*(MH-4-h)),d=dC(x,y);if(d<11)continue;
      if(v==='car'&&this.g[y*MW+x]!==DI&&R()<.7)continue;
      let ok=true;for(let j=-1;j<=h&&ok;j++)for(let i=-1;i<=w&&ok;i++){const xx=x+i,yy=y+j;if(!this.inb(xx,yy)||this.g[yy*MW+xx]===WA)ok=false;const o=this.at(xx,yy);if(o&&(o.kind==='ruin'||o.kind==='core'))ok=false;}
      if(!ok)continue;
      for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++){const o=this.at(x+i,y+j);if(o)this.remove(o);}
      this.place({kind:'ruin',v,x,y,w,h,searched:false});placed++;
    }
    // 初始幸存者
    for(let t=0;t<400&&this.survivorSpots.length<2;t++){const x=2+Math.floor(R()*(MW-4)),y=2+Math.floor(R()*(MH-4));if(dC(x,y)>16&&this.free(x,y))this.survivorSpots.push([x,y]);}
    // 初始农田与火把
    for(const [x,y] of [[CX-5,CY+2],[CX-4,CY+2],[CX-5,CY+3],[CX-4,CY+3]]){const o=this.at(x,y);if(o)this.remove(o);this.g[y*MW+x]=GR;this.place({kind:'plot',x,y,watered:false,crop:null});}
    for(const [x,y] of [[CX-2,CY+1],[CX+2,CY+1]]){const o=this.at(x,y);if(!o)this.place({kind:'bld',type:'torch',x,y,hp:40,maxHp:40});}
    this.groundDirty=true;
  }
  addTree(x,y,f){const R=this.rng;const pine=f>.62?R()<.55:R()<.2;this.place({kind:'tree',x,y,t:pine?'pine':(R()<.14?'aut':'oak'),v:Math.floor(R()*4),hp:5});}
  addRandom(kind,minD,extra){
    const R=Math.random;for(let t=0;t<300;t++){const x=2+Math.floor(R()*(MW-4)),y=2+Math.floor(R()*(MH-4));
      if(Math.hypot(x-CX,y-CY)<minD||!this.free(x,y)||this.g[y*MW+x]===WA)continue;return this.place(Object.assign({kind,x,y},extra));}
    return null;
  }
  /* 地面绘制 */
  renderGround(){
    const g=this.groundC.getContext('2d');
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)this.paintTile(g,x,y);
    this.groundDirty=false;
  }
  paintTile(g,x,y){
    const r=mulberry32((x*7919+y*104729+this.seed)|0);const t=this.g[y*MW+x];const X=x*TS,Y=y*TS;
    const p=(c,a,b,w=1,h=1)=>{g.fillStyle=c;g.fillRect(X+a,Y+b,w,h);};
    const ri=n=>Math.floor(r()*n);
    if(t===GR||t===FO){
      const P=t===GR?['#6aab3f','#5b9a36','#4a8530','#82c04f','#96d05e']:['#57943a','#4b8532','#3c6f29','#669f44','#78b04f'];
      p(P[0],0,0,16,16);
      for(let i=0;i<10;i++)p(P[1],ri(16),ri(16),1+ri(2),1);
      for(let i=0;i<4;i++){const a=ri(14),b=ri(13);p(P[2],a,b+1);p(P[2],a+2,b+1);p(P[2],a+1,b+2);p(P[3],a+1,b);}
      for(let i=0;i<3;i++)p(P[4],ri(16),ri(16));
      if(t===GR&&r()<.07){const a=1+ri(12),b=1+ri(12),fc=['#ffffff','#f5d442','#f08ab0','#a8c8ff'][ri(4)];p(fc,a,b);p(fc,a+2,b);p(fc,a+1,b-1);p(fc,a+1,b+1);p('#f0c040',a+1,b);}
      // 与水和土路的边缘
      const nb=(dx,dy)=>this.ground(x+dx,y+dy);
      if(nb(0,-1)===WA){p('#7b5232',0,0,16,2);p('#5e3d24',0,2,16,1);}
      if(nb(-1,0)===WA)p('#7b5232',0,0,2,16);if(nb(1,0)===WA)p('#7b5232',14,0,2,16);
    } else if(t===DI){
      p('#c08a52',0,0,16,16);for(let i=0;i<8;i++)p('#a8743f',ri(16),ri(16),1+ri(2),1);for(let i=0;i<5;i++)p('#d4a06a',ri(16),ri(16));
      if(r()<.3)p('#8f8a80',ri(15),ri(15),2,1);
      const nb=(dx,dy)=>this.ground(x+dx,y+dy);
      for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const n=nb(dx,dy);if(n===GR||n===FO){for(let i=0;i<5;i++){const k=ri(16);if(dy===-1)p('#6aab3f',k,0,1,1+ri(2));if(dy===1)p('#6aab3f',k,15-ri(2),1,2);if(dx===-1)p('#6aab3f',0,k,1+ri(2),1);if(dx===1)p('#6aab3f',15-ri(2),k,2,1);}}}
    } else {
      p('#3b8fd6',0,0,16,16);for(let i=0;i<4;i++)p('#2f78bf',ri(14),ri(16),2+ri(3),1);for(let i=0;i<2;i++)p('#68b4ea',ri(13),ri(16),3,1);
      const nb=(dx,dy)=>this.ground(x+dx,y+dy)!==WA;
      if(nb(0,-1)){p('#2a6fae',0,0,16,2);p('#d8f0ff',0,2,16,1);}
      if(nb(0,1))p('#d8f0ff',0,15,16,1);if(nb(-1,0))p('#d8f0ff',0,0,1,16);if(nb(1,0))p('#d8f0ff',15,0,1,16);
    }
  }
  /* 僵尸流场：从小屋向外的代价图 */
  enterCost(x,y){
    if(this.g[y*MW+x]===WA)return Infinity;const o=this.obj[y*MW+x];if(!o)return 1;
    if(o.kind==='core')return 0;if(o.kind==='plot'||o.kind==='stump')return 1;
    if(o.kind==='bld'){if(o.type==='spikes'||o.type==='torch')return 1.3;return 2+o.hp/14;}
    return Infinity;
  }
  computeFlow(){
    const D=this.flow;D.fill(Infinity);const h=new Heap();const c=this.core;
    for(let j=0;j<c.h;j++)for(let i=0;i<c.w;i++){const k=(c.y+j)*MW+c.x+i;D[k]=0;h.push(0,k);}
    while(h.size){
      const k=h.pop(),d=h.lastKey;if(d>D[k])continue;const x=k%MW,y=(k/MW)|0;const ck=this.enterCost(x,y);
      for(const [dx,dy] of DIRS8){
        const nx=x+dx,ny=y+dy;if(!this.inb(nx,ny))continue;const nk=ny*MW+nx;
        if(this.enterCost(nx,ny)===Infinity)continue;
        if(dx&&dy&&(this.blocked(x+dx,y,'z')||this.blocked(x,y+dy,'z')))continue;
        const nd=d+Math.max(ck,1)*(dx&&dy?1.414:1);
        if(nd<D[nk]){D[nk]=nd;h.push(nd,nk);}
      }
    }
    this.flowDirty=false;
  }
  /* A* 寻路（幸存者用） */
  findPath(sx,sy,tx,ty,adj,who='p',maxN=6000){
    if(!this.inb(sx,sy))return null;
    const goal=(x,y)=>adj?(Math.abs(x-tx)<=1&&Math.abs(y-ty)<=1&&!(x===tx&&y===ty)):(x===tx&&y===ty);
    if(goal(sx,sy))return [];
    const open=new Heap(),came=new Map(),gs=new Map(),sk=sy*MW+sx;gs.set(sk,0);open.push(0,sk);let n=0;
    while(open.size&&n++<maxN){
      const k=open.pop(),x=k%MW,y=(k/MW)|0;
      if(goal(x,y)){const path=[];let c=k;while(c!==sk){path.push([c%MW,(c/MW)|0]);c=came.get(c);}return path.reverse();}
      const gk=gs.get(k);
      for(const [dx,dy] of DIRS8){
        const nx=x+dx,ny=y+dy;if(this.blocked(nx,ny,who))continue;
        if(dx&&dy&&(this.blocked(x+dx,y,who)||this.blocked(x,y+dy,who)))continue;
        const nk=ny*MW+nx,ng=gk+(dx&&dy?1.414:1);
        if(ng<(gs.has(nk)?gs.get(nk):Infinity)){gs.set(nk,ng);came.set(nk,k);const hh=Math.max(Math.abs(nx-tx),Math.abs(ny-ty));open.push(ng+hh,nk);}
      }
    }
    return null;
  }
  los(x0,y0,x1,y1,who){
    const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/6);
    for(let i=1;i<n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;if(this.blocked(Math.floor(x/TS),Math.floor(y/TS),who)){const o=this.at(Math.floor(x/TS),Math.floor(y/TS));if(!o||o.kind!=='bld')return false;}}
    return true;
  }
}

'use strict';
/* 末日农场 · v1.2 新美术：直升机、冷链车、保险柜、背包物品图标（全部代码绘制） */
function sprIcon2(n){
  const c=paint(16,16,p=>{
    switch(n){
      case 'can':p('#b8c0c8',3,3,10,11);p('#e8eef2',3,3,10,1);p('#7a828a',3,13,10,1);p('#d8402f',3,6,10,5);p('#f0c040',5,7,6,3);p('#a02a20',3,10,10,1);break;
      case 'gear':disc(p,'#c8a040',8,8,5.8);for(const [x,y] of [[7,0],[7,14],[0,7],[14,7],[2,2],[12,2],[2,12],[12,12]])p('#c8a040',x,y,2,2);disc(p,'#f0d070',7,7,3.2);disc(p,'#5a4020',8,8,1.8);break;
      case 'medkit':p('#d8402f',1,3,14,11);p('#f06050',1,3,14,2);p('#a02a20',1,12,14,2);p('#f0f0ea',6,5,4,7);p('#f0f0ea',4,7,8,3);p('#5a2a20',6,1,4,2);break;
      case 'radiopart':p('#5a6068',2,5,12,9);p('#7a828a',2,5,12,2);p('#62c44a',4,9,2,2);p('#e0b040',8,9,2,2);p('#d8402f',11,9,1,2);p('#c8ccd0',12,0,1,6);p('#2a2a2a',3,12,10,1);break;
      case 'blackbox':p('#e07020',1,3,14,11);p('#f09040',1,3,14,2);p('#a04a10',1,12,14,2);p('#2a2a2a',3,6,10,2);p('#2a2a2a',3,9,10,1);p('#f0f0ea',4,6,2,2);break;
      case 'key':disc(p,'#f0c040',5,5,3.6);disc(p,'#8a6a20',5,5,1.4);p('#f0c040',7,7,7,2);p('#f0c040',11,9,2,3);p('#f0c040',13,9,1,2);p('#fff0a0',4,3,2,1);break;
      case 'fuel':p('#c8302a',2,3,12,12);p('#e85a4a',2,3,12,2);p('#8a2018',2,13,12,2);p('#8a2018',9,0,4,4);p('#e8e0c8',4,6,6,5);p('#3a3a3a',5,7,1,3);p('#3a3a3a',7,7,1,3);p('#3a3a3a',5,8,3,1);break;
      case 'note':p('#f0e8d0',3,2,10,12);p('#d8cca8',3,12,10,2);for(let y=4;y<11;y+=2)p('#8a7a5a',5,y,6,1);p('#c04040',11,2,2,3);break;
      case 'bag':p('#6a5a3a',3,4,10,11);p('#8a7a4a',4,5,8,3);p('#4a3e28',3,13,10,2);p('#4a3e28',5,1,6,3);p('#e0b040',7,9,2,2);break;
      case 'lock':p('#9aa0a6',4,1,8,2);p('#9aa0a6',3,2,2,6);p('#9aa0a6',11,2,2,6);p('#c8a040',2,7,12,8);p('#f0d070',2,7,12,1);p('#3a2a1a',7,10,2,3);break;
      case 'hoe2':for(let i=0;i<10;i++){p('#a8743c',2+i,14-i,1,1);p('#6e4423',3+i,14-i,1,1);}p('#8a9098',9,1,6,2);p('#d8dce0',9,1,6,1);p('#8a9098',13,3,2,5);p('#5a6068',13,7,2,1);break;
      case 'rod2':for(let i=0;i<12;i++){p('#a8743c',1+i,15-i,1,1);p('#6e4423',2+i,15-i,1,1);}disc(p,'#5a6068',5,11,2);p('#c8ccd0',5,10,1,1);p('#e8e8e8',14,3,1,9);p('#c8ccd0',13,12,2,1);p('#c8ccd0',13,11,1,1);p('#d8402f',14,8,1,2);break;
      case 'sling2':p('#8f5c2f',7,9,2,6);p('#6e4423',8,9,1,6);p('#8f5c2f',4,3,2,7);p('#8f5c2f',10,3,2,7);p('#8f5c2f',5,8,6,2);p('#d8402f',5,4,6,1);p('#5a3a20',7,4,2,3);break;
      case 'xbow':p('#8f5c2f',2,8,11,2);p('#6e4423',2,9,11,1);p('#5a4030',11,1,2,14);p('#7a5a40',11,1,1,14);p('#e8e8e0',10,2,1,12);p('#c8ccd0',4,7,10,1);p('#d8402f',3,7,2,1);p('#3a2a1a',5,10,2,3);break;
      case 'hand':disc(p,'#f2c79a',8,10,4.2);p('#f2c79a',4,3,2,6);p('#f2c79a',7,2,2,6);p('#f2c79a',10,3,2,6);p('#d9a676',5,12,6,1);break;
    }
  });
  return outline(c);
}
/* 直升机侧视图（朝右），主旋翼在渲染时动态画 */
function sprHeli(broken){
  return outline(paint(64,30,p=>{
    const B=broken?'#5a5450':'#f0ece4',BD=broken?'#3a3634':'#c8c0b4',R=broken?'#6a2a20':'#d8402f',RD=broken?'#4a1a14':'#a02a20';
    // 尾梁与尾翼
    p(BD,2,10,24,3);p(B,2,10,24,1);p(R,4,11,18,1);
    p(B,1,3,4,8);p(BD,1,9,4,2);p(R,1,3,4,2);
    if(!broken){disc(p,'rgba(60,60,60,.55)',3,7,4.5);p('#3a3a3a',2,6,3,3);}
    // 机舱
    p(B,22,6,32,15);p(B,24,4,26,2);p(B,52,8,6,11);p(B,56,10,4,8);
    p(BD,22,18,36,3);p(R,22,12,36,3);p(RD,22,14,36,1);
    // 窗与挡风
    p(broken?'#2a2a2a':'#5a8ab8',44,7,10,6);p(broken?'#3a3a3a':'#8ac0ea',45,7,4,2);p(broken?'#2a2a2a':'#5a8ab8',54,10,4,4);
    p(broken?'#2a2a2a':'#5a8ab8',30,7,6,4);p(broken?'#2a2a2a':'#5a8ab8',37,7,5,4);
    // 门与红十字
    p(BD,28,6,1,12);p(BD,42,6,1,12);if(!broken){p('#f0f0ea',33,13,4,1);p(R,34,15,2,4);p(R,32,16,6,2);}
    // 旋翼轴
    p('#4a4a4a',36,1,4,4);p('#6a6a6a',37,0,2,2);
    // 起落架
    p('#4a4a4a',28,21,2,5);p('#4a4a4a',48,21,2,5);p('#3a3a3a',22,26,34,2);p('#6a6a6a',22,26,34,1);p('#3a3a3a',56,24,3,2);
    if(broken){for(let i=0;i<14;i++)p(['#1a1614','#2a2420','#4a2a20'][i%3],22+((i*13)%34),5+((i*7)%14),3,2);p('#ffa040',40,4,3,2);}
  }));
}
/* 坠毁的直升机（地面废墟，4×3 格） */
function sprWreck(){
  return outline(paint(64,46,p=>{
    // 倾覆的机身
    p('#4a4440',6,20,46,18);p('#5e5650',8,18,40,4);p('#3a3430',6,34,46,4);p('#6a2a20',6,27,46,3);
    p('#2a2a2a',38,22,10,7);p('#1a1a1a',40,23,6,4);
    for(let i=0;i<18;i++)p(['#1a1614','#2a2420','#3a2a20','#5a3a20'][i%4],8+((i*11)%42),19+((i*5)%16),3,2);
    // 断掉的尾梁
    p('#4a4440',50,30,12,4);p('#3a3430',50,33,12,1);p('#5e5650',58,24,4,8);
    // 弯掉的旋翼
    p('#3a3a3a',2,14,26,2);p('#3a3a3a',26,10,22,2);p('#2a2a2a',28,12,3,8);
    // 起落架
    p('#2a2a2a',10,38,30,2);p('#2a2a2a',14,36,2,3);p('#2a2a2a',32,36,2,3);
    // 碎片
    for(const [x,y] of [[1,40],[56,40],[46,42],[4,30],[60,18]])p('#6a6460',x,y,3,2);
  }));
}
/* 冷链车侧视图（朝右） */
function sprTruck(){
  return outline(paint(52,28,p=>{
    p('#e8e8e0',1,3,34,18);p('#ffffff',1,3,34,2);p('#b8b8b0',1,19,34,2);p('#c8c8c0',12,3,1,18);p('#c8c8c0',24,3,1,18);
    disc(p,'#3f8f8a',18,11,5);disc(p,'#e8e8e0',18,11,3);p('#3f8f8a',17,8,2,7);p('#3f8f8a',15,10,7,2);
    p('#3f8f8a',36,8,14,13);p('#5aaaa4',36,8,14,2);p('#2d6b67',36,19,14,2);p('#a8d0e8',41,10,7,5);p('#d8f0ff',42,10,3,2);p('#f0e080',49,15,2,3);
    p('#2a2a2a',0,20,51,3);for(const x of [6,28,42]){disc(p,'#1e1e22',x+2,24,3.5);disc(p,'#6a6a6a',x+2,24,1.2);}
  }));
}
/* 翻倒的冷链车（地面废墟，3×2 格） */
function sprTruckFallen(){
  return outline(paint(48,34,p=>{
    p('#d8d8d0',2,8,34,20);p('#f0f0ea',2,8,34,3);p('#a8a8a0',2,25,34,3);p('#b8b8b0',13,8,1,20);p('#b8b8b0',24,8,1,20);
    disc(p,'#3f8f8a',19,18,5);disc(p,'#d8d8d0',19,18,3);p('#3f8f8a',18,15,2,7);p('#3f8f8a',16,17,7,2);
    p('#2d6b67',36,12,10,16);p('#3f8f8a',37,13,8,6);p('#a8d0e8',38,21,6,4);
    for(const [x,y] of [[4,4],[22,4],[38,6]]){disc(p,'#1e1e22',x+3,y+2,3.2);disc(p,'#555',x+3,y+2,1);}
    for(let i=0;i<8;i++)p(['#9a9a92','#6a8a6a','#7a7a72'][i%3],3+((i*9)%32),11+((i*5)%13),2,1);
    p('#7ab040',8,28,6,2);p('#9be04a',30,29,5,2);p('#5a8a2a',20,30,4,1);
  }));
}
function sprCanister(){return outline(paint(7,10,p=>{p('#b8c0c8',0,1,7,9);p('#e8eef2',0,1,7,1);p('#7a828a',0,8,7,2);p('#62c44a',0,4,7,2);p('#5a6068',2,0,3,1);}));}
function sprSafe(){return outline(paint(16,24,p=>{p('#5a6068',0,0,16,22);p('#7a828a',1,1,14,2);p('#4a5058',1,20,14,2);p('#3a4048',2,4,12,15);disc(p,'#c8ccd0',8,11,3.6);disc(p,'#5a6068',8,11,2);p('#f0c040',8,8,1,2);p('#9aa0a6',13,9,2,5);}));}
function sprPile(){return outline(paint(14,12,p=>{p('#8a6a3a',2,3,10,8);p('#a88a50',3,3,8,3);p('#6a4e28',2,9,10,2);p('#6a4e28',5,1,4,2);p('#c8a060',4,5,2,2);}));}
const PILOT_LOOK={skin:'#e8b48a',skinD:'#c99268',hair:'#222222',hairD:'#111111',shirt:'#6a7a4a',shirtD:'#4e5c36',pants:'#5e6c40',pantsD:'#46522e',shoes:'#2e2a26',style:3,helmet:'#e8e8e0',helmetD:'#b0b0a8',visor:'#3a6a9a',badge:'#e05030'};
const MUTANT_LOOK={zombie:true,size:'x',skin:'#8a9468',skinD:'#646e48',hair:'#222222',hairD:'#111111',shirt:'#5e6c40',shirtD:'#3e4a28',pants:'#4e5c36',pantsD:'#36402a',shoes:'#2e2a26',style:3,eye:'#ff2a1a',helmet:'#c8c8c0',helmetD:'#8a8a82',visor:'#2a1a1a',crack:true,claw:true,spikes:true,badge:'#a03020'};
const DRIVER_LOOK={skin:'#e8b48a',skinD:'#c99268',hair:'#3b2416',hairD:'#2a180e',shirt:'#3f8f8a',shirtD:'#2d6b67',pants:'#4a4a52',pantsD:'#35353c',shoes:'#2e2a26',style:2,hat:'#3f8f8a',hatD:'#2d6b67'};
const DRIVER_Z={zombie:true,skin:'#9aab7a',skinD:'#7a8a5e',hair:'#3b2416',hairD:'#2a180e',shirt:'#3f8f8a',shirtD:'#2d6b67',pants:'#4a4a52',pantsD:'#35353c',shoes:'#2e2a26',style:3,eye:'#e03a2a'};
function buildSprites2(){
  for(const n of ['can','gear','medkit','radiopart','blackbox','key','fuel','note','bag','lock','hand','hoe2','rod2','sling2','xbow'])SPR.icon[n]=sprIcon2(n);
  SPR.heli=sprHeli(false);SPR.heliL=mirror(SPR.heli);SPR.heliB=sprHeli(true);SPR.heliBL=mirror(SPR.heliB);
  SPR.wreck=sprWreck();SPR.wreckS=tint(SPR.wreck,'#2a2030',.25);
  SPR.truckSide=sprTruck();SPR.truckSideL=mirror(SPR.truckSide);SPR.truck=sprTruckFallen();SPR.truckS=tint(SPR.truck,'#2a2030',.3);
  SPR.canister=sprCanister();SPR.pile=sprPile();SPR.furn.safe=[0,1,2,3].map(()=>sprSafe());
}

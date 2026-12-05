'use strict';
/* 末日农场 · 数值与内容表 */
const DAY_SEC=210,NIGHT_SEC=120,BUILD_R=26;
const RES_KEYS=['wood','plank','stone','scrap','food','seed','med'];
const RES_NAMES={wood:'木材',plank:'木板',stone:'石头',scrap:'废料',food:'食物',seed:'种子',med:'药品'};
const DIFF={easy:{name:'休闲',zc:.7,zh:.75,res:1.25},normal:{name:'普通',zc:1,zh:1,res:1},hard:{name:'噩梦',zc:1.35,zh:1.3,res:.85}};
const MODES={
  story:{name:'剧情模式',desc:'跟着任务一步步修好电台、救出医生、建起信号塔，呼叫救援离开这里。'},
  free:{name:'自由模式',desc:'没有终点的末日生活。开局物资更多，尸潮成长更慢，想怎么建就怎么建。'},
  challenge:{name:'挑战模式',desc:'带着特殊规则的硬核关卡，撑过指定夜数就算通关。'},
};
const CHALLENGES=[
  {id:'lone',name:'孤狼求生',desc:'不能招募任何幸存者，一个人撑过 10 夜。',nights:10,rule:{noRecruit:true}},
  {id:'horde',name:'尸潮狂欢',desc:'每晚的僵尸数量翻倍，撑过 10 夜。',nights:10,rule:{zc:2}},
  {id:'plague',name:'感染爆发',desc:'被抓伤更容易感染，新来的人四成带病，撑过 10 夜。',nights:10,rule:{inf:3,recruitInf:.4}},
  {id:'famine',name:'饥荒之年',desc:'作物长得慢一半，鱼获减半，开局几乎没有存粮，撑过 10 夜。',nights:10,rule:{crop:.5,fish:.5,food0:2}},
  {id:'rush',name:'极速之夜',desc:'白天只有平时一半长，撑过 8 夜。',nights:8,rule:{day:.5}},
];
/* 建筑：w×h 占地，oh = 屋顶/塔顶往上遮住的格数（用于不重叠检查） */
const BLD={
  wall_wood:{name:'木栅栏',cat:'def',cost:{wood:3},hp:100,solid:true,wall:true,oh:1,desc:'便宜的木墙，拦住僵尸'},
  wall_plank:{name:'木板墙',cat:'def',cost:{plank:3},hp:230,solid:true,wall:true,oh:1,desc:'用木板钉的结实墙'},
  wall_stone:{name:'石墙',cat:'def',cost:{stone:4},hp:320,solid:true,wall:true,oh:1,desc:'最结实的墙，适合守正面'},
  gate:{name:'木门',cat:'def',cost:{wood:4,plank:2},hp:180,solid:true,wall:true,oh:1,desc:'你和幸存者能通过，僵尸不能'},
  tower_arrow:{name:'箭塔',cat:'def',cost:{wood:8,stone:4},hp:150,solid:true,range:7,dmg:10,cd:.8,oh:2,desc:'自动射击 7 格内的僵尸'},
  tower_ballista:{name:'弩炮塔',cat:'def',cost:{plank:6,scrap:6},hp:200,solid:true,range:9,dmg:30,cd:1.6,oh:2,desc:'射程远，弩箭能穿透一串僵尸'},
  tower_cannon:{name:'石炮塔',cat:'def',cost:{stone:10,scrap:6},hp:260,solid:true,range:6,dmg:32,cd:2.2,aoe:22,oh:1,desc:'炮弹落地爆炸，打一片'},
  spikes:{name:'尖刺陷阱',cat:'def',cost:{wood:4,stone:2},hp:60,dmg:14,cd:.6,oh:0,desc:'踩上去的僵尸持续受伤'},
  wire:{name:'铁丝网',cat:'def',cost:{scrap:2,wood:1},hp:80,oh:0,desc:'僵尸走过会被拖慢并划伤'},
  torch:{name:'火把',cat:'def',cost:{wood:2},hp:40,oh:1,desc:'夜里照亮周围'},
  lumber:{name:'伐木场',cat:'prod',w:2,h:2,cost:{wood:20,stone:6},hp:260,solid:true,oh:1,job:'lumber',cap:2,desc:'幸存者伐木必须有它，每座容纳 2 名伐木工'},
  fishery:{name:'渔夫房',cat:'prod',w:2,h:2,cost:{wood:16,plank:4},hp:220,solid:true,oh:1,job:'fish',cap:2,water:true,desc:'建在水边 3 格内，每座容纳 2 名渔夫'},
  workshop:{name:'木工坊',cat:'prod',w:2,h:2,cost:{wood:15,stone:8},hp:240,solid:true,oh:1,job:'craft',cap:1,desc:'加工木板、打造武器，可派 1 名工匠自动加工'},
  hospital:{name:'医院',cat:'prod',w:3,h:2,cost:{plank:12,stone:10,scrap:6},hp:320,solid:true,oh:1,desc:'治疗伤员、检查和治疗感染'},
  dorm:{name:'宿舍',cat:'prod',w:2,h:2,cost:{wood:18,plank:6},hp:240,solid:true,oh:1,beds:4,desc:'多住 4 个幸存者'},
  radio:{name:'信号塔',cat:'prod',w:2,h:2,cost:{plank:20,scrap:30,stone:10},hp:400,solid:true,oh:3,desc:'向外界发出求救信号'},
  plot:{name:'耕地',cat:'farm',cost:{},oh:0,desc:'开垦一块农田'},
};
const BUILD_CATS=[
  {id:'def',name:'防御',items:['wall_wood','wall_plank','wall_stone','gate','tower_arrow','tower_ballista','tower_cannon','spikes','wire','torch']},
  {id:'prod',name:'生产与生活',items:['lumber','fishery','workshop','hospital','dorm','radio']},
  {id:'farm',name:'农田与工具',items:['plot','repair','remove']},
];
const BLD_SPR={wall_wood:{dy:-10},wall_plank:{dy:-10},wall_stone:{dy:-8},gate:{dy:-10},tower_arrow:{dy:-20},tower_ballista:{dy:-20},tower_cannon:{dy:-10},
  spikes:{dy:0},wire:{dy:0},torch:{dy:-6},lumber:{dy:-16},fishery:{dy:-16},workshop:{dy:-16},hospital:{dy:-16},dorm:{dy:-16},radio:{dy:-48},plot:{dy:0}};
const ZT={
  walker:{name:'行尸',hp:30,spd:21,dmg:7,bdmg:9,cd:1.1,r:5,inf:.16},
  runner:{name:'疾跑者',hp:20,spd:44,dmg:5,bdmg:6,cd:.8,r:5,inf:.14},
  spitter:{name:'喷吐者',hp:32,spd:19,dmg:8,bdmg:10,cd:2.2,r:5,ranged:86,inf:.1},
  brute:{name:'胖子',hp:130,spd:14,dmg:18,bdmg:32,cd:1.4,r:8,inf:.22},
  bloater:{name:'自爆者',hp:45,spd:16,dmg:0,bdmg:0,cd:1,r:8,inf:.3,boom:true},
  boss:{name:'尸王',hp:620,spd:17,dmg:24,bdmg:38,cd:1.4,r:11,inf:.4},
  pilot:{name:'变异机长',hp:1500,spd:26,dmg:24,bdmg:45,cd:1.1,r:12,inf:.5,mega:true},
};
const TRAITS={
  hard:{name:'勤劳',desc:'干活效率 +50%'},shot:{name:'神射手',desc:'当守卫时伤害 +60%'},scout:{name:'探险家',desc:'远征收获 +50%，风险减半'},
  strong:{name:'壮汉',desc:'生命 +50%，远征多带木石'},cook:{name:'厨师',desc:'每天黎明多做 2 份食物'},
  medic:{name:'医生',desc:'治疗时病人不那么疼，在医院时每天配 1 份药'},smith:{name:'工匠',desc:'黎明时所有建筑修复 15%，加工更快'},
  angler:{name:'钓鱼高手',desc:'当渔夫时鱼获翻倍'},
};
const NAMES=['老王','小李','阿珍','大壮','秀英','铁柱','小美','阿强','老陈','翠花','二狗','婷婷','老周','阿杰','小芳','建国','红梅','阿福','小雨','大刘','春生','玉兰','阿亮','冬冬','老赵','晓燕','石头','阿宝','小雪','国强','桂芬','阿南','海生','秋菊'];
const QUOTES=['终于看到活人了！带上我吧！','我还能干活，别丢下我……','这鬼地方，一个人撑不住了。','我知道哪里能找到物资。','你那儿有吃的吗？我可以帮你守夜。','我躲了好几天了，求你了。','让我加入吧，我会种地！','我以前是渔夫，钓鱼我在行。'];
const JOBS={lumber:'伐木',fish:'钓鱼',farm:'种田',craft:'工匠',guard:'守卫',explore:'远征',rest:'休息'};
const JOB_BLD={lumber:'lumber',fish:'fishery',craft:'workshop'};
const FISH=[{name:'鲫鱼',food:2,diff:.22,w:50},{name:'鲈鱼',food:3,diff:.36,w:30},{name:'鲶鱼',food:5,diff:.52,w:15},{name:'金鳞鱼',food:10,diff:.66,w:5,scrap:3}];
const WEAPONS={stick:{name:'木棍',dmg:14,spr:'club'},machete:{name:'砍刀',dmg:22,spr:'sword'},fireaxe:{name:'消防斧',dmg:32,spr:'faxe',chop:1.3}};
const RANGED={sling:{name:'弹弓',dmg:13,cd:.5,spd:250},crossbow:{name:'弩',dmg:26,cd:.75,spd:330}};
const RECIPES=[
  {id:'plank',name:'木板',need:{wood:2},get:{plank:1},multi:true,desc:'2 木材 → 1 木板'},
  {id:'medkit',name:'自制急救包',need:{food:2,scrap:1},get:{med:1},desc:'烈酒加布条，凑合能用'},
  {id:'machete',name:'砍刀',need:{scrap:4,plank:2},weapon:'machete',desc:'近战伤害 22'},
  {id:'fireaxe',name:'消防斧',need:{scrap:10,plank:4},weapon:'fireaxe',desc:'近战伤害 32，砍树更快'},
  {id:'crossbow',name:'弩',need:{plank:6,scrap:6},ranged:'crossbow',desc:'替换弹弓，伤害 26（用石头当弹药）'},
  {id:'bag1',name:'登山背包',need:{plank:4,scrap:8,food:3},bag:1,desc:'背包从 6×4 格扩大到 7×5 格'},
  {id:'bag2',name:'军用背包',need:{plank:8,scrap:16,med:1},bag:2,desc:'背包扩大到 8×6 格（要先有登山背包）'},
];
const BASE_MODS={chop:1,crop:1,cropBonus:0,fishBar:0,fishBonus:0,arrowDmg:1,towerRate:1,wallHp:1,thorns:0,pDmg:1,leech:0,loot:1,expLoot:1,expRisk:1,burn:false,multi:0,cost:1,autoRepair:0,speed:1,slingDmg:1,slingFree:0,work:1,guardDmg:1,guardRange:0,vision:1,cannonDmg:1,aoe:1,foodDay:0,spike:1,infRes:1};
const PERKS=[
  {id:'axe',name:'锋利斧刃',desc:'砍树挖石速度 +40%',max:3,r:0,ap:m=>{m.chop*=1.4;}},
  {id:'harvest',name:'丰收之神',desc:'作物生长 +35%，每次收获多 1 食物',max:3,r:0,ap:m=>{m.crop*=1.35;m.cropBonus++;}},
  {id:'fisher',name:'老练渔夫',desc:'钓鱼绿条加长 30%，鱼获多 1 食物',max:3,r:0,ap:m=>{m.fishBar+=.3;m.fishBonus++;}},
  {id:'bow',name:'强弓劲弩',desc:'箭塔和弩炮塔伤害 +30%',max:4,r:0,ap:m=>{m.arrowDmg*=1.3;}},
  {id:'rapid',name:'速射机关',desc:'所有塔的攻速 +20%',max:3,r:1,ap:m=>{m.towerRate*=1.2;}},
  {id:'fort',name:'坚固工事',desc:'墙和门的生命 +40%，已建的也算',max:3,r:0,ap:m=>{m.wallHp*=1.4;},fx:()=>scaleWalls(1.4)},
  {id:'thorn',name:'荆棘围栏',desc:'僵尸打墙时自己受到 6 点伤害',max:3,r:1,ap:m=>{m.thorns+=6;}},
  {id:'blade',name:'战斗本能',desc:'近战伤害 +30%',max:4,r:0,ap:m=>{m.pDmg*=1.3;}},
  {id:'body',name:'强健体魄',desc:'生命上限 +30 并回满',max:4,r:0,ap:()=>{},fx:()=>{P.maxHp+=30;P.hp=P.maxHp;}},
  {id:'leech',name:'嗜血',desc:'每杀一只僵尸回复 3 生命',max:2,r:1,ap:m=>{m.leech+=3;}},
  {id:'scav',name:'拾荒专家',desc:'搜刮的收获 +50%',max:2,r:0,ap:m=>{m.loot*=1.5;}},
  {id:'call',name:'号召力',desc:'立刻有一名幸存者来投奔（需要床位）',max:9,r:1,ap:()=>{},fx:()=>{const s=joinNewSurvivor(true);if(s)msg(`${s.name}（${TRAITS[s.trait].name}）加入了营地！`,'good');else msg('床位不够，来投奔的人只好离开了。','warn');},ok:()=>G.rule.noRecruit!==true},
  {id:'vet',name:'远征老兵',desc:'远征收获 +40%，风险 -50%',max:2,r:0,ap:m=>{m.expLoot*=1.4;m.expRisk*=.5;}},
  {id:'fire',name:'燃烧箭',desc:'箭塔和守卫的箭会点燃僵尸',max:1,r:2,ap:m=>{m.burn=true;}},
  {id:'multi',name:'多重射击',desc:'箭塔每次多射 1 支箭',max:2,r:2,ap:m=>{m.multi++;}},
  {id:'supply',name:'补给空投',desc:'立刻获得 木15 木板5 石10 废料5 食物6 药品1',max:9,r:0,ap:()=>{},fx:()=>give({wood:15,plank:5,stone:10,scrap:5,food:6,med:1})},
  {id:'thrift',name:'节俭建造',desc:'所有建筑花费 -20%',max:2,r:1,ap:m=>{m.cost*=.8;}},
  {id:'repair',name:'自动修复',desc:'每天黎明所有建筑恢复 30% 生命',max:2,r:1,ap:m=>{m.autoRepair+=.3;}},
  {id:'swift',name:'疾风步',desc:'移动速度 +15%',max:2,r:0,ap:m=>{m.speed*=1.15;}},
  {id:'sling',name:'神射手',desc:'弹弓/弩伤害 +50%，25% 几率不耗石头',max:2,r:0,ap:m=>{m.slingDmg*=1.5;m.slingFree=Math.min(.6,m.slingFree+.25);}},
  {id:'work',name:'高效分工',desc:'幸存者干活效率 +40%',max:3,r:0,ap:m=>{m.work*=1.4;}},
  {id:'watch',name:'守夜人',desc:'守卫伤害 +40%，射程 +1',max:3,r:0,ap:m=>{m.guardDmg*=1.4;m.guardRange++;}},
  {id:'eyes',name:'夜视',desc:'夜晚视野 +50%',max:1,r:0,ap:m=>{m.vision*=1.5;}},
  {id:'cannon',name:'火药改良',desc:'石炮塔伤害 +35%，爆炸范围 +30%',max:3,r:1,ap:m=>{m.cannonDmg*=1.35;m.aoe*=1.3;}},
  {id:'barn',name:'粮仓',desc:'每天黎明自动获得 3 食物',max:3,r:0,ap:m=>{m.foodDay+=3;}},
  {id:'core',name:'加固小屋',desc:'小屋生命上限 +250 并修满',max:3,r:1,ap:()=>{},fx:()=>{const c=G.world.core;c.maxHp+=250;c.hp=c.maxHp;}},
  {id:'spike',name:'淬毒尖刺',desc:'尖刺陷阱伤害 +60%，更耐用',max:2,r:1,ap:m=>{m.spike*=1.6;}},
  {id:'mask',name:'防护口罩',desc:'大家被抓伤后感染的几率 -40%',max:2,r:1,ap:m=>{m.infRes*=.6;}},
];
const RARITY=[{name:'普通',col:'#6b4a2a'},{name:'稀有',col:'#2f6fb8'},{name:'史诗',col:'#8a3fb0'}];
const DIR_NAME={N:'北',E:'东',S:'南',W:'西'};
const RUIN_NAME={house:'民房',market:'超市',clinic:'诊所',car:'废弃汽车',crate:'物资箱',drop:'空投箱',cabin:'你的小屋'};

/* ===== v1.2：背包物品、搜刮表、工具栏 ===== */
const CAMP_R=12;   // 营地范围（格）：进入营地自动卸下背包
const ITEM={
  log:{name:'木材',res:'wood',w:2,h:1,max:10,ic:'wood'},
  plank:{name:'木板',res:'plank',w:2,h:1,max:8,ic:'plank'},
  stone:{name:'石头',res:'stone',w:1,h:1,max:10,ic:'stone'},
  scrap:{name:'废料',res:'scrap',w:1,h:1,max:10,ic:'scrap'},
  food:{name:'食物',res:'food',w:1,h:1,max:6,ic:'food'},
  seed:{name:'种子',res:'seed',w:1,h:1,max:10,ic:'seed'},
  med:{name:'药品',res:'med',w:1,h:1,max:3,ic:'med'},
  can:{name:'罐头',res:'food',w:1,h:1,max:4,ic:'can'},
  fish:{name:'鲜鱼',res:'food',w:2,h:1,max:10,ic:'fish'},
  gear:{name:'齿轮零件',res:'scrap',w:1,h:1,max:6,ic:'gear'},
  medkit:{name:'急救箱',res:'med',w:2,h:2,max:4,ic:'medkit'},
  radiopart:{name:'无线电零件',quest:'part',w:1,h:1,max:1,ic:'radiopart'},
  blackbox:{name:'黑匣子',quest:'blackbox',w:2,h:2,max:1,ic:'blackbox'},
  key:{name:'直升机钥匙',quest:'key',w:1,h:1,max:1,ic:'key'},
  fuel:{name:'燃油桶',quest:'fuel',w:2,h:2,max:1,ic:'fuel',carry:true},
  note:{name:'纸条',note:true,w:1,h:1,max:1,ic:'note'},
};
const RES_ITEM={wood:'log',plank:'plank',stone:'stone',scrap:'scrap',food:'food',seed:'seed',med:'med'};
/* 容器：size 格子大小；rolls [物品, 最少, 最多, 几率]；glass 碎玻璃几率 */
const LOOT_T={
  shelf:{name:'柜子',size:[4,3],glass:.35,rolls:[['scrap',1,3,.8],['seed',1,2,.5],['med',1,1,.3],['can',1,2,.4]]},
  fridge:{name:'冰箱',size:[3,4],glass:.15,rolls:[['food',2,4,.9],['can',1,2,.6]]},
  counter:{name:'橱柜',size:[3,3],glass:.3,rolls:[['food',1,2,.7],['seed',1,1,.4],['scrap',1,2,.3]]},
  wardrobe:{name:'衣柜',size:[4,4],glass:.2,rolls:[['scrap',1,2,.6],['plank',2,3,.5],['med',1,1,.3],['can',1,1,.2]]},
  desk:{name:'书桌',size:[4,3],glass:.3,rolls:[['scrap',1,3,.8],['med',1,1,.35],['gear',2,3,.2]]},
  medcab:{name:'药柜',size:[3,3],glass:.5,rolls:[['med',2,3,.9],['medkit',3,3,.3]]},
  register:{name:'收银台',size:[3,2],glass:.2,rolls:[['scrap',3,5,.9],['gear',2,3,.3]]},
  freezer:{name:'冷柜',size:[5,3],glass:.25,rolls:[['food',3,5,.9],['can',2,3,.7],['fish',3,4,.3]]},
  shelfL:{name:'货架',size:[5,3],glass:.3,rolls:[['food',1,3,.8],['seed',1,2,.6],['can',1,2,.5]]},
  safe:{name:'保险柜',size:[3,3],glass:0,rolls:[['medkit',3,3,.6],['gear',3,4,1],['gear',3,4,.6],['can',2,3,.7],['med',1,2,.6]]},
  car:{name:'废弃汽车',size:[4,3],glass:.55,rolls:[['scrap',3,6,1],['food',1,2,.5],['med',1,1,.2],['gear',2,3,.3]]},
  crate:{name:'物资箱',size:[4,3],glass:.1,rolls:[['food',1,3,.9],['seed',1,3,.5],['stone',2,4,.5],['plank',1,3,.3]]},
  drop:{name:'空投箱',size:[5,4],glass:0,rolls:[['food',4,6,1],['scrap',3,6,1],['log',4,8,1],['plank',2,4,1],['stone',3,6,.8],['seed',2,4,.8],['med',1,2,1],['medkit',3,3,.4]]},
  truck:{name:'翻倒的冷链车',size:[5,4],glass:.6,rolls:[['medkit',3,3,1],['med',1,2,.8],['can',2,3,.8],['gear',3,4,.7],['scrap',3,5,1]]},
  wreck:{name:'直升机残骸',size:[5,4],glass:.7,rolls:[['medkit',3,3,1],['scrap',4,8,1],['gear',3,4,1],['can',2,3,.7]]},
  z_walker:{name:'行尸的尸体',size:[3,2],glass:0,rolls:[['scrap',1,2,.35],['can',1,1,.2],['med',1,1,.08],['seed',1,1,.12]]},
  z_runner:{name:'疾跑者的尸体',size:[3,2],glass:0,rolls:[['food',1,1,.3],['scrap',1,2,.3]]},
  z_spitter:{name:'喷吐者的尸体',size:[3,2],glass:0,rolls:[['med',1,1,.3],['scrap',1,2,.3]]},
  z_brute:{name:'胖子的尸体',size:[3,3],glass:0,rolls:[['scrap',2,3,.7],['can',1,2,.4],['med',1,1,.2]]},
  z_bloater:{name:'自爆者的残骸',size:[3,2],glass:0,rolls:[['scrap',1,1,.2]]},
  z_boss:{name:'尸王的尸体',size:[4,4],glass:0,rolls:[['scrap',6,10,1],['medkit',3,3,.8],['can',2,4,1],['gear',3,4,.8]]},
  z_pilot:{name:'陈机长的遗体',size:[4,3],glass:0,rolls:[['medkit',3,3,1],['can',2,2,1]]},
};
const NOTES={
  lab:{title:'青岚生物 · 内部转运单',text:'样本编号 QL-7，冷藏运输，严禁开罐。\n注意：样本具有极强的神经侵染性。宿主在 48 至 72 小时内出现高热、咳嗽，随后出现攻击行为。\n若发生泄漏，立即封锁现场并上报。不要试图救治被咬伤者。\n—— 运输负责人 王振'},
  flight:{title:'救援 07 号 · 飞行日志',text:'14:20 起飞，机组：陈国栋（机长）、刘洋（医疗兵）。\n14:55 刘洋左臂有咬伤，说是在撤离点被狗咬的，自己包扎了。\n15:30 刘洋开始发烧，一直在发抖。我让他躺在后舱。\n15:42 收到地面信号塔信号，转向营地。'},
  pilot:{title:'陈机长的日记',text:'如果你看到这个，说明我没撑住。\n钥匙在我上衣口袋里。她的引擎没坏，坏的是线路和油箱。\n东边公路上那几辆车的油箱应该还没干，弄三桶燃油来，再把烧坏的线路接好。\n她还能飞。带大家离开这里。'},
  diary1:{title:'一页家书',text:'妈，镇上的人都疯了。我和小雨躲在阁楼上，听见楼下有人在挠门。\n收音机说要我们待在家里。我们会等你回来的。'},
  diary2:{title:'超市小票背面',text:'研究所那边在发「预防针」，排队的人都打了。\n打完针的人第二天全都在咳嗽。千万别去。'},
  diary3:{title:'诊所病历',text:'病人：王振，青岚生物运输员。\n高热 40.1℃，瞳孔对光反射迟钝，躁动。\n入院六小时后咬伤护士，已隔离。—— 林雪'},
};
const HOTBAR=['weapon','axe','pick','hoe','can','rod','seed','ranged','med','food'];
const HB_NAME={weapon:'武器',axe:'斧头',pick:'镐子',hoe:'锄头',can:'水壶',rod:'鱼竿',seed:'种子',ranged:'远程',med:'药品',food:'食物'};
const HB_TIP={weapon:'左键攻击',axe:'左键砍树',pick:'左键挖石头',hoe:'左键把草地开垦成耕地',can:'左键给作物浇水',rod:'左键点水面抛竿',seed:'左键在空耕地上播种',ranged:'左键/右键射击（耗石头）',med:'左键吃药：回复 35 生命',food:'左键吃东西：回复 12 生命'};

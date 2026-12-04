'use strict';
/* 末日农场 · 剧情模式 */
const ME='你',RADIO='收音机',DOC='林医生';
const QUESTS=[
  {title:'劫后余生',
   intro:[[RADIO,'（滋滋——）……重复……所有幸存者……不要……出门……（滋滋——）'],[ME,'收音机又坏了。镇子没了，路也断了，只剩这间小屋。'],[ME,'先活过今晚再说。得砍点木头，搭一座箭塔。']],
   goals:[{t:'砍倒 3 棵树',c:()=>G.obj.trees>=3,p:()=>`${Math.min(3,G.obj.trees)}/3`},{t:'建一座箭塔（按 B）',c:()=>G.obj.tower>=1},{t:'守住第一夜',c:()=>G.day>=2}],
   outro:[[ME,'天亮了……我还活着。'],[RADIO,'（滋——）……这里是……救援……频道……需要……信号……（滋——）'],[ME,'有人在发信号！收音机要是能修好就好了。']]},
  {title:'失落的零件',
   intro:[[ME,'收音机的调谐器烧了。镇上的诊所以前有对讲设备，也许能拆到零件。'],[ME,'小地图上闪着问号的就是那家诊所。里面可能有东西，带上武器。']],
   goals:[{t:'进入诊所，找到无线电零件',c:()=>!!G.story.flags.part}],target:()=>G.world.storyClinic,
   outro:[[ME,'就是这个！回去装上试试。'],[RADIO,'（滋——）……我是林……被困在……超市……求求……（滋——）'],[ME,'有人活着！不过一个人去太危险了，得先找些帮手。']]},
  {title:'同伴',
   intro:[[ME,'一个人撑不了多久。野外有人头顶冒着「！」，那是在求救的幸存者。'],[ME,'人多了要分工：建一座伐木场，就能派人去砍树。']],
   goals:[{t:'招募 2 名幸存者',c:()=>G.stats.recruited>=2,p:()=>`${Math.min(2,G.stats.recruited)}/2`},{t:'建造伐木场',c:()=>bldCount('lumber')>=1}],
   outro:[[ME,'营地总算有点样子了。现在去超市，把那个求救的人救出来。']]},
  {title:'医生',
   intro:[[ME,'信号是从超市传来的。超市大，僵尸肯定也多。'],[ME,'救出她之后，得给她一个地方行医——建一座医院。']],
   goals:[{t:'到超市救出林医生',c:()=>!!G.story.flags.doctor},{t:'建造医院',c:()=>bldCount('hospital')>=1}],target:()=>G.story.flags.doctor?null:G.world.storyMarket,
   outro:[[DOC,'谢谢你。我叫林雪，以前是镇医院的外科医生。'],[DOC,'有件事你必须知道：被抓伤的人可能已经感染了，一开始完全看不出来。'],[DOC,'过一两天才会咳嗽、发青，最后……就变成它们。']]},
  {title:'看不见的敌人',
   intro:[[DOC,'在医院可以做感染检查，每天能查一次。查出来的早期感染打针还能救。'],[DOC,'有人受伤也要来医院：拔碎片、消毒、缝合，一步都不能少。']],
   goals:[{t:'在医院做一次感染检查',c:()=>!!G.story.flags.checked}],
   outro:[[DOC,'记住，至少隔两三天就查一次。远征回来的人和新来的人尤其要查。'],[RADIO,'（滋——）……救援直升机……需要……地面信号塔……坐标……（滋——）'],[ME,'只要建起一座信号塔，他们就能找到我们！']]},
  {title:'信号塔',
   intro:[[ME,'信号塔要很多木板和废料。木工坊能把木材加工成木板，废料去镇上搜。'],[ME,'需要：木板 20、废料 30、石头 10。在建造菜单「生产与生活」里。']],
   goals:[{t:'建造信号塔（木板20 废料30 石头10）',c:()=>bldCount('radio')>=1,p:()=>`木板 ${Math.min(20,G.res.plank)}/20 废料 ${Math.min(30,G.res.scrap)}/30`}],
   outro:[[RADIO,'……收到你们的信号！直升机两天后到！坚持住！'],[ME,'信号塔在发光……整片林子的僵尸都会被吸引过来。'],[ME,'最后两夜，拼了。']]},
  {title:'最后的守夜',
   intro:[[ME,'尸潮会比以往更猛，还会有尸王。加固墙、修好塔、备足药。']],
   goals:[{t:'守住接下来的两夜',c:()=>G.story.signalDay&&G.day>=G.story.signalDay+2,p:()=>G.story.signalDay?`${Math.max(0,Math.min(2,G.day-G.story.signalDay))}/2`:''}],
   outro:[]},
];
function storyStart(){G.story={q:0,flags:{},signalDay:null,shown:-1};}
function storyFlag(f){
  if(!G||!G.story)return;G.story.flags[f]=true;
  if(f==='radio'&&!G.story.signalDay)G.story.signalDay=G.day;
}
function storyQuest(){return G&&G.story?QUESTS[G.story.q]:null;}
function storyTick(){
  if(!G||G.mode!=='story'||!G.story||G.over||UI.modal)return;
  const S=G.story,Q=QUESTS[S.q];if(!Q)return;
  if(S.shown!==S.q){S.shown=S.q;UI.openDialog(Q.intro,Q.title);return;}
  if(Q.goals.every(g=>g.c())){
    S.q++;sfx('perk');
    const next=()=>{if(QUESTS[S.q]){S.shown=S.q;UI.openDialog(QUESTS[S.q].intro,QUESTS[S.q].title);}};
    if(Q.outro&&Q.outro.length)UI.openDialog(Q.outro,Q.title+' · 完成',next);else next();
  }
}
function questTarget(){
  const Q=storyQuest();if(!Q||!Q.target)return null;const key=Q.target();if(!key)return null;
  const [x,y]=key.split(',').map(Number);const o=G.world.at(x,y);if(!o)return null;return {x:(o.x+o.w/2)*TS,y:(o.y+o.h)*TS,o};
}

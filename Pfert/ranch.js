/* The ranch owns its versioned save. Its clock advances only when gameplay supplies dt. */
const PfertRanch=(()=>{
 const key='pfert-ranch-v1';
 const tiers=[
  {id:'pleb',name:'Pleb',minutes:5,weight:64,glyph:1},
  {id:'otto',name:'Otto',minutes:10,weight:26,glyph:2},
  {id:'wallach',name:'Wallach',minutes:20,weight:9,glyph:3},
  {id:'hengst',name:'Hengst',minutes:60,weight:1,glyph:4}
 ];
 const palettes=[
  {name:'Honig',shell:'#f0c879',shade:'#a06042',light:'#fff0b0'},
  {name:'Rauchblau',shell:'#8fbaca',shade:'#425a79',light:'#cdebf3'},
  {name:'Pflaume',shell:'#cb9aba',shade:'#714b75',light:'#f8d4eb'},
  {name:'Salbei',shell:'#a8bd85',shade:'#536750',light:'#e5edb5'}
 ];
 const patterns=['Kreis','Rechteck','Raute','Kreuz'];
 const maxEggs=6,maxDrops=3,maxFoals=128,eggMissLimit=69;
 const routes={
  vineyard:{name:'Weinberg',resource:'wine',duration:45,theme:3,enemies:[0,1,4,5]},
  market:{name:'Dorfmarkt',resource:'cheese',duration:50,theme:1,enemies:[0,2,3,6]}
 };
 const careers={
  vault:{name:'Voltigierhengst',skills:['Federtritt','Kurze Route']},
  build:{name:'Bauarbeiterhengst',skills:['Tragkraft','Abkürzung']},
  farm:{name:'Bauerhengst',skills:['Käsevorrat','Marktkontakte']},
  cook:{name:'Currywurststandhengst',skills:['Reiseproviant','Festmahl']}
 };
 const snapshots=new WeakMap();
 const fresh=()=>({version:2,format:'pfert-ranch',active:0,nextId:1,eggs:[],foals:[],
  wine:0,cheese:0,care:{},mastered:[],mission:null,nextMission:1,eggMisses:0});
 const has=(catalog,id)=>typeof id==='string'&&Object.hasOwn(catalog,id);
 const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
 const levelXp=[0,4,10,18,28,40,54,70,88,108];
 const levelOf=care=>levelXp.filter(xp=>care.xp>=xp).length;
 const validIndex=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length;
 const tierOf=id=>tiers.find(tier=>tier.id===id);
 const validTime=n=>Number.isFinite(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER;
 function traits(item){
  const palette=validIndex(item.palette,palettes)?item.palette:0;
  const pattern=validIndex(item.pattern,patterns)?item.pattern:0;
  return {palette,pattern,variantId:palette*patterns.length+pattern};
 }
 function clean(raw){
  const data=fresh(),used=new Set();
  if(!raw||raw.version!==1&&!(raw.version===2&&raw.format==='pfert-ranch'))return data;
  if(validTime(raw.active))data.active=raw.active;
  for(const collection of ['foals','eggs']){
   const limit=collection==='eggs'?Math.min(maxEggs,maxFoals-data.foals.length):maxFoals;
   if(!Array.isArray(raw[collection]))continue;
   for(const item of raw[collection]){
    if(data[collection].length===limit)break;
    if(!item||!Number.isSafeInteger(item.id)||item.id<1||item.id>=Number.MAX_SAFE_INTEGER-1||used.has(item.id)||!tierOf(item.tier))continue;
    const timer=collection==='eggs'?'hatchAt':'hatchedAt';
    if(!validTime(item[timer]))continue;
    used.add(item.id);
    data[collection].push({id:item.id,tier:item.tier,...traits(item),[timer]:item[timer]});
    data.nextId=Math.max(data.nextId,item.id+1);
   }
  }
  if(Number.isSafeInteger(raw.nextId)&&raw.nextId>0&&raw.nextId<Number.MAX_SAFE_INTEGER)data.nextId=Math.max(data.nextId,raw.nextId);
  data.eggMisses=bounded(raw.eggMisses,eggMissLimit);
  for(const resource of ['wine','cheese'])data[resource]=bounded(raw[resource],9999);
  for(const foal of data.foals){
   const old=raw.care?.[foal.id];
   if(!old)continue;
   const xp=bounded(old.xp,108),career=has(careers,old.career)&&xp>=10?old.career:null;
   const first=career?bounded(old.first,2):0;
   const later=career&&xp>=40&&first?bounded(old.later,2):0;
   data.care[foal.id]={xp,career,first,later};
  }
  if(Array.isArray(raw.mastered))data.mastered=[...new Set(raw.mastered.filter(id=>has(routes,id)))];
  data.nextMission=Math.max(1,bounded(raw.nextMission,Number.MAX_SAFE_INTEGER-1));
  const job=raw.mission;
  if(job&&has(routes,job.route)&&Number.isSafeInteger(job.id)&&job.id>=1&&job.id<data.nextMission&&
   (job.foal===0||data.foals.some(foal=>foal.id===job.foal))&&
   (job.mode==='manual'||job.mode==='sent'&&validTime(job.readyAt))){
   data.mission={id:job.id,route:job.route,foal:job.foal,mode:job.mode,readyAt:job.mode==='sent'?job.readyAt:0,packed:job.packed===true};
  }
  return data;
 }
 function load(storage){
  try{
   const saved=storage?.getItem(key)??null;
   let raw;
   try{raw=JSON.parse(saved)}catch{raw=null}
   const data=clean(raw);
   snapshots.set(data,saved);
   const writable=!!storage&&(!raw||raw.version===1||raw.version===2&&raw.format==='pfert-ranch');
   return {data,writable};
  }catch{return {data:fresh(),writable:false}}
 }
 function save(storage,data){
  try{
   const before=snapshots.get(data);
   if(before!==undefined&&storage.getItem(key)!==before)return false;
   const written=JSON.stringify(data);
   storage.setItem(key,written);
   snapshots.set(data,written);
   return true;
  }catch{return false}
 }
 function rollTier(value){
  let roll=value*100;
  return tiers.find(tier=>(roll-=tier.weight)<0)??tiers[tiers.length-1];
 }
 function canStore(data,pending=0){
  return data.eggs.length+pending<maxEggs&&data.eggs.length+data.foals.length+pending<maxFoals;
 }
 function rollDrop(data,time,pending,rng=Math.random){
  if(time<1800||pending>=maxDrops||!canStore(data,pending))return null;
  const first=data.nextId===1&&pending===0;
  if(!first&&data.eggMisses<eggMissLimit&&rng()>=.018){data.eggMisses++;return null}
  data.eggMisses=0;
  return {tier:first?'pleb':rollTier(rng()).id,palette:Math.floor(rng()*palettes.length),pattern:Math.floor(rng()*patterns.length)};
 }
 function collect(data,item){
  const tier=tierOf(item.tier);
  if(!tier||!canStore(data)||data.nextId>=Number.MAX_SAFE_INTEGER-1)return null;
  const egg={id:data.nextId++,tier:tier.id,...traits(item),hatchAt:data.active+tier.minutes*60};
  data.eggs.push(egg);
  return egg;
 }
 function advance(data,dt){
  if(dt>0&&validTime(data.active+dt))data.active+=dt;
  let count=0;
  data.eggs=data.eggs.filter(egg=>{
   if(data.active+1e-8<egg.hatchAt)return true;
   const {hatchAt,...foal}=egg;
   data.foals.push({...foal,hatchedAt:hatchAt});
   count++;
   return false;
  });
  return count;
 }
 const careOf=(data,id)=>data.care[id]||{
  xp:Math.max(0,tiers.findIndex(tier=>tier.id===data.foals.find(f=>f.id===id)?.tier)),
  career:null,first:0,later:0
 };
 const addXp=(data,id,xp)=>{if(id)data.care[id]={...careOf(data,id),xp:Math.min(108,careOf(data,id).xp+xp)}};
 function train(data,id){
  const care=careOf(data,id);
  if(!data.foals.some(f=>f.id===id)||data.mission?.foal===id||care.xp>=108||data.cheese<2)return false;
  data.cheese-=2;addXp(data,id,4);return true;
 }
 function chooseCareer(data,id,career){
  const care=careOf(data,id);
  if(!data.foals.some(f=>f.id===id)||data.mission?.foal===id||care.career||levelOf(care)<3||!has(careers,career))return false;
  data.care[id]={...care,career};return true;
 }
 function learn(data,id,skill){
  const care=careOf(data,id),level=levelOf(care);
  if(!care.career||data.mission?.foal===id||!['first','later'].includes(skill)||
   care[skill]>=2||care.first+care.later>=level-1||skill==='later'&&(level<6||!care.first))return false;
  const cost=care[skill]+1;
  if(data.wine<cost)return false;
  data.wine-=cost;data.care[id]={...care,[skill]:care[skill]+1};return true;
 }
 function perks(data,id){
  const {career,first,later}=careOf(data,id);
  return {speed:career==='vault'?.08*first:0,shorter:career==='vault'?5*later:career==='build'?3*later:0,
   carry:career==='build'?first:0,shortcut:career==='build'?later:0,
   cheese:career==='farm'?first+later:0,provisions:career==='cook'?first:0,feast:career==='cook'?later:0};
 }
 function startMission(data,route,foal,mode,now=Date.now()){
  if(data.mission||data.nextMission>=Number.MAX_SAFE_INTEGER-1||!has(routes,route)||
   !['manual','sent'].includes(mode)||!(foal===0||data.foals.some(f=>f.id===foal)))return null;
  const bonus=perks(data,foal),duration=routes[route].duration-bonus.shorter;
  const packed=bonus.provisions>0&&data.cheese>0;
  if(packed)data.cheese--;
  data.mission={id:data.nextMission++,route,foal,mode,readyAt:mode==='sent'?now+duration*1000:0,packed};
  return data.mission;
 }
 function finishMission(data,id,won,performance=0,now=Date.now()){
  const job=data.mission;
  if(!job||job.id!==id||job.mode==='sent'&&job.readyAt>now)return null;
  data.mission=null;
  if(!won)return {amount:0,resource:routes[job.route].resource};
  const resource=routes[job.route].resource,bonus=perks(data,job.foal);
  const amount=(job.mode==='manual'?6:4)+bonus.carry+(resource==='cheese'?bonus.cheese:0)+(job.packed?bonus.feast+Number(job.mode==='sent'):0)+Math.min(4,bounded(performance,4));
  data[resource]=Math.min(9999,data[resource]+amount);
  addXp(data,job.foal,job.mode==='sent'?3:5);
  if(job.mode==='manual'&&!data.mastered.includes(job.route))data.mastered.push(job.route);
  return {amount,resource};
 }
 function standing(data){
  const trained=data.foals.filter(f=>careOf(data,f.id).career);
  const jobs=new Set(trained.map(f=>careOf(data,f.id).career)).size;
  const fame=data.foals.length*3+trained.length*24+data.mastered.length*10;
  return {fame,trained:trained.length,jobs,unlocked:fame>=100&&trained.length>=3&&jobs>=2};
 }
 return {key,tiers,palettes,patterns,load,save,rollDrop,rollTier,canStore,collect,advance,tierOf,traits,routes,careers,careOf,levelOf,train,chooseCareer,learn,perks,startMission,finishMission,standing};
})();
if(typeof module!=='undefined')module.exports=PfertRanch;

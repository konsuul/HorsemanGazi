/* The ranch saves the roster, per-egg progress and clicks in one versioned record. */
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
 const maxEggs=6,maxFoals=128,flightGoal=20*60,pointGoal=5_000_000,hatchClicks=3;
 const legacyRoutes=new Set(['vineyard','market']);
 const careers={
  vault:{name:'Voltigierhengst',skills:['Federtritt','Kurze Route']},
  build:{name:'Bauarbeiterhengst',skills:['Tragkraft','Abkürzung']},
  farm:{name:'Bauerhengst',skills:['Käsevorrat','Marktkontakte']},
  cook:{name:'Currywurststandhengst',skills:['Reiseproviant','Festmahl']}
 };
 const snapshots=new WeakMap();
 const fresh=()=>({version:3,format:'pfert-ranch',active:0,nextId:1,eggs:[],foals:[],
  wine:0,cheese:0,care:{},missionFame:0});
 const has=(catalog,id)=>typeof id==='string'&&Object.hasOwn(catalog,id);
 const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
 const levelXp=[0,4,10,18,28,40,54,70,88,108];
 const levelOf=care=>levelXp.filter(xp=>care.xp>=xp).length;
 const validIndex=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length;
 const tierOf=id=>tiers.find(tier=>tier.id===id);
 const validTime=n=>Number.isFinite(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER;
 const compatible=raw=>raw?.version===1||raw?.format==='pfert-ranch'&&[2,3].includes(raw.version);
 const isReady=egg=>egg.flight>=flightGoal&&egg.points>=pointGoal;
 function traits(item){
  const palette=validIndex(item.palette,palettes)?item.palette:0;
  const pattern=validIndex(item.pattern,patterns)?item.pattern:0;
  return {palette,pattern,variantId:palette*patterns.length+pattern};
 }
 function clean(raw){
  const data=fresh(),used=new Set();
  if(!compatible(raw))return data;
  if(validTime(raw.active))data.active=raw.active;
  for(const collection of ['foals','eggs']){
   const limit=collection==='eggs'?Math.min(maxEggs,maxFoals-data.foals.length):maxFoals;
   if(!Array.isArray(raw[collection]))continue;
   for(const item of raw[collection]){
    if(data[collection].length===limit)break;
    const tier=tierOf(item?.tier);
    if(!tier||!Number.isSafeInteger(item.id)||item.id<1||item.id>=Number.MAX_SAFE_INTEGER-1||used.has(item.id))continue;
    const traitsAndId={id:item.id,tier:item.tier,...traits(item)};
    if(collection==='eggs'){
     const elapsed=raw.version===3?item.flight:validTime(item.hatchAt)?Math.max(0,tier.minutes*60-Math.max(0,item.hatchAt-data.active)):0;
     const egg={...traitsAndId,flight:validTime(elapsed)?Math.min(flightGoal,elapsed):0,
      points:raw.version===3?bounded(item.points,pointGoal):0,clicks:0};
     if(isReady(egg))egg.clicks=bounded(item.clicks,hatchClicks-1);
     data.eggs.push(egg);
    }else{
     if(!validTime(item.hatchedAt))continue;
     data.foals.push({...traitsAndId,hatchedAt:item.hatchedAt});
    }
    used.add(item.id);
    data.nextId=Math.max(data.nextId,item.id+1);
   }
  }
  if(Number.isSafeInteger(raw.nextId)&&raw.nextId>0&&raw.nextId<Number.MAX_SAFE_INTEGER)data.nextId=Math.max(data.nextId,raw.nextId);
  for(const resource of ['wine','cheese'])data[resource]=bounded(raw[resource],9999);
  for(const foal of data.foals){
   const old=raw.care?.[foal.id];
   if(!old)continue;
   const xp=bounded(old.xp,108),career=has(careers,old.career)&&xp>=10?old.career:null;
   const first=career?bounded(old.first,2):0;
   const later=career&&xp>=40&&first?bounded(old.later,2):0;
   data.care[foal.id]={xp,career,first,later};
  }
  if(raw.version===3)data.missionFame=bounded(raw.missionFame,20);
  else{
   if(Array.isArray(raw.mastered))data.missionFame=10*new Set(raw.mastered.filter(id=>legacyRoutes.has(id))).size;
   if(legacyRoutes.has(raw.mission?.route)&&raw.mission.packed===true)data.cheese=Math.min(9999,data.cheese+1);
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
   const writable=!!storage&&(!raw||compatible(raw));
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
 function canStore(data){
  return data.eggs.length<maxEggs&&data.eggs.length+data.foals.length<maxFoals&&data.nextId<Number.MAX_SAFE_INTEGER-1;
 }
 const findTime=(rng=Math.random)=>15*60+rng()*5*60;
 function rollEgg(rng=Math.random){
  return {tier:rollTier(rng()).id,palette:Math.floor(rng()*palettes.length),pattern:Math.floor(rng()*patterns.length)};
 }
 function collect(data,item){
  const tier=tierOf(item.tier);
  if(!tier||!canStore(data))return null;
  const egg={id:data.nextId++,tier:tier.id,...traits(item),flight:0,points:0,clicks:0};
  data.eggs.push(egg);
  return egg;
 }
 function advance(data,dt,points){
  if(dt>0&&validTime(data.active+dt))data.active+=dt;
  for(const egg of data.eggs){
   const flight=egg.flight+dt;
   egg.flight=flight>=flightGoal-1e-8?flightGoal:flight;
   egg.points=Math.min(pointGoal,egg.points+points);
  }
 }
 function crackEgg(data,id){
  const index=data.eggs.findIndex(egg=>egg.id===id);
  const egg=data.eggs[index];
  if(!egg||!isReady(egg))return false;
  egg.clicks++;
  if(egg.clicks===hatchClicks){
   const {id,tier,palette,pattern,variantId}=egg;
   data.foals.push({id,tier,palette,pattern,variantId,hatchedAt:data.active});
   data.eggs.splice(index,1);
  }
  return true;
 }
 const careOf=(data,id)=>data.care[id]||{
  xp:Math.max(0,tiers.findIndex(tier=>tier.id===data.foals.find(f=>f.id===id)?.tier)),
  career:null,first:0,later:0
 };
 const addXp=(data,id,xp)=>{if(id)data.care[id]={...careOf(data,id),xp:Math.min(108,careOf(data,id).xp+xp)}};
 function train(data,id){
  const care=careOf(data,id);
  if(!data.foals.some(f=>f.id===id)||care.xp>=108||data.cheese<2)return false;
  data.cheese-=2;addXp(data,id,4);return true;
 }
 function chooseCareer(data,id,career){
  const care=careOf(data,id);
  if(!data.foals.some(f=>f.id===id)||care.career||levelOf(care)<3||!has(careers,career))return false;
  data.care[id]={...care,career};return true;
 }
 function learn(data,id,skill){
  const care=careOf(data,id),level=levelOf(care);
  if(!care.career||!['first','later'].includes(skill)||
   care[skill]>=2||care.first+care.later>=level-1||skill==='later'&&(level<6||!care.first))return false;
  const cost=care[skill]+1;
  if(data.wine<cost)return false;
  data.wine-=cost;data.care[id]={...care,[skill]:care[skill]+1};return true;
 }
 function standing(data){
  const trained=data.foals.filter(f=>careOf(data,f.id).career);
  const jobs=new Set(trained.map(f=>careOf(data,f.id).career)).size;
  const fame=data.foals.length*3+trained.length*24+data.missionFame;
  return {fame,trained:trained.length,jobs,unlocked:fame>=100&&trained.length>=3&&jobs>=2};
 }
 return {key,tiers,palettes,patterns,maxEggs,flightGoal,pointGoal,hatchClicks,isReady,load,save,findTime,rollEgg,canStore,collect,advance,crackEgg,tierOf,traits,careers,careOf,levelOf,train,chooseCareer,learn,standing};
})();
if(typeof module!=='undefined')module.exports=PfertRanch;

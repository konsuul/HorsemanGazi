/* Permanent progression data. UI and gameplay effects are integrated separately. */
(function (root) {
 'use strict';
 const key = 'pfert.meta.v1';
 const extendedKey = 'pfert.meta.v2';
 const writeLock = 'pfert-meta-progress-v2';
 const ids = ['A1','A2','A3','V1','V2','V3','K1','K2','K3','B1','B2','B3','W1','W2','W3'];
 const edges = [];
 const connect = (a,b) => edges.push([a,b]);
 for (let i=1;i<5;i++) connect('S'+i,'S'+(i+1));
 const links = [[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[10,14],[14,15],[15,16],[5,17],[17,18],[18,19],[19,20],[20,21],[21,22],[20,23]];
 ids.forEach((id,i)=>{
  const areaRoot='S'+(Math.floor(i/3)+1);
  connect('S1',id+'-1');
  if(areaRoot!=='S1')connect(areaRoot,id+'-1');
  links.forEach(([a,b])=>connect(id+'-'+a,id+'-'+b));
 });
 const cross=[['A1-10','V1-10'],['A2-20','V3-20'],['A3-10','K1-10'],['V2-10','K3-10'],['K3-20','B1-20'],['K2-10','B2-10'],['B2-20','W1-20'],['B3-10','W1-10'],['A3-20','W2-20'],['V1-20','W3-20']];
 cross.forEach(([a,b],i)=>{connect(a,'Q'+(i+1));connect('Q'+(i+1),b);});
 const nodes = ['S1','S2','S3','S4','S5',...ids.flatMap(id=>Array.from({length:23},(_,i)=>id+'-'+(i+1))),...cross.map((_,i)=>'Q'+(i+1))];
 const legacyNodes=nodes.slice(), legacyEdges=edges.slice();
 const groups=ids.flatMap(id=>[[1,2,3,4],[6,7,8,9],[11,12],[14,15],[17,18,19]].map(ns=>ns.map(n=>id+'-'+n)));
 const aliases=new Map(),members=new Map();for(const group of groups){const root=group[0];members.set(root,group);for(const id of group)aliases.set(id,root)}
 const canonical=id=>aliases.get(id)||id;
 const extras=group=>Array.from({length:5-group.length},(_,i)=>group[0]+'+'+(i+1));
 const extraIds=groups.flatMap(extras);
 const valid = new Set([...legacyNodes,...extraIds]);
 nodes.splice(0,nodes.length,...legacyNodes.filter(id=>canonical(id)===id));
 edges.splice(0,edges.length);const pairs=new Set();for(const [a,b] of legacyEdges){const x=canonical(a),y=canonical(b),key=[x,y].sort().join('|');if(x!==y&&!pairs.has(key)){pairs.add(key);edges.push([x,y])}}
 function rank(data,id){const group=members.get(canonical(id));return group?group.reduce((n,x)=>n+Number(data.purchased.includes(x)),0)+extras(group).reduce((n,x)=>n+Number(data.purchased.includes(x)),0):Number(data.purchased.includes(id))}
 function limit(id){return members.has(canonical(id))?5:1}
 function describe(data,id,description,current=rank(data,id)){
  if(limit(id)===1)return description;
  const base=String(description);
  if(!current)return base+' pro Rang · Rang 0/'+limit(id);
  const total=base.replace(/([+−-])(\d+(?:[,.]\d+)?)\s*(%|Prozentpunkte)/,(_,sign,value,unit)=>sign+String(Math.round(Number(value.replace(',','.'))*current*10000)/10000).replace('.',',')+' '+unit);
  return total+' insgesamt · Rang '+current+'/'+limit(id);
 }

 // Stable identifiers are part of the backup format; labels are presentation only.
 const foalTalents=[
  {id:'salve',name:'Salve',nodes:[
   ['reifung','Reifung','+2 % eigener Standardschaden'],
   ['galopptakt','Galopptakt','+1,5 % eigene Schussrate'],
   ['drucksalve','Drucksalve','Jeder fünfte Standardschuss: +3 % eigener Trefferschaden'],
   ['breitspur','Breitspur','+4 % Schaden vorhandener Seitenschüsse'],
   ['bresche','Bresche','+3 % Standardschaden an beschädigten, angreifbaren Bosssegmenten']
  ]},
  {id:'praezision',name:'Präzision',nodes:[
   ['weitflug','Weitflug','+4 % Lebensdauer der eigenen Schüsse'],
   ['pfeilschweif','Pfeilschweif','+3 % Fluggeschwindigkeit der eigenen Schüsse'],
   ['zielruhe','Zielruhe','−3 % Streuung des eigenen Standardschusses'],
   ['zielwechsel','Zielwechsel','Bis zu −4 % Zielwechselintervall für sichtbare Ziele in der Flugspur'],
   ['seitenwache','Seitenwache','+3 % Schaden gegen seitlich in die eigene Spur einfliegende normale Gegner']
  ]},
  {id:'elemente',name:'Elemente',nodes:[
   ['reifglanz','Reifglanz','Jeder sechste Standardtreffer verlangsamt normale Gegner kurz um 3 Prozentpunkte'],
   ['glutleser','Glutleser','+2 % eigener Schaden gegen brennende Ziele'],
   ['kaltschmied','Kaltschmied','+2 % eigener Schaden gegen verlangsamte Ziele'],
   ['funkenbogen','Funkenbogen','+3 % Reichweite eines per Karte aktivierten Kettensprungs'],
   ['reaktionsschmiede','Reaktionsschmiede','+3 % auf eigene erlaubte Reaktionstreffer']
  ]},
  {id:'verbund',name:'Verbund',nodes:[
   ['nachziehen','Nachziehen','Bis zu −4 % Aufholzeit der eigenen Formation'],
   ['flankenabstand','Flankenabstand','Bis zu +4 % eigener Versatz im freien Flugkorridor'],
   ['mitflug','Mitflug','Nach einem aktiven Ausweichen des Pferts kurz +2 % eigener Standardschaden'],
   ['kontertakt','Kontertakt','Nach einem manuellen Pfert-Angriff +3 % auf den nächsten eigenen Treffer mit Abklingzeit'],
   ['duettmeister','Duettmeister','+1 % relativ auf den eigenen Anteil einer aktiven Duo-Karte']
  ]}
 ].map(branch=>Object.freeze({...branch,nodes:Object.freeze(branch.nodes.map(([id,name,description])=>Object.freeze({id,name,description})))}));
 Object.freeze(foalTalents);
 const foalNodes=new Map(foalTalents.flatMap(branch=>branch.nodes.map((node,index)=>[node.id,{branch,index}])));
 const foalLimit=5,foalCapacity=100,maxFoalAllocations=128;
 const validFoalId=id=>Number.isSafeInteger(id)&&id>0&&id<Number.MAX_SAFE_INTEGER-1;
 const validRanchId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{16,80}$/.test(id);
 const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const asOf=(ranks,branch,count=branch.nodes.length)=>branch.nodes.slice(0,count).reduce((sum,node)=>sum+(ranks[node.id]??0),0);
 function validateFoals(src){
  if(!record(src)||Object.keys(src).length>maxFoalAllocations)throw new Error('Ungültiger Pfohlen-Talentstand');
  const foals={};
  for(const [id,ranks] of Object.entries(src)){
   if(!validFoalId(Number(id))||String(Number(id))!==id||!record(ranks)||Object.keys(ranks).length>foalNodes.size)throw new Error('Ungültige Pfohlen-Zuordnung');
   const purchased={};
   for(const [node,rank] of Object.entries(ranks)){
    if(!foalNodes.has(node)||!Number.isInteger(rank)||rank<1||rank>foalLimit)throw new Error('Ungültiger Pfohlen-Talentrang');
    purchased[node]=rank;
   }
   for(const branch of foalTalents){
    const chain=branch.nodes;
    if(chain.some((node,i)=>i>0&&purchased[node.id]&&!purchased[chain[i-1].id])||
     (purchased[chain[4].id]&&asOf(purchased,branch,4)<8))throw new Error('Nicht verbundener Pfohlen-Talentstand');
   }
   if(Object.keys(purchased).length)foals[id]=purchased;
  }
  return foals;
 }
 const fresh = () => ({version:1, points:0, seconds:0, purchased:[]});
 function validate(data){
  if(!data||![1,2].includes(data.version)||!Number.isSafeInteger(data.points)||data.points<0||!Number.isFinite(data.seconds)||data.seconds<0||data.seconds>=600||!Array.isArray(data.purchased)||new Set(data.purchased).size!==data.purchased.length||data.purchased.some(id=>!valid.has(id))) throw new Error('Ungültiger Talentstand');
  const owned=new Set(data.purchased.map(id=>canonical(id.replace(/\+\d+$/, '')))), reached=new Set(); if(owned.has('S1'))reached.add('S1');
  let changed=true;while(changed){changed=false;for(const [a,b] of edges){if(reached.has(a)&&owned.has(b)&&!reached.has(b)){reached.add(b);changed=true}if(reached.has(b)&&owned.has(a)&&!reached.has(a)){reached.add(a);changed=true}}}
  if(reached.size!==owned.size)throw new Error('Nicht verbundener Talentstand');
  const selected={version:data.version,points:data.points,seconds:data.seconds,purchased:[...data.purchased]};
  if(data.version===2){
   selected.foals=validateFoals(data.foals);
   if(data.ranchId!==undefined){
    if(!validRanchId(data.ranchId))throw new Error('Ungültige Ranch-Zuordnung');
    selected.ranchId=data.ranchId;
   }
  }
  return selected;
 }
 function current(storage){
  const legacy=storage.getItem(key);
  const extended=storage.getItem(extendedKey);
  if(extended!=null&&extended!==legacy){
   const data=validate(JSON.parse(extended));
   if(data.version!==2)throw new Error('Ungültige erweiterte Talentsicherung');
   return data;
  }
  return legacy!=null?validate(JSON.parse(legacy)):fresh();
 }
 function load(storage){try{return {data:current(storage),error:null};}catch(e){return {data:fresh(),error:'Fortschritt konnte nicht geladen werden.'};}}
 function save(storage,data){
  try{
   const checked=validate(data);
   if(checked.version===1&&current(storage).version===2)return false;
   storage.setItem(checked.version===2?extendedKey:key,JSON.stringify(checked));
   return true;
  }catch(e){return false;}
 }
 function transact(storage,locks,change){
  const fail=reason=>({data:null,written:false,reason});
  const apply=()=>{
   let before;
   try{before=current(storage);}catch{return fail('failed');}
   try{
    const next=change(validate(before));
    if(!next)return {data:before,written:false,reason:'rejected'};
    let data=validate(next);
    if(before.version===2&&data.version===1)data={...data,version:2,foals:{},...(before.ranchId?{ranchId:before.ranchId}:{})};
    storage.setItem(data.version===2?extendedKey:key,JSON.stringify(data));
    return {data,written:true,reason:null};
   }catch{return {data:before,written:false,reason:'failed'};}
  };
  if(locks===undefined)return apply(); // Single execution context (e.g. model tests).
  if(!locks||typeof locks.request!=='function')return fail('lock');
  try{return Promise.resolve(locks.request(writeLock,apply)).catch(()=>fail('lock'));}catch{return fail('lock');}
 }
 const foalRanks=(data,id)=>validFoalId(id)?{...data?.foals?.[id]}:{};
 function canBuyFoal(data,id,node){
  const rule=foalNodes.get(node);
  if(!rule||!validFoalId(id)||!(data?.points>0))return false;
  const {branch,index}=rule,ranks=foalRanks(data,id);
  if((ranks[node]??0)>=foalLimit)return false;
  return (index===0||!!ranks[branch.nodes[index-1].id])&&(index<4||asOf(ranks,branch,4)>=8);
 }
 function buyFoal(data,id,node,ranchId){
  const d=validate(data);
  if(!canBuyFoal(d,id,node)||(d.ranchId&&d.ranchId!==ranchId||ranchId!==undefined&&!validRanchId(ranchId)))return null;
  const ranks=foalRanks(d,id);
  if(!Object.keys(ranks).length&&Object.keys(d.foals||{}).length>=maxFoalAllocations)return null;
  ranks[node]=(ranks[node]??0)+1;
  return {...d,version:2,points:d.points-1,foals:{...d.foals,[id]:ranks},...(ranchId?{ranchId}:{})};
 }
 function refundFoal(data,id,ranchId){
  const d=validate(data),ranks=foalRanks(d,id);
  if((d.ranchId&&d.ranchId!==ranchId||ranchId!==undefined&&!validRanchId(ranchId)))return null;
  const points=Object.values(ranks).reduce((sum,value)=>sum+value,0);
  if(!points||!Number.isSafeInteger(d.points+points))return null;
  delete d.foals[id];
  d.points+=points;
  return d;
 }
 function importBackup(current,incoming,validFoalIds=[],ranchId){
  const existing=validate(current),candidate=validate(incoming);
  if(candidate.version===1&&Object.keys(existing.foals||{}).length)throw new Error('Die alte Sicherung enthält keine Pfohlen-Talente.');
  if(candidate.version===2&&(candidate.ranchId!==undefined||existing.ranchId!==undefined||ranchId!==undefined)&&candidate.ranchId!==ranchId)
   throw new Error('Die Sicherung gehört zu einer anderen Pferteranch.');
  if(candidate.version===2&&Object.keys(candidate.foals).length){
   const ids=new Set(validFoalIds);
   if(Object.keys(candidate.foals).some(id=>!ids.has(Number(id))))throw new Error('Ein Pfohlen aus der Sicherung fehlt auf der Pferteranch.');
  }
  return candidate;
 }
 function buy(data,id){const d=validate(data),root=canonical(id),group=members.get(root);if(!nodes.includes(root)||d.points<1||rank(d,root)>=limit(root))return null;const owned=new Set(d.purchased.map(x=>canonical(x.replace(/\+\d+$/, ''))));if(!owned.has(root)&&root!=='S1'&&!edges.some(([a,b])=>(a===root&&owned.has(b))||(b===root&&owned.has(a))))return null;const candidates=group?[...group,...extras(group)]:[root];const next=candidates.find(x=>!d.purchased.includes(x));d.points--;d.purchased.push(next);return d;}
 function refund(data){const d=validate(data);d.points+=d.purchased.length;d.purchased=[];return d;}
 function sell(data,id){const d=validate(data),root=canonical(id),group=members.get(root);if(!nodes.includes(root)||rank(d,root)<1)return null;const candidates=group?[...group,...extras(group)]:[root];const chosen=candidates.filter(x=>d.purchased.includes(x)).at(-1);d.purchased.splice(d.purchased.indexOf(chosen),1);d.points++;try{return validate(d)}catch(e){return null}}
 function reward(data,seconds,bosses){
  const next=validate(data);
  if(!Number.isFinite(seconds)||seconds<0||!Number.isSafeInteger(bosses)||bosses<0)throw new Error('Ungültige Belohnung');
  const elapsed=next.seconds+seconds,timePoints=Math.floor(elapsed/600);
  next.points+=timePoints+bosses;
  next.seconds=elapsed%600;
  return {data:next,timePoints,bossPoints:bosses,nextIn:600-next.seconds};
 }
 function award(data,seconds,bosses){return reward(data,seconds,bosses).data}
 const api={key,extendedKey,nodes,edges,fresh,validate,load,save,transact,buy,sell,refund,award,reward,canonical,rank,limit,describe,
  foalTalents,foalLimit,foalCapacity,foalRanks,canBuyFoal,buyFoal,refundFoal,importBackup};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PfertMeta=api;
})(typeof globalThis!=='undefined'?globalThis:this);

/* Solo companions; this module has no storage, DOM or input side effects. */
const PfertPfohlenCombat=(()=>{
 const cards=[
  {id:'crust',title:'Scharfe Kruste',icon:'◆',effect:'+23 % Standardschaden',desc:'Stärkt nur den normalen Treffer dieses Pfohlens.'},
  {id:'duet',title:'Käse-Duett',icon:'◈',effect:'Je +20 % im Trefferfenster',desc:'Treffen beide dasselbe Ziel kurz nacheinander, wird ihr Autofeuer 1,2 s stärker. 3,4 s Abklingzeit.',duo:true},
  {id:'horseshoe',title:'Flinkes Hufeisen',icon:'∩',effect:'+23 % Schussrate',desc:'Mehr normale Schüsse, bis zur gemeinsamen Tempogrenze.'},
  {id:'cadence',title:'Taktflug',icon:'⋔',effect:'Je +20 % Autofeuerrate für 2 s',desc:'Ein gewollter Wein-Sonderangriff muss treffen. 6 s Abklingzeit.',duo:true},
  {id:'fan',title:'Feiner Fächer',icon:'⋮',effect:'Je 23 % Schaden auf zwei Seitenbahnen',desc:'Jeder fünfte Schuss fächert auf. Seitenschüsse lösen keine Folgeeffekte aus.'},
  {id:'pierce',title:'Harte Minikruste',icon:'→',effect:'Ein weiterer Treffer zu 45 %',desc:'Ein Standardschuss durchdringt einmal ein anderes Ziel.'},
  {id:'chain',title:'Farbkette',icon:'ϟ',effect:'Ein Sprung zu 35 % Schaden',desc:'Springt zu einem sichtbaren Ziel im Umkreis von 100 px. 0,65 s Abklingzeit je Ziel.'},
  {id:'frost',title:'Kühlkette',icon:'❄',effect:'22 % langsamer für 0,6 s',desc:'Kühlt reguläre Gegner. Pferts Feuer kann mit der Karte Thermischer Schock den Frost nutzen.'},
  {id:'ember',title:'Glutspur',icon:'✦',effect:'Glut für 0,8 s',desc:'Brennt für insgesamt 32 % des Treffers. Ergänzt Pferts Frost für Thermischen Schock.'},
  {id:'siege',title:'Siegelbrecher',icon:'⬟',effect:'+50 % auf ein markiertes Bosssegment',desc:'Nach Pferts Haupttreffer hat das Pfohlen 0,85 s für den verstärkten Schuss.'},
  {id:'mark',title:'Staffelmarke',icon:'⊙',effect:'+18 % für Pfert oder +35 % fürs Pfohlen',desc:'Ein Standardschuss markiert. Der Partner löst das Siegel binnen 0,8 s am selben Gegner aus.',duo:true},
  {id:'cover',title:'Doppelte Deckung',icon:'⋰',effect:'Pfert-Konterschuss und Pfohlen-Seitensalve',desc:'Trifft das Pfohlen einen anderen Gegner kurz nach Pfert, erhält Pferts nächster Haupttreffer am ersten Ziel +20 %.',duo:true},
  {id:'dodge',title:'Spurwechsel',icon:'≈',effect:'Zwei Seitenschüsse beim Ausweichen',desc:'Löst bei einem knapp vermiedenen Feindschuss während der Bewegung aus. 2,2 s Abklingzeit.'},
  {id:'signal',title:'Signalduett',icon:'✧',effect:'+25 % für Pfert oder +55 % fürs Pfohlen',desc:'Pferts Elementtreffer und der Pfohlen-Schuss verstärken den jeweils zweiten Treffer am selben Gegner.',duo:true,rare:true}
 ].map(card=>Object.freeze({...card,max:1}));
 const shotTypes=[
  {id:'pearl',name:'Perlschuss',speed:470,interval:1,w:9,h:8,angle:.17,aimHeight:77},
  {id:'bolt',name:'Präzisionsbolzen',speed:620,interval:1.12,w:13,h:6,angle:.13,aimHeight:62},
  {id:'diamond',name:'Rautenspitze',speed:510,interval:1.03,w:10,h:8,angle:.24,aimHeight:98},
  {id:'cross',name:'Kreuzimpuls',speed:450,interval:.93,w:10,h:9,angle:.17,aimHeight:80,wave:4}
 ];
 const shotType=pattern=>shotTypes[pattern]??shotTypes[0];
 const pairedBonuses={
  mark:{window:.8,cooldown:1.5,pfert:.18,foal:.35},
  signal:{window:.65,cooldown:1.8,pfert:.25,foal:.55}
 };
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const offsets=[[-50,-37],[-72,39],[-97,5]];
 const maxProjectiles=54;
 function balance(n){
  const count=Number.isFinite(n)?clamp(Math.trunc(n),0,3):0;
  return {health:1+count*.04,projectiles:1+count*.03};
 }
 function create(foals=[],allocations={}){
  const unique=new Set();
  const units=[];
  for(const item of foals){
   if(units.length===3)break;
   if(!Number.isSafeInteger(item?.id)||item.id<=0||unique.has(item.id))continue;
   unique.add(item.id);
   units.push({item:{...item},id:item.id,shot:shotType(item.pattern),ranks:{...(allocations[item.id]||{})},cards:{},seen:{},index:units.length,
    visible:false,aim:0,lookAt:0,cooldown:units.length*.052,attacks:0,hits:0,ready:{},primeUntil:0,
    closeCallUntil:0,cadenceUntil:0,lastPfertTarget:null});
  }
  return {units,balance:balance(units.length),projectileCredit:0,cardCursor:0,cardTurns:0,cardRanks:0,
   targetStates:new WeakMap()};
 }
 function rank(unit,id){const n=unit.ranks[id];return Number.isSafeInteger(n)?clamp(n,0,5):0}
 function targetState(run,target){
  let s=run.targetStates.get(target);
  if(!s){s={duets:new Map(),lastFoal:new Map(),lastPfert:-Infinity};run.targetStates.set(target,s)}
  return s;
 }
 function position(run,player,dt,corridor,time,narrow=false,reduced=false,reset=false){
  for(const unit of run.units){
   const [dx,dy]=offsets[unit.index], spread=1+.04*rank(unit,'flankenabstand');
   const wantedX=clamp(player.x+dx*(narrow?.78:1),18,938);
   const wantedY=player.y+dy*spread*(narrow?.64:1)+(reduced?0:Math.sin(time*3+unit.index*2.7)*5);
   const follow=1-Math.exp(-Math.max(0,dt)/(narrow?.105:.185)/(1-.04*rank(unit,'nachziehen')));
   const snap=reset||!Number.isFinite(unit.x)||Math.abs(unit.x-player.x)>210||Math.abs(unit.y-player.y)>185;
   unit.x=snap?wantedX:unit.x+(wantedX-unit.x)*follow;
   let limits=corridor(unit.x,16);
   if(limits.bottom-limits.top<31){
    unit.x=clamp(player.x,18,938);
    limits=corridor(unit.x,16);
   }
   unit.visible=limits.bottom-limits.top>=31;
   if(unit.visible){
    unit.y=clamp(snap?wantedY:unit.y+(wantedY-unit.y)*follow,limits.top+15,limits.bottom-15);
    unit.pose=reduced?0:Math.floor(time*8+unit.index)%3;
   }
  }
 }
 function drawOffer(run,{hasElement,time},duo,first=false){
  const eligible=(unit,card)=>!unit.cards[card.id]&&(duo===null||!!card.duo===duo)&&
   (!card.rare||hasElement&&time>=120);
  for(let offset=0;offset<run.units.length;offset++){
   const index=(run.cardCursor+offset)%run.units.length,unit=run.units[index];
   const options=cards.filter(card=>eligible(unit,card));
   if(!options.length)continue;
   const leastSeen=Math.min(...options.map(card=>unit.seen[card.id]||0));
   const fresh=options.filter(card=>(unit.seen[card.id]||0)===leastSeen);
   const card=(first&&fresh.find(card=>card.id==='crust'))||
    fresh.find(card=>card.rare&&leastSeen===0)||fresh[Math.floor(Math.random()*fresh.length)];
   unit.seen[card.id]=(unit.seen[card.id]||0)+1;
   run.cardCursor=(index+1)%run.units.length;
   return {...card,foalId:unit.id};
  }
  return null;
 }
 function offer(run,context){
  if(!run.units.length)return [];
  const turn=run.cardTurns++,twoOffers=turn%3===2;
  const first=drawOffer(run,context,twoOffers?false:turn%2===1,turn===0);
  if(!first){
   const fallback=drawOffer(run,context,null);
   return fallback?[fallback]:[];
  }
  const second=twoOffers?drawOffer(run,context,true):null;
  return second?[first,second]:[first];
 }
 function choose(run,card){
  const unit=run.units.find(unit=>unit.id===card.foalId);
  if(!unit||unit.cards[card.id]||!cards.some(def=>def.id===card.id))return false;
  unit.cards[card.id]=1;run.cardRanks++;
  return true;
 }
 function tempo(unit,time){return Math.min(1.48,1+.015*rank(unit,'galopptakt')+(unit.cards.horseshoe?.23:0)+(unit.cadenceUntil>time?.20+.002*rank(unit,'duettmeister'):0))}
 function pfertTempo(run,time){return run.units.some(unit=>unit.cadenceUntil>time)?1.2:1}
 function pairHit(run,unit,s,time,side){
  if(!unit.cards.duet)return;
  const pair=s.duets.get(unit.id)||{until:0,ready:0};
  if(pair.ready<=time&&time-(side==='main'?(s.lastFoal.get(unit.id)??-Infinity):s.lastPfert)<=.42){
   pair.until=time+1.2;pair.ready=time+3.4;s.duets.set(unit.id,pair);
  }
 }
 function linkedHit(run,state,time,id,unit){
  const tuning=pairedBonuses[id];
  if(unit?!unit.cards[id]:!run.units.some(foal=>foal.cards[id]))return 0;
  const link=state[id]??={foals:new Map(),pfertUntil:0,ready:0};
  if(link.ready>time)return 0;
  const ready=unit?link.pfertUntil>time:[...link.foals.values()].some(until=>until>time);
  if(ready){
   link.foals.clear();link.pfertUntil=0;link.ready=time+tuning.cooldown;
   const talent=unit?1+.03*rank(unit,'reaktionsschmiede'):1;
   return (unit?tuning.foal:tuning.pfert)*talent;
  }
  if(unit)link.foals.set(unit.id,time+tuning.window);
  else link.pfertUntil=time+tuning.window;
  return 0;
 }
 function pfertFactor(run,target,time,{standard=true,element=false,segment=false}={}){
  const s=targetState(run,target);
  let bonus=standard&&[...s.duets.values()].some(pair=>pair.until>time)?.20:0;
  if(!segment&&standard)bonus+=linkedHit(run,s,time,'mark');
  if(!segment&&element)bonus+=linkedHit(run,s,time,'signal');
  if(standard&&s.coverUntil>time){s.coverUntil=0;bonus+=.20}
  return 1+bonus;
 }
 function pfertHit(run,target,time,{manual=false,standard=false,main=false,segment=false}={}){
  if(!run.units.length||!main)return;
  const s=targetState(run,target);
  if(standard){
   s.lastPfert=time;
   for(const unit of run.units)pairHit(run,unit,s,time,'main');
  }
  if(manual)for(const unit of run.units)if(unit.cards.cadence&&time>=(unit.ready.cadence||0)){
   unit.cadenceUntil=time+2;unit.ready.cadence=time+6;
  }
  if(segment){s.siegeUntil=time+.85;return}
  if(standard)for(const unit of run.units)if(unit.cards.cover){
   unit.lastPfertTarget=target;unit.lastPfertTargetAt=time;
  }
 }
 function manual(run,time){
  for(const unit of run.units)if(rank(unit,'kontertakt')&&time>=(unit.ready.counter||0)){
   unit.primeUntil=time+.8;unit.ready.counter=time+1.2;
  }
 }
 function dodge(run,time){
  for(const unit of run.units){
   if(rank(unit,'mitflug'))unit.closeCallUntil=time+.65;
   if(unit.cards.dodge&&time>=(unit.ready.dodge||0)){
    unit.extraSalvo=true;unit.ready.dodge=time+2.2;
   }
  }
 }
 function shotAmount(unit,time,reference){
  const strengths=1+.02*rank(unit,'reifung')+(unit.cards.crust?.23:0)+
   (unit.attacks%5===0?.03*rank(unit,'drucksalve'):0)+
   (unit.closeCallUntil>time?.02*rank(unit,'mitflug'):0);
  return reference*.1*strengths*unit.shot.interval;
 }
 function hitAmount(run,unit,bullet,target,time,segment){
  let amount=bullet.damage;
  if(bullet.foalKind!=='standard')return amount;
  const s=targetState(run,target);
  const duet=s.duets.get(unit.id)?.until>time?.20+.002*rank(unit,'duettmeister'):0;
  const linked=segment?0:linkedHit(run,s,time,'mark',unit)+linkedHit(run,s,time,'signal',unit);
  amount*=1+duet+linked;
  if(segment&&target.hp<target.max)amount*=1+.03*rank(unit,'bresche');
  if(segment&&s.siegeUntil>time&&unit.cards.siege&&time>=(unit.ready.siege||0)){
   amount*=1.5;unit.ready.siege=time+.8;s.siegeUntil=0;
  }
  if(!segment&&(target.entryDrift||target.flight?.kind==='diagonal'||target.rear||target.formation))amount*=1+.03*rank(unit,'seitenwache');
  if(target.burnLife>0||s.emberUntil>time)amount*=1+.02*rank(unit,'glutleser');
  if(target.slowTime>0)amount*=1+.02*rank(unit,'kaltschmied');
  if(unit.primeUntil>time){
   amount*=1+.03*rank(unit,'kontertakt');
   unit.primeUntil=0;
  }
  return amount;
 }
 function followups(run,unit,bullet,target,time,segment=false){
  if(bullet.foalKind!=='standard')return {};
  const s=targetState(run,target);
  pairHit(run,unit,s,time,'foal');
  s.lastFoal.set(unit.id,time);
  if(segment)return {};
  unit.hits++;
  const result={};
  if((unit.cards.frost||rank(unit,'reifglanz')&&unit.hits%6===0)&&!(s.frostReady>time)){
   result.slow=Math.max(unit.cards.frost?.22:0,rank(unit,'reifglanz')*.03);s.frostReady=time+.8;
  }
  if(unit.cards.ember&&!(s.emberReady>time)){
   result.ember=true;s.emberReady=time+.7;s.emberUntil=time+.8;
  }
  if(unit.cards.chain&&!(s.chainReady>time)){result.chain=100*(1+.03*rank(unit,'funkenbogen'));s.chainReady=time+.65}
  if(unit.cards.cover&&unit.lastPfertTarget?.hp>0&&target!==unit.lastPfertTarget&&
   time-unit.lastPfertTargetAt<=.55&&time>=(run.coverReady||0)){
   targetState(run,unit.lastPfertTarget).coverUntil=time+.8;
   result.cover=true;run.coverReady=time+1.8;
  }
  return result;
 }
 function hostileExtra(run,shot,available){
  if(!run.units.length)return null;
  const increment=run.units.length*3;
  run.projectileCredit=Math.min(99+increment,run.projectileCredit+increment);
  // Integer hundredths retain the remainder between allowed shots.
  if(!available||run.projectileCredit<100||shot.kind!=='needle'||!shot.vx||shot.laneLocked||shot.bossSpecial||shot.burstAt||shot.burstChild||shot.grazed)return null;
  run.projectileCredit-=100;
  return {...shot,x:shot.x-shot.vx*.12,y:shot.y-shot.vy*.12,bonus:true,pfohlenExtra:true};
 }
 return {cards,shotType,maxProjectiles,balance,create,position,rank,offer,choose,tempo,pfertTempo,pfertFactor,pfertHit,
  manual,dodge,shotAmount,hitAmount,followups,hostileExtra};
})();
if(typeof module!=='undefined')module.exports=PfertPfohlenCombat;

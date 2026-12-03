/* Solo companions; this module has no storage, DOM or input side effects. */
const PfertPfohlenCombat=(()=>{
 const cards=[
  {id:'crust',title:'Scharfe Kruste',icon:'◆',effect:'+23 % Standardschaden',desc:'Stärkt nur den normalen Treffer dieses Pfohlens.'},
  {id:'duet',title:'Käse-Duett',icon:'◈',effect:'Je +20 % im Trefferfenster',desc:'Treffen beide dasselbe Ziel kurz nacheinander, folgen 0,6 s mit erhöhtem Standardschaden. 4 s Abklingzeit.',duo:true},
  {id:'horseshoe',title:'Flinkes Hufeisen',icon:'∩',effect:'+23 % Schussrate',desc:'Mehr normale Schüsse, bis zur gemeinsamen Tempogrenze.'},
  {id:'cadence',title:'Taktflug',icon:'⋔',effect:'Je +20 % Schussrate für 1 s',desc:'Ein manueller Pfert-Treffer eröffnet ein kurzes Fenster für normale automatische Schüsse. 5 s Abklingzeit.',duo:true},
  {id:'fan',title:'Feiner Fächer',icon:'⋮',effect:'Zwei schwache Seitenschüsse je fünfter Salve',desc:'Die Seitenprojektile teilen ein festes Zusatzbudget und lösen keine weiteren Effekte aus.'},
  {id:'pierce',title:'Harte Minikruste',icon:'→',effect:'Ein weiterer Treffer zu 45 %',desc:'Ein Standardschuss durchdringt einmal ein anderes Ziel.'},
  {id:'chain',title:'Farbkette',icon:'ϟ',effect:'Ein Sprung zu 35 % Schaden',desc:'Springt zu einem sichtbaren Ziel in der Nähe. Kein Sprung aus einem Kettentreffer.'},
  {id:'frost',title:'Kühlkette',icon:'❄',effect:'Kurze Frosttreffer',desc:'Normale Gegner abkühlen, damit ein passender Feuer-Build Thermischen Schock vorbereiten kann.'},
  {id:'ember',title:'Glutspur',icon:'✦',effect:'Kurze, nicht stapelnde Glut',desc:'Reguläre Ziele brennen kurz. Ergänzt einen Frost-Build des Pferts.'},
  {id:'siege',title:'Siegelbrecher',icon:'⬟',effect:'Verstärkter Schuss auf ein getroffenes Segment',desc:'Erst Pfert, dann das Pfohlen: Nur lebende, angreifbare Panzerteile.'},
  {id:'mark',title:'Staffelmarke',icon:'⊙',effect:'Zielsiegel für einen Zusatztreffer',desc:'Der Pfert-Haupttreffer markiert; der nächste passende Pfohlen-Treffer verbraucht die Markierung.',duo:true},
  {id:'cover',title:'Doppelte Deckung',icon:'⋰',effect:'Seitensalve für zwei verschiedene Ziele',desc:'Pfert und Pfohlen teilen die Gegner auf. Der Begleiter feuert mit Abklingzeit seitlich nach.',duo:true},
  {id:'dodge',title:'Spurwechsel',icon:'≈',effect:'Salve nach knapp ausgewichenem Schuss',desc:'Nur das bestehende Ausweichsignal löst einmal je Gefahr aus. Keine automatische Bewegung.'},
  {id:'signal',title:'Signalduett',icon:'✧',effect:'Ein Nachtreffer am selben Ziel',desc:'Ein Pfert-Elementtreffer bereitet einen kurzen Impuls des gewählten Begleiters vor.',duo:true,rare:true}
 ].map(card=>Object.freeze({...card,max:1}));
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const offsets=[[-50,-37],[-72,39],[-97,5]];
 const maxProjectiles=54;
 function balance(n){
  const count=Number.isFinite(n)?clamp(Math.trunc(n),0,3):0;
  return {health:1+count*.25,projectiles:1+count*.1};
 }
 function create(foals=[],allocations={}){
  const unique=new Set();
  const units=[];
  for(const item of foals){
   if(units.length===3)break;
   if(!Number.isSafeInteger(item?.id)||item.id<=0||unique.has(item.id))continue;
   unique.add(item.id);
   units.push({item:{...item},id:item.id,ranks:{...(allocations[item.id]||{})},cards:{},index:units.length,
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
 function offer(run,{compatible,hasElement,time}){
  if(!run.units.length)return null;
  const eligible=(unit,card)=>!unit.cards[card.id]&&
   (card.id!=='cadence'||compatible)&&(!card.rare||hasElement&&time>=120);
  for(let offset=0;offset<run.units.length;offset++){
   const index=(run.cardCursor+offset)%run.units.length,unit=run.units[index];
   const options=cards.filter(card=>eligible(unit,card));
   if(!options.length)continue;
   const first=!run.cardTurns?options.find(card=>card.id==='crust'):null;
   const rare=run.cardTurns%3===2&&options.find(card=>card.rare);
   const ordinary=options.filter(card=>!card.rare);
   const card=first||rare||ordinary[Math.floor(Math.random()*ordinary.length)]||options[0];
   run.cardCursor=(index+1)%run.units.length;run.cardTurns++;
   return {...card,foalId:unit.id};
  }
  return null;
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
  if(pair.ready<=time&&time-(side==='main'?(s.lastFoal.get(unit.id)??-Infinity):s.lastPfert)<=.32){
   pair.until=time+.6;pair.ready=time+4;s.duets.set(unit.id,pair);
  }
 }
 function pfertFactor(run,target,time){
  if(!run.units.length)return 1;
  const s=run.targetStates.get(target);
  return s&&[...s.duets.values()].some(pair=>pair.until>time)?1.20:1;
 }
 function pfertHit(run,target,time,{manual=false,standard=false,element=false,main=false,segment=false}={}){
  if(!run.units.length||!main)return;
  const s=targetState(run,target);
  if(standard){
   s.lastPfert=time;
   for(const unit of run.units)pairHit(run,unit,s,time,'main');
  }
  if(manual)for(const unit of run.units)if(unit.cards.cadence&&time>=(unit.ready.cadence||0)){
   unit.cadenceUntil=time+1;unit.ready.cadence=time+5;
  }
  if(segment){s.siegeUntil=time+.85;return}
  if(run.units.some(unit=>unit.cards.mark)&&!(s.markUntil>time)&&!(s.markReady>time)){
   s.markUntil=time+.8;s.markReady=time+1.5;
  }
  if(element&&run.units.some(unit=>unit.cards.signal)&&!(s.signalUntil>time)&&!(s.signalReady>time)){
   s.signalUntil=time+.65;s.signalReady=time+1.4;
  }
  for(const unit of run.units){unit.lastPfertTarget=target;unit.lastPfertTargetAt=time}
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
  return reference*.1*strengths;
 }
 function hitAmount(run,unit,bullet,target,time,segment){
  let amount=bullet.damage;
  if(bullet.foalKind!=='standard')return amount;
  const s=targetState(run,target);
  if(s.duets.get(unit.id)?.until>time)amount*=1.2+.002*rank(unit,'duettmeister');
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
 function followups(run,unit,bullet,target,time,amount){
  if(bullet.foalKind!=='standard')return {};
  const s=targetState(run,target);
  pairHit(run,unit,s,time,'foal');
  s.lastFoal.set(unit.id,time);
  unit.hits++;
  const result={};
  if((unit.cards.frost||rank(unit,'reifglanz')&&unit.hits%6===0)&&!(s.frostReady>time)){
   result.slow=Math.max(unit.cards.frost?.22:0,rank(unit,'reifglanz')*.03);s.frostReady=time+.8;
  }
  if(unit.cards.ember&&!(s.emberReady>time)){
   result.ember=true;s.emberReady=time+.7;s.emberUntil=time+.8;
  }
  if(unit.cards.chain&&!(s.chainReady>time)){result.chain=100*(1+.03*rank(unit,'funkenbogen'));s.chainReady=time+.65}
  let extra=0;
  if(unit.cards.mark&&s.markUntil>time){s.markUntil=0;extra+=.35}
  if(unit.cards.signal&&s.signalUntil>time){s.signalUntil=0;extra+=.55}
  if(extra)result.pulse=amount*extra*(1+.03*rank(unit,'reaktionsschmiede'));
  if(unit.cards.cover&&unit.lastPfertTarget&&target!==unit.lastPfertTarget&&time-unit.lastPfertTargetAt<=.55&&time>=(unit.ready.cover||0)){
   result.cover=true;unit.ready.cover=time+1.8;
  }
  return result;
 }
 function hostileExtra(run,shot,available){
  if(!run.units.length)return null;
  run.projectileCredit=Math.min(20,run.projectileCredit+run.units.length);
  // Integer tenths, not floating accumulation. Do not copy scripted lanes, pulses or burst carriers.
  if(!available||run.projectileCredit<10||shot.kind!=='needle'||!shot.vx||shot.laneLocked||shot.bossSpecial||shot.burstAt||shot.burstChild||shot.grazed)return null;
  run.projectileCredit-=10;
  return {...shot,x:shot.x-shot.vx*.12,y:shot.y-shot.vy*.12,bonus:true,pfohlenExtra:true};
 }
 return {cards,maxProjectiles,balance,create,position,rank,offer,choose,tempo,pfertTempo,pfertFactor,pfertHit,
  manual,dodge,shotAmount,hitAmount,followups,hostileExtra};
})();
if(typeof module!=='undefined')module.exports=PfertPfohlenCombat;

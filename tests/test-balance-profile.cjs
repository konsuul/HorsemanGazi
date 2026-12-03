'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const directory=__dirname;
const gameTests=fs.readFileSync(path.join(directory,'test-game.cjs'),'utf8');
const harnessEnd=gameTests.indexOf('for(let i=0;i<17;i++)');
assert.ok(harnessEnd>0,'Spieltest-Hülle ist vorhanden');
const harness=gameTests.slice(0,harnessEnd).replace(
 'const source=fs.readFileSync',
 "for(const script of ['ranch','pfohlen-combat','ranch-art'])vm.runInContext(fs.readFileSync(__dirname+'/../Pfert/'+script+'.js','utf8'),sandbox);\nconst source=fs.readFileSync"
).replace(
 'shouldSpawnPickup,damagePart,art:PfertArt,',
 'activeWeapon,nextBossAttack,encounterThreat,startRuhrBoss,continueEncore,runScale,precisionPoints,precisionSpeed,flightEdges,damage,setBossCount:value=>bossCount=value,setThreat:value=>threat=value,setSecret:type=>{secret=true;secretType=type},seedCompanions:count=>{pfohlenRun=pfohlenCombat.create(Array.from({length:count},(_,i)=>({id:i+1,palette:i,pattern:i})));updatePfohlenMotion(0,true)},shouldSpawnPickup,damagePart,art:PfertArt,'
).replace(
 'flashes,threat}',
 'flashes,threat,arcadeFire,precisionFlight,starCave,gearDrops}'
);
const {game,seed,press}=new Function('require','__dirname',harness+`
 return {
  game:a,
  seed(start){
   const seeded=Object.create(Math);
   seeded.random=()=>{start=(Math.imul(start,1664525)+1013904223)>>>0;return start/4294967296};
   sandbox.Math=seeded;
  },
  press(code){events.keydown({code,repeat:false,preventDefault:noop})}
 };
`)(require,directory);

const step=.025;
const round=number=>Number(number.toFixed(1));
const priority=['damage','multiShot','seekShot','frost','fanShot','magnet'];

function chooseCard(){
 const state=game.get();
 const priorities=state.hearts<=3?['healing',...priority]:priority;
 for(const id of priorities){
  const index=state.choices.findIndex(card=>card.id===id);
  if(index!==-1){game.chooseCard(index);return}
 }
 game.chooseCard(0);
}

function steer(player,targetY){
 game.keys.delete('ArrowUp');game.keys.delete('ArrowDown');
 if(player.y>targetY+4)game.keys.add('ArrowUp');
 if(player.y<targetY-4)game.keys.add('ArrowDown');
}

function flightLane(state,preferred,collect){
 const player=state.player;
 const shots=state.shots.filter(shot=>shot.life>0&&Math.abs(shot.x-player.x)<230);
 let best={y:player.y,value:-Infinity};
 for(let y=96;y<=500;y+=8){
  let value=-Math.abs(y-preferred)*.11-Math.abs(y-player.y)*.023;
  for(const shot of shots){
   if(shot.kind==='pulse'&&Math.abs(shot.x-player.x)<shot.w/2+20&&Math.abs(y-shot.y)<shot.h/2+20)value-=85;
   const arrival=(player.x-shot.x)/(shot.vx||1);
   if(arrival<-.10||arrival>.55)continue;
   const gap=Math.abs(y-shot.y-shot.vy*arrival);
   value-=Math.max(0,35-gap)*1.5;
  }
  for(const unit of state.enemies){
   if(Math.abs(unit.x-player.x)<unit.w/2+85&&Math.abs(y-unit.y)<unit.h/2+30)value-=85;
  }
  if(state.boss?.strike&&Math.abs(y-state.boss.y)<94)value-=120;
  if(collect){
   for(const orb of state.orbs)if(orb.x>=player.x-20&&orb.x<player.x+160){
    value+=Math.max(0,1-Math.abs(orb.y-y)/58)*Math.min(13,orb.value*4);
   }
   for(const pickup of state.pickups)if(pickup.x>player.x-15&&pickup.x<player.x+145){
    value+=Math.max(0,1-Math.abs(pickup.y-y)/65)*(pickup.i===5&&state.hearts<5?31:16);
   }
  }
  if(value>best.value)best={y,value};
 }
 return best.y;
}

function opening(strategy){
 seed(291);
 game.reset();
 const orbs=new Set(),rage={firstReady:null,full:0,low:0,mid:0,bossStart:0};
 let firstCard=null,firstWine=null,spentXp=0,generatedOrbs=0,hitCount=0,wineTime=0,targetY=270,bossStart=null;
 for(let i=0;i<14400;i++){
  const state=game.get(),player=state.player;
  if(state.state==='over')break;
  if(state.state==='upgrade'){
   if(firstCard===null)firstCard=state.t;
   spentXp+=state.xpNeeded;chooseCard();continue;
  }
  if(state.state==='transition'){game.update(step);continue}
  if(state.boss&&bossStart===null)bossStart=state.runTime;
  if(game.activeWeapon()>=0){
   wineTime+=step;
   if(firstWine===null)firstWine=state.t;
  }
  if(player.rage>=100&&rage.firstReady===null)rage.firstReady=state.runTime;
  const atBossStart=state.boss&&state.runTime-bossStart<10;
  if(player.rage>=100&&(strategy==='sofort'||state.hearts<=3||atBossStart)){
   if(game.activateRage()){
    rage[state.hearts===5?'full':state.hearts<=3?'low':'mid']++;
    if(atBossStart)rage.bossStart++;
   }
  }
  if(i%6===0){
   const target=state.enemies.find(unit=>unit.x>player.x&&unit.x<960)||state.boss;
   targetY=flightLane(state,target?.y??255,true);
  }
  steer(player,targetY);
  game.update(step);
  const next=game.get();
  if(next.hearts<state.hearts)hitCount++;
  for(const orb of [...state.orbs,...next.orbs])if(!orbs.has(orb)){orbs.add(orb);generatedOrbs++}
 }
 const state=game.get();
 return {strategy,firstCard:firstCard===null?null:round(firstCard),firstWine:firstWine===null?null:round(firstWine),
  seconds:round(state.runTime),level:state.level,xp:round(state.xp+spentXp),generatedOrbs,
  collectedOrbs:[...orbs].filter(orb=>orb.collected).length,hits:hitCount,wineSeconds:round(wineTime),
  rage:{...rage,firstReady:rage.firstReady===null?null:round(rage.firstReady)}};
}

function bossTrial(id,build){
 seed(731+id);
 game.reset();
 const time=[300,600,900,0,0,0,840][id],player=game.get().player;
 game.setTime(time);game.setRunTime(time);game.setSpawn(Infinity);game.setDrop(Infinity);game.setNextBoss(Infinity);
 if(build==='typisch')Object.assign(game.get().upgrades,{damage:3,multiShot:1,seekShot:1,frost:1});
 if(build==='stark')Object.assign(game.get().upgrades,{damage:5,multiShot:4,tempo:5,seekShot:1,frost:2,fanShot:2,ember:2});
 if(build!=='frisch'){player.weapon=1;player.effects[1]=18}
 game.setThreat(2);
 if(id===6){game.setSecret(2);game.setSecretTime(60);game.startRuhrBoss()}
 else{game.setBossCount(id);game.startBoss(id===0)}
 player.x=395;
 const boss=game.get().boss,initialHp=boss.hp;
 const announced=new Set(),released=new Set();
 let elapsed=0,reachable=0,hits=0,verticalSpeed=0,wineTime=0,targetY=270;
 for(let i=0;i<7200;i++){
  const state=game.get();
  if(!state.boss||state.state==='transition'||state.state==='over')break;
  if(state.state==='upgrade'){chooseCard();continue}
  const live=boss.parts.filter(part=>part.hp>0);
  const choice=live.reduce((best,part)=>!best||part.hp<best.hp?part:best,null);
  if(live.some(part=>boss.x+part.aim[0]>player.x+28&&
   Math.abs(boss.y+part.aim[1]-player.y)<part.h/2+9))reachable+=step;
  const projectedY=boss.y+choice.aim[1]+verticalSpeed*.48;
  if(i%4===0)targetY=flightLane(state,projectedY,false);
  steer(player,targetY);
  if(game.activeWeapon()>=0){
   wineTime+=step;
   if(i%48===0&&i>60&&i<300&&Math.abs(player.y-(boss.y+choice.aim[1]))<35)press('Space');
  }
  const previousY=boss.y,previousHearts=state.hearts;
  const volley=boss.volleyIndex||0,attack=game.nextBossAttack(boss);
  game.update(step);elapsed+=step;
  if((boss.volleyIndex||0)>volley)announced.add(Array.isArray(attack)?attack[0]:attack);
  for(const shot of game.get().shots)if(shot.bossSpecial)released.add(shot.bossSpecial);
  verticalSpeed=.85*verticalSpeed+.15*(boss.y-previousY)/step;
  if(game.get().hearts<previousHearts)hits++;
 }
 const result=game.get();
 return {id,build,seconds:round(elapsed),reachable:round(reachable),initialHp,
  remainingHp:round(result.boss?.hp||0),hits,wineSeconds:round(wineTime),announced:[...announced].join(', '),released:[...released].join(', '),
  result:result.state==='over'?'Tod':boss.hp<=0?'Sieg':'Zeitlimit'};
}

function pressureTrial(name,cards){
 seed(92);
 game.reset();
 game.setTime(180);game.setSpawn(Infinity);game.setDrop(Infinity);game.setNextBoss(Infinity);
 Object.assign(game.get().upgrades,cards);
 game.setThreat(game.encounterThreat(180,game.get().upgrades,false));
 const targets=[480,573,678].map(x=>Object.assign(game.enemy(0,268),{
  x,w:75,h:90,hp:20000,max:20000,speed:0,fire:Infinity
 }));
 for(let i=0;i<400;i++)game.update(step);
 return {name,startThreat:round(game.encounterThreat(180,game.get().upgrades,false)),
  damagePerSecond:round(targets.reduce((sum,target)=>sum+target.max-target.hp,0)/10)};
}

function longFlightTarget(state,bossSpeed){
 const {player,boss,arcadeFire,precisionFlight,starCave}=state;
 if(precisionFlight){
  const sections=game.precisionPoints(precisionFlight.profile,(precisionFlight.elapsed+.22)*game.precisionSpeed,player.x-28,player.x+28);
  return {x:player.x,y:(Math.max(...sections.map(section=>section.top))+Math.min(...sections.map(section=>section.bottom)))/2};
 }
 const weakPoint=boss?.parts.filter(part=>part.hp>0).sort((a,b)=>a.hp-b.hp)[0];
 const quarry=state.enemies.find(enemy=>enemy.hp>0&&!enemy.blocker&&enemy.x>player.x+55&&enemy.x<980);
 const preferred=weakPoint?boss.y+weakPoint.aim[1]+bossSpeed*.30:quarry?.y??260;
 const shots=state.shots.filter(shot=>shot.life>0&&Math.abs(shot.x-player.x)<330);
 const nearby=state.enemies.filter(enemy=>enemy.hp>0&&Math.abs(enemy.x-player.x)<420);
 const loot=state.gearDrops.filter(item=>!item.returning&&item.life>0);
 const pickups=[...state.orbs,...state.pickups,...loot].filter(item=>Math.abs(item.x-player.x)<380);
 const xOptions=[220,325,430,535,630];
 if(arcadeFire?.axis==='x')xOptions.push(arcadeFire.center);
 let best={x:player.x,y:player.y,value:-Infinity};
 for(const x of xOptions){
  const edges=game.flightEdges(x),top=Math.max(84,edges.top+24),bottom=edges.bottom-24;
  for(let y=top;y<=bottom;y+=14){
   if(starCave?.lane&&Math.abs(y-(starCave.lane==='lower'?420:178))>72)continue;
   let value=-Math.abs(y-preferred)*(boss?.25:.12)-Math.hypot(player.x-x,player.y-y)*.07-Math.abs(x-365)*.04;
   if(state.golden&&Math.abs(y-state.golden.y)<75)value-=110;
   if(arcadeFire){
    const vertical=arcadeFire.axis==='x',gap=Math.abs((vertical?x:y)-arcadeFire.center);
    if(gap>arcadeFire.halfGap-(vertical?38:29))value-=280;
   }
   if(boss&&x>boss.x-185&&Math.abs(y-boss.y)<125)value-=260;
   if(boss?.strike&&x>boss.strike.toX-45&&x<boss.strike.fromX&&Math.abs(y-boss.y)<90)value-=320;
   for(const enemy of nearby){
    const vx=enemy.flight?.phase==='dash'?enemy.flight.vx:enemy.rear?enemy.speed:-enemy.speed;
    const vy=enemy.flight?.phase==='dash'?enemy.flight.vy:enemy.entryDrift||0;
    for(const lead of [.1,.35,.64]){
     if(Math.abs(x-enemy.x-vx*lead)<enemy.w/2+40&&Math.abs(y-enemy.y-vy*lead)<enemy.h/2+28){value-=145;break}
    }
   }
   for(const shot of shots){
    if(shot.kind==='pulse'){
     if(Math.abs(x-shot.x)<shot.w/2+30&&Math.abs(y-shot.y)<shot.h/2+30)value-=125;
     continue;
    }
    const arrival=(x-shot.x)/(shot.vx||1);
    if(arrival<-.09||arrival>.68)continue;
    const predicted=shot.y+shot.vy*arrival+(shot.gravity||0)*arrival**2/2;
    value-=Math.max(0,shot.h/2+25-Math.abs(y-predicted))*(1.9-arrival);
   }
   for(const item of pickups){
    const distance=Math.hypot(item.x-x,item.y-y);
    const weight=item.i===5&&state.hearts<5?68:loot.includes(item)?55:item.value?Math.min(15,5+item.value*2):30;
    value+=Math.max(0,1-distance/(item.i===5?125:100))*weight;
   }
   if(value>best.value)best={x,y,value};
  }
 }
 return best;
}

function longTrial(start,companions){
 seed(start);
 game.reset();
 game.seedCompanions(companions);
 const checkpoints=[],clears=[],hitSources={},cardCounts={pfert:0,foal:0,duo:0};
 let next=600,elapsed=0,precision=0,firstCard=null,firstBoss=null,flightTarget={x:320,y:270},bossSpeed=0;
 for(let i=0;i<55200;i++){
  const state=game.get(),{player,boss}=state;
  if(state.state==='over')break;
  if(state.state==='encore'){
   if(player.victoryBoss===8)break;
   game.continueEncore();
  }
  if(state.state==='upgrade'){
   firstCard??=state.t;
   const priorities=['damage','seekShot','multiShot','pierce','fanShot','frost','guard','magnet','crust','siege','duet','mark','cadence'];
   if(companions&&cardCounts.foal+cardCounts.duo<state.level/4)priorities.splice(3,0,'duet','crust','horseshoe','mark','fan','frost','signal');
   if(state.hearts<=3)priorities.unshift('healing');
   const preferred=priorities.map(id=>state.choices.findIndex(card=>card.id===id)).find(index=>index!==-1)??0;
   const card=state.choices[preferred];
   cardCounts[card.duo?'duo':card.foalId?'foal':'pfert']++;
   game.chooseCard(preferred);
   continue;
  }
  if(i%3===0)flightTarget=longFlightTarget(state,bossSpeed);
  steer(player,flightTarget.y);
  game.keys.delete('ArrowLeft');game.keys.delete('ArrowRight');
  if(player.x>flightTarget.x+6)game.keys.add('ArrowLeft');
  if(player.x<flightTarget.x-6)game.keys.add('ArrowRight');
  const bossAhead=state.nextBoss-state.t<18;
  if(player.rage>=100&&(state.hearts<=2||boss?.age>4||!boss&&!bossAhead&&state.hearts<5))game.activateRage();
  if(i%14===0&&boss&&game.activeWeapon()>=0&&Math.abs(player.y-flightTarget.y)<12)press('Space');
  if(boss&&firstBoss===null)firstBoss=state.t;
  const lastBossY=boss?.y,wasAlive=boss?.hp>0;
  game.update(.05);
  elapsed+=.05;
  if(state.precisionFlight)precision+=.05;
  const after=game.get();
  if(boss){
   bossSpeed=.85*bossSpeed+.15*(boss.y-lastBossY)/.05;
   if(wasAlive&&boss.hp<=0)clears.push({id:boss.i,seconds:round(elapsed),time:round(after.t),age:round(boss.age)});
  }else bossSpeed=0;
  if(after.hearts<state.hearts){
   const source=player.lastDamage?.source??'unknown';
   hitSources[source]=(hitSources[source]||0)+1;
  }
  if(after.t>=next){
   checkpoints.push({time:next,elapsed:round(elapsed),level:after.level,hearts:after.hearts,score:after.score});
   next+=300;
  }
 }
 const state=game.get();
 return {start,companions,state:state.state,elapsed:round(elapsed),main:round(state.t),precision:round(precision),
  firstCard:round(firstCard??0),firstBoss:round(firstBoss??0),level:state.level,hearts:state.hearts,score:state.score,clears,checkpoints,cardCounts,hitSources};
}

if(process.argv.includes('--long-run')){
 const runs=[[291,0],[731,0],[291,3],[731,3]].map(([start,count])=>longTrial(start,count));
 for(const run of runs){
  console.log(JSON.stringify(run));
  assert.ok(run.elapsed>=30*60&&run.checkpoints.length>=4,'mindestens 30 Minuten Flug einschließlich Passagen und Abstechern');
  assert.ok(run.precision>=8*30&&run.firstCard>0&&run.firstCard<80,'mehrere Präzisionsflüge und zügiger Karteneinstieg');
  assert.ok(run.clears.some(boss=>boss.id===2),'Arcade-Teil muss in der Simulation spielbar bleiben');
 }
 for(const count of [0,3]){
  assert.ok(runs.some(run=>run.companions===count&&run.state==='encore'&&run.clears.at(-1)?.id===8&&
   run.elapsed<=42*60),`Gezeitenwerft mit ${count} Begleitern erreichbar`);
 }
 assert.ok(runs.filter(run=>run.companions).every(run=>run.cardCounts.foal>0&&run.cardCounts.duo>0));
 process.exit(0);
}

assert.equal(game.encounterThreat(180,{healing:2,agility:2,magnet:2,guard:2},false),game.encounterThreat(180,{},false));
assert.ok(game.encounterThreat(180,{damage:4},false)>game.encounterThreat(180,{},false));
assert.ok(game.encounterThreat(180,{fork:1},false)>game.encounterThreat(180,{damage:1},false));
assert.equal(game.runScale('damage',15),1);
assert.equal(game.runScale('damage',42*60),7.5);
for(const [time,damage,enemy,boss] of [[0,1,1,1],[300,1.42,1.30,1.10],[900,3.10,2.11,1.40],[1800,5.60,3.80,2.92],[2400,7.50,5.10,4.20]]){
 game.reset();
 game.setTime(time);
 for(const [stat,expected] of [['damage',damage],['enemy',enemy],['boss',boss]])assert.equal(game.runScale(stat),expected);
 assert.ok(Math.abs(game.damage(1,false)-.8625*damage)<1e-10);
 seed(731);
 const regular=game.enemy(3).hp;
 game.setThreat(3.8);game.get().upgrades.damage=5;
 seed(731);
 assert.equal(game.enemy(3).hp,regular,'starke Karten erhöhen keine normalen Gegner-HP');
}
const openings=[opening('sofort'),opening('aufsparen')];
const bosses=[1,2].flatMap(id=>['frisch','typisch','stark'].map(build=>bossTrial(id,build)));
const pressure=[
 ['Basis',{}],['Heilung',{healing:8}],['Komfort',{agility:3,guard:2,magnet:3}],
 ['Direktfeuer',{damage:4,fanShot:2,multiShot:2}],
 ['Schusskopien und Splitter',{multiShot:2,fanShot:2,breakShot:2,fork:2,echoForge:1}],
 ['Synergie',{chain:2,cascade:2,frost:1,ember:1,shatter:2}]
].map(([name,cards])=>pressureTrial(name,cards));
assert.ok(openings.every(run=>run.firstCard!==null&&run.firstCard<90&&run.collectedOrbs>0));
assert.ok(bosses.every(run=>run.seconds>0&&run.reachable>0&&run.reachable<=run.seconds));
for(const boss of bosses){
 assert.equal(boss.released.split(', ').length,2,'beide Spezialmuster werden ausgespielt');
 if(boss.build!=='frisch')assert.equal(boss.result,'Sieg','ausgebildete Builds können beide Bosse besiegen');
}
console.log('Erste Karte, XP, Orbs, Wein und Käserausch');
console.log(JSON.stringify(openings,null,2));
console.log('Bosszeiten und gemessene Zeit auf Segmenthöhe');
console.table(bosses);
if(process.argv.includes('--boss-json'))console.log(JSON.stringify(bosses));
console.log('Karten und Bedrohungsdruck am selben Abschnitt');
console.table(pressure);

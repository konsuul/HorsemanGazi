'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const noop = () => {};
const drawLabels = [],drawBars=[], fieldLabels=[];
const dangerTracks=[];
let line;
const random=Object.create(Math);
const canvas = new Proxy({
 fillText(label,x,y){drawLabels.push(label);if(y>=62&&y<=540)fieldLabels.push(label);},
 fillRect(x,y,w,h){if(w>0&&h===3)drawBars.push({x,y,w,color:this.fillStyle});},
 moveTo(x,y){line=[x,y];},
 lineTo(x,y){if(line)line.push(x,y);},
 stroke(){if(line?.length===4&&this.lineWidth===2&&['#ffcd86','#ffb382'].includes(this.strokeStyle))dangerTracks.push([this.strokeStyle,...line]);},
 createLinearGradient(){return {addColorStop:noop};},
 createRadialGradient(...coords){
  assert.ok(coords.every(Number.isFinite),'Endliche Koordinaten beim Aufladen');
  return {addColorStop:noop};
 }
},{get:(target,key)=>target[key]||noop});
const classList = {add: noop, remove: noop, toggle: noop};
const elements = new Map();
const sandbox = {
 console,Math:random,
 requestAnimationFrame: noop,
 navigator: {getGamepads: () => []},
 document: {
  createElement: () => ({getContext: () => canvas}),
  getElementById(id) {
   if (!elements.has(id)) elements.set(id, {classList, getContext: () => canvas, addEventListener: noop});
   return elements.get(id);
  },
  addEventListener: noop
 },
 window: {addEventListener: noop}
};
const code = filename => fs.readFileSync(path.join(__dirname,'../Pfert',filename), 'utf8');
vm.createContext(sandbox);
vm.runInContext(code('art.js'), sandbox);
vm.runInContext(code('game.js').replace(/\}\)\(\);\s*$/, `
globalThis.encounters = {
 testRules:${testPermute.toString()},
 testFlights:${testEnemyFlights.toString()},
 testSpawns:${testEnemySpawns.toString()},
 testBossChallenges:${testBossChallenges.toString()},
 cartridges:()=>cartridges,chooseCartridge:id=>{choices=[cardDefs.find(c=>c.id===id)];state='upgrade';chooseCard(0);xp=0},
 fireCharge,bullets:()=>bullets,beams:()=>beams,readyTime:time=>{runTime=time},damagePart,enemy,
 spawnsFrom:index=>{spawnIndex=index;nextRareEnemy=Infinity},
 mode:()=>state,gear:()=>gearDrops,worn:()=>wornGear,route:()=>starRoute,xp:()=>xp,orbs:()=>orbs,pauseGame,resumeGame,hurt,
 reset, update, render, startBoss, startRuhrBoss, damageEnemy, spawnRegularEnemy, enemyAttack,moveHostileShot,projectile,
 drawEnemy: unit => PfertArt.enemy(document.createElement('canvas').getContext('2d'), unit, 0, 0),
 state: () => ({boss, enemies, shots, player, score, combo, noticeText, t, nextRareEnemy, blockerPatrolDelay,hearts,threat,formation,arcadeFire}),
 skipTo: (clock, bosses = 0) => { t = clock; bossCount = bosses; nextBoss = (bosses + 1) * 300; },
 prepare: () => { spawn = 999; drop = 999; xpNeeded = Infinity; player.autoCooldown = Infinity; player.inv = Infinity; },
 setSpawn: value => { spawn = value; },
 setShotBudget: value => { enemyShotBudget = value; },
 setThreat: value => { threat = value; },
 setPatrolDelay: value => { blockerPatrolDelay = value; },
 allowContact: () => { player.inv = 0; },
 setRuhr: (type = 2) => { secret = true; secretType = type; },
 skipPortals: () => { goldenAppeared = true; secondAppeared = true; }
};
})();`), sandbox);
const game = sandbox.encounters;
if(process.argv.includes('--boss-challenges')){
 game.testBossChallenges(assert);
 console.log('OK: Neun Bossprofile, feste Warnzonen, zwei Pflichtphasen, Ausweichwege, Phasen-Druck und Schadensarten.');
 process.exit(0);
}
if(process.argv.includes('--bazaar-encounters')){
 testBazaarEncounters();
 process.exit(0);
}
function setup(clock = 0, bosses = 0) {
 game.reset();
 game.prepare();
 game.skipTo(clock, bosses);
}
function testBossChallenges(assert){
 let previousWarning=Infinity,previousGap=Infinity;
 for(const [rank,id] of [0,5,1,6,2,3,4,7,8].entries()){
  reset();t=300;nextBoss=Infinity;spawn=drop=xpNeeded=Infinity;player.autoCooldown=Infinity;
  bossCount=mainBossOrder.indexOf(id);
  if(id===5||id===6){secret=true;secretType=id===5?1:2;startRuhrBoss()}
  else startBoss();
  const b=boss,challenge=b.challenge;
  assert.equal(challenge.rank,rank);
  b.x=830;b.fire=Infinity;player.x=420;player.y=270;
  player.inv=Infinity;
  const strip=bossWave('lane',rank,player,1,0);
  assert.ok(strip.safe.h<previousGap&&strip.safe.h>=124);
  previousGap=strip.safe.h;
  assert.equal(bossZoneHit(strip.zones[0],{...player,y:strip.safe.y}),false);
  assert.ok(strip.zones.some(zone=>bossZoneHit(zone,player)),'stehender Pilot gerät in den Druckbereich');
  for(const direction of [-1,1]){
   for(const target of [{x:32,y:86},{x:910,y:510},{x:470,y:300}]){
    for(const shape of ['lane','marks','cross','switch','pocket']){
     const wave=bossWave(shape,rank,target,direction,0);
     const escape={...player,...wave.aim};
     assert.ok(wave.zones.every(zone=>!bossZoneHit(zone,escape)),shape+' hält eine freie Route offen');
     assert.ok(Math.hypot(target.x-escape.x,target.y-escape.y)<215);
    }
   }
  }
  moveBoss(b,.02);
  const anchor=challenge.anchor;
  challenge.course.elapsed=10;moveBoss(b,.02);
  assert.notEqual(challenge.anchor,anchor,'unterschiedliche Anflüge');
  b.volleyIndex=bossAttackPatterns[id].length+2;
  const attacks=[];
  for(let turn=0;turn<16;turn++){
   const next=nextBossAttack(b);
   assert.notEqual(next,attacks.at(-1),'auch am Stapelwechsel keine unmittelbare Dublette');
   attacks.push(next);
   bossVolley(b);b.special=null;b.strike=null;b.delayedVolley=null;
  }
  assert.ok(new Set(attacks).size>=4);
  shots=[];

  for(const [stage,fraction] of bossGateHealth.entries()){
   for(const part of b.parts)damagePart(part,part.hp,b.x,b.y);
   assert.ok(Math.abs(b.hp-b.max*fraction)<1e-6);
   assert.equal(challenge.stage,stage);
   assert.ok(challenge.gatePending);
   const survivor=b.parts.find(part=>part.hp>0);
   const health=survivor.hp;
   damagePart(survivor,99999,b.x,b.y);
   assert.equal(survivor.hp,health,'eine hohe Salve kann den Phasenwechsel nicht überspringen');
   assert.equal(updateBossChallenge(b,.05),true);
   const cast=challenge.cast;
   assert.equal(cast.waves.length,stage===1&&rank>=6?3:2);
   assert.notEqual(cast.waves[0].element,cast.waves[1].element);
   if(stage===0){
    assert.ok(cast.warning<previousWarning&&cast.warning>1);
    previousWarning=cast.warning;
   }
   if(rank===0&&stage===0){
    const time=runTime;
    pauseGame();update(.5);
    assert.equal(runTime,time);
    assert.equal(cast.elapsed,0,'Bosswarnung hält während der Pause an');
    resumeGame();
   }
   const firstZones=JSON.stringify(cast.waves[0].zones);
   player.x=220;player.y=210;
   updateBossChallenge(b,cast.warning-.01);
   assert.equal(cast.active,false);
   assert.equal(JSON.stringify(cast.waves[0].zones),firstZones,'die Warnzone bleibt nach der Zielerfassung fest');
   for(let frame=0;frame<180&&challenge.cast;frame++)updateBossChallenge(b,.05);
   assert.equal(challenge.cast,null);
   assert.equal(challenge.stage,stage+1);
   assert.equal(challenge.gatePending,false);
  }
  if(id===0)assert.ok(challenge.exposed?.hp>0&&challenge.exposedUntil>runTime);
 }
 reset();bossCount=mainBossOrder.length;t=2160;startBoss();
 assert.equal(boss.i,0);
 assert.equal(boss.challenge.rank,8,'wiederkehrende Hauptbosse spielen auf der höchsten Druckstufe');
 reset();player.podCooldown=0;
 const center={x:player.x,y:player.y};
 applyBossZone('frost',center);
 assert.equal(hearts,4);
 assert.equal(player.bossChillUntil,runTime+1.6);
 keys.add('ArrowRight');
 let x=player.x;movePilot(.1);const chilled=player.x-x;
 runTime=2;x=player.x;movePilot(.1);const free=player.x-x;
 assert.ok(Math.abs(chilled/free-.8)<1e-9);
 keys.clear();player.inv=0;
 applyBossZone('lightning',center);assert.equal(player.podCooldown,2.4);
 player.inv=0;applyBossZone('chaos',center);
 const injured=hearts;heal(2);assert.equal(hearts,injured+1);
}
function advance(seconds) {
 for (let i = 0; i < Math.round(seconds * 20); i++) game.update(.05);
}

function testEnemyFlights(){
 const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} ≠ ${expected}`);
 const fresh=(time=160,pressure=1)=>{
  reset();t=time;threat=pressure;spawn=drop=xpNeeded=Infinity;
  player.autoCooldown=Infinity;nextRareEnemy=nextStarRoute=Infinity;spawnIndex=1;
 };
 const regular=type=>{
  const originalRandom=Math.random;
  Math.random=()=> (type+.1)/(Math.min(9,Math.floor(t/32))+1);
  try{spawnRegularEnemy();return enemies.at(-1)}
  finally{Math.random=originalRandom}
 };
 fresh(110);
 const down=regular(1),up=regular(1);
 assert.equal(down.i,1);assert.equal(up.i,1);
 for(const e of [down,up]){
  const x=e.x,y=e.y;
  moveEnemyFlight(e,.1);near(e.x,x-e.speed*.1);near(e.y,y+9.4*e.flight.direction);
 }
 assert.equal(down.flight.direction,1);assert.equal(up.flight.direction,-1);
 const wave=enemy(1,210);assert.equal(wave.flight,undefined);
 assert.equal(regular(3).flight,undefined);
 fresh(114,.8);assert.equal(regular(2).flight,undefined);
 fresh(160,.2);assert.equal(regular(2).flight,undefined);
 fresh(160,1);formation={};assert.equal(regular(2).flight,undefined);
 fresh(160,1);
 const rush=regular(2);assert.equal(rush.flight.phase,'approach');
 assert.equal(rush.hp,rush.max);
 const cooldown=player.nextAimedRush-t;assert.equal(cooldown,16);
 assert.equal(regular(5).flight,undefined);
 const x=rush.x;
 rush.slow=.5;moveEnemyFlight(rush,.1);near(x-rush.x,11);rush.slow=0;
 rush.x=656;rush.y=220;rush.fire=.001;
 update(.05);assert.equal(rush.x,650);assert.equal(rush.flight.phase,'aim');
 assert.equal(shots.length,0);
 const wait=rush.flight.wait;
 pauseGame();update(.4);assert.equal(rush.flight.wait,wait);resumeGame();
 player.y=310;
 for(let i=0;i<13;i++)update(.05);
 assert.equal(rush.x,650);assert.equal(rush.flight.phase,'dash');assert.equal(shots.length,0);
 const {vx,vy}=rush.flight;
 near(Math.hypot(vx,vy),510);near(vy/vx,(310-rush.y)/(player.x-rush.x));
 player.y=100;const oldY=rush.y;rush.slow=.5;rush.slowTime=1;
 update(.05);near(rush.y-oldY,vy*.025);assert.equal(rush.flight.vy,vy);
 rush.flight.remaining=.01;update(.05);assert.equal(rush.flight.phase,'exit');
 rush.x=-rush.w;
 update(.05);assert.ok(!enemies.includes(rush));assert.equal(score,0);
 fresh(160,3);assert.equal(regular(2).flight.phase,'approach');assert.equal(player.nextAimedRush-t,12);
 player.x=630;
 const blocked=enemies[0];blocked.x=655;moveEnemyFlight(blocked,.05);
 assert.equal(blocked.flight.phase,'exit');
 fresh();
 const nearAtLock=regular(2);nearAtLock.x=655;
 moveEnemyFlight(nearAtLock,.05);assert.equal(nearAtLock.flight.phase,'aim');
 player.x=620;moveEnemyFlight(nearAtLock,.65);assert.equal(nearAtLock.flight.phase,'exit');
 fresh();
 const crossing=enemy(2,player.y);
 crossing.x=player.x+100;crossing.flight={phase:'dash',vx:-510,vy:0,remaining:1};
 update(.4);assert.equal(hearts,MAX_HEARTS-1);
 fresh();
 const dodged=enemy(2,player.y-85);
 dodged.x=player.x+100;dodged.flight={phase:'dash',vx:-510,vy:0,remaining:1};
 update(.4);assert.equal(hearts,MAX_HEARTS);
 dodged.y=H+dodged.h;update(.05);assert.ok(!enemies.includes(dodged));

 fresh(207);levelIndex=1;
 updateFormation(206.95);t=formation.releaseAt;updateFormation(t-.05);
 assert.equal(enemies.filter(e=>e.chain).length,3);
 const leader=enemies.find(e=>e.leader),guards=enemies.filter(e=>e.chain&&!e.leader);
 assert.ok(guards.every(e=>e.chain.leader===leader));
 let ribbons=0;const curve=c.quadraticCurveTo;c.quadraticCurveTo=()=>ribbons++;
 for(const e of enemies)drawEscortBand(e);
 assert.equal(ribbons,4);
 fieldLabels.length=0;render();
 assert.equal(fieldLabels.length,0,'Formationsspuren und Gegnerrollen ohne eingeblendeten Text');
 guards[0].hp=0;death(guards[0]);ribbons=0;
 for(const e of enemies)drawEscortBand(e);
 assert.equal(ribbons,2);
 guards[1].hp=0;death(guards[1]);ribbons=0;
 for(const e of enemies)drawEscortBand(e);
 assert.equal(ribbons,0);c.quadraticCurveTo=curve;
 assert.ok(rings.some(r=>r.size===36));
 fieldLabels.length=0;render();
 assert.equal(fieldLabels.length,0,'Auch nach der Auflösung bleibt die Formation ohne Text');
 const marks=enemies.filter(e=>e.chain);
 assert.equal(marks.filter(e=>e.leader).length,1);
 const before=orbs.length,points=score;
 leader.hp=0;death(leader);
 assert.equal(orbs.length-before,4,'der Anführer gibt seinen Orb und drei normale Eskorte-Orbs');
 assert.equal(orbs.slice(before).filter(orb=>orb.value===1).length,3);
 assert.ok(score-points>=250);

 fresh(207);levelIndex=1;
 updateFormation(206.95);t=formation.releaseAt;updateFormation(t-.05);
 for(const [index,member] of enemies.entries()){
  member.x=450+index*20;
  assert.ok(member.hp>0);
 }
 player.rage=100;
 assert.ok(activateRage());
 assert.equal(orbs.length,3,'ein gemeinsamer Käserausch-Abschuss liefert nur die normalen Gegner-Orbs');
}
function testEnemySpawns(){
 const originalRandom=Math.random;
 const collect=(seed,mirrorRoll)=>{
  Math.random=()=>{
   seed=(seed*1664525+1013904223)>>>0;
   return seed/2**32;
  };
  reset();
  nextRareEnemy=Infinity;
  const sample=(clock,count)=>{
   t=clock;
   for(let i=0;i<count;i++)spawnRegularEnemy();
   return enemies.splice(0).map(e=>[e.i,e.y,e.machine]);
  };
  const early=sample(31,12), unlocked=sample(64,24), late=sample(320,70);
  t=89.5;spawnIntroWave(0);
  const intro=enemies.splice(0).map(e=>[e.i,e.y,e.entryDrift]);
  t=295;spawnBazaarWave(240);
  const bazaar=enemies.splice(0).map(e=>[e.i,e.y]);
  assert.equal(player.bazaarChallenge.unit.i,3);
  assert.deepEqual(player.bazaarWaves.map(w=>w.spawned),[6,6,6,9]);
  Math.random=()=>mirrorRoll;
  t=743;spawnLaterMainWaves(719);
  const later=enemies.splice(0).map(e=>[e.i,e.y,e.entryDrift]);
  assert.equal(later.length,12);
  return {early,unlocked,late,intro,bazaar,later};
 };
 try{
  const first=collect(731,.75),second=collect(193,.25);
  assert.ok(first.early.every(([type])=>type===0));
  assert.ok(new Set(first.early.map(([,y])=>y)).size>1);
  assert.deepEqual([...new Set(first.unlocked.map(([type])=>type))].sort(),[0,1,2]);
  assert.equal(new Set(first.late.filter(([, ,machine])=>!machine).map(([type])=>type)).size,10);
  assert.equal(first.late.filter(([, ,machine])=>machine).length,10);
  assert.equal(first.intro.length,introWaves.length);
  assert.ok(first.intro.slice(0,16).every(([type])=>type===0));
  for(const key of ['unlocked','late','intro','bazaar'])assert.notDeepEqual(first[key],second[key],key);
  assert.deepEqual(first.intro.map(([type])=>type).sort(),second.intro.map(([type])=>type).sort());
  assert.deepEqual(second.later,first.later.map(([type,y,drift])=>[type,560-y,drift&&-drift]));
 }finally{Math.random=originalRandom}
}
if(process.argv.length===2||process.argv.includes('--enemy-spawns')){
 sandbox.assert=assert;
 game.testSpawns();
 console.log('OK: Zufällige Gegnertypen und Spuren, Freischaltung, Wellenbesetzung und Basar-Manöver.');
 if(process.argv.includes('--enemy-spawns'))process.exit(0);
}
if(process.argv.length===2||process.argv.includes('--flight-profiles')){
 sandbox.assert=assert;sandbox.fieldLabels=fieldLabels;
 game.testFlights();
 console.log('OK: Diagonalen, Ansturmphasen, Frost, Pause, Kontakt, Druckbegrenzung und Formation ohne Text.');
 if(process.argv.includes('--flight-profiles'))process.exit(0);
}
function testPermute(){
  const fresh=skill=>{reset(skill);player.autoCooldown=Infinity;spawn=drop=xpNeeded=Infinity};
  const pop=(i)=>drinkBottle({i,x:player.x,y:player.y});
  const step=()=>update(.01);
  const bossPart=(role)=>boss.parts.find(part=>part.role===role);
  for(const first of [1,2]){
   fresh();startBoss();boss.challenge.stage=2;const core=bossPart(0);
   damagePart(bossPart(first),Infinity,0,0);
   const hp=core.hp;damagePart(core,10,0,0);
   assert.equal(Math.round(hp-core.hp),first===1?16:10);
   boss.volleyIndex=2;bossVolley(boss);updateBossSpecial(boss,1);
   const count=shots.filter(s=>!s.bonus).length;
   assert.equal(count,first===1?6:3);
  }
  for(const [wine,id] of [[6,'element'],[9,'laser']]){
   fresh(baseSkills.find(s=>s.id===id));pop(wine);player.effects[wine]=.005;step();
   for(let n=3;n>0;n--){
    assert.equal(player.echoVolleys,n);fireCharge();
    if(wine===6){
     const shot=bullets.at(-1);const target=enemy(0,180);
     onHit(shot,target,300,180);
     assert.ok(bullets.some(b=>b.generation===1&&b.elements.fire>0));
    }else{assert.ok(player.moonPulses[0]>runTime);update(.15);update(.015);assert.ok(beams.some(b=>b.moon))}
   }
   assert.equal(player.echoVolleys,0);bullets=[];beams=[];fireCharge();
   assert.ok(!player.moonPulses?.length&&!bullets.some(b=>b.split));
  }
  function finishTransition(direction){
   assert.throws(()=>beginTransition(direction),error=>error===transitionInterrupt);
   for(let i=0;i<2;i++)update(1.5);
   assert.equal(state,'playing');
  }
  for(const contract of [0,1]){
   fresh();player.contract=contract;xpNeeded=100;runTime=119.995;step();step();
   assert.equal(score,0);
   assert.equal(orbs.length,contract?8:0);
   if(!contract)continue;
   assert.match(player.contractReward.text,/EP-Explosion/);
   finishTransition('enter');
   assert.equal(orbs.length,8);
   player.x=928;player.y=90;
   for(let i=0;i<12;i++)update(.05);
   assert.equal(orbs.length,0);assert.equal(state,'upgrade');assert.equal(xp,100);assert.equal(score,0);
   chooseCard(0);step();assert.equal(level,2);assert.equal(orbs.length,0);
  }
  fresh();player.contract=1;pop(6);runTime=120;step();
  assert.equal(score,0);assert.equal(orbs.length,0);assert.equal(player.contractReward,undefined);
  for(const [contract,hp] of [[0,5],[2,3],[2,4]]){
   fresh();hearts=hp;player.contract=contract;startBoss();boss.challenge.stage=2;
   const parts=boss.parts;for(const part of parts)damagePart(part,Infinity,0,0);
   assert.equal(score,500*parts.length+2000);assert.equal(player.contract,0);
   const won=contract===2&&hp>=4;
   assert.equal(gearDrops.length,won?2:1);
   if(won){
    assert.equal(player.contractReward.text,bossContractGear.name);
    assert.equal(gearDrops.filter(drop=>drop.item===bossContractGear).length,1);
    step();assert.equal(wornGear.harness,bossContractGear);
    assert.equal(gearFactor('autoRate'),1.15);assert.equal(gearFactor('bossDamage'),1.12);
   }
   startBoss();boss.challenge.stage=2;for(const part of boss.parts)damagePart(part,Infinity,0,0);
   assert.equal(gearDrops.filter(drop=>drop.life===Infinity).length,0);
  }
  fresh();player.contract=2;secret=true;secretType=1;startRuhrBoss();boss.challenge.stage=2;
  const secretParts=boss.parts;
  for(const part of secretParts.slice(0,-1))damagePart(part,Infinity,0,0);
  assert.throws(()=>damagePart(secretParts.at(-1),Infinity,0,0),error=>error===transitionInterrupt);
  const rewardDrop=gearDrops.find(drop=>drop.item===bossContractGear);
  assert.equal(rewardDrop.returning,true);
  update(1.5);update(1.5);
  assert.equal(rewardDrop.returning,false);
  player.x=rewardDrop.x+150;update(21);
  assert.ok(gearDrops.includes(rewardDrop));
  player.x=rewardDrop.x;player.y=rewardDrop.y;step();
  assert.equal(wornGear.harness,bossContractGear);
  function formationScore(leaderFirst){
   fresh();levelIndex=1;t=districtDuration+27;updateFormation(t-.01);
   t=formation.releaseAt;updateFormation(t-.01);const units=enemies.slice();
   units.sort((a,b)=>(Number(a.leader)-Number(b.leader))*(leaderFirst?-1:1));
   for(const e of units){e.elite=false;e.i=1;e.hp=0;death(e)}
   return score;
  }
  assert.equal(formationScore(false)-formationScore(true),250);
  fresh();secret=true;const diver=enemy(5,200);
  Object.assign(diver,{machine:'diver',fire:Infinity,speed:0,x:player.x+55});
  for(let i=0;i<41;i++){diver.y=player.y;update(.05)}
  assert.equal(player.scrap,true);upgrades.sunLance=1;dischargeCartridge();
  const enhanced=beams.at(-1).damage;assert.equal(player.scrap,false);
  runTime+=10;dischargeCartridge();assert.equal(enhanced,beams.at(-1).damage*1.5);
  fresh();secretType=2;startRuhrBoss();boss.fire=.8;
  updateBoss(.01);assert.equal(boss.cue,'hammer');assert.equal(boss.beat,1);
  updateBoss(.26);assert.equal(boss.beat,2);
  updateBoss(.26);assert.equal(boss.beat,3);updateBoss(.4);
  boss.fire=.8;updateBoss(.01);assert.equal(boss.cue,'steam');
  fresh();hearts=1;hurt('projectile',90,100,{x:140,y:270,w:10,h:8,vx:-90,vy:15});
  assert.equal(state,'over');assert.equal(player.fatalFrame.shot.vx,-90);
  showHitFrame();assert.equal(state,'inspect');closeHitFrame();assert.equal(state,'over');
  fresh();pop(6);keys.add('KeyR');pickups.push({i:9,x:player.x,y:player.y,w:30,h:42,age:0});step();
  assert.equal(activeWeapon(),9,'Weinflasche aktiviert sich auch bei gedrücktem R sofort');
  assert.equal(pickups.length,0);
  for(const wait of [.2,.3]){
   fresh();startBoss();boss.volleyIndex=2;bossVolley(boss);boss.special.wait=wait;
   player.rage=100;activateRage();updateBossSpecial(boss,1);
   assert.equal(orbs.length,wait===.2?4:0);assert.equal(shots.length===0,wait===.2);
   assert.equal(activateRage(),false);
  }
  for(const encore of [false,true]){
   fresh();bossCount=2;startBoss();boss.challenge.stage=2;for(const part of boss.parts)damagePart(part,Infinity,0,0);
   assert.equal(state,'encore');const frozen=runTime;update(1);assert.equal(runTime,frozen);
   if(encore){continueEncore();assert.equal(state,'playing');assert.equal(player.encore,true)}
   else{end(false,true);assert.equal(state,'over');const scores=recentScores.length;end(false,true);assert.equal(recentScores.length,scores)}
  }
  // A full projectile pool and unrelated shots cannot mint XP for an unspawned wave.
  fresh();startBoss();boss.volleyIndex=2;bossVolley(boss);boss.special.wait=.1;
  for(let i=0;i<216;i++)shots.push(hostileProjectile(-50,200,0,0));
  player.rage=100;activateRage();updateBossSpecial(boss,1);
  assert.equal(shots.length,216);assert.equal(orbs.length,0);
  for(const front of [true,false]){
   fresh();pop(2);player.effects[2]=4;player.podCooldown=100;
   shots.push(hostileProjectile(player.x+(front?6:-6),player.y,front?-1:1,0,'pink',12,{bossSpecial:'Teppichwand'}));
   step();assert.equal(hearts,5);assert.equal(player.effects[2],0);
   player.inv=0;
   shots.push(hostileProjectile(player.x+(front?6:-6),player.y,front?-1:1,0,'pink',12,{bossSpecial:'Teppichwand'}));
   step();assert.equal(hearts,4);
  }
  fresh();levelIndex=1;t=bazaarStart+4;updateStarRoute(0);assert.equal(starRoute.fork,true);
  assert.ok(pickups.find(p=>p.forkJuice));const route=starRoute;
  for(const gate of route.gates){gate.x=player.x;player.y=gate.y;updateStarRoute(0)}
  assert.equal(gearDrops.length,1);assert.equal(starRoute,null);assert.ok(pickups.find(p=>p.forkJuice).dead);
  fresh();t=bazaarStart+4;levelIndex=1;updateStarRoute(0);
  const most=pickups.find(p=>p.forkJuice);most.x=player.x;player.y=136;hearts=3;step();
  assert.equal(hearts,4);assert.ok(starRoute.upper);
  Object.assign(starRoute.gates[0],{x:player.x,y:player.y});updateStarRoute(0);assert.equal(starRoute.index,0);
  fresh();t=districtDuration*4+110-.01;nextBoss=t+100;goldenAppeared=secondAppeared=true;update(.02);
  assert.ok(arcadeFire);keys.add('ArrowRight');let x=player.x;step();const normal=player.x-x;
  keys.add('ShiftLeft');x=player.x;step();assert.ok(Math.abs(player.x-x-normal)<1e-8);
  keys.delete('ShiftLeft');x=player.x;step();assert.ok(Math.abs(player.x-x-normal)<1e-8);
  fresh();bossCount=1;startBoss();
  const inside=(x,y)=>boss.parts.filter(part=>partHit({x:boss.x+x,y:boss.y+y,w:1,h:1},boss,part)).map(p=>p.name).join();
  assert.equal(inside(0,30),'Kannenkörper');assert.equal(inside(101,-24),'Henkel');
  assert.equal(inside(78,-21),'');assert.equal(inside(-60,18),'Ausguss');
}
if(process.argv.length===2||process.argv.includes('--permute')){
 sandbox.assert=assert;
 game.testRules();
 console.log('OK: Käsezettel, Begegnungen, Weinaufnahme, Rosé-Schutz und getrennte Trefferkonturen.');
 if(process.argv.includes('--permute'))process.exit(0);
}
if(process.argv.length===2||process.argv.includes('--arcade')){
 function approachArcade(time=169,bosses=0){
  setup(time-.02,bosses);
  game.skipPortals();
  game.state().player.y=110;
  game.update(.04);
  return game.state().arcadeFire;
 }

 const clean=approachArcade();
 assert.equal(clean.halfGap,72);
 assert.equal(clean.remaining,2);
 assert.equal(clean.center,324,'Die erste freie Flugspur fordert eine Kurskorrektur');
 game.allowContact();
 advance(1.35);
 assert.equal(game.state().hearts,5,'Warnbereiche richten noch keinen Schaden an');
 assert.equal(clean.firing,false);
 game.pauseGame();
 const pausedAt=game.state().t;
 advance(2);
 assert.equal(game.state().t,pausedAt,'Pause hält die Vorwarnzeit an');
 assert.equal(game.state().arcadeFire,clean);
 game.resumeGame();
 game.state().player.y=324;
 advance(.45);
 assert.equal(clean.firing,false);
 assert.equal(clean.remaining,1);
 assert.equal(clean.center,216);
 game.state().player.y=216;
 advance(1.4);
 assert.equal(game.state().arcadeFire,null);
 assert.equal(game.state().hearts,5);
 assert.equal(game.state().score,350);
 assert.equal(game.state().player.arcadeReward.points,350);

 const grazedEdge=approachArcade();
 game.allowContact();
 const {player}=game.state();
 player.y=grazedEdge.center-grazedEdge.halfGap+player.h/2-1;
 advance(1.5);
 assert.equal(grazedEdge.firing,true);
 assert.equal(game.state().hearts,4,'Ein überstehender Pixel berührt die Gefahrenzone');
 assert.equal(player.lastDamage.source,'arcade');
 game.allowContact();
 advance(.2);
 assert.equal(game.state().hearts,4,'Eine Feuerwelle löst höchstens einen Treffer aus');
 player.y=216;
 advance(1.6);
 assert.equal(game.state().arcadeFire,null);
 assert.equal(game.state().score,0);

 const protectedFlight=approachArcade();
 advance(1.5);
 assert.equal(game.state().hearts,5);
 assert.equal(protectedFlight.clean,false,'Unverwundbarkeit vergibt keine Bonuspunkte für die Gefahrenzone');

 for(const [time,bosses,axis,halfGap,waves] of [[196,0,'x',115,2],[452,1,'y',60,3],[610,2,'y',60,3],[830,2,'x',113,3]]){
  const fire=approachArcade(time,bosses);
  assert.equal(fire.axis,axis);
  assert.equal(fire.halfGap,halfGap);
  assert.equal(fire.remaining,waves);
  assert.equal(game.route(),null);
 }
 const vertical=approachArcade(196);
 game.allowContact();
 game.state().player.x=vertical.center-vertical.halfGap+game.state().player.w/2-1;
 advance(1.5);
 assert.equal(game.state().hearts,4,'Senkrechte Gefahren prüfen die Breite des Pferts');
 assert.equal(game.state().player.lastDamage.angle,Math.PI);
 const cross=approachArcade(452,1);
 game.state().player.y=cross.center;
 advance(1.8);
 assert.equal(cross.axis,'x');
 assert.equal(cross.halfGap,110);
 game.state().player.x=cross.center;
 advance(1.8);
 assert.equal(cross.axis,'y');
 assert.equal(cross.halfGap,54);
 game.startBoss();
 assert.equal(game.state().arcadeFire,null,'Boss-Start beendet die Begegnung');
 setup(168.98);
 game.setRuhr(1);
 game.update(.04);
 assert.equal(game.state().arcadeFire,null,'Im Ruhrpott startet kein Arkadenfeuer');
 setup(167);
 advance(.05);
 assert.ok(game.route(),'Die Strecke ist bereits von der Sternenpost belegt');
 advance(2);
 assert.equal(game.state().arcadeFire,null,'Aktive Sternenpost hat Vorrang');
 setup(451.98,1);
 game.update(.04);
 assert.equal(game.state().arcadeFire,null,'Ein Portalziel hat Vorrang');
 console.log('OK: Fünf Arkadenfeuer, Warnzeit, Pause, Treffergrenze, Schutz und Punkte sowie Ausschluss bei Boss, Portal, Ruhrpott und Sternenpost.');
 if(process.argv.includes('--arcade'))process.exit(0);
}

{
 setup();
 const charger=game.enemy(6,270);
 Object.assign(charger,{x:880,age:1.05,speed:100,fire:Infinity});
 advance(.75);
 assert.ok(Math.abs(charger.x-(880-100*.75-180*.63))<1e-8,'Der vollständige Vorstoß legt exakt 40 % mehr Strecke zurück');
}

if(process.argv.includes('--telegraphs')){
 function drawTracks(){
  dangerTracks.length=0;
  game.render();
  return dangerTracks.slice();
 }
 setup(67.99);
 game.update(.02);
 const carpet=game.state().enemies.find(unit=>unit.blocker);
 const starts=[];
 let checkedBeforeShot=false;
 for(let i=0;i<100&&!starts.length;i++){
  game.update(.05);
  starts.push(...game.state().shots.filter(s=>s.age===0&&!s.bonus&&s.kind==='needle'&&s.vy===0));
  if(!starts.length&&carpet.aimTarget){
   assert.deepEqual(drawTracks(),[]);
   checkedBeforeShot=true;
  }
 }
 assert.ok(checkedBeforeShot);
 assert.equal(starts.length,2);
 assert.equal(starts[0].x,carpet.x-carpet.w/2);
 assert.deepEqual(starts.map(s=>s.y-carpet.y),[-48,48]);

 for(const playerX of [100,880]){
  setup(190);
  const {player}=game.state();
  player.x=playerX;
  const enemy=game.enemy(7,250);
  Object.assign(enemy,{x:600,speed:0,fire:.4});
  game.update(.02);
  const tracks=drawTracks().filter(([color])=>color==='#ffb382');
  advance(.6); // Normal enemies advance their fire timer at 70% speed.
  const shot=game.state().shots.find(s=>s.kind==='pulse');
  assert.equal(shot.w,175);
  assert.deepEqual(tracks,[]);
 }
 setup(905,4);
 game.startBoss();
 const boss=game.state().boss;
 Object.assign(boss,{fire:.1});
 game.update(.05);
 const tracks=drawTracks().filter(([color])=>color==='#ffb382');
 game.update(.05);
 const shot=game.state().shots.find(s=>s.kind==='pulse');
 assert.equal(shot.w,420);
 assert.deepEqual(tracks,[]);
 console.log('OK: Teppich, Standardgegner und Boss schießen ohne Warnspuren.');
 process.exit(0);
}

if(process.argv.includes('--formation')){
 for(const [at,expected] of [
  [132,[[1,176,false],[4,368,false]]],
  [207,[[1,135,false],[3,285,false],[4,445,false]]],
  [489,[[5,176,false],[4,313,true],[6,439,false]]],
  [646,[[4,136,true],[3,281,false],[6,420,true]]],
  [795,[[6,144,false],[8,246,true],[6,355,false],[9,460,true]]]
 ]){
  setup(at-.04,Math.floor(at/300));
  game.skipPortals();game.setPatrolDelay(Infinity);
  game.update(.05);
  assert.ok(game.state().formation,at+' kündigt die Formation an');
  assert.match(game.state().noticeText,/SPUREN MEIDEN$/);
  assert.equal(game.state().enemies.length,0);
  game.render();
  if(at===132){
   game.pauseGame();advance(2);
   assert.ok(game.state().formation,'Die Vorwarnung pausiert');game.resumeGame();
  }
  advance(1.55);
  assert.equal(game.state().enemies.length,0,'Die Vorwarnung dauert 1,6 Sekunden');
  assert.equal(game.state().shots.length,0);
  game.update(.05);
  const units=game.state().enemies.filter(unit=>unit.formation);
  assert.deepEqual(Array.from(units,unit=>[unit.i,unit.y,unit.rear]),expected);
  assert.ok(units.every(unit=>unit.rear?unit.x+unit.w/2<=0:unit.x-unit.w/2>=960));
  advance(2.4);
  assert.ok(units.every(unit=>unit.formationVolleys===0&&unit.fire===Infinity),'Jede Staffel feuert zwei Salven');
  const shots=game.state().shots;
  const primary=units.length*6,baseline=primary+Math.floor(primary/5);
  assert.ok(shots.length>0&&shots.length<=Math.ceil(baseline*.75),'Auch Formationssalven haben weniger Projektile');
  assert.ok(shots.every(shot=>shot.vy===0),'Auch Zusatzgeschosse bleiben auf geraden Spuren');
  assert.equal(game.route(),null,'Fällige Sternenpost wartet während der Formation');
  if(expected.some(([, ,rear])=>rear))assert.ok(shots.some(shot=>shot.vx>0));
 }
 setup(131.96);game.update(.05);
 assert.ok(game.state().formation);
 game.startBoss();assert.equal(game.state().formation,null);
 setup(131.96);game.setRuhr(1);game.update(.05);
 assert.equal(game.state().formation,null);
 console.log('OK: Fünf Formationen mit Vorwarnung, Spuren, je zwei Salven, Pause und Ausschluss bei Bossen und im Ruhrpott.');
 process.exit(0);
}

if(process.argv.includes('--wind')){
 setup(95);
 game.chooseCartridge('fuseRocket');game.fireCharge();game.prepare();game.allowContact();
 const pilot=game.state().player;
 const initialReady=pilot.cartridgeReady.fuseRocket;
 const nearMiss=()=>{
  game.projectile(pilot.x+39,pilot.y,0,0,'#fff',8,{life:.15});
  game.update(.01);
 };
 nearMiss();game.update(.01);
 assert.equal(pilot.slipstreamCount,1,'Ein Geschoss zählt genau einmal');
 nearMiss();
 assert.equal(pilot.slipstreamCount,2);
 game.pauseGame();game.update(4);game.resumeGame();
 nearMiss();
 assert.equal(game.state().score,200);
 assert.equal(pilot.cartridgeReady.fuseRocket,initialReady-1.5);
 assert.ok(pilot.slipstreamFlash>0);
 drawLabels.length=0;game.render();
 assert.ok(drawLabels.includes('WINDSCHATTEN +125'));
  assert.ok(drawLabels.includes('PATRONEN'));
  assert.ok(drawBars.some(bar=>bar.color==='#64abbd'),'Zündrakete lädt im Raster nach');
 nearMiss();advance(2.6);nearMiss();
 assert.equal(pilot.slipstreamCount,1,'Das Kettenfenster läuft ab');
 game.hurt('contact');assert.equal(pilot.slipstreamCount,0);
  game.readyTime(initialReady);drawLabels.length=0;drawBars.length=0;game.render();
 assert.ok(drawBars.some(bar=>bar.color==='#b3f4d1'),'Zündrakete ist bereit');
 for(const [roll,expectItem,tier,value] of [[.29,true,1,1],[.3,false,1,1],[.499,false,1,1],[.5,false,2,2],[.799,false,2,2],[.8,false,3,6],[.949,false,3,6],[.95,false,4,20]]){
  random.random=()=>roll;
  setup(100);game.update(.05);
  const route=game.route();
  assert.ok(route);
  game.pauseGame();const startX=route.gates[0].x;game.update(2);game.resumeGame();
  assert.equal(route.gates[0].x,startX);
  const fly=game.state().player;
  for(const [i,gate] of route.gates.entries()){
   gate.x=fly.x;fly.y=gate.y;game.update(.01);
   assert.equal(route.index,i+1);
   game.render();
  }
  assert.equal(game.route(),null);
  assert.equal(game.state().score,0);
  assert.equal(game.orbs().length,10);
  assert.ok(game.orbs().every(orb=>orb.tier===tier&&orb.value===value));
  assert.equal(Object.keys(game.worn()).length,expectItem?1:0);
  {
   const first=game.orbs()[0];
   fly.x=first.x;fly.y=first.y;
   game.update(.01);
   assert.equal(game.xp(),0,'Während der Explosion sind Orbs gesperrt');
   advance(.4);
   fly.x=first.x;fly.y=first.y;
   game.update(.1);
   assert.equal(game.xp(),0,'Nach dem Flug bleiben Orbs kurz gesperrt');
   assert.equal(game.xp(),0);
   const orbs=game.orbs();
   const center={x:orbs.reduce((sum,orb)=>sum+orb.x,0)/10,y:orbs.reduce((sum,orb)=>sum+orb.y,0)/10};
   assert.ok(orbs.every(orb=>Math.abs(Math.hypot(orb.x-center.x,orb.y-center.y)-128)<1e-8));
   fly.x=orbs[0].x;fly.y=orbs[0].y;
   game.update(.11);
   assert.equal(game.orbs().length,9);
   assert.ok(game.xp()>0,'Beim Anfliegen wird der Orb eingesammelt');
  }
 }
 random.random=Math.random;
 setup(0);game.allowContact();
 const shielded=game.state().player;
 shielded.podCooldown=10;shielded.fieldPower.shield=1;shielded.fieldPower.shieldTime=5;
 const collide=()=>{game.projectile(shielded.x,shielded.y,0,0,'#fff',8,{life:.15});game.update(.01)};
 collide();assert.equal(shielded.fieldPower.shield,0);assert.equal(game.state().hearts,5);
 collide();assert.equal(game.state().hearts,4,'Erster gültiger Treffer nach der letzten Schildladung');
 setup(100);game.update(.05);game.state().player.y=95;advance(8);
 assert.equal(game.route(),null);assert.equal(game.state().hearts,5);assert.equal(game.state().score,0);
 setup(100);game.update(.05);game.startBoss();assert.equal(game.route(),null);
 setup(100);game.setRuhr();game.update(.05);assert.equal(game.route(),null);
 console.log('OK: Windschatten, Nachladeschub, Zeitfenster, Pause, Sternenpost, Boss- und Geheimlevelwechsel.');
 process.exit(0);
}
if(process.argv.includes('--caravan')){
 const ids=game.cartridges().map(c=>c.id);
 assert.equal(new Set(ids).size,10);
 const original=[6.4,4.6,3.6,3.1,2.7,3.8,3.4,2.9,2.4,4.8];
 for(const [index,{id,reload}] of game.cartridges().entries()){
  assert.ok(Math.abs(reload*2.6-original[index])<1e-9,id+' hat halbierte bisherige Nachladezeit');
  setup();game.chooseCartridge(id);
  game.fireCharge();game.fireCharge();
  const fired=()=>[...game.bullets(),...game.beams()].filter(b=>b.cartridge===id);
  assert.equal(fired().length,1,id+' wartet auf Nachladung');
  assert.equal(game.bullets().filter(b=>b.standardShot).length,2);
  game.readyTime(reload-.001);game.fireCharge();assert.equal(fired().length,1);
  game.readyTime(reload);game.fireCharge();
  assert.equal(fired().length,2,id+' lädt nach');
  game.update(.05);game.render();
 }
 for(const [id,check] of [
  ['fuseRocket',(victim,neighbor)=>assert.ok(neighbor.hp<neighbor.max,'Raketentreffer verursacht Flächenschaden')],
  ['iceSpindle',victim=>assert.ok(victim.slowTime>0)],
  ['cinderArc',victim=>assert.ok(victim.burnLife>0)],
  ['sparkBobbin',(victim,neighbor)=>assert.ok(neighbor.hp<neighbor.max,'Funke springt zum Nachbarn')],
  ['pearlPod',()=>assert.equal(game.bullets().filter(b=>b.generation===1).length,4)]
 ]){
  setup();game.chooseCartridge(id);game.fireCharge();
  const shot=game.bullets().find(b=>b.cartridge===id);
  Object.assign(shot,{x:400,y:270,vx:0,vy:0});
  const targets=[400,440].map(x=>Object.assign(game.enemy(0,270),{x,speed:0,hp:50,max:50}));
  game.update(.01);check(...targets);
 }
 setup();
 for(const id of ids)game.chooseCartridge(id);
 for(const id of ids){game.fireCharge();assert.equal((id==='sunLance'?game.beams():game.bullets()).at(-1).cartridge,id)}
 setup(110);
 for(const [kindIndex,kind,shot] of [[0,'weaver','needle'],[1,'diver','football'],[2,'beacon','splitter']]){
  game.spawnsFrom(kindIndex*7);
  const originalRandom=random.random;
  random.random=()=> (kindIndex+.1)/3;
  try{game.spawnRegularEnemy()}finally{random.random=originalRandom}
  const e=game.state().enemies.at(-1);
  assert.equal(e.machine,kind);game.drawEnemy(e);
  game.enemyAttack(e);assert.equal(game.state().shots.at(-1).kind,shot);
 }
 for(const index of [5,6]){
  setup(180,index);game.startBoss();
  const b=game.state().boss;
  assert.equal(b.i,index+2);
  b.challenge.stage=2;
  game.damagePart(b.parts[0],Infinity,b.x,b.y);
  game.damagePart(b.parts[1],Infinity,b.x,b.y);
  game.update(.05);assert.equal(b.encounter.phase,2);
  for(const part of b.parts.filter(p=>p.hp>0))game.damagePart(part,Infinity,b.x,b.y);
  assert.equal(game.state().boss,null);assert.equal(game.mode(),'playing');
  assert.equal(game.gear().at(-1).returning,false);
 }
 console.log('OK: Zehn Karten, Nachladung, Rotation, drei Maschinen und zwei Bossabschlüsse.');
 process.exit(0);
}
for(const [fromBoss,expected] of [[false,9],[true,15]]){
 setup();
 for(let i=0;i<10;i++)game.projectile(900,270,-200,0,'',10,{fromBoss});
 assert.equal(game.state().shots.length,expected);
}
for(const [phase,baseInterval] of [[1,2.5],[2,2.3]]){
 setup(180,1);
 game.startBoss();
 const {boss}=game.state();
 assert.equal(boss.fire,1);
 Object.assign(boss.encounter,{phase,elapsed:Infinity});
 boss.fire=0;
 game.update(.05);
 const {threat}=game.state();
 assert.ok(Math.abs(boss.fire*(1+threat*.12)*1.5*(1+boss.challenge.rank*.035)-baseInterval)<1e-9);
}
testBossAttacks();
for(const [time,scale] of [[0,1],[900,1.4],[2100,3.55]])for(const [index,id,baseHp] of [
 [0,0,90*.35],[1,1,105*.44],[2,2,120*.52],[3,3,135*.75],[4,4,150*.8],
 [5,7,195],[6,8,210],[0,5,104],[0,6,155*.30]
]){
 setup(time,index);
 game.setThreat(3.5);
 if(id===5||id===6){game.setRuhr(id===6?2:1);game.startRuhrBoss()}else game.startBoss();
 const {boss}=game.state();
 assert.equal(boss.i,id);
 const weight=boss.parts.reduce((sum,part)=>sum+(part.weight||1),0);
 const hpPool=baseHp*scale*12.5*.9;
 for(const part of boss.parts){
  const segmentHp=Math.ceil(hpPool*(part.weight||1)/weight)*1.2*2;
  assert.ok(Math.abs(part.hp-segmentHp*(id===5?.6:1))<1e-9);
 }
 assert.equal(boss.hp,boss.parts.reduce((sum,part)=>sum+part.hp,0));
}
console.log('OK: Lebenspunkte aller neun Bosse bei 0, 15 und 35 Hauptspielminuten, unabhängig vom Angriffsdruck.');
if(process.argv.includes('--boss-attacks'))process.exit(0);

setup(67.99);
game.setPatrolDelay(0);
game.update(.02);
const carpet=game.state().enemies.find(unit=>unit.blocker);
assert.ok(carpet&&!carpet.patrol,'Der bisherige Teppich hat bei 1:08 Vorrang');
game.drawEnemy(carpet);
let carpetFired=false;
for(let frame=0;frame<100;frame++){
 game.update(.05);
 carpetFired||=game.state().shots.some(shot=>shot.kind==='needle'&&shot.age===0&&!shot.bonus&&shot.vx<0&&shot.vy===0&&Math.abs(shot.y-carpet.y)===48);
}
assert.ok(carpetFired);
advance(9);
assert.ok(!game.state().enemies.some(unit=>unit.patrol));
advance(1.1);
assert.ok(game.state().enemies.some(unit=>unit.patrol),'Fälliger Auftritt wird nach dem Teppich nachgeholt');

const patrolStarts={lantern:178,bird:435,barge:184};
const patrolMidpoints={lantern:302,bird:291.5,barge:426};
const patrolEnds={lantern:426,bird:148,barge:184};
setup(125);
assert.ok(game.state().blockerPatrolDelay>=95&&game.state().blockerPatrolDelay<=120);
const seenPatrols=new Set();
for(let i=0;i<3;i++){
 game.skipTo(110);
 game.prepare();
 game.setPatrolDelay(.12);
 advance(.1);
 assert.ok(!game.state().enemies.some(unit=>unit.patrol),'Der Cooldown läuft vor dem Auftritt ab');
 game.update(.05);
 const {enemies,blockerPatrolDelay}=game.state();
 const unit=enemies.find(enemy=>enemy.patrol),kind=unit.patrol.sprite;
 assert.ok(blockerPatrolDelay>=65&&blockerPatrolDelay<=95);
 assert.ok(kind==='bird'?unit.x+unit.w/2<0:unit.x-unit.w/2>960,'Einflug beginnt außerhalb des Bilds');
 assert.equal(unit.y,patrolStarts[kind]);
 advance(2.35);
 const middleX=unit.x;
 assert.ok(middleX-unit.w/2>0&&middleX+unit.w/2<960);
 advance(4.3);
 assert.ok(Math.abs(unit.x-middleX)<.01,'Gegner bleibt während des Höhenwechsels auf seiner horizontalen Position');
 assert.ok(Math.abs(unit.y-patrolMidpoints[kind])<.01);
 game.drawEnemy(unit);
 if(kind==='barge'){
  Object.assign(game.state().player,{x:unit.x,y:unit.y});
  game.allowContact();
  game.update(.05);
  assert.equal(game.state().hearts,4,'Treffer durch Kontakt');
  Object.assign(game.state().player,{x:100,y:270,inv:Infinity});
  advance(4.25);
 }else advance(4.3);
 assert.ok(Math.abs(unit.y-patrolEnds[kind])<.01);
 assert.equal(game.state().shots.length,0,'Die isolierte Blockerpatrouille feuert keine Geschosse');
 advance(1.95);
 assert.ok(kind==='bird'?unit.x+unit.w/2<0:unit.x-unit.w/2>960,'Ausflug endet außerhalb des Bilds');
 advance(.1);
 assert.ok(!game.state().enemies.includes(unit));
 seenPatrols.add(kind);
}
assert.deepEqual([...seenPatrols].sort(),['barge','bird','lantern']);
game.skipTo(125);
game.setPatrolDelay(0);
advance(3);
const target=game.state().enemies.find(unit=>unit.patrol);
game.damageEnemy(target,1,target.x,target.y);
assert.ok(target.hp<target.max&&target.hp>0);
game.drawEnemy(target);
game.damageEnemy(target,target.hp,target.x,target.y);
advance(.05);
assert.ok(!game.state().enemies.includes(target));
setup(152);
game.setPatrolDelay(0);
game.update(.05);
assert.ok(!game.state().enemies.some(unit=>unit.patrol),'Vor einem Teppich bleibt die Zone frei');
setup(299);
game.setPatrolDelay(0);
advance(2);
assert.ok(game.state().boss);
assert.ok(!game.state().enemies.some(unit=>unit.blocker));
setup(126);
game.setRuhr();
game.setPatrolDelay(0);
advance(1);
assert.ok(!game.state().enemies.some(unit=>unit.blocker));
assert.equal(game.state().blockerPatrolDelay,0);
console.log('OK: Teppich und drei Blocker mit Ausweichrouten, Kontakt, Cooldown und Abflug.');

function testBazaarEncounters(){
 function holdFirstWave(){
  setup(240);
  for(let i=0;i<222;i++){
   game.update(.05);
   const {enemies,player}=game.state();
   for(const enemy of enemies){
    if(enemy.bazaarWave===player.bazaarWaves[0])enemy.speed=0;
   }
  }
 }

 holdFirstWave();
 const firstWave = game.state().player.bazaarWaves[0];
 const members = game.state().enemies.filter(enemy => enemy.bazaarWave === firstWave);
 assert.equal(members.length, 6, 'Erste Basarwelle erreicht ihre volle Besetzung');
 assert.equal(firstWave.spawned, members.length);
 for (const member of members.slice(0, -1)) game.damageEnemy(member, member.hp, member.x, member.y);
 assert.equal(firstWave.awarded, false);
 const last = members.at(-1), before = game.state();
 const defeatPoints = Math.round((100 + last.i * 35) * (last.elite ? 1.5 : 1) * (1 + Math.min(2, (before.combo + 1) * .04)));
 game.damageEnemy(last, last.hp, last.x, last.y);
 assert.equal(game.state().score, before.score + defeatPoints + 250);
 assert.match(game.state().noticeText, /\+250/);
 advance(.5);
 assert.equal(game.state().score, before.score + defeatPoints + 250);

 holdFirstWave();
 const missed = game.state().player.bazaarWaves[0];
 const escapees = game.state().enemies.filter(enemy => enemy.bazaarWave === missed);
 escapees[0].x = -200;
 game.update(.05);
 assert.ok(!game.state().enemies.includes(escapees[0]));
 for (const enemy of escapees.slice(1)) game.damageEnemy(enemy, enemy.hp, enemy.x, enemy.y);
 assert.equal(missed.awarded, false, 'Entkommener Gegner verhindert Wellenbonus');

 setup(719.95, 2);
 game.setSpawn(0);
 const types = new Set();
 for (let i = 0; i < 450; i++) {
  game.update(.05);
  for (const enemy of game.state().enemies) types.add(enemy.i);
 }
 assert.deepEqual([...types].sort(), [3, 4, 6]);
 const mixed = game.state().enemies.filter(enemy => enemy.fireAlongLane);
 assert.ok(mixed.some(enemy => enemy.y < 180));
 assert.ok(mixed.some(enemy => enemy.y > 380));
 game.skipTo(747.99, 2);
 game.update(.02);
 assert.ok(game.state().enemies.some(enemy => !enemy.fireAlongLane && enemy.x > 980), 'Zufallsspawn kehrt zurück');
 console.log('OK: Basarbonus, entkommene Gegner und spätere Rollenwelle.');
}
testBazaarEncounters();

function secondPhase(index) {
 setup(655);
 if (index === 6) {
  game.setRuhr();
  game.startRuhrBoss();
 } else {
  game.skipTo(655, index);
  game.startBoss();
 }
 const boss = game.state().boss;
 boss.hp = boss.max / 2;
 advance(4.65);
 assert.equal(boss.encounter.phase, 2);
 assert.equal(boss.encounter.cue, null);
 boss.fire = 0;
 game.update(.05);
 boss.fire = Infinity;
 return boss;
}

secondPhase(1);
let shots = game.state().shots.filter(shot => shot.kind === 'sickle');
assert.equal(shots.length, 1);
advance(.2);
assert.equal(game.state().shots.filter(shot => shot.kind === 'sickle').length, 1);
advance(.1);
shots = game.state().shots.filter(shot => shot.kind === 'sickle');
assert.equal(shots.length, 2);
assert.equal(shots[0].curve, -shots[1].curve, 'Versetzte Sichel biegt in Gegenrichtung');

secondPhase(6);
const baseMortars = () => game.state().shots.filter(shot => shot.kind === 'mortar' && !shot.bonus);
assert.equal(baseMortars().length, 2);
advance(.3);
assert.equal(baseMortars().length, 2);
advance(.15);
assert.equal(baseMortars().length, 4);
for (let i = 0; i < 45; i++) {
 for (const shot of baseMortars()) {
  assert.ok(shot.y + shot.h / 2 < 245 || shot.y - shot.h / 2 > 295, 'Mörser lassen mittleres Höhenband frei');
 }
 game.update(.05);
}
console.log('OK: Basarbonus, spätere Rollenwelle und versetzte Boss-Salven.');

function rareSequence(seed, count, checkAttacks=false) {
 vm.runInContext(`globalThis.originalRandom=Math.random; Math.random=(()=>{let rareSeed=${seed};
 return ()=>{rareSeed=(rareSeed*1664525+1013904223)>>>0;return rareSeed/2**32;};})();`, sandbox);
 try {
  setup();
  const firstAt=game.state().nextRareEnemy;
  assert.ok(firstAt>=120&&firstAt<=145);
  game.skipTo(firstAt-.01);
  game.spawnRegularEnemy();
  assert.equal(game.state().enemies.at(-1).rareEnemy,undefined);
  const order=[],patterns=new Set();
  for(let i=0;i<count;i++){
   const at=game.state().nextRareEnemy;
   game.skipTo(at);
   const before=game.state().enemies.length;
   game.spawnRegularEnemy();
   const {enemies,shots,nextRareEnemy}=game.state();
   assert.equal(enemies.length,before+1,'Sondergegner belegt einen regulären Spawnplatz');
   const unit=enemies.at(-1);
   assert.ok(unit.rareEnemy);
   assert.ok(nextRareEnemy-at>=120&&nextRareEnemy-at<=145);
   order.push(unit.rareEnemy.name);
   game.spawnRegularEnemy();
   assert.equal(enemies.at(-1).rareEnemy,undefined,'Cooldown verhindert einen weiteren Sondergegner');
   if(checkAttacks&&i<10){
    game.drawEnemy(unit);
    const start=shots.length;
    game.setShotBudget(4);
    game.enemyAttack(unit);
    const volley=shots.slice(start).filter(shot=>!shot.bonus);
    assert.ok(volley.length>0&&volley.length<=3);
    assert.ok(volley.every(shot=>Number.isFinite(shot.vx)&&Number.isFinite(shot.vy)));
    patterns.add(JSON.stringify(volley.map(shot=>[shot.kind,shot.x-unit.x,shot.y-unit.y,shot.vx,shot.vy,shot.curve])));
   }
  }
  if(checkAttacks)assert.equal(patterns.size,10);
  return order;
 } finally {
  vm.runInContext('Math.random=originalRandom',sandbox);
 }
}
const rareOrder=rareSequence(123,11,true);
assert.equal(new Set(rareOrder.slice(0,10)).size,10);
assert.ok(rareOrder.slice(0,10).includes(rareOrder[10]));
assert.notDeepEqual(rareOrder.slice(0,10),rareSequence(765,10));
console.log('OK: Zehn seltene Gegner, Cooldown, Wiederkehr, Angriffe und Sprite-Zeichenpfade.');

setup(180);
game.setSpawn(0);
game.update(.05);
const enteringRare=game.state().enemies.find(unit=>unit.rareEnemy);
assert.ok(enteringRare&&enteringRare.x-enteringRare.w/2>=960);
enteringRare.fire=.3;
game.update(.05);
assert.ok(enteringRare.aimTarget,'Angriff wird vor dem Schuss angekündigt');
assert.ok(Number.isFinite(enteringRare.y),'Höhe bleibt ab dem ersten Bewegungsschritt endlich');
enteringRare.rareEnemy={...enteringRare.rareEnemy,attack:'pulse'};
assert.equal(game.state().shots.some(shot=>shot.kind==='pulse'),false);
game.setShotBudget(4);
advance(.3);
assert.ok(game.state().shots.some(shot=>shot.kind==='pulse'));
game.drawEnemy(enteringRare);
setup(300);
game.setSpawn(0);
game.update(.05);
assert.ok(game.state().boss);
assert.equal(game.state().enemies.some(unit=>unit.rareEnemy),false);

function assertFanBallBounces(ball){
 assert.equal(ball.bounces,5);
 assert.equal(ball.life,Infinity);
 for(const [axis,edge,velocity] of [
  ['x',ball.w/2,-200],['x',960-ball.w/2,200],
  ['y',62+ball.h/2,-200],['y',540-ball.h/2,200],['x',ball.w/2,-200]
 ]){
  ball.x=480;ball.y=270;ball.vx=0;ball.vy=0;
  ball[axis]=edge;
  ball['v'+axis]=velocity;
  const remaining=ball.bounces-1;
  game.moveHostileShot(ball,.01);
  assert.equal(ball[axis],edge-velocity*.01);
  assert.equal(ball['v'+axis],-velocity);
  assert.equal(ball.bounces,remaining);
  assert.equal(ball.life,remaining?Infinity:0);
 }
}
function testBossAttacks(){
const cases=[
 [0,['needle','strike'],['Teppichwand','Seidenzange']],
 [1,['sickle','needle'],['Dampfdüsen','Kesseldruck']],
 [2,['splitter','mortar'],['Sucuk-Scheiben','Spießregen']],
 [3,['mine','sickle'],['Gewürzspirale','Minengirlande']],
 [4,['pulse','splitter'],['Karawanenkreuz','Basartor']],
 [5,['needle','splitter','football'],['Doppelpass','Freistoß']],
 [6,['mortar','sickle'],['Schlackenregen','Glutfront']],
 [7,['needle','splitter'],['Spektralgitter','Brennpunkt']],
 [8,['mine','mortar'],['Schleusentor','Kielwasser']]
];
for(const [index,pattern,specials] of cases){
 setup(180,index>=7?index-2:index);
 if(index<5||index>=7)game.startBoss(index===0);
 else {game.setRuhr(index-4);game.startRuhrBoss();}
 const boss=game.state().boss;
 boss.challenge.nextCast=Infinity;
 if(index===0){assert.ok(boss.x>960,'Großwesir fliegt sichtbar von rechts ein');advance(1)}
 game.state().player.podCooldown=Infinity;
 for(const expected of [...pattern,...specials]){
  if(boss.strike)advance(1.8);
  const before=new Set(game.state().shots);
  boss.fire=0;
  game.update(.05);
  const newShots=game.state().shots.filter(shot=>!before.has(shot));
  if(expected==='strike'){
   assert.ok(boss.strike&&boss.strike.warning>0);
   assert.equal(newShots.length,0,'Vorstoß beginnt mit einer Warnung');
  }else if(specials.includes(expected)){
   assert.equal(boss.special?.name,expected);
   assert.equal(newShots.length,0,expected+' beginnt ohne Trefferfläche');
   const attack=boss.special;
   drawLabels.length=0;
   game.render();
   assert.ok(!drawLabels.includes(expected.toUpperCase()),expected+' bleibt ohne Schriftzug');
   game.state().player.y=505;
   advance(.35);
   assert.equal(boss.special,attack);
   assert.ok(!game.state().shots.some(shot=>shot.bossSpecial===expected));
   for(let index=0;index<attack.waves.length;index++){
    const existing=new Set(game.state().shots);
    advance(attack.wait+.04);
    const emitted=game.state().shots.filter(shot=>!existing.has(shot)&&shot.bossSpecial===expected&&!shot.bonus);
    assert.equal(emitted.length,attack.waves[index].length,expected+' feuert die angekündigte Welle');
    assert.deepEqual(Array.from(emitted,shot=>shot.kind),Array.from(attack.waves[index],shot=>shot[4]));
    assert.ok(emitted.every(shot=>[shot.x,shot.y,shot.vx,shot.vy].every(Number.isFinite)));
    for(const ball of emitted.filter(shot=>shot.kind==='football'))assertFanBallBounces({...ball});
   }
   assert.equal(boss.special,null);
  }else{
   assert.ok(newShots.length>0);
   assert.ok(newShots.every(shot=>shot.kind===expected),'Boss '+index+' feuert '+expected);
   if(expected==='football'){
    const ball=newShots[0];
    assertFanBallBounces({...ball});
    vm.runInContext('PfertArt',sandbox).hostile(canvas,ball);
   }
  }
 }
}
console.log('OK: Neun Boss-Angriffsfolgen mit 18 angekündigten Sonderangriffen und Fußball-Abprallern.');
}

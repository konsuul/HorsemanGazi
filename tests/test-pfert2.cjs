'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const base=fs.readFileSync(__dirname+'/test-game.cjs','utf8');
const harness=base.slice(0,base.indexOf('for(let i=0;i<17;i++)')).replace('reset,update,render,',
 'reset,update,render,fireSpecial,skipGolden:()=>secondAppeared=true,passages,beginPassage,passageTarget,lockColumn,current:()=>passage,updateBossChallenge,styles,');
const game=new Function('require','__dirname',harness+';return a')(require,__dirname);
for(const [id,style] of game.styles.entries()){
 if(!style)continue;
 for(const special of [false,true]){
  game.reset();const {player}=game.get();
  player.weapon=id;player.effects[id]=18;
  game.fireCharge(special);game.render();
 }
}
for(const spec of game.passages){
 game.reset();const {player,hearts}=game.get();
 player.weapon=1;player.effects[1]=7;
 game.setFirstSeen(true);game.skipGolden();game.setTime(spec.at-.01);game.setNextBoss(spec.at+50);
 game.update(.02);game.update(.02);
 assert.equal(game.current()?.title,spec.title);
 const time=game.get().t;
 for(let i=0;game.current()&&i<900;i++){
  const p=game.current();
  if(p.wine){
   player.y=game.passageTarget({...p,age:p.age+1});
   if(p.barrels.some(b=>Math.abs(b.x-player.x)<65&&Math.abs(b.y-player.y)<60))player.y+=100;
  }else{
   const col=game.lockColumn(p,player.x);player.y=(col.top+col.bottom)/2;
  }
  game.update(.05);
  if(i%20===0)game.render();
 }
 assert.equal(game.current(),null);
 assert.equal(game.get().hearts,hearts,spec.title);
 assert.equal(game.get().t,time);
 assert.equal(player.weapon,1);
 assert.ok(Math.abs(player.effects[1]-6.98)<.001);
 if(spec.wine)assert.ok(game.get().xp>0);
}
game.reset();game.beginPassage(game.passages[2]);game.current().age=0;
game.fireSpecial();game.fireSpecial();assert.equal(game.current().bolts.length,1);
assert.ok(game.current().bolts[0].charged);
game.reset();game.beginPassage(game.passages[0]);
for(let i=0;i<470&&game.current();i++)game.update(.05);
assert.equal(game.get().hearts,4);
for(let index=0;index<7;index++){
 game.reset();for(let i=0;i<=index;i++)game.startBoss();
 const {boss,player}=game.get();player.inv=100;
 boss.x=740;
 for(const portion of [.72,.34,.15]){
  for(const part of boss.parts)game.damagePart(part,Infinity,0,0);
  assert.ok(Math.abs(boss.hp/boss.max-portion)<1e-6);
  game.updateBossChallenge(boss,.05);game.render();
  if(portion===.15)assert.ok(boss.challenge.cast.final);
  for(let i=0;i<300&&boss.challenge.cast;i++)game.updateBossChallenge(boss,.05);
 }
 assert.equal(boss.challenge.finalComplete,true);
}
console.log('OK: 30 Angriffe, vier Pflichtpassagen, Zeitstopp, Fehlschlag und sieben Bossfinale.');

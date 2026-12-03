'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=file=>fs.readFileSync(path.join(__dirname,'../Pfert',file),'utf8');
const noop=()=>{};
const paint=canvas=>({canvas,fillRect:noop,save:noop,restore:noop,translate:noop,scale:noop,drawImage:noop});
const element=id=>({id,scrollTop:0,textContent:'',classList:{add:noop,remove:noop},
 addEventListener(name,fn){this[name==='focus'?'onfocus':name]=fn},
 focus(){focused=this.id;this.onfocus?.()},
 getContext(){return paint(this)}
});
let focused,markup='',controls=new Map(),now=1000,currentPad=null;
const events={};
const motion={matches:false};
const overlay=element('overlay');
overlay.querySelectorAll=selector=>selector==='button:not([disabled])'?[...controls.values()].filter(e=>e.button&&!e.disabled):[];
Object.defineProperty(overlay,'innerHTML',{
 get:()=>markup,
 set(html){
  markup=html;
  controls=new Map(Array.from(html.matchAll(/<(button|canvas|section|span)\b([^>]*?)\bid="([^"]+)"([^>]*)>/g),m=>{
   const [,tag,before,id,after]=m,e=element(id);
   e.button=tag==='button';
   e.disabled=/\sdisabled\b/.test(before+after);
   return [id,e];
  }));
  for(const e of controls.values()){
   if(e.id==='ranch-yard'){
    e.width=400;e.height=214;
    e.getBoundingClientRect=()=>({left:22,top:40,width:800,height:428});
   }
   if(e.id==='ranch-animal-detail')e.querySelector=()=>[...controls.values()].find(control=>
    control.button&&!control.disabled&&/^ranch-(?:train|job-|skill-)/.test(control.id));
  }
 }
});
overlay.innerHTML='<button id="start"></button><button id="ranch"></button><button id="talents"></button>';
const game=element('game'),stored=new Map();
const localStorage={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)};
const world=vm.createContext({
 document:{getElementById:id=>id==='game'?game:id==='overlay'?overlay:controls.get(id),
  createElement:()=>element(),addEventListener:noop},
 window:{localStorage,matchMedia:()=>motion,addEventListener:(name,fn)=>events[name]=fn},
 navigator:{getGamepads:()=>currentPad?[currentPad]:[]},
 Date:class extends Date{static now(){return now}},requestAnimationFrame:noop
});
for(const file of ['art.js','ranch.js','ranch-art.js','ranch-yard.js'])vm.runInContext(source(file),world);
const gameSource=source('game.js');
const instrumented=gameSource.replace(/\}\)\(\);\s*$/,`
 globalThis.gameTest={drawRanchYard,pollGamepad,actors:()=>ranchYardActors,data:()=>ranchData,
  startRun,goToStartMenu,updateRanchClock,updateEggFind,update,drop:()=>ranchDrop,
  spawnRareEnemy,death,collected:()=>ranchCollectedEgg,
  setDraw:(draw,hidden=false)=>{ranchCarrierDraw=draw;secret=hidden},
  setState:value=>{state=value},enterPrecision:()=>{precisionQueued=true;return startQueuedPrecisionFlight(0)},
  setScore:value=>score=value,setImmortal:value=>player.immortal=value,
  catchEgg:()=>{ranchDrop.x=player.x;ranchDrop.y=player.y}};})();
`);
vm.runInContext(instrumented,world);
const {gameTest}=world,R=vm.runInContext('PfertRanch',world),yard=vm.runInContext('PfertRanchYard',world);
const html=source('index.html');
assert.match(html,/ranch-art\.js[\s\S]*ranch-yard\.js[\s\S]*game\.js/);
const open=()=>controls.get('ranch').click();
open();
assert.match(markup,/id="ranch-yard"/);
assert.match(markup,/Noch keine Pfohlen/);
assert.equal(gameTest.actors().length,0);
assert.equal(focused,'ranch-close');
controls.get('ranch-close').click();

const save=R.load(localStorage).data;
const egg=R.collect(save,{tier:'otto',palette:2,pattern:3});
R.advance(save,R.flightGoal,R.pointGoal);
for(let i=0;i<R.hatchClicks;i++)assert.equal(R.crackEgg(save,egg.id),true);
const foal=save.foals[0];
const incubating=R.collect(save,{tier:'pleb',palette:1,pattern:2});
save.cheese=4;
assert.equal(R.save(localStorage,save),true);
open();
const actor=id=>gameTest.actors().find(a=>a.item.id===id);
const clickActor=id=>{
 const {x,y,lift}=actor(id);
 controls.get('ranch-yard').click({clientX:22+x*2,clientY:40+(y-lift-8)*2});
};
const initial=actor(foal.id);
gameTest.drawRanchYard(.24);
assert.notEqual(actor(foal.id).x,initial.x,'Pfohlen bewegt sich');
assert.ok(Array.from({length:48},(_,i)=>yard.draw(paint({}),save,i/8,false).actors)
 .some(actors=>actors.some(a=>a.item.id===incubating.id&&a.lift>0)),'Ei hüpft in seinem Brutplatz');
assert.equal(yard.hit([initial,{...initial,item:incubating}],initial.x,initial.y-8).item.id,incubating.id);
assert.equal(yard.hit([initial],2,2),undefined);
assert.equal(controls.get('ranch-weather').textContent,'Sonnig');
const before=stored.get(R.key);
gameTest.drawRanchYard(30);
assert.equal(controls.get('ranch-weather').textContent,'Regenschauer');
motion.matches=true;
gameTest.drawRanchYard(0);
const still=actor(foal.id);
gameTest.drawRanchYard(1);
assert.deepEqual(actor(foal.id),still);
assert.equal(still.lift,0);
gameTest.drawRanchYard(17);
assert.equal(controls.get('ranch-weather').textContent,'Sonnig');
assert.equal(stored.get(R.key),before,'Hofbewegung und Wetter schreiben den Spielstand nicht');
assert.equal(gameTest.data().active,save.active,'Hofzeit beeinflusst die Brutzeit nicht');

clickActor(incubating.id);
assert.match(markup,/Rauchblau · Raute/);
assert.match(markup,/Flugzeit · noch 20:00/);
assert.match(markup,/Punkte · noch 5\.000\.000/);
assert.equal(R.load(localStorage).data.eggs[0].clicks,0);
assert.equal(focused,'ranch-animal-detail');
events.keydown({code:'ArrowDown',preventDefault:noop});
assert.equal(focused,'ranch-foal-'+foal.id,'Der nächste aktive Eintrag ist das Pfohlen');
currentPad={id:'Xbox',mapping:'standard',axes:[],buttons:[]};
gameTest.pollGamepad(now++);
currentPad.buttons[0]={pressed:true};
gameTest.pollGamepad(now++);
assert.match(markup,/Pfohlen 1 · Stufe 1/);
assert.equal(focused,'ranch-train');
currentPad.buttons=[];
gameTest.pollGamepad(now++);
clickActor(foal.id);
assert.match(markup,/Pfohlen 1 · Stufe 1/);
controls.get('ranch-train').click();
assert.match(markup,/Pfohlen 1 · Stufe 2/);
assert.equal(R.load(localStorage).data.cheese,2);
assert.doesNotMatch(markup,/Weinberg|Dorfmarkt|Selbst fliegen|aussenden/);
const swordPixels=(time,still)=>{
 const pixels=[];
 const ctx={...paint({}),fillRect(x,y){
  if(this.fillStyle==='#e3eef4')pixels.push([x,y]);
 }};
 const scene=yard.draw(ctx,gameTest.data(),time,still,foal.id);
 const foalActor=scene.actors.find(a=>a.item.id===foal.id);
 return {pixels,foalActor};
};
assert.equal(swordPixels(0,true).pixels.length,0,'Die Detailauswahl allein zeichnet kein Schwert');
controls.get('ranch-join-formation').click();
assert.deepEqual(Array.from(R.load(localStorage).data.selectedFoals),[foal.id]);
for(const [time,still] of [[0,true],[.24,false],[30,false]]){
 const {pixels,foalActor:{x,y,lift,facing}}=swordPixels(time,still);
 assert.ok(pixels.some(([px,py])=>px===x+facing*12+4&&py===y-lift-35),
  'Die Schwertspitze folgt dem eingeplanten Pfohlen auch bei Regen');
}
controls.get('ranch-join-formation').click();
assert.equal(swordPixels(0,true).pixels.length,0,'Nach dem Abwählen verschwindet das Schwert');
events.keydown({code:'Escape'});
assert.ok(controls.has('ranch'),'Escape kehrt aus dem Hof zurück');

const samples=[.995,.27,.79];
assert.deepEqual({...R.rollEgg(()=>samples.shift())},{tier:'hengst',palette:1,pattern:3});

gameTest.startRun('regular');
gameTest.setDraw(1,true);
assert.equal(gameTest.spawnRareEnemy(270).ranchEgg,undefined);
gameTest.setDraw(1);
gameTest.updateRanchClock(899);
assert.equal(gameTest.spawnRareEnemy(270).ranchEgg,undefined);
const carrier=gameTest.spawnRareEnemy(270);
assert.ok(carrier.ranchEgg);
assert.equal(gameTest.drop(),null);
carrier.x=530;carrier.y=270;
const art=vm.runInContext('PfertRanchArt',world);
const glow=[];
art.carrierGlow({...paint({}),fillRect(x,y,w,h){glow.push({x,y,w,h})}},carrier);
assert.equal(Math.min(...glow.map(rect=>rect.x)),485);
assert.equal(Math.max(...glow.map(rect=>rect.x+rect.w)),576);
assert.equal(Math.min(...glow.map(rect=>rect.y)),228);
assert.equal(Math.max(...glow.map(rect=>rect.y+rect.h)),313);
gameTest.death(carrier);
assert.deepEqual([gameTest.drop().x,gameTest.drop().y],[530,270]);
for(let i=0;i<60;i++)gameTest.updateEggFind();
assert.deepEqual([gameTest.drop().x,gameTest.drop().y],[530,270]);
assert.equal(gameTest.collected(),null);
gameTest.setScore(2_000_000);
gameTest.catchEgg();
gameTest.updateEggFind(0);
const firstRun=R.load(localStorage).data;
const found=firstRun.eggs[1];
assert.equal(found.points,0,'Punkte vor dem Aufsammeln zählen nur für schon vorhandene Eier');
assert.equal(found.flight,0);
assert.equal(firstRun.eggs[0].points,2_000_000);
assert.equal(gameTest.collected().palette,found.palette);
const badge=[];
art.collectedBadge({...paint({}),fillRect(x,y,w,h){badge.push({x,y,w,h})}},found);
assert.ok(badge.some(rect=>rect.x===316&&rect.y===17));
assert.equal(gameTest.spawnRareEnemy(270).ranchEgg,undefined);
gameTest.updateRanchClock(401);
gameTest.updateEggFind(0);
assert.equal(gameTest.drop(),null,'Auch nach dem Einsammeln erscheint kein zweites Ei im Run');

gameTest.startRun('regular');
assert.equal(gameTest.collected(),null);
gameTest.setDraw(0);
gameTest.updateRanchClock(900);
assert.equal(gameTest.spawnRareEnemy(270).ranchEgg,undefined,'Ab Minute 15 kommt kein neuer Träger');
assert.equal(R.load(localStorage).data.eggs.length,2);
assert.ok(R.isReady({...found,flight:R.flightGoal,points:R.pointGoal}));
assert.ok(!R.isReady({...found,flight:R.flightGoal,points:R.pointGoal-1}));
assert.ok(!R.isReady({...found,flight:R.flightGoal-1,points:R.pointGoal}));

gameTest.startRun('regular');
const beforeFlight=R.load(localStorage).data.active;
gameTest.update(.25);
assert.equal(gameTest.enterPrecision(),true);
gameTest.update(.25);
gameTest.setState('paused');
gameTest.update(60);
events.pagehide();
assert.equal(R.load(localStorage).data.active,beforeFlight+.5,'Haupt- und Präzisionsflug zählen, Pause zählt nicht');

gameTest.startRun('debug');
gameTest.setDraw(0);
assert.equal(gameTest.spawnRareEnemy(270).ranchEgg,undefined);
gameTest.startRun('regular');
gameTest.setImmortal(true);
gameTest.setDraw(0);
assert.equal(gameTest.spawnRareEnemy(270).ranchEgg,undefined);

gameTest.startRun('regular');
gameTest.setScore(R.pointGoal);
gameTest.updateRanchClock(3);
const sameTime=R.load(localStorage).data;
events.pagehide();events.pagehide();
const ready=R.load(localStorage).data;
assert.equal(ready.active,sameTime.active+3,'Seitenwechsel speichert genau einmal');
assert.ok(R.isReady(ready.eggs[0]));
assert.ok(R.isReady(ready.eggs[1]));
assert.equal(ready.foals.length,1,'Erfüllte Ziele lösen kein automatisches Schlüpfen aus');
gameTest.goToStartMenu();
open();
assert.match(markup,/Schlupfbereit · 0 \/ 3 Klicks/);
let strokes=[];
const trace={...paint({}),fillRect(x,y,w,h){if(this.fillStyle==='#49344f'||this.fillStyle==='#fff1b4')strokes.push([x,y,w,h])}};
yard.draw(trace,ready,0,false,0);
const crackFrame=strokes;
strokes=[];
yard.draw(trace,ready,1,false,0);
assert.ok(strokes.length>0);
assert.notDeepEqual(strokes,crackFrame,'Wiederkehrende Riss-Effektphasen ändern das Pixelbild');
clickActor(found.id);
assert.equal(R.load(localStorage).data.eggs[1].clicks,1);
events.keydown({code:'Escape'});
open();
controls.get('ranch-egg-'+found.id).click();
assert.match(markup,/Schlupfbereit · 2 \/ 3 Klicks/);
clickActor(found.id);
assert.equal(actor(found.id).hatched,true);
assert.match(markup,/ist geschlüpft/);
const savedFoal=R.load(localStorage).data.foals.find(item=>item.id===found.id);
assert.equal(savedFoal.variantId,found.variantId);
assert.equal(savedFoal.tier,found.tier);
assert.ok(!R.load(localStorage).data.eggs.some(item=>item.id===found.id));

for(const version of [1,2]){
 const legacy={version,format:'pfert-ranch',active:150,cheese:2,wine:4,mastered:['market','market'],
  mission:{route:'vineyard',packed:true},eggs:[{id:9,tier:'pleb',palette:2,pattern:3,hatchAt:360}],
  foals:[{id:8,tier:'otto',hatchedAt:120}],care:{8:{xp:10,career:'vault'}}};
 const migrationMap=new Map([[R.key,JSON.stringify(legacy)]]);
 const storage={getItem:key=>migrationMap.get(key),setItem:(key,value)=>migrationMap.set(key,value)};
 const result=R.load(storage);
 assert.equal(result.data.eggs[0].flight,90);
 assert.equal(result.data.eggs[0].points,0);
 assert.equal(result.data.eggs[0].variantId,11);
 assert.equal(result.data.care[8].career,'vault');
 assert.equal(result.data.missionFame,10);
 assert.equal(result.data.wine,4);
 assert.equal(result.data.cheese,3);
 assert.ok(R.save(storage,result.data));
 assert.equal(R.load(storage).data.cheese,3,'Proviant wird nur einmal erstattet');
}

const herd={...save,foals:Array.from({length:128},(_,i)=>({...foal,id:i+1})),eggs:[]};
const herdActors=yard.draw(paint({}),herd,0,true).actors;
assert.equal(herdActors.length,128);
assert.equal(new Set(herdActors.map(({x,y})=>x+':'+y)).size,128);
console.log('Pferderanch: Eierfund, Persistenz, alte Spielstände, Brutbalken, Riss-Effekt, Schlupf und Bedienung geprüft.');

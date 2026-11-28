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
 globalThis.gameTest={drawRanchYard,pollGamepad,actors:()=>ranchYardActors,data:()=>ranchData};})();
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
R.advance(save,egg.hatchAt);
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
assert.match(markup,/Rauchblau · Raute · Schlüpft in 05:00/);
assert.equal(focused,'ranch-animal-detail');
events.keydown({code:'ArrowDown',preventDefault:noop});
assert.equal(focused,'ranch-foal-'+foal.id);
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
controls.get('ranch-send-vineyard').click();
assert.equal(actor(foal.id),undefined);
assert.match(markup,/Auf Ausfahrt/);
assert.equal(R.load(localStorage).data.mission.foal,foal.id);
now+=46000;
controls.get('ranch-claim').click();
assert.equal(actor(foal.id).item.palette,2);
assert.equal(R.load(localStorage).data.wine,4);
events.keydown({code:'Escape'});
assert.ok(controls.has('ranch'),'Escape kehrt aus dem Hof zurück');

const herd={...save,foals:Array.from({length:128},(_,i)=>({...foal,id:i+1})),eggs:[]};
const herdActors=yard.draw(paint({}),herd,0,true).actors;
assert.equal(herdActors.length,128);
assert.equal(new Set(herdActors.map(({x,y})=>x+':'+y)).size,128);
console.log('Pferderanch: Bestand, Hofanimation, Wetter, Tierauswahl und Ausfahrt geprüft.');

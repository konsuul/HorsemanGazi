'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const PfertMeta=require('../Pfert/meta.js');
const noop=()=>{};
const makeContext=()=>{
 const calls=[];
 const context=new Proxy({
  calls,createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
  fillText:(...args)=>calls.push(['text',...args]),
  fillRect:(...args)=>calls.push(['box',context.fillStyle,...args]),
  arc:(...args)=>calls.push(['arc',...args]),
  stroke:()=>calls.push(['stroke',context.strokeStyle])
 },{get:(object,key)=>object[key]??noop});
 return context;
};
const elements={},events={},context=makeContext();
const makeElement=()=>({classList:{add:noop,remove:noop},innerHTML:'',addEventListener:noop,appendChild:noop,getContext:()=>context});
let pad=null;
const motion={matches:false};
const sandbox={
 PfertMeta,navigator:{getGamepads:()=>pad?[pad]:[]},requestAnimationFrame:noop,
 document:{getElementById:id=>elements[id]||=makeElement(),addEventListener:noop,createElement:makeElement},
 window:{matchMedia:()=>motion,addEventListener:(event,listener)=>events[event]=listener,localStorage:{getItem:()=>null,setItem:noop}}
};
vm.createContext(sandbox);
const read=file=>fs.readFileSync(path.join(__dirname,'../Pfert',file),'utf8');
vm.runInContext(read('art.js'),sandbox);
vm.runInContext(read('game.js').replace('})();',`globalThis.check={
 art:PfertArt,reset,update,render,pollGamepad,enemy,fireSpecial,drawFieldPickup,
 setRunTime:value=>runTime=value,
 state:()=>({hearts,player,enemies,shots,bullets,beams}),setMeta:value=>metaData=value,
 wine:()=>wineStatus(activeWeapon())
};})();`),sandbox);
const a=sandbox.check;

{
 const zone={x:400,y:220,w:120,h:60};
 const safe={x:280,y:340,w:96,h:128};
 const waves=[{element:'fire',duration:.88,zones:[zone]},{safe}];
 const cast={waves,index:0,elapsed:.6,warning:1,active:false};
 for(const reduced of [false,true]){
  for(const active of [false,true]){
   const ctx=makeContext(),rects=[],previews=[];
   ctx.rect=(...args)=>rects.push(args);
   ctx.strokeRect=(...args)=>previews.push(args);
   a.art.bossHazards(ctx,{...cast,active},reduced,true);
   assert.deepEqual(rects,[[0,62,960,478],[340,190,120,60]],'Zeichnung folgt in allen Zuständen der Trefferfläche');
   assert.deepEqual(previews,[[237,281,86,118]],'das nächste sichere Feld hat einen eigenen Umriss');
   assert.ok(ctx.calls.some(call=>call[0]==='stroke'&&call[1]==='#ff9b60'));
  }
 }
}

{
 const pilot={x:170,y:260,effects:[],inv:1.75};
 const regular=makeContext(),quiet=makeContext();
 let regularSprites=0,quietSprites=0;
 regular.drawImage=()=>regularSprites++;
 quiet.drawImage=()=>quietSprites++;
 a.art.horse(regular,pilot,0,1.5);
 a.art.horse(quiet,pilot,0,1.5,true);
 assert.equal(regularSprites,0,'der normale Trefferblitz behält seine Blinkphase');
 assert.ok(quietSprites>0,'Pfert bleibt während derselben Blinkphase bei reduzierter Bewegung sichtbar');
 assert.ok(quiet.calls.some(call=>call[0]==='stroke'&&call[1]==='#c8eeff'));
 pilot.inv=0;
 quiet.calls.length=0;
 a.art.horse(quiet,pilot,0,1.5,true);
 assert.ok(!quiet.calls.some(call=>call[0]==='stroke'&&call[1]==='#c8eeff'),'Kontur endet mit dem Schutz');
}

const pickupSprites=[];
context.drawImage=(sprite)=>pickupSprites.push(sprite);
for(const i of ['rockets','shield','sweeper']){
 context.calls.length=0;
 a.drawFieldPickup({i,x:200,y:150,age:1});
 a.drawFieldPickup({i,x:210,y:150,age:2});
 assert.equal(pickupSprites.at(-1),pickupSprites.at(-2),'Feld-Power-ups zeichnen denselben Sprite erneut');
 assert.ok(!context.calls.some(call=>call[0]==='text'),'Feld-Power-ups bleiben ohne Text lesbar');
}
assert.equal(new Set(pickupSprites).size,3,'Jedes Feld-Power-up hat eine eigene Silhouette');
delete context.drawImage;

// Both hostile zones share their exact boundaries with collision, including reduced motion.
{
 const fire={center:324,halfGap:72,firing:false,phaseStart:169,phaseEnd:170.45};
 for(const reducedMotion of [false,true]){
  const warning=makeContext(),active=makeContext();
  a.art.arcadeField(warning,fire,169.5,reducedMotion);
  a.art.arcadeRails(warning,fire,169.5);
  assert.ok(warning.calls.some(call=>call[1]==='#9fe4d4'));
  assert.deepEqual(warning.calls.filter(call=>call[1]==='#374153').map(call=>call.slice(2)),
   [[0,62,960,190],[0,396,960,144]]);
  a.art.arcadeField(active,{...fire,firing:true},170.5,reducedMotion);
  a.art.arcadeRails(active,{...fire,firing:true},170.5);
  assert.ok(active.calls.some(call=>call[1]==='#ffe3bb'));
  assert.deepEqual(active.calls.filter(call=>call[1]==='#a73a32').map(call=>call.slice(2)),
   [[0,62,960,190],[0,396,960,144]]);
 assert.ok(warning.calls.some(call=>call[1]==='#8d8d8d'&&call[3]===62&&call[4]===960&&call[5]===478));
 const vertical=makeContext(),transforms=[];
 vertical.transform=(...matrix)=>transforms.push(matrix);
 const column={...fire,axis:'x',center:340,halfGap:115};
 a.art.arcadeField(vertical,column,169.5,reducedMotion);
 a.art.arcadeRails(vertical,column,169.5);
 assert.deepEqual(transforms,[[0,1,1,0,0,62],[0,1,1,0,0,62]]);
 assert.deepEqual(vertical.calls.filter(call=>call[1]==='#374153').map(call=>call.slice(2)),
  [[0,0,478,225],[0,455,478,505]]);
 }
}
// Each slot uses its own cached medallion and leaves its remaining lifetime visible.
{
 const ctx=makeContext(),sprites=[];
 ctx.drawImage=(sprite)=>sprites.push(sprite);
 for(const slot of ['head','hooves','saddle','harness','charm']){
  a.art.gearMedallion(ctx,100,180,slot,'#ffd278',1);
  a.art.gearMedallion(ctx,100,180,slot,'#ffd278',.5);
  assert.equal(sprites.at(-1),sprites.at(-2));
 }
 assert.equal(new Set(sprites).size,5);
 assert.ok(ctx.calls.some(call=>call[1]==='#ffd278'&&call[4]===11&&call[5]===2));
 const normal=makeContext(),reduced=makeContext();
 normal.fill=()=>normal.calls.push(['shard']);
 reduced.fill=()=>reduced.calls.push(['shard']);
 const burst={x:600,y:300,life:.3,maxLife:.55};
 a.art.segmentFracture(normal,burst,false);
 a.art.segmentFracture(reduced,burst,true);
 assert.equal(normal.calls.filter(call=>call[0]==='shard').length,24);
 assert.equal(reduced.calls.filter(call=>call[0]==='shard').length,10);
}
console.log('OK: Arkadenfeuer-Grenzen und Feuerfarbe, fünf wiederverwendete Beutesymbole, Bossbruchstücke und reduzierte Bewegung.');

// A moving shield dial reuses its sprite until a shield changes.
const dials=[];
const dialCtx={drawImage:(...args)=>dials.push(args)};
a.art.shieldDial(dialCtx,{x:150,y:210},4,3);
a.art.shieldDial(dialCtx,{x:170,y:210},4,3);
a.art.shieldDial(dialCtx,{x:170,y:210},0,3);
assert.equal(dials[0][0],dials[1][0]);assert.equal(dials[1][1]-dials[0][1],20);
assert.notEqual(dials[1][0],dials[2][0]);

// Shield blocks leave the latest damage cause alone. Collision and real projectile damage record it.
a.reset();
const enemy=a.enemy(0);
Object.assign(enemy,{x:135,y:270,speed:0,fire:999});
a.state().player.effects[2]=5;
a.update(.01);
assert.equal(a.state().hearts,5);
assert.equal(a.state().player.lastDamage,undefined);
a.state().player.inv=0;
a.update(.01);
 assert.equal(a.state().hearts,5,'längerer Kontakt verbraucht den Weinschutz einmal');
 enemy.x=200;a.update(.01);
 enemy.x=135;a.update(.01);
assert.equal(a.state().hearts,4);
assert.equal(a.state().player.lastDamage.source,'contact');
context.calls.length=0;a.render();
const damagePixels=context.calls.filter(call=>call[0]==='box'&&call[1]==='#ef7968');
assert.equal(damagePixels.length,12);
assert.ok(damagePixels.every(([, ,x,y,w,h])=>y>=62&&y+h<=533&&(w<=5||h<=5)));
motion.matches=true;
context.calls.length=0;a.render();
assert.ok(!context.calls.some(call=>call[0]==='box'&&call[1]==='#ef7968'));
motion.matches=false;
enemy.hp=0;
const p=a.state().player;
for(let i=0;i<4;i++){
 p.inv=0;
 p.podCooldown=100;
 a.state().shots.push({x:p.x+5,y:p.y,vx:-100,vy:0,w:10,h:10,life:1,age:0});
 a.update(.01);
}
assert.equal(a.state().hearts,0);
assert.equal(p.lastDamage.source,'projectile');
assert.equal(p.lastDamage.angle,0);
assert.match(elements.overlay.innerHTML,/Letzter Herzverlust · Feindgeschoss/);

// A fractional paid charge and an unused free attack are both shown and consumed in order.
a.reset();
const meta=PfertMeta.fresh();
meta.purchased=['W1-13'];
a.setMeta(meta);
const winePlayer=a.state().player;
assert.equal(a.wine(),null);
winePlayer.weapon=4;
winePlayer.effects[4]=.25;
assert.equal(a.wine().segments,10);
assert.equal(a.wine().paid,1);
assert.equal(a.wine().free,true);
assert.equal(a.wine().control,'LEERTASTE');
pad={mapping:'standard',axes:[.6,0],buttons:[]};
a.pollGamepad();
assert.equal(a.wine().control,'A');
events.keydown({code:'KeyD',repeat:false,preventDefault:noop});
assert.equal(a.wine().control,'LEERTASTE');
a.fireSpecial();
assert.equal(a.wine().free,false);
assert.equal(a.wine().paid,1);
a.fireSpecial();
assert.equal(a.wine(),null);

// The status bar reflects awarded points immediately and distinguishes them from score.
a.setMeta(PfertMeta.fresh());a.reset();
context.calls.length=0;a.render();
assert.ok(context.calls.some(call=>call[0]==='text'&&call[1]==='TALENTPUNKTE  +0'));
a.setRunTime(599.99);a.update(.02);
context.calls.length=0;a.render();
assert.ok(context.calls.some(call=>call[0]==='text'&&call[1]==='TALENTPUNKTE  +1'));

// Rendering uses separate pellet shapes, a timed ring for mines, and one to three marks for orb tiers.
for(const [kind,ringCount] of [['mine',1],['splitter',0]]){
 const early=makeContext(),late=makeContext();
 const shot={kind,x:200,y:200,vx:-50,vy:0,w:14,h:14,age:.3,burstAt:1.2};
 a.art.hostile(early,shot);
 a.art.hostile(late,{...shot,age:1});
 assert.equal(late.calls.filter(call=>call[0]==='arc').length,ringCount);
 assert.ok(late.calls.length>early.calls.length);
}
for(const tier of [1,2,3]){
 const ctx=makeContext();
 a.art.experienceOrb(ctx,{x:100,y:100,tier});
 assert.equal(ctx.calls.filter(call=>call[0]==='box'&&call[1]==='#f3ffff').length,tier);
 assert.ok(ctx.calls.some(call=>call[0]==='stroke'&&call[1]==='#162033'));
}
// Each elemental hit uses the same five raster pieces as it moves and fades.
{
 const ctx=makeContext(),pieces=[];
 ctx.drawImage=(sprite,x,y)=>pieces.push([sprite,x,y]);
 const hit={kind:'fire',x:400,y:270,offset:15,life:.12,maxLife:.52};
 a.art.elementalBurst(ctx,hit);
 a.art.elementalBurst(ctx,{...hit,x:450});
 assert.equal(pieces.length,10);
 assert.equal(new Set(pieces.map(([sprite])=>sprite)).size,2);
 for(let i=0;i<5;i++){
  assert.equal(pieces[i][0],pieces[i+5][0]);
  assert.equal(pieces[i+5][1]-pieces[i][1],50);
 }
}
// Every card stays inside the framed build panel, including a complete late run.
{
 const panel=makeContext();
 const build=Array.from({length:46},(_,i)=>({code:'TEST',rank:i+1}));
 a.art.hud(panel,{hearts:5,player:{},weapon:-1,t:0,score:0,level:1,xp:0,xpNeeded:10,build,upgrades:{}});
 const labels=panel.calls.filter(call=>call[0]==='text'&&String(call[1]).startsWith('TEST'));
 assert.equal(labels.length,46);
 assert.ok(labels.every(([,label,x,y,width])=>x-width/2>=618&&x+width/2<=860&&y<=55&&y>=22));
}
// Dense scenes keep the standard drawing paths and keep recording trails.
a.reset();
const {player,bullets,shots}=a.state();
player.autoCooldown=Infinity;
for(let i=0;i<360;i++)bullets.push({
 x:300+i%120*4,y:120+i%70*5,vx:220,vy:0,w:14,h:14,life:3,hit:new Set(),style:'normal',
 trail:[{x:190,y:220},{x:195,y:220},{x:200,y:220}]
});
for(let i=0;i<216;i++)shots.push({
 x:550+i%80*4,y:120+i%70*5,vx:-120,vy:0,w:10,h:10,age:0,life:3,kind:'needle',
 trail:[{x:205,y:220},{x:200,y:220}]
});
const previousX=shots[0].x;
a.update(.04);
assert.equal(a.state().bullets.length,360);
assert.equal(a.state().shots.length,216);
assert.ok(shots[0].x<previousX);
assert.ok(bullets.every(shot=>shot.trail.length===4));
assert.ok(shots.every(shot=>shot.trail.length===3));
a.state().beams.push({x:300,y:250,width:20,life:.15,style:'light'});
for(const [name,arity,count] of [['trail',2,360],['bullet',2,360],['hostile',2,216],['beam',3,1]]){
 const draw=a.art[name];
 let calls=0;
 a.art[name]=(...args)=>{
  assert.equal(args.length,arity,name+' nutzt die reguläre Darstellung');
  calls++;
  return draw(...args);
 };
 a.render();
 a.art[name]=draw;
 assert.equal(calls,count);
}
console.log('OK: Geschosslast 360 + 216 mit regulärer Darstellung und Leuchtspuren.');

// A dense frame draws every aura particle and glow from shared artwork.
{
 const ctx=makeContext(),stamps=[],glows=[];
 ctx.createRadialGradient=()=>assert.fail('Geschoss-Leuchthöfe werden als Sprite gezeichnet');
 ctx.drawImage=(...args)=>(args.length===9?stamps:glows).push(args);
 const projectile={x:550,y:240,w:14,vx:220,vy:0,style:'normal',
  elements:{frost:.25,fire:.25,lightning:true,earth:true}};
 for(let i=0;i<360;i++){
  const shot={...projectile,x:300+i,age:i*.02};
  a.art.trail(ctx,shot);
  a.art.bullet(ctx,shot);
 }
 for(let i=0;i<216;i++)a.art.hostile(ctx,{kind:'needle',x:550+i,y:240,vx:-50,vy:0,w:10,h:10});
 assert.equal(stamps.length,360*16);
 assert.equal(new Set(stamps.map(([image])=>image)).size,1);
 assert.deepEqual(stamps.slice(0,16).map(([,x])=>x/stamps[0][3]),
  [0,0,0,0,0,0,1,2,1,2,1,2,3,3,3,3]);
 assert.notEqual(stamps[0][6],stamps[16][6],'Frostteilchen bewegen sich mit dem Alter (Ziel-Y statt Sprite-Höhe)');
 assert.equal(ctx.calls.filter(call=>call[0]==='stroke'&&call[1]==='#e2f5ff').length,360);
 assert.equal(glows.length,360+216);
 assert.equal(new Set(glows.map(([image])=>image)).size,2);
 assert.ok(glows.every(([, , ,w,h])=>w===h&&w>0));
}
console.log('OK: Leuchthöfe und alle animierten Elementarpartikel nutzen bei Geschosslast wiederverwendete Grafiken.');
console.log('OK: Trefferursachen, Wein-Sonderangriffe, Minenwarnung, Splitterwarnung und Orb-Kontrast.');

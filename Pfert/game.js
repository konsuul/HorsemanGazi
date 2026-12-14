(() => {
'use strict';
const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const W = 960, H = 540, MAX_HEARTS = 5;
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
const playerFireRate=1.5, playerHitDamage=.575, hostileShotSpeed=1.3*1.1;
const homingStrength=.3, seekSteering=.51*homingStrength;
const fullEnemyDensityTime=20*60;
const rageBaseDuration=12, orbXpMultiplier=1.5, snakeAmplitude=.85, comboWindow=4;
const damageFrameTime=.18;
const pilotHitInset=8;
const breakShotDamage=.252,bounceCrustDamage=.21,hitFragmentDamage=.21;
const doubleCheeseDamage=.48;
const starOrbRadius=128,starOrbFlightTime=.36,starOrbPickupDelay=.25;
const laserDamageScale=1.6,laserIntervalScale=2;
const bossHealthMultiplier=1.2;
const growthStep=5*60;
const openingGrace=15;
// Multipliers at five-minute marks: Pfert damage, regular health, boss health.
const runGrowth=[
 {damage:1,enemy:1,boss:1},
 {damage:1.42,enemy:1.30,boss:1.10},
 {damage:2.10,enemy:1.65,boss:1.23},
 {damage:3.10,enemy:2.11,boss:1.40},
 {damage:3.85,enemy:2.65,boss:1.90},
 {damage:4.70,enemy:3.18,boss:2.36},
 {damage:5.60,enemy:3.80,boss:2.92},
 {damage:6.60,enemy:4.45,boss:3.55},
 {damage:7.50,enemy:5.10,boss:4.20}
];
function runScale(stat,time=t){
 const position=time<growthStep?Math.max(0,time-openingGrace)/(growthStep-openingGrace):
  Math.min(runGrowth.length-1,time/growthStep);
 const index=Math.floor(position),start=runGrowth[index][stat],end=runGrowth[index+1]?.[stat]??start;
 return start+(end-start)*(position-index);
}
function nextLevelCost(cost,nextLevel){
 return Math.min(820,Math.ceil(cost*(nextLevel<9?1.38:1.19)));
}
function enemyDensity(time){
 return (25+125*clamp(time/fullEnemyDensityTime,0,1))*(firstBossDefeated?.85:1)/60;
}
const keys = new Set();
const rand = (a,b) => a + Math.random() * (b-a);
function shuffled(items){
 const order=items.slice();
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(rand(0,i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 return order;
}
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const types = ['Fliegender Simit','Teppichräuber','Fliegende Sucuk','Messingkanne','Basar-Fledermaus','Gewürzwirbel','Säbelteppich','Janitscharen-Kessel','Doppel-Sucuk','Panzerkarawane'];
const bosses = ['Großwesir der Teppiche','Sultan der Kaffeekessel','Pascha der Sucuk','Dschinn der Gewürzmühle','Großmeister der Basarkarawane','Krasser Schalke-04-Fan','Hochofen-Horst · Nachtschicht','Prisma-Observatorium','Gezeitenwerft'];
const mainBossOrder=[0,1,2,3,4,7,8];
const firstBossGaps=[300,300,300,300,240,120,300];
const levels = ['DIE GOLDENE STADT','DER GROSSE BASAR','DIE STERNE DER WÜSTE','DER TÜRKISE BOSPORUS','DER PALAST IM MORGENROT'];
const districtDuration=180,terrainSegment=218,terrainSpeed=24;
// Keep inward ledges and give the widest corridor 573 px against the original 478.
const terrainProfiles=[
 {upper:[45,23,19,29,45],lower:[549,567,554,563,549]},
 {upper:[84,55,20,53,84],lower:[495,543,565,540,495]},
 {upper:[31,16,25,11,31],lower:[571,553,566,546,571]},
 {upper:[11,5,15,5,11],lower:[573,577,569,578,573]},
 {upper:[61,24,16,36,61],lower:[551,568,542,560,551]},
 {upper:[108,61,26,49,108],lower:[467,520,550,496,467]},
 {upper:[95,48,65,32,95],lower:[508,458,551,525,508]}
].map(profile=>({
 ...profile,
 cameraMin:Math.min(0,Math.min(...profile.upper)-62)-16,
 cameraMax:Math.max(0,Math.max(...profile.lower)-H)+32
}));
// Relative x, ceiling, floor, and the two faces of the central rock.
const caveProfile=[
 [0,62,540,294,294],[54,78,518,263,323],[132,106,504,248,340],
 [244,94,511,254,344],[350,105,505,239,332],[474,84,524,255,326],
 [550,62,540,291,291]
];
const precisionStart=94,precisionInterval=180,precisionDuration=30,precisionSpeed=145,precisionGap=140;
// Keep the same lead-in and 140 px clearance (roughly three rendered horse sprites).
const precisionDistances=[1340,1680,2020,2370,2720,3090,3450,3820,4110];
const precisionRoutes=[
 {scene:3,heights:[280,160,240,400,318,155,237,409,305]}, // Harbour slalom
 {scene:2,heights:[420,420,340,340,245,245,150,150,205]}, // Staged climb
 {scene:1,heights:[165,165,300,430,430,385,240,160,245]}, // Dive and pull-up
 {scene:4,heights:[220,220,370,370,370,180,180,330,330]} // Long low and high traverses
].map(({scene,heights})=>({
 scene,
 profile:[
  ...[0,330,660,980].map(x=>({x,top:62,bottom:H})),
  ...precisionDistances.map((x,i)=>({x,top:heights[i]-precisionGap/2,bottom:heights[i]+precisionGap/2})),
  {x:precisionDuration*precisionSpeed,top:62,bottom:H}
 ]
}));
let cameraY=0,starCave=null;
let precisionFlight=null,nextPrecisionAt=precisionStart,precisionQueued=false,precisionRouteIndex=0;
function inPrecisionFlight(){return precisionFlight!==null}
function precisionEdges(profile,x){
 const next=profile.findIndex(point=>point.x>x);
 if(next<=0)return {x,top:62,bottom:H};
 const a=profile[next-1],b=profile[next],blend=(x-a.x)/(b.x-a.x);
 return {x,top:a.top+(b.top-a.top)*blend,bottom:a.bottom+(b.bottom-a.bottom)*blend};
}
function precisionPoints(profile,travel,left,right){
 return [precisionEdges(profile,travel+left),
  ...profile.filter(point=>point.x>travel+left&&point.x<travel+right),
  precisionEdges(profile,travel+right)].map(point=>({...point,x:point.x-travel}));
}
function caveSection(x){
 if(!starCave)return null;
 const distance=x-starCave.x;
 if(distance<0||distance>=caveProfile.at(-1)[0])return null;
 const end=caveProfile.findIndex(point=>point[0]>distance);
 const a=caveProfile[end-1],b=caveProfile[end],part=(distance-a[0])/(b[0]-a[0]);
 const lerp=i=>a[i]+(b[i]-a[i])*part;
 return {top:lerp(1),bottom:lerp(2),dividerTop:lerp(3),dividerBottom:lerp(4)};
}
function keepPilotInCave(){
 if(!starCave)return;
 // Sample both sides of the hitbox and any profile corner under it.
 const left=player.x-player.w/2,right=player.x+player.w/2;
 const samples=[left,right,...caveProfile.map(point=>starCave.x+point[0]).filter(x=>x>=left&&x<right)];
 const edges=samples.map(caveSection).filter(Boolean);
 if(!edges.length)return;
 const wallTop=Math.min(...edges.map(point=>point.dividerTop));
 const wallBottom=Math.max(...edges.map(point=>point.dividerBottom));
 if(!starCave.lane)starCave.lane=starRoute?.upper?'upper':starRoute?.index>0?'lower':
  player.y<=(wallTop+wallBottom)/2?'upper':'lower';
 const inset=player.h/2;
 const low=Math.max(...edges.map(point=>point.top))+inset;
 const high=Math.min(...edges.map(point=>point.bottom))-inset;
 player.y=starCave.lane==='upper'?clamp(player.y,low,wallTop-inset):clamp(player.y,wallBottom+inset,high);
}
function projectileInCaveRock(x,y){
 const edge=caveSection(x);
 return !!edge&&(y<edge.top||y>edge.bottom||y>edge.dividerTop&&y<edge.dividerBottom);
}
function arenaFlight(){
 return !!(boss||arcadeFire||formation||starCave||starRoute?.fork||!secret&&t<introDuration);
}
function terrainProfile(){
 return terrainProfiles[secret?4+secretType:levelIndex]||terrainProfiles[0];
}
function flightEdges(x,profile=terrainProfile()){
 if(arenaFlight())return caveSection(x)||{top:62,bottom:H};
 const position=(Math.max(0,x)+(secret?secretTime:t)*terrainSpeed)/terrainSegment;
 const segment=Math.floor(position);
 const index=((segment%4)+4)%4,blend=position-segment;
 const mix=values=>values[index]+(values[index+1]-values[index])*blend;
 return {top:mix(profile.upper),bottom:mix(profile.lower)};
}
function flyY(x,y,insetTop,insetBottom=insetTop){
 const edge=flightEdges(x);
 return clamp(y,edge.top+insetTop,edge.bottom-insetBottom);
}
function keepPilotInFlight(dt){
 player.y=flyY(player.x,player.y,Math.ceil(player.h/2)+13,Math.ceil(player.h/2)+19);
 if(arenaFlight()){keepPilotInCave();cameraY=0;return}
 const screenY=player.y-cameraY;
 const {cameraMin,cameraMax}=terrainProfile();
 const target=clamp(player.y-clamp(screenY,161,407),cameraMin,cameraMax);
 cameraY+=(target-cameraY)*Math.min(1,dt*10);
 // Fast movement cannot leave the visible play area while the camera catches up.
 cameraY=clamp(cameraY,player.y-475,player.y-100);
}
function aimVisible(point){
 if(!point||point.x<0||point.x>W||point.y<62+cameraY||point.y>H+cameraY)return false;
 const edge=flightEdges(point.x);
 return point.y>=edge.top&&point.y<=edge.bottom;
}
function drawTerrain(){
 if(!player||state==='menu'||arenaFlight())return;
 const scene=secret?4+secretType:levelIndex;
 const profile=terrainProfile(),travel=(secret?secretTime:t)*terrainSpeed;
 const phase=((travel%terrainSegment)+terrainSegment)%terrainSegment;
 const point=x=>({x,...flightEdges(x,profile)});
 // Include every slope break, even when it falls between screen pixels.
 const points=[point(0)];
 for(let x=terrainSegment-phase;x<W;x+=terrainSegment)points.push(point(x));
 points.push(point(W));
 PfertArt.terrain(c,scene,points,travel,cameraY);
}
const powerNames = ['Rotwein','Weißwein','Rosé','Portwein','Schaumwein','Traubenmost','Riesling','Merlot','Malbec','Muskat','Sherry','Madeira','Eiswein','Cabernet','Tokaj','Burgunder'];
const weaponNames = ['GLUTSALVE','PERLMUTT-FÄCHER','ROSEN-SUCHER','PORT-LASER','KORKENBLITZ','TRAUBENMOST','PRISMA-SPLITTER','SUCHE DER SÄGE','DONNERKETTE','MONDORBIT','SHERRY-MÖRSER','ECHO-WELLE','FROSTFÄCHER','KÄSE-VORTEX','GEWITTERKANONE','PHOENIX-FLUG'];
const weaponElements=['fire','frost','fire','lightning','lightning',null,'earth','earth','lightning','earth','earth','frost','frost','earth','lightning','fire'];
const styles=['red','white','rose','port','speed',null,'prism','saw','chain','orbit','mortar','wave','frost','vortex','storm','phoenix'];
const colors=['#ffb06e','#9effe8','#ffa7d8','#c499ff','#75d9ff','#d3a9ed','#c7eeff','#e5f6b4','#83e5ff','#c2c0ff','#ffd386','#a5f8d5','#a6eaff','#b6a0ff','#e4f7ff','#ffc48e'];
const cartridgeRate=2.6;
const cartridges=[
 ['sunLance','Sonnenlanze','☀','AK',3.2*laserIntervalScale,'Ein schmaler Laser durchdringt die ganze Spur.'],
 ['fuseRocket','Zündrakete','➤','AL',4.6,'Eine Suchrakete explodiert beim Einschlag.'],
 ['tideBell','Gezeitenglocke','≋','AM',3.6,'Eine wachsende Druckfront durchdringt die Spur.'],
 ['cinderArc','Glutkomet','☄','AN',3.1,'Ein glühender Bogen fällt auf Gegner und setzt sie in Brand.'],
 ['iceSpindle','Eisspindel','❄','AO',2.7,'Eine Spindel trifft zwei Ziele und bremst sie.'],
 ['sparkBobbin','Funkenrolle','ϟ','AP',3.8,'Der Funke springt auf bis zu drei Nachbarn über.'],
 ['pearlPod','Perlenkapsel','✣','AQ',3.4,'Die Kapsel öffnet sich beim Treffer zu vier Splittern.'],
 ['moonHook','Mondhaken','☾','AR',2.9,'Eine Sichel trifft auf dem Hin- und Rückflug.'],
 ['railSkip','Bandenkeil','◇','AS',2.4,'Ein diagonaler Keil prallt dreimal an den Feldrändern ab.'],
 ['anchorCore','Ankerkern','◎','AT',4.8,'Ein Kern zieht Gegner heran und trifft in Pulsen.']
].map(([id,title,icon,code,reload,desc])=>({id,title,icon,code,reload:reload/cartridgeRate,max:1,desc:desc+' Lädt in '+(reload/cartridgeRate).toLocaleString('de-DE',{maximumFractionDigits:2})+' s nach.'}));
const cardDefs = [
 ...cartridges,
 {id:'healing',icon:'♥',title:'Herzstück',desc:'Füllt ein Herz wieder auf.',max:Infinity},
 {id:'multiShot',icon:'⋮',title:'Doppelter Käse',desc:'Ein Zusatzschuss je Rang für Käseschüsse, Lichtlanze und Wein-Sonderangriffe. Je später der Platz unter den sechs Zusatzschüssen, desto geringer der Schaden.',max:2},
 {id:'fanShot',icon:'⋔',title:'Streuflug',desc:'Zwei Fächerschüsse je Rang für Käseschüsse, Lichtlanze und Wein-Sonderangriffe. Je später der Platz unter den sechs Zusatzschüssen, desto geringer der Schaden.',max:2},
 {id:'snakeShot',icon:'∿',title:'Schlangenlinie',desc:'Standardgeschosse und Wein-Sonderangriffe schwingen.',max:3},
 {id:'seekShot',icon:'◎',title:'Spürnase',desc:'Standardgeschosse, Weinangriffe und Laser verfolgen Gegner.',max:3},
 {id:'breakShot',icon:'✣',title:'Käsebruch',desc:'Hauptangriffe erzeugen bei Treffern Splitter mit 25,2 % des auslösenden Schadens.',max:2},
 {id:'carousel',icon:'⟳',title:'Käsekarussell',desc:'Eine Käsekugel kreist dauerhaft um das Pfert. Der Basisschuss feuert weiter geradeaus.',max:1},
 {id:'bounceCrust',icon:'↱',title:'Sprungkruste',desc:'Standardschüsse prallen einmal zusätzlich ab. Der Hauptschuss splittert beim ersten Abpraller.',max:1},
 {id:'damage',icon:'✦',title:'Käsereifung',desc:'24 % mehr Schaden je Rang, multipliziert mit anderen Effekten.',max:10},
 {id:'charge',icon:'ϟ',title:'Schnellgärung',desc:'+18 % Sonderangriffsschaden je Rang.',max:8},
 {id:'spread',icon:'⋔',title:'Flankenkäse',desc:'Zwei Flankenschüsse. 15 % Grundstärke plus 30 Prozentpunkte je Rang.',max:6},
 {id:'critical',icon:'◆',title:'Goldene Rinde',desc:'+10 Prozentpunkte Krit-Chance je Rang.',max:8},
 {id:'size',icon:'◉',title:'Große Portion',desc:'+12 % Geschossgröße und Laserbreite je Rang.',max:8},
 {id:'duration',icon:'∞',title:'Langer Abgang',desc:'+16 % Dauer für Wein und Laser je Rang.',max:8},
 {id:'velocity',icon:'➤',title:'Rückenwind',desc:'+12 % Geschossgeschwindigkeit je Rang.',max:8},
 {id:'pierce',icon:'➶',title:'Harte Kruste',desc:'Ein zusätzliches Ziel durchdringen.',max:3},
 {id:'blast',icon:'✺',title:'Käsefondue',desc:'+24 % Trefferbreite für Sonderangriffe je Rang.',max:6},
 {id:'agility',icon:'➟',title:'Flotte Hufe',desc:'+6 % Pfert-Geschwindigkeit je Rang.',max:6},
 {id:'magnet',icon:'⊕',title:'Korkenzieher',desc:'+480 Pixel Ansaugreichweite für Flaschen, +24 für Orbs je Rang.',max:5},
 {id:'ricochet',icon:'↗',title:'Billardkäse',desc:'Ein zusätzlicher Abpraller an Ober- und Unterkante.',max:3},
 {id:'chain',icon:'ϟ',title:'Statische Rinde',desc:'Treffer springen mit 20 % Schaden auf ein weiteres Ziel über.',max:3},
 {id:'frost',icon:'❄',title:'Kühlkette',desc:'Treffer bremsen Gegner kurz um bis zu 8 Prozentpunkte je Rang (insgesamt höchstens 65 %).',max:5},
 {id:'ember',icon:'✹',title:'Räucherkammer',desc:'Treffer glimmen nach: +16 % des Trefferschadens pro Sekunde je Rang.',max:5},
 {id:'echo',icon:'»',title:'Doppelter Boden',desc:'Jeder sechste Angriff sendet zwei Echo-Schüsse mit 30 % Grundstärke plus 10 Prozentpunkten je Rang.',max:4},
 {id:'rear',icon:'↤',title:'Rückendeckung',desc:'Ein Rückwärtsschuss mit 240 % Stärke je Rang.',max:4},
 {id:'guard',icon:'◈',title:'Wachsamer Mond',desc:'Die Abklingzeit des Schutzimpulses sinkt je Rang um 16 % der verbleibenden Zeit.',max:5},
 {id:'execute',icon:'✧',title:'Letzter Bissen',desc:'+20 % Schaden je Rang gegen Ziele unter 35 % Leben.',max:6},
 {id:'fork',icon:'⋏',title:'Splittergelage',desc:'Hauptangriffe verzweigen bei Treffern in bis zu sieben Splitter. Die Splitter erben Treffer-Effekte.',max:2,rare:true,requires:[['spread','pierce']]},
 {id:'cascade',icon:'ϟ',title:'Kettenreaktion',desc:'Ketten übertragen Frost und Glut und verursachen 90 % mehr Schaden je Rang.',max:3,rare:true,requires:[['chain']]},
 {id:'shatter',icon:'❄',title:'Thermischer Schock',desc:'Frost und Glut zünden eine Explosion mit 80 % Trefferschaden je Rang.',max:2,rare:true,requires:[['frost'],['ember']]},
 {id:'echoForge',icon:'»',title:'Echokammer',desc:'Kopiert jeden vierten Angriff. Ersetzt die Echo-Schüsse von Doppelter Boden.',max:1,rare:true,requires:[['echo']]},
 {id:'orbital',icon:'◎',title:'Mondschmelze',desc:'Sonderangriffe erschaffen zwei Käsemonde mit 25 % Grundstärke plus 30 Prozentpunkten je Rang.',max:2,rare:true,requires:[['guard']]},
 {id:'mastery',icon:'✦',title:'Feinschliff',desc:'+2 % zusätzlicher Waffenschaden je Rang.',max:Infinity,repeatable:true},
 {id:'tempo',icon:'ϟ',title:'Fingerfertigkeit',desc:'+2 % Sonderangriffsschaden je Rang.',max:Infinity,repeatable:true},
 {id:'cellar',icon:'∞',title:'Gläserpflege',desc:'+2 % zusätzliche Wein- und Laserdauer je Rang.',max:Infinity,repeatable:true}
];
const baseSkills=[
 {id:'salvo',icon:'❄',title:'Eisfächer',desc:'Breite Eiskristalle bremsen Gegner. Zusatzschüsse decken mehr Fläche ab.',cards:['multiShot','frost','fanShot','spread','bounceCrust','breakShot','iceSpindle'],talents:['A1-5','A1-23']},
 {id:'precision',icon:'◆',title:'Erdbolzen',desc:'Ein schwerer Steinbolzen verursacht 77 % mehr Grundschaden gegen Einzelziele.',cards:['damage','critical','execute','pierce','velocity','seekShot'],talents:['A2-5','A2-23']},
 {id:'element',icon:'✹',title:'Glutkern',desc:'Eine flackernde Glut stapelt Brand bis zu dreimal.',cards:['ember','chain','damage','pierce','sparkBobbin'],talents:['A3-5','A3-23']},
 {id:'laser',icon:'ϟ',title:'Lichtlanze · Wind',desc:'Ein gebündelter Windstrahl durchdringt alle Ziele in seiner Spur.',cards:['damage','size','duration','sunLance','chain','echo','carousel','fanShot','multiShot'],talents:['A1-5','A3-23']}
];
function extraShotScale(index,hasWine=false){
 const factor=!hasWine&&player.skill.id==='salvo'?1+.08*Number(owns('A1-5'))+.16*Number(owns('A1-23')):.85;
 return factor*[.48,.48,.34,.34,.22,.22][index];
}
const specialCards=new Set(['charge','blast','tempo','orbital']);
const projectileCards=new Set(['velocity','pierce','ricochet']);
const projectileSources=['spread','rear','breakShot','fork',...cartridges.filter(card=>card.id!=='sunLance').map(card=>card.id)];
// AH remains reserved for the retired Bumerangkäse card.
const cardCodes={
 healing:'A',multiShot:'B',fanShot:'C',snakeShot:'D',seekShot:'E',breakShot:'F',
 damage:'G',charge:'H',spread:'I',critical:'J',size:'K',duration:'L',velocity:'M',
 pierce:'N',blast:'O',agility:'P',magnet:'Q',ricochet:'R',chain:'S',frost:'T',
 ember:'U',echo:'V',rear:'W',guard:'X',execute:'Y',fork:'Z',cascade:'AA',
 shatter:'AB',echoForge:'AC',orbital:'AD',mastery:'AE',tempo:'AF',cellar:'AG',carousel:'AI',bounceCrust:'AJ'
};
const cardValues={
 fanShot:r=>2*r,
 snakeShot:(r,beam=false)=>(beam?24:48)*snakeAmplitude*r,
 seekShot:(r,beam=false)=>r?(beam?r*2.4:4+r*4)*seekSteering:0,
 breakShot:(r,hasSplit=false)=>r?r+Number(!hasSplit):0,
 damage:r=>Math.pow(1.24,r),
 charge:r=>r*.18,
 spread:r=>r?.15+r*.30:0,
 critical:r=>r*.10,
 size:r=>r*.12,
 duration:r=>r*.16,
 velocity:r=>r*.12,
 blast:r=>r*.24,
 agility:r=>r*.06,
 magnet:(r,orb=false)=>r*(orb?24:480),
 frost:r=>r*.08,
 ember:r=>r*.16,
 echo:r=>r?.3+r*.10:0,
 rear:r=>r*2.4,
 guard:r=>Math.pow(.84,r),
 execute:r=>r*.20,
 fork:r=>r*2,
 cascade:r=>Math.pow(1.9,r),
 shatter:r=>r*.8,
 echoForge:r=>r?.45:0,
 orbital:r=>r?.25+r*.30:0,
 mastery:r=>r*.02,
 tempo:r=>r*.02,
 cellar:r=>r*.02
};
const numberLabel=new Intl.NumberFormat('de-DE',{maximumFractionDigits:2});
const percent=value=>numberLabel.format(100*value)+' %';
const cardEffectLabels={
 healing:()=>numberLabel.format(hearts)+' → '+numberLabel.format(heartsAfterHealing(1))+' Herzen',
 multiShot:r=>r+' Zusatzgeschosse',
 fanShot:r=>r+' Fächerschüsse',
 snakeShot:(r,rank)=>'±'+numberLabel.format(r)+' / '+numberLabel.format(cardValues.snakeShot(rank,true))+' px (Geschoss / Laser)',
 seekShot:(r,rank)=>numberLabel.format(r)+' / '+numberLabel.format(cardValues.seekShot(rank,true))+' Lenkstärke (Geschoss / Laser)',
 breakShot:(r,rank)=>r+' Splitter je Hauptangriff · '+cardValues.breakShot(rank,true)+' zusätzlich bei Waffen-Splittern',
 carousel:r=>r?'Dauerhafter Kreisflug + Basisschuss':'Kein Kreisflug',
 bounceCrust:r=>r?'+1 Abpraller · Splitter des Hauptschusses mit 21 % Schaden':'Kein Splitter beim Abprallen',
 damage:r=>'+'+percent(r-1)+' Schaden',
 charge:r=>'+'+percent(r)+' Sonderangriffsschaden',
 spread:r=>percent(r)+' Schaden je Flankenschuss',
 critical:r=>'+'+numberLabel.format(100*r)+' Prozentpunkte Krit-Chance',
 size:r=>'+'+percent(r)+' Geschossgröße und Laserbreite',
 duration:r=>'+'+percent(r)+' Wein- und Laserdauer',
 velocity:r=>'+'+percent(r)+' Geschosstempo',
 pierce:r=>r+' weitere Ziele',
 blast:r=>'+'+percent(r)+' Trefferbreite bei Sonderangriffen',
 agility:r=>'+'+percent(r)+' Flugtempo',
 magnet:(r,rank)=>'+'+r+' / '+cardValues.magnet(rank,true)+' px (Flaschen / Orbs)',
 ricochet:r=>r+' Abpraller',
 chain:r=>r+' weitere Ziele',
 frost:r=>'+'+numberLabel.format(r*100)+' Prozentpunkte Frost je Treffer',
 ember:r=>'+'+percent(r)+' Trefferschaden pro Sekunde',
 echo:r=>percent(r)+' Schaden je Echo-Schuss',
 rear:r=>percent(r)+' Schaden nach hinten',
 guard:r=>'−'+percent(1-r)+' Abklingzeit des Schutzimpulses',
 execute:r=>'+'+percent(r)+' Schaden gegen geschwächte Ziele',
 fork:r=>'+'+r+' Splitter je Treffer eines Hauptangriffs',
 cascade:r=>'+'+percent(r-1)+' Kettenschaden',
 shatter:r=>percent(r)+' Trefferschaden als Explosion',
 echoForge:r=>r?percent(r)+' Schaden je Waffenkopie':'Keine Waffenkopie',
 orbital:r=>percent(r)+' Schaden je Käsemond',
 mastery:r=>'+'+percent(r)+' Waffenschaden',
 tempo:r=>'+'+percent(r)+' Sonderangriffsschaden',
 cellar:r=>'+'+percent(r)+' Wein- und Laserdauer'
};
for(const cartridge of cartridges){
 cardCodes[cartridge.id]=cartridge.code;
 cardEffectLabels[cartridge.id]=rank=>rank?'Patrone aktiv':'Keine Patrone';
}
function cardEffect(id,rank){
 return cardEffectLabels[id](cardValues[id]?.(rank)??rank,rank);
}
function cardPrerequisite(card){
 if(!card.requires)return '';
 return card.requires.map(group=>group.map(id=>cardDefs.find(def=>def.id===id).title).join(' oder ')).join(' + ');
}
function cardButton(card,i){
 if(card.foalId){
  const {item,shot}=pfohlenRun.units.find(unit=>unit.id===card.foalId);
  const palette=PfertRanch.palettes[item.palette];
  return '<button class="upgrade-card '+(card.duo?'foal-duo':'foal-only')+(card.rare?' rare':'')+'" id="card-'+i+
   '" style="--foal-color:'+palette.shell+';--foal-light:'+palette.light+'"><span class="card-number">'+(i+1)+
   '</span><span class="card-icon" aria-hidden="true">'+card.icon+'</span><strong>'+card.title+
   '</strong><span class="card-effect">'+card.effect+'</span><span class="card-description">'+card.desc+
   '</span><span class="card-rank"><span class="foal-symbol '+shot.id+'" aria-hidden="true"></span>'+
   (card.duo?'Pfert + ':'')+'Pfohlen '+card.foalId+'</span><span class="foal-traits">'+palette.name+' · '+shot.name+'</span></button>';
 }
 const rank=upgrades[card.id],prerequisite=cardPrerequisite(card);
 const ranks=Number.isFinite(card.max)?' / '+card.max:' · unbegrenzt';
 const effect=card.id==='healing'?cardEffect(card.id,rank):cardEffect(card.id,rank)+' → '+cardEffect(card.id,rank+1);
 return '<button class="upgrade-card'+(card.rare?' rare':'')+'" id="card-'+i+'"><span class="card-number">'+(i+1)+'</span><span class="card-icon">'+card.icon+'</span><strong>'+cardCodes[card.id]+' · '+card.title+'</strong><span class="card-effect">'+effect+'</span><span class="card-description">'+card.desc+'</span>'+(prerequisite?'<span class="card-prerequisite">Benötigt '+prerequisite+'</span>':'')+'<span class="card-rank">Rang '+rank+' → '+(rank+1)+ranks+'</span></button>';
}
let buildCards=null;
function collectedCards(){
 if(buildCards)return buildCards;
 return buildCards=cardDefs.filter(card=>upgrades[card.id]>0).map(card=>({
  code:cardCodes[card.id],title:card.title,rank:upgrades[card.id]
 })).concat(pfohlenRun?.units.flatMap(unit=>pfohlenCombat.cards.filter(card=>unit.cards[card.id]).map(card=>({
  code:'P'+unit.id+' · ',title:card.title,rank:unit.cards[card.id]
 })))||[]);
}
function buildDetails(){
 const cards=collectedCards();
 if(!cards.length)return '';
 const entries=cards.map(card=>'<li>'+card.code+card.rank+' · '+card.title+'</li>').join('');
 return '<details class="build-details"><summary>Gesammelte Power-ups</summary><ul>'+entries+'</ul></details>';
}
const gearSlots={
 head:{label:'Kopf'},
 hooves:{label:'Hufe'},
 saddle:{label:'Sattel'},
 harness:{label:'Geschirr'},
 charm:{label:'Talisman'}
};
const gearRarities=[
 {label:'Gewöhnlich',color:'#a8dccb',rareWeight:75,bossWeight:20},
 {label:'Selten',color:'#d5acff',rareWeight:25,bossWeight:65},
 {label:'Legendär',color:'#ffd278',rareWeight:0,bossWeight:15}
];
const gearCatalog=[
 [1,'Sesamkappe','head',0,{standardDamage:.08}],
 [2,'Nazar-Visier','head',0,{criticalChance:.05}],
 [3,'Korkhelm','head',0,{hitProtection:.10}],
 [4,'Messingblende','head',0,{bossDamage:.09}],
 [5,'Mottenhaube','head',0,{standardRate:.10}],
 [6,'Ibis-Maske','head',0,{wineDamage:.08}],
 [7,'Krone der Sesamkönigin','head',1,{standardDamage:.12,criticalChance:.05}],
 [8,'Großwesir-Visier','head',1,{bossDamage:.16}],
 [9,'Helm der Nachtschicht','head',1,{hitProtection:.20,speed:.05}],
 [10,'Auge des Dschinns','head',2,{criticalChance:.10,criticalDamage:.25}],
 [11,'Kupfereisen','hooves',0,{speed:.08}],
 [12,'Korksohlen','hooves',0,{hitProtection:.12}],
 [13,'Grubenschuhe','hooves',0,{lowSpeed:.12}],
 [14,'Magnetnägel','hooves',0,{orbMagnet:24}],
 [15,'Flaschenhufe','hooves',0,{bottleMagnet:40}],
 [16,'Funkenbeschlag','hooves',0,{grazeRage:.20}],
 [17,'Eisen vom Teppichrochen','hooves',1,{speed:.11,orbMagnet:20}],
 [18,'Gluthufe','hooves',1,{rageSpeed:.20,calmSpeed:.05}],
 [19,'Hufeisen des Schlackenläufers','hooves',1,{speed:.10,hitProtection:.15}],
 [20,'Hufeisen des Rückenwinds','hooves',2,{speed:.13,orbMagnet:35,bottleMagnet:50}],
 [21,'Sattel mit Weintaschen','saddle',0,{wineDuration:.12}],
 [22,'Käsepolster','saddle',0,{standardDamage:.09}],
 [23,'Kohlesattel','saddle',0,{specialDamage:.12}],
 [24,'Kurriersattel','saddle',0,{orbXp:.10}],
 [25,'Kesseldecke','saddle',0,{shieldDuration:2}],
 [26,'Flickensattel','saddle',0,{juiceHealing:.25}],
 [27,'Sattel des Schankwirts','saddle',1,{wineDuration:.16,wineDamage:.08}],
 [28,'Horsts Stahlsattel','saddle',1,{maxHearts:1}],
 [29,'Sattel der Käsekammer','saddle',1,{rageDuration:.18,rageDamage:.08}],
 [30,'Sattel der Reserve','saddle',2,{maxHearts:1,juiceHealing:.50}],
 [31,'Kupferzügel','harness',0,{autoRate:.08}],
 [32,'Perlzügel','harness',0,{wineRate:.10}],
 [33,'Blaue Schutzriemen','harness',0,{guardCooldown:-.12}],
 [34,'Basargurt','harness',0,{fullDamage:.10}],
 [35,'Fassriemen','harness',0,{specialCost:-.10}],
 [36,'Kettenhalfter','harness',0,{lowDamage:.12}],
 [37,'Geschirr des Kupferibis','harness',1,{autoRate:.10,speed:.05}],
 [38,'Kesselgeschirr','harness',1,{guardCooldown:-.20,hitProtection:.10}],
 [39,'Zügel des Kellermeisters','harness',1,{specialCost:-.18,specialDamage:.10}],
 [40,'Geschirr des Wolkenbrechers','harness',2,{autoRate:.15,bossDamage:.12}],
 [41,'Granatapfelkern','charm',0,{orbXp:.12}],
 [42,'Kleines Blaulicht','charm',0,{blockRage:.15}],
 [43,'Zahn der Grubenmotte','charm',0,{killRage:.12}],
 [44,'Lokumsiegel','charm',0,{criticalDamage:.20}],
 [45,'Laternenfunke','charm',0,{rageDamage:.10}],
 [46,'Traubenkern aus Messing','charm',0,{juiceHealing:.30}],
 [47,'Medaille der Nachtschicht','charm',1,{orbXp:.18,orbMagnet:25}],
 [48,'Anhänger des letzten Hufs','charm',1,{lowDamage:.18,lowSpeed:.08}],
 [49,'Siegel des Käsesultans','charm',1,{rageDuration:.18,allRage:.15}],
 [50,'Herz der Basarlaterne','charm',2,{rageDamage:.18,allRage:.25}]
].map(([id,name,slot,rarity,effects])=>({id,name,slot,rarity,effects}));
const bossContractGear=gearCatalog.find(item=>item.id===40);
const gearEffectLabels={
 standardDamage:'Standardschaden',criticalChance:'PP kritische Trefferchance',
 hitProtection:'Schutzzeit nach Herzverlust',bossDamage:'Schaden an Bosssegmenten',
 standardRate:'Feuerrate für Standardschüsse',wineDamage:'Schaden mit Weinfeuer',
 criticalDamage:'auf den Krit-Multiplikator',speed:'Flugtempo',
 lowSpeed:'Flugtempo bei höchstens zwei Herzen',orbMagnet:'Pixel XP-Orb-Magnetradius',
 bottleMagnet:'Pixel Flaschen-Magnetradius',grazeRage:'Käserausch-Ladung aus knappen Ausweichmanövern',
 rageSpeed:'Flugtempo im Käserausch',calmSpeed:'Flugtempo außerhalb des Käserauschs',
 wineDuration:'Dauer neu aufgenommener Weinwaffen',specialDamage:'Schaden mit Sonderangriffen',
 orbXp:'Erfahrung aus XP-Orbs',shieldDuration:'Sekunden Dauer für neu eingesammelte Schilde',
 juiceHealing:'Heilung durch Traubenmost',maxHearts:'maximales Herz',
 rageDuration:'Käserausch-Dauer',rageDamage:'Schaden im Käserausch',
 autoRate:'Feuerrate für automatisches Feuer',wineRate:'Feuerrate mit Weinfeuer',
 guardCooldown:'Abklingzeit des Schutzimpulses',fullDamage:'Schaden bei vollen Herzen',
 specialCost:'Weinkosten für Sonderangriffe',lowDamage:'Schaden bei höchstens zwei Herzen',
 blockRage:'Käserausch-Ladung aus Schutzblocks',killRage:'Käserausch-Ladung aus Abschüssen',
 allRage:'Käserausch-Ladung aus allen Quellen'
};
const flatGearEffects=new Set(['criticalDamage','orbMagnet','bottleMagnet','shieldDuration','maxHearts']);
const gearBagCapacity=8,gearDropDuration=20;
let wornGear={},gearBag=[],gearDrops=[],gearStats={};
let pauseView='main',gearActions=[],gearSelection=0;
function clearRunGear(){
 wornGear={};gearBag=[];gearDrops=[];gearStats={};
 pauseView='main';gearActions=[];gearSelection=0;
}
function gearBonus(stat){return gearStats[stat]||0}
function gearFactor(stat){return 1+gearBonus(stat)}
function maxHearts(){return MAX_HEARTS+gearBonus('maxHearts')}
function equipGear(item){
 wornGear[item.slot]=item;
 gearStats={};
 for(const equipped of Object.values(wornGear)){
  for(const [stat,value] of Object.entries(equipped.effects)){
   gearStats[stat]=gearBonus(stat)+value;
  }
 }
 hearts=Math.min(hearts,maxHearts());
}
function chooseGearDrop(isBoss){
 const occupied=new Set([...Object.values(wornGear),...gearBag,...gearDrops.map(drop=>drop.item)]);
 const available=gearCatalog.filter(item=>!occupied.has(item)&&(player?.contract!==2||item!==bossContractGear));
 const tiers=gearRarities.map((rarity,index)=>({
  weight:isBoss?rarity.bossWeight:rarity.rareWeight,
  items:available.filter(item=>item.rarity===index)
 })).filter(tier=>tier.weight>0&&tier.items.length);
 if(!tiers.length)return null;
 let roll=rand(0,tiers.reduce((sum,tier)=>sum+tier.weight,0));
 const {items}=tiers.find(tier=>(roll-=tier.weight)<0);
 return items[Math.floor(rand(0,items.length))];
}
function dropGear(x,y,isBoss=false,returning=false){
 if(state!=='playing')return;
 const item=chooseGearDrop(isBoss);
 if(item)gearDrops.push({item,x:clamp(x,22,W-22),y:flyY(x,y,24),w:30,h:30,life:gearDropDuration,returning});
 return item;
}
function collectGear(){
 for(const drop of gearDrops){
  if(drop.returning||!hit(player,drop))continue;
  gearDrops=gearDrops.filter(other=>other!==drop);
  const {item}=drop;
  if(!wornGear[item.slot])equipGear(item);
  else if(gearBag.length<gearBagCapacity)gearBag.push(item);
  else{openGearLoot(item);return}
  acknowledgeGear(item);
 }
}
function acknowledgeGear(item){
 sound('pickup');
 notice=2.5;
 noticeText=(wornGear[item.slot]===item?'AUSGERÜSTET · ':'IM RUCKSACK · ')+item.name.toUpperCase();
}
let metaLastCritical=false;
let transition=null;
let pausedFrom=null;
const transitionInterrupt={};
let state='menu', t=0, runTime=0, level=1, xp=0, xpNeeded=10, choices=[], score=0, hearts=MAX_HEARTS, player;
let orbs=[];
let elementalBursts=[];
let enemies=[], bullets=[], shots=[], pickups=[], particles=[], deaths=[], rings=[], beams=[];
let hostileShotCount=0, enemyShotBudget=3, bossShotCount=0;
let bossPickups=[];
let firstBossDefeated=false;
let rareEnemyQueue=[],nextRareEnemy=0;
let blockerPatrolDelay=0,blockerPatrolQueue=[];
const rareEnemies=[
 {name:'Sesamkrone',color:'#efba72',attack:'fan'},
 {name:'Kupferibis',color:'#f19675',attack:'dive'},
 {name:'Nazar-Auge',color:'#77c5ef',attack:'aim'},
 {name:'Lokumwürfel',color:'#f394bc',attack:'split'},
 {name:'Messingkessel',color:'#edcb82',attack:'arc'},
 {name:'Grubenmotte',color:'#c2abe8',attack:'cross'},
 {name:'Schlackenkrabbe',color:'#e98e68',attack:'mine'},
 {name:'Basarlaterne',color:'#ffdc8c',attack:'pulse'},
 {name:'Teppichrochen',color:'#80d0bc',attack:'lanes'},
 {name:'Granatapfelgeist',color:'#ee7792',attack:'scissor'}
];
let boss=null, spawn=1, spawnIndex=0, drop=8, nextBoss=300, bossCount=0, last=0, flash=0, shake=0;
let notice=0, noticeText='', levelIndex=0, secret=false, secretTime=0, golden=null, goldenAppeared=false, secondAppeared=false, secretType=0, combo=0, comboTime=0, threat=0, arcs=[], flashes=[];
let upgrades={}, selectedCard=0, lastRare=null, padPrev={}, padMove={x:0,y:0}, padBlocked=false;
const xboxButtons={0:'A',1:'B',2:'X',3:'Y',4:'LB',9:'Menü'};
const playStationButtons={0:'×',1:'○',2:'□',3:'△',4:'L1',9:'Options'};
const playStationButtonNames={0:'Kreuz',1:'Kreis',2:'Viereck',3:'Dreieck',4:'L1',9:'Options'};
let padId=null,padButtons=xboxButtons,lastFlightInput='keyboard';
function padHint(button){
 return '<kbd role="img" class="pad-key" data-pad-button="'+button+'"></kbd>';
}
function refreshPadHints(){
 const names=padButtons===playStationButtons?playStationButtonNames:xboxButtons;
 for(const hint of overlay.querySelectorAll?.('[data-pad-button]')||[]){
  const button=hint.dataset?.padButton;
  if(button===undefined)continue;
  hint.textContent=padButtons[button];
  hint.setAttribute('aria-label',names[button]);
 }
}
const startMenuMarkup=overlay.innerHTML;
let runMode='regular',debugSelection=0,debugOptions=[],immortalMode=false;
const metaAvailable=typeof PfertMeta!=='undefined';
let metaData=metaAvailable?PfertMeta.fresh():null, metaWarning='', metaBosses=0, metaReturn='menu', metaOverlay='', metaSelected='S1', metaZoom=.3, metaPositions={}, metaPan={x:0,y:0}, metaPanReady=false;
let metaTimePoints=0,metaSavedAt=0;
let debugTalents=null,regularTalents=null;
if(metaAvailable){try{const loaded=PfertMeta.load(window.localStorage);metaData=loaded.data;metaWarning=loaded.error||'';}catch(e){metaWarning='Fortschritt kann nicht dauerhaft gespeichert werden.'}}
function metaActualBrowser(){return typeof window.location?.protocol==='string'}
function metaLocks(){
 const locks=window.navigator?.locks||(typeof navigator!=='undefined'?navigator.locks:undefined);
 return locks||undefined;
}
function currentTalents(){
 if(!metaAvailable||regularTalents||!metaActualBrowser())return;
 try{const loaded=PfertMeta.load(window.localStorage);metaData=loaded.data;metaWarning=loaded.error||''}
 catch{metaWarning='Fortschritt kann nicht dauerhaft gespeichert werden.'}
}
function changeTalents(mutation,callback=()=>{},requireLock=false){
 let result;
 try{
  const locks=metaLocks();
  if(regularTalents||!metaActualBrowser()||!locks){
   if(!regularTalents&&metaActualBrowser()&&(requireLock||metaData.version===2||PfertMeta.load(window.localStorage).data.version===2)){
    result={written:false,reason:'lock'};
   }else{
    const next=mutation(metaData);
    if(!next)result={written:false,reason:'rejected'};
    else if(regularTalents){debugTalents=next;result={data:next,written:true,debug:true}}
    else result={data:next,written:PfertMeta.save(window.localStorage,next)};
   }
  }else result=PfertMeta.transact(window.localStorage,locks,mutation);
 }catch{result={written:false,reason:'failed'}}
 const finish=outcome=>{
  if(outcome.data&&(outcome.written||outcome.reason==='rejected')){
   if(metaActualBrowser()&&regularTalents&&!outcome.debug)regularTalents=outcome.data;
   else metaData=outcome.data;
  }
  if(outcome.written)metaWarning='';
  else if(outcome.reason!=='rejected')metaWarning='Fortschritt konnte nicht gespeichert werden. Erneut versuchen oder Browser-Sicherung nutzen.';
  callback(outcome);
  return outcome;
 };
 return result?.then?result.then(finish):finish(result);
}
function exportTalents(){
 currentTalents();
 const file=new Blob([JSON.stringify(PfertMeta.validate(metaData),null,2)],{type:'application/json'});
 const url=URL.createObjectURL(file);
 const link=document.createElement('a');
 link.href=url;
 link.download='pfert-talente.json';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function importTalents(file){
 if(!file||state!=='talents'||regularTalents)return;
 let imported;
 try{imported=PfertMeta.validate(JSON.parse(await file.text()))}catch(error){
  if(state==='talents'&&!regularTalents)overlay.querySelector('.meta-message').textContent='Ungültige Talent-Sicherung.';
  return;
 }
 if(state!=='talents'||regularTalents||!window.confirm('Aktuellen Talentstand durch die Sicherung ersetzen?'))return;
 let errorMessage='';
 await changeTalents(latest=>{
  if(typeof PfertRanch!=='undefined')loadRanch();
  try{return PfertMeta.importBackup(latest,imported,ranchData?.foals.map(item=>item.id)||[],ranchData?.profileId)}
  catch(error){errorMessage=error.message;return null}
 },result=>{
  if(state!=='talents')return;
  renderTalents();
  if(!result.written)overlay.querySelector('.meta-message').textContent=errorMessage||metaWarning;
 });
}
function useDebugTalents(){
 if(!metaAvailable||regularTalents)return;
 regularTalents=metaData;
 metaData=debugTalents??{...metaData,purchased:[...metaData.purchased]};
}
function leaveDebugTalents(){
 if(!regularTalents)return;
 debugTalents=metaData;
 metaData=regularTalents;
 regularTalents=null;
}
function freshTalentBank(){return {through:0,latest:0,bosses:0,force:false,busy:false,retry:0}}
let metaBank=freshTalentBank();
function bankRunTalents(bossPoints=0,finish=false){
 if(!metaAvailable||runMode!=='regular'||regularTalents)return;
 const q=metaBank;
 q.latest=Math.max(q.latest,runTime);q.bosses+=bossPoints;q.force||=finish;
 flushTalentBank(q);
}
function flushTalentBank(q){
 if(q.busy||q.retry>Date.now())return;
 const until=q.latest,elapsed=until-q.through,bosses=q.bosses,forced=q.force;
 if(!elapsed&&!bosses||!forced&&!bosses&&metaData.seconds+elapsed<600&&(!metaActualBrowser()||elapsed<5))return;
 q.busy=true;q.force=false;
 let gain;
 changeTalents(latest=>{gain=PfertMeta.reward(latest,elapsed,bosses);return gain.data},result=>{
  if(result.written){q.through=until;q.bosses-=bosses}
  else {q.retry=Date.now()+750;q.force||=forced}
  q.busy=false;
  if(q===metaBank&&result.written){
   metaSavedAt=q.through;metaTimePoints+=gain.timePoints;metaBosses+=gain.bossPoints;
   if(state==='over'){
    const summary=document.getElementById('run-talent-progress');
    if(summary)summary.textContent=talentProgressText();
    const button=document.getElementById('talents');
    if(button)button.textContent='TALENTBAUM · '+metaData.points+' PUNKTE · T / B';
   }
  }
  if(result.written&&(q.force||q.bosses))flushTalentBank(q);
 });
}
let cachedPurchases=null,ownedTalents=new Set();
const talentCountCache=new Map();
function syncTalentCache(){
 const purchases=metaData?.purchased;
 if(purchases===cachedPurchases)return;
 cachedPurchases=purchases;
 ownedTalents=new Set(purchases);
 talentCountCache.clear();
}
function owns(id){
 syncTalentCache();
 return ownedTalents.has(id);
}
let metaNavigating=false,metaBStart=null,metaBLong=false;
function sellSelectedTalent(){
 const selected=metaSelected;
 changeTalents(latest=>PfertMeta.sell(latest,selected),result=>{
  if(state!=='talents')return;
  if(result.written)renderTalents();
  else if(PfertMeta.rank(metaData,selected)>0)overlay.querySelector('.meta-message').textContent=
   metaWarning||'Dieser Knoten kann nicht entfernt werden, solange dadurch andere gekaufte Knoten vom Start getrennt würden.';
 });
}
function metaCount(prefix,numbers){
 if(!metaAvailable||!metaData)return 0;
 syncTalentCache();
 if(!ownedTalents.size)return 0;
 // A group is a subset of the 23 numbered nodes of one branch.
 let mask=0;
 for(const n of numbers)mask|=1<<n;
 let branch=talentCountCache.get(prefix);
 if(!branch){branch=new Map();talentCountCache.set(prefix,branch)}
 if(branch.has(mask))return branch.get(mask);
 const roots=new Set(numbers.map(n=>PfertMeta.canonical(prefix+'-'+n)));
 let sum=0;
 for(const id of roots)sum+=PfertMeta.rank(metaData,id);
 branch.set(mask,sum);
 return sum;
}
function talentReady(id){return /^S[1-5]$/.test(id)||/^Q(?:[1-9]|10)$/.test(id)||/^(?:A1|A2|A3|V1|V2|V3|K1|K2|K3|B1|B2|B3|W1|W2|W3)-(?:[1-9]|1[0-9]|2[0-3])$/.test(id)}
function showTalents(){
 if(!metaAvailable||(state!=='menu'&&state!=='over'))return;
 currentTalents();
 metaSelected=PfertMeta.nodes.find(talentReady)||'S1';
 metaReturn=state;metaOverlay=overlay.innerHTML;state='talents';metaZoom=0;metaPanReady=false;overlay.classList.remove('game-over');overlay.classList.add('talent-overlay');padBlocked=true;renderTalents();
 overlay.querySelector('[data-id="'+metaSelected+'"]')?.focus?.({preventScroll:true});
}
function talentWheelZoom(zoom,pan,x,y,delta,minZoom=.15){
 const next=clamp(zoom*Math.exp(-delta*.0015),minZoom,1.5),ratio=next/zoom;
 return {zoom:next,pan:{x:x-(x-pan.x)*ratio,y:y-(y-pan.y)*ratio}};
}
// Opaque sample points from the first, wings-up frame of horse-v3.png.
const talentAreas=[['A','Angriff'],['V','Überleben'],['K','Käserausch'],['B','Beute'],['W','Wein']];
const talentClusterSteps={
 1:[177,0],5:[224,0],6:[273,-24],10:[322,-37],
 11:[377,-68],13:[431,-62],14:[372,7],16:[429,-10],
 17:[274,31],20:[337,42],21:[387,52],22:[442,52],23:[485,8]
};
const talentWorld={width:3130,height:2460,scale:Math.sqrt(5)};
function talentClusterPoint(index,radius,side=0){
 const angle=(index-1)*Math.PI*2/15-Math.PI/2;
 return {x:Math.round(talentWorld.width/2+talentWorld.scale*1.18*(Math.cos(angle)*radius-Math.sin(angle)*side)),
  y:Math.round(talentWorld.height/2+talentWorld.scale*(Math.sin(angle)*radius+Math.cos(angle)*side))};
}
let talentLayout;
function layoutTalentNodes(){
 if(talentLayout)return talentLayout;
 const positions={S1:{x:talentWorld.width/2,y:talentWorld.height/2}};
 talentAreas.forEach(([area],i)=>{
  if(i)positions['S'+(i+1)]=talentClusterPoint(i*3+1.5,84);
  for(let branch=1;branch<=3;branch++){
   const index=i*3+branch-1;
   for(const [id,[radius,side]] of Object.entries(talentClusterSteps)){
    positions[area+branch+'-'+id]=talentClusterPoint(index,radius,side);
   }
  }
 });
 for(let i=1;i<=10;i++){
  const id='Q'+i;
  const [a,b]=PfertMeta.edges.filter(edge=>edge.includes(id)).map(edge=>positions[edge.find(node=>node!==id)]);
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2,occupied=Object.values(positions);
  const offsets=[[0,0],[0,-45],[0,45],[-45,0],[45,0],[-42,-42],[42,-42],[-42,42],[42,42],[0,-90],[0,90],[-90,0],[90,0]];
  const [dx,dy]=offsets.find(([dx,dy])=>occupied.every(p=>Math.hypot(p.x-x-dx,p.y-y-dy)>39))??[0,0];
  positions[id]={x:x+dx,y:y+dy};
 }
 return talentLayout=positions;
}
function talentConstellations(positions,owned){
 return talentAreas.map(([area,title],i)=>{
  const titlePoint=talentClusterPoint(i*3+1.5,226);
  const clusters=[0,1,2].map(branch=>{
   const index=i*3+branch,prefix=area+(branch+1),{x,y}=talentClusterPoint(index,380);
   const {x:lx,y:ly}=talentClusterPoint(index,532),angle=(index-1)*24-90;
   const crown=prefix+'-23',active=owned.has(prefix+'-5'),{x:cx,y:cy}=positions[crown];
   return '<g class="meta-cluster'+(active?' active':'')+'">'+
    '<ellipse cx="'+x+'" cy="'+y+'" rx="248" ry="161" transform="rotate('+angle+' '+x+' '+y+')"/>'+
    '<circle class="meta-crown-halo" cx="'+cx+'" cy="'+cy+'" r="39"/>'+
    '<text x="'+lx+'" y="'+ly+'">'+talentTitle(crown)+'</text></g>';
  }).join('');
  return '<g class="meta-sector area-'+area+'">'+clusters+
   '<text class="meta-sector-label" x="'+titlePoint.x+'" y="'+titlePoint.y+'">'+title+'</text></g>';
 }).join('');
}
function talentVisibility(data){
 const owned=new Set(PfertMeta.nodes.filter(id=>PfertMeta.rank(data,id)>0));
 const revealed=new Set(['S1',...owned]);
 for(const [a,b] of PfertMeta.edges){
  if(owned.has(a))revealed.add(b);
  if(owned.has(b))revealed.add(a);
 }
 return {owned,revealed};
}
function talentTitle(id){
 return typeof PfertMetaData==='undefined'?'Talent':PfertMetaData.titles[id];
}
function talentDescription(id,rank){
 if(typeof PfertMetaData==='undefined')return '';
 return PfertMeta.describe(metaData,id,PfertMetaData.descriptions[id],rank);
}
function talentIcon(id){
 if(typeof PfertMetaData==='undefined')return '';
 const paths=PfertMetaData.iconPaths[PfertMetaData.icons[id]];
 return '<svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths.map(path=>'<path d="'+path+'"/>').join('')+'</svg>';
}
function talentDetail(){
 const rank=PfertMeta.rank(metaData,metaSelected),limit=PfertMeta.limit(metaSelected);
 const maxed=rank>=limit;
 const label=maxed?'Maximaler Rang':metaData.points<1?'1 Punkt benötigt':'Kaufen · 1 Punkt';
 return '<div class="meta-emblem area-'+metaSelected[0]+'">'+talentIcon(metaSelected)+'</div>'+
  '<span class="meta-rank">Rang '+rank+' / '+limit+'</span>'+
  '<h3>'+talentTitle(metaSelected)+'</h3>'+
  '<p class="meta-description">'+talentDescription(metaSelected)+'</p>'+
  (rank>0&&!maxed?'<p class="meta-description">Nächster Rang · '+talentDescription(metaSelected,rank+1)+'</p>':'')+
  '<button id="meta-buy" aria-disabled="'+(maxed||metaData.points<1)+'">'+label+'</button>';
}
function talentBonuses(owned){
 if(!owned.size)return '<p>Noch keine Boni freigeschaltet.</p>';
 return '<ul>'+PfertMeta.nodes.filter(id=>owned.has(id)).map(id=>
  '<li><strong>'+talentTitle(id)+'</strong><span>'+talentDescription(id)+'</span></li>'
 ).join('')+'</ul>';
}
function renderTalents(){
 const positions=metaPositions=layoutTalentNodes();
 const {owned,revealed}=talentVisibility(metaData);
 if(!revealed.has(metaSelected))metaSelected='S1';
 const lines=PfertMeta.edges.map(([a,b])=>{
  const type=owned.has(a)&&owned.has(b)?'owned':owned.has(a)||owned.has(b)?'open':'hidden';
  const cross=a.startsWith('Q')||b.startsWith('Q')?' meta-cross-edge':'';
   const rootLink=/^S[2-5]$/.test(a)||a==='S1'&&b==='S2'?' meta-area-edge':'';
  return '<line class="meta-edge-'+type+cross+rootLink+'" x1="'+positions[a].x+'" y1="'+positions[a].y+'" x2="'+positions[b].x+'" y2="'+positions[b].y+'"/>';
 }).join('');
 const locked=PfertMeta.nodes.filter(id=>!revealed.has(id)).map(id=>{
  const {x,y}=positions[id],radius=id.endsWith('-23')?23:PfertMeta.limit(id)>1?7:10;
  return '<circle class="meta-locked area-'+id[0]+'" data-id="'+id+'" cx="'+x+'" cy="'+y+'" r="'+radius+'"/>';
 }).join('');
 const nodes=PfertMeta.nodes.filter(id=>revealed.has(id)).map(id=>{
  const p=positions[id],rank=PfertMeta.rank(metaData,id),limit=PfertMeta.limit(id);
  const status=limit>1?rank+'/'+limit:rank?'✓':'';
  const tier=id.endsWith('-23')?' keystone':id[0]==='S'?' root':limit===1?' notable':' minor';
  return '<button class="meta-node area-'+id[0]+tier+(rank?' owned':' available')+(id===metaSelected?' selected':'')+'" data-id="'+id+
   '" style="left:'+p.x+'px;top:'+p.y+'px" aria-label="'+talentTitle(id)+' · '+(limit>1?'Rang '+status:rank?'Gekauft':'Verfügbar')+'">'+
   talentIcon(id)+'<span aria-hidden="true">'+status+'</span></button>';
 }).join('');
 overlay.innerHTML=
  '<header class="meta-toolbar">'+
   '<button id="meta-back">‹ Zurück</button>'+
   '<h2>Talentbaum</h2>'+
   '<span class="meta-points">'+(regularTalents?'Debug · ':'')+'<b>'+metaData.points+'</b> Talentpunkte</span>'+
  '</header>'+
  '<div class="meta-layout">'+
   '<div class="meta-chart">'+
    '<div id="meta-viewport" class="meta-viewport" aria-label="Talentpfade">'+
     '<div class="meta-map"><div class="meta-world">'+
      '<svg class="meta-paths" width="'+talentWorld.width+'" height="'+talentWorld.height+'" aria-hidden="true">'+
       '<circle class="meta-hub" cx="'+positions.S1.x+'" cy="'+positions.S1.y+'" r="88"/>'+
       '<circle class="meta-hub inner" cx="'+positions.S1.x+'" cy="'+positions.S1.y+'" r="68"/>'+
       talentConstellations(positions,owned)+lines+locked+
      '</svg>'+nodes+
     '</div></div>'+
    '</div>'+
    '<div class="meta-zoom" role="group" aria-label="Zoom">'+
     '<button id="meta-minus" aria-label="Verkleinern">−</button>'+
     '<output class="meta-scale" aria-label="Zoomstufe"></output>'+
     '<button id="meta-plus" aria-label="Vergrößern">+</button>'+
    '</div>'+
   '</div>'+
   '<aside class="meta-panel" aria-label="Talentdetails und Boni">'+
    '<div class="meta-detail">'+talentDetail()+'</div>'+
    '<p class="meta-message" role="status">'+metaWarning+'</p>'+
    '<div class="meta-management">'+
     '<button id="meta-refund">Neu verteilen</button>'+
     '<button id="meta-reset">Fortschritt löschen</button>'+
     (regularTalents?'':'<button id="meta-export">Sicherung herunterladen</button>'+
      '<button id="meta-import">Sicherung laden</button>'+
      '<input id="meta-backup-file" type="file" accept=".json,application/json" hidden>')+
    '</div>'+
    '<section class="meta-bonuses" aria-labelledby="meta-bonuses-title">'+
     '<h3 id="meta-bonuses-title">Freigeschaltete Boni</h3>'+talentBonuses(owned)+
    '</section>'+
   '</aside>'+
  '</div>'+
  '<footer class="meta-controls">'+
   '<span><kbd>↑ ↓ ← →</kbd> / Steuerkreuz wählen</span>'+
   '<span><kbd>Enter</kbd> / '+padHint(0)+' kaufen</span>'+
   '<span>Rechtsklick / '+padHint(1)+' zurückgeben</span>'+
   '<span>Mausrad zoomen · Ziehen verschieben</span>'+
   '<span><kbd>Esc</kbd> / '+padHint(1)+' halten zurück</span>'+
  '</footer>';
 refreshPadHints();
 const viewport=document.getElementById('meta-viewport');
 const map=viewport.querySelector('.meta-map'),world=map.querySelector('.meta-world'),scale=overlay.querySelector('.meta-scale');
 const fitZoom=()=>Math.max(.05,Math.min(viewport.clientWidth/talentWorld.width,viewport.clientHeight/talentWorld.height));
 const centerMap=()=>({x:(viewport.clientWidth-talentWorld.width*metaZoom)/2,y:(viewport.clientHeight-talentWorld.height*metaZoom)/2});
 const place=()=>{
  map.style.left=metaPan.x+'px';
  map.style.top=metaPan.y+'px';
 };
 const updateZoom=()=>{
  world.style.transform='scale('+metaZoom+')';
   world.style.setProperty?.('--talent-sector-font',Math.max(25,12/metaZoom)+'px');
   world.style.setProperty?.('--talent-cluster-font',Math.max(22,11/metaZoom)+'px');
   world.classList?.toggle?.('talent-overview',metaZoom<fitZoom()*1.6);
  scale.textContent=Math.round(metaZoom*100)+' %';
  place();
 };
 if(!metaPanReady){
  const heart=positions.S1;
  metaZoom=owned.size?fitZoom():Math.min(1.5,fitZoom()*1.35);
  metaPan=owned.size?centerMap():{x:viewport.clientWidth/2-heart.x*metaZoom,y:viewport.clientHeight/2-heart.y*metaZoom};
  metaPanReady=true;
 }
 updateZoom();
 const tip=document.createElement('div');
 tip.className='meta-tooltip';
 tip.hidden=true;
 overlay.appendChild(tip);
 const zoomAt=(x,y,delta)=>{
  const minimum=fitZoom();
  const result=talentWheelZoom(metaZoom,metaPan,x,y,delta,minimum);
  metaZoom=result.zoom;
  metaPan=metaZoom===minimum?centerMap():result.pan;
  tip.hidden=true;
  updateZoom();
 };
 let drag=null,didPan=false;
 viewport.addEventListener('dragstart',e=>e.preventDefault());
 viewport.addEventListener('click',e=>{
  if(didPan&&e.detail>0){
   e.preventDefault();
   e.stopPropagation();
  }
 },true);
 viewport.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  didPan=false;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:metaPan.x,py:metaPan.y};
 });
 viewport.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!didPan){
   if(Math.hypot(dx,dy)<5)return;
   didPan=true;
   viewport.setPointerCapture(e.pointerId);
   viewport.classList.add('dragging');
   tip.hidden=true;
  }
  metaPan={x:drag.px+dx,y:drag.py+dy};
  place();
 });
 const stopDrag=e=>{
  if(drag?.id!==e.pointerId)return;
  drag=null;
  viewport.classList.remove('dragging');
 };
 for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,stopDrag);
 viewport.addEventListener('pointerleave',e=>{if(!didPan)stopDrag(e)});
 viewport.addEventListener('wheel',e=>{
  e.preventDefault();
  const bounds=viewport.getBoundingClientRect();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1);
  zoomAt(e.clientX-bounds.left,e.clientY-bounds.top,delta);
 },{passive:false});
 overlay.querySelectorAll('.meta-node, .meta-locked').forEach(node=>{
  const show=()=>{
   if(drag&&didPan)return;
   const bounds=node.getBoundingClientRect(),panel=overlay.getBoundingClientRect();
   const id=node.dataset.id;
   tip.textContent=talentTitle(id)+(revealed.has(id)?'':' · Gesperrt')+' · '+talentDescription(id);
   tip.hidden=false;
   const center=bounds.left+bounds.width/2-panel.left;
   tip.style.left=clamp(center,tip.offsetWidth/2+8,panel.width-tip.offsetWidth/2-8)+'px';
   const above=bounds.top-panel.top-8;
   const top=above>=tip.offsetHeight?above-tip.offsetHeight:bounds.bottom-panel.top+8;
   tip.style.top=clamp(top,8,Math.max(8,panel.height-tip.offsetHeight-8))+'px';
  };
  const hide=()=>tip.hidden=true;
  node.addEventListener('mouseenter',show);
  node.addEventListener('focus',show);
  node.addEventListener('mouseleave',hide);
  node.addEventListener('blur',hide);
 });
 overlay.querySelectorAll('.meta-node').forEach(button=>button.addEventListener('click',()=>{
  metaSelected=button.dataset.id;
  overlay.querySelector('.meta-detail').innerHTML=talentDetail();
  overlay.querySelector('.meta-message').textContent=metaWarning;
  refreshPadHints();
  overlay.querySelectorAll('.meta-node').forEach(n=>n.classList.toggle('selected',n.dataset.id===metaSelected));
  document.getElementById('meta-buy').addEventListener('click',buySelected);
 }));
 const rerender=()=>{if(state==='talents')renderTalents()};
 function buySelected(){const id=metaSelected;if(talentReady(id))changeTalents(latest=>PfertMeta.buy(latest,id),rerender)}
 overlay.querySelectorAll('.meta-node').forEach(button=>{button.addEventListener('click',()=>{if(!metaNavigating)buySelected()});button.addEventListener('contextmenu',e=>{e.preventDefault();metaSelected=button.dataset.id;sellSelectedTalent()})});
 document.getElementById('meta-buy').addEventListener('click',buySelected);
 const zoomSelected=delta=>{
  const selected=metaPositions[metaSelected];
  const x=metaPan.x+selected.x*metaZoom,y=metaPan.y+selected.y*metaZoom;
  const visible=x>=0&&x<=viewport.clientWidth&&y>=0&&y<=viewport.clientHeight;
  zoomAt(visible?x:viewport.clientWidth/2,visible?y:viewport.clientHeight/2,delta);
 };
 document.getElementById('meta-minus').addEventListener('click',()=>zoomSelected(180));
 document.getElementById('meta-plus').addEventListener('click',()=>zoomSelected(-180));
 document.getElementById('meta-refund').addEventListener('click',()=>changeTalents(PfertMeta.refund,rerender));
 document.getElementById('meta-reset').addEventListener('click',()=>{
  let reserved=false;
  if(window.confirm('Gesamten Talentfortschritt unwiderruflich löschen?'))changeTalents(latest=>{
   reserved=Object.keys(latest.foals||{}).length>0;
   return reserved?null:PfertMeta.fresh();
  },()=>{
   rerender();
   if(reserved&&state==='talents')overlay.querySelector('.meta-message').textContent='Pfohlen-Talente zuerst am Hof zurückerstatten.';
  });
 });
 if(!regularTalents){
  const backup=document.getElementById('meta-backup-file');
  document.getElementById('meta-export').addEventListener('click',exportTalents);
  document.getElementById('meta-import').addEventListener('click',()=>backup.click());
  backup.addEventListener('change',()=>{
   const file=backup.files[0];
   backup.value='';
   importTalents(file);
  });
 }
 document.getElementById('meta-back').addEventListener('click',()=>{
  leaveDebugTalents();
  state=metaReturn;
  overlay.classList.remove('talent-overlay');
  if(state==='over')overlay.classList.add('game-over');
  overlay.innerHTML=metaOverlay;
  bindHomeControls();
  padBlocked=true;
 });
}
function moveTalent(dx,dy){
 const p=metaPositions[metaSelected];if(!p)return;
 const neighbors=PfertMeta.edges.filter(edge=>edge.includes(metaSelected)).map(edge=>edge[0]===metaSelected?edge[1]:edge[0]).filter(id=>overlay.querySelector('[data-id="'+id+'"]'));
 const choices=neighbors.map(id=>{const q=metaPositions[id],x=q.x-p.x,y=q.y-p.y,forward=x*dx+y*dy;return {id,forward,score:forward>0?Math.hypot(x,y)/forward*Math.hypot(x,y):Infinity}}).filter(c=>c.forward>0).sort((a,b)=>a.score-b.score);
 if(!choices.length)return;const node=overlay.querySelector('[data-id="'+choices[0].id+'"]');if(node){metaNavigating=true;try{node.click()}finally{metaNavigating=false}const view=document.getElementById('meta-viewport');const pos=metaPositions[choices[0].id];metaPan={x:view.clientWidth/2-pos.x*metaZoom,y:view.clientHeight/2-pos.y*metaZoom};const map=view.querySelector('.meta-map');map.style.left=metaPan.x+'px';map.style.top=metaPan.y+'px';node.focus()}
}
if(metaAvailable){const button=document.getElementById('talents');if(button)button.addEventListener('click',showTalents)}
const roasts=[
 'Fünf Herzen. Und du hast wirklich alle persönlich gegen eine Wand gefahren.',
 'Dein Pfert hat zwei Augen. Offenbar hat keins davon Dienst.',
 'Das war kein Ausweichmanöver. Das war eine sehr engagierte Trefferbestätigung.',
 'Die Gegner wollten kämpfen. Du hast ihnen eine kostenlose Käseverkostung angeboten.',
 'Du fliegender Käseunfall. Selbst die Sucuk schämt sich gerade für dich.',
 'Dein Build hatte Potenzial. Leider saßest du am Steuer.',
 'Ein Teppich hat mehr Fluggefühl. Und der hat nicht einmal Hufe.',
 'Du sammelst Wein, als wäre Können eine Frage des Jahrgangs.',
 'So viele Schüsse. So wenig Überlebenswille beim Ausweichen.',
 'Das Pfert sieht dumm aus. Du musst die Rolle nicht auch noch mitspielen.',
 'Das war taktisch ungefähr auf dem Niveau eines nassen Simits.',
 'Keine Sorge, die Käsebällchen waren gut. Das Problem hing hinten dran.',
 'Der Basar sucht noch einen Türstopper. Mit deinen Reflexen wärst du perfekt.'
];
const comebacks=['Nochmal. Der Basar soll gefälligst vor dir zittern.','Neue Runde. Diesmal bitte neben die Geschosse fliegen.','Eine Runde noch. Irgendwann muss selbst dieses Pfert etwas lernen.','Du kannst das besser. Die Messlatte liegt ja bereits im Keller.'];
function addRage(amount,source){const graze=source==='grazeRage';if(!player||player.overdrive>0||player.metaRageLock>0)return;const before=player.rage;const rate=(1+.015*metaCount('K2',[1,2,3,4,6,7,8,9])+.03*(metaCount('K3',[11,12,14,15,17,18,19])+2*Number(owns('K3-21')))+(graze?.03*metaCount('K3',[1,2,3,4,6,7,8,9]):0))*(owns('S3')?1.06:1)*(owns('K1-23')?.85:1)*(owns('K2-23')?.8:1);player.rage=clamp(player.rage+amount*.5*rate*(1+gearBonus('allRage')+gearBonus(source)),0,100);if(before<100&&player.rage>=100){sound('ready');notice=2;noticeText='KÄSERAUSCH BEREIT · Q'}}
function onPlayfield(s){
 const hw=(s.w||0)/2,hh=(s.h||0)/2;
 return s.x+hw>=0&&s.x-hw<=W&&s.y+hh>=62+cameraY&&s.y-hh<=H+cameraY;
}
function clearRageShots(){
 const warned=boss?.special;
 if(warned&&warned.wait>0&&warned.wait<=.24)warned.overture=true;
 shots=shots.filter(s=>!onPlayfield(s));
}
function activateRage(){
 if(state!=='playing'||passage||inPrecisionFlight()||player.rage<100||player.overdrive>0)return false;
 player.rage=0;
 player.overdrive=rageBaseDuration*(1+.06*metaCount('K1',[5,10])+.06*metaCount('K2',[5,10])+
  .03*(metaCount('K2',[11,12,14,15,17,18,19])+2*Number(owns('K2-21'))))*(owns('K2-23')?2.05:1)*gearFactor('rageDuration');
 player.metaRageMax=player.overdrive;player.metaAfterglow=0;player.metaLightning=1;
 heal(2);player.inv=Math.max(player.inv,owns('K3-13')?.85:.65);
 clearRageShots();
 if(owns('K3-22'))player.inv=Math.max(player.inv,1.5);
 if(owns('K3-23')){player.inv=Math.max(player.inv,3);player.metaRageLock=player.overdrive+5}
 player.rageSweep=new Set(enemies.filter(e=>e.leader&&e.chain?.guards===2));
 try{
  for(const e of enemies)if(e.hp>0&&onPlayfield(e)){
   e.hp=0;death(e);
  }
 }finally{player.rageSweep=null}
 enemies=enemies.filter(e=>e.hp>0);
 ring(player.x,player.y,'#b6f8ff',180);flashes.push({x:player.x,y:player.y,r:100,life:.15,maxLife:.15});
 shake=4;notice=2;noticeText='KÄSERAUSCH!';sound('overdrive');return true;
}

function clock(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')}
function sound(kind,strong=false){if(typeof PfertSound!=='undefined')PfertSound.play(kind,strong)}
function reset(skill=baseSkills[0]){startRun('regular',skill)}
let starRoute=null,nextStarRoute=100,starRouteIndex=0;
let formation=null, arcadeFire=null;
let flightStats;
let ranchData=null,ranchStorage=null,ranchWritable=false,ranchSaveFailed=false,ranchDrop=null;
let ranchRunTime=0,ranchSavedTime=0,ranchSavedScore=0,ranchCheckpointAt=0,ranchCarrierDraw=Infinity,ranchCollectedEgg=null;
const pfohlenCombat=typeof PfertPfohlenCombat==='undefined'?null:PfertPfohlenCombat;
let pfohlenRun=pfohlenCombat?.create();
let ranchActions=[],ranchSelection=0,ranchFoal=0,homeSelection=0,ranchTalentsOpen=false;
let ranchEgg=0,ranchYardTime=0,ranchYardFrame=-1,ranchYardActors=[];
function loadRanch(){
 if(typeof PfertRanch==='undefined')return;
 try{ranchStorage=window.localStorage}catch{}
 const result=PfertRanch.load(ranchStorage);
 ranchData=result.data;ranchWritable=result.writable;
}
function saveRanch(){
 if(!ranchWritable||!ranchData)return false;
 ranchSaveFailed=!PfertRanch.save(ranchStorage,ranchData);
 if(ranchSaveFailed)loadRanch();
 return !ranchSaveFailed;
}
function checkpointRanch(egg=null){
 if(runMode!=='regular'||!player||player.immortal||!ranchWritable)return false;
 const dt=ranchRunTime-ranchSavedTime,points=Math.max(0,score-ranchSavedScore);
 if(!egg&&!dt&&!points)return true;
 ranchCheckpointAt=ranchRunTime;
 const R=PfertRanch;
 for(let attempt=0;attempt<3;attempt++){
  const latest=R.load(ranchStorage);
  if(!latest.writable)break;
  R.advance(latest.data,dt,points);
  if(egg&&!R.collect(latest.data,egg))return false;
  if(!R.save(ranchStorage,latest.data))continue;
  ranchData=latest.data;ranchSavedTime=ranchRunTime;ranchSavedScore=score;ranchSaveFailed=false;
  return true;
 }
 ranchSaveFailed=true;
 return false;
}
function updateRanchClock(dt){
 if(runMode!=='regular'||player.immortal||!ranchWritable||dt<=0)return;
 ranchRunTime+=dt;
 if(ranchRunTime-ranchCheckpointAt>=5)checkpointRanch();
}
function updateEggFind(){
 const egg=ranchDrop;
 if(egg&&!secret&&hit(player,egg)&&checkpointRanch(egg)){
  ranchDrop=null;
  ranchCollectedEgg=egg;
  sound('pickup');ring(egg.x,egg.y,'#f9dfac',42);
  notice=3;noticeText='EI GEFUNDEN · IN DER PFERDERANCH';
 }
}
function selectRanchAction(i,focus=true){
 ranchSelection=(i+ranchActions.length)%ranchActions.length;
 if(focus)document.getElementById(ranchActions[ranchSelection].id)?.focus?.();
}
function showRanch(){
 if(state!=='menu'&&state!=='stage3-entry')return;
 loadRanch();
 if(!ranchData)return;
 currentTalents();
 state='ranch';ranchSelection=0;ranchYardTime=0;padBlocked=true;cancelCharge();
 renderRanch();
 overlay.scrollTop=0;
}
function bindRanchActions(preferredId,focus=true){
 const controls=Array.from(overlay.querySelectorAll('button:not([disabled])'));
 const order=new Map(controls.map((control,i)=>[control.id,i]));
 ranchActions.sort((a,b)=>order.get(a.id)-order.get(b.id));
 ranchActions.forEach(({id,action},i)=>{
  const control=document.getElementById(id);
  control.addEventListener('click',action);
  control.addEventListener('focus',()=>selectRanchAction(i,false));
 });
 const selected=ranchActions.findIndex(action=>action.id===preferredId);
 selectRanchAction(selected===-1?Math.min(ranchSelection,ranchActions.length-1):selected,focus);
}
function openStageThreeEntry(){
 if(state!=='ranch')return;
 loadRanch();
 if(!PfertRanch.standing(ranchData).unlocked){renderRanch();return}
 state='stage3-entry';ranchSelection=0;padBlocked=true;
 overlay.innerHTML='<section class="ranch-panel" aria-labelledby="stage3-title"><header class="ranch-ledger">'+
  '<h2 id="stage3-title">Stage 3</h2><p>Der Zugang ist freigeschaltet. Die Spielinhalte stehen noch aus.</p></header>'+
  '<button id="ranch-close">Zur Pferteranch</button></section>';
 ranchActions=[{id:'ranch-close',action:showRanch}];
 bindRanchActions();
 overlay.scrollTop=0;
}
function backFromRanch(){
 if(state==='stage3-entry')showRanch();
 else goToStartMenu();
}
function drawRanchYard(dt,force=false){
 ranchYardTime+=dt;
 const reduced=!!reducedMotion?.matches;
 const token=reduced?-1-Number(PfertRanchYard.isRain(ranchYardTime)):Math.floor(ranchYardTime*24);
 if(!force&&token===ranchYardFrame)return;
 ranchYardFrame=token;
 const canvas=document.getElementById('ranch-yard');
 const {actors,rain}=PfertRanchYard.draw(canvas.getContext('2d'),ranchData,ranchYardTime,reduced,ranchFoal||ranchEgg);
 ranchYardActors=actors;
 const weather=document.getElementById('ranch-weather');
 const label=rain?'Regenschauer':'Sonnig';
 if(weather.textContent!==label)weather.textContent=label;
}
function selectRanchAnimal(item,hatched){
 const R=PfertRanch,cracking=!hatched&&R.isReady(item);
 let message='';
 if(cracking&&ranchWritable&&R.crackEgg(ranchData,item.id)){
  if(saveRanch()){
   hatched=!ranchData.eggs.some(egg=>egg.id===item.id);
   if(hatched){message='Pfohlen '+item.id+' ist geschlüpft.';sound('pickup')}
  }else message='Der aktuelle Speicherstand wurde neu geladen.';
 }
 if(ranchFoal!==item.id||!hatched)ranchTalentsOpen=false;
 ranchFoal=hatched?item.id:0;
 ranchEgg=hatched?0:item.id;
 renderRanch(message,false);
 const id='ranch-'+(hatched?'foal':'egg')+'-'+item.id;
 const rosterIndex=ranchActions.findIndex(action=>action.id===id);
 if(cracking){
  if(rosterIndex!==-1){
   selectRanchAction(rosterIndex,false);
   document.getElementById(id).focus({preventScroll:true});
  }
  return;
 }
 const detail=document.getElementById('ranch-animal-detail');
 // Match controller direction order to the details currently shown.
 const first=detail.querySelector('button:not([disabled])');
 ranchSelection=first?ranchActions.findIndex(action=>action.id===first.id):
  rosterIndex;
 (first||detail).focus();
}
function changePfohlenTalent(id,node=null){
 let message='';
 changeTalents(latest=>{
  loadRanch();
  const R=PfertRanch;
  if(!ranchWritable||!ranchData?.foals.some(foal=>foal.id===id))return null;
  if(node&&!PfertMeta.canBuyFoal(latest,id,node))return null;
  if(node&&!ranchData.profileId&&(!R.ensureRanchId(ranchData)||!saveRanch())){
   message='Der Talentkauf konnte der Pferteranch nicht zugeordnet werden.';return null;
  }
  return node?PfertMeta.buyFoal(latest,id,node,ranchData.profileId):PfertMeta.refundFoal(latest,id,ranchData.profileId);
 },({written})=>{
  if(state==='ranch')renderRanch(written?'':message||metaWarning||'Der Talentstand oder das Punktguthaben hat sich geändert.');
 },true);
}
function renderRanch(message='',focus=true){
 const R=PfertRanch,data=ranchData;
 const previousId=ranchActions[ranchSelection]?.id;
 ranchActions=[];
 const button=(id,label,action,enabled=true,pressed=null)=>{
  if(enabled)ranchActions.push({id,action});
  return '<button id="'+id+'"'+(enabled?'':' disabled')+(pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+label+'</button>';
 };
 const change=callback=>{
  if(!callback(ranchData))return;
  const saved=saveRanch();
  renderRanch(saved?'':'Der aktuelle Speicherstand wurde neu geladen.');
 };
 const eggProgress=item=>{
  const missingTime=Math.ceil(R.flightGoal-item.flight),missingPoints=R.pointGoal-item.points;
  return '<div class="ranch-brutfortschritt">'+
   '<label><span>Flugzeit · '+(missingTime?'noch '+clock(missingTime):'erreicht')+'</span><progress max="'+R.flightGoal+
   '" value="'+item.flight+'"></progress></label>'+
   '<label><span>Punkte · '+(missingPoints?'noch '+numberLabel.format(missingPoints):'erreicht')+'</span><progress max="'+R.pointGoal+
   '" value="'+item.points+'"></progress></label></div>';
 };
 const animals=(items,hatched)=>items.length?'<ul class="ranch-roster'+(hatched?'':' ranch-egg-list')+'">'+items.map(item=>{
  const tier=R.tierOf(item.tier),kind=hatched?'foal':'egg';
  const selected=(hatched?ranchFoal:ranchEgg)===item.id;
  const ready=!hatched&&R.isReady(item);
  return '<li>'+button('ranch-'+kind+'-'+item.id,(hatched?'Pfohlen ':'Ei ')+item.id+' · '+tier.name,
   ()=>selectRanchAnimal(item,hatched),true,selected)+
   (hatched?'':eggProgress(item)+'<small class="ranch-hatch-status">'+(ready?'Schlupfbereit · '+item.clicks+' / '+R.hatchClicks+' Klicks':'In Brut')+'</small>')+'</li>';
 }).join('')+'</ul>':'<p>'+(hatched?'Noch keine Pfohlen.':'Noch keine Eier in Brut.')+'</p>';
 const standing=R.standing(data);
 const foal=data.foals.find(item=>item.id===ranchFoal),egg=data.eggs.find(item=>item.id===ranchEgg);
 if(!foal)ranchFoal=0;
 if(!egg)ranchEgg=0;
 const care=R.careOf(data,ranchFoal),rank=R.levelOf(care);
 const selectedFoals=R.selectedFoals?.(data)||[];
 const stageThree=button('ranch-stage3','Zugang zu Stage 3 öffnen',openStageThreeEntry,standing.unlocked);
 const back=button('ranch-close','Hauptmenü',goToStartMenu);
 let detail='';
 const animal=foal||egg;
 const traits=animal?R.tierOf(animal.tier).name+' · '+R.palettes[animal.palette].name+' · '+R.patterns[animal.pattern]:'';
 if(egg)detail='<h3>Ei '+egg.id+'</h3><p>'+traits+'</p>'+
  (R.isReady(egg)?'<p>Noch '+(R.hatchClicks-egg.clicks)+' '+(egg.clicks===R.hatchClicks-1?'Klick':'Klicks')+' bis zum Schlupf.</p>':'');
 if(foal){
  const available=ranchWritable;
  const career=R.careers[care.career];
  const attack=pfohlenCombat?'<p>'+pfohlenCombat.shotType(foal.pattern).name+' · '+R.palettes[foal.palette].name+'</p>':'';
  detail+='<h3>Pfohlen '+ranchFoal+' · Stufe '+rank+' / 10</h3><p>'+traits+' · '+care.xp+' EP · '+(rank-1-care.first-care.later)+' freie Skillpunkte</p>'+attack+
   button('ranch-train','Trainieren · 2 Käse',()=>change(d=>R.train(d,ranchFoal)),available&&rank<10&&data.cheese>=2);
  if(career){
   detail+='<p>'+career.name+'</p>'+['first','later'].map((skill,i)=>{
    const cost=care[skill]+1;
    return button('ranch-skill-'+skill,career.skills[i]+' · '+care[skill]+'/2 · '+cost+' Wein',()=>change(d=>R.learn(d,ranchFoal,skill)),
     available&&care[skill]<2&&care.first+care.later<rank-1&&data.wine>=cost&&(i===0||rank>=6&&care.first>0));
   }).join('');
  }else if(rank>=3){
   detail+=Object.entries(R.careers).map(([id,career])=>button('ranch-job-'+id,career.name,
    ()=>change(d=>R.chooseCareer(d,ranchFoal,id)),available)).join('');
  }
  if(R.toggleFoal){
   const id=foal.id,selected=selectedFoals.some(item=>item.id===id),mission=R.missionStatus(data,id);
   detail+='<section class="ranch-adventure"><h4>Flugformation</h4><p>'+
    (selected?'Nimmt am nächsten regulären Run teil.':mission&&!mission.ready?'Auf Expedition und daher noch nicht verfügbar.':'Kann ohne Talente mitfliegen.')+
    '</p>'+button('ranch-join-formation',selected?'Aus Aufstellung nehmen':'Für den nächsten Run auswählen',
    ()=>change(d=>R.toggleFoal(d,id)),available&&R.availableFoal(data,id)&&(selected||selectedFoals.length<3),selected)+'</section>';
   detail+='<section class="ranch-mission"><h4>Expeditionen nach Anatolien</h4>';
   const loot=(n,res)=>n+' '+(res==='cheese'?'Käse':'Wein');
   if(mission){
    detail+='<p>'+R.routes[mission.route].name+' · '+(mission.ready?'zurückgekehrt':'noch '+clock(Math.ceil(mission.remaining))+' aktive Flugzeit')+
     ' · '+loot(mission.amount,mission.resource)+'</p>';
    if(mission.ready)detail+=button('ranch-mission-claim','Beute abholen',()=>change(d=>R.claimMission(d,id)),available&&mission.canClaim);
   }else{
    if(selected)detail+='<p>Erst aus der Flugformation nehmen.</p>';
    detail+=Object.entries(R.routes).map(([route,option])=>{
     const preview=R.previewMission(data,id,route);
     return button('ranch-mission-'+route,option.name+' · '+clock(preview.seconds)+' · '+loot(preview.amount,preview.resource),
      ()=>change(d=>R.startMission(d,id,route)),available&&!selected);
    }).join('');
   }
   detail+='</section>';
   if(metaAvailable&&PfertMeta.foalTalents){
    const walletReady=available&&(!metaActualBrowser()||!!metaLocks())&&(!metaData.ranchId||metaData.ranchId===data.profileId);
    const ranks=PfertMeta.foalRanks(metaData,id),points=Object.values(ranks).reduce((sum,rank)=>sum+rank,0);
    detail+='<section class="ranch-combat-tree"><h4>Kampftalente</h4><p>'+points+' / 100 Ränge · '+metaData.points+
     ' gemeinsame freie Talentpunkte</p>'+button('ranch-combat-tree',ranchTalentsOpen?'Talentbaum schließen':'Talentbaum öffnen',()=>{
      ranchTalentsOpen=!ranchTalentsOpen;renderRanch();
     },true,ranchTalentsOpen);
    if(ranchTalentsOpen){
     if(!walletReady)detail+='<p>Hier können gerade keine Talente sicher gespeichert werden.</p>';
     detail+='<div class="ranch-combat-branches">'+PfertMeta.foalTalents.map(branch=>{
      return '<section><h5>'+branch.name+'</h5>'+branch.nodes.map(node=>button('ranch-talent-'+node.id,
       '<b>'+node.name+' · '+(ranks[node.id]||0)+'/5</b><span>'+node.description+' je Rang</span>',
       ()=>changePfohlenTalent(id,node.id),walletReady&&PfertMeta.canBuyFoal(metaData,id,node.id))).join('')+'</section>';
     }).join('')+'</div>';
     detail+=button('ranch-talent-refund','Ränge zurückerstatten',()=>{
      if(window.confirm('Kampftalente dieses Pfohlens zurückerstatten?'))changePfohlenTalent(id);
     },walletReady&&points>0);
    }
    detail+='</section>';
   }
  }
 }
 const eggs='<h3>Brut · '+data.eggs.length+' / '+R.maxEggs+'</h3>'+animals(data.eggs,false);
 const foals='<h3>Pfohlen · '+data.foals.length+'</h3>'+animals(data.foals,true);
 overlay.classList.add('ranch-overlay');
 overlay.innerHTML='<section class="ranch-panel ranch-home" aria-labelledby="ranch-title">'+
  '<header class="ranch-header"><h2 id="ranch-title">Pferteranch</h2>'+back+'</header>'+
  (R.selectedFoals?'<p class="ranch-formation-summary">Flugformation · '+selectedFoals.length+'/3'+
   (selectedFoals.length?' · '+selectedFoals.map(item=>'Pfohlen '+item.id).join(', ')+' · Gegnerleben +'+
    selectedFoals.length*25+' % · Feindgeschosse +'+selectedFoals.length*10+' %':' · normale Schwierigkeit')+'</p>':'')+
  '<figure class="ranch-scene"><canvas id="ranch-yard" width="'+PfertRanchYard.width+'" height="'+PfertRanchYard.height+
  '" role="img" aria-label="Pixelhof mit Weide, Brutkoppel und Regenunterstand"></canvas>'+
  '<figcaption><span id="ranch-weather"></span><span>'+data.foals.length+' Pfohlen · '+data.eggs.length+
  (data.eggs.length===1?' Ei':' Eier')+'</span></figcaption></figure>'+
  eggs+
  (animal?'<section id="ranch-animal-detail" tabindex="-1" aria-label="Ausgewähltes Tier">'+detail+'</section>':'')+
  (message?'<p role="status">'+message+'</p>':'')+(!ranchWritable||ranchSaveFailed?'<p>Speichern gerade nicht verfügbar.</p>':'')+
  '<div class="ranch-ledger">'+
  '<dl><div><dt>Wein</dt><dd>'+data.wine+'</dd></div><div><dt>Käse</dt><dd>'+data.cheese+'</dd></div>'+
  '<div><dt>Aktive Brutzeit</dt><dd>'+clock(data.active)+'</dd></div><div><dt>Fame</dt><dd>'+standing.fame+' / 100</dd></div>'+
  '<div><dt>Berufe</dt><dd>'+standing.jobs+' / 2</dd></div><div><dt>Ausgebildet</dt><dd>'+standing.trained+' / 3</dd></div></dl>'+
  (standing.unlocked?'<p>Stage 3 freigeschaltet</p>':'<p>Stage 3 gesperrt</p>')+
  stageThree+'</div>'+foals+'</section>';
 const yard=document.getElementById('ranch-yard');
 yard.addEventListener('click',event=>{
  const rect=yard.getBoundingClientRect();
  const x=(event.clientX-rect.left)*yard.width/rect.width,y=(event.clientY-rect.top)*yard.height/rect.height;
  const actor=PfertRanchYard.hit(ranchYardActors,x,y);
  if(actor)selectRanchAnimal(actor.item,actor.hatched);
 });
 drawRanchYard(0,true);
 bindRanchActions(previousId,focus);
}
function startRun(mode,skill=baseSkills[0]){
 if(mode==='regular')loadRanch();
 ranchDrop=null;ranchCollectedEgg=null;ranchRunTime=0;ranchSavedTime=0;ranchSavedScore=0;ranchCheckpointAt=0;
 ranchCarrierDraw=mode==='regular'&&ranchWritable?Math.floor(rand(0,2)):Infinity;
 cameraY=0;
 passage=null;passageQueue=[];
 precisionFlight=null;nextPrecisionAt=precisionStart;precisionQueued=false;precisionRouteIndex=0;
 starRoute=null;starCave=null;nextStarRoute=100;starRouteIndex=0;formation=null;arcadeFire=null;
 flightStats={enemies:0,bosses:0,bestCombo:0,slipstreams:0,deliveries:0};
 if(mode==='regular'){leaveDebugTalents();currentTalents()}
 runMode=mode;metaBank=freshTalentBank();
 if(typeof PfertSound!=='undefined'){PfertSound.wake();PfertSound.startMusic()}
 clearRunGear();
 for(const f of fxPool)f.life=0;
 pausedFrom=null;transition=null;t=0;runTime=0;metaBosses=0;metaTimePoints=0;metaSavedAt=0;level=1;xp=owns('B1-13')?4:0;xpNeeded=10;orbs=[];choices=[];score=0;hearts=MAX_HEARTS;lastRare=null;
 buildCards=null;
 upgrades=Object.fromEntries(cardDefs.map(card=>[card.id,0]));
 player={skill,orbiters:[],x:135,y:H/2,w:40,h:29,inv:0,effects:Array(16).fill(0),weapon:-1,charge:0,charging:false,specials:owns('W1-23')?2:3,specialCount:0,freeSpecialUsed:false,bossSpecialUsed:false,autoCooldown:0,autoAttacks:0,podSide:1,podCooldown:0,muzzle:0,guardFlash:0,attacks:0,rage:owns('K2-13')?30:0,overdrive:0,metaAfterglow:0,chargeCue:false,readyCue:false};
 player.immortal=immortalMode;
 player.fieldPower={dropIn:rand(45,65),queue:[],rockets:0,launchCooldown:0,shield:0,shieldTime:0,beamTime:0};
 enemies=[];bullets=[];shots=[];pickups=[];bossPickups=[];particles=[];deaths=[];rings=[];beams=[];
 hostileShotCount=0;enemyShotBudget=3;bossShotCount=0;
 elementalBursts=[];
 boss=null;firstBossDefeated=false;rareEnemyQueue=[];nextRareEnemy=rand(120,145);spawn=1;spawnIndex=0;drop=8;nextBoss=300;bossCount=0;flash=0;shake=0;levelIndex=0;
 blockerPatrolDelay=rand(95,120);blockerPatrolQueue=[];
 secret=false;secretTime=0;secretType=0;golden=null;goldenAppeared=false;secondAppeared=false;combo=0;comboTime=0;threat=0;arcs=[];flashes=[];notice=0;noticeText='';
 keys.clear();last=0;state='playing';overlay.classList.add('hidden');
 overlay.classList.remove('upgrade-overlay','game-over','debug-overlay','talent-overlay','pause-overlay','gear-overlay','skill-overlay','ranch-overlay');
 if(pfohlenCombat){
  const foals=mode==='regular'&&!player.immortal?(typeof PfertRanch!=='undefined'&&ranchData&&PfertRanch.selectedFoals?.(ranchData)||[]):[];
  const allocations=Object.fromEntries(foals.map(item=>[item.id,metaAvailable&&metaData.ranchId&&metaData.ranchId===ranchData.profileId?PfertMeta.foalRanks?.(metaData,item.id):null]));
  pfohlenRun=pfohlenCombat.create(foals,allocations);
  updatePfohlenMotion(0,true);
 }
}
function cancelCharge(){keys.clear();if(player){player.charging=false;player.charge=0}}
function pauseGame(){
 if(state!=='playing'&&state!=='transition')return;
 checkpointRanch();
 pausedFrom=state;
 state='paused';
 cancelCharge();
 padBlocked=true;padMove={x:0,y:0};
 overlay.classList.remove('hidden');
 overlay.classList.add('pause-overlay');
 renderPauseMenu();
}
function pausePowerUps(){
 const cards=collectedCards();
 const rows=cards.map(({code,title,rank})=>'<li><b>'+code+'</b><span>'+title+'</span><small>Rang '+rank+'</small></li>').join('');
 return '<section class="pause-build" aria-labelledby="pause-build-title"><h3 id="pause-build-title">Power-ups <span>'+cards.length+'</span></h3>'+
  '<div id="pause-build-list">'+(rows?'<ul tabindex="0">'+rows+'</ul>':'<p>In dieser Runde bisher keine Power-ups gesammelt.</p>')+'</div></section>';
}
function renderPauseMenu(){
 pauseView='main';
 overlay.classList.remove('gear-overlay');
 overlay.innerHTML='<h2 id="pause-title">Pause</h2><div class="pause-actions">'+
  '<button id="resume">Fortsetzen</button><button id="gear-open">Ausrüstung</button><button id="end-run">Runde beenden</button></div>'+
  pausePowerUps()+
  '<button id="fx-level">Effekte · '+fxNames[fxLevel]+'</button>'+
  '<label class="music-volume">Musiklautstärke <input id="music-volume" type="range" min="0" max="100" step="1"></label>'+
  '<p class="hint">Esc oder Controller '+padHint(9)+' zum Fortsetzen</p>'+
  '<p class="hint pad-only">Steuerkreuz ↑ / ↓ wählt · ← / → regelt Musik</p>';
 const volume=document.getElementById('music-volume');
 volume.value=Math.round((typeof PfertSound==='undefined' ? .32 : PfertSound.musicVolume)*100);
 volume.addEventListener('input',()=>applyMusicVolume(volume));
 bindGearActions([
  {id:'resume',run:resumeGame},{id:'gear-open',run:renderGearInventory},
  {id:'end-run',run:confirmEndRun},{id:'music-volume'},{id:'fx-level',run:cycleFx}
 ]);
}
function applyMusicVolume(volume){
 if(typeof PfertSound!=='undefined')PfertSound.musicVolume=Number(volume.value)/100;
}
function confirmEndRun(){
 pauseView='confirmEnd';
 overlay.innerHTML='<h2>Runde beenden?</h2><p>Du siehst deine Rundenauswertung. Die Runde zählt nicht für die Punktetafel.</p>'+
  '<div class="pause-actions"><button id="keep-run">Zurück zur Pause</button><button id="confirm-end">Runde beenden</button></div>';
 bindGearActions([{id:'keep-run',run:renderPauseMenu},{id:'confirm-end',run:()=>end(false)}]);
}
function gearDetails(item,showSlot=true){
 const rarity=gearRarities[item.rarity];
 const effects=Object.entries(item.effects).map(([stat,value])=>{
  const magnitude=flatGearEffects.has(stat)?numberLabel.format(Math.abs(value)):
   stat==='criticalChance'?numberLabel.format(Math.abs(value)*100):percent(Math.abs(value));
  return '<span>'+(value<0?'−':'+')+magnitude+' '+gearEffectLabels[stat]+'</span>';
 }).join('');
 return '<span class="gear-details" style="--gear-color:'+rarity.color+'"><strong>'+item.name+
  '</strong><small>'+rarity.label+(showSlot?' · '+gearSlots[item.slot].label:'')+'</small>'+effects+'</span>';
}
function gearButton(id,label,item){
 return '<button id="'+id+'" class="gear-option"><span class="gear-action">'+label+'</span>'+(item?'<span class="gear-slot">'+gearSlots[item.slot].label+'</span>'+gearDetails(item,false):'')+'</button>';
}
function bindGearActions(actions,selection=0){
 gearActions=actions;
 actions.forEach(({id,run},index)=>{
  const button=document.getElementById(id);
  if(run)button.addEventListener('click',()=>run());
  button.addEventListener('focus',()=>selectGearAction(index,false));
 });
 refreshPadHints();
 selectGearAction(selection);
}
function selectGearAction(index,focus=true){
 gearSelection=(index+gearActions.length)%gearActions.length;
 gearActions.forEach(({id},i)=>document.getElementById(id).classList.toggle?.('gear-selected',i===gearSelection));
 if(pauseView==='inventory'){
  for(const slot of Object.keys(gearSlots)){
   document.getElementById('gear-worn-'+slot).classList.toggle?.('gear-target',gearActions[gearSelection].slot===slot);
  }
 }
 if(focus)document.getElementById(gearActions[gearSelection].id).focus?.();
}
function renderGearInventory(selection=0){
 pauseView='inventory';
 overlay.classList.add('gear-overlay');
 const worn=Object.entries(gearSlots).map(([slot,{label}])=>
  '<div id="gear-worn-'+slot+'" class="gear-tile"><b>'+label+'</b>'+
  (wornGear[slot]?gearDetails(wornGear[slot]):'<small>Frei</small>')+'</div>').join('');
 const reserve=Array.from({length:gearBagCapacity},(_,index)=>gearBag[index]?
  gearButton('gear-bag-'+index,'Ausrüsten',gearBag[index]):'<div class="gear-tile"><small>Frei</small></div>').join('');
 overlay.innerHTML='<div class="gear-panel"><h2>Ausrüstung</h2><h3>Getragen</h3><div class="gear-grid gear-worn">'+worn+
  '</div><h3>Rucksack · '+gearBag.length+' / '+gearBagCapacity+'</h3><div class="gear-grid">'+reserve+
  '</div><div class="gear-footer">'+gearButton('gear-back','Zurück')+
  '<p class="hint">Pfeiltasten oder Steuerkreuz · Enter oder '+padHint(0)+' zum Ausrüsten</p></div></div>';
 const actions=gearBag.map((item,index)=>({id:'gear-bag-'+index,slot:item.slot,run:()=>{
  gearBag[index]=wornGear[item.slot];
  equipGear(item);
  renderGearInventory(index);
 }}));
 actions.push({id:'gear-back',run:renderPauseMenu});
 bindGearActions(actions,selection);
}
function openGearLoot(item){
 pausedFrom='playing';state='paused';pauseView='loot';
 cancelCharge();padBlocked=true;padMove={x:0,y:0};
 overlay.classList.remove('hidden');
 overlay.classList.add('pause-overlay','gear-overlay');
 const choices=gearBag.map((stored,index)=>gearButton('gear-replace-'+index,'Im Rucksack ersetzen',stored)).join('');
 overlay.innerHTML='<div class="gear-panel"><h2>Rucksack voll</h2><div class="gear-comparison">'+
  '<div class="gear-tile"><b>Neuer Fund</b>'+gearDetails(item)+'</div>'+
  '<div class="gear-tile"><b>Getragen</b>'+gearDetails(wornGear[item.slot])+'</div></div>'+
  '<div class="gear-grid">'+choices+'</div><div class="gear-footer">'+
  gearButton('gear-equip','Getragenes Item ersetzen')+gearButton('gear-discard','Fund zurücklassen')+
  '</div><p class="hint">Pfeiltasten oder Steuerkreuz · Enter oder '+padHint(0)+' zum Bestätigen</p></div>';
 const actions=gearBag.map((stored,index)=>({id:'gear-replace-'+index,run:()=>{
  gearBag[index]=item;acknowledgeGear(item);resumeGame();
 }}));
 actions.push({id:'gear-equip',run:()=>{equipGear(item);acknowledgeGear(item);resumeGame()}},
  {id:'gear-discard',run:resumeGame});
 bindGearActions(actions,actions.length-1);
}
function backFromGear(){
 if(pauseView==='inventory'||pauseView==='confirmEnd')renderPauseMenu();
 else resumeGame();
}
function resumeGame(){
 if(state!=='paused')return;
 state=pausedFrom;
 pausedFrom=null;
 cancelCharge();
 padBlocked=true;padMove={x:0,y:0};
 last=0;
 pauseView='main';gearActions=[];gearSelection=0;
 overlay.classList.add('hidden');
 overlay.classList.remove('pause-overlay','gear-overlay');
}
function pauseOnFocusLoss(){
 cancelCharge();
 padBlocked=true;padMove={x:0,y:0};
 pauseGame();
}
const contracts=[
 'Ohne Käsezettel',
 '120 Sekunden ohne Wein · EP-Explosion für etwa eine Stufe',
 'Ersten Boss mit mindestens 4 Herzen besiegen · '+bossContractGear.name+' (+15 % Feuerrate, +12 % Bossschaden)'
];
const contractOrbCount=8,contractOrbBurstTime=.55;
let contractSelection=0;
function cycleContract(){
 contractSelection=(contractSelection+1)%contracts.length;
 document.getElementById('contract').textContent=contracts[contractSelection]+' · C / X';
}
function settleContract(won){
 const contract=player.contract;
 player.contract=0;
 if(!won||!contract)return;
 let reward;
 if(contract===1){
  const value=xpNeeded/(contractOrbCount*1.25*orbXpMultiplier);
  for(let i=0;i<contractOrbCount;i++){
   const orb=dropOrb(player.x,player.y,value,0,'normal',2);
   orb.contractAngle=i*2*Math.PI/contractOrbCount;
  }
  ring(player.x,player.y,'#a9edd3',64);
  particle(player.x,player.y,'#a9edd3',24);
  reward='EP-Explosion · 8 Orbs';
 }else{
  gearDrops.push({item:bossContractGear,x:player.x,y:player.y,w:30,h:30,life:Infinity,returning:secret});
  reward=bossContractGear.name;
 }
 player.contractReward={text:reward,until:runTime+4};
 sound('ready');
}
let skillSelection=0,lastChosenSkill=0,skillReturn;
function chooseBaseSkill(index){
 if(state!=='skill'||!baseSkills[index])return;
 lastChosenSkill=index;
 reset(baseSkills[index]);player.contract=contractSelection;
}
function selectBaseSkill(index,focus=true){
 skillSelection=(index+baseSkills.length)%baseSkills.length;
 baseSkills.forEach((_,i)=>document.getElementById('skill-'+i)?.classList.toggle?.('selected',i===skillSelection));
 if(focus)document.getElementById('skill-'+skillSelection)?.focus?.();
}
function showBaseSkills(){
 if(state!=='menu'&&state!=='over')return;
 contractSelection=0;
 skillReturn={state,markup:overlay.innerHTML};
 state='skill';padBlocked=true;cancelCharge();
 overlay.classList.remove('game-over');
 overlay.classList.add('skill-overlay');
 overlay.innerHTML='<h2>Basisskill wählen</h2><div class="skill-options">'+baseSkills.map((skill,i)=>
  '<button id="skill-'+i+'" class="skill-option skill-'+skill.id+'"><span class="skill-icon" aria-hidden="true">'+skill.icon+
  '</span><strong>'+skill.title+'</strong><span>'+skill.desc+'</span>'+
  (metaAvailable?'<span class="skill-talent">Talentbonus · '+skill.talents.map(id=>talentTitle(id)+(owns(id)?' ✓':'')).join(' / ')+'</span>':'')+'</button>').join('')+
  '</div><button id="contract">Ohne Käsezettel · C / X</button><p class="hint">Klicken oder Pfeile + Enter · Steuerkreuz + '+padHint(0)+'</p><button id="skill-back">Zurück</button>';
 refreshPadHints();
 baseSkills.forEach((_,i)=>{
  const button=document.getElementById('skill-'+i);
  button.addEventListener('click',()=>chooseBaseSkill(i));
  button.addEventListener('focus',()=>selectBaseSkill(i,false));
 });
 document.getElementById('contract')?.addEventListener('click',cycleContract);
 document.getElementById('skill-back').addEventListener('click',closeBaseSkills);
 selectBaseSkill(lastChosenSkill);
}
function closeBaseSkills(){
 state=skillReturn.state;
 overlay.classList.remove('skill-overlay');
 if(state==='over')overlay.classList.add('game-over');
 overlay.innerHTML=skillReturn.markup;
 padBlocked=true;bindHomeControls();
 document.getElementById(state==='menu'?'start':'again')?.focus?.({preventScroll:true});
}
function bindHomeControls(){
 document.getElementById('result-home')?.addEventListener('click',goToStartMenu);
 document.getElementById('ranch')?.addEventListener('click',showRanch);
 if(state==='menu'&&typeof PfertRanch!=='undefined'){
  ['start','ranch','talents'].forEach((id,i)=>document.getElementById(id)?.addEventListener('focus',()=>{homeSelection=i}));
 }
 document.getElementById('inspect-hit')?.addEventListener('click',showHitFrame);
 refreshPadHints();
 document.getElementById(state==='menu'?'start':'again')?.addEventListener('click',showBaseSkills);
 document.getElementById('talents')?.addEventListener('click',showTalents);
}
function goToStartMenu(){
 leaveDebugTalents();
 if(typeof PfertSound!=='undefined')PfertSound.stopMusic();
 state='menu';runMode='regular';player=null;boss=null;pfohlenRun=pfohlenCombat?.create();homeSelection=0;cameraY=0;precisionFlight=null;
 overlay.classList.remove('game-over','debug-overlay','skill-overlay','ranch-overlay','pause-overlay','gear-overlay','hidden');
 overlay.innerHTML=startMenuMarkup;
 cancelCharge();padBlocked=true;bindHomeControls();
}
function selectDebugOption(direction){
 debugSelection=(debugSelection+direction+debugOptions.length)%debugOptions.length;
 debugOptions.forEach((option,i)=>document.getElementById(option.id)?.classList.toggle?.('debug-selected',i===debugSelection));
}
function startDebugRun(){
 if(debugTalents)useDebugTalents();
 startRun('debug');
 padBlocked=true;
 notice=4;noticeText='DEBUG · NUM 1 PUNKTE · NUM 2–9 BOSSE';
}
function debugBossJump(which,machine=false){
 boss=null;golden=null;bullets=[];beams=[];orbs=[];bossPickups=[];pickups=[];
 cancelCharge();player.inv=2;
 player.bossChillUntil=player.bossShockUntil=player.bossDreadUntil=0;
 if(which<=6||which===9){
  secret=false;secretType=0;secretTime=0;
  bossCount=machine?which+3:which===9?0:which-2;
  nextBoss=Math.max(t,nextBoss);startBoss(which===9);
 }else{
  secret=true;secretType=which-6;secretTime=secretType===1?45:60;startRuhrBoss();
 }
}
function grantDebugTalentPoints(){
 if(!metaAvailable)return;
 if(state==='debugResult')goToStartMenu();
 const atHome=state==='menu'||state==='over';
 const openTalentTree=state==='talents'||atHome;
 if(openTalentTree||runMode==='debug'){
  if(runMode==='debug')useDebugTalents();
  changeTalents(latest=>({...latest,points:latest.points+360}),()=>{
   if(atHome&&['menu','over'].includes(state))showTalents();
   else if(state==='talents')renderTalents();
   else{notice=3;noticeText='DEBUG · +360 TALENTPUNKTE'}
  });
  return;
 }else{
  const base=debugTalents??metaData;
  debugTalents={...base,points:base.points+360};
 }
 if(atHome)showTalents();
 else if(state==='talents')renderTalents();
 else{notice=3;noticeText='DEBUG · +360 TALENTPUNKTE'}
}
function finishUnranked(){
 state='debugResult';boss=null;shots=[];
 cancelCharge();padBlocked=true;
 overlay.classList.remove('hidden','upgrade-overlay','game-over','pause-overlay','gear-overlay');
 overlay.classList.add('debug-overlay');
 const title='Debug-Runde beendet';
 const recap=clock(runTime);
 const lastHit=typeof damageSummary==='function'?damageSummary():'';
 overlay.innerHTML='<h2>'+title+'</h2><p>'+recap+'</p>'+lastHit+
  '<div class="debug-actions"><button id="debug-retry">Erneut starten</button><button id="debug-exit">Hauptmenü</button></div>';
 debugOptions=[
  {id:'debug-retry',action:startDebugRun},
  {id:'debug-exit',action:goToStartMenu}];
 debugSelection=0;selectDebugOption(0);
 for(const option of debugOptions)document.getElementById(option.id).addEventListener('click',option.action);
}
bindHomeControls();
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='NumpadDivide'&&(state==='menu'||state==='ranch')){
  e.preventDefault();
  if(e.repeat)return;
  if(state==='menu')showRanch();
  if(state!=='ranch')return;
  loadRanch();
  if(!ranchWritable){renderRanch('Speichern gerade nicht verfügbar.');return}
  if(!PfertRanch.addDebugFoals(ranchData)){
   renderRanch('Für drei weitere Pfohlen fehlt Platz im Ranch-Bestand.');
   return;
  }
  const saved=saveRanch();
  renderRanch(saved?'Debug: Drei Pfohlen hinzugefügt.':'Der aktuelle Speicherstand wurde neu geladen.');
  return;
 }
 const menuDirection=['ArrowDown','ArrowRight'].includes(e.code)?1:['ArrowUp','ArrowLeft'].includes(e.code)?-1:0;
 if(state==='ranch'||state==='stage3-entry'){
  if(e.code==='Escape'&&!e.repeat)backFromRanch();
  else if(e.code==='Enter'&&e.repeat)e.preventDefault();
  else if(menuDirection){e.preventDefault();selectRanchAction(ranchSelection+menuDirection)}
  return;
 }
 if(state==='menu'&&menuDirection&&typeof PfertRanch!=='undefined'){
  e.preventDefault();selectHome(homeSelection+menuDirection);return;
 }
 if(state==='inspect'){if(e.code==='Escape'||e.code==='KeyL')closeHitFrame();return}
 if(state==='over'&&(e.code==='KeyL'||e.code==='Enter'&&e.target?.id==='inspect-hit')){e.preventDefault();showHitFrame();return}
 if(state==='encore'){
  if(!e.repeat&&(e.code==='Escape'||e.code==='Enter'&&e.target?.id==='victory-home')){
   e.preventDefault();end(false,true);goToStartMenu();
  }
  return;
 }

 if(e.code==='Numpad0'){
  if(state==='menu'){
   e.preventDefault();
   if(!e.repeat)immortalMode=!immortalMode;
  }
  return;
 }
 if(/^Numpad[1-9]$/.test(e.code)){
  e.preventDefault();
  if(e.repeat)return;
  const which=Number(e.code.slice(-1));
  if(which===1)grantDebugTalentPoints();
  else{
   if(runMode!=='debug'||state!=='playing')startDebugRun();
   debugBossJump(which,e.shiftKey&&(which===2||which===3));
  }
  return;
 }
 if(e.code==='KeyM'||e.code==='KeyN'){
  if(e.repeat)return;
  if(e.code==='KeyN'){
   if(typeof PfertSound!=='undefined')noticeText=PfertSound.toggleMusic()?'MUSIK AN':'MUSIK AUS';
  }else if(typeof PfertSound!=='undefined'){
   noticeText=PfertSound.toggle()?'SOUNDEFFEKTE AUS':'SOUNDEFFEKTE AN';
  }
  notice=1;return;
 }
 if(state==='paused'){
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)backFromGear()}
  else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&e.target?.id!=='music-volume'){
   e.preventDefault();
   if(!e.repeat)selectGearAction(gearSelection+(['ArrowDown','ArrowRight'].includes(e.code)?1:-1));
  }else if((e.code==='Enter'||e.code==='Space')&&e.target?.id!=='music-volume'){
   e.preventDefault();
   if(!e.repeat)gearActions[gearSelection]?.run?.();
  }
  return;
 }
 if((state==='playing'||state==='transition')&&e.code==='Escape'){
  e.preventDefault();if(!e.repeat)pauseGame();return;
 }
 if(!e.repeat&&(state==='menu'||state==='over')){
  if(state==='over'&&(e.code==='Escape'||e.code==='Enter'&&e.target?.id==='result-home')){
   e.preventDefault();goToStartMenu();return;
  }
  if(e.code==='F9'&&e.shiftKey){e.preventDefault();startDebugRun();return}
 }
 if(state==='debugResult'){
  if(e.repeat)return;
  if(e.code==='Escape'){goToStartMenu();e.preventDefault()}
  else if(e.code==='Enter'){
   if(e.target?.tagName!=='BUTTON'){e.preventDefault();debugOptions[debugSelection].action()}
  }else if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.code)){
   e.preventDefault();selectDebugOption(e.code==='ArrowDown'||e.code==='ArrowRight'?1:-1);
   document.getElementById(debugOptions[debugSelection].id)?.focus?.();
  }
  return;
 }
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();
 if(state==='transition')return;
 if(state==='talents'){if(!e.repeat){if(e.code==='ArrowLeft')moveTalent(-1,0);else if(e.code==='ArrowRight')moveTalent(1,0);else if(e.code==='ArrowUp')moveTalent(0,-1);else if(e.code==='ArrowDown')moveTalent(0,1);else if(e.code==='Enter'&&!e.target?.closest?.('button:not(.meta-node)')){e.preventDefault();document.getElementById('meta-buy').click()}else if(e.code==='Escape')document.getElementById('meta-back').click()}return}
 if(state==='skill'){
  if(!e.repeat){
   if(e.code==='Escape')closeBaseSkills();
   else if(e.code==='KeyC'||e.code==='Enter'&&e.target?.id==='contract'){e.preventDefault();cycleContract()}
   else if(e.code==='Enter'){e.preventDefault();if(e.target?.id==='skill-back')closeBaseSkills();else chooseBaseSkill(skillSelection)}
   else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
    const step=e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:e.code==='ArrowUp'?-2:2;
    selectBaseSkill(skillSelection+step);
   }
  }
  return;
 }
 if(state==='upgrade'){if(!e.repeat){if(/^Digit[123]$/.test(e.code))chooseCard(Number(e.code.slice(-1))-1);else if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code))selectCard(selectedCard+((e.code==='ArrowRight'||e.code==='KeyD')?1:-1));else if(e.code==='Enter'){e.preventDefault();chooseCard(selectedCard)}}return}
 if(state==='playing'&&/^(?:Space|Key[WASDQ]|Arrow(?:Up|Down|Left|Right))$/.test(e.code))lastFlightInput='keyboard';
 keys.add(e.code);
 if(e.code==='Space'&&!e.repeat&&state==='playing')fireSpecial();
 if(e.code==='KeyE'&&!e.repeat&&state==='playing'){lastFlightInput='keyboard';aimSweeper()}
 if(e.code==='KeyQ'&&!e.repeat)activateRage();
 if(e.code==='KeyT'&&!e.repeat&&(state==='menu'||state==='over'))showTalents();

 if(e.code==='Enter'&&!e.repeat&&(state==='menu'||state==='over')&&!['talents','ranch'].includes(e.target?.id)){e.preventDefault();showBaseSkills()}
});
window.addEventListener('keyup',e=>{
 keys.delete(e.code);
});
function checkpointRunTalents(){
 checkpointRanch();
 if(player&&runTime>metaSavedAt)bankRunTalents(0,true);
}
window.addEventListener('pagehide',checkpointRunTalents);
window.addEventListener('blur',pauseOnFocusLoss);
document.addEventListener?.('visibilitychange',()=>{
 if(typeof PfertSound!=='undefined')PfertSound.setMusicHidden(!!document.hidden);
 if(document.hidden){checkpointRunTalents();pauseOnFocusLoss()}
});
function drawCard(pool){
 const weights=pool.map(card=>specialCards.has(card.id)?1:4);
 let roll=rand(0,weights.reduce((sum,weight)=>sum+weight,0));
 const index=weights.findIndex(weight=>(roll-=weight)<0);
 return pool.splice(index,1)[0];
}
function offerCards(){
 const canHeal=heartsAfterHealing(1)>hearts;
 const laserBuild=player.skill.id==='laser';
 const hasProjectiles=!laserBuild||projectileSources.some(id=>upgrades[id]>0);
 const available=cardDefs.filter(({id,max})=>upgrades[id]<max&&
  (id!=='healing'||canHeal)&&(id!=='echo'||!upgrades.echoForge)&&
  (!laserBuild||(!specialCards.has(id)&&id!=='bounceCrust'))&&
  (hasProjectiles||!projectileCards.has(id)));
 const pool=available.filter(card=>!card.repeatable&&!card.rare);
 const rarePool=available.filter(card=>card.rare&&runTime>=120&&card.requires.every(group=>group.some(id=>upgrades[id]>0)));
 if(pool.length<3)pool.push(...available.filter(card=>card.repeatable));
 const companions=pfohlenRun?.units.length?pfohlenCombat.offer(pfohlenRun,{
  hasElement:player.skill.id==='element'||player.skill.id==='salvo'||!!weaponElements[activeWeapon()]||
   upgrades.frost>0||upgrades.ember>0||upgrades.chain>0,
  time:runTime
 }):[];
 if(!pool.length&&!rarePool.length&&!companions.length)return;
 choices=[];
 const regularChoices=3-companions.length;
 const firstAttack=level<=5&&upgrades.damage+upgrades.multiShot+upgrades.seekShot<2?
  pool.filter(card=>['damage','multiShot','seekShot'].includes(card.id)):[];
 const healing=hearts<=maxHearts()-2&&available.find(card=>card.id==='healing');
 if(healing){
  choices.push(healing);
  const index=pool.indexOf(healing);
  if(index>=0)pool.splice(index,1);
 }
 const remaining=regularChoices-choices.length;
 if(rarePool.length&&remaining>(firstAttack.length?1:0)){
  const weighted=rarePool.flatMap(card=>Array(card.id===lastRare?1:3).fill(card));
  const rare=weighted[Math.floor(rand(0,weighted.length))];
  if(!specialCards.has(rare.id)||Math.random()<.25){choices.push(rare);lastRare=rare.id}
 }
 if(firstAttack.length&&choices.length<regularChoices){
  const card=drawCard(firstAttack);
  choices.push(card);pool.splice(pool.indexOf(card),1);
 }
 while(choices.length<regularChoices&&pool.length){
  const preferred=choices.length===regularChoices-1&&!choices.some(card=>!card.foalId&&player.skill.cards.includes(card.id))?
   pool.filter(card=>player.skill.cards.includes(card.id)):[];
  const card=drawCard(preferred.length?preferred:pool);
  if(preferred.length)pool.splice(pool.indexOf(card),1);
  choices.push(card);
 }
 choices.push(...companions);
 state='upgrade';selectedCard=0;padBlocked=true;cancelCharge();overlay.classList.remove('hidden');overlay.classList.add('upgrade-overlay');
 sound('levelUp');
 overlay.innerHTML='<h2>Verbesserung wählen</h2><div class="cards">'+choices.map(cardButton).join('')+'</div><p class="hint">Klicken, 1 / 2 / 3 oder Pfeile / A D + Enter · Controller: Steuerkreuz + '+padHint(2)+'</p>';
 refreshPadHints();
 choices.forEach((_,i)=>{
  const button=document.getElementById('card-'+i);
  button.addEventListener('click',()=>chooseCard(i));
  button.addEventListener('focus',()=>selectCard(i,false));
 });
 selectCard(0);
}
function selectCard(i,focus=true){
 if(!choices.length)return;
 selectedCard=(i+choices.length)%choices.length;
 choices.forEach((_,j)=>document.getElementById('card-'+j).classList.toggle?.('selected',j===selectedCard));
 if(focus)document.getElementById('card-'+selectedCard).focus?.();
}
function chooseCard(i){
 if(state!=='upgrade'||!choices[i])return;
 buildCards=null;
 const card=choices[i];
 if(card.foalId){if(!pfohlenCombat.choose(pfohlenRun,card))return}
 else upgrades[card.id]++;
 if(card.id==='healing')heal(1);sound(card.rare?'synergy':'card');xp-=xpNeeded;level++;xpNeeded=nextLevelCost(xpNeeded,level);choices=[];state='playing';cancelCharge();
 overlay.classList.add('hidden');overlay.classList.remove('upgrade-overlay');notice=2.4;noticeText=card.title.toUpperCase()+
  (card.foalId?' · PFOHLEN '+card.foalId:' · RANG '+upgrades[card.id]);if(xp>=xpNeeded)offerCards();
}
function activeWeapon(){
 if(player.weapon>=0)return player.effects[player.weapon]>0?player.weapon:-1;
 return player.effects.findIndex(v=>v>0);
}
function hit(a,b,inset=0){return Math.abs(a.x-b.x)<(a.w+b.w-inset)/2&&Math.abs(a.y-b.y)<(a.h+b.h-inset)/2}
function chargeLimit(){return Math.max(.25,1.5*Math.pow(.91,upgrades.charge)*Math.pow(.99,upgrades.tempo))}
function gearAttackFactor(stat){
 return 1+gearBonus(stat)+(player.overdrive>0?gearBonus('rageDamage'):0)+
  (hearts===maxHearts()?gearBonus('fullDamage'):0)+(hearts<=2?gearBonus('lowDamage'):0);
}
function runDamageBase(){
 return 1.5*playerHitDamage*runScale('damage')*(owns('S1')?1.06:1)*
  cardValues.damage(upgrades.damage)*(1+cardValues.mastery(upgrades.mastery));
}
function damage(base,hasWine=activeWeapon()>=0,applyGearDamage=true){
 const rageBonus=.03*(metaCount('K1',[1,2,3,4,6,7,8,9,11,12,14,15,17,18,19])+2*Number(owns('K1-21')));
 const raging=player.overdrive>0,opening=owns('K2-20')&&player.metaRageMax-player.overdrive<2;
 const rageFactor=raging?1.35*(1+rageBonus)*(opening?1.30:1):player.metaAfterglow>0?1.35:1;
 const low=hearts<=2?1+.03*metaCount('V3',[1,2,3,4,6,7,8,9])+(owns('V3-13')?.30:0)+
  (owns('V3-23')?1.20:0)+(hearts<=1&&owns('V3-22')?.45:0):1;
 const criticalChance=cardValues.critical(upgrades.critical)+.03*metaCount('A2',[5,10])+
  (owns('A2-22')?.12:0)+gearBonus('criticalChance');
 metaLastCritical=Math.random()<Math.min(1,criticalChance);
 const criticalFactor=metaLastCritical?2+.06*(metaCount('A2',[11,12,14,15,17,18,19])+2*Number(owns('A2-21')))+
  (owns('A2-23')?1.50:0)+gearBonus('criticalDamage'):(owns('A2-23')?.85:1);
 const wineFactor=hasWine?1+.06*metaCount('W2',[5,10])+
  .03*(metaCount('W2',[11,12,14,15,17,18,19])+2*Number(owns('W2-21'))):1;
 const revengeFactor=1+(owns('Q1')?.09:0)+(player.metaRevenge>0?.30:0);
 return runDamageBase()*base*rageFactor*low*(owns('Q10')&&raging?2:1)*revengeFactor*
  wineFactor*criticalFactor*(applyGearDamage?gearAttackFactor():1);
}
function heartsAfterHealing(amount,multiplier=1){
 if(owns('V3-23')&&hearts<=2)amount=Math.round(amount)*.5;
 if(player?.bossDreadUntil>runTime)multiplier*=.5;
 return Math.min(maxHearts(),hearts+amount*multiplier);
}
function heal(amount,multiplier){hearts=heartsAfterHealing(amount,multiplier)}
function particle(x,y,col,n=7,speed=1){
 for(let i=0;i<n&&particles.length<260;i++){let life=rand(.2,.6);particles.push({x,y,vx:rand(-150,150)*speed,vy:rand(-150,150)*speed,life,maxLife:life,col,size:rand(1.5,4)})}
}
function ring(x,y,col,size=35){if(rings.length<22)rings.push({x,y,col,size,life:.4,maxLife:.4})}
function impact(x,y,col,n=7){particle(x,y,col,n);ring(x,y,col,20);shake=Math.max(shake,.7)}
function dropOrb(x,y,value,speed=32.5,kind='normal',tier=1){
 if(tier>=3||kind==='boss')value*=2;
 const orb={x:clamp(x,22,W-22),y:flyY(x,y,18),w:16,h:16,value,speed,age:0,kind,tier};
 orbs.push(orb);return orb;
}
const aimedRushStart=115,aimedRushWindup=.65,aimedRushSpeed=510,aimedRushDuration=1.2;
const diagonalTypes=new Set([1,4]),aimedRushTypes=new Set([2,5]);
function rushEncounterActive(){
 const districtStart=Math.floor(t/districtDuration)*districtDuration;
 const district=Math.floor(t/districtDuration)%levels.length;
 const imminent=[nextBoss,nextRareEnemy,districtStart+formationSchedule[district][0],
  districtStart+levelHazards[district].offset].some(at=>at>=t&&at-t<3);
 return !!(imminent||secret||boss||golden||formation||arcadeFire||starRoute||
  enemies.some(unit=>unit.hp>0&&(unit.formation||unit.blocker||unit.rareEnemy||unit.rear)));
}
function assignEnemyFlight(unit){
 if(diagonalTypes.has(unit.i)){
  const direction=player.diagonalDirection??1;
  player.diagonalDirection=-direction;
  unit.flight={phase:'diagonal',direction};
  unit.y=clamp(unit.y,155,435)-direction*57;
 }else if(aimedRushTypes.has(unit.i)&&t>=aimedRushStart&&threat>=.25&&
  t>=(player.nextAimedRush||0)&&!rushEncounterActive()&&
  !enemies.some(enemy=>enemy.hp>0&&!enemy.exited&&enemy.flight&&
   enemy.flight.phase!=='diagonal'&&enemy.flight.phase!=='exit')){
  unit.flight={phase:'approach'};
  player.nextAimedRush=t+Math.max(10,18-2*threat);
 }
}
function aimedRushHasRoom(e){
 return e.x-player.x>=145&&Math.hypot(e.x-player.x,e.y-player.y)>=210;
}
function moveEnemyFlight(e,dt){
 const f=e.flight,pace=1-(e.slow||0);
 if(f.phase==='diagonal'){
  e.x-=e.speed*dt*pace;
  e.y=flyY(e.x,e.y+94*f.direction*dt*pace,33,45);
  if(e.x<=W-170)e.flight=null;
 }else if(f.phase==='approach'){
  e.x=Math.max(650,e.x-220*dt*pace);
  if(e.x>650)return;
  if(!rushIsBlocked(f)&&aimedRushHasRoom(e)){
   f.phase='aim';f.wait=aimedRushWindup;e.aimTarget=null;
  }else f.phase='exit';
 }else if(f.phase==='aim'){
  f.wait-=dt;
  if(f.wait>1e-8)return;
  if(rushIsBlocked(f)||!aimedRushHasRoom(e)){f.phase='exit';return}
  const dx=player.x-e.x,dy=player.y-e.y,length=Math.hypot(dx,dy);
  Object.assign(f,{phase:'dash',vx:dx/length*aimedRushSpeed,vy:dy/length*aimedRushSpeed,remaining:aimedRushDuration});
  if(f.marker)f.lock={x:player.x,y:player.y};
 }else if(f.phase==='dash'){
  const step=Math.min(dt,f.remaining);
  e.x+=f.vx*step*pace;e.y+=f.vy*step*pace;
  f.remaining-=step;
  if(f.remaining<=1e-8){f.phase='exit';e.fire=Math.max(e.fire,.8)}
 }else{
  e.x-=e.speed*dt*pace;
 }
}
let nextBazaarChallenge='crate';
function armBazaarChallenge(unit){
 if(runMode!=='regular'||player.bazaarChallenge)return;
 const kind=nextBazaarChallenge;
 nextBazaarChallenge=kind==='crate'?'roof':'crate';
 const marker={kind,x:388,y:kind==='crate'?375:166};
 unit.y=marker.y;
 unit.flight={phase:'approach',marker};
 player.bazaarChallenge={unit,marker,spent:false};
}
function rushIsBlocked(f){
 return f.marker?!!(boss||formation||arcadeFire||starRoute||golden||secret):rushEncounterActive();
}
function updateBazaarChallenge(e,oldX,oldY,contact){
 const challenge=player.bazaarChallenge,f=e.flight;
 if(!f?.marker||challenge?.unit!==e||challenge.spent)return;
 const marker=f.marker;
 if(contact)f.contacted=true;
 if(!f.lock||f.contacted)return;
 if(marker.kind==='crate'&&oldX>=marker.x&&e.x<marker.x){
  const fraction=(oldX-marker.x)/(oldX-e.x);
  const y=oldY+(e.y-oldY)*fraction;
  if(Math.abs(y-marker.y)<=30){
   // Let the whole dash pass before granting the shield.
   f.qualified=true;
  }
 }
 if(marker.kind==='roof'&&e.x<f.lock.x-36&&Math.abs(f.lock.y-marker.y)<48&&
  Math.abs(player.y-f.lock.y)>=52&&f.lock.x<=marker.x+80)f.qualified=true;
 if(!f.qualified||f.phase==='dash'&&!e.exited)return;
 challenge.spent=true;
 const edge=flightEdges(marker.x);
 pickups.push({i:'shield',x:marker.x,y:clamp(marker.y,edge.top+30,edge.bottom-30),w:36,h:36,age:0});
 ring(marker.x,marker.y,'#b9ebff',48);particle(marker.x,marker.y,'#f3cf8a',20);
 sound('block',{x:marker.x});
}
function drawBazaarChallenge(){
 const challenge=player?.bazaarChallenge;
 if(!challenge||challenge.spent||challenge.unit.hp<=0||challenge.unit.exited||challenge.unit.flight?.phase==='exit')return;
 const {x,y,kind}=challenge.marker,f=challenge.unit.flight;
 PfertArt.bazaarMarker(c,x,y,kind,f.phase==='aim'?clamp(f.wait/aimedRushWindup,0,1):0);
}
function sweptEnemyContact(e,oldX,oldY,playerX,playerY){
 // Use relative motion to catch a crossing even if both boxes miss at frame end.
 let first=0,last=1;
 for(const [from,to,half] of [
  [oldX-playerX,e.x-player.x,(e.w+player.w-pilotHitInset)/2],
  [oldY-playerY,e.y-player.y,(e.h+player.h-pilotHitInset)/2]
 ]){
  const delta=to-from;
  if(delta===0){if(Math.abs(from)>=half)return false;continue}
  const a=(-half-from)/delta,b=(half-from)/delta;
  first=Math.max(first,Math.min(a,b));last=Math.min(last,Math.max(a,b));
  if(first>=last)return false;
 }
 return true;
}
function enemyFlightOutside(e){
 const edge=flightEdges(e.x);
 return !!e.flight&&(e.y+e.h/2<Math.max(edge.top,62+cameraY)||e.y-e.h/2>Math.min(edge.bottom,H+cameraY)||
  (e.flight.phase==='dash'||e.flight.phase==='exit')&&e.x+e.w/2<0);
}
const enemyRushStart=1.1,enemyRushEnd=enemyRushStart+.45*1.4;
function enemySpeed(e,dt=0){
 const phase=e.age%3;
 const paused=!e.formation&&e.i===3&&phase>1.25&&phase<2.05;
 let charge=0;
 if(!e.formation&&e.i===6){
  const share=dt?Math.max(0,Math.min(phase,enemyRushEnd)-Math.max(phase-dt,enemyRushStart))/dt:
   Number(phase>=enemyRushStart&&phase<enemyRushEnd);
  charge=180*share;
 }
 return ((paused?0:e.speed)+charge)*(1-(e.slow||0));
}
function death(e){
 flightStats.enemies++;
 if(e.ranchEgg){
  const x=clamp(e.x,0,W),y=flyY(x,e.y,24);
  ranchDrop={...e.ranchEgg,x,y,w:36,h:36};
 }
 if(e.chain){
  if(!e.leader){
   e.chain.guards++;
   const leader=e.chain.leader;
   if(leader?.hp>0)ring(leader.x,leader.y,'#e4cf9f',e.chain.guards===2?36:22);
  }
  else if(e.chain.guards===2&&(!player.rageSweep||player.rageSweep.has(e))){
   score+=250;notice=2;noticeText='KÄSEKETTE · +250';
   for(const offset of [-14,0,14])dropOrb(e.x,e.y+offset,1);
  }
 }
 if(e.rareEnemy&&!e.equipmentDropped){e.equipmentDropped=true;dropGear(e.x,e.y)}
 if(owns('A3-22')&&e.burnLife>0){const amount=(e.metaLastDamage||0)*.60*(owns('A3-23')?2.50:1);ring(e.x,e.y,'#ffb483',67.5);for(const target of enemies)if(target!==e&&target.hp>0&&Math.hypot(target.x-e.x,target.y-e.y)<67.5)damageEnemy(target,amount,target.x,target.y)}
 const baseXp=e.rareEnemy?4:[1,1,1,2,2,2,3,3,3,4][e.i];
 dropOrb(e.x,e.y,baseXp*(e.elite?2:1)*(player.overdrive>0&&owns('K3-16')?1.24:1),enemySpeed(e)/2,e.elite?'elite':'normal',Math.min(3,baseXp));
 sound('explode',{type:e.i,elite:e.elite||e.blocker,x:e.x});addRage((e.elite?9:3)+(e.lastCharged?2:0),'killRage');
 combo++;comboTime=comboWindow;flightStats.bestCombo=Math.max(flightStats.bestCombo,combo);
 score+=Math.round((100+e.i*35)*(e.elite?1.5:1)*(1+Math.min(2,combo*.04))*(e.lastCharged?1.2:1));deaths.push({...e,age:0,life:.72,secret:secretType,rotation:rand(-.6,.6)});
 if(deaths.length>28)deaths.shift();
 particle(e.x,e.y,e.rareEnemy?.color||colors[e.i%5],28,1.5);ring(e.x,e.y,'#ffcf7c',64);flashes.push({x:e.x,y:e.y,r:e.elite?60:40,life:.14,maxLife:.14});shake=Math.max(shake,2.2);
 if(e.bazaarWave){
  const wave=e.bazaarWave;
  e.bazaarWave=null;
  wave.defeated++;
  awardBazaarWave(wave);
 }
}
function shouldSpawnPickup(i,roll){return i===5||i===16||roll<.12}
const weaponWineTypes=styles.flatMap((style,i)=>style?[i]:[]);
function spawnPickup(i,y=rand(105,475)){
 const w=30;
 pickups.push({x:W+w/2+25,y,i,w,h:42,age:0});
}
function reliefPickup(ahead){
 const x=Math.min(W-40,player.x+ahead);
 pickups.push({x,y:flyY(x,player.y,28),i:5,w:30,h:42,age:0});
 player.nextRelief=runTime+75;
}
const fieldPowerups={
 rockets:{name:'Suchraketen',color:'#ffcd6d',laserRGB:[112,0,0]},
 shield:{name:'Schutzschild',color:'#93fce0',laserRGB:[0,100,0]},
 sweeper:{name:'Räumstrahl',color:'#c1a6ff',laserRGB:[0,0,85]}
};
function updateFieldPowerupSpawns(dt){
 if(secret||boss)return;
 const power=player.fieldPower;
 power.dropIn-=dt;
 if(power.dropIn>0)return;
 if(!power.queue.length)power.queue=Object.keys(fieldPowerups);
 const [type]=power.queue.splice(Math.floor(rand(0,power.queue.length)),1);
 spawnPickup(type);
 power.dropIn=rand(45,65);
}
function updatePickupSpawns(dt){
 drop-=dt;
 if(drop<=0){
  const i=Math.floor(rand(0,17));
  if(shouldSpawnPickup(i,Math.random()))spawnPickup(i);
  drop=rand(12,19);
 }
 if(!boss&&runMode==='regular'&&hearts<=2&&runTime>=(player.nextRelief??0)&&
  !pickups.some(p=>p.i===5&&!p.dead))reliefPickup(168);
 if(secret||boss||t<45||t>=introDuration||player.weaponWineSeen||player.metaWeaponFound)return;
 if(pickups.some(p=>styles[p.i]&&!p.dead))return;
 const i=weaponWineTypes[Math.floor(rand(0,weaponWineTypes.length))];
 spawnPickup(i,clamp(player.y,120,460));
 player.weaponWineSeen=true;
}
function attackElements(charged=false){const base=weaponElements[activeWeapon()];return {frost:Math.min(.65,(base==='frost'?(charged?.4:.25):0)+cardValues.frost(upgrades.frost)),fire:(base==='fire'?.28:0)+cardValues.ember(upgrades.ember),lightning:base==='lightning',earth:base==='earth',chainBonus:upgrades.chain,forkBonus:cardValues.fork(upgrades.fork)}}
const bulletLimit=360;
function recordProjectileTrail(shot,dt,interval,limit){
 shot.trailClock=(shot.trailClock||0)+dt;
 if(shot.trailClock<interval)return;
 shot.trailClock%=interval;
 const trail=shot.trail||(shot.trail=[]);
 const point=trail.length>=limit?trail.shift():{};
 point.x=shot.x;point.y=shot.y;
 trail.push(point);
}
function addBullet(angle,style,charged,power,scale=1,offset=0){
 if(bullets.length>=bulletLimit)return null;
 const size=(charged?22+power*18:style==='normal'?14:11)*(1+cardValues.size(upgrades.size))*Math.sqrt(scale);
 const velocity=(charged?650+power*170:470)+(style==='speed'?260:0);
 const b={x:player.x+28-offset,y:player.y-2,vx:velocity*Math.cos(angle)*(1+cardValues.velocity(upgrades.velocity)),vy:velocity*Math.sin(angle)*(1+cardValues.velocity(upgrades.velocity)),w:size,h:size,damage:damage((charged?2+power*4.5:1)*scale,undefined,false),metaCritical:metaLastCritical,charged,style,pierce:['port','speed','wave','saw','vortex','phoenix'].includes(style),remaining:upgrades.pierce,bounces:upgrades.ricochet,hit:new Set(),age:0,life:3.5,blast:charged&&(style==='red'||upgrades.blast>0),homing:style==='rose',elements:attackElements(charged)};
 bullets.push(b);return b;
}
function mutateStandardShot(b){
 if(!b)return;
 if(upgrades.bounceCrust){b.bounces++;b.crust=true}
}
function finishProjectileHit(b){
 if(styles.includes(b.style))pulseFx(b.x,b.y,colors[styles.indexOf(b.style)],b.charged?46:17,b.style);
 b.homing=false;
 b.seekRank=0;
 b.target=null;
 if(b.pierce)return false;
 if(b.remaining>0){b.remaining--;return false}
 b.dead=true;
 return b.dead;
}
function bounceCrustFragment(b){
 b.crust=false;
 const angle=Math.atan2(b.vy,b.vx)+(b.y===80?.25:-.25);
 const child=addBullet(angle,'normal',false,0,bounceCrustDamage);
 if(!child)return;
 Object.assign(child,{x:b.x,y:b.y,damage:b.damage*bounceCrustDamage,life:1.2,generation:1,
  metaCritical:b.metaCritical,bossFactor:b.bossFactor,elements:{...b.elements},seekRank:b.seekRank,snakeRank:b.snakeRank,bounces:0});
 sound('split');
}
const rocketCharges=5;
function rocketOrbitPosition(index){
 const angle=runTime*3+index*Math.PI*2/rocketCharges;
 return {x:player.x+Math.cos(angle)*57,y:player.y+Math.sin(angle)*49,angle};
}
function rocketAim(target){
 if(!target||target.hp<=0)return null;
 if(!target.aim)return target;
 return boss?.parts.includes(target)?{x:boss.x+target.aim[0],y:boss.y+target.aim[1]}:null;
}
function launchOrbitRocket(){
 const power=player.fieldPower;
 if(!power.rockets||power.launchCooldown>0||bullets.length>=bulletLimit)return;
 let target=null,nearest=200;
 for(const candidate of enemies.concat(boss?.parts||[])){
  const aim=rocketAim(candidate);
  if(!aimVisible(aim))continue;
  const distance=Math.hypot(aim.x-player.x,aim.y-player.y);
  if(distance<=nearest){target=candidate;nearest=distance}
 }
 if(!target)return;
 const origin=rocketOrbitPosition(--power.rockets),aim=rocketAim(target);
 const angle=Math.atan2(aim.y-origin.y,aim.x-origin.x);
 const amount=damage(6,false);
 bullets.push({x:origin.x,y:origin.y,vx:620*Math.cos(angle),vy:620*Math.sin(angle),w:24,h:20,
  style:'rocket',target,damage:amount,bossFactor:gearFactor('bossDamage'),metaCritical:metaLastCritical,hit:new Set(),age:0,life:1.35});
 power.launchCooldown=.6;
 sound('rocket',{x:origin.x});
}
function collectFieldPowerup(p){
 const power=player.fieldPower,card=fieldPowerups[p.i];
 if(p.i==='rockets')power.rockets=rocketCharges;
 if(p.i==='shield'){power.shield=2;power.shieldTime=8+gearBonus('shieldDuration')}
 if(p.i==='sweeper'){
  power.beamTime=4;power.beamTick=0;power.beamTarget=null;
  power.beamDamage=damage(1.65,false);
  power.beamBossFactor=gearFactor('bossDamage');
 }
 p.dead=true;notice=2.6;noticeText=card.name.toUpperCase();
 sound('pickup',{style:p.i,x:p.x});ring(p.x,p.y,card.color,60);particle(p.x,p.y,card.color,24);
}
function sweeperTargets(){
 return enemies.concat(boss?.parts||[]).flatMap(target=>{
  const aim=rocketAim(target);
  return aimVisible(aim)?[{target,x:aim.x,y:aim.y}]:[];
 });
}
function aimSweeper(point){
 if(state!=='playing'||inPrecisionFlight()||player.fieldPower.beamTime<=0)return;
 const power=player.fieldPower,targets=sweeperTargets();
 if(point){
  const picked=targets.map(t=>({...t,distance:Math.hypot(t.x-point.x,t.y-point.y)}))
   .filter(t=>t.distance<=Math.max(24,Math.min(55,Math.max(t.target.w||0,t.target.h||0)/2)))
   .sort((a,b)=>a.distance-b.distance)[0];
  if(picked)power.beamTarget=picked.target;
 }else{
  const index=targets.findIndex(t=>t.target===power.beamTarget);
  if(targets.length)power.beamTarget=targets[(index+1)%targets.length].target;
 }
}
canvas.addEventListener?.('pointerdown',event=>{
 if(state==='inspect'){closeHitFrame();return}
 if(state!=='playing'||!player.fieldPower.beamTime||event.button!==0)return;
 const bounds=canvas.getBoundingClientRect();
 aimSweeper({x:(event.clientX-bounds.left)*W/bounds.width,y:cameraY+(event.clientY-bounds.top)*H/bounds.height});
});
function sweeperRay(lock=false){
 const power=player.fieldPower,x=player.x+27,y=player.y-2;
 let aim=(power.beamTarget?.aim||enemies.includes(power.beamTarget))?rocketAim(power.beamTarget):null;
 if(!aimVisible(aim)){
  const closest=sweeperTargets().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  if(lock)power.beamTarget=closest?.target||null;
  aim=closest;
 }
 return {x,y,tx:aim?.x??W,ty:aim?.y??y,target:aim?(aim.target||power.beamTarget):null};
}
function sweeperClears(ray,shot){
 const dx=ray.tx-ray.x,dy=ray.ty-ray.y;
 const u=clamp(((shot.x-ray.x)*dx+(shot.y-ray.y)*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(shot.x-ray.x-dx*u,shot.y-ray.y-dy*u)<11+Math.max(shot.w,shot.h)/2;
}
function hitSweeperTarget(ray,dt){
 const power=player.fieldPower,target=ray.target;
 power.beamTick-=dt;
 if(power.beamTick>0||!rocketAim(target))return;
 power.beamTick=.16;
 const isBoss=!!target.aim,source={stepX:ray.tx-ray.x,stepY:ray.ty-ray.y};
 const amount=modifyDirectHit(target,power.beamDamage,source,isBoss,ray.tx,ray.ty);
 if(isBoss)damagePart(target,amount,ray.tx,ray.ty,power.beamBossFactor);
 else{target.lastImpact='port';damageEnemy(target,amount,ray.tx,ray.ty)}
}
function steerProjectile(b,target,turn,dt){
 if(!target)return;
 const angle=Math.atan2(target.y-b.y,target.x-b.x),speed=Math.hypot(b.vx,b.vy);
 const step=Math.min(1,dt*turn);
 b.vx+=(Math.cos(angle)*speed-b.vx)*step;
 b.vy+=(Math.sin(angle)*speed-b.vy)*step;
}
function shotInterval(){
 const intervals=[.24,.30,.28,.42,.20,.24,.32,.40,.32,.45,.48,.42,.28,.70,.60,.40],weapon=activeWeapon();
 const base=weapon<0&&player.skill.id==='laser'?.31*laserIntervalScale:weapon===3?Math.max(.42,.34*(1+cardValues.duration(upgrades.duration)+cardValues.cellar(upgrades.cellar))+.04):(intervals[weapon]||.24);
 const rate=1+.03*(metaCount('A1',[11,12,14,15,17,18,19])+2*Number(owns('A1-21')));
 const gearRate=1+gearBonus('autoRate')+gearBonus(weapon<0?'standardRate':'wineRate');
 const duo=pfohlenRun?.units.length?pfohlenCombat.pfertTempo(pfohlenRun,runTime):1;
 return base/(rate*playerFireRate*gearRate*duo)*(owns('A1-23')?1.25:1)/(owns('W3-23')?(weapon>=0?1.75:.85):1);
}
function pfohlenCorridor(x,margin){
 const samples=[x-margin,x+margin];
 if(precisionFlight)return precisionPoints(precisionFlight.profile,precisionFlight.elapsed*precisionSpeed,...samples)
  .reduce(({top,bottom},point)=>({top:Math.max(top,point.top),bottom:Math.min(bottom,point.bottom)}),{top:62,bottom:H});
 if(starCave){
  const lane=starCave.lane||(starRoute?.upper?'upper':player.y<290?'upper':'lower');
  for(const [offset] of caveProfile){const edge=starCave.x+offset;if(edge>samples[0]&&edge<samples[1])samples.push(edge)}
  return samples.reduce(({top,bottom},at)=>{
   const edge=caveSection(at);
   return !edge?{top,bottom}:{top:Math.max(top,lane==='lower'?edge.dividerBottom:edge.top),
    bottom:Math.min(bottom,lane==='upper'?edge.dividerTop:edge.bottom)};
  },{top:62,bottom:H});
 }
 if(!arenaFlight()){
  const phase=(((secret?secretTime:t)*terrainSpeed)%terrainSegment+terrainSegment)%terrainSegment;
  const start=Math.floor((samples[0]+phase)/terrainSegment)*terrainSegment-phase+terrainSegment;
  if(start<samples[1])samples.push(start);
 }
 return samples.reduce(({top,bottom},at)=>{
  const edge=flightEdges(at);
  return {top:Math.max(top,edge.top),bottom:Math.min(bottom,edge.bottom)};
 },{top:cameraY+64,bottom:cameraY+H-2});
}
function updatePfohlenMotion(dt,reset=false){
 if(!pfohlenRun?.units.length)return;
 pfohlenCombat.position(pfohlenRun,player,dt,pfohlenCorridor,runTime+(precisionFlight?.elapsed||0),
  !!(precisionFlight||starCave),!!reducedMotion?.matches,reset);
}
function pfohlenStandardReference(){
 const {id}=player.skill;
 const ordinaryTalents=1+.03*metaCount('A1',[1,2,3,4,6,7,8,9])+(owns('A1-23')?1.20:0);
 const skill=id==='laser'?1.22*laserDamageScale*(1+(cardValues.duration(upgrades.duration)+cardValues.cellar(upgrades.cellar))*.55)*
  (1+.08*Number(owns('A1-5'))+.16*Number(owns('A3-23'))):
  id==='precision'?1.77*(1+.08*Number(owns('A2-5'))+.16*Number(owns('A2-23'))):id==='element'?.90:1;
 return runDamageBase()*skill*ordinaryTalents*(1+(owns('Q1')?.09:0))*gearAttackFactor('standardDamage');
}
function pfohlenShoot(unit,angle,amount,kind){
 if(!unit.visible||bullets.length>=bulletLimit||
  bullets.reduce((sum,b)=>sum+Number(!!b.foalId&&!b.dead),0)>=pfohlenCombat.maxProjectiles)return;
 const {shot}=unit, speed=shot.speed*(1+.03*pfohlenCombat.rank(unit,'pfeilschweif'));
 const colors=PfertRanch.palettes[unit.item.palette];
 const x=unit.x+17,y=unit.y-3,edge=pfohlenCorridor(x,0);
 if(y-shot.h/2<=edge.top||y+shot.h/2>=edge.bottom)return;
 bullets.push({x,y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),w:shot.w,h:shot.h,
  life:1.75*(1+.04*pfohlenCombat.rank(unit,'weitflug')),age:0,foalId:unit.id,foalKind:kind,
  foalPierce:kind==='standard'&&unit.cards.pierce?1:0,foalShot:shot.id,foalWave:kind==='standard'?shot.wave:0,
  style:'pfohlen',damage:amount,colors,hit:new Set()});
}
function pfohlenAim(unit){
 let target=null,dist=Infinity;
 const {angle,aimHeight,speed}=unit.shot,spread=Math.tan(angle);
 for(const e of enemies){
  if(e.hp<=0||e.exited||!aimVisible(e))continue;
  const dx=e.x-unit.x,dy=e.y-unit.y;
  if(dx<35||Math.abs(dy)>aimHeight||Math.abs(dy)>dx*spread||dx>=dist)continue;
  target=e;dist=dx;
 }
 if(!target){
  target=bossAimPoint(unit.x,unit.y);
  if(target&&!boss.strike&&!boss.encounter?.cue){
   const travel=Math.min(.8,(target.x-unit.x)/speed);
   const course=boss.challenge?.course;
   if(course&&!boss.challenge.cast){
    const position=bossCoursePosition(course,course.elapsed+travel);
    target.x+=position.x-boss.x;target.y+=clamp(position.y-boss.y,-65,65);
   }
  }
 }
 return target&&aimVisible(target)?clamp(Math.atan2(target.y-unit.y,target.x-unit.x),-angle,angle):0;
}
function updatePfohlenFire(dt){
 if(!pfohlenRun?.units.length||inPrecisionFlight())return;
 const reference=pfohlenStandardReference();
 for(const unit of pfohlenRun.units){
  unit.cooldown-=dt;
  if(!unit.visible)continue;
  if(unit.lookAt<=runTime){
   unit.aim=pfohlenAim(unit);
   unit.lookAt=runTime+.53*(1-.04*pfohlenCombat.rank(unit,'zielwechsel'));
  }
  if(unit.cooldown<=0){
   unit.attacks++;
   const amount=pfohlenCombat.shotAmount(unit,runTime,reference);
   const wobble=Math.sin(unit.attacks*2.39+unit.index)*.014*(1-.03*pfohlenCombat.rank(unit,'zielruhe'));
   pfohlenShoot(unit,unit.aim+wobble,amount,'standard');
   if(unit.cards.fan&&unit.attacks%5===0){
    const side=amount*.23*(1+.04*pfohlenCombat.rank(unit,'breitspur'));
    for(const angle of [-.24,.24])pfohlenShoot(unit,unit.aim+angle,side,'side');
   }
   const time=.22*unit.shot.interval/(playerFireRate*pfohlenCombat.tempo(unit,runTime));
   unit.cooldown=Math.max(.001,unit.cooldown+time);
  }
  if(unit.extraSalvo){
   unit.extraSalvo=false;
   for(const angle of [-.14,.14])pfohlenShoot(unit,unit.aim+angle,reference*.035,'side');
  }
 }
}
function pfohlenPfertFactor(source,target){
 if(!source.pfohlenMain||!pfohlenRun?.units.length)return 1;
 const elements=source.elements;
 return pfohlenCombat.pfertFactor(pfohlenRun,target,runTime,{
  standard:source.pfohlenStandard,segment:!!target.aim,
  element:!!(elements&&(elements.fire>0||elements.frost>0||elements.earth||elements.lightning))
 });
}
function notePfohlenPfertHit(source,target,segment){
 if(!source.pfohlenMain||!pfohlenRun?.units.length)return;
 pfohlenCombat.pfertHit(pfohlenRun,target,runTime,{main:true,manual:source.pfohlenManual,standard:source.pfohlenStandard,segment});
}
function applyPfohlenFollowups(unit,b,e,amount){
 const follow=pfohlenCombat.followups(pfohlenRun,unit,b,e,runTime);
 if(e.hp>0&&follow.slow){
  e.slow=Math.max(e.slow||0,follow.slow);e.slowTime=Math.max(e.slowTime||0,.6);eruptElement('frost',e);
  e.pfohlenFrostUntil=runTime+.6;
 }
 if(e.hp>0&&follow.ember){
  e.pfohlenEmberDps=Math.max(e.pfohlenEmberUntil>runTime?e.pfohlenEmberDps:0,amount*.40);
  e.pfohlenEmberUntil=Math.max(e.pfohlenEmberUntil||0,runTime+.8);eruptElement('fire',e);
 }
 if(follow.chain){
  let next=null,minDistance=follow.chain**2;
  for(const target of enemies){
   if(target===e||target.hp<=0||target.exited||!aimVisible(target))continue;
   const distance=(e.x-target.x)**2+(e.y-target.y)**2;
   if(distance<minDistance){minDistance=distance;next=target}
  }
  if(next){
   if(arcs.length<36)arcs.push({x:e.x,y:e.y,tx:next.x,ty:next.y,life:.16,maxLife:.16});
   damageEnemy(next,amount*.35,next.x,next.y,false);
  }
 }
 if(follow.cover)for(const angle of [-.29,.29])pfohlenShoot(unit,unit.aim+angle,amount*.24,'side');
}
function resolvePfohlenProjectile(b){
 if(b.life<=0)return;
 const unit=pfohlenRun.units.find(unit=>unit.id===b.foalId);
 if(!unit){b.dead=true;return}
 const impact=(target,segment)=>{
  b.hit.add(target);
  const own=pfohlenCombat.hitAmount(pfohlenRun,unit,b,target,runTime,segment);
  const amount=own*directHitGuard(target,b,segment,b.x,b.y);
  if(segment){
   damagePart(target,amount,b.x,b.y,1,false);
   if(target.hp>0)pfohlenCombat.followups(pfohlenRun,unit,b,target,runTime,true);
  }
  else{
   target.lastCharged=false;target.lastImpact=b.style;
   damageEnemy(target,amount,b.x,b.y,false);
   applyPfohlenFollowups(unit,b,target,amount);
  }
  if(b.foalPierce>0){
   b.foalPierce--;b.damage*=.45;b.foalKind='pierced';
  }else b.dead=true;
 };
 for(const e of enemies){
  if(e.hp>0&&!e.exited&&!b.hit.has(e)&&hit(b,e)){
   impact(e,false);if(b.dead)return;
  }
 }
 if(boss)for(const segment of boss.parts){
  if(segment.hp>0&&!b.hit.has(segment)&&partHit(b,boss,segment)){
   impact(segment,true);if(b.dead||!boss)return;
  }
 }
}
function drawPfohlen(){
 if(!pfohlenRun?.units.length||typeof PfertRanchArt==='undefined')return;
 for(const unit of pfohlenRun.units){
  if(!unit.visible)continue;
  if(!reducedMotion?.matches){
   c.save();c.fillStyle='#ffe296';c.fillRect(unit.x-16,unit.y+Math.round(Math.sin(runTime*10+unit.x*.04)*4),5,2);c.restore();
  }
  if(PfertRanchArt.drawFlight)PfertRanchArt.drawFlight(c,unit.item,unit.x,unit.y,unit.pose,1);
  else PfertRanchArt.draw(c,unit.item,unit.x,unit.y,1,true,unit.pose,1);
 }
}
function updateAutoFire(dt){
 const weapon=activeWeapon();
 if(weapon<0&&player.autoWeapon>=0)player.autoCooldown=Math.min(player.autoCooldown,shotInterval());
 player.autoWeapon=weapon;
 player.autoCooldown-=dt;
 if(player.autoCooldown<=0){const overdue=player.autoCooldown;fireCharge();player.autoCooldown=Math.max(0,player.autoCooldown+overdue)}
}
function specialCostFraction(){return .1*gearFactor('specialCost')}
function wineStatus(weapon){
 if(weapon<0)return null;
 const remaining=player.effects[weapon],capacity=player.effectMax||18;
 const cost=capacity*specialCostFraction(),free=owns('W1-13')&&!player.freeSpecialUsed;
 return {
  fraction:remaining/capacity,
  segments:1/specialCostFraction(),
  paid:Math.ceil(remaining/cost),
  free,
  control:lastFlightInput==='gamepad'?padButtons[0]:'LEERTASTE'
 };
}
function startWineEcho(wine){
 if((wine===6&&player.skill.id==='element')||(wine===9&&player.skill.id==='laser')){
  player.echoVolleys=3;notice=2;noticeText='WEIN-NACHHALL · 3 SALVEN';
 }
}
function fireSpecial(){
 if(passage){if(state==='playing')passageShot(true);return}
 if(state!=='playing'||inPrecisionFlight())return;
 const weapon=activeWeapon();
 if(weapon<0){notice=1.2;noticeText='KEIN SONDERANGRIFF · WEIN SAMMELN';sound('block');return}
 const cost=(player.effectMax||18)*specialCostFraction();
 const free=owns('W1-13')&&!player.freeSpecialUsed;
 const remaining=player.effects[weapon]-cost;
 player.specialCount++;
 player.metaLastSpecial=!free&&remaining<=1e-9;
 if(pfohlenRun?.units.length)pfohlenCombat.manual(pfohlenRun,runTime);
 fireCharge(true);
 if(free)player.freeSpecialUsed=true;
 else {player.effects[weapon]=remaining>1e-9?remaining:0;if(!player.effects[weapon])startWineEcho(weapon)}
}
function nextCartridgeIndex(){
 let earliest=-1,earliestTime=Infinity;
 for(let offset=0;offset<cartridges.length;offset++){
  const index=((player.cartridgeNext||0)+offset)%cartridges.length;
  const id=cartridges[index].id;
  if(!upgrades[id])continue;
  const at=player.cartridgeReady?.[id]||0;
  if(at<=runTime)return index;
  if(at<earliestTime){earliestTime=at;earliest=index}
 }
 return earliest;
}
function laserColor(){
 const power=player.fieldPower;
 const active={
  rockets:power.rockets>0,
  shield:power.shieldTime>0&&power.shield>0,
  sweeper:power.beamTime>0
 };
 const rgb=[118,155,164];
 for(const [id,enabled] of Object.entries(active)){
  if(enabled)fieldPowerups[id].laserRGB.forEach((value,channel)=>{rgb[channel]=Math.min(255,rgb[channel]+value)});
 }
 return 'rgb('+rgb.join(',')+')';
}
function emitLightBeam(strength,width,life){
 const beam={style:'light',pulse:true,life,maxLife:life,width,color:laserColor(),damage:damage(strength*laserDamageScale,false,false),
  metaCritical:metaLastCritical,tick:0,elements:attackElements(),x:player.x+27,y:player.y-2,
  seekRank:upgrades.seekShot,snakeRank:upgrades.snakeShot,breakRank:upgrades.breakShot,splitTargets:new Set()};
 if(beam.seekRank||beam.snakeRank)beam.hitTargets=new Set();
 beams.push(beam);
 return beam;
}
function addLightBeamCopy(beam,scale,offset,angle=0,lifeScale=1){
 const life=beam.maxLife*lifeScale;
 beams.push({...beam,opacity:.8,damage:beam.damage*scale,offset,shotAngle:angle,angle,y:beam.y+offset,life,maxLife:life,
  cardCopy:true,splitTargets:undefined,hitTargets:beam.hitTargets?new Set():undefined});
}
function dischargeCartridge(){
 const index=nextCartridgeIndex();
 if(index<0)return;
 const {id,reload}=cartridges[index];
 const ready=player.cartridgeReady||(player.cartridgeReady={});
 if(ready[id]>runTime)return;
 const fired=shot=>{
  if(player.scrap){shot.damage*=1.5;player.scrap=false;ring(shot.x,shot.y,'#ffb763',32)}
  ready[id]=runTime+reload;player.cartridgeNext=(index+1)%cartridges.length;
  (player.cartridgeFired||(player.cartridgeFired={}))[id]=runTime;
 };
 if(id==='sunLance'){
  const beam=emitLightBeam(3.2,14*(1+cardValues.size(upgrades.size)),.17);beam.cartridge=id;
  sound('shot',{style:'port',x:player.x});
  fired(beam);
  return;
 }
 const b=addBullet(0,'normal',false,0,1);
 if(!b)return;
 b.cartridge=id;
 switch(id){
  case 'fuseRocket': Object.assign(b,{homing:true,blast:true,vx:360});break;
  case 'tideBell': Object.assign(b,{wave:true,pierce:true,vx:320,life:1.7});break;
  case 'cinderArc': Object.assign(b,{vx:410,vy:-125,gravity:215});b.elements.fire+=.48;break;
  case 'iceSpindle': b.remaining++;b.elements.frost=Math.max(.44,b.elements.frost);break;
  case 'sparkBobbin': b.chain=3;break;
  case 'pearlPod': b.split=4;break;
  case 'moonHook': Object.assign(b,{returnAt:.82,pierce:true,life:2});break;
  case 'railSkip': Object.assign(b,{vx:235,vy:player.y<270?435:-435,bounces:b.bounces+3});break;
  case 'anchorCore': Object.assign(b,{vx:105,vortex:115,pulse:.3,life:2,pierce:true});b.damage*=.45;break;
 }
 b.seekRank=upgrades.seekShot;b.snakeRank=upgrades.snakeShot;b.breakRank=upgrades.breakShot;
 fired(b);
}
const orbitRevolution=.65;
function armOrbiters(first,count,radius,damageScale,source){
 if(!source)return;
 for(let i=0;i<count;i++){
  const slot=first+i;
  const orb=player.orbiters[slot]??={x:player.x,y:player.y,vx:0,vy:1,style:'orbit',w:17,h:17,pierce:true,hit:new Set(),turn:-1,radius,phase:i*Math.PI};
  Object.assign(orb,{damage:source.damage*damageScale,metaCritical:source.metaCritical,
   elements:source.elements,bossFactor:source.bossFactor});
 }
}
function activeOrbiters(){
 return player.orbiters.filter(Boolean);
}
function updateOrbiters(dt){
 if(styles[activeWeapon()]!=='orbit')player.orbiters.length=player.orbiters[0]?1:0;
 const turn=Math.floor(runTime/orbitRevolution);
 for(const orb of activeOrbiters()){
  if(turn!==orb.turn){orb.turn=turn;orb.hit.clear();orb.fragmented=false}
  const speed=Math.PI*2/orbitRevolution;
  const angle=(runTime%orbitRevolution)*speed+orb.phase;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  orb.x=player.x+cos*orb.radius;
  orb.y=player.y+sin*orb.radius;
  orb.vx=-sin*orb.radius*speed;
  orb.vy=cos*orb.radius*speed;
  orb.age=runTime%orbitRevolution;
  recordProjectileTrail(orb,dt,.025,7);
 }
}
function fireCharge(special=false){
 const charged=special,power=special?1:0,weapon=activeWeapon();
 const style=styles[weapon]||(charged?'wave':player.skill.id==='laser'?'light':'normal');
 // Bei vollen Projektilpools bekommt der Hauptschuss weiterhin einen Platz.
 if(bullets.length>=bulletLimit&&style!=='port'&&style!=='storm'&&style!=='light')bullets.shift();
 const firstNew=bullets.length,firstBeam=beams.length;
 if(weapon>=0)pulseFx(player.x+30,player.y,colors[weapon],charged?42:16);
 sound('shot',{charged,style:style==='light'?'port':styles[weapon]||'normal',x:player.x});
 const emit=(angle=0,mode=style,scale=1,offset=0)=>addBullet(angle,mode,charged,power,scale,offset);
 if(style==='light'){
  const duration=cardValues.duration(upgrades.duration)+cardValues.cellar(upgrades.cellar);
  const beam=emitLightBeam(1.22*(1+duration*.55),16*(1+cardValues.size(upgrades.size)),.13*(1+Math.min(1,duration)));
  beam.damage*=1+.08*Number(owns('A1-5'))+.16*Number(owns('A3-23'));
  for(let i=0;i<upgrades.multiShot;i++)addLightBeamCopy(beam,extraShotScale(i)*doubleCheeseDamage,i%2?12:-12);
  for(let i=0;i<cardValues.fanShot(upgrades.fanShot);i++){
   const ray=(i%2?1:-1)*(Math.floor(i/2)+1);
   addLightBeamCopy(beam,extraShotScale(upgrades.multiShot+i),0,ray*.09);
  }
 }else if(style==='port'||style==='storm'){
  const storm=style==='storm', life=(storm?(charged?1.05:.22):(charged?.65+power*.55:.34))*(1+cardValues.duration(upgrades.duration)+cardValues.cellar(upgrades.cellar));
  beams.push({life,maxLife:life,charged,style,width:(storm?(charged?54:13):(charged?14+power*14:9))*(1+cardValues.size(upgrades.size)),damage:damage(storm?(charged?7:2):(charged?3.5+power*2:1.8),undefined,false),metaCritical:metaLastCritical,tick:0,elements:attackElements(charged),x:player.x+27,y:player.y-2});
  ring(player.x+28,player.y,colors[weapon],storm&&charged?150:35);
  if(storm&&charged){flashes.push({x:player.x+45,y:player.y,r:120,life:.16,maxLife:.16});shake=4}
 }else if(style==='prism'){
  for(const angle of charged?[-.18,0,.18]:[0]){const b=emit(angle);if(b)b.split=charged?5:3}
 }else if(style==='saw'){
  for(const angle of charged?[-.12,.12]:[0]){const b=emit(angle);if(b){b.returnAt=charged?.75:.55;b.life=1.7;b.w*=1.15;b.h=b.w}}
 }else if(style==='chain'){
  const b=emit();if(b)b.chain=charged?4:2;
 }else if(style==='orbit'){
  if(!charged)emit(0,'normal');
  else for(let i=0;i<3;i++){const b=emit(0);if(b){b.orbit=1.25;b.phase=i*Math.PI*2/3;b.orbitRadius=56;b.life=3}}
 }else if(style==='mortar'){
  for(let i=0;i<(charged?3:1);i++){const b=emit();if(b){b.vx=350+i*60;b.vy=-200-i*35;b.gravity=330;b.blast=true;b.life=2.4}}
 }else if(style==='wave'){
  const b=emit();if(b){b.wave=true;b.chargedStandard=weapon<0;b.life=charged?1.8:1.1;b.vx=charged?380:430;b.damage*=.9}
 }else if(style==='frost'){
  for(const angle of charged?[-.28,-.14,0,.14,.28]:[-.1,.1]){const b=emit(angle);if(b){b.slow=charged?.42:.28;b.elements.frost=Math.min(.65,b.slow+cardValues.frost(upgrades.frost))}}
 }else if(style==='vortex'){
  const b=emit();if(b){b.vx=charged?110:160;b.life=charged?2.2:1.25;b.vortex=charged?188:120;b.pulse=.24;b.damage*=.35;b.w*=1.6;b.h=b.w}
 }else if(style==='phoenix'){
  for(const angle of charged?[-.12,0,.12]:[0]){const b=emit(angle);if(b){b.phoenix=true;b.baseY=b.y;b.phase=angle*12;b.life=2.6;b.damage*=.8}}
 }else if(style==='normal'&&!charged){
  const {id}=player.skill;
  const primary=emit();
  const applyShape=b=>{
   b.standardShot=true;b.skillElement=id;
   if(id==='salvo')b.elements.frost=Math.min(.65,b.elements.frost+.25);
   if(id==='element')b.elements.fire+=.64+.16*Number(owns('A3-5'))+.24*Number(owns('A3-23'));
   b.seekRank=upgrades.seekShot;b.snakeRank=upgrades.snakeShot;b.breakRank=upgrades.breakShot;
   mutateStandardShot(b);
  };
  if(primary){
   if(id==='precision'){
    primary.vx*=.9;
    primary.damage*=1.77*(1+.08*Number(owns('A2-5'))+.16*Number(owns('A2-23')));
   }else if(id==='salvo'){
    primary.w*=1.2;primary.h*=1.2;
   }else if(id==='element'){
    primary.damage*=.90;
   }
   applyShape(primary);
  }
  const copies=upgrades.multiShot+cardValues.fanShot(upgrades.fanShot);
  for(let i=0;i<copies;i++){
   const side=i%2?1:-1,offset=side*(Math.floor(i/2)+1);
   const angle=upgrades.fanShot?offset*.06:0;
   const b=emit(angle,style,extraShotScale(i));
   if(b){
    b.cardCopy=true;
    if(i<upgrades.multiShot)b.damage*=doubleCheeseDamage;
    b.y+=offset*12;if(id==='salvo')b.h*=1.7;applyShape(b);
   }
  }
 }else{
  const angles=style==='white'?(charged?[-.34,-.17,0,.17,.34]:[-.24,0,.24]):style==='rose'&&charged?[-.4,0,.4]:style==='speed'?[-.065,.065]:[0];
  for(let j=0;j<(style==='red'&&!charged?3:1);j++)for(const angle of angles)emit(angle,style,1,j*15);
 }
 if(!charged&&weapon<0&&player.verticalWine>0)for(const direction of [-1,1]){const b=addBullet(direction*Math.PI/2,'normal',false,0);if(b){b.x=player.x;b.y=player.y+direction*player.h/2;b.verticalWine=true}}
 if(!charged&&weapon<0&&player.echoVolleys>0){
  player.echoVolleys--;
  if(style==='light'){(player.moonPulses??=[]).push(runTime+.16);ring(player.x+28,player.y-18,'#e4ceff',14)}
  else for(const shot of bullets.slice(firstNew))if(shot.skillElement==='element')shot.split=Math.max(2,shot.split||0);
 }
 if(!charged&&weapon<0)dischargeCartridge();
 if(!charged&&weapon>=0){for(const b of bullets.slice(firstNew))b.seekRank=upgrades.seekShot;for(const beam of beams.slice(firstBeam))beam.seekRank=upgrades.seekShot}
 if(charged&&weapon>=0){
  const primary=bullets.slice(firstNew),beamPrimary=beams.slice(firstBeam),extra=upgrades.multiShot+cardValues.fanShot(upgrades.fanShot);
  for(const b of primary){b.seekRank=upgrades.seekShot;b.snakeRank=upgrades.snakeShot;b.breakRank=upgrades.breakShot}
  for(const beam of beamPrimary){beam.seekRank=upgrades.seekShot;beam.snakeRank=upgrades.snakeShot;beam.breakRank=upgrades.breakShot;beam.splitTargets=new Set()}
  for(let i=0;i<extra;i++){
   const scale=extraShotScale(i,true)*(i<upgrades.multiShot?doubleCheeseDamage:1);
   const side=i%2?1:-1,offset=side*(Math.floor(i/2)+1),angle=upgrades.fanShot?offset*.12:0;
   if(primary.length&&bullets.length<bulletLimit){const b=primary[i%primary.length],cos=Math.cos(angle),sin=Math.sin(angle);bullets.push({...b,cardCopy:true,damage:b.damage*scale,y:b.y+offset*18,baseY:b.baseY===undefined?undefined:b.baseY+offset*18,vx:b.vx*cos-b.vy*sin,vy:b.vx*sin+b.vy*cos,phase:(b.phase||0)+angle,hit:new Set(),trail:[]})}
   if(beamPrimary.length){const beam=beamPrimary[0];beams.push({...beam,cardCopy:true,damage:beam.damage*scale,offset:offset*18,splitTargets:undefined})}
  }
 }
 if(upgrades.echoForge&&((player.attacks+1)%4===0)){
  const primary=bullets.slice(firstNew,firstNew+2);for(const original of primary)for(const side of [-1,1])if(bullets.length<bulletLimit)bullets.push({...original,cardCopy:true,x:original.x-15,y:original.y+side*8,phase:(original.phase||0)+side*.4,damage:original.damage*cardValues.echoForge(upgrades.echoForge),life:original.life*.9,hit:new Set(),echoed:true});
  if(beams.length>firstBeam){
   const original=beams[firstBeam];
   for(const side of [-1,1]){
    if(original.style==='light')addLightBeamCopy(original,cardValues.echoForge(upgrades.echoForge),side*20,0,.65);
    else beams.push({...original,cardCopy:true,offset:side*20,damage:original.damage*cardValues.echoForge(upgrades.echoForge),life:original.life*.65,splitTargets:undefined});
    beams.at(-1).echoed=true;
   }
  }
  sound('echo');
 }
 if(charged&&upgrades.orbital>0)for(let i=0;i<2;i++){const orb=addBullet(0,'orbit',charged,power,cardValues.orbital(upgrades.orbital));if(orb){orb.orbit=1.2;orb.orbitRadius=48+i*5;orb.phase=i*Math.PI;orb.life=2.7}}
 if(player.overdrive>0)for(const angle of [-.2,.2,Math.PI,-Math.PI/2,Math.PI/2])addBullet(angle,'speed',charged,power,.45);
 if(player.overdrive>0&&!charged){const count=Number(owns('K1-13'))+Number(owns('K1-16'))+Number(owns('K1-22'));for(let i=0;i<count;i++)addBullet((i-(count-1)/2)*.22,'speed',false,0,1.05)}
 if(upgrades.spread>0)for(const angle of [-.32,.32])addBullet(angle,'satellite',false,0,cardValues.spread(upgrades.spread));
 if(upgrades.rear>0)addBullet(Math.PI,'satellite',charged,power,cardValues.rear(upgrades.rear));
 player.attacks++;
 if(upgrades.echo>0&&!upgrades.echoForge&&player.attacks%6===0){
  const beam=beams[firstBeam];
  if(style==='light'){
   for(const side of [-1,1])addLightBeamCopy(beam,cardValues.echo(upgrades.echo),side*22);
  }else for(const angle of [-.1,.1]){
   const echo=addBullet(angle,'echo',charged,power,cardValues.echo(upgrades.echo));
   if(echo){
    echo.cardCopy=true;
    if(!charged&&weapon<0)mutateStandardShot(echo);
   }
  }
 }
 if(charged){player.metaAfterSpecial=3;const w1=.03*metaCount('W1',[1,2,3,4,6,7,8,9,11,12,14,15,17,18,19])+.06*metaCount('W1',[5,10])+.06*Number(owns('W1-21'));const meta=1+w1+(weapon>=0?.06*metaCount('W3',[5,10]):0)+(owns('W3-22')&&player.metaWeaponSpecial?.60:0)+(owns('W1-16')&&player.specialCount===1?.60:0)+(owns('W1-22')&&player.metaLastSpecial?.60:0)+(owns('W1-23')?1.80:0);const multiplier=(1+cardValues.charge(upgrades.charge)+cardValues.tempo(upgrades.tempo))*meta;for(const b of bullets.slice(firstNew)){b.damage*=multiplier;b.w*=3*(1+cardValues.blast(upgrades.blast));b.h*=3*(1+cardValues.blast(upgrades.blast))}for(const beam of beams.slice(firstBeam)){beam.damage*=multiplier;beam.width*=3*(1+cardValues.blast(upgrades.blast))}player.metaWeaponSpecial=false}
 const speedMultiplier=1+.06*metaCount('A1',[5,10])+(weapon>=0?.03*metaCount('W3',[1,2,3,4,6,7,8,9]):0);
 for(const b of bullets.slice(firstNew)){b.vx*=speedMultiplier;b.vy*=speedMultiplier;if(!charged&&owns('A1-16'))b.life*=1.45}
 if(!charged){
  const balance=[.325,.419,1.084,.3225,.415,1,1.339,.83,1.339,1.875,1.976,1.921,.585,4.089,.619,1.866];
  if(weapon>=0){for(const b of bullets.slice(firstNew))b.damage*=balance[weapon];for(const beam of beams.slice(firstBeam))beam.damage*=balance[weapon]}
  player.autoAttacks++;
  let bonus=1+.03*metaCount('A1',[1,2,3,4,6,7,8,9])+(weapon>=0?.03*(metaCount('W3',[11,12,14,15,17,18,19])+2*Number(owns('W3-21')))+(owns('W2-13')?.24:0):0)+(player.metaAfterSpecial>0&&owns('W3-20')?.30:0);
  if(owns('A1-13')&&player.autoAttacks%12===0)bonus+=.90;
  if(owns('A1-20')&&player.autoAttacks%6===0)bonus+=.60;
  if(owns('A1-23'))bonus+=1.20;
  for(const b of bullets.slice(firstNew))b.damage*=bonus;
  for(const beam of beams.slice(firstBeam))beam.damage*=bonus;
  if(owns('A1-22')&&player.autoAttacks%15===0){const extra=addBullet(0,'normal',false,0,1.2);if(extra)extra.damage*=bonus}
  if(weapon>=0&&owns('W3-16')&&player.autoAttacks%15===0){const extra=addBullet(0,'echo',false,0,1.2);if(extra)extra.damage*=bonus}
  player.autoCooldown=shotInterval();player.autoWeapon=weapon;
 }
 if(weapon>=0){for(const b of bullets.slice(firstNew))b.damage*=1.15;for(const beam of beams.slice(firstBeam))beam.damage*=1.15}
 if(pfohlenRun?.units.length){
  const main=style==='light'||style==='port'||style==='storm'?beams[firstBeam]:bullets[firstNew];
  if(main){main.pfohlenMain=true;main.pfohlenManual=charged;main.pfohlenStandard=!charged;}
 }
 const attackFactor=gearAttackFactor(charged?'specialDamage':weapon>=0?'wineDamage':'standardDamage');
 const bossFactor=gearFactor('bossDamage');
 for(const attack of [...bullets.slice(firstNew),...beams.slice(firstBeam)]){
  attack.damage*=attackFactor;
  attack.bossFactor=bossFactor;
 }
 if(!charged){
  const primary=style==='light'||style==='port'||style==='storm'?beams[firstBeam]:bullets[firstNew];
  if(upgrades.carousel)armOrbiters(0,1,96,.55,primary);
  if(style==='orbit')armOrbiters(1,2,46,.45,primary);
 }
 if(charged&&owns('W2-20')){if(!player.metaBombs)player.metaBombs=[];player.metaBombs.push({x:player.x+28,y:player.y,time:1,amount:damage(3+(owns('W2-22')?1.5:0),undefined,false)*attackFactor*(owns('W2-23')?4:1),bossFactor,radius:90+(owns('W2-22')?60:0)})}
 player.muzzle=charged?.2:.12;impact(player.x+28,player.y,colors[weapon]||'#a8edff',charged?18:7);
 if(charged){ring(player.x+27,player.y,colors[weapon]||'#d6f5ff',48);shake=Math.max(shake,1.8)}
}
const introDuration=90;
const introWaves=[
 // [Spielzeit, Gegnertyp, Eintrittshöhe, vertikales Tempo]
 [3,0,270],[5,0,340],[7,0,254],[9,0,195],[11,0,286],[13,0,380],
 [15,0,270],[17,0,185],[19,0,360],[20,0,250],[22,0,310],[24,0,420],
 [25,0,290],[27,0,155],[29,0,390],[31,0,235],[33,3,210],[35,0,310],
 [38,3,350],[41,3,170],[45,3,420],[49,3,260],
 [54,4,145,38],[57,3,320],[59,4,435,-38],
 [61,0,210],[63,3,415],[65,0,275],[66,4,345,-30],[68,3,155],
 [70,0,365],[72,3,245],[74,0,430],[76,3,205],[78,0,300],
 [80,4,440,-38],[81,3,170],[83,0,375],[85,4,150,38],[87,3,320],[89,0,235]
];
function shuffleWave(entries,fixedTime){
 const arrivals=shuffled(entries.filter(([at])=>at!==fixedTime).map(([, ...arrival])=>arrival));
 let index=0;
 return entries.map(entry=>entry[0]===fixedTime?entry:[entry[0],...arrivals[index++]]);
}
function introWavePlan(){
 return [[0,32],[32,54],[54,introDuration]].flatMap(([start,end])=>
  shuffleWave(introWaves.filter(([at])=>at>=start&&at<end))
 );
}
const bazaarStart=240, bazaarBossTime=300;
const rearWaveCycle=480, rearWaveOffsets=[113,268,397], rearLanes=[145,243,345,443];
const formationWarning=1.6;
const formationSchedule=[
 // [second in district, name, [enemy type, fixed lane, left entry?] ...]
 [132,'TEPPICHSTAFFEL',[[1,176],[4,368]]],
 [27,'BASARWACHE',[[1,135],[3,285],[4,445]]],
 [129,'DÜNENPATROUILLE',[[5,176],[4,313,true],[6,439]]],
 [106,'ZANGENFLUG',[[4,136,true],[3,281],[6,420,true]]],
 [75,'PALASTGARDE',[[6,144],[8,246,true],[6,355],[9,460,true]]]
];
const blockerCycle=480, blockerOffsets=[68,153,222,367,463], blockerDuration=15;
const carpetLanes=[-48,48];
const patrolEntry=2.4,patrolHold=8.6,patrolExit=2,patrolDuration=patrolEntry+patrolHold+patrolExit;
const blockerPatrols=[
 {sprite:'lantern',w:116,h:178,side:1,x:666,fromY:178,toY:426,hp:32},
 {sprite:'bird',w:180,h:104,side:-1,x:330,fromY:435,toY:148,hp:28},
 {sprite:'barge',w:226,h:108,side:1,x:505,fromY:184,toY:426,hp:38,returnSweep:true}
];
const bazaarWaves=[
 // Four ordered waves. Entries are [second, enemy type, height].
 [[1,3,220],[3,3,355],[5,3,155],[7,3,295],[9,3,420],[11,3,240]],
 [[15,6,170],[17,6,360],[19,6,240],[21,6,430],[23,6,155],[25,6,310]],
 [[29,7,345],[31,7,185],[33,7,400],[35,7,230],[37,7,310],[39,7,165]],
 [[43,3,185],[44.5,6,345],[46,6,415],[47.5,7,225],[49,3,295],
  [50.5,7,155],[52,6,425],[53.5,3,350],[55,7,260]]
];
const bazaarWaveBonus=250;
function bazaarWavePlan(){
 const types=shuffled(bazaarWaves.slice(0,3).map(wave=>wave[0][1]));
 return bazaarWaves.map((wave,i)=>i===3?shuffleWave(wave,49):
  shuffleWave(wave.map(([offset,,y])=>[offset,types[i],y]))
 );
}
function awardBazaarWave(wave){
 if(!wave.closed||wave.awarded||wave.spawned===0||wave.defeated!==wave.spawned)return;
 wave.awarded=true;
 score+=bazaarWaveBonus;
 notice=2.5;noticeText='BASARWELLE KOMPLETT · +'+bazaarWaveBonus;
}
function spawnBazaarWave(previousTime){
 const progress=player.bazaarWaves??=(bazaarWaves.map(()=>({spawned:0,defeated:0,closed:false,awarded:false})));
 const plan=player.bazaarWavePlan??=bazaarWavePlan();
 for(let i=0;i<plan.length;i++){
  const entries=plan[i],wave=progress[i];
  for(const [offset,type,y] of entries){
   const at=bazaarStart+offset;
   if(at>t)break;
   if(previousTime<at){
    const unit=enemy(type,y);
    unit.bazaarWave=wave;
    if(i===3&&offset===49)armBazaarChallenge(unit);
    wave.spawned++;
   }
  }
  if(!wave.closed&&t>=bazaarStart+entries.at(-1)[0]){
   wave.closed=true;
   awardBazaarWave(wave);
  }
 }
}
const laterWaveStart=720,laterWaveEnd=748;
const laterWaveEntries=[
 // Shoot from above and below, then cross the height bands before the combined wave.
 [0,3,150],[2,3,402],[4,3,185],
 [8,4,145,36],[10,4,415,-36],[12,4,145,36],
 [17,3,145],[17,6,418],[19.5,6,145],[19.5,3,418],[22,3,145],[22,6,418]
];
function spawnLaterMainWaves(previousTime){
 const direction=player.laterWaveDirection??=(Math.random()<.5?-1:1);
 for(const [offset,type,y,drift] of laterWaveEntries){
  const at=laterWaveStart+offset;
  if(previousTime>=at||t<at)continue;
  const unit=enemy(type,direction===1?y:560-y);
  if(drift)unit.entryDrift=drift*direction;
  if(offset>=17)unit.fireAlongLane=true;
 }
}
function pfohlenEnemyHealth(hp){return hp*(pfohlenRun?.balance.health??1)}
function enemy(i,y){
 const elite=t>120&&Math.random()<Math.min(.22,.06+t/4500);
 const hp=pfohlenEnemyHealth(Math.round([2,3,4,5,4,6,6,9,9,14][i]*runScale('enemy')*(elite?1.4:1))*(elite?1:.9)*2*(i===0?2:1));
 const sizes=[[42,42],[56,46],[54,34],[46,54],[58,34],[46,58],[60,44],[52,54],[60,48],[78,62]][i];
 const unit={i,x:W+sizes[0]/2+8,y:y??270,w:sizes[0],h:sizes[1],hp,max:hp,age:0,fire:rand(1,2.8),speed:rand(65,100)+Math.min(t/20,90),phase:rand(0,6),flash:0,elite,slow:0,slowTime:0,burnLife:0,burnDps:0};
 enemies.push(unit);
 return unit;
}
function spawnIntroWave(previousTime){
 const plan=player.introWavePlan??=introWavePlan();
 for(const [at,type,y,entryDrift] of plan){
  if(at>t)break;
  if(previousTime>=at)continue;
  const unit=enemy(type,y);
  if(type===0)Object.assign(unit,{speed:85,introSimit:true});
  if(entryDrift)unit.entryDrift=entryDrift;
 }
}
function spawnRearWave(previousTime){
 const cycleStart=Math.floor(t/rearWaveCycle)*rearWaveCycle;
 if(!rearWaveOffsets.some(offset=>previousTime<cycleStart+offset&&t>=cycleStart+offset))return;
 const lanes=rearLanes.filter(y=>Math.abs(y-player.y)>=90);
 for(const y of lanes.slice(0,2)){
  const unit=enemy(4,y);
   const hp=pfohlenEnemyHealth(Math.round(8*runScale('enemy')));
   Object.assign(unit,{rear:true,x:-unit.w/2-8,speed:195,elite:false,hp,max:hp});
 }
}
function updateFormation(previousTime){
 if(secret||boss||golden){formation=null;return}
 if(!formation){
  const [offset,name,units]=formationSchedule[levelIndex];
  const start=Math.floor(t/districtDuration)*districtDuration+offset;
  if(previousTime>=start||t<start||t+12>=nextBoss||starRoute||arcadeFire)return;
  formation={units,releaseAt:start+formationWarning};
  notice=formationWarning;noticeText=name+' · SPUREN MEIDEN';
  sound('formation');
 }
 if(t<formation.releaseAt)return;
 const chain=levelIndex===1?{guards:0}:null;
 for(const [type,y,rear=false] of formation.units){
  const unit=enemy(type,y);
  Object.assign(unit,{formation:true,formationVolleys:2,entryDrift:0,rear,speed:rear?155:138,fire:.7});
  if(chain){unit.chain=chain;unit.leader=type===3;if(unit.leader)chain.leader=unit}
  if(rear)unit.x=-unit.w/2-8;
 }
 formation=null;
}
// The schedule leaves room for the full encounter before a boss can start.
const levelHazards=[
 {offset:169,name:'ARKADENFEUER',lanes:[['y',144],['y',144]]},
 {offset:16,name:'FALLGITTER',lanes:[['x',230],['x',212]]},
 {offset:92,name:'KREUZFEUER',lanes:[['y',120],['x',220],['y',108]]},
 {offset:70,name:'FLUTKAMMER',lanes:[['y',120],['y',108],['y',96]]},
 {offset:110,name:'PALASTGITTER',lanes:[['x',226],['y',100],['x',196]]}
];
const arcadeFirstWarning=1.45, arcadeRepeatWarning=1.05, arcadePulseTime=.32;
function setArcadeLane(fire){
 const [axis,width]=fire.lanes[fire.lanes.length-fire.remaining];
 const vertical=axis==='x';
 const middle=vertical?W/2:H/2,shift=vertical?140:54;
 const sameAxis=fire.axis===axis;
 fire.center=sameAxis?2*middle-fire.center:
  middle+(vertical?(player.x<middle?-shift:shift):(player.y<middle?shift:-shift));
 fire.axis=axis;
 fire.halfGap=width/2;
}
function updateArcadeFire(previousTime){
 if(secret||boss||golden){arcadeFire=null;return}
 if(!arcadeFire){
  const {offset,name,lanes}=levelHazards[levelIndex];
  const start=Math.floor(t/districtDuration)*districtDuration+offset;
  if(t<start||previousTime>=start||t+6>=nextBoss||starRoute||formation||
   enemies.some(e=>e.formation&&e.hp>0))return;
  arcadeFire={name,lanes,remaining:lanes.length,clean:true,firing:false,touched:false,
   phaseStart:start,phaseEnd:start+arcadeFirstWarning};
  setArcadeLane(arcadeFire);
 }
 const fire=arcadeFire;
 if(t>=fire.phaseEnd){
  fire.phaseStart=fire.phaseEnd;
  if(!fire.firing){
   fire.firing=true;
   fire.phaseEnd+=arcadePulseTime;
  }else if(--fire.remaining>0){
   setArcadeLane(fire);
   fire.firing=false;
   fire.touched=false;
   fire.phaseEnd+=fire.axis==='x'?arcadeFirstWarning:arcadeRepeatWarning;
  }else{
   arcadeFire=null;
   if(fire.clean){
    const points=fire.lanes.length===2?350:450;
    score+=points;
    player.arcadeReward={points,until:runTime+2};
    ring(player.x,player.y,'#a9edd3',48);
   }
   return;
  }
 }
 if(!fire.firing||fire.touched)return;
 const vertical=fire.axis==='x';
 const position=vertical?player.x:player.y;
 const halfSize=(vertical?player.w:player.h)/2;
 const before=position-halfSize<fire.center-fire.halfGap;
 const after=position+halfSize>fire.center+fire.halfGap;
 if(before||after){
  fire.touched=true;
  fire.clean=false;
  const direction=before?-24:24;
  hurt('arcade',player.x+(vertical?direction:0),player.y+(vertical?0:direction));
 }
}
function spawnBlocker(previousTime){
 const cycle=Math.floor(t/blockerCycle),cycleStart=cycle*blockerCycle;
 const index=blockerOffsets.findIndex(offset=>previousTime<cycleStart+offset&&t>=cycleStart+offset);
 if(index<0||enemies.some(unit=>unit.blocker))return;
 const unit=enemy(9,(cycle+index)%2===0?205:395);
 const hp=pfohlenEnemyHealth(2*Math.round(55*runScale('enemy')));
 Object.assign(unit,{blocker:true,lifetime:blockerDuration,x:W+165+8,w:330,h:210,speed:24,elite:false,hp,max:hp});
}
function spawnBlockerPatrol(dt){
 blockerPatrolDelay-=dt;
 if(blockerPatrolDelay>0||enemies.some(unit=>unit.blocker&&unit.hp>0))return;
 const cycleTime=t%blockerCycle;
 const nextCarpet=blockerOffsets.find(offset=>offset>cycleTime)??blockerCycle+blockerOffsets[0];
 if(nextCarpet-cycleTime<=patrolDuration||nextBoss-t<=patrolDuration)return;
 if(!blockerPatrolQueue.length)blockerPatrolQueue=blockerPatrols.slice();
 const index=Math.floor(Math.random()*blockerPatrolQueue.length);
 const [patrol]=blockerPatrolQueue.splice(index,1);
 const unit=enemy(9,patrol.fromY),hp=pfohlenEnemyHealth(2*Math.round(patrol.hp*runScale('enemy')));
 const edge=patrol.side===1?W+patrol.w/2+8:-patrol.w/2-8;
 Object.assign(unit,{blocker:true,patrol,edge,x:edge,w:patrol.w,h:patrol.h,hp,max:hp,
  elite:false,lifetime:patrolDuration,sweepTime:0});
 blockerPatrolDelay=rand(65,95);
}
function moveBlockerPatrol(e,dt){
 const {patrol,edge,age}=e;
 const entry=clamp(age/patrolEntry,0,1);
 const exit=clamp((age-patrolEntry-patrolHold)/patrolExit,0,1);
 const progress=Math.min(entry,1-exit);
 e.x=edge+(patrol.x-edge)*progress*progress*(3-2*progress);
 const sweepStep=Math.max(0,Math.min(age,patrolEntry+patrolHold)-Math.max(age-dt,patrolEntry));
 e.sweepTime+=sweepStep*(1-e.slow);
 const phase=e.sweepTime/patrolHold*Math.PI*(patrol.returnSweep?2:1);
 e.y=patrol.fromY+(patrol.toY-patrol.fromY)*(1-Math.cos(phase))/2;
}
const regularEntryLanes=[270,170,375,225,425,125,320,460,200,345,285];
function spawnRareEnemy(y){
 if(!rareEnemyQueue.length)rareEnemyQueue=shuffled(rareEnemies);
 const rareEnemy=rareEnemyQueue.pop(),hp=pfohlenEnemyHealth(16*runScale('enemy'));
 const enemy={i:0,rareEnemy,x:W+38,y,w:60,h:54,hp,max:hp,age:0,fire:1.45,
  speed:112,phase:0,flash:0,elite:false,slow:0,slowTime:0,burnLife:0,burnDps:0};
 if(runMode==='regular'&&!secret&&!player.immortal&&ranchWritable&&ranchRunTime<900&&PfertRanch.canStore(ranchData)){
  if(ranchCarrierDraw===0)enemy.ranchEgg=PfertRanch.rollEgg();
  ranchCarrierDraw--;
 }
 enemies.push(enemy);
 nextRareEnemy=t+rand(120,145);
 notice=2;noticeText=rareEnemy.name.toUpperCase();
 return enemy;
}
const starPaths=[[0,-95,10],[0,95,35],[-45,35,110],[65,0,-85]];
function updateStarRoute(dt){
 if(boss||secret||golden){starRoute=null;starCave=null;return}
 if(!starRoute&&!player.bazaarFork&&levelIndex===1&&t>=bazaarStart+4&&t<bazaarStart+10){
  player.bazaarFork=true;
  starCave={x:W+56,lane:null};
  starRoute={fork:true,index:0,gates:[380,410,375].map((y,i)=>({x:W+28+215*i,y}))};
  spawnPickup(5,178);pickups.at(-1).forkJuice=true;
 }
 if(!starRoute){
  if(starCave||t<nextStarRoute||t+14>nextBoss||notice>0||formation||arcadeFire||enemies.some(e=>e.formation&&e.hp>0))return;
  if((t>=bazaarStart-14&&t<bazaarBossTime)||(t>=laterWaveStart-14&&t<laterWaveEnd))return;
  const lane=clamp(player.y,205,375);
  const heights=starPaths[starRouteIndex++%starPaths.length];
  starRoute={gates:heights.map((dy,i)=>({x:W+28+i*215,y:lane+dy})),index:0};
  nextStarRoute=t+110;
  notice=2;noticeText='STERNENPOST · FLIEGE DURCH DREI SIEGEL';
 }
 const route=starRoute;
 for(const gate of route.gates)gate.x-=145*dt;
 const gate=route.gates[route.index];
 if(gate.x< -28){starRoute=null;return}
 if(Math.abs(player.x-gate.x)>21||Math.abs(player.y-gate.y)>(route.fork?19:29)||route.upper||route.fork&&starCave?.lane==='upper')return;
 ring(gate.x,gate.y,'#a9edd3',32);sound('pickup',{style:'post',step:route.index,x:gate.x});
 if(route.fork&&route.index===0){
  if(starCave)starCave.lane='lower';
  for(const p of pickups)if(p.forkJuice)p.dead=true;
 }
 if(++route.index<route.gates.length)return;
 flightStats.deliveries++;
 const deliveredItem=(route.fork||Math.random()<.3)&&dropGear(player.x,player.y,!!route.fork);
 const burst={x:player.x,y:player.y};
 const centerX=clamp(burst.x,22+starOrbRadius,W-22-starOrbRadius);
 const centerY=clamp(burst.y,85+starOrbRadius,H-22-starOrbRadius);
 for(let i=0;i<10;i++){
  const angle=i*Math.PI/5;
  const roll=Math.random();
  const tier=roll<.5?1:roll<.8?2:roll<.95?3:4;
  const orb=dropOrb(burst.x,burst.y,tier===4?10:tier,32.5,'normal',tier);
  orb.starBurst=burst;
  orb.starX=centerX+Math.cos(angle)*starOrbRadius;
  orb.starY=centerY+Math.sin(angle)*starOrbRadius;
 }
 ring(centerX,centerY,'#a9edd3',starOrbRadius);
 notice=2;noticeText='STERNENPOST · 10 EP-ORBS'+(deliveredItem?' + ITEM':'');
 starRoute=null;
}
function spawnRegularEnemy(){
 const unlocked=secret?4:Math.min(9,Math.floor(t/32));
 const lane=regularEntryLanes[Math.floor(rand(0,regularEntryLanes.length))];
 const y=flyY(W,lane+cameraY*.55,38);
 if(!secret&&t>=nextRareEnemy)spawnRareEnemy(y);
 else if((secret||t>=100)&&spawnIndex%7===0){
  const kind=secret?1:Math.floor(rand(0,3));
  const unit=enemy([2,5,8][kind],y);
  unit.machine=['weaver','diver','beacon'][kind];
  unit.fire=1.75;
 }else{
  const unit=enemy(Math.floor(rand(0,unlocked+1)),y);
 if(!secret)assignEnemyFlight(unit);
 }
 spawnIndex++;
 spawn+=1;
}
function hostileProjectile(x,y,vx,vy,col='#e7b575',size=10,options={}){
 const pace=(1+threat*.075)*hostileShotSpeed;
 if(options.fromBoss&&options.kind==='football')options={...options,bounces:5,life:Infinity};
 return {x,y,vx:vx*pace,vy:vy*pace,w:size,h:size,col,life:8,age:0,...options,
  gravity:(options.gravity||0)*hostileShotSpeed};
}
function extraHostileShot(shot,side){
 const angle=shot.laneLocked?0:.12*side;
 return {...shot,y:shot.y+side*(shot.h+2),
  vx:shot.vx*Math.cos(angle)-shot.vy*Math.sin(angle),
  vy:shot.vx*Math.sin(angle)+shot.vy*Math.cos(angle),
  life:shot.burstAt||shot.life,burstAt:0,bonus:true};
}
function pushHostileShot(shot){
 shots.push(shot);
 if(!pfohlenRun?.units.length)return;
 const extra=pfohlenCombat.hostileExtra(pfohlenRun,shot,shots.length<216&&!inPrecisionFlight());
 if(extra)shots.push(extra);
}
function emitHostileShot(shot){
 if(shots.length>=216)return;
 if(shot.fromBoss){
  pushHostileShot(shot);
  if(++bossShotCount%4===0&&shots.length<216){
   pushHostileShot(extraHostileShot(shot,bossShotCount%8===0?-1:1));
  }
  return;
 }
 // Keep mines and splitters intact and account for them in the next shots.
 enemyShotBudget+=3;
 if(enemyShotBudget<4&&!shot.burstAt)return;
 enemyShotBudget-=4;
 pushHostileShot(shot);
}
function projectile(x,y,vx,vy,color,size,options){
 if(shots.length>=216)return;
 const shot=hostileProjectile(x,y,vx,vy,color,size,options);
 emitHostileShot(shot);
 if((shot.vx||shot.vy)&&++hostileShotCount%5===0){
  emitHostileShot(extraHostileShot(shot,hostileShotCount%10===0?-1:1));
 }
}
const enemyShotTypes=['mortar','sickle','splitter','needle','sickle','mine','needle','pulse','splitter','mortar'];
const normalPulse={reach:175,width:12,life:.16};
const bossPulse={reach:420,width:22,life:.23};
const specialPulseWidth=24;
const bossAttackPatterns=[
 ['needle','strike'],['sickle','needle'],['splitter','mortar'],['mine','sickle'],
 ['pulse','splitter'],['needle','splitter','football'],['mortar','sickle'],
 ['needle','splitter'],['mine','mortar']
];
// Each factory locks the origins and velocities of all waves at telegraph time.
const bossSpecials=[
 [
  ['Teppichwand','#ffc97a',({lane})=>[
   [100,160,220,280,340,400,460,510].filter(y=>Math.abs(y-lane)>59)
    .map(y=>[900,y,-235,0,'needle'])
  ]],
  ['Seidenzange','#ffa6b2',({lane})=>[
   [-1,1].flatMap(side=>[0,30].map(offset=>[860,lane+side*(108+offset),-215,-side*79,'sickle'])),
   [[860,lane,-280,0,'needle']]
  ]]
 ],
 [
  ['Dampfdüsen','#c0f6ff',({lane})=>[
   [lane-84,lane,lane+84].map(y=>[925,y,-325,0,'needle']),
   [lane-42,lane+42].map(y=>[925,y,-335,0,'needle'])
  ]],
  ['Kesseldruck','#f8b98d',({x})=>[
   [-90,0,90].map(offset=>[clamp(x,165,815)+offset,100,-85,104,'mortar',{gravity:70}]),
   [-135,45].map(offset=>[clamp(x,165,815)+offset,510,-70,-160,'mortar',{gravity:65}])
  ]]
 ],
 [
  ['Sucuk-Scheiben','#ffac75',()=>[
   [150,290,430].map(y=>[875,y,-198,0,'splitter',{burstAt:.72,burstCount:5,direction:-1}])
  ]],
  ['Spießregen','#ffde94',({x})=>[
   [-165,-55,55,165].map(offset=>[clamp(x,195,760)+offset,87,0,255,'needle']),
   [-110,0,110].map(offset=>[clamp(x,195,760)+offset,87,0,285,'needle'])
  ]]
 ],
 [
  ['Gewürzspirale','#f2b1ff',({lane})=>[
   [-1,1].flatMap(side=>[55,105,150].map((speed,i)=>[875,lane+side*i*32,-155,side*speed,'sickle',{curve:side*1.2,curveUntil:.85}]))
  ]],
  ['Minengirlande','#ffd07b',()=>[
   [145,290,435].map((y,i)=>[770,y,-105,i%2?35:-18,'mine',{burstAt:1.15+i*.23,burstCount:8,direction:-1}])
  ]]
 ],
 [
  ['Karawanenkreuz','#ffe4a0',({lane})=>[
   [-1,1].flatMap(side=>[-42,42].map(offset=>[side<0?46:910,lane+offset,-side*250,-offset*.42,'needle']))
  ]],
  ['Basartor','#f8b6ff',({lane})=>[
   [lane-82,lane+82].map(y=>[W/2,y,0,0,'pulse',{w:W,originX:W,life:.2}]),
   [[W/2,lane,0,0,'pulse',{w:W,originX:W,life:.2}]]
  ]]
 ],
 [
  ['Doppelpass','#91ddff',({lane})=>[
   [[875,lane-80,-245,-260,'football']],
   [[875,lane+80,-245,260,'football']]
  ]],
  ['Freistoß','#ffedaa',({x,y})=>[
   [-.34,0,.34].map(offset=>{
    const angle=Math.atan2(y-285,x-895)+offset;
    return [895,285,Math.cos(angle)*300,Math.sin(angle)*300,'football'];
   })
  ]]
 ],
 [
  ['Schlackenregen','#ffc087',({x})=>[
   [-150,-50,50,150].map(offset=>[clamp(x,170,780)+offset,91,65,110,'mortar',{gravity:180}]),
   [-100,0,100].map(offset=>[clamp(x,170,780)+offset,91,-75,130,'mortar',{gravity:180}])
  ]],
  ['Glutfront','#ff9e76',({lane})=>[
   [106,178,250,322,394,466].filter(y=>Math.abs(y-lane)>50).map(y=>[920,y,-210,0,'splitter',{burstAt:1.05,burstCount:3,direction:-1}])
  ]]
 ]
];
bossSpecials.push([
 ['Spektralgitter','#bcf6ff',({lane})=>[[-100,0,100],[-50,50]].map(offsets=>offsets.map(d=>[900,lane+d,-260,0,'needle']))],
 ['Brennpunkt','#f8a8ed',({lane})=>[[-1,1].map(s=>[875,lane+s*120,-240,-s*50,'sickle']),[[875,lane,-335,0,'needle']]]]
],[
 ['Schleusentor','#83e5d2',({lane})=>[[-95,95],[-55,55]].map(offsets=>offsets.map(d=>[900,lane+d,-170,0,'mine',{burstAt:1.65,burstCount:3,direction:-1}]))],
 ['Kielwasser','#ffca83',({lane})=>[-1,1].map(s=>[-70,0,70].map(d=>[900,lane+d,-215,s*65,'mortar',{gravity:-s*48}]))]
]);
const bossVolleyDecks=bossAttackPatterns.map((moves,i)=>[...moves,...bossSpecials[i]]);
function nextBossAttack(b){
 const index=b.volleyIndex||0,opening=bossVolleyDecks[b.i];
 const challenge=b.challenge;
 if(!challenge||index<opening.length)return opening[index%opening.length];
 if(!challenge.volleys.length){
  challenge.volleys=shuffled(opening);
  if(challenge.volleys[0]===challenge.lastVolley){
   [challenge.volleys[0],challenge.volleys[1]]=[challenge.volleys[1],challenge.volleys[0]];
  }
 }
 return challenge.volleys[0];
}
function enemyAim(e){return e.fireAlongLane?{x:0,y:e.y}:e.aimTarget||player}
function hostileVolley(type,x,y,target,strong){
 const direction=target.x<x?-1:1;
 switch(type){
  case 'needle':{
   const aim=Math.atan2(target.y-y,target.x-x);
   for(const offset of strong?[-.19,0,.19]:[0]){
    projectile(x,y,Math.cos(aim+offset)*190,Math.sin(aim+offset)*190,'',strong?11:8,{fromBoss:strong,kind:type});
   }
   break;
  }
  case 'sickle':
   for(const sign of strong?[-1,1]:[y<target.y?1:-1]){
    projectile(x,y,direction*180,sign*70,'',strong?14:10,{fromBoss:strong,kind:type,curve:-direction*sign*1.15,curveUntil:.65});
   }
   break;
  case 'splitter':
   projectile(x,y,direction*155,0,'',strong?16:12,{fromBoss:strong,kind:type,burstAt:.85,burstCount:strong?5:3,direction});
   break;
  case 'mortar':
   for(const speed of strong?[145,195,240]:[150]){
    projectile(x,y,direction*speed,-125,'',strong?14:10,{fromBoss:strong,kind:type,gravity:145});
   }
   break;
  case 'mine':
   projectile(x,y,direction*(strong?65:47),0,'',strong?20:15,{fromBoss:strong,kind:type,burstAt:1.2,burstCount:strong?8:4,direction});
   break;
  case 'pulse':{
   const {reach,width,life}=strong?bossPulse:normalPulse;
   projectile(x+direction*reach/2,y,0,0,'',width,{fromBoss:strong,kind:type,w:reach,originX:x,life});
   break;
  }
  case 'football':{
   const vertical=y<270?1:-1;
   projectile(x,y,direction*225,vertical*240,'',28,{fromBoss:strong,kind:type,bounces:2,life:4});
   break;
  }
 }
}
function rareEnemyAttack(e){
 const {attack,color}=e.rareEnemy,x=e.x-25,y=e.y;
 const target=e.aimTarget||player;
 const aim=Math.atan2(target.y-y,target.x-x);
 const direction=target.x<x?-1:1;
 switch(attack){
  case 'fan':
   for(const offset of [-.4,0,.4])projectile(x,y,-165*Math.cos(offset),165*Math.sin(offset),color,10,{kind:'needle'});
   break;
  case 'dive':
   projectile(x,y,-205,105,color,13,{kind:'sickle',curve:.65,curveUntil:.9});
   break;
  case 'aim':
   projectile(x,y,Math.cos(aim)*230,Math.sin(aim)*230,color,13,{kind:'needle'});
   break;
  case 'split':
   projectile(x,y,direction*135,0,color,16,{kind:'splitter',burstAt:.9,burstCount:3,direction});
   break;
  case 'arc':
   projectile(x,y,-155,-155,color,15,{kind:'mortar',gravity:190});
   break;
  case 'cross':
   for(const sign of [-1,1])projectile(x,y+sign*23,-142,-sign*86,color,12,{kind:'sickle'});
   break;
  case 'mine':
   projectile(x,y,-52,0,color,18,{kind:'mine',burstAt:1.6,burstCount:4,direction:-1});
   break;
  case 'pulse':
   hostileVolley('pulse',x,y,{x:x-1,y},false);
   break;
  case 'lanes':
   for(const offset of [-29,29])projectile(x,y+offset,-168,0,color,12,{kind:'needle'});
   break;
  case 'scissor':
   for(const sign of [-1,1])projectile(x,y,-150,sign*92,color,13,{kind:'sickle',curve:sign*1.6,curveUntil:1.1});
   break;
 }
}
function enemyAttack(e){
 if(e.formation){
  const direction=e.rear?1:-1,x=e.x+direction*e.w/2;
  for(const dy of [-16,0,16])projectile(x,e.y+dy,direction*(dy===0?216:186),0,'#ffc48a',12,{kind:'needle',laneLocked:true});
  e.formationVolleys--;
  return;
 }
 if(e.machine){
  const x=e.x-22,y=e.y;
  if(e.machine==='weaver'){
   for(const sign of [-1,1])projectile(x,y+sign*34,-190,-sign*22,'#a4ecd7',11,{kind:'needle'});
  }else if(e.machine==='diver'){
   const sign=y<270?1:-1;
   projectile(x,y,-190,sign*215,'#efbf85',15,{kind:'football',bounces:2,life:3});
  }else{
   for(const sign of [-1,1])projectile(x,y,-85,sign*54,'#ccaeef',13,{kind:'splitter',burstAt:1.1,burstCount:2,direction:-1});
  }
  return;
 }
 if(e.rareEnemy){rareEnemyAttack(e);return}
 if(e.rear){
  projectile(e.x+e.w/2,e.y,170,e.y<player.y?50:-50,'',10,{kind:'sickle',curve:e.y<player.y?-.65:.65,curveUntil:.8});
  return;
 }
 if(e.blocker){
  const x=e.x-e.w/2;
  for(const offset of carpetLanes)projectile(x,e.y+offset,-190,0,'',8,{kind:'needle',laneLocked:true});
  return;
 }
 hostileVolley(enemyShotTypes[e.i],e.x-22,e.y,enemyAim(e),false);
}
function moveHostileShot(shot,dt){
 shot.age=(shot.age||0)+dt;
 if(shot.curve&&shot.age<(shot.curveUntil||1)){
  const angle=Math.atan2(shot.vy,shot.vx)+shot.curve*dt,speed=Math.hypot(shot.vx,shot.vy);
  shot.vx=Math.cos(angle)*speed;shot.vy=Math.sin(angle)*speed;
 }
 if(shot.gravity)shot.vy+=shot.gravity*dt;
 shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
 const fanBall=shot.fromBoss&&shot.kind==='football';
 if(fanBall&&shot.bounces>0){
  const left=shot.w/2,right=W-shot.w/2;
  if((shot.x<=left&&shot.vx<0)||(shot.x>=right&&shot.vx>0)){
   const edge=shot.vx<0?left:right;
   shot.x=edge*2-shot.x;shot.vx=-shot.vx;shot.bounces--;
  }
 }
 if(shot.bounces>0){
  const edge=flightEdges(shot.x),top=edge.top+shot.h/2,bottom=edge.bottom-shot.h/2;
  if(fanBall?((shot.y<=top&&shot.vy<0)||(shot.y>=bottom&&shot.vy>0)):(shot.y<top||shot.y>bottom)){
   const edge=shot.y<=top?top:bottom;
   shot.y=edge*2-shot.y;shot.vy=-shot.vy;shot.bounces--;
  }
 }
 if(fanBall&&shot.bounces===0)shot.life=0;
}
function burstHostileShot(shot){
 shot.life=0;
 if(!aimVisible(shot))return;
 for(let i=0;i<shot.burstCount;i++){
  const angle=shot.kind==='mine'?i*2*Math.PI/shot.burstCount:(i-(shot.burstCount-1)/2)*.23;
  projectile(shot.x,shot.y,shot.direction*Math.cos(angle)*135,Math.sin(angle)*135,'',8,{kind:'needle',fromBoss:shot.fromBoss,...(pfohlenRun?.units.length?{burstChild:true}:null)});
 }
}

const damageCauses={contact:'Gegnerkontakt',projectile:'Feindgeschoss',boss:'Bosskontakt',strike:'Bossvorstoß',
 arcade:'Umgebungsgefahr',precisionWall:'Mauer im Präzisionsflug','boss-impact':'Druckschlag',
 'boss-fire':'Glutfläche','boss-frost':'Frostfeld','boss-lightning':'Blitzgitter','boss-chaos':'Chaosfeld'};
const slipstreamWindow=2.5,slipstreamReload=1.5;
function podReload(){
 const reduction=.09*metaCount('V2',[5,10])+.03*(metaCount('V2',[11,12,14,15,17,18,19])+2*Number(owns('V2-21')));
 const rageReduction=owns('Q4')&&player.overdrive>0?.15:0;
 return 2.5*cardValues.guard(upgrades.guard)*(1-reduction-rageReduction)*(owns('V2-23')?.25:1)*gearFactor('guardCooldown');
}
function grazeShot(shot){
 shot.grazed=true;
 if(pfohlenRun?.units.length&&player.pfohlenMoving)pfohlenCombat.dodge(pfohlenRun,runTime);
 if(owns('V1-13'))player.metaGrazeSpeed=2;
 if(owns('V1-22')&&player.metaGrazeInvCooldown<=0){
  player.inv=Math.max(player.inv,.6);
  player.metaGrazeInvCooldown=8;
 }
 addRage(2,'grazeRage');score+=25;
 particle((player.x+shot.x)/2,(player.y+shot.y)/2,'#b5f7ff',3);
 if(!player.slipstreamCount||player.slipstreamUntil<runTime){
  player.slipstreamCount=0;player.slipstreamUntil=runTime+slipstreamWindow;
 }
 if(++player.slipstreamCount<3){sound('graze');return}
 flightStats.slipstreams++;
 sound('slipstream',{x:player.x});
 player.slipstreamCount=0;player.slipstreamFlash=runTime+1.2;
 score+=125;
 const ready=player.cartridgeReady;
 if(ready)for(const {id} of cartridges){
  if(ready[id]>runTime)ready[id]=Math.max(runTime,ready[id]-slipstreamReload);
 }
 ring(player.x,player.y,'#b5f7dc',36);
}
function showProtection(label){
 if(!player.protectionCue||player.protectionCue.until<=runTime||label!=='UNVERWUNDBAR')player.protectionCue={label,until:runTime+.7};
}
function hurt(source,sourceX=player.x,sourceY=player.y,impactShot=null){
 if(state!=='playing')return;
 if(player.immortal){showProtection('UNSTERBLICH');return}
 if(player.inv>0){showProtection('UNVERWUNDBAR');return}
 const wall=source==='precisionWall';
 player.metaLastHit=runTime;if(owns('V1-16'))player.metaHitSpeed=2;
 if(owns('Q2'))player.metaRevenge=5;
 if(owns('V2-20')&&!player.metaShieldUsed){player.metaShieldUsed=true;player.inv=.3;showProtection('TALENTSCHUTZ');if(!wall){if(owns('V2-22'))shots=shots.filter(s=>Math.hypot(s.x-player.x,s.y-player.y)>90);ring(player.x,player.y,'#aeeaff',90)}sound('block');return}
 const lostHeart=player.effects[2]<=0;
 if(!lostHeart){
  sound('block');showProtection('WEINSCHUTZ');player.effects[2]=0;if(!wall)impact(player.x,player.y,'#ffc3e3',18);
 }else{
  const previousHearts=hearts;
  sound('hurt');hearts=Math.max(0,hearts-1);if(!wall)impact(player.x,player.y,'#f17765',22);flash=damageFrameTime;
  if(hearts<=0&&owns('V3-20')&&!player.metaLastStand){player.metaLastStand=true;hearts=1;showProtection('LETZTER STAND')}
  if(hearts<previousHearts){
   player.slipstreamCount=0;player.slipstreamFlash=0;
   const angle=sourceX===player.x&&sourceY===player.y?-Math.PI/2:Math.atan2(sourceY-player.y,sourceX-player.x);
   player.lastDamage={source,x:sourceX,y:sourceY,angle,time:runTime};
  }
  if(hearts===1&&owns('V3-16')&&!player.metaRecover){player.metaRecover=true;heal(1);showProtection('HERZ REGENERIERT')}
 }
 player.inv=1.5*(1+.06*(metaCount('V3',[11,12,14,15,17,18,19])+2*Number(owns('V3-21')))+.03*metaCount('V2',[1,2,3,4,6,7,8,9]))*(lostHeart?gearFactor('hitProtection'):1);shake=4;if(hearts<=0){
  const inset=source==='contact'||source==='projectile'||source?.startsWith('boss-')?pilotHitInset:0;
  player.fatalFrame={x:player.x,y:player.y,w:player.w-inset,h:player.h-inset,source,
   shot:impactShot?{...impactShot}:null};
  render(true);player.fatalFrame.image=snapshot();
  end();
 }
 if(hearts===1&&owns('K3-20')&&!player.metaNotreserve){player.metaNotreserve=true;player.rage=Math.min(100,player.rage+60*gearFactor('allRage'))}
}
const scoreKey='pfert-scoreboard-v1',bestTimeKey='pfert-best-times-v1';
const bestTimes=new Map();
function recordBestTime(mode,skill,seconds){
 if(!skill)return null;
 const key=JSON.stringify([mode==='Zugabe'?'Zugabe':'Arcade',skill]);
 let stored={};
 try{
  const data=JSON.parse(window.localStorage.getItem(bestTimeKey));
  if(data&&typeof data==='object'&&!Array.isArray(data))stored=data;
 }catch{}
 const previous=Math.max(bestTimes.get(key)??-1,Number.isFinite(stored[key])&&stored[key]>=0?stored[key]:-1);
 if(seconds>previous){
  bestTimes.set(key,seconds);
  try{window.localStorage.setItem(bestTimeKey,JSON.stringify({...stored,[key]:seconds}))}catch{}
 }
 return {previous,seconds};
}
function bestTimeSummary(result){
 if(!result)return '';
 const {previous,seconds}=result;
 const label=previous<0?'Erste Bestzeit · '+clock(seconds):
  seconds===previous?'Bestzeit eingestellt · '+clock(previous):
  seconds>previous?'Neue Bestzeit · '+clock(seconds)+' · '+clock(seconds-previous)+' länger':
  'Bisherige Bestzeit · '+clock(previous)+' · '+clock(previous-seconds)+' kürzer';
 return '<p class="run-stats">'+label+'</p>';
}
let recentScores=[],scoreStorageDirty=false;
function saveScore(points,seconds,mode,skill){
 let available=true;
 try{const raw=scoreStorageDirty?null:window.localStorage.getItem(scoreKey);if(raw!==null){const data=JSON.parse(raw);if(!Array.isArray(data))throw new Error('invalid scores');recentScores=data.filter(entry=>entry&&Number.isFinite(entry.points)&&entry.points>=0&&Number.isFinite(entry.seconds)&&entry.seconds>=0).slice(0,10)}}catch(error){available=false}
 const current={points:Math.max(0,Math.floor(points)),seconds:Math.max(0,Math.floor(seconds)),...(mode?{mode}:{}),...(skill?{skill}:{})};
 recentScores=[current,...recentScores].slice(0,10);
 try{window.localStorage.setItem(scoreKey,JSON.stringify(recentScores));scoreStorageDirty=false}catch(error){scoreStorageDirty=true;available=false}
 const group=value=>value==='Zugabe'?'Zugabe':value==='Abspann'||value==='Arcade'?'Arcade':'Frühere Runden';
 const ranked=recentScores.map((entry,index)=>({...entry,current:index===0,index})).filter(entry=>group(entry.mode)===group(mode)).sort((a,b)=>b.points-a.points||a.index-b.index);
 const history=recentScores.filter(entry=>group(entry.mode)!==group(mode));
 return {ranked,available,group:group(mode),history,best:recordBestTime(mode,skill,current.seconds)};
}
function scoreTable(result){
 const rows=result.ranked.map((entry,index)=>'<li'+(entry.current?' class="score-current" aria-current="true"':'')+'><span>'+(index+1)+'. '+(entry.current?'▶ ':'')+'</span><strong>'+entry.points+' Punkte</strong><span>'+clock(entry.seconds)+(entry.mode==='Zugabe'?' · Zugabe':entry.mode==='Abspann'?' · Abspann':'')+'</span></li>').join('');
 const history=result.history?.length?'<details><summary>Andere und frühere Runden</summary><ol>'+result.history.map(entry=>'<li>'+entry.points+' Punkte · '+clock(entry.seconds)+' · '+(entry.mode==='Zugabe'?'Zugabe':entry.mode==='Abspann'?'Abspann':entry.mode==='Arcade'?'Arcade':'Frühere Runde')+'</li>').join('')+'</ol></details>':'';
 return '<section class="scoreboard" aria-label="Punktetafel"><h2>'+result.group+' · PLATZ '+(result.ranked.findIndex(entry=>entry.current)+1)+'</h2><ol>'+rows+'</ol>'+history+(result.available?'':'<p>Speicherung nicht verfügbar – Ergebnisse gelten nur für diese Sitzung.</p>')+'</section>';
}
function damageSummary(){
 const cause=damageCauses[player.lastDamage?.source];
 return cause?'<p class="run-stats">Letzter Herzverlust · '+cause+'</p>':'';
}
function flightSummary(){
 const {enemies,bosses,bestCombo,slipstreams,deliveries}=flightStats;
 const stats=[['Abschüsse',enemies],['Bosse',bosses],['Beste Käsekette',bestCombo],['Windschatten',slipstreams],['Sternenpost',deliveries]];
 return '<dl class="flight-stats" aria-label="Rundenstatistik">'+stats.map(([label,value])=>
  '<div><dt>'+label+'</dt><dd>'+numberLabel.format(value)+'</dd></div>').join('')+'</dl>';
}
function talentProgressText(){return 'Talentpunkte · Spielzeit +'+metaTimePoints+' · Bosse +'+metaBosses+' · nächster Zeit-Punkt in '+clock(Math.ceil(600-metaData.seconds))}
let lastRoast=-1;
function showHitFrame(){
 const f=player?.fatalFrame;if(!f||state!=='over')return;
 overlay.classList.add('hidden');state='inspect';c.drawImage(f.image,0,0);
 c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(f.x-f.w/2,f.y-f.h/2,f.w,f.h);
 const s=f.shot;
 if(s){PfertArt.hostile(c,s);c.strokeStyle='#f66';c.strokeRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h);
  const angle=Math.atan2(s.vy,s.vx);
  c.save();c.translate(s.x,s.y);c.rotate(angle);c.beginPath();c.moveTo(0,0);c.lineTo(44,0);
  c.lineTo(34,-6);c.moveTo(44,0);c.lineTo(34,6);c.stroke();c.restore();
 }
 c.fillStyle='#101526';c.fillRect(15,72,540,35);c.fillStyle='white';c.font='16px sans-serif';
 c.fillText('Trefferlupe · '+(damageCauses[f.source]||f.source)+' · Klick / Esc / B zurück',24,96);
}
function closeHitFrame(){
 if(state!=='inspect')return;
 state='over';overlay.classList.remove('hidden');lastRenderedState=null;
}
function end(died=true,victory=false){
 if(victory?state!=='encore':died?state!=='playing':state!=='paused'||pauseView!=='confirmEnd')return;
 checkpointRanch();
 pausedFrom=null;
 clearRunGear();
 if(typeof PfertSound!=='undefined')PfertSound.stopMusic();
 if(died)sound('die');
 if(runMode!=='regular'){finishUnranked();return}
 let talentProgress='';
 if(metaAvailable){
  bankRunTalents(0,true);
  talentProgress='<p class="run-stats" id="run-talent-progress">'+talentProgressText()+'</p>';
 }
 state='over';cancelCharge();overlay.classList.remove('hidden');overlay.classList.remove('upgrade-overlay','pause-overlay','gear-overlay');overlay.classList.add('game-over');
 let roast=Math.floor(rand(0,roasts.length));if(roast===lastRoast)roast=(roast+1)%roasts.length;lastRoast=roast;
 const results=died||victory?saveScore(score,runTime,player.encore?'Zugabe':victory?'Abspann':'Arcade',player.skill.id):null;
 const comeback=comebacks[Math.floor(rand(0,comebacks.length))],build=Object.values(upgrades).reduce((a,b)=>a+b,0);
 overlay.innerHTML=(died?'<div class="eyebrow">✦ DER BASAR HAT DICH AUSGELACHT ✦</div><h1>OH PFERT<span>✦</span></h1>'+
  '<p class="roast">'+roasts[roast]+'</p><p class="comeback">'+comeback+'</p>':
  victory?(player.victoryBoss===8?'<h1>Gezeitenwerft besiegt</h1>':'<h1>Abspann · Pascha besiegt</h1>'):'<h1>Runde beendet</h1>')+
  '<button id="result-home">Zurück zum Hauptmenü · Esc / Start</button>'+
  '<p class="run-stats">'+numberLabel.format(score)+' Punkte · '+clock(runTime)+' überlebt · Stufe '+level+' · '+build+' Karten · '+player.skill.title+'</p>'+
  damageSummary()+(died&&player.fatalFrame?'<button id="inspect-hit">Trefferlupe öffnen · L / Y</button>':'')+flightSummary()+'<div class="result-actions"><button id="again">ICH BIN NOCH NICHT FERTIG →</button>'+
  (metaAvailable?'<button id="talents">TALENTBAUM · '+metaData.points+' PUNKTE · T / B</button>':'')+
  '</div>'+
  '<p class="hint">ENTER<span class="pad-only"> / '+padHint(0)+'</span></p>'+talentProgress+(results?bestTimeSummary(results.best)+scoreTable(results):'')+buildDetails();
 overlay.scrollTop=0;
 bindHomeControls();
}
function setupSegments(b){
 const baseHealth=b.max*12.5*.9;
 const healthMultiplier=2*bossHealthMultiplier*(b.i===5?.6:1);
 const layout=PfertArt.bossLayout(b.i),weight=layout.reduce((sum,p)=>sum+(p.weight||1),0);
 b.parts=layout.map(part=>{
  const xs=part.points.map(point=>point[0]),ys=part.points.map(point=>point[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const hp=pfohlenEnemyHealth(Math.ceil(baseHealth*(part.weight||1)/weight)*healthMultiplier);
  return {...part,dx:(left+right)/2,dy:(top+bottom)/2,w:right-left,h:bottom-top,hp,max:hp,flash:0};
 });
 b.hp=b.parts.reduce((sum,p)=>sum+p.hp,0);b.max=b.hp;return b;
}
function partHit(rect,b,part){
 const cx=rect.x-b.x,cy=rect.y-b.y,hw=rect.w/2,hh=rect.h/2;
 if(!rect.angle&&(Math.abs(cx-part.dx)>hw+part.w/2||Math.abs(cy-part.dy)>hh+part.h/2))return false;
 const cos=rect.angle?rect.cos:1,sin=rect.angle?rect.sin:0;
 // Test the outline against the box in shot coordinates. A concave handle can surround empty air.
 const local=([x,y])=>[(x-cx)*cos+(y-cy)*sin,(y-cy)*cos-(x-cx)*sin];
 let [ax,ay]=local(part.points.at(-1)),inside=false;
 for(const point of part.points){
  const [bx,by]=local(point);
  if((ay>0)!==(by>0)&&ax-ay*(bx-ax)/(by-ay)>0)inside=!inside;
  if(Math.abs(bx)<=hw&&Math.abs(by)<=hh)return true;
  if(Math.max(ax,bx)>=-hw&&Math.min(ax,bx)<=hw&&Math.max(ay,by)>=-hh&&Math.min(ay,by)<=hh){
   // Project onto the edge normal; the other separating axes are the two box axes above.
   const dx=bx-ax,dy=by-ay;
   if(Math.abs(ax*dy-ay*dx)<=hw*Math.abs(dy)+hh*Math.abs(dx))return true;
  }
  ax=bx;ay=by;
 }
 return inside;
}
function beamHitsBox(rect,box){
 const dx=box.x-rect.x,dy=box.y-rect.y;
 const {cos,sin}=rect,c=Math.abs(cos),s=Math.abs(sin);
 return 2*Math.abs(dx)<box.w+rect.w*c+rect.h*s&&
  2*Math.abs(dy)<box.h+rect.w*s+rect.h*c&&
  2*Math.abs(dx*cos+dy*sin)<rect.w+box.w*c+box.h*s&&
  2*Math.abs(dy*cos-dx*sin)<rect.h+box.w*s+box.h*c;
}
function traceBeam(beam,angle,length,dealsDamage){
 beam.angle=angle;beam.length=length;
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const rect={x:beam.x+cos*length/2,y:beam.y+sin*length/2,w:length,h:beam.width,angle,cos,sin};
 const forward=!angle&&length===W-beam.x;
 if(golden&&(forward?golden.x>=beam.x&&Math.abs(golden.y-beam.y)<golden.h/2+beam.width:
  beamHitsBox({...rect,h:beam.width*2},golden))){
  score+=500;beginTransition('enter');return true;
 }
 if(!dealsDamage)return false;
 const impactPoint=(x,y)=>{
  if(!angle)return {x,y:beam.y};
  const along=clamp((x-beam.x)*cos+(y-beam.y)*sin,0,length);
  return {x:beam.x+cos*along,y:beam.y+sin*along};
 };
 const beamHit=(target,amount,x,y)=>{
  beam.hitTargets?.add(target);
  const split=beam.breakRank&&beam.splitTargets&&!beam.splitTargets.has(target)?beam.breakRank:0;
  if(split)beam.splitTargets.add(target);
  onHit({damage:amount,bossFactor:beam.bossFactor,style:'prism',vx:cos,vy:sin,charged:beam.charged,
   elements:beam.elements,metaCritical:beam.metaCritical,breakRank:split,snakeRank:beam.snakeRank,cardCopy:beam.cardCopy},target,x,y);
 };
 const source={charged:beam.charged,metaCritical:beam.metaCritical,vx:cos,vy:sin};
 for(const e of enemies){
  if(e.hp<=0||beam.hitTargets?.has(e))continue;
  const inBeam=forward?e.x>beam.x&&e.x<=W+e.w/2&&Math.abs(e.y-beam.y)<e.h/2+beam.width/2:beamHitsBox(rect,e);
  if(!inBeam)continue;
  const {x,y}=impactPoint(e.x,e.y);
  e.lastCharged=!!beam.charged;e.lastImpact=beam.style||'port';
  damageEnemy(e,modifyDirectHit(e,beam.damage*pfohlenPfertFactor(beam,e),source,false,x,y),x,y);
  notePfohlenPfertHit(beam,e,false);
  beamHit(e,beam.damage,x,y);
 }
 if(boss)for(const part of [...boss.parts]){
  if(!boss)break;
  if(part.hp<=0||beam.hitTargets?.has(part)||!partHit(rect,boss,part))continue;
  const {x,y}=impactPoint(boss.x+part.aim[0],boss.y+part.aim[1]);
  const amount=beam.damage*(beam.charged?.35:1)*(beam.charged&&owns('Q8')?1.15:1);
  damagePart(part,modifyDirectHit(part,amount*pfohlenPfertFactor(beam,part),source,true,x,y),x,y,beam.bossFactor??1);
  notePfohlenPfertHit(beam,part,true);
  beamHit(part,amount,x,y);
 }
 return false;
}
function updateBeam(beam,dt){
 const age=beam.maxLife-beam.life,shotAngle=beam.shotAngle||0;
 const nextAge=age+Math.min(dt,beam.life);
 const baseY=player.y-2+(beam.offset||0);
 beam.x=player.x+(beam.moon?48:27);beam.y=baseY;
 beam.life-=dt;beam.tick-=dt;
 beam.seekOffset=beam.seekOffset||0;
 if(beam.seekRank){
  const target=enemies.find(e=>e.hp>0&&aimVisible(e)&&e.x>beam.x&&Math.abs(e.y-baseY)<300)||bossAimPoint(beam.x,baseY+beam.seekOffset);
  if(target)beam.seekOffset+=(target.y-baseY-beam.seekOffset)*Math.min(1,dt*cardValues.seekShot(beam.seekRank,true));
 }
 const snakeAge=beam.pulse?nextAge:age;
 beam.y=baseY+beam.seekOffset+Math.sin(snakeAge*8)*cardValues.snakeShot(beam.snakeRank||0,true);
 const dealsDamage=!!beam.hitTargets||beam.tick<=0;
 if(dealsDamage)beam.tick=beam.pulse?Infinity:.12;
 return traceBeam(beam,shotAngle,(W-beam.x)/Math.cos(shotAngle),dealsDamage);
}
function startBoss(bazaarEncounter=false){
 starRoute=null;starCave=null;formation=null;arcadeFire=null;
 const position=bossCount%mainBossOrder.length,i=mainBossOrder[position],cycle=Math.floor(bossCount/mainBossOrder.length);
 const openingHealth={0:.35,1:.44,2:.52,3:.75,4:.80};
 const base=cycle?176+18*cycle+position*9:(90+i*15)*(openingHealth[i]??1);
 const attackRate=i===1?1.5:1;
 boss=setupSegments({i,x:i===0&&bazaarEncounter?1050:830,y:270,w:150,h:146,hp:0,max:base*runScale('boss'),age:0,fire:1.5/attackRate,warning:0,attackRate});
 boss.challenge=createBossChallenge(i,cycle);
 if(i===1||i>=7||(bazaarEncounter&&bossCount===0))boss.encounter={phase:1};
 stashBossPickups();
 if(runMode==='regular'&&hearts<=2)reliefPickup(96);
 sound('boss');bossCount++;nextBoss+=cycle?300:firstBossGaps[position];enemies=[];shots=[];notice=3;noticeText=bosses[i].toUpperCase();ring(830,270,'#ffd58b',130);
}
function stashBossPickups(){
 bossPickups.push(...pickups.filter(p=>!p.dead));
 pickups=[];
}
function restoreBossPickups(){
 pickups.push(...bossPickups);
 bossPickups=[];
}
function enterRuhr(){secretType=golden&&golden.kind===2?2:1;secret=true;secretTime=0;golden=null;boss=null;enemies=[];shots=[];bullets=[];beams=[];pickups=[];spawn=1;notice=4;noticeText=secretType===2?'NACHTSCHICHT AM HOCHOFEN':'GEHEIMLEVEL: GLÜCK AUF, PFERT!';player.inv=2}
function leaveRuhr(){
 const defeated=boss?.hp===0?bosses[boss.i]:null;
 for(const loot of gearDrops)loot.returning=false;
 secret=false;secretType=0;boss=null;enemies=[];shots=[];bullets=[];beams=[];
 restoreBossPickups();spawn=2;notice=4;player.inv=2;
 noticeText=defeated?'BESIEGT · '+defeated.toUpperCase():'ZURÜCK IN DIE WOLKEN!';
}
function startRuhrBoss(){arcadeFire=null;sound('boss');const i=secretType===2?6:5;boss=setupSegments({i,x:830,y:270,w:150,h:146,max:(i===6?155*.30:104)*runScale('boss'),age:0,fire:1.5,warning:0,encounter:{phase:1}});boss.challenge=createBossChallenge(i);stashBossPickups();enemies=[];shots=[];notice=3;noticeText=bosses[i].toUpperCase()}
function vizierGuard(part){return boss?.i===0&&boss.strike&&part.role===1&&part.hp>0}
function directHitGuard(target,source,isBoss,x,y){
 const moved=source.stepX||source.stepY;
 const vx=moved?source.stepX:source.vx??1,vy=moved?source.stepY:source.vy??0;
 const lanternFrontHit=target.patrol?.sprite==='lantern'&&vx>0&&vx>=Math.abs(vy);
 const scale=isBoss&&vizierGuard(target) ? .65 : lanternFrontHit ? .55 : 1;
 if(scale<1){
  target.armorFlash=runTime+.10;
  particle(x,y,'#ffd284',4,.7);
 }
 return scale;
}
function modifyDirectHit(target,amount,source,isBoss,x,y){
 const high=target.hp/target.max>.70;let bonus=high?.03*metaCount('A2',[1,2,3,4,6,7,8,9]):0;
 if(!target.metaOpened&&owns('A2-13'))bonus+=.60;target.metaOpened=true;
 if(player.metaPrecisionTarget!==target){player.metaPrecisionTarget=target;player.metaPrecisionCount=0}player.metaPrecisionCount++;
 if(owns('A2-20')&&player.metaPrecisionCount%4===0)bonus+=.75;
 if(isBoss&&source.metaCritical&&owns('A2-16'))bonus+=.30;
 if(target.burnLife>0||target.slowTime>0)bonus+=.03*metaCount('A3',[1,2,3,4,6,7,8,9]);
 return amount*(1+bonus)*(owns('A3-23')?.9:1)*directHitGuard(target,source,isBoss,x,y);
}
function damageEnemy(e,amount,x,y,pfertAttack=true){
 if(e.hp<=0)return;
 e.metaLastDamage=amount;
 const armored=e.patrol?.sprite==='lantern'||e.patrol?.sprite==='bird';
 sound('hit',{type:e.i,x,armored});
 const finisher=pfertAttack&&e.hp/e.max<.35?1+cardValues.execute(upgrades.execute):1;
 e.hp-=amount*finisher;e.flash=.085;
 particle(x,y,'#e8faff',5);
 if(flashes.length<28)flashes.push({x,y,r:12,life:.08,maxLife:.08,magic:['frost','chain','port','storm','light','vortex','prism','orbit'].includes(e.lastImpact)});
 if(e.hp<=0)death(e);
}
function applyAilment(b,e){
 const duration=1+.12*metaCount('A3',[5,10]);
 const elements=b.elements||attackElements(!!b.charged),slow=Math.min(.65,Math.max(b.slow||0,elements.frost));
 if(slow>0){
  const existing=e.slowTime>0?e.slow:0;
  e.slow=Math.min(.65,existing+(1-existing)*slow);
  e.slowTime=Math.max(e.slowTime||0,1.8*duration);
  e.pfertFrostUntil=Math.max(e.pfertFrostUntil||0,runTime+1.8*duration);
 }
 const burnBonus=1+.06*(metaCount('A3',[11,12,14,15,17,18,19])+2*Number(owns('A3-21')))+(owns('Q3')&&player.overdrive>0?.24:0)+(owns('Q9')&&activeWeapon()>=0?.24:0);
 if(elements.fire>0){
  const amount=b.damage*elements.fire*(e.aim?b.bossFactor??1:1)*burnBonus*(owns('A3-23')?2.50:1);
  if(!(e.burnLife>0)){e.burnDps=0;e.glutStacks=0;e.glutDps=0}
  if(b.skillElement==='element'){
   const other=Math.max(0,(e.burnDps||0)-(e.glutDps||0)*(e.glutStacks||0));
   e.glutStacks=Math.min(3,(e.glutStacks||0)+1);
   e.glutDps=Math.max(e.glutDps||0,amount);
   e.burnDps=other+e.glutDps*e.glutStacks;
  }else e.burnDps=Math.max(e.burnDps||0,amount);
  e.burnLife=1.8*duration;
 }
}
function eruptElement(kind,target,x,y){
 if(elementalBursts.some(effect=>effect.target===target&&effect.kind===kind&&effect.life>.36))return;
 if(elementalBursts.length>=24)elementalBursts.shift();
 if(target?.aim&&boss){x=boss.x+target.aim[0];y=boss.y+target.aim[1]}
 else if(target&&!target.aim){x=target.x;y=target.y}
 const combo=elementalBursts.some(e=>e.target===target&&e.kind!==kind);
 pulseFx(x,y,combo?'#fff5b0':({fire:'#ff8247',earth:'#c89873',lightning:'#a8efff',frost:'#73cfff'})[kind]||'#fff',combo?38:22,kind);
 elementalBursts.push({kind,target,x,y,offset:Math.min(22,(target?.w||24)*.3),life:.52,maxLife:.52});
}
function showElementalHit(elements,target,x,y){
 if(elements.fire>0)eruptElement('fire',target,x,y);
 if(elements.frost>0)eruptElement('frost',target,x,y);
 if(elements.lightning||elements.chainBonus>0)eruptElement('lightning',target,x,y);
 if(elements.earth)eruptElement('earth',target,x,y);
}
function onHit(b,e,x,y){
 if(e){applyAilment(b,e);
  player.metaElementHits=(player.metaElementHits||0)+1;
  if(player.metaElementHits%10===0){const duration=1+.12*metaCount('A3',[5,10]);if(owns('A3-13')){const burnBonus=1+.06*(metaCount('A3',[11,12,14,15,17,18,19])+2*Number(owns('A3-21')));e.burnLife=Math.max(e.burnLife||0,2*duration);e.burnDps=Math.max(e.burnDps||0,b.damage*.45*(e.aim?b.bossFactor??1:1)*burnBonus*(owns('A3-23')?2.50:1))}if(owns('A3-16')){e.slow=Math.max(e.slow||0,.45);e.slowTime=Math.max(e.slowTime||0,2*duration)}}
  if(owns('A3-20')&&runTime>=(player.metaSparkReady||0)){const target=enemies.filter(v=>v!==e&&v.hp>0).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(target){player.metaSparkReady=runTime+1;arcs.push({x,y,tx:target.x,ty:target.y,life:.16,maxLife:.16});damageEnemy(target,b.damage*.75*(owns('A3-23')?2.50:1),target.x,target.y);eruptElement('lightning',target)}}
  const pfertFrost=e.pfertFrostUntil>runTime||e.slowTime>0&&!(e.pfohlenFrostUntil>runTime);
  const fireAndFrost=e.slowTime>0&&(e.burnLife>0||pfertFrost&&e.pfohlenEmberUntil>runTime);
  if(upgrades.shatter>0&&fireAndFrost&&!(e.shatterCooldown>0)){
   e.shatterCooldown=.4;ring(x,y,'#bbf4ff',62+upgrades.shatter*8);flashes.push({x,y,r:35,life:.1,maxLife:.1});sound('shatter');
   for(const target of enemies)if(target.hp>0&&Math.hypot(target.x-x,target.y-y)<70){
    damageEnemy(target,b.damage*cardValues.shatter(upgrades.shatter),target.x,target.y);
    showElementalHit({fire:1,frost:1},target);
   }
  }
 }
 const elements=b.elements||attackElements(!!b.charged);
 showElementalHit(elements,e,x,y);
 if(b.skillElement==='precision'&&!elements.earth)eruptElement('earth',e,x,y);
 const count=Math.max(b.chain||0,elements.lightning?1:0)+elements.chainBonus;
 if(count>0){let origin={x,y};const used=new Set(e?[e]:[]);for(let i=0;i<count;i++){
  let target=null,nearest=(b.chain?175:120)**2;
  for(const candidate of enemies){
   if(candidate.hp<=0||used.has(candidate))continue;
   const distance=(candidate.x-origin.x)**2+(candidate.y-origin.y)**2;
   if(distance<nearest){target=candidate;nearest=distance}
  }
  if(!target)break;
  used.add(target);
  if(arcs.length<36)arcs.push({x:origin.x,y:origin.y,tx:target.x,ty:target.y,life:.16,maxLife:.16});
  target.lastCharged=!!(b.charged||b.sourceCharged);damageEnemy(target,b.damage*(b.chain?.5:.2)*cardValues.cascade(upgrades.cascade)*(owns('A3-23')?2.50:1),target.x,target.y);applyAilment(b,target);
  showElementalHit({...elements,lightning:true},target,target.x,target.y);origin=target;
 }}
 if(b.cardCopy||(b.generation||0)>=1)return;
 const baseSplit=Math.max(b.split||0,elements.earth?2:0),cardSplit=cardValues.breakShot(b.breakRank,baseSplit>0);
 const split=Math.min(7,baseSplit+cardSplit+elements.forkBonus);
 if(split&&!b.fragmented&&Number.isFinite(b.vx)&&Number.isFinite(b.vy)){
  b.fragmented=true;const angle=Math.atan2(b.vy,b.vx);for(let i=0;i<split;i++){
   const child=addBullet(angle+(i-(split-1)/2)*.23,b.split?'prism':b.style,false,0,.5);
   if(!child)continue;
   child.x=x+8;child.y=y;child.split=0;child.generation=1;
   if(e)child.hit.add(e);
   child.elements={...elements};child.chain=b.chain||0;child.slow=b.slow||0;child.blast=b.blast;
   child.homing=false;child.snakeRank=b.snakeRank||0;child.sourceCharged=!!(b.charged||b.sourceCharged);
   child.bossFactor=b.bossFactor;child.damage=b.damage*(i>=baseSplit&&i<baseSplit+cardSplit?breakShotDamage:hitFragmentDamage);child.life=1.2;
  }ring(x,y,'#c7ffff',34);sound('split');
 }
}
function damagePart(part,amount,x,y,bossFactor=1,pfertAttack=true){
 if(!boss||part.hp<=0)return;
 if(boss.i===0&&boss.breakChoice==='armor'&&part.role===0)amount*=1.6;
 const challenge=boss.challenge;
 if(challenge?.exposed===part&&challenge.exposedUntil>runTime)amount*=1.30;
 const finalDamage=amount*bossFactor*(pfertAttack&&part.hp/part.max<.35?1+cardValues.execute(upgrades.execute):1);
 const threshold=boss.max*(bossGateHealth[challenge?.stage]??(challenge?.finalReady ? .15 : 0));
 const damage=Math.min(part.hp,finalDamage,Math.max(0,boss.hp-threshold));
 if(damage<=0)return;
 part.hp=Math.max(0,part.hp-damage);
 if(threshold>0&&boss.hp-damage<=threshold+1e-7)challenge.gatePending=true;
 part.flash=.1;particle(x,y,'#fff0c8',8);if(flashes.length<28)flashes.push({x,y,r:18,life:.09,maxLife:.09});
 if(part.hp===0){sound('segment',{x});addRage(15,'killRage');score+=500;const life=.55;rings.push({x:boss.x+part.aim[0],y:boss.y+part.aim[1],fracture:true,life,maxLife:life});particle(x,y,'#ffbe7b',18);shake=4;notice=1.5;noticeText='SEGMENT ZERSTÖRT!'}
 if(boss.i===0&&part.hp===0&&!boss.breakChoice&&(part.role===1||part.role===2)){
  boss.breakChoice=part.role===1?'armor':'arm';
  noticeText=part.role===1?'RÜSTUNG GEBROCHEN · KERN OFFEN':'ARM GEBROCHEN · TEPPICHWAND GESCHWÄCHT';
 }
 boss.hp=boss.parts.reduce((sum,p)=>sum+p.hp,0);
 if(boss.hp>0)return;
 const defeated=boss;
 player.bossChillUntil=player.bossShockUntil=player.bossDreadUntil=0;
 flightStats.bosses++;
 if(player.contract===2)settleContract(hearts>=4);
 if(!secret&&runMode==='regular')heal(1);
 sound('bossClear');
 dropGear(defeated.x,defeated.y,true,secret);
 if(defeated.i===0)firstBossDefeated=true;
 bankRunTalents(1);
 if(owns('B3-20'))player.metaBossSpeed=5;
 if(owns('W1-20')&&!player.bossSpecialUsed){
  const weapon=activeWeapon(),max=player.effectMax||18;
  if(weapon>=0&&player.effects[weapon]<max){
   const refill=owns('W1-23')?1:2/3;
   player.effects[weapon]=Math.min(max,player.effects[weapon]+max*refill);
   player.bossSpecialUsed=true;
  }
 }
 dropOrb(defeated.x,defeated.y,10,32.5,'boss',3);
 score+=2000+defeated.i*500;
 ring(defeated.x,defeated.y,'#fff1ba',150);
 particle(defeated.x,defeated.y,'#ffbd7c',60,2);
 for(let j=0;j<=defeated.i+3;j++){
  const angle=j*2*Math.PI/(defeated.i+4);
  pulseFx(defeated.x+55*Math.cos(angle),defeated.y+55*Math.sin(angle),colors[defeated.i],40+j*4);
 }
 deaths.push({...defeated,boss:true,secret,life:1.2,age:0,rotation:.3});shake=5;
 if(secret)beginTransition('leave');
 boss=null;shots=[];restoreBossPickups();
 notice=3;noticeText='BESIEGT · '+bosses[defeated.i].toUpperCase();
 const arcadeClear=defeated.i===2&&!player.encore;
 const encoreClear=defeated.i===8&&player.encore&&bossCount===mainBossOrder.length;
 if(runMode==='regular'&&(arcadeClear||encoreClear)){
  player.victoryBoss=defeated.i;
  state='encore';cancelCharge();padBlocked=true;
  const heading=arcadeClear?'Pascha besiegt':'Gezeitenwerft besiegt';
  const detail=arcadeClear?'<p>Vier weitere Bosse warten in der Zugabe.</p>':'';
  const play=arcadeClear?'Zugabe spielen':'Weiterfliegen';
  overlay.innerHTML='<h2>'+heading+'</h2><p>'+score+' Punkte · '+clock(runTime)+'</p>'+detail+
   '<button id="credits">Abspann und Wertung · A</button><button id="encore">'+play+' · B</button>'+
   '<button id="victory-home">Zurück zum Hauptmenü · Esc / Start</button>';
  overlay.classList.remove('hidden');document.getElementById('credits').addEventListener('click',()=>end(false,true));
  document.getElementById('encore').addEventListener('click',continueEncore);
  document.getElementById('victory-home').addEventListener('click',()=>{end(false,true);goToStartMenu()});
  document.getElementById('credits').focus?.();
 }
}
function continueEncore(){
 if(state!=='encore')return;
 player.encore=true;state='playing';padBlocked=true;overlay.classList.add('hidden');
}
function splash(b){
 const explosive=b.style==='red'||b.cartridge==='fuseRocket';
 const radius=(explosive?54:30)+upgrades.blast*10,amount=b.damage*(explosive?.4:cardValues.blast(upgrades.blast));
 ring(b.x,b.y,b.style==='red'?'#ff8b5b':'#ffe9aa',radius);particle(b.x,b.y,'#ffbe72',20,1.3);
 for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-b.x,e.y-b.y)<radius)damageEnemy(e,amount,e.x,e.y);
}
const bossWarningTime=1.1, bossTravelTime=.65;
const vizierStrike={distance:W*.75,warning:1.15,duration:.55};
const bossPhaseProfiles={
 0:{x:740,top:155,bottom:385,opening:2.75,interval:3.4},
 1:{x:755,top:135,bottom:405,opening:2.75,interval:2.3},
 5:{x:710,top:165,bottom:375,opening:2.5,interval:2.2},
 6:{x:775,top:120,bottom:420,opening:2.75,interval:2.35},
 7:{x:745,top:145,bottom:385,opening:2.6,interval:2.25},
 8:{x:765,top:165,bottom:390,opening:3,interval:2.4}
};
const bossGateHealth=[.72,.34];
const bossChallenges=[
 {rank:0,attacks:[['Teppichschlag','impact','lane'],['Glutfransen','fire','marks']]},
 {rank:2,attacks:[['Dampfschere','frost','cross'],['Ventilsprung','lightning','switch']]},
 {rank:4,attacks:[['Grillfuge','fire','switch'],['Salzspieße','impact','cross']]},
 {rank:5,attacks:[['Gewürzfluch','chaos','marks'],['Staubzange','frost','pocket']]},
 {rank:6,attacks:[['Torviereck','impact','pocket'],['Zollgitter','lightning','switch']]},
 {rank:1,attacks:[['Flutlichtkeil','lightning','lane'],['Kurvensprung','impact','marks']]},
 {rank:3,attacks:[['Schlackeninseln','fire','marks'],['Kälteschott','frost','switch']]},
 {rank:7,attacks:[['Facettenfolge','lightning','pocket'],['Sternenbruch','chaos','switch']]},
 {rank:8,attacks:[['Schleusenfolge','frost','pocket'],['Kesselschatten','chaos','pocket']]}
];
function createBossChallenge(i,cycle=0){
 const {rank,attacks}=bossChallenges[i];
 const pressure=cycle>0?8:rank;
 return {rank:pressure,attacks,stage:0,gatePending:false,cast:null,nextCast:5.2-pressure*.14,turn:0,
  volleys:[],lastVolley:null,course:null,anchor:-1};
}
function bossRect(x,y,w,h){return {x:x+w/2,y:y+h/2,w,h}}
function bossGapCenter(position,offset,direction,low,high){
 const first=clamp(position+direction*offset,low,high);
 return Math.abs(first-position)>=offset*.7?first:clamp(position-direction*offset,low,high);
}
function bossWave(shape,rank,target,direction,index){
 const gap=172-rank*6,half=gap/2;
 const centerX=bossGapCenter(target.x,128+rank*3,direction,118,735);
 const centerY=bossGapCenter(target.y,116,direction,62+half,H-half);
 const top=centerY-half,bottom=centerY+half;
 if(shape==='marks'){
  const radius=49+rank*2;
  const zones=[0,1,-1].map(offset=>({x:target.x+offset*97,
   y:clamp(target.y+offset*direction*65,91,511),radius}))
   .filter(zone=>zone.x+radius>0&&zone.x-radius<W);
  return {zones,aim:{x:target.x,y:centerY}};
 }
 if(shape==='cross'){
  const width=70+rank*4;
  return {zones:[bossRect(clamp(target.x-width/2,0,W-width),62,width,H-62),
   bossRect(0,clamp(target.y-width/2,62,H-width),W,width)],aim:{x:centerX,y:centerY}};
 }
 if(shape==='switch'&&index%2===0){
  const width=222-rank*9,left=centerX-width/2,right=centerX+width/2;
  return {zones:[bossRect(0,62,left,H-62),bossRect(right,62,W-right,H-62)],
   safe:bossRect(left,62,width,H-62),aim:{x:centerX,y:target.y}};
 }
 const zones=[bossRect(0,62,W,top-62),bossRect(0,bottom,W,H-bottom)];
 if(shape==='pocket'){
  const width=228-rank*9,left=centerX-width/2,right=centerX+width/2;
  zones.push(bossRect(0,top,left,gap),bossRect(right,top,W-right,gap));
  return {zones,safe:bossRect(left,top,width,gap),aim:{x:centerX,y:centerY}};
 }
 return {zones,safe:bossRect(0,top,W,gap),aim:{x:target.x,y:centerY}};
}
const finalNames=['Der letzte Teppich','Espresso Inferno','Die letzte Wurst','Der Gewürzsturm','Alles muss raus!',null,null,'Spektraler Kollaps','Die letzte Flut'];
function finaleWave(id,index){
 const direction=index%2?-1:1;
 const y=300+direction*(index===2?60:92),x=300+direction*103;
 const zones=[];
 const horizontal=(center,r)=>zones.push(bossRect(0,62,W,center-r-62),bossRect(0,center+r,W,H-center-r));
 const vertical=(center,r)=>zones.push(bossRect(0,62,center-r,H-62),bossRect(center+r,62,W-center-r,H-62));
 switch(id){
  case 0:horizontal(y,94);break;
  case 1:
   vertical(x,120);
   zones.push({x,y:direction>0?445:135,radius:70});break;
  case 2:
  case 7:{
   // Discrete rotations leave the entire warning visible before each step.
   const angle=(id===2?[0,.65,0,-.65]:[.6,1.3,2,2.7])[index];
   for(let j=-10;j<=10;j++){
    const px=440+Math.cos(angle)*j*48,py=300+Math.sin(angle)*j*48;
    if(py>62&&py<H)zones.push({x:px,y:py,radius:id===2?28:32});
   }
   break;
  }
  case 3:
   for(let j=0;j<7;j++){
    const a=j*Math.PI/4+index*Math.PI/2;
    zones.push({x:350+235*Math.cos(a),y:300+160*Math.sin(a),radius:68});
   }
   break;
  case 4:
   zones.push(bossRect(0,y-48,W,96));
   for(let j=0;j<4;j++)zones.push(bossRect(60+direction*48+j*224,62,88,H-62));
   break;
  case 8:horizontal(y,90);vertical(x,124);break;
 }
 return {title:finalNames[id],element:['impact','fire','fire','chaos','impact',null,null,'lightning','frost'][id],
  zones,duration:.56,aim:{x,y}};
}
function startBossChallenge(b){
 const challenge=b.challenge,{rank,stage,gatePending}=challenge;
 if(gatePending&&challenge.finalReady){
  const waves=Array.from({length:[2,5,4,3,3,0,0,4,3][b.i]},(_,i)=>finaleWave(b.i,i));
  challenge.cast={waves,index:0,elapsed:0,warning:b.i===0?1.2:b.i===2?2:1.55,active:false,touched:false,gate:true,final:true};
  challenge.course=null;b.delayedVolley=b.aimTarget=b.cue=null;shots=[];
  notice=1.5;noticeText=finalNames[b.i].toUpperCase();
  pulseFx(b.x,b.y,colors[b.i],95);sound('shot',{style:styles[b.i],charged:true,x:b.x});
  return;
 }
 const first=challenge.turn++%challenge.attacks.length;
 const count=1+Number(gatePending||stage>0&&rank>=4)+Number(gatePending&&stage>0&&rank>=6);
 const waves=[];
 let direction=Math.random()<.5?-1:1,anchor={x:player.x,y:player.y};
 for(let index=0;index<count;index++){
  const [title,element,shape]=challenge.attacks[(first+(gatePending?index:0))%challenge.attacks.length];
  const wave=bossWave(shape,rank,anchor,direction,index);
  waves.push({...wave,title,element,duration:element==='fire'?.88:.26});
  anchor=wave.aim;direction=-direction;
 }
 const warning=1.48-.055*rank-.07*stage;
 challenge.cast={waves,index:0,elapsed:0,warning,active:false,touched:false,gate:gatePending};
 if(gatePending){
  challenge.course=null;b.delayedVolley=null;
  shots=[];
 }
 b.aimTarget=null;b.cue=null;
 sound('bossSpecial');
}
function bossZoneHit(zone,pilot,inset=pilotHitInset){
 if(!zone.radius)return zone.w>0&&zone.h>0&&hit(pilot,zone,inset);
 const dx=Math.max(0,Math.abs(zone.x-pilot.x)-(pilot.w-inset)/2);
 const dy=Math.max(0,Math.abs(zone.y-pilot.y)-(pilot.h-inset)/2);
 return dx*dx+dy*dy<zone.radius*zone.radius;
}
function applyBossZone(element,zone){
 const before=hearts;
 hurt('boss-'+element,zone.x,zone.y);
 if(hearts>=before||state!=='playing')return;
 if(element==='frost')player.bossChillUntil=runTime+1.6;
 if(element==='lightning'){
  player.podCooldown=Math.max(2.4,player.podCooldown);
  player.bossShockUntil=runTime+2.4;
 }
 if(element==='chaos')player.bossDreadUntil=runTime+2.8;
}
function updateBossChallenge(b,dt){
 const challenge=b.challenge;
 if(!challenge||b.special)return false;
 if(!challenge.cast){
  challenge.nextCast-=dt;
  if((!challenge.gatePending&&challenge.nextCast>0)||b.x>950)return false;
  startBossChallenge(b);
  return true;
 }
 const cast=challenge.cast;
 const wave=cast.waves[cast.index];
 cast.elapsed+=dt;
 if(!cast.active&&cast.elapsed>=cast.warning){
  cast.active=true;cast.elapsed-=cast.warning;sound('bossSpecial');
 }
 if(cast.active&&!cast.touched){
  const zone=wave.zones.find(area=>bossZoneHit(area,player));
  if(zone){cast.touched=true;applyBossZone(wave.element,zone)}
 }
 if(cast.active&&cast.elapsed>=wave.duration){
  cast.index++;
  if(cast.index<cast.waves.length){
   cast.active=false;cast.elapsed=0;cast.touched=false;
  }else{
   challenge.cast=null;
   challenge.nextCast=6.9-challenge.rank*.3-challenge.stage*.45;
   if(cast.gate){
    if(cast.final){challenge.finalReady=false;challenge.finalComplete=true}
    else{
     challenge.stage++;
     if(challenge.stage===2&&finalNames[b.i])challenge.finalReady=true;
    }
    challenge.gatePending=false;
    if(b.i===0){
     const activeParts=b.parts.filter(part=>part.hp>0);
     challenge.exposed=activeParts.find(part=>part.role===0)??activeParts[0];
     challenge.exposedUntil=runTime+4.4;
    }
   }
  }
 }
 return true;
}
const bossAnchors=[[820,160],[747,231],[863,302],[752,379],[815,408]];
function bossCoursePosition(course,elapsed){
 const t=clamp(elapsed/course.duration,0,1),blend=t*t*(3-2*t);
 return {x:course.x+(course.toX-course.x)*blend,y:course.y+(course.toY-course.y)*blend};
}
function moveBoss(b,dt){
 const challenge=b.challenge;
 const course=challenge.course;
 if(!course||course.elapsed>=course.duration+course.dwell){
  const choices=bossAnchors.map((_,i)=>i).filter(i=>i!==challenge.anchor);
  challenge.anchor=choices[Math.floor(Math.random()*choices.length)];
  const [toX,toY]=bossAnchors[challenge.anchor];
  challenge.course={x:b.x,y:b.y,toX,toY,elapsed:0,duration:rand(.84,1.3)-challenge.rank*.036,
   dwell:rand(.36,1)-challenge.stage*.10};
 }
 challenge.course.elapsed+=dt;
 Object.assign(b,bossCoursePosition(challenge.course,challenge.course.elapsed));
}
function updateBossEncounter(b,dt){
 const encounter=b.encounter;
 if(!encounter)return false;
 const profile=bossPhaseProfiles[b.i];
 if(encounter.phase===1&&b.hp<=b.max/2&&!b.special&&!b.challenge?.cast){
  if(b.challenge)b.challenge.course=null;
  Object.assign(encounter,{phase:2,elapsed:0,fromX:b.x,fromY:b.y,toY:b.y<270?profile.bottom:profile.top});
 }
 const arrival=bossWarningTime+bossTravelTime;
 if(encounter.phase===1||encounter.elapsed>=arrival+profile.opening){
  encounter.cue=null;
  return false;
 }
 const previousElapsed=encounter.elapsed;
 encounter.elapsed+=dt;
 const travel=clamp((encounter.elapsed-bossWarningTime)/bossTravelTime,0,1);
 b.x=encounter.fromX+(profile.x-encounter.fromX)*travel;
 b.y=encounter.fromY+(encounter.toY-encounter.fromY)*travel;
 encounter.cue=encounter.elapsed<bossWarningTime?'warning':encounter.elapsed<arrival?'moving':'opening';
 if(encounter.elapsed>=arrival&&previousElapsed<arrival){
  b.fire=1/(b.attackRate??1);
 }
 return true;
}
function updateVizierStrike(b,dt){
 const strike=b.strike;
 if(!strike)return false;
 strike.elapsed+=dt;
 if(strike.elapsed<vizierStrike.warning)return true;
 if(!strike.launched){
  strike.launched=true;
  projectile(b.x-30,b.y,-260,0,'#e8b68a',18,{kind:'needle',fromBoss:true});
 }
 const progress=clamp((strike.elapsed-vizierStrike.warning)/vizierStrike.duration,0,1);
 b.x=strike.fromX+(strike.toX-strike.fromX)*progress;
 if(progress===1)b.strike=null;
 return true;
}
function bossFiringPart(b){
 const live=b.parts.filter(part=>part.hp>0);
 return live[(b.volleyIndex||0)%live.length];
}
function fireBossPhaseSalvo(b,part,target,second){
 const x=b.x+part.aim[0];
 const y=b.y+part.aim[1];
 const direction=target.x<x?-1:1;
 if(b.i===1){
  const side=second?1:-1;
  projectile(x,y,direction*180,side*70,'',14,{fromBoss:true,kind:'sickle',curve:-direction*side*1.15,curveUntil:.65});
 }else{
  const laneY=second?clamp(y,395,475):clamp(y,125,200);
  const speeds=second?[210,255]:[235,280];
  for(const speed of speeds){
   projectile(x,laneY,direction*speed,second?-72:-105,'',14,{fromBoss:true,kind:'mortar',gravity:second?72:80,life:2.3});
  }
 }
}
function bossVolley(b,profile){
 const part=bossFiringPart(b);
 if(!part)return;
 const attack=nextBossAttack(b);
 if(b.challenge){
  if(b.volleyIndex>=bossVolleyDecks[b.i].length)b.challenge.volleys.shift();
  b.challenge.lastVolley=attack;
 }
 b.volleyIndex=(b.volleyIndex||0)+1;
 const target=b.aimTarget||{x:player.x,y:player.y};
 if(Array.isArray(attack)){
  const [name,color,buildWaves]=attack;
  const {x,y}=target;
  b.special={name,color,waves:buildWaves({x,y,lane:clamp(y,200,385)}),index:0,wait:profile?.65:.85};
  sound('bossSpecial');
 }else if(attack==='strike'){
  if(b.challenge)b.challenge.course=null;
  b.strike={elapsed:0,warning:vizierStrike.warning,fromX:b.x,toX:Math.max(80,b.x-vizierStrike.distance)};
 }else if(profile&&(attack==='mortar'&&b.i===6||attack==='sickle'&&b.i===1)){
  fireBossPhaseSalvo(b,part,target,false);
  b.delayedVolley={part,target,wait:b.i===1?.25:.4};
 }else{
  hostileVolley(attack,b.x+part.aim[0],b.y+part.aim[1],target,true);
 }
}
function updateBossSpecial(b,dt){
 const special=b.special;
 if(!special)return false;
 special.wait-=dt;
 if(special.wait>0)return true;
 const start=shots.length;
 const fullWave=special.waves[special.index];
 const wave=b.i===0&&b.breakChoice==='arm'&&special.name==='Teppichwand'?fullWave.filter((_,i)=>i%2===0):fullWave;
 for(const [x,y,vx,vy,kind,options] of wave){
  const size={needle:12,sickle:15,splitter:17,mortar:15,mine:20,football:28,pulse:specialPulseWidth}[kind];
  projectile(x,y,vx,vy,special.color,size,{fromBoss:true,kind,bossSpecial:special.name,...options});
 }
 if(special.overture){
  let rewards=0;
  shots=shots.filter((shot,i)=>{
   if(i<start||shot.life<=0||!onPlayfield(shot))return true;
   if(rewards++<4)dropOrb(shot.x,shot.y,1);
   return false;
  });
  special.overture=false;
 }
 if(++special.index<special.waves.length){
  special.wait=.55;
  sound('bossSpecial');
 }else{
  b.special=null;
  if(b.i===1&&special.name==='Dampfdüsen'&&!b.dampfdusenCompleted){
   b.dampfdusenCompleted=true;
   b.fire=Math.min(b.fire,.35);
  }
 }
 return true;
}
function updateBoss(dt){
 if(!boss)return;let chill=0;
 for(const part of [...boss.parts]){part.flash=Math.max(0,part.flash-dt);part.slowTime=Math.max(0,(part.slowTime||0)-dt);if(part.slowTime<=0)part.slow=0;part.shatterCooldown=Math.max(0,(part.shatterCooldown||0)-dt);if(part.hp>0)chill=Math.max(chill,part.slow||0);
  if(part.hp>0&&part.burnLife>0){part.burnLife-=dt;part.burnTick=(part.burnTick||0)+dt;if(part.burnTick>=.25){const elapsed=part.burnTick;part.burnTick=0;eruptElement('fire',part);damagePart(part,part.burnDps*elapsed,boss.x+part.aim[0],boss.y+part.aim[1],1);if(!boss)return}}
 }
 const strike=boss.strike;
 const phaseMovement=updateBossEncounter(boss,dt);
 const strikeMovement=!phaseMovement&&updateVizierStrike(boss,dt);
 const repositioning=phaseMovement||strikeMovement;
 if(!repositioning){
  const step=dt*(1-chill*.5);
  const challengeActive=updateBossChallenge(boss,dt);
  if(state!=='playing')return;
  const specialActive=!challengeActive&&updateBossSpecial(boss,dt);
  boss.age+=step;
  if(!specialActive&&!challengeActive)boss.fire-=step;
  if(!challengeActive)moveBoss(boss,dt);
  const delayed=boss.delayedVolley;
  if(delayed){
   delayed.wait-=step;
   if(delayed.wait<=0){
    if(delayed.part.hp>0)fireBossPhaseSalvo(boss,delayed.part,delayed.target,true);
    boss.delayedVolley=null;
   }
  }
  if(boss.i===6&&!specialActive&&!challengeActive){
   const attack=nextBossAttack(boss);
   if((attack==='mortar'||attack==='sickle')&&boss.fire<=.85){
    const beat=attack==='mortar'?Math.min(3,1+Math.floor((.85-boss.fire)/.25)):1;
    if(beat!==boss.beat){boss.beat=beat;sound(attack==='mortar'?'hammer':'steam')}
    boss.cue=attack==='mortar'?'hammer':'steam';
   }
  }
  if(!specialActive&&!challengeActive&&boss.fire<=.55&&!boss.aimTarget)boss.aimTarget={x:player.x,y:player.y};
 }else{
  boss.aimTarget=null;
 }
 if(!repositioning&&!boss.special&&!boss.challenge?.cast&&!boss.challenge?.gatePending&&boss.fire<=0){
  const profile=boss.encounter?.phase===2?bossPhaseProfiles[boss.i]:null;
  bossVolley(boss,profile);boss.beat=0;boss.cue=null;
  boss.aimTarget=null;
  const phaseTempo=boss.challenge?1+boss.challenge.rank*.035+boss.challenge.stage*.10:1;
  boss.fire=(profile?.interval??(boss.i===4?1.8:2.5))/((1+threat*.12)*(boss.attackRate??1)*phaseTempo);
 }

 const impactPart=boss.parts.find(part=>part.hp>0&&partHit(player,boss,part));
 if(impactPart)hurt(strikeMovement&&strike.launched?'strike':'boss',boss.x+impactPart.aim[0],boss.y+impactPart.aim[1]);
}
function bossAimPoint(x,y,excluded){
 if(!boss)return null;
 let target=null,closest=Infinity;
 for(const part of boss.parts){
  if(part.hp<=0||excluded?.has(part))continue;
  const aimX=boss.x+part.aim[0],aimY=boss.y+part.aim[1];
  const distance=Math.hypot(aimX-x,aimY-y);
  if(aimX>x&&distance<closest){
   target={x:aimX,y:aimY};
   closest=distance;
  }
 }
 return target;
}
function update(dt){
 if(state==='transition'){advanceTransition(dt);return}
 try{updateGameplay(dt)}catch(error){if(error!==transitionInterrupt)throw error}
}
function encounterThreat(time,cards,hasWine){
 const ranks=Object.values(cards).reduce((sum,rank)=>sum+rank,0);
 const comfort=(cards.healing||0)+(cards.agility||0)+(cards.magnet||0)+(cards.guard||0);
 const synergies=(cards.fork||0)*.3+(cards.cascade||0)*.25+(cards.shatter||0)*.3+
  (cards.echoForge||0)*.35+(cards.orbital||0)*.3;
 const buildPressure=Math.min(.65,(ranks-comfort)*.055+synergies*.5+(hasWine?.1:0));
 return Math.min(3.8,time/520+buildPressure);
}
function movePilot(dt){
 const dx=clamp(Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))+padMove.x,-1,1);
 const dy=clamp(Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'))+padMove.y,-1,1);
 if(pfohlenRun?.units.length)player.pfohlenMoving=Math.hypot(dx,dy)>.16;
 const v1=.03*(metaCount('V1',[1,2,3,4,6,7,8,9,11,12,14,15,17,18,19])+2*Number(owns('V1-21')))+(owns('V1-23')?.75:0)+(player.metaGrazeSpeed>0?.24:0)+(player.metaHitSpeed>0?.45:0)+(owns('V1-20')&&runTime-(player.metaLastHit||0)>=2?.15:0)+(hearts<=2?.09*metaCount('V3',[5,10]):0)+(hearts<=1&&owns('V3-22')?.45:0);
 const len=Math.max(1,Math.hypot(dx,dy)),speed=(activeWeapon()===4?300:220)*1.15*1.05*1.15*(1+cardValues.agility(upgrades.agility))*(owns('S2')?1.06:1)*(owns('B2-23')?.9:1)*(owns('V2-23')?.88:1)*(player.metaBossSpeed>0?1.30:1)*(1+v1+(owns('Q1')?.09:0)+(player.metaQ10Speed>0&&owns('Q10')?.24:0))*(player.metaBottleSpeed>0?1.30:1);
 player.bank=(player.bank||0)+(dy/len-(player.bank||0))*Math.min(1,dt*9);
 const gearSpeed=1+gearBonus('speed')+gearBonus(player.overdrive>0?'rageSpeed':'calmSpeed')+(hearts<=2?gearBonus('lowSpeed'):0);
 const chill=player.bossChillUntil>runTime?.8:1;
 const travel=speed*gearSpeed*chill*dt/len;
 player.x=clamp(player.x+dx*travel,30,W-32);
 player.y+=dy*travel;
}
function startQueuedPrecisionFlight(dt){
 if(!precisionQueued||secret||boss||t+dt>=nextBoss||golden||starCave||starRoute||formation||arcadeFire||
  enemies.some(e=>e.formation&&e.hp>0))return false;
 const route=precisionRoutes[precisionRouteIndex++%precisionRoutes.length];
 precisionFlight={...route,elapsed:0};
 nextPrecisionAt=t+precisionInterval;precisionQueued=false;
 player.y=clamp(player.y-cameraY,86,H-24);cameraY=0;
 player.muzzle=0;player.charging=false;player.charge=0;
 updatePfohlenMotion(0,true);
 return true;
}
function updatePrecisionFlight(dt){
 const flight=precisionFlight;
 const step=Math.min(dt,precisionDuration-flight.elapsed);
 flight.elapsed+=step;
 updateRanchClock(step);
 player.inv=Math.max(0,player.inv-step);
 flash=Math.max(0,flash-step);
 shake=Math.max(0,shake-step*18);
 movePilot(step);
 // Use the visible corridor over the whole body, including corners between its sides.
 const edges=precisionPoints(flight.profile,flight.elapsed*precisionSpeed,player.x-28,player.x+28);
 const low=Math.max(...edges.map(point=>point.top))+24;
 const high=Math.min(...edges.map(point=>point.bottom))-24;
 const safeY=clamp(player.y,low,high);
 if(player.y!==safeY){
  flight.touched=true;
  const struckY=player.y<low?low-24:high+24;
  player.y=safeY;
  if(player.inv<=0){
   hurt('precisionWall',player.x,struckY);
   if(state==='playing')player.y=(low+high)/2;
  }
 }
 updatePfohlenMotion(step);
 if(flight.elapsed>=precisionDuration&&state==='playing'){
  precisionFlight=null;
  player.inv=Math.max(player.inv,.8);
  if(!flight.touched&&heartsAfterHealing(1)>hearts){
   heal(1);notice=2;noticeText='PRÄZISIONSFLUG · HERZ REGENERIERT';sound('heal');
  }
  keepPilotInFlight(0);updatePfohlenMotion(0,true);
 }
}
const passages=[
 {at:530,seconds:20,wine:8,title:'Die Verkostung',hint:'Fliege auf Höhe der Dreiergruppe · Blitz verbindet alle drei'},
 {at:700,seconds:35,title:'Bosporus-Hafenschleuse',hint:'Folge dem freien Wasser zwischen den Mauern'},
 {at:1120,seconds:25,wine:13,title:'Die Dekantierung',hint:'Halte den Wirbel im Zielkreis, bis beide Trauben darin sind'},
 {at:1410,seconds:30,wine:15,title:'Der letzte Jahrgang',hint:'Triff bewegliche Ziele und weiche den Fässern aus'}
];
let passage=null,passageQueue=[];
function beginPassage(spec){
 passage={...spec,age:-3,hits:0,pull:0,cool:0,bolts:[],barrels:[],next:1,
  saved:{x:player.x,y:player.y,inv:player.inv,weapon:player.weapon,effects:player.effects},cameraY};
 player.x=135;player.y=300;cameraY=0;player.inv=0;
 if(spec.wine!==undefined){
  player.weapon=spec.wine;player.effects=player.effects.map((_,i)=>i===spec.wine?spec.seconds:0);
 }
 updatePfohlenMotion(0,true);
}
function passageTarget(p){
 const y=[210,395,155,340,240][p.hits%5];
 return y+(p.wine===15?60*Math.sin(p.age*1.6):0);
}
// Both drawing and collision sample the same eight-pixel columns.
function lockColumn(p,x){
 const u=Math.max(0,p.age+(x-135)/155);
 const gate=u>=6&&u%4<.65,load=u>=13&&u%5<.8;
 const center=300+(u<6?0:Math.min(1,(u-6)/2)*94*Math.sin((u-6)*(u<21?.9:1.32)+(u<21?0:-6.3)));
 const half=185-Math.min(1,u/28)*76-(gate?24+15*Math.sin(p.age*2):0);
 return {top:Math.round(center-half+(load?25+18*Math.sin(p.age*2):0)),bottom:Math.round(center+half),gate,load};
}
function finishPassage(ok){
 const p=passage;
 Object.assign(player,p.saved);cameraY=p.cameraY;passage=null;
 player.inv=Math.max(1,player.inv);updatePfohlenMotion(0,true);
 notice=2;
 if(p.wine===undefined){noticeText='SCHLEUSE PASSIERT';return}
 if(ok){
  xp+=xpNeeded*.25;
  pickups.push({x:Math.min(W-20,player.x+95),y:player.y,w:30,h:36,i:p.wine});
  noticeText='BESTANDEN · +25 % STUFEN-EP';sound('levelUp');
 }else{
  noticeText='PRÜFUNG VERFEHLT · −1 HERZ';
  if(!player.immortal){hearts=Math.max(0,hearts-1);sound('hurt');if(!hearts)end()}
 }
}
function passageShot(charged=false){
 const p=passage;
 if(!p||p.age<0||!p.wine)return;
 if(charged){
  if(p.age<(p.specialAt||0))return;
  p.specialAt=p.age+3;
 }else if(p.cool>0)return;
 p.cool=.32;
 p.bolts.push({style:styles[p.wine],charged,x:player.x+28,y:player.y,w:charged?32:18,h:18,vx:540,vy:0,base:player.y,age:0});
 sound('shot',{charged,style:styles[p.wine],x:player.x});
}
function updatePassage(dt){
 const p=passage;p.age+=dt;updateRanchClock(dt);
 if(p.age<0)return;
 player.inv=Math.max(0,player.inv-dt);flash=Math.max(0,flash-dt);
 movePilot(dt);player.x=Math.min(440,player.x);player.y=clamp(player.y,90,510);
 updatePfohlenMotion(dt);
 if(!p.wine){
  let low=0,high=H;
  for(let x=Math.floor((player.x-28)/8)*8;x<=player.x+28;x+=8){
   const col=lockColumn(p,x);low=Math.max(low,col.top+24);high=Math.min(high,col.bottom-24);
  }
  if(player.y<low||player.y>high){
   hurt('precisionWall');if(state!=='playing')return;
   player.y=clamp(player.y,low,high);
  }
 }else{
  p.cool-=dt;passageShot();
  const y=passageTarget(p);
  if(p.wine===15&&p.age>=p.next){
   p.next+=2.4;p.barrels.push({x:940,y:player.y});
  }
  for(const barrel of p.barrels){
   barrel.x-=245*dt;
   if(Math.hypot(barrel.x-player.x,barrel.y-player.y)<39){
    barrel.x=-50;hurt('contact');if(state!=='playing')return;
   }
  }
  p.barrels=p.barrels.filter(b=>b.x>-20);
  for(const b of p.bolts){
   b.age+=dt;b.x+=b.vx*dt;
   if(p.wine===15)b.y=b.base+22*Math.sin(b.age*9);
   if(b.x>=680&&Math.abs(b.y-y)<(b.charged?56:36)){
    b.dead=true;
    if(p.wine===13)p.pull+=b.charged ? .6 : .2;else p.pull=1;
    if(p.pull>=.99){
     p.lastY=y;p.lastAt=p.age;p.hits++;p.pull=0;sound('pickup');break;
    }
   }
  }
  p.bolts=p.bolts.filter(b=>!b.dead&&b.x<680);
  if(p.hits>=(p.wine===15?5:3)){finishPassage(true);return}
 }
 if(p.age>=p.seconds)finishPassage(!p.wine);
}
function drawPassage(p){
 c.save();PfertArt.background(c,levelIndex,Math.max(0,p.age),0,1);
 c.fillStyle='#100c24aa';c.fillRect(0,0,W,H);
 if(!p.wine){
  for(let x=0;x<W;x+=8){
   const {top,bottom,gate,load}=lockColumn(p,x);
   c.fillStyle=gate?'#754444':'#403455';c.fillRect(x,0,8,top);c.fillRect(x,bottom,8,H-bottom);
   c.fillStyle=load?'#ff874a':gate?'#ffd36a':'#64c8bc';c.fillRect(x,top-6,8,6);c.fillRect(x,bottom,8,6);
   if(x%32===0){c.fillStyle='#ad8869';c.fillRect(x,top-16,30,7);c.fillRect(x,bottom+9,30,7)}
  }
 }else{
  const y=passageTarget(p),color=colors[p.wine];
  c.fillStyle='#231d38';c.fillRect(22,82,154,26);
  c.fillStyle='#ffe18b';c.font='14px monospace';
  c.fillText(p.specialAt>p.age&&p.age>=0?'Spezial · '+Math.ceil(p.specialAt-p.age)+' s':'Spezial bereit',31,100);
  c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(680,y,36,0,7);c.stroke();
  for(const d of p.wine===15?[0]:[-1,0,1]){
   const inset=p.wine===13?1-p.pull:1;
   c.fillStyle=color;c.fillRect(670+Math.abs(d)*42*inset,y-10+d*62*inset,20,20);
  }
  if(p.wine===13&&p.pull>0)wineArt({style:'vortex',w:24,x:680,y},p.age);
  if(p.age<0){
   const ratio=(p.age+3)%1;
   const demo={style:styles[p.wine],x:160+ratio*520,y:y+(p.wine===15?22*Math.sin(ratio*9):0),w:18,vx:540,vy:0};
   c.fillStyle=color;c.fillRect(demo.x,demo.y,10,10);wineArt(demo,p.age+3);
  }
  if(p.age<0||p.age-p.lastAt<.32){
   const row=p.age<0?y:p.lastY;
   c.beginPath();c.moveTo(160,row);c.lineTo(680,row);
   if(p.wine===8){c.lineTo(720,row-62);c.lineTo(700,row+18);c.lineTo(720,row+62)}
   c.stroke();
  }
  for(const b of p.bolts){c.fillStyle=color;c.fillRect(b.x-6,b.y-6,12,12);wineArt(b,p.age)}
  for(const b of p.barrels){c.fillStyle='#ff6544';c.fillRect(b.x-16,b.y-17,32,34);c.fillStyle='#40283b';for(const d of [-11,8])c.fillRect(b.x-17,b.y+d,34,4)}
 }
 drawPfohlen();PfertArt.horse(c,player,Math.max(0,p.age),chargeLimit(),!!reducedMotion?.matches);
 c.fillStyle='#16132a';c.fillRect(0,0,W,66);c.fillStyle='#ffe79a';c.font='bold 20px monospace';c.textAlign='center';
 c.fillText((p.wine?'Sommelier · '+powerNames[p.wine]+' · ':'')+p.title+'   '+(p.age<0?'Start in '+Math.ceil(-p.age):Math.ceil(p.seconds-p.age)+' s')+(p.wine?'   '+p.hits+'/'+(p.wine===15?5:3):'')+'   ♥ '+hearts,480,26);
 c.font='16px monospace';c.fillStyle='white';c.fillText(p.hint,480,52);c.restore();
}
function updateGameplay(dt){
 if(state!=='playing')return;
 for(const f of fxPool)if(f.life>0)f.life-=dt;
 if(passage){updatePassage(dt);return}
 if(passageQueue.length&&!boss&&!secret&&!golden&&!starCave&&!starRoute&&!formation&&!arcadeFire&&!inPrecisionFlight()){
  beginPassage(passageQueue.shift());return;
 }
 if(inPrecisionFlight()){updatePrecisionFlight(dt);return}
 if(xp>=xpNeeded){offerCards();return}
 if(startQueuedPrecisionFlight(dt))return;
 comboTime=Math.max(0,comboTime-dt);if(comboTime<=0)combo=0;
 const targetThreat=encounterThreat(t,upgrades,activeWeapon()>=0);
 threat+=(targetThreat-threat)*Math.min(1,dt*.25);
 const previousRunTime=runTime;runTime+=dt;
 updateRanchClock(dt);
 if(player.contract===1&&runTime>=120)settleContract(true);
 if(gearDrops.length){
  for(const drop of gearDrops)if(!drop.returning)drop.life-=dt;
  gearDrops=gearDrops.filter(drop=>drop.life>1e-7);
 }
 bankRunTalents();
 for(let milestone=Math.floor(previousRunTime/300)+1;milestone<=Math.floor(runTime/300);milestone++)heal(1);
 if(player.metaBombs){for(const bomb of player.metaBombs){bomb.time-=dt;if(bomb.time<=0&&!bomb.exploded){bomb.exploded=true;ring(bomb.x,bomb.y,'#ffd58b',bomb.radius);for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-bomb.x,e.y-bomb.y)<bomb.radius)damageEnemy(e,bomb.amount,e.x,e.y);if(boss)for(const part of [...boss.parts]){if(!boss)break;const x=boss.x+part.aim[0],y=boss.y+part.aim[1];if(part.hp>0&&Math.hypot(x-bomb.x,y-bomb.y)<bomb.radius)damagePart(part,bomb.amount,x,y,bomb.bossFactor??1)}}}player.metaBombs=player.metaBombs.filter(b=>!b.exploded)}
 const previousTime=t;
 if(secret)secretTime+=dt;
 else{
  t+=dt;
  if(runMode==='regular')for(const spec of passages)if(previousTime<spec.at&&t>=spec.at)passageQueue.push(spec);
  if(runMode==='regular'&&previousTime<nextPrecisionAt&&t>=nextPrecisionAt)precisionQueued=true;
 }
 notice=Math.max(0,notice-dt);flash=Math.max(0,flash-dt);shake=Math.max(0,shake-dt*18);
 const nextLevel=Math.floor(t/districtDuration)%levels.length;if(!secret&&nextLevel!==levelIndex){levelIndex=nextLevel;notice=4;noticeText=levels[levelIndex]}
 player.metaQ10Speed=Math.max(0,(player.metaQ10Speed||0)-dt);player.metaRevenge=Math.max(0,(player.metaRevenge||0)-dt);player.metaBottleSpeed=Math.max(0,(player.metaBottleSpeed||0)-dt);player.guardFlash=Math.max(0,player.guardFlash-dt);player.metaAfterSpecial=Math.max(0,(player.metaAfterSpecial||0)-dt);player.metaGuardCooldown=Math.max(0,(player.metaGuardCooldown||0)-dt);player.metaGrazeSpeed=Math.max(0,(player.metaGrazeSpeed||0)-dt);player.metaHitSpeed=Math.max(0,(player.metaHitSpeed||0)-dt);player.metaGrazeInvCooldown=Math.max(0,(player.metaGrazeInvCooldown||0)-dt);const previousRage=player.overdrive;player.overdrive=Math.max(0,player.overdrive-dt);player.metaRageLock=Math.max(0,(player.metaRageLock||0)-dt);if(previousRage>0&&player.overdrive===0)player.metaAfterglow=3*(Number(owns('K2-16'))+Number(owns('K2-22')));else player.metaAfterglow=Math.max(0,player.metaAfterglow-dt);player.inv=Math.max(0,player.inv-dt);player.podCooldown=Math.max(0,player.podCooldown-dt);player.muzzle=Math.max(0,player.muzzle-dt);
 if(previousRage>0&&!player.overdrive)pulseFx(player.x,player.y,"#ffdd55",95);
 if(player.overdrive>0&&owns('K1-20')){player.metaLightning=(player.metaLightning||0)-dt;if(player.metaLightning<=0){player.metaLightning+=1;const targets=enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,owns('K1-23')?2:1);for(const e of targets){arcs.push({x:player.x,y:player.y,tx:e.x,ty:e.y,life:.16,maxLife:.16});damageEnemy(e,damage(1.2),e.x,e.y)}}}
 player.verticalWine=Math.max(0,(player.verticalWine||0)-dt);
 const expiring=activeWeapon();
 for(let i=0;i<player.effects.length;i++)player.effects[i]=Math.max(0,player.effects[i]-dt);
 if(expiring>=0&&player.effects[expiring]===0)startWineEcho(expiring);
 while(player.moonPulses?.length&&runTime>=player.moonPulses[0]){
  player.moonPulses.shift();const moon=emitLightBeam(.65,8,.08);moon.moon=true;moon.offset=-26;
 }
 player.metaBossSpeed=Math.max(0,(player.metaBossSpeed||0)-dt);
 if(starCave){
  starCave.x-=145*dt;
  if(starCave.x+caveProfile.at(-1)[0]<0)starCave=null;
 }
 const playerX=player.x,playerY=player.y;
 movePilot(dt);
 keepPilotInFlight(dt);
 const power=player.fieldPower;
 const clearing=power.beamTime>0?sweeperRay(true):null;
 power.launchCooldown=Math.max(0,power.launchCooldown-dt);
 updateAutoFire(dt);
 updateOrbiters(dt);
 if(!secret&&!golden&&!goldenAppeared&&t>=420&&!boss&&t<nextBoss){goldenAppeared=true;golden={x:1000,y:flyY(W,player.y,34,48),w:64,h:38,age:0,kind:1};notice=4;noticeText='GOLDENE SUCUK! SCHIESS SIE AB!'}
 if(!secret&&!golden&&!secondAppeared&&t>=840&&!boss&&t<nextBoss){secondAppeared=true;golden={x:1000,y:flyY(W,player.y,34,48),w:44,h:50,age:0,kind:2};notice=4;noticeText='GRUBENLAMPE! SCHIESS SIE AB!'}
 if(golden){golden.x-=80*dt;golden.age+=dt;golden.y=flyY(golden.x,golden.y+Math.sin(golden.age*3)*20*dt,34,45);if(golden.x< -60)golden=null}
 if(!secret&&!boss&&t>=nextBoss)startBoss(nextBoss===bazaarBossTime);if(secret&&!boss&&secretTime>=(secretType===2?60:45))startRuhrBoss();
 if(!boss){
  if(!secret&&t<introDuration)spawnIntroWave(previousTime);
  else if(!secret&&bossCount===0&&t>=bazaarStart&&t<bazaarBossTime)spawnBazaarWave(previousTime);
  else if(!secret&&bossCount===2&&t>=laterWaveStart&&t<laterWaveEnd)spawnLaterMainWaves(previousTime);
  else{
   spawn-=dt*enemyDensity((previousTime+t)/2);
   if(spawn<=0)spawnRegularEnemy();
  }
  if(!secret){
   spawnRearWave(previousTime);
   spawnBlocker(previousTime);
   spawnBlockerPatrol(dt);
  }
 }
 updatePickupSpawns(dt);updateFieldPowerupSpawns(dt);updateFormation(previousTime);updateArcadeFire(previousTime);
 if(state!=='playing')return;
 updateStarRoute(dt);
 if(arenaFlight()&&cameraY!==0)keepPilotInFlight(0);
 updatePfohlenMotion(dt);updatePfohlenFire(dt);
 for(let i=0,count=bullets.length;i<count;i++){
  const b=bullets[i];
  const previousX=b.x,previousY=b.y;
  if(!b.foalId)recordProjectileTrail(b,dt,.025,7);
  b.age=(b.age||0)+dt;b.life=(b.life===undefined?4:b.life)-dt;
  const orbiting=b.orbit&&b.age<b.orbit;
  if(orbiting){
   const angle=b.age*7+b.phase;
   b.x=player.x+22+Math.cos(angle)*b.orbitRadius;
   b.y=player.y+Math.sin(angle)*b.orbitRadius;
  }
  if(b.target)steerProjectile(b,rocketAim(b.target),12*homingStrength,dt);
  if(b.homing||b.seekRank){
   let target=null,nearest=Infinity;
   for(const e of enemies){
    const dx=e.x-b.x;
    if(e.hp<=0||!onPlayfield(e)||dx<=0||e.x-e.w/2>=W||e.x+e.w/2<=0||b.hit.has(e))continue;
    const dy=e.y-b.y,distance=dx*dx+dy*dy;
    if(distance<nearest){nearest=distance;target=e}
   }
   steerProjectile(b,target||bossAimPoint(b.x,b.y,b.hit),b.seekRank?cardValues.seekShot(b.seekRank):3*homingStrength,dt);
  }
  if(b.gravity)b.vy+=b.gravity*dt;
  if(b.returnAt&&b.age>b.returnAt&&!b.returning){b.returning=true;b.vx=-Math.abs(b.vx);b.hit.clear()}
  if(b.wave){b.w+=dt*38;b.h+=dt*(b.charged?105:65)}
  if(b.vortex){b.pulse-=dt;if(b.pulse<=0){b.pulse=.3;b.hit.clear()}for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-b.x,e.y-b.y)<b.vortex){e.x+=(b.x-e.x)*dt*.3;e.y+=(b.y-e.y)*dt*.7}}
  if(!orbiting){b.x+=b.vx*dt;b.y+=b.vy*dt}
  if(b.foalWave)b.y+=b.foalWave*(Math.sin(b.age*17)-Math.sin((b.age-dt)*17));
  if(b.phoenix){b.baseY+=b.vy*dt;b.y=b.baseY+Math.sin(b.age*9+b.phase)*22}
  if(b.snakeRank){
   const phase=b.age*8,start=b.age-dt;
   b.y+=(b.phoenix||orbiting?Math.sin(phase):Math.sin(phase)-Math.sin(start*8))*cardValues.snakeShot(b.snakeRank);
  }
  if(!orbiting&&b.bounces>0){
   // The traditional lane remains the rebound surface across the open arena.
   const edge=flightEdges(b.x),top=Math.min(80,edge.top+18),bottom=Math.max(510,edge.bottom-30);
   const wallTop=Math.max(top,edge.top+5),wallBottom=Math.min(bottom,edge.bottom-5);
   if(b.y<wallTop||b.y>wallBottom){b.y=clamp(b.y,wallTop,wallBottom);b.vy=-b.vy;b.bounces--;if(b.crust&&!b.cardCopy)bounceCrustFragment(b)}
  }
  b.stepX=b.x-previousX;b.stepY=b.y-previousY;
  if(starCave&&(projectileInCaveRock(b.x,b.y)||projectileInCaveRock((previousX+b.x)/2,(previousY+b.y)/2)))b.dead=true;
  if(b.foalId&&!arenaFlight()){
   const edge=flightEdges(b.x);
   if(b.y<edge.top||b.y>edge.bottom)b.dead=true;
  }

 }
 for(let i=0,count=shots.length;i<count;i++){
  const s=shots[i];
  recordProjectileTrail(s,dt,.035,4);
  moveHostileShot(s,dt);s.life-=dt;
  if(starCave&&projectileInCaveRock(s.x,s.y))s.life=0;
  if(!arenaFlight()){
   const edge=flightEdges(s.x);
   if(s.y+s.h/2<edge.top||s.y-s.h/2>edge.bottom)s.life=0;
  }
  if(s.life>0&&clearing&&sweeperClears(clearing,s)){s.life=0;particle(s.x,s.y,fieldPowerups.sweeper.color,3)}
  if(s.life>0&&s.burstAt&&s.age>=s.burstAt)burstHostileShot(s);
 }
 const pickupRadius=pickups.length?(78+cardValues.magnet(upgrades.magnet))*(1+.09*metaCount('B2',[1,2,3,4,6,7,8,9])+(owns('B2-23')?3:0))+(owns('B2-13')?120:0)+gearBonus('bottleMagnet'):0;
 for(const p of pickups){const dx=player.x-p.x,dy=player.y-p.y,distance=Math.hypot(dx,dy);p.x-=100*dt;if(distance<pickupRadius&&distance>1){p.x+=dx/distance*80*dt;p.y+=dy/distance*80*dt}p.age=(p.age||0)+dt;if(styles[p.i]&&p.x-p.w/2<W)player.weaponWineSeen=true}
 const orbRadius=orbs.length?(78+cardValues.magnet(upgrades.magnet,true))*(1+(owns('S4')?.15:0)+.06*metaCount('B1',[1,2,3,4,6,7,8,9])+.06*metaCount('B3',[5,10])+(player.overdrive>0?.09*metaCount('K3',[5,10]):0))+gearBonus('orbMagnet'):0;
 const eliteReach=orbs.length&&owns('B3-16')?90:0;
 for(const orb of orbs){
  orb.age+=dt;
  if(orb.contractAngle!==undefined){
   const progress=clamp(orb.age/contractOrbBurstTime,0,1);
   const radius=46*Math.sin(progress*Math.PI);
   orb.x=clamp(player.x+Math.cos(orb.contractAngle)*radius,22,W-22);
   orb.y=flyY(orb.x,player.y+Math.sin(orb.contractAngle)*radius,18);
   continue;
  }
  if(orb.starBurst){
   const burst=orb.starBurst;
   const progress=Math.min(1,orb.age/starOrbFlightTime);
   const ease=1-(1-progress)**2;
   orb.x=burst.x+(orb.starX-burst.x)*ease;
   orb.y=burst.y+(orb.starY-burst.y)*ease;
   continue;
  }
  orb.x-=(orb.speed||0)*dt;
  const dx=player.x-orb.x,dy=player.y-orb.y,d=Math.hypot(dx,dy);
  if(d===0)continue;
  const radius=orbRadius+(orb.kind==='elite'?eliteReach:0);
  if(d>=radius)continue;
  const step=Math.min(d,260*dt);
  orb.x+=dx/d*step;
  orb.y+=dy/d*step;
 }
 for(const e of enemies){
  e.age+=dt;e.shatterCooldown=Math.max(0,(e.shatterCooldown||0)-dt);e.flash=Math.max(0,e.flash-dt);e.slowTime=Math.max(0,(e.slowTime||0)-dt);if(e.slowTime<=0)e.slow=0;
  if(e.burnLife>0&&e.hp>0){e.burnLife-=dt;e.metaLastDamage=e.burnDps*dt;e.hp-=e.metaLastDamage;eruptElement('fire',e);if(e.hp<=0)death(e)}
  if(e.hp>0&&e.pfohlenEmberUntil>previousRunTime){
   const elapsed=Math.min(dt,e.pfohlenEmberUntil-previousRunTime);
   e.metaLastDamage=e.pfohlenEmberDps*elapsed;e.hp-=e.metaLastDamage;
   eruptElement('fire',e);if(e.hp<=0)death(e);
  }
  if(e.hp<=0||e.exited)continue;
  const oldX=e.x,oldY=e.y;
  const attackPhase=e.flight?.phase;
  if(e.flight){
   moveEnemyFlight(e,dt);
   if(enemyFlightOutside(e))e.exited=true;
  }else if(e.patrol){
   if(e.age>=e.lifetime){e.hp=0;continue}
   moveBlockerPatrol(e,dt);
  }else{
   const entering=e.blocker&&e.x>W-e.w/2;
   e.x+=(e.rear?1:-1)*enemySpeed(e,dt)*(entering?3:1)*dt;
   if(e.rear){
    if(!e.formation&&e.x<player.x)e.y+=clamp(player.y-e.y,-38*dt,38*dt);
   }else if(e.blocker){
    if(e.age>=e.lifetime){e.hp=0;continue}
   }else{
    const wave=[0,30,45,0,55,20,0,0,42,12][e.i];
    const verticalSpeed=e.entryDrift??Math.cos(e.age*(e.i===4?6:2)+e.phase)*wave;
    e.y=e.formation?clamp(e.y,95,495):flyY(e.x,e.y+verticalSpeed*(1-(e.slow||0))*dt,Math.max(24,e.h/2+3));
   }
  }
  const aimingOrDashing=attackPhase==='aim'||attackPhase==='dash'||e.flight?.phase==='aim';
  if(!aimingOrDashing&&!e.exited&&!e.patrol&&onPlayfield(e)&&aimVisible({x:clamp(e.x,0,W),y:e.y})){
   const fireRate=e.formation||e.machine||e.rareEnemy||e.rear||e.blocker?1:.7;
   e.fire-=dt*(1-(e.slow||0)*.4)*fireRate;
   if(e.fire<=.55*fireRate&&!e.aimTarget)e.aimTarget={x:player.x,y:player.y};
   if(e.fire<=0){
    enemyAttack(e);e.aimTarget=null;
    if(e.formation)e.fire=e.formationVolleys>0?1.25:Infinity;
    else e.fire=e.blocker?4:e.rear?3.4:e.rareEnemy?4.8:e.introSimit?4:rand(1.8,3.1)/(1+threat*.16)/(e.elite?1.12:1);
   }
  }
  if(secret&&e.machine==='diver'&&e.hp>0&&!e.salvaged&&!player.scrap){
   e.salvage=Math.hypot(player.x-e.x,player.y-e.y)<78?(e.salvage||0)+dt:0;
   if(e.salvage>=2){e.salvaged=true;player.scrap=true;notice=2;noticeText='BAUTEIL · NÄCHSTE PATRONE +50 %'}
  }
  const contact=hit(player,e,pilotHitInset)||attackPhase==='dash'&&sweptEnemyContact(e,oldX,oldY,playerX,playerY);
  if(attackPhase==='dash')updateBazaarChallenge(e,oldX,oldY,contact);
  const newContact=contact&&!e.touchingPilot;
  e.touchingPilot=contact;
  if(newContact){
   hurt('contact',e.x,e.y);
   if(state!=='playing')return;
  }
 }
 updateBoss(dt);
 if(state!=='playing')return;
 launchOrbitRocket();
 if(clearing)hitSweeperTarget(sweeperRay(true),dt);
 for(const beam of beams)if(updateBeam(beam,dt))break;
 const orbiters=activeOrbiters();
 for(const b of orbiters.length?bullets.concat(orbiters):bullets){
  if(b.dead)continue;
  const rocket=b.style==='rocket';
  if(b.foalId){resolvePfohlenProjectile(b);if(state!=='playing')return;continue}
  if(rocket&&b.life<=0)continue;
  if(!rocket&&golden&&hit(b,golden)){score+=500;beginTransition('enter');break}
  for(const e of enemies){if(e.hp<=0||e.exited||b.hit.has(e)||!hit(b,e))continue;
   b.hit.add(e);e.lastCharged=!!(b.charged||b.sourceCharged);e.lastImpact=b.style;
   damageEnemy(e,modifyDirectHit(e,(b.damage||1)*pfohlenPfertFactor(b,e),b,false,b.x,b.y),b.x,b.y);
   notePfohlenPfertHit(b,e,false);
   if(!rocket)onHit(b,e,b.x,b.y);
   if(b.blast)splash(b);
   if(finishProjectileHit(b))break;
  }
  if(boss&&!b.dead)for(const part of [...boss.parts]){
   if(!boss)break;if(part.hp<=0||b.hit.has(part)||!partHit(b,boss,part))continue;
   b.hit.add(part);const amount=(b.damage||1)*(b.charged?.35:1)*(b.charged&&owns('Q8')?1.15:1);
   damagePart(part,modifyDirectHit(part,amount*pfohlenPfertFactor(b,part),b,true,b.x,b.y),b.x,b.y,b.bossFactor??1);
   notePfohlenPfertHit(b,part,true);
   if(!rocket){
    const impact={...b,damage:amount};
    onHit(impact,part,b.x,b.y);b.fragmented=impact.fragmented;
   }
   if(b.cartridge==='fuseRocket')splash(b);
   if(finishProjectileHit(b))break;
  }
 }
 if(state!=='playing')return;
 const grazeRadiusSquared=shots.length?(42*(1+.06*metaCount('V1',[5,10])))**2:0;
 const pod={x:player.x,y:player.y,w:player.w+14,h:player.h+14};
 for(const s of shots){
  if(s.life>0&&clearing&&sweeperClears(clearing,s)){s.life=0;particle(s.x,s.y,fieldPowerups.sweeper.color,3)}
  else if(s.life>0&&power.shieldTime>0&&power.shield>0&&hit(player,s)){
   s.life=0;power.shield--;showProtection('SCHILD');impact(s.x,s.y,fieldPowerups.shield.color);sound('block');addRage(10,'blockRage');
  }
  else if(s.life>0&&owns('V2-13')&&player.metaGuardCooldown<=0&&Math.hypot(s.x-player.x,s.y-player.y)<55){s.life=0;showProtection('TALENTWACHE');player.metaGuardCooldown=(owns('V2-16')?9.99:16.67)*(owns('V2-23')?.25:1);impact(s.x,s.y,'#aeeaff',12);sound('block')}
  else if(s.life>0&&player.podCooldown<=0&&hit(pod,s)){s.life=0;showProtection('SCHUTZKAPSEL');player.guardFlash=.16;player.podCooldown=podReload();impact(pod.x,pod.y,'#aeeaff',12);addRage(10,'blockRage');sound('block')}
  else if(s.life>0&&hit(player,s,pilotHitInset)){
   s.life=0;
   hurt('projectile',s.originX??(s.x-s.vx*.05),s.y-s.vy*.05,s);
   if(state!=='playing')return;
  }
  else if(s.life>0&&!s.grazed&&player.inv<=0&&(s.x-player.x)**2+(s.y-player.y)**2<grazeRadiusSquared){
   grazeShot(s);
  }
 }
 power.shieldTime=Math.max(0,power.shieldTime-dt);
 if(power.shieldTime===0)power.shield=0;
 power.beamTime=Math.max(0,power.beamTime-dt);
 if(state!=='playing')return;
 updateEggFind();
 for(const orb of orbs)if((orb.contractAngle===undefined||orb.age>=contractOrbBurstTime)&&(!orb.starBurst||orb.age>=starOrbFlightTime+starOrbPickupDelay)&&hit(player,orb)){const elite=orb.kind==='elite',bossOrb=orb.kind==='boss';const bonus=.03*(metaCount('B1',[5,10,11,12,14,15,17,18,19])+2*Number(owns('B1-21')))+(owns('B1-16')&&elite?.30:0)+(owns('B1-23')?.60:0)+(owns('Q5')&&player.overdrive>0?.15:0)+(elite?.03*metaCount('B3',[1,2,3,4,6,7,8,9]):0)+(bossOrb?.03*(metaCount('B3',[11,12,14,15,17,18,19])+2*Number(owns('B3-21'))):0)+(bossOrb&&owns('B3-13')?.45:0)+(owns('B3-23')?(elite||bossOrb?.90:-.10):0);xp+=orb.value*(1+bonus)*1.25*orbXpMultiplier*gearFactor('orbXp');orb.collected=true;player.metaOrbs=(player.metaOrbs||0)+1;const wave=(owns('B1-20')&&player.metaOrbs%25===0)||(bossOrb&&owns('B3-22'));if(wave){const radius=112.5+(owns('B1-22')?75:0),amount=damage(3+(owns('B1-22')?1.5:0));ring(player.x,player.y,'#80faff',radius);for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-player.x,e.y-player.y)<radius)damageEnemy(e,amount,e.x,e.y)}}
 orbs=orbs.filter(orb=>!orb.collected&&orb.x+orb.w/2>=0);if(xp>=xpNeeded){offerCards();return}
 for(const p of pickups)if(!p.dead&&(hit(player,p)||p.forkJuice&&starRoute?.fork&&Math.abs(p.x-player.x)<25&&player.y>=110&&player.y<=250)){
  if(p.forkJuice&&starRoute?.fork){
   if(starRoute.index>0||starCave?.lane==='lower')continue;
   if(starCave)starCave.lane='upper';
   starRoute.upper=true;
  }
  if(fieldPowerups[p.i]){collectFieldPowerup(p);continue}
  drinkBottle(p);
 }

 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=100*dt;p.life-=dt}
 for(const d of deaths){d.age+=dt;d.life-=dt}
 for(const r of rings)r.life-=dt;for(const a of arcs)a.life-=dt;for(const f of flashes)f.life-=dt;
 for(const effect of elementalBursts)effect.life-=dt;
 elementalBursts=elementalBursts.filter(effect=>effect.life>0);
 enemies=enemies.filter(e=>e.hp>0&&!e.exited&&(e.patrol||e.x>-100&&(!e.rear||e.x-e.w/2<W)));bullets=bullets.filter(b=>!b.dead&&b.life>0&&b.x<W+60&&b.x>-60&&b.y>-168&&b.y<708);
 shots=shots.filter(s=>s.life>0&&s.x>-30&&s.x<W+30&&s.y>-148&&s.y<688);pickups=pickups.filter(p=>!p.dead&&p.x>-30);
 particles=particles.filter(p=>p.life>0);deaths=deaths.filter(d=>d.life>0);rings=rings.filter(r=>r.life>0);beams=beams.filter(b=>b.life>0);arcs=arcs.filter(a=>a.life>0);flashes=flashes.filter(f=>f.life>0).slice(-28);
 collectGear();
}
function drinkBottle(p){
 if(player.contract===1&&p.i!==5)settleContract(false);
  if(p.i!==5&&p.i!==16){if(owns('Q10'))player.metaQ10Speed=3;if(owns('W3-22'))player.metaWeaponSpecial=true;if(owns('W3-13')){ring(player.x,player.y,'#ffd58b',90);for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-player.x,e.y-player.y)<90)damageEnemy(e,damage(1.5),e.x,e.y)}}
  if(p.i===16){const weapon=activeWeapon();if(weapon>=0)player.effects[weapon]=player.effectMax||18;else player.verticalWine=10}else if(p.i===5)heal(1,gearFactor('juiceHealing'));else{const first=!player.metaWeaponFound;player.metaWeaponFound=true;if(first&&owns('Q7'))player.rage=Math.min(100,player.rage+15*gearFactor('allRage'));player.weapon=p.i;player.effects=player.effects.map((v,i)=>i===2?v:0);if(owns('W2-16'))player.metaBottleSpeed=2;const duration=1+.03*metaCount('W2',[1,2,3,4,6,7,8,9])+.09*metaCount('B2',[5,10])+.03*(metaCount('B2',[11,12,14,15,17,18,19])+2*Number(owns('B2-21')))+(owns('S5')?.09:0)+(owns('Q6')&&player.overdrive>0?.15:0)+(first&&owns('B2-16')?.60:0)+(first&&owns('B2-20')?2/3:0);player.effectMax=player.effects[p.i]=18*(1+cardValues.duration(upgrades.duration)+cardValues.cellar(upgrades.cellar))*duration*gearFactor('wineDuration')*(owns('V1-23')?.85:1)*(owns('W2-23')?.8:1);if(owns('B2-22')&&!player.metaBottleHealed&&hearts<maxHearts()){heal(1);player.metaBottleHealed=true}}
  pulseFx(player.x,player.y,colors[p.i]||'#ffcb54',48);
 sound(p.i===5?'heal':'pickup',{style:styles[p.i]||'normal'});p.dead=true;notice=2.6;noticeText=p.i===16?(player.verticalWine>0&&activeWeapon()<0?'SONDERWEIN · OBEN UND UNTEN':'SONDERWEIN · WEIN AUFGEFÜLLT'):p.i===5?(gearBonus('juiceHealing')?'TRAUBENMOST · +'+numberLabel.format(gearFactor('juiceHealing'))+' HEILUNG':'TRAUBENMOST · EIN HERZ'):powerNames[p.i].toUpperCase()+' · '+weaponNames[p.i];ring(p.x,p.y,colors[p.i]||'#ffd34e',60);particle(p.x,p.y,colors[p.i]||'#ffd34e',24);
 }
function drawFieldPickup(p){
 const bob=reducedMotion?.matches?0:Math.sin(p.age*4)*3;
 PfertArt.fieldPickup(c,p.x,p.y+bob,p.i,fieldPowerups[p.i].color);
}
function drawRocket(x,y,angle,launched){
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);
 c.scale(2,2);
 if(launched){
  const plume=12+Math.round(3*Math.sin(runTime*48));
  c.fillStyle='#d9714e';c.fillRect(-7-plume,-2,plume,4);
  c.fillStyle='#ffde83';c.fillRect(-13,-1,7,2);
 }
 // Pointed nose, swept tail fins and a shaded metal fuselage.
 c.fillStyle='#243342';c.beginPath();
 for(const [i,[px,py]] of [[-9,-3],[-9,-7],[-4,-5],[5,-4],[11,0],[5,4],[-4,5],[-9,7],[-9,3],[-11,2],[-11,-2]].entries()){
  if(i)c.lineTo(px,py);else c.moveTo(px,py);
 }
 c.closePath();c.fill();
 c.fillStyle='#b34e43';c.beginPath();c.moveTo(-8,-6);c.lineTo(-3,-3);c.lineTo(-8,-3);c.closePath();c.fill();
 c.beginPath();c.moveTo(-8,6);c.lineTo(-3,3);c.lineTo(-8,3);c.closePath();c.fill();
 c.fillStyle='#6e8c9b';c.fillRect(-8,-3,13,6);
 c.fillStyle='#d9eef0';c.fillRect(-7,-3,11,2);
 c.fillStyle='#466072';c.fillRect(-7,2,11,1);
 c.fillStyle='#d96751';c.beginPath();c.moveTo(5,-3);c.lineTo(10,0);c.lineTo(5,3);c.closePath();c.fill();
 c.fillStyle='#ffb981';c.fillRect(5,-2,2,1);
 c.fillStyle='#263b50';c.fillRect(0,-1,3,3);
 c.fillStyle='#9ceaf2';c.fillRect(0,-1,2,1);
 c.fillStyle='#e2b771';c.fillRect(-6,-2,1,4);c.restore();
}
function drawFieldPowerEffects(){
 const power=player.fieldPower;
 for(let i=0;i<power.rockets;i++){
  const {x,y,angle}=rocketOrbitPosition(i);
  drawRocket(x,y,angle+Math.PI/2,false);
 }
 if(power.shield>0){
  c.save();c.strokeStyle=fieldPowerups.shield.color;c.lineWidth=3;
  c.globalAlpha=power.shieldTime<2?.45+Math.sin(runTime*20)*.25:.9;
  for(let i=0;i<power.shield;i++){
   c.beginPath();c.arc(player.x,player.y,49,i*Math.PI+.18,(i+1)*Math.PI-.18);c.stroke();
  }
  c.restore();
 }
 if(power.beamTime>0){
  const ray=sweeperRay();
  PfertArt.focusBeam(c,{...ray,color:laserColor()},runTime,reducedMotion?.matches);
 }
}
function drawLanternArmor(e){
 const x=e.x-e.w/2+6,y=e.y-e.h*.36,height=e.h*.72;
 c.save();c.fillStyle=e.armorFlash>runTime?'#fff4be':'#cd9c56';
 c.fillRect(x,y+6,4,height-12);c.fillRect(x+4,y,5,7);c.fillRect(x+4,y+height-7,5,7);c.restore();
}
function drawVizierArmor(part){
 c.save();c.translate(boss.x,boss.y);c.beginPath();
 c.moveTo(...part.points[0]);for(const point of part.points.slice(1))c.lineTo(...point);
 c.closePath();c.fillStyle=part.armorFlash>runTime?'#fff8c7':'#df9f55';c.globalAlpha=.24;c.fill();
 c.globalAlpha=.85;c.strokeStyle='#f4cc83';c.lineWidth=2;c.stroke();c.restore();
}
function drawFormationWarning(){
 if(!formation)return;
 const fraction=clamp((formation.releaseAt-t)/formationWarning,0,1);
 c.save();
 for(const [,y,rear=false] of formation.units){
  const x=rear?0:W-66;
  c.fillStyle='#232237';c.fillRect(x,y-19,66,38);
  c.fillStyle='#f2b778';c.fillRect(x,y-19,66,2);c.fillRect(x,y+17,66,2);
  c.fillStyle='#815363';c.fillRect(x+5,y+11,56,2);
  c.fillStyle='#f9d99b';c.fillRect(x+5,y+11,Math.round(56*fraction),2);
  for(let i=0;i<3;i++){
   const left=x+12+i*16,tip=left+(rear?9:0),base=left+(rear?0:9);
   c.beginPath();c.moveTo(base,y-11);c.lineTo(tip,y-2);c.lineTo(base,y+7);
   c.lineTo(base,y+3);c.lineTo(tip+(rear?-4:4),y-2);c.lineTo(base,y-7);
   c.closePath();c.fill();
  }
 }
 c.restore();
}
function strokeFieldMark(){
 c.strokeStyle='#182033';c.lineWidth=5;c.stroke();
 c.strokeStyle='#fff0bb';c.lineWidth=2;c.stroke();
}
function drawEscortBand(e){
 const leader=e.chain?.leader;
 if(!leader||leader===e||e.hp<=0||leader.hp<=0)return;
 const side=Math.sign(e.y-leader.y);
 const x=e.x-14,y=e.y-side*e.h*.29;
 const endX=leader.x-14,endY=leader.y+side*leader.h*.32;
 c.save();
 c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);
 c.quadraticCurveTo((x+endX)/2-11,(y+endY)/2,endX+4,endY);
 c.lineTo(endX-4,endY);
 c.quadraticCurveTo((x+endX)/2-19,(y+endY)/2,x-4,y);c.closePath();
 c.fillStyle='#937764';c.globalAlpha=.8;c.fill();
 c.strokeStyle='#322b38';c.lineWidth=1;c.stroke();
 c.restore();
}
function drawEnemyMarks(e){
 if(e.hp<=0||e.exited)return;
 const x=e.x,y=e.y-e.h/2-12;
 if(secret&&e.machine==='diver'&&!e.salvaged&&e.salvage>0){
  c.fillStyle='#182033';c.fillRect(x-17,y-4,34,8);
  c.fillStyle='#fff0bb';c.fillRect(x-15,y-2,30*clamp(e.salvage/2,0,1),4);
 }
 if(e.flight?.phase==='aim'){
  const spread=18+14*clamp(e.flight.wait/aimedRushWindup,0,1);
  c.beginPath();
  for(const side of [-1,1]){
   const edge=x+side*(e.w/2+spread);
   c.moveTo(edge+side*8,e.y-12);c.lineTo(edge,e.y);c.lineTo(edge+side*8,e.y+12);
  }
  strokeFieldMark();
 }
}
function drawBossMarks(b){
 const exposed=b.challenge?.exposed;
 if(exposed?.hp>0&&b.challenge.exposedUntil>runTime){
  const x=b.x+exposed.aim[0],y=b.y+exposed.aim[1];
  c.beginPath();c.arc(x,y,16,0,Math.PI*2);strokeFieldMark();
 }
 if(b.i===0&&!b.breakChoice){
  for(const part of b.parts){
   if(part.hp<=0||part.role===3)continue;
   const x=b.x+part.aim[0],y=b.y+part.aim[1];
   c.beginPath();
   if(part.role===0){c.moveTo(x+6,y);c.arc(x,y,6,0,Math.PI*2)}
   else if(part.role===1){c.rect(x-6,y-5,12,10)}
   else{c.moveTo(x+6,y-6);c.lineTo(x-6,y);c.lineTo(x+6,y+6)}
   strokeFieldMark();
  }
 }
 if(!b.cue)return;
 const x=b.x-70,y=Math.max(78,b.y-125);
 c.beginPath();
 if(b.cue==='hammer'){
  for(let i=0;i<b.beat;i++){c.moveTo(x+i*12,y-6);c.lineTo(x+i*12,y+6)}
 }else{
  c.moveTo(x,y);
  for(let i=1;i<=6;i++)c.lineTo(x+i*6,y+(i%2?-5:5));
 }
 strokeFieldMark();
}
function drawGearDrop(drop){
 const {x,y,life,item}=drop;
 PfertArt.gearMedallion(c,x,y,item.slot,gearRarities[item.rarity].color,Math.min(1,life/gearDropDuration));
}
function drawDamageFrame(){
 const top=62,bottom=H-7;
 c.save();
 c.fillStyle='#ef7968';
 for(const [inset,width,opacity] of [[0,3,.85],[3,4,.36],[7,5,.12]]){
  const sideTop=top+inset+width,sideHeight=bottom-top-2*(inset+width);
  c.globalAlpha=flash/damageFrameTime*opacity;
  c.fillRect(inset,top+inset,W-inset*2,width);
  c.fillRect(inset,bottom-inset-width,W-inset*2,width);
  c.fillRect(inset,sideTop,width,sideHeight);
  c.fillRect(W-inset-width,sideTop,width,sideHeight);
 }
 c.restore();
}
function renderPrecisionFlight(){
 c.save();
 const {scene,profile,elapsed}=precisionFlight,travel=elapsed*precisionSpeed;
 PfertArt.background(c,scene,elapsed,0,1);
 PfertArt.terrain(c,scene,precisionPoints(profile,travel,0,W),travel,0);
 drawPfohlen();
 PfertArt.horse(c,player,elapsed,chargeLimit(),!!reducedMotion?.matches);
 c.restore();
}
// Fixed visual budget. Rendering never consumes gameplay randomness.
const fxNames=['Klassisch','Verbessert','Spektakulär'];
let fxLevel=1,fxHead=0;
try{const v=window.localStorage.getItem('pfert-fx');if(fxNames[v])fxLevel=Number(v)}catch{}
const fxPool=Array.from({length:64},()=>({life:0}));
function cycleFx(){
 for(const f of fxPool)f.life=0;
 fxLevel=(fxLevel+1)%3;
 try{window.localStorage.setItem('pfert-fx',String(fxLevel))}catch{}
 document.getElementById('fx-level').textContent='Effekte · '+fxNames[fxLevel];
}
function pulseFx(x,y,color,radius,kind=''){
 if(!fxLevel||reducedMotion?.matches||!Number.isFinite(x+y))return;
 Object.assign(fxPool[fxHead++%(fxLevel*32)],{x,y,color,radius,kind,life:.36});
}
function drawPulses(){
 if(!fxLevel||reducedMotion?.matches)return;
 c.save();
 for(const f of fxPool){
  if(f.life<=0)continue;
  const u=1-f.life/.36,r=3+u*f.radius;
  c.globalAlpha=.78*(1-u);c.strokeStyle=c.fillStyle=f.color;c.lineWidth=2;
  c.beginPath();c.arc(f.x,f.y,r,0,Math.PI*2);c.stroke();
  if(f.kind==='mortar'||f.kind==='wave'||f.kind==='red'){
   c.beginPath();c.arc(f.x,f.y,r*.62,0,7);c.stroke();
  }
  for(let i=0;i<fxLevel*6;i++){
   const a=i*2.4,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;
   if(f.kind==='chain'||f.kind==='lightning'||f.kind==='prism'){
    c.beginPath();c.moveTo(f.x,f.y);c.lineTo(x,(f.y+y)/2);c.lineTo(x-4,y);c.stroke();continue;
   }
   if(f.kind==='speed'||f.kind==='rose'){
    c.beginPath();c.arc(x,y,2+u*4,0,7);c.stroke();continue;
   }
   c.fillRect(x,y+(f.kind==='fire'?-u*20:f.kind==='earth'?u*u*22:0),3,f.kind==='frost'?9:3);
  }
 }
 c.restore();
}
// Keep every projectile visible even when the sprite budget is exhausted.
function compactWine(b){
 const id=styles.indexOf(b.style);
 if(id<0||id===5)return false;
 const x=Math.round(b.x),y=Math.round(b.y),r=Math.max(3,Math.min(16,Math.round(b.w/2)));
 if(PfertArt.paintProjectile){
  c.save();c.translate(x,y);
  const painted=PfertArt.paintProjectile(c,b,reducedMotion?.matches?0:b.age||0,b.charged?68:32);
  c.restore();
  if(painted){
   if(player.overdrive>0){c.fillStyle='#ffdf55';c.fillRect(x-4,y-2,8,4)}
   return true;
  }
 }
 c.fillStyle=player.overdrive>0?'#ffe374':colors[id];
 c.fillRect(x-r,y-2,2*r,4);
 if(b.charged)c.fillRect(x-2,y-r,4,2*r);
 c.fillStyle='#fff7da';c.fillRect(x-2,y-2,4,4);
 if(b.style==='vortex'||b.style==='orbit'){
  c.strokeStyle=colors[id];c.beginPath();c.arc(x,y,r+3,0,7);c.stroke();
 }
 return true;
}
function wineArt(b,time){
 if(!fxLevel||reducedMotion?.matches||!b.style||!styles.includes(b.style))return;
 const size=Math.max(7,Math.min(32,b.w*.7)),phase=time*6;
 c.save();c.translate(b.x,b.y);
 c.strokeStyle=c.fillStyle=player.overdrive>0?'#ffe177':colors[styles.indexOf(b.style)]||'#fff';
 c.lineWidth=b.charged?2:1;
 const line=(x,y,X,Y)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
 const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()};
 if(b.style==='vortex'){
  c.rotate(-.35);c.scale(1,.38);
  for(let i=0;i<3;i++)circle(0,0,size*1.6+i*4);
  for(let i=0;i<16*fxLevel;i++){
   const r=size+((i/16+time)%1)*55,a=i*2.4-phase-r*.04;
   c.fillRect(Math.cos(a)*r,Math.sin(a)*r,4,5);
  }
  c.scale(1,1/.38);c.fillStyle='#100c24';c.beginPath();c.arc(0,0,size*.75,0,7);c.fill();
 }else if(b.style==='phoenix'){
  for(const sign of [-1,1])for(let i=0;i<6;i++){
   const h=sign*size*(1.4+.65*Math.sin(phase*2-i*.3));
   c.fillStyle=i%2?'#ff633a':'#ffe681';c.beginPath();c.moveTo(4,0);
   c.lineTo(-i*5,h*.65);c.lineTo(-12-i*7,h*(1-i*.09));c.fill();
  }
 }else if(b.style==='chain'){
  for(let i=0;i<7;i++)line(-i*7,Math.sin(phase*4+i*4)*7,-i*7-7,Math.sin(phase*4+i*4+4)*7);
 }
 else{
  c.rotate(Math.atan2(b.vy||0,b.vx||1));
  for(let i=0;i<(b.charged?8:4);i++){
   const a=phase+i*2.4,x=-i*5,y=Math.sin(a)*size*.6;
   switch(b.style){
    case 'red':c.fillStyle=i%2?'#ff643c':'#ffce57';c.fillRect(x,y,5,3);break;
    case 'white':line(x-9,y,0,0);break;
    case 'rose':circle(Math.cos(a)*size,Math.sin(a)*size,size*.4);break;
    case 'speed':circle(x*1.6,y*.35,1+i%3);break;
    case 'prism':c.strokeStyle=['#ff8181','#ffdf77','#71ebff','#d79bff'][i%4];line(0,0,-size*2,(i-2)*3);break;
    case 'saw':line(Math.cos(a)*size,Math.sin(a)*size,Math.cos(a+.6)*size*1.35,Math.sin(a+.6)*size*1.35);break;
    case 'orbit':c.fillRect(x,y*.3,3,3);break;
    case 'mortar':c.globalAlpha=.35;circle(x,y*.3,2+i);break;
    case 'wave':c.beginPath();c.arc(x*2,0,size*1.2,-1,1);c.stroke();break;
    case 'frost':line(x,0,x-6,(i%2?1:-1)*size);break;
   }
  }
 }
 if(player.overdrive>0){c.strokeStyle='#ffdc50';circle(0,0,size+2)}
 c.restore();
}
function wineBeam(b,time){
 if(!fxLevel||reducedMotion?.matches||!['port','storm'].includes(b.style))return;
 c.save();c.strokeStyle=player.overdrive>0?'#ffd24a':'#fff7dd';c.lineWidth=b.charged?3:1;
 for(const sign of [-1,1]){
  c.beginPath();c.moveTo(b.x,b.y);
  for(let x=b.x;x<W;x+=8){
   const wave=Math.sin(x*.06-time*16);
   c.lineTo(x,b.y+sign*b.width*.44*(b.style==='port'?wave:Math.sign(wave)));
  }
  c.stroke();
 }
 c.restore();
}
function rageRune(time){
 if(!player?.overdrive)return;
 c.save();c.translate(player.x,player.y);c.strokeStyle=c.fillStyle='#ffdb59';c.lineWidth=3;
 c.beginPath();c.arc(0,0,40,-Math.PI/2,Math.PI*2*player.overdrive/(player.metaRageMax||rageBaseDuration)-Math.PI/2);c.stroke();
 if(fxLevel&&!reducedMotion?.matches){
  c.rotate(time*2);
  for(let i=0;i<8;i++){
   c.rotate(Math.PI/4);c.beginPath();c.moveTo(44,-5);c.lineTo(53,0);c.lineTo(44,5);c.fill();
   c.fillStyle='#a76b21';c.fillRect(46,-1,2,2);c.fillStyle='#ffdb59';
  }
 }
 c.restore();
}
function harborSky(time){
 if(reducedMotion?.matches)time=0;
 c.save();
 const dusk=(1-Math.cos(time*.026))/2;
 c.globalAlpha=.08+.2*dusk;c.fillStyle=dusk>.72?'#19204d':dusk>.32?'#e26f43':'#ffce87';
 c.fillRect(0,0,W,H);c.globalAlpha=.55;
 for(let i=0;i<5;i++){
  const x=Math.floor(1100-(time*(5+i)+i*237)%1260),y=86+i*26;
  c.fillStyle='#ffefd6';c.fillRect(x,y,70,4);c.fillRect(x+12,y-5,36,6);
  c.fillStyle='#382c43';
  for(const d of [-1,1])for(let j=0;j<4;j++)c.fillRect(x+85+d*j*3,y+26-j*Math.round(Math.sin(time*5+i)*2),3,2);
 }
 const x=Math.floor(1030-time*24%1140);
 c.fillStyle='#272237';c.fillRect(x,463,67,6);c.fillRect(x+6,469,55,4);
 c.fillRect(x+35,432,3,32);c.fillRect(x+22,450,27,13);
 c.fillStyle=secret?'#74b3fb':'#ff8b50';c.fillRect(x+38,433,13,5);c.fillRect(x+51,434+Math.round(Math.sin(time*6)*2),6,4);
 for(let i=0;i<6;i++){
  const p=(time+i)%6;c.fillStyle='#ddd0b6';c.fillRect(x+26-Math.floor(p*4),448-Math.floor(p*5),4+Math.floor(p),4);
 }
 c.fillStyle=secret?'#73b5ec':levelIndex%2?'#ffb35a':'#ffe1a3';
 for(let i=0;i<32;i++)c.fillRect(Math.floor((i*137+time*16)%W),477+i*17%58,4+i%12,2);
 c.restore();
}
function flightDetails(now){
 if(!player||reducedMotion?.matches)return;
 c.save();
 c.fillStyle=flash>0?'#ff7765':'#fff3cb';
 for(let i=0;i<3;i++){
  const p=(now*4+i)%3;
  c.globalAlpha=(3-p)*.2;
  c.fillRect(Math.round(player.x-30-9*p),Math.round(player.y+(i-1)*10-(player.bank||0)*6*p),10,2);
 }
 c.restore();
}
function render(still=false){
 if(passage){drawPassage(passage);return}
 if(inPrecisionFlight()){
  renderPrecisionFlight();
  drawFlightHud();
  return;
 }
 const now=secret?secretTime:t;
 c.save();
 if(!still&&shake>0&&!reducedMotion?.matches)c.translate(Math.sin(now*83)*shake,Math.cos(now*77)*shake*.5);
 const arrival=!secret&&t>=districtDuration&&!reducedMotion?.matches?Math.min(1,(t%districtDuration)/.8):1;
 PfertArt.background(c,levelIndex,now,secret?secretType:0,arrival);
 harborSky(now);
 c.translate(0,-cameraY);
 drawTerrain();
 if(boss?.i===0&&boss.encounter){c.fillStyle='#151b2d35';c.fillRect(0,62,W,H-62)}
 if(starCave)PfertArt.caveFork(c,starCave.x,caveProfile);
 if(arcadeFire)PfertArt.arcadeField(c,arcadeFire,t,reducedMotion?.matches);

 for(const p of pickups){
  if(fieldPowerups[p.i])drawFieldPickup(p);
  else PfertArt.bottle(c,{...p,element:weaponElements[p.i]});
 }
 if(player&&player.metaBombs)for(const b of player.metaBombs){c.fillStyle='#ffd58b';c.beginPath();c.arc(b.x,b.y,6,0,Math.PI*2);c.fill()}
 for(const orb of orbs)PfertArt.experienceOrb(c,orb);
 if(ranchDrop&&!secret)PfertRanchArt.draw(c,ranchDrop,ranchDrop.x,ranchDrop.y,2);
 if(golden)PfertArt.golden(c,golden);
 const sceneLights=[];
 for(let i=Math.max(0,flashes.length-4);i<flashes.length;i++){
  const f=flashes[i];
  sceneLights.push({x:f.x,y:f.y,strength:f.life/f.maxLife,color:f.magic?'#a4ddff':'#ffcd8c'});
 }
 for(let i=bullets.length-1,count=0;i>=0&&count<3;i--){
  const b=bullets[i];
  if(!b.charged&&b.cartridge!=='sunLance'&&b.cartridge!=='fuseRocket')continue;
  if(boss?.i===0&&boss.encounter&&count>=3)break;
  const warm=b.cartridge==='sunLance'||b.cartridge==='fuseRocket'||b.style==='red'||b.style==='phoenix'||b.style==='mortar';
  sceneLights.push({x:b.x,y:b.y,strength:.6,color:warm?'#ffba80':'#9edbff'});
  count++;
 }
 if(player)drawPfohlen();
 drawBazaarChallenge();
 for(const e of enemies)drawEscortBand(e);
 for(const e of enemies){
  let strength=0,color;
  for(const source of sceneLights){
   const dx=e.x-source.x,dy=e.y-source.y,distanceSquared=dx*dx+dy*dy;
   if(distanceSquared>=110*110)continue;
   const amount=source.strength*(1-Math.sqrt(distanceSquared)/110);
   if(amount>strength){strength=amount;color=source.color}
  }
  if(e.ranchEgg)PfertRanchArt.carrierGlow(c,e);
  PfertArt.enemy(c,e,levelIndex,secret?secretType:0,strength?{strength,color}:null);
  if(e.patrol?.sprite==='lantern')drawLanternArmor(e);
 }
 if(boss){
  PfertArt.boss(c,boss,secret);
  for(const part of boss.parts)if(part.hp>0&&part.hp<part.max*.4){
   c.fillStyle='#462538';const x=boss.x+part.aim[0],y=boss.y+part.aim[1];
   for(let j=0;j<5;j++)c.fillRect(x+(j%3)*3,y-8+j*3,4,4);
  }
  for(const part of boss.parts)if(vizierGuard(part))drawVizierArmor(part);
 }
 for(const d of deaths)PfertArt.death(c,d,levelIndex);
 for(const drop of gearDrops)if(!drop.returning)drawGearDrop(drop);
 const dense=bullets.length+beams.length*4>32;
 let detail=dense?0:8*fxLevel;
 for(const b of bullets){
  if(b.foalId){PfertRanchArt.drawFlightShot(c,b);continue}
  if(b.style&&styles.includes(b.style)){
   if(detail<=0&&compactWine(b))continue;
   detail--;
  }
  PfertArt.trail(c,b);
  if(b.style==='rocket')drawRocket(b.x,b.y,Math.atan2(b.vy,b.vx),true);
  else PfertArt.bullet(c,b);
  wineArt(b,now);
 }
 if(player)for(const orb of activeOrbiters()){
  PfertArt.trail(c,orb);PfertArt.bullet(c,orb);wineArt(orb,now);
 }
 for(const beam of beams){
  if(beam.moon){c.fillStyle='#e4ceff';c.beginPath();c.arc(beam.x,beam.y,7,0,Math.PI*2);c.fill()}
  if((dense||!fxLevel)&&['port','storm'].includes(beam.style)){
   c.fillStyle=beam.style==='storm'?'#ffcd62':'#bc94fa';
   c.fillRect(beam.x,beam.y-3,W-beam.x,6);
   c.fillStyle='#fff';c.fillRect(beam.x,beam.y-1,W-beam.x,2);continue;
  }
  PfertArt.beam(c,beam,now);wineBeam(beam,now);
 }
 drawPulses();
 for(const arc of arcs)PfertArt.arc(c,arc);for(const f of flashes)PfertArt.flash(c,f);
 for(const effect of elementalBursts)PfertArt.elementalBurst(c,effect);
 for(const r of rings){
  if(r.fracture)PfertArt.segmentFracture(c,r,reducedMotion?.matches);
  else PfertArt.ring(c,r);
 }
 for(const p of particles)PfertArt.spark(c,p);c.globalAlpha=1;
 flightDetails(now);
 if(player)rageRune(now);
 if(arcadeFire)PfertArt.arcadeRails(c,arcadeFire,t);
 for(const e of enemies)drawEnemyMarks(e);
 if(boss?.challenge?.cast)PfertArt.bossHazards(c,boss.challenge.cast,!!reducedMotion?.matches,boss.challenge.rank>=6);
 drawFormationWarning();
 if(boss){drawBossMarks(boss);PfertArt.bossStrikeWarning(c,boss)}
 if(starRoute&&!starRoute.upper)for(let i=starRoute.index;i<starRoute.gates.length;i++){
  const gate=starRoute.gates[i];
  if(gate.x<=W+28){
   const next=starRoute.gates[i+1];
   PfertArt.starGate(c,gate,i,i===starRoute.index,runTime,next?Math.sign(next.y-gate.y):0);
  }
 }
 PfertArt.horse(c,player||{x:140,y:300,effects:[],charge:0},now,player?chargeLimit():1.5,!!reducedMotion?.matches);
 if(player&&state==='playing'){
  const extra=owns('V2-13');
  const mask=Number(player.effects[2]>0)|
   (Number(owns('V2-20')&&!player.metaShieldUsed)<<1)|
   (Number(player.podCooldown<=0)<<2)|
   (Number(extra&&player.metaGuardCooldown<=0)<<3);
  PfertArt.shieldDial(c,player,mask,extra?4:3);
 }
 if(player&&state==='playing'&&owns('V2-13')){const angle=runTime*2; c.fillStyle=player.metaGuardCooldown>0?'#71888b':'#fff0aa';c.beginPath();c.arc(player.x+Math.cos(angle)*45,player.y+Math.sin(angle)*32,6,0,Math.PI*2);c.fill()}
 if(player)drawFieldPowerEffects();
 for(const s of shots)if(s.life>0)PfertArt.hostile(c,s);
 if(player)PfertArt.hitCue(c,player,runTime);
 c.restore();
 drawFlightHud();
}
function drawFlightHud(){
 if(player&&(state==='playing'||state==='upgrade'||state==='transition'||state==='paused')){
  if(flash>0&&!reducedMotion?.matches)drawDamageFrame();
  const weapon=activeWeapon();
  PfertArt.hud(c,{hearts,score,t,runTime,secret,secretType,secretTime,player,boss,arcadeFire,weapon,cartridges,wine:wineStatus(weapon),weaponNames,level,xp,xpNeeded,upgrades,build:collectedCards(),combo,comboRemaining:comboTime/comboWindow,flightBonus:numberLabel.format(runScale('damage')),maxHearts:maxHearts(),talentPoints:metaTimePoints+metaBosses});
  if(ranchCollectedEgg)PfertRanchArt.collectedBadge(c,ranchCollectedEgg);
 }
}
function selectHome(index){
 const choices=['start','ranch','talents'];
 homeSelection=(index+choices.length)%choices.length;
 document.getElementById(choices[homeSelection])?.focus?.();
}
function pollGamepad(now=Date.now()){
 const pads=typeof navigator!=='undefined'&&navigator.getGamepads?navigator.getGamepads():[];const pad=Array.from(pads||[]).find(p=>p&&p.mapping==='standard');
 const id=pad?(pad.id||''):null;
 if(id!==padId){
  padId=id;
  padButtons=/(?:dual\s*(?:sense|shock)|play\s*station|sony|vendor:\s*0?54c\b|^0?54c-)/i.test(id||'')?playStationButtons:xboxButtons;
  if(!pad)lastFlightInput='keyboard';
  if(pad)overlay.classList.add('has-gamepad');
  else overlay.classList.remove('has-gamepad');
  refreshPadHints();
 }
 const b=i=>!!(pad&&pad.buttons[i]&&pad.buttons[i].pressed),axis=i=>pad&&Math.abs(pad.axes[i]||0)>.2?pad.axes[i]:0;
 const left=b(14)||axis(0)<-.5,right=b(15)||axis(0)>.5,up=b(12)||axis(1)<-.5,down=b(13)||axis(1)>.5,a=b(0),rage=b(1),confirm=b(2),target=b(3),menu=b(9);
 padMove={x:clamp(axis(0)+Number(b(15))-Number(b(14)),-1,1),y:clamp(axis(1)+Number(b(13))-Number(b(12)),-1,1)};
 if((state==='playing'||state==='menu'||state==='over')&&(a||rage||padMove.x||padMove.y))lastFlightInput='gamepad';
 if(padBlocked){
  if(!a&&!confirm&&!target&&!b(12)&&!b(13)&&!b(14)&&!b(15)&&!axis(0)&&!axis(1)&&!rage&&!menu)padBlocked=false;
  padMove={x:0,y:0};
  padPrev={a,confirm,target,left,right,up,down,rage,menu};
  metaBStart=null;metaBLong=false;
  return;
 }
 if(state==='paused'){
  if(menu&&!padPrev.menu||rage&&!padPrev.rage)backFromGear();
  else{
   const horizontal=Number(right&&!padPrev.right)-Number(left&&!padPrev.left);
   if(horizontal&&gearActions[gearSelection]?.id==='music-volume'){
    const volume=document.getElementById('music-volume');
    volume.value=clamp(Number(volume.value)+horizontal*5,0,100);
    applyMusicVolume(volume);
   }else if(horizontal>0||down&&!padPrev.down)selectGearAction(gearSelection+1);
   else if(horizontal<0||up&&!padPrev.up)selectGearAction(gearSelection-1);
   if(a&&!padPrev.a)gearActions[gearSelection]?.run?.();
  }
  padMove={x:0,y:0};padPrev={a,confirm,target,left,right,up,down,rage,menu};return;
 }
 if(menu&&!padPrev.menu&&(state==='playing'||state==='transition'))pauseGame();
 if(padBlocked){
  padMove={x:0,y:0};padPrev={a,confirm,target,left,right,up,down,rage,menu};return;
 }
 if(state==='transition'){padMove={x:0,y:0};padPrev={a,confirm,target,left,right,up,down,rage,menu};return}
  if(state==='inspect'){if(rage&&!padPrev.rage)closeHitFrame()}
 else if(state==='ranch'||state==='stage3-entry'){
  const dir=Number(right&&!padPrev.right||down&&!padPrev.down)-Number(left&&!padPrev.left||up&&!padPrev.up);
  if(dir)selectRanchAction(ranchSelection+dir);
  if(a&&!padPrev.a)ranchActions[ranchSelection]?.action();
  else if(rage&&!padPrev.rage)backFromRanch();
 }
 else if(state==='over'&&target&&!padPrev.target){showHitFrame()}
 else if(state==='encore'){
  if(menu&&!padPrev.menu){end(false,true);goToStartMenu()}
  else if(a&&!padPrev.a)end(false,true);
  else if(rage&&!padPrev.rage)continueEncore();
 }else if(state==='talents'){if(left&&!padPrev.left)moveTalent(-1,0);if(right&&!padPrev.right)moveTalent(1,0);if(up&&!padPrev.up)moveTalent(0,-1);if(down&&!padPrev.down)moveTalent(0,1);if(a&&!padPrev.a)document.getElementById('meta-buy').click();if(rage&&!padPrev.rage){metaBStart=now;metaBLong=false}if(rage&&metaBStart!==null&&!metaBLong&&now-metaBStart>=700){metaBLong=true;document.getElementById('meta-back').click()}if(!rage&&padPrev.rage&&metaBStart!==null){if(!metaBLong)sellSelectedTalent();metaBStart=null;metaBLong=false}if(menu&&!padPrev.menu)document.getElementById('meta-back').click()}else if(state==='upgrade'){if(left&&!padPrev.left)selectCard(selectedCard-1);if(right&&!padPrev.right)selectCard(selectedCard+1);if(confirm&&!padPrev.confirm)chooseCard(selectedCard)}else if(state==='skill'){
  if(confirm&&!padPrev.confirm)cycleContract();
  if(left&&!padPrev.left)selectBaseSkill(skillSelection-1);
  if(right&&!padPrev.right)selectBaseSkill(skillSelection+1);
  if(up&&!padPrev.up)selectBaseSkill(skillSelection-2);
  if(down&&!padPrev.down)selectBaseSkill(skillSelection+2);
  if(a&&!padPrev.a)chooseBaseSkill(skillSelection);
  else if(rage&&!padPrev.rage||menu&&!padPrev.menu)closeBaseSkills();
 }else if(state==='menu'||state==='over'){
  const dir=Number(right&&!padPrev.right||down&&!padPrev.down)-Number(left&&!padPrev.left||up&&!padPrev.up);
  if(dir&&state==='menu'&&typeof PfertRanch!=='undefined')selectHome(homeSelection+dir);
  if(state==='over'&&menu&&!padPrev.menu)goToStartMenu();
  else if(rage&&!padPrev.rage&&metaAvailable){showTalents();padBlocked=true}
  else if(a&&!padPrev.a){
   if(state!=='menu'||!homeSelection)showBaseSkills();
   else if(homeSelection===1)showRanch();
   else showTalents();
  }
 }else if(state==='playing'){
  if(a&&!padPrev.a)fireSpecial();
  if(rage&&!padPrev.rage)activateRage();
  if(target&&!padPrev.target){lastFlightInput='gamepad';aimSweeper()}
 }
 padPrev={a,confirm,target,left,right,up,down,rage,menu};
}
let lastRenderedState=null,lastRenderedMotion=null;
if(typeof PfertAssets!=='undefined')PfertAssets.ready.then(()=>{lastRenderedState=null});
function frame(now){
 if(document.hidden){last=0;lastRenderedState=null}
 else{
  pollGamepad(now);
  const dt=last===0?0:Math.min((now-last)/1000,.05);last=now;
  update(dt);
  if(state==='ranch')drawRanchYard(dt);
  const motion=!!reducedMotion?.matches;
  if(state!=='inspect'&&(state==='playing'||state==='transition'||state!==lastRenderedState||motion!==lastRenderedMotion)){
   if(state==='transition'||(state==='paused'&&pausedFrom==='transition'))renderTransition();
   else render();
   lastRenderedState=state;
   lastRenderedMotion=motion;
  }
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
 function snapshot(){const image=document.createElement('canvas');image.width=W;image.height=H;image.getContext('2d').drawImage(canvas,0,0);return image}
 function beginTransition(direction){
  checkpointRanch();
  starRoute=null;starCave=null;formation=null;arcadeFire=null;
  render();const image=snapshot();cancelCharge();padBlocked=true;padMove={x:0,y:0};
  transition={direction,elapsed:0,image,switched:false};state='transition';sound('transition');throw transitionInterrupt;
 }
 function advanceTransition(dt){
  transition.elapsed=Math.min(3,transition.elapsed+dt);
  if(!transition.switched&&transition.elapsed>=1.5){
   transition.switched=true;elementalBursts=[];if(transition.direction==='enter')enterRuhr();else leaveRuhr();
   cameraY=0;keepPilotInFlight(0);updatePfohlenMotion(0,true);
   render();transition.image=snapshot();
  }
  if(transition.elapsed>=3){transition=null;state='playing';keys.clear();padBlocked=true}
 }
 function renderTransition(){
  const progress=transition.switched?(transition.elapsed-1.5)/1.5:1-transition.elapsed/1.5;
  const scale=Math.max(0,Math.min(1,progress)),twist=(1-scale)*Math.PI*2;
  c.fillStyle='#080d1b';c.fillRect(0,0,W,H);
  if(scale<=0)return;
  if(reducedMotion?.matches){
   c.save();c.globalAlpha=scale;c.drawImage(transition.image,0,0);c.restore();return;
  }
  // Small independently rotated tiles make the entire captured frame spiral inward.
  const cols=24,rows=14,tw=W/cols,th=H/rows;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const sx=x*tw,sy=y*th,dx=sx+tw/2-W/2,dy=sy+th/2-H/2;
   const angle=twist*(1-Math.min(1,Math.hypot(dx/(W/2),dy/(H/2)))*.45),cos=Math.cos(angle),sin=Math.sin(angle);
   c.save();c.translate(W/2+scale*(dx*cos-dy*sin),H/2+scale*(dx*sin+dy*cos));c.rotate(angle);c.scale(scale,scale);
   c.drawImage(transition.image,sx,sy,tw,th,-tw/2,-th/2,tw+.5,th+.5);c.restore();
  }
 }


})();

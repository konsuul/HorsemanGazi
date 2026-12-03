'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const {webcrypto} = require('node:crypto');

const src = (file) => fs.readFileSync(path.join(__dirname, '../Pfert', file), 'utf8');
const M = require('../Pfert/meta.js');
const R = require('../Pfert/ranch.js');
const plain = (value) => JSON.parse(JSON.stringify(value));
function memory() {
 const values = new Map();
 return {getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value))};
}
function hatch(ranch, traits = {}) {
 const egg = R.collect(ranch, {tier: 'pleb', palette: 0, pattern: 0, ...traits});
 assert.ok(egg, 'Ei passt in die Ranch');
 R.advance(ranch, R.flightGoal, R.pointGoal);
 for (let click = 0; click < R.hatchClicks; click++) assert.equal(R.crackEgg(ranch, egg.id), true);
 assert.equal(R.crackEgg(ranch, egg.id), false, 'ein Ei erzeugt genau ein Pfohlen');
 return ranch.foals.find(foal => foal.id === egg.id);
}

// Echte modulare Persistenz statt künstlicher Spielstandspunkte im Kampf.
test('Ranch: geschlüpfte Tiere einzeln und bis höchstens drei auswählen', () => {
 const storage = memory();
 const ranch = R.load(storage).data;
 const foals = Array.from({length: 4}, (_, i) => hatch(ranch, {palette: i, pattern: 3 - i}));
 const egg = R.collect(ranch, {tier: 'otto', palette: 2, pattern: 2});
 assert.deepEqual(R.selectedFoals(ranch), []);
 assert.equal(R.toggleFoal(ranch, egg.id), false, 'ein Ei kann nicht mitfliegen');
 assert.equal(R.toggleFoal(ranch, 50000), false, 'kein Tier aus einem fremden Bestand');
 for (const foal of foals.slice(0, 3)) assert.equal(R.toggleFoal(ranch, foal.id), true);
 assert.equal(R.toggleFoal(ranch, foals[3].id), false, 'kein vierter Begleiter');
 assert.deepEqual(R.selectedFoals(ranch).map(foal => [foal.id, foal.palette, foal.pattern]),
  foals.slice(0, 3).map(foal => [foal.id, foal.palette, foal.pattern]));
 assert.equal(R.toggleFoal(ranch, foals[1].id), true);
 assert.equal(R.toggleFoal(ranch, foals[3].id), true);
 assert.ok(R.save(storage, ranch));
 const reloaded = R.load(storage).data;
 assert.deepEqual(R.selectedFoals(reloaded).map(foal => foal.id), [foals[0].id, foals[2].id, foals[3].id]);
 assert.equal(reloaded.eggs.find(item => item.id === egg.id).pattern, 2);
});

test('Talentkatalog: genau 100 Kaufpunkte je Pfohlen, frühe Spezialisierung und Astsperren', () => {
 const ranch = R.load(memory()).data;
 const one = hatch(ranch).id, two = hatch(ranch).id;
 const branches = M.foalTalents;
 assert.equal(branches.length, 4);
 assert.ok(branches.every(branch => branch.nodes.length === 5));
 assert.equal(new Set(branches.flatMap(branch => branch.nodes.map(node => node.id))).size, 20);
 let data = M.validate({version: 1, points: 101, seconds: 451, purchased: []});
 const [first, second, third, fourth, capstone] = branches[0].nodes.map(node => node.id);
 assert.equal(M.buyFoal(data, one, second), null, 'nicht verbundener Knoten bleibt gesperrt');
 let early = data;
 for (const id of [first, second, third, fourth]) {
  early = M.buyFoal(early, one, id);
  assert.ok(early, 'ein Rang schaltet den nächsten Knoten frei: ' + id);
 }
 assert.equal(M.buyFoal(early, one, capstone), null, 'Schlussknoten erfordert vorher 8 Punkte im selben Ast');
 for (let i = 0; i < 4; i++) early = M.buyFoal(early, one, first);
 assert.equal(M.foalRanks(M.buyFoal(early, one, capstone), one)[capstone], 1);
 for (const branch of branches) for (const node of branch.nodes) {
  for (let rank = 1; rank <= 5; rank++) {
   const bought = M.buyFoal(data, one, node.id);
   assert.ok(bought, `Kauf möglich: ${node.id}, Rang ${rank}`);
   assert.equal(bought.points, data.points - 1);
   assert.equal(M.foalRanks(bought, one)[node.id], rank);
   data = bought;
  }
  assert.equal(M.buyFoal(data, one, node.id), null, 'kein sechster Rang für ' + node.id);
 }
 assert.equal(data.points, 1);
 assert.equal(data.seconds, 451);
 assert.equal(Object.values(M.foalRanks(data, one)).reduce((a, b) => a + b, 0), 100);
 assert.deepEqual(M.foalRanks(data, two), {});
 assert.equal(M.buyFoal(data, two, second), null, 'der zweite Tierbaum übernimmt keine Freischaltungen');
 data = M.buyFoal(data, two, first);
 assert.equal(M.buy(data, 'S1'), null, 'Pfert und Pfohlen verbrauchen dieselben verfügbaren Punkte');
 assert.equal(M.refundFoal(data, one).points, 100);
 assert.deepEqual(M.foalRanks(M.refundFoal(data, one), one), {});
 assert.equal(M.foalRanks(M.refundFoal(data, one), two)[first], 1);
});

test('Alte Talentstände, gemeinsame Kasse, Rückerstattung und Export verlieren keine Käufe', () => {
 const storage = memory();
 const first = M.foalTalents[0].nodes[0].id;
 const original = {version: 1, points: 7, seconds: 539, purchased: ['S1']};
 storage.setItem(M.key, JSON.stringify(original));
 const older = M.load(storage).data;
 assert.equal(older.points, 7);
 assert.equal(older.seconds, 539);
 assert.equal(M.rank(older, 'S1'), 1);
 assert.deepEqual(M.foalRanks(older, 1), {});
 let data = M.buyFoal(older, 1, first);
 data = M.buyFoal(data, 7, first);
 data = M.buy(data, 'A1-1');
 assert.equal(data.points, 4);
 assert.equal(M.rank(data, 'A1-1'), 1);
 assert.equal(M.foalRanks(data, 1)[first], 1);
 assert.equal(M.foalRanks(data, 7)[first], 1);
 const bought = M.reward(data, 81, 1).data;
 assert.equal(bought.points, 6);
 assert.equal(bought.seconds, 20);
 assert.equal(M.foalRanks(bought, 1)[first], 1, 'normale Run-Gutschrift darf keine Pfohlen-Käufe verwerfen');
 assert.ok(M.save(storage, bought));
 const reloaded = M.load(storage).data;
 assert.deepEqual(reloaded, bought);
 assert.deepEqual(M.validate(plain(reloaded)), reloaded, 'Export und Import erhalten alle Rank-Zuordnungen');
 const refunded = M.refund(reloaded);
 assert.equal(refunded.points, 8);
 assert.deepEqual(refunded.purchased, []);
 assert.equal(M.foalRanks(refunded, 7)[first], 1, 'Pfert-Rückerstattung betrifft nicht die Pfohlen');
 const after = M.refundFoal(refunded, 7);
 assert.equal(after.points, 9);
 assert.equal(M.foalRanks(after, 1)[first], 1);
 assert.deepEqual(M.foalRanks(after, 7), {});
 assert.deepEqual(older, original, 'unveränderte Migration lässt vorhandenen Altstand unverändert');
});

test('Bestehender Ranchstand und Stage 3 bleiben erhalten, Rangkäufe erschleichen keinen Fame', () => {
 const storage = memory();
 const historic = {version: 3, format: 'pfert-ranch', active: 962, nextId: 6, wine: 4, cheese: 9, missionFame: 10,
  eggs: [{id: 5, tier: 'otto', palette: 3, pattern: 1, flight: 362, points: 2600000, clicks: 0}],
  foals: [1, 2, 3, 4].map(id => ({id, tier: 'pleb', palette: id % 4, pattern: id % 4, hatchedAt: 700})),
  care: {1: {xp: 40, career: 'vault', first: 1, later: 1}, 2: {xp: 10, career: 'build', first: 0, later: 0},
   3: {xp: 10, career: 'farm', first: 0, later: 0}, 4: {xp: 10, career: 'cook', first: 0, later: 0}}};
 storage.setItem(R.key, JSON.stringify(historic));
 const loaded = R.load(storage);
 assert.equal(loaded.writable, true);
 const ranch = loaded.data;
 assert.deepEqual(ranch.eggs.map(egg => [egg.id, egg.tier, egg.palette, egg.pattern, egg.flight, egg.points]), [[5, 'otto', 3, 1, 362, 2600000]]);
 assert.equal(ranch.wine, 4);
 assert.equal(ranch.cheese, 9);
 assert.equal(ranch.missionFame, 10);
 assert.deepEqual(R.selectedFoals(ranch), [], 'kein Pfohlen ohne Auswahl aus dem alten Stand');
 assert.deepEqual(R.standing(ranch), {fame: 118, trained: 4, jobs: 4, unlocked: true});
 assert.ok(M.buyFoal(M.validate({version: 1, points: 7, seconds: 0, purchased: []}), 1, M.foalTalents[0].nodes[0].id));
 assert.equal(R.standing(ranch).fame, 118);
 assert.equal(R.levelOf(R.careOf(ranch, 1)), 6);
 assert.equal(R.careOf(ranch, 1).later, 1);
 assert.ok(R.save(storage, ranch));
 assert.deepEqual(R.standing(R.load(storage).data), R.standing(ranch));
});

test('Expeditionen: einfache Vorräte, verlässlicher Rückweg und genau eine Abholung', () => {
 const storage = memory();
 let ranch = R.load(storage).data;
 const foal = hatch(ranch);
 const other = hatch(ranch, {palette: 2, pattern: 2});
 const {plateau, terrassen} = R.routes;
 assert.equal(plateau.resource, 'cheese');
 assert.equal(terrassen.resource, 'wine');
 assert.ok(plateau.seconds > 0 && terrassen.seconds > plateau.seconds);
 assert.equal(ranch.cheese, 0);
 assert.equal(ranch.wine, 0);
 assert.equal(R.levelOf(R.careOf(ranch, foal.id)), 1, 'keine Berufshürde für die Versorgung');
 assert.equal(R.claimMission(ranch, foal.id), false);
 assert.equal(R.toggleFoal(ranch, foal.id), true);
 assert.equal(R.startMission(ranch, foal.id, 'plateau'), false, 'ein ausgewähltes Tier startet nicht gleichzeitig');
 assert.equal(R.toggleFoal(ranch, foal.id), true);
 const previewCheese = R.previewMission(ranch, foal.id, 'plateau');
 const previewWine = R.previewMission(ranch, other.id, 'terrassen');
 assert.ok(previewCheese.amount > 0 && previewWine.amount > 0);
 assert.equal(previewCheese.resource, 'cheese');
 assert.equal(previewWine.resource, 'wine');
 assert.equal(R.startMission(ranch, foal.id, 'plateau'), true);
 assert.equal(R.startMission(ranch, other.id, 'terrassen'), true);
 assert.equal(R.startMission(ranch, foal.id, 'terrassen'), false, 'ein laufender Auftrag wird nicht überschrieben');
 assert.equal(R.availableFoal(ranch, foal.id), false);
 assert.equal(R.toggleFoal(ranch, foal.id), false);
 assert.equal(R.missionStatus(ranch, foal.id).ready, false);
 assert.equal(R.missionStatus(ranch, foal.id).amount, previewCheese.amount);
 assert.ok(R.save(storage, ranch));
 ranch = R.load(storage).data;
 R.advance(ranch, plateau.seconds - 1, 0);
 assert.equal(R.claimMission(ranch, foal.id), false);
 assert.equal(R.missionStatus(ranch, foal.id).remaining, 1);
 R.advance(ranch, 1, 0);
 assert.equal(R.missionStatus(ranch, foal.id).ready, true);
 assert.equal(R.missionStatus(ranch, other.id).ready, false);
 assert.equal(R.startMission(ranch, foal.id, 'plateau'), false, 'bereitstehende Beute darf nicht ersetzt werden');
 assert.equal(R.availableFoal(ranch, foal.id), true);
 assert.equal(R.claimMission(ranch, foal.id), true);
 assert.equal(ranch.cheese, previewCheese.amount);
 assert.ok(R.save(storage, ranch));
 ranch = R.load(storage).data;
 assert.equal(R.claimMission(ranch, foal.id), false, 'nach Reload keine zweite Auszahlung');
 assert.equal(ranch.cheese, previewCheese.amount);
 R.advance(ranch, terrassen.seconds - plateau.seconds, 0);
 assert.equal(R.claimMission(ranch, other.id), true);
 assert.equal(ranch.wine, previewWine.amount);
 assert.equal(R.claimMission(ranch, other.id), false);
});

test('Gemeinsamer Schreibpfad: Offline-Speicherfehler oder zweiter Tab verliert keine Punkte', async () => {
 const storage = memory(), first = M.foalTalents[0].nodes[0].id;
 const original = {version: 1, points: 2, seconds: 599, purchased: []};
 storage.setItem(M.key, JSON.stringify(original));
 // This lock stub models sequential same-origin tabs; mutate only within its lease.
 let tail = Promise.resolve();
 const requests = [];
 const locks = {request(name, options, callback) {
  const run = typeof options === 'function' ? options : callback;
  requests.push(name);
  const next = tail.then(run);
  tail = next.catch(() => {});
  return next;
 }};
 const [foalBuy, horseBuy] = await Promise.all([
  M.transact(storage, locks, data => M.buyFoal(data, 4, first)),
  M.transact(storage, locks, data => M.buy(data, 'S1'))
 ]);
 assert.equal(foalBuy.written, true);
 assert.equal(horseBuy.written, true);
 assert.equal(requests.length, 2);
 assert.equal(new Set(requests).size, 1, 'Pferts und Pfohlens Einkäufe verwenden denselben Schreibschutz');
 const after = M.load(storage).data;
 assert.equal(after.points, 0);
 assert.equal(after.seconds, 599);
 assert.equal(M.rank(after, 'S1'), 1);
 assert.equal(M.foalRanks(after, 4)[first], 1);
 const failure = await M.transact({getItem: storage.getItem, setItem() {throw Error('quota');}}, locks,
  data => M.refundFoal(data, 4));
 assert.equal(failure.written, false);
 assert.deepEqual(M.load(storage).data, after, 'Ränge und Kontostand werden nicht teilweise gespeichert');
 assert.throws(() => M.importBackup(after, original, [4]), 'alter Import darf moderne Käufe nicht stillschweigend entfernen');
 assert.throws(() => M.importBackup(original, after, [5]), 'Backup niemals auf ein anderes Pfohlen umhängen');
 assert.deepEqual(M.importBackup(original, after, [4]), after);
});

// Run the actual game entry point in a deterministic VM, like the existing input and ranch suites.
// This is an automated DOM/Canvas mock, not a visual browser test.
function gameWith(storage = memory()) {
 const noop = () => {};
 const events = {};
 const controls = new Map();
 const paints = new WeakMap();
 const gradient = () => ({addColorStop: noop});
 const makeElement = (id) => ({id, style: {}, dataset: {}, scrollTop: 0, textContent: '', disabled: false,
  classList: {add: noop, remove: noop, toggle: noop},
  addEventListener(name, fn) {this['on' + name] = fn;},
  setAttribute(name, value) {this[name] = value;},
  focus() {this.onfocus?.();},
  getBoundingClientRect() {return {left: 0, top: 0, width: this.width || 960, height: this.height || 540};},
  getContext() {
   if (!paints.has(this)) paints.set(this, new Proxy({canvas: this, createLinearGradient: gradient, createRadialGradient: gradient},
    {get: (obj, key) => obj[key] ?? noop}));
   return paints.get(this);
  },
  querySelector() {return null;}
 });
 const canvas = makeElement('game');
 const overlay = makeElement('overlay');
 let markup = '';
 Object.defineProperty(overlay, 'innerHTML', {
  get: () => markup,
  set: (html) => {
   markup = html;
   controls.clear();
   for (const [, tag, before, id, after] of html.matchAll(/<([a-z][\w-]*)\b([^>]*?)\bid="([^"]+)"([^>]*)>/g)) {
    const node = makeElement(id);
    node.tag = tag;
    node.disabled = /\sdisabled\b/.test(before + after);
    const options = Object.fromEntries([...after.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
    node.width = Number(options.width) || 0;
    node.height = Number(options.height) || 0;
    controls.set(id, node);
   }
  }
 });
 overlay.querySelectorAll = selector => {
  if (selector === 'button:not([disabled])') return [...controls.values()].filter(node => node.tag === 'button' && !node.disabled);
  if (selector === '[data-pad-button]') return [...markup.matchAll(/data-pad-button="(\d+)"/g)].map(([, padButton]) => {
   const node = makeElement(); node.dataset.padButton = padButton; return node;
  });
  return [];
 };
 overlay.querySelector = selector => selector.startsWith('#') ? controls.get(selector.slice(1)) ?? null : null;
 const html = src('index.html');
 overlay.innerHTML = html.slice(html.indexOf('class="title-screen"'), html.indexOf('<script'));
 const rng = Object.create(Math);
 let seed = 0x413b44;
 rng.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
 const navigator = {getGamepads: () => [], locks: {request(_name, run) {return Promise.resolve().then(run);}}};
 const world = vm.createContext({console, Math: rng, navigator, crypto: webcrypto,
  requestAnimationFrame: noop, document: {createElement: () => makeElement(), addEventListener: noop,
   getElementById(id) {return id === 'game' ? canvas : id === 'overlay' ? overlay : controls.get(id) ?? null;}},
  window: {localStorage: storage, navigator, location: {protocol: 'https:'}, matchMedia: () => ({matches: false}), confirm: () => true,
   addEventListener(name, handler) {events[name] = handler;}}
 });
 const scripts = [...html.matchAll(/<script src="([^\"]+)"><\/script>/g)].map(([, script]) => script);
 assert.ok(scripts.includes('pfohlen-combat.js'), 'Browser-Einstieg lädt das Kampfsystem');
 for (const script of scripts) {
  if (script === 'sound.js' || script === 'assets.js') continue;
  let code = src(script);
  if (script === 'game.js') {
   code = code.replace(/\}\)\(\);\s*$/, `
     globalThis.pfohlenTest={
      startRun,goToStartMenu,showRanch,update,enemy,spawnRareEnemy,startBoss,projectile,fireCharge,
      offerCards,chooseCard,updatePfohlenMotion,updatePfohlenFire,resolvePfohlenProjectile,pfohlenCorridor,pfohlenStandardReference,pfohlenPfertFactor,notePfohlenPfertHit,shotInterval,onHit,
      currentThreat:()=>encounterThreat(100,upgrades,false),
      caveSection,precisionEdges,
      setQuiet(){spawn=Infinity;drop=Infinity;nextBoss=Infinity;player.autoCooldown=Infinity;},
      setCave(lane){starCave={x:30,lane};player.x=235;player.y=lane==='upper'?200:410;},
      setPrecision(){precisionQueued=true;startQueuedPrecisionFlight(0);},
      get:()=>({hearts,player,enemies,bullets,shots,choices,level,xp,xpNeeded,orbs,state,runTime,
       boss,precisionFlight,pfohlenRun,upgrades})
     };})();
    `);
  }
  vm.runInContext(code, world, {filename: script});
 }
 return {api: world.pfohlenTest, combat: vm.runInContext('PfertPfohlenCombat', world), events, controls, overlay};
}
test('Numpad-Division speichert genau drei zufällige Pfohlen je Druck am Hof', () => {
 const storage = memory(), ranch = R.load(storage).data;
 const egg = R.collect(ranch, R.rollEgg());
 assert.ok(R.save(storage, ranch));
 const {api, events, controls} = gameWith(storage);
 const press = (code, repeat = false) => events.keydown({code, repeat, preventDefault() {}});
 press('Slash');
 assert.equal(api.get().state, 'menu');
 press('NumpadDivide');
 assert.equal(api.get().state, 'ranch');
 press('NumpadDivide', true);
 const first = R.load(storage).data;
 assert.deepEqual(first.eggs, [egg]);
 assert.deepEqual(first.foals.map(foal => foal.id), [2, 3, 4]);
 assert.ok(new Set(first.foals.map(foal => foal.variantId)).size > 1);
 controls.get('ranch-foal-2').onclick();
 controls.get('ranch-combat-tree').onclick();
 assert.ok(controls.has('ranch-talent-reifung'));
 press('NumpadDivide');
 assert.equal(R.load(storage).data.foals.length, 6);
 api.startRun();
 press('NumpadDivide');
 assert.equal(R.load(storage).data.foals.length, 6);
});

test('Debug-Pfohlen werden bei zu wenig Platz nicht teilweise hinzugefügt', () => {
 const ranch = R.load(memory()).data;
 for (let i = 0; i < 42; i++) assert.ok(R.addDebugFoals(ranch));
 const before = plain(ranch);
 assert.equal(R.addDebugFoals(ranch), false);
 assert.deepEqual(ranch, before);
});

function seededGame(count, talentData) {
 const storage = memory(), ranch = R.load(storage).data;
 const ids = Array.from({length: 4}, (_, i) => hatch(ranch, {palette: i, pattern: 3 - i}).id);
 for (const id of ids.slice(0, count)) assert.ok(R.toggleFoal(ranch, id));
 assert.ok(R.save(storage, ranch));
 if (talentData) assert.ok(M.save(storage, talentData));
 const g = gameWith(storage);
 g.api.startRun('regular');
 g.api.setQuiet();
 return {...g, ids, storage};
}
const near = (actual, expected, tolerance = 1e-8, detail = '') =>
 assert.ok(Math.abs(actual - expected) <= tolerance, `${detail}: ${actual} statt ${expected}`);
const units = (api) => api.get().pfohlenRun?.units ?? [];

test('Spielstart: null bis drei gebuchte Pfohlen, feste Aufstellung und keine Begleiter im Debug', () => {
 for (let count = 0; count <= 3; count++) {
  const {api, ids} = seededGame(count);
  assert.equal(units(api).length, count);
  assert.deepEqual(Array.from(units(api), unit => unit.id), ids.slice(0, count));
 }
 const {api, storage, ids} = seededGame(1);
 const mutable = R.load(storage).data;
 assert.ok(R.toggleFoal(mutable, ids[1]));
 assert.ok(R.save(storage, mutable));
 assert.equal(units(api).length, 1, 'ein externer Hof-Tab verändert die Aufstellung im laufenden Run nicht');
 api.startRun('debug');
 assert.equal(units(api).length, 0, 'kein Ranch-Fortschritt im Debug-Pfad');
 api.startRun('regular');
 assert.equal(units(api).length, 2);
});

test('0–3 Pfohlen skalieren Gegnerleben und geeignete Feindprojektile moderat', () => {
 const samples = [];
 for (let count = 0; count <= 3; count++) {
  const {api, combat} = seededGame(count);
  assert.deepEqual(plain(combat.balance(count)), {health: 1 + .04 * count, projectiles: 1 + .03 * count});
  const enemy = api.enemy(0).hp, rare = api.spawnRareEnemy(270).hp;
  api.startBoss();
  const boss = api.get().boss.max;
  const parts = api.get().boss.parts.map(part => part.max);
  for (let i = 0; i < 145; i++) api.projectile(800, 300, -100, 0, '#ff9999', 10, {kind: 'needle'});
  const density = api.get().shots.length;
  const first = api.get().shots[0];
  near(first.vx, -143, 1e-8, 'Geschossgeschwindigkeit bleibt beim Skalieren');
  for (let i = 0; i < 400; i++) api.projectile(800, 300, -100, 0, '#ff9999', 10, {kind: 'needle'});
  assert.equal(api.get().shots.length, 216, 'Obergrenze schützt Lesbarkeit');
  samples.push({enemy, rare, boss, parts, density});
 }
 assert.equal(samples[0].enemy, 7.2, 'Simit-Basis aus der bisherigen Welle');
 assert.equal(samples[0].rare, 16, 'seltener Gegner ohne Begleiter unverändert');
 for (const [count, sample] of samples.entries()) {
  near(sample.enemy, samples[0].enemy * (1 + .04 * count), 1e-8, 'Gegnerleben');
  near(sample.rare, samples[0].rare * (1 + .04 * count), 1e-8, 'seltener Gegner');
  near(sample.boss, samples[0].boss * (1 + .04 * count), 1e-8, 'Bossgesamtleben');
  assert.equal(sample.parts.length, samples[0].parts.length, 'bestehende Phasenstruktur nicht entfernen');
  near(sample.density, samples[0].density * (1 + .03 * count), 2, 'budgetierte Salven');
 }
});

test('Katalog: 14 gültige Run-Karten, Zielrotation und keine Karte ohne Begleiter', () => {
 const C = require('../Pfert/pfohlen-combat.js');
 const ordinary = {hasElement: true, time: 160};
 assert.deepEqual(C.cards.map(card => card.id).sort(),
  ['cadence', 'chain', 'cover', 'crust', 'dodge', 'duet', 'ember', 'fan', 'frost', 'horseshoe', 'mark', 'pierce', 'siege', 'signal']);
 assert.deepEqual(C.offer(C.create(), ordinary), []);
 const run = C.create([{id: 1}, {id: 2}, {id: 3}, {id: 4}]);
 assert.equal(run.units.length, 3);
 const [first] = C.offer(run, ordinary), [second] = C.offer(run, ordinary);
 const [third, fourth] = C.offer(run, ordinary);
 assert.deepEqual([first.foalId, second.foalId, third.foalId, fourth.foalId], [1, 2, 3, 1]);
 assert.ok(second.duo && fourth.duo && !third.duo);
 assert.equal(first.id, 'crust', 'sofort brauchbare Grundkarte ohne vorausgesetzte Talente');
 assert.equal(C.choose(run, first), true);
 assert.equal(C.choose(run, first), false, 'kein doppelter Kartenrang');
 assert.equal(C.choose(run, {...first, foalId: 99}), false);
 assert.equal(C.choose(run, {...first, id: 'nur-Pfert'}), false);
 assert.equal(run.units[0].cards.crust, 1);
 assert.deepEqual(run.units[1].cards, {});
 for (const card of C.cards) {
  const one = C.create([{id: 1}]);
  for (const other of C.cards) if (other !== card) assert.ok(C.choose(one, {...other, foalId: 1}));
  const [allowed] = C.offer(one, ordinary);
  assert.equal(allowed.id, card.id, 'alle Karten haben einen gültigen Angebotspfad: ' + card.id);
  assert.ok(C.choose(one, allowed));
  assert.deepEqual(C.offer(one, ordinary), [], 'ausgeschöpftes Tier hat kein Kartenangebot');
 }
 const one = C.create([{id: 1}]);
 for (const card of C.cards) if (card.id !== 'signal') C.choose(one, {...card, foalId: 1});
 assert.deepEqual(C.offer(one, {hasElement: false, time: 160}), [], 'Signalduett verlangt einen verfügbaren Elementangriff');
 assert.deepEqual(C.offer(one, {hasElement: true, time: 10}), [], 'seltene Duo-Karte bleibt früh gesperrt');
});

test('Käse-Duett: beide Trefferreihenfolgen, Ziel- und Besitzertrennung, Zeit und Abklingzeit', () => {
 const C = require('../Pfert/pfohlen-combat.js'), bullet = {foalKind: 'standard', damage: 1};
 for (const first of ['Pfert', 'Pfohlen']) {
  const run = C.create([{id: 1}, {id: 2}]), [owner, other] = run.units;
  assert.ok(C.choose(run, {id: 'duet', foalId: owner.id}));
  const target = {}, unrelated = {};
  const pfert = time => {
   const before = C.pfertFactor(run, target, time);
   C.pfertHit(run, target, time, {standard: true, main: true});
   return before;
  };
  const foal = time => {
   const amount = C.hitAmount(run, owner, bullet, target, time, false);
   C.followups(run, owner, bullet, target, time);
   return amount;
  };
  assert.equal((first === 'Pfert' ? pfert : foal)(2), 1);
  assert.equal((first === 'Pfert' ? foal : pfert)(2.2), 1, 'auslösender Treffer bleibt unverändert');
  near(C.pfertFactor(run, target, 2.4), 1.2, 1e-8, 'Pfert erhält +20 % nach beiden Treffern: ' + first);
  near(C.hitAmount(run, owner, bullet, target, 2.4, false), 1.2, 1e-8, 'nur Besitzer des Duetts verstärkt');
  assert.equal(C.hitAmount(run, other, bullet, target, 2.4, false), 1);
  assert.equal(C.pfertFactor(run, unrelated, 2.4), 1);
  assert.equal(C.pfertFactor(run, target, 3.5), 1, 'Zeitfenster nicht dauerhaft');
  pfert(4); foal(4.1);
  assert.equal(C.pfertFactor(run, target, 4.2), 1, 'während Abklingzeit nicht erneut aktiv');
  foal(7); pfert(7.1);
  assert.equal(C.pfertFactor(run, target, 7.2), 1.2);
 }
});

test('Pfohlen-Reaktionen bleiben beim Besitzer; ein Folgegeschoss startet keine Kette', () => {
 const C = require('../Pfert/pfohlen-combat.js');
 const run = C.create([{id: 1}, {id: 2}]);
 const [owner, other] = run.units;
 for (const id of ['frost', 'ember', 'chain', 'mark', 'signal', 'cover']) assert.ok(C.choose(run, {id, foalId: owner.id}));
 const target = {hp: 100}, anotherTarget = {};
 const base = {damage: 1, foalKind: 'standard'};
 assert.deepEqual(C.followups(run, other, base, target, 4), {}, 'keine Reaktion aus der Karte eines anderen Pfohlens');
 assert.deepEqual(C.followups(run, owner, {damage: 1, foalKind: 'side'}, target, 4), {}, 'Seitenschüsse starten keine Folgeeffekte');
 C.pfertHit(run, target, 4, {main: true, standard: true});
 assert.equal(C.pfertFactor(run, target, 4, {standard: true, element: true}), 1);
 assert.equal(C.hitAmount(run, other, base, target, 4.05, false), 1);
 near(C.hitAmount(run, owner, base, target, 4.1, false), 1.90);
 const hits = C.followups(run, owner, base, target, 4.1);
 assert.ok(hits.slow && hits.ember && hits.chain, 'erster erlaubter Treffer vereint eigene Reaktionen');
 assert.equal(C.hitAmount(run, owner, base, target, 4.2, false), 1, 'beide Verstärkungen sind verbraucht');
 assert.deepEqual(C.followups(run, owner, base, target, 4.2), {}, 'Ziel-Cooldown schützt vor Stapeln');
 assert.equal(C.followups(run, owner, base, anotherTarget, 4.3).cover, true, 'Deckung erfordert zwei unterschiedliche Ziele');
 near(C.pfertFactor(run, target, 4.35), 1.20, 1e-8, 'Deckung verstärkt Pferts nächsten Standardschuss');
 assert.equal(C.pfertFactor(run, target, 4.4), 1);
 assert.equal(C.followups(run, owner, base, {}, 4.4).cover, undefined, 'Deckungs-Salve hat Abklingzeit');
 assert.equal(C.hitAmount(run, owner, base, anotherTarget, 5, false), 1, 'Pfohlen legt das Signal');
 assert.equal(C.pfertFactor(run, anotherTarget, 5.2, {standard: false, element: false}), 1);
 near(C.pfertFactor(run, anotherTarget, 5.3, {standard: true, element: true}), 1.43, 1e-8, 'Pferts passender Gegentreffer verstärkt beide Links einmal');
});

test('Zusätzliche Projektile ändern keine gesperrte Spur und keinen Splitter', () => {
 const C = require('../Pfert/pfohlen-combat.js');
 function drain(shot) {
  const run = C.create([{id: 1}, {id: 2}, {id: 3}]);
  return Array.from({length: 100}, () => C.hostileExtra(run, shot, true)).filter(Boolean);
 }
 const shot = {x: 400, y: 210, vx: -110, vy: 12, life: 8, kind: 'needle'};
 const extras = drain(shot);
 assert.equal(extras.length, 9);
 for (const copy of extras) {
  assert.equal(copy.pfohlenExtra, true);
  assert.equal(copy.vx, shot.vx);
  assert.equal(copy.vy, shot.vy);
  assert.ok(copy.x > shot.x, 'mehr Geschosse als Folgesalve, nicht als sofortige Wand');
 }
 assert.equal(drain({...shot, laneLocked: true}).length, 0);
 assert.equal(drain({...shot, bossSpecial: true}).length, 0);
 assert.equal(drain({...shot, burstAt: .6}).length, 0);
 assert.equal(drain({...shot, kind: 'mine', vx: 0}).length, 0);
});

test('Begleitflug: getrennte Bahnen, sanftes Nachlaufen und Kompression in beiden Höhlenrouten', () => {
 const {api} = seededGame(3);
 assert.equal(new Set(Array.from(units(api), unit => unit.y)).size, 3);
 const player = api.get().player;
 const before = Array.from(units(api), unit => unit.y - player.y);
 player.y += 52;
 api.updatePfohlenMotion(.016);
 const after = Array.from(units(api), unit => unit.y - player.y);
 assert.notDeepEqual(after, before, 'keine starren Satelliten beim Richtungswechsel');
 assert.ok(after.every((y, i) => Math.abs(y - before[i]) > 10));
 for (const lane of ['upper', 'lower']) {
  api.setCave(lane);
  api.updatePfohlenMotion(0, true);
  for (const unit of units(api)) {
   const edge = api.caveSection(unit.x);
   assert.ok(edge && unit.visible, 'Pfohlen fliegt im Höhlenquerschnitt mit');
   if (lane === 'upper') assert.ok(unit.y + 12 <= edge.dividerTop && unit.y - 12 >= edge.top);
   else assert.ok(unit.y - 12 >= edge.dividerBottom && unit.y + 12 <= edge.bottom);
  }
 }
 api.startRun('regular'); api.setQuiet(); api.setPrecision();
 const active = api.get().precisionFlight;
 assert.ok(active);
 active.elapsed = 14; // beyond the lead-in, use the actual route profile.
 api.updatePfohlenMotion(.05, true);
 for (const unit of units(api)) {
  const edges = api.pfohlenCorridor(unit.x, 16);
  assert.ok(unit.visible && unit.y - 12 >= edges.top && unit.y + 12 <= edges.bottom);
 }
 api.updatePfohlenFire(1);
 assert.equal(api.get().bullets.filter(b => b.foalId).length, 0, 'kein automatischer Schuss in der feindfreien Pflichtpassage');
});

test('Nur Pfert sammelt Run-EP; ein Level-up allein erteilt genau eine Zielkarte', () => {
 const {api, ids, controls, events, storage} = seededGame(3);
 const snapshot = storage.getItem(R.key);
 const horse = api.get().player;
 const foal = units(api)[0];
 foal.x = horse.x + 185; foal.y = horse.y;
 const orb = {x: foal.x, y: foal.y, w: 16, h: 16, value: 8, speed: 0, age: 0};
 api.get().orbs.push(orb);
 api.update(.003);
 assert.equal(api.get().xp, 0, 'kein eigenes Einsammeln oder eigener Erfahrungspool');
 orb.x = horse.x; orb.y = horse.y;
 api.update(.003);
 let state = api.get();
 assert.equal(state.state, 'upgrade');
 assert.equal(state.choices.length, 3);
 assert.equal(state.choices.filter(card => !card.foalId).length, 2, 'alte Pfert-Karten bleiben zur Auswahl');
 const index = state.choices.findIndex(card => card.foalId);
 const card = state.choices[index];
 assert.equal(card.foalId, ids[0]);
 assert.equal(card.id, 'crust');
 assert.match(controls.get('card-' + index).id, /^card-\d+$/);
 for (let i = 0; i < index; i++) events.keydown({code: 'ArrowRight', preventDefault() {}});
 events.keydown({code: 'Enter', preventDefault() {}});
 state = api.get();
 assert.equal(state.state, 'playing');
 assert.equal(state.level, 2);
 assert.equal(state.pfohlenRun.cardRanks, 1);
 assert.equal(state.pfohlenRun.units[0].cards[card.id], 1);
 assert.equal(state.pfohlenRun.units[1].cards[card.id], undefined);
 assert.equal(state.upgrades[card.id], undefined);
 assert.equal(api.currentThreat(), seededGame(3).api.currentThreat(), 'keine zweite dynamische Skalierung über fremde Karten');
 assert.equal(storage.getItem(R.key), snapshot, 'keine temporären Karten auf dem Hof speichern');
 api.startRun('regular');
 assert.equal(units(api)[0].cards[card.id], undefined, 'erster neuer Run beginnt ohne vorige Run-Karten');
 assert.equal(seededGame(0).api.get().choices.length, 0);
 const solo = seededGame(0).api;
 solo.offerCards();
 assert.ok(solo.get().choices.every(c => !c.foalId));
});

test('Eigener farbiger Schuss: zehn Prozent, kein Kopieren von Pfert-Krit oder Element, Frost nur mit Karte', () => {
 // S1 and the element tree starter are legitimate existing allocations.
 const original = M.validate({version: 1, points: 2, seconds: 0, purchased: ['S1', 'A3-1']});
 const {api, combat} = seededGame(3, original);
 const start = api.get();
 const clean = api.pfohlenStandardReference();
 assert.ok(clean > .8625, 'Starttalent ist in Pferts echtem Standardschuss enthalten');
 start.upgrades.critical = 100;
 start.upgrades.ember = 5;
 start.upgrades.multiShot = 2;
 start.player.overdrive = 3;
 api.fireCharge();
 assert.ok(start.bullets.length > 1, 'Pfert schießt Verstärkungskopien und kritische Salven');
 const horseShot = start.bullets[0];
 assert.ok(horseShot.damage > clean);
 api.updatePfohlenFire(.15);
 const fresh = start.bullets.filter(b => b.foalId);
 assert.equal(fresh.length, 3, 'genau ein Standardprojektil je Pfohlen');
 assert.deepEqual(Array.from(fresh, shot => shot.colors.shell), R.palettes.slice(0, 3).map(p => p.shell));
 for (const shot of fresh) {
  assert.equal(shot.foalKind, 'standard');
  const unit = start.pfohlenRun.units.find(foal => foal.id === shot.foalId);
  near(shot.damage / unit.shot.interval, clean * .1);
  assert.ok(!shot.metaCritical && !shot.elements && !shot.cardCopy);
 }
 const target = api.enemy(0);
 const own = fresh[0];
 Object.assign(target, {x: own.x, y: own.y});
 const hp = target.hp, elementalHitCounter = start.player.metaElementHits;
 api.resolvePfohlenProjectile(own);
 near(hp - target.hp, own.damage);
 assert.equal(target.slowTime, 0);
 assert.equal(target.burnLife, 0);
 assert.equal(start.player.metaElementHits, elementalHitCounter, 'Ränge des Pferts werden nicht als Begleiter-Treffereffekt ausgelöst');
 assert.ok(combat.choose(start.pfohlenRun, {id: 'frost', foalId: fresh[0].foalId}));
 const ownSecond = {...own, hit: new Set(), dead: false};
 api.resolvePfohlenProjectile(ownSecond);
 assert.ok(target.slowTime > 0 && target.slow > 0, 'explizite eigene Karte löst Frost aus');
 assert.equal(start.player.metaElementHits, elementalHitCounter);
 assert.equal(target.burnLife, 0);
});

test('16-Bit-Flugzeichnung verwendet geerbte Muster, Farben und drei Posen ohne Spielfeldtext', () => {
 const vmWorld = vm.createContext({});
 for (const script of ['ranch.js', 'ranch-art.js']) vm.runInContext(src(script), vmWorld);
 const art = vm.runInContext('PfertRanchArt', vmWorld);
 function draw(item, pose) {
  const pixels = [], noop = () => {};
  const ctx = {save: noop, restore: noop, translate: noop, scale: noop,
   fillText() {assert.fail('kein Text im Spielfeld');},
   fillRect(...rect) {pixels.push([this.fillStyle, ...rect]);}};
  art.drawFlight(ctx, item, 0, 0, pose);
  return pixels;
 }
 const base = {id: 1, tier: 'pleb', palette: 0, pattern: 0};
 const flightPoses = [0, 1, 2].map(pose => draw(base, pose));
 assert.ok(flightPoses.every(pose => pose.length > 0));
 assert.equal(new Set(flightPoses.map(JSON.stringify)).size, 3);
 assert.notDeepEqual(draw({...base, pattern: 1}, 0), flightPoses[0]);
 assert.ok(draw({...base, palette: 1}, 0).some(([color]) => color === R.palettes[1].shell));
 const C = require('../Pfert/pfohlen-combat.js');
 const projectilePixels = (pattern, palette) => {
  const rows = [];
  art.drawFlightShot({
   fillRect(...rect) { rows.push([this.fillStyle, ...rect]); }
  }, {x: 400, y: 200, foalShot: C.shotType(pattern).id, colors: R.palettes[palette]});
  return rows;
 };
 const shapes = R.patterns.map((_, pattern) => projectilePixels(pattern, 0));
 assert.equal(new Set(shapes.map(JSON.stringify)).size, 4, 'jede Form hat eine andere Pixelsilhouette');
 assert.equal(new Set(R.patterns.map((_, pattern) => C.shotType(pattern).speed)).size, 4);
 for (let palette = 0; palette < R.palettes.length; palette++) {
  const colors = new Set(projectilePixels(2, palette).map(row => row[0]));
  assert.ok(colors.has(R.palettes[palette].shell) && colors.has(R.palettes[palette].light));
 }
});

test('Kartenauswahl zeigt kleinere Einzelkarten und die gemeinsame Synergie mit Pfert', () => {
 const {api, overlay} = seededGame(3);
 api.offerCards();
 assert.match(overlay.innerHTML, /class="upgrade-card foal-only"/);
 assert.match(overlay.innerHTML, /(?:Perlschuss|Präzisionsbolzen|Rautenspitze|Kreuzimpuls)/);
 api.chooseCard(0);
 api.offerCards();
 assert.equal(api.get().choices.filter(card => card.foalId).length, 1, 'beim folgenden Angebot ist eine Duo-Karte möglich');
 assert.match(overlay.innerHTML, /class="upgrade-card foal-duo"/);
 assert.match(overlay.innerHTML, /Pfert \+ Pfohlen/);
 api.chooseCard(0);
 api.offerCards();
 assert.equal(api.get().choices.filter(card => !card.foalId).length, 1, 'auch bei zwei Begleiterkarten bleibt eine Pfert-Karte');
 assert.equal(api.get().choices.filter(card => card.foalId).length, 2);
 const css = src('style.css');
 assert.match(css, /\.upgrade-card\.foal-only\s*\{[^}]*scale:\s*\.88/);
 assert.doesNotMatch(css, /\.foal-duo\s*\{[^}]*scale\s*:/);
});

test('Käse-Duett und Wein-Taktflug erreichen Bosssegmente über den Haupttreffer', () => {
 const {api, combat} = seededGame(1);
 const {pfohlenRun, player} = api.get(), unit = pfohlenRun.units[0];
 for (const id of ['duet', 'cadence']) combat.choose(pfohlenRun, {id, foalId: unit.id});
 api.startBoss();
 const {boss} = api.get(), segment = boss.parts[0];
 const normal = {pfohlenMain: true, pfohlenStandard: true};
 api.notePfohlenPfertHit(normal, segment, true);
 api.resolvePfohlenProjectile({x: boss.x + segment.aim[0], y: boss.y + segment.aim[1], w: 8, h: 6,
  damage: 1, life: 1, hit: new Set(), foalKind: 'standard', foalId: unit.id});
 near(api.pfohlenPfertFactor(normal, segment), 1.2, 1e-8, 'Pfert kann das gemeinsame Trefferfenster am Boss nutzen');
 assert.equal(api.pfohlenPfertFactor(normal, boss.parts[1]), 1);
 player.effects[1] = 18;
 const ordinary = api.shotInterval();
 api.notePfohlenPfertHit({pfohlenMain: true, pfohlenManual: true}, segment, true);
 near(ordinary / api.shotInterval(), 1.2, 1e-8, 'das laufende Wein-Autofeuer profitiert');
});

test('Thermischer Schock benötigt beim Zusammenspiel eine Pfert-Karte und ein Pfert-Element', () => {
 const {api, combat} = seededGame(1);
 const {pfohlenRun, upgrades} = api.get(), unit = pfohlenRun.units[0];
 for (const id of ['frost', 'ember']) combat.choose(pfohlenRun, {id, foalId: unit.id});
 const target = Object.assign(api.enemy(0), {x: 450, y: 250, hp: 100, max: 100});
 api.resolvePfohlenProjectile({x: target.x, y: target.y, w: 8, h: 6, damage: 1, life: 1, hit: new Set(),
  foalKind: 'standard', foalId: unit.id});
 const hit = elements => api.onHit({damage: 1, elements}, target, target.x, target.y);
 hit({fire: .3});
 assert.equal(target.shatterCooldown, undefined, 'ohne Pfert-Karte kein Thermischer Schock');
 target.burnLife = 0;
 upgrades.shatter = 1;
 hit({});
 assert.equal(target.shatterCooldown, undefined, 'zwei Begleiterelemente genügen nicht');
 hit({frost: .2});
 assert.equal(target.shatterCooldown, .4, 'Pferts Frost kann Glutspur nutzen');
 target.shatterCooldown = 0;
 target.pfohlenEmberUntil = 0;
 target.pfertFrostUntil = 0;
 hit({fire: .3});
 assert.equal(target.shatterCooldown, .4, 'Pferts Feuer kann Kühlkette nutzen');
});

test('Volles Vorratslager: bereitstehende Reisebeute weder vernichten noch doppelt buchen', () => {
 const storage = memory(), ranch = R.load(storage).data, foal = hatch(ranch);
 assert.ok(R.startMission(ranch, foal.id, 'plateau'));
 R.advance(ranch, R.routes.plateau.seconds, 0);
 const amount = R.missionStatus(ranch, foal.id).amount;
 ranch.cheese = 9999;
 assert.equal(R.missionStatus(ranch, foal.id).ready, true);
 assert.equal(R.missionStatus(ranch, foal.id).canClaim, false);
 assert.equal(R.claimMission(ranch, foal.id), false);
 assert.equal(R.missionStatus(ranch, foal.id).amount, amount);
 assert.equal(ranch.cheese, 9999);
 ranch.cheese -= amount;
 assert.ok(R.claimMission(ranch, foal.id));
 assert.equal(ranch.cheese, 9999);
 assert.equal(R.claimMission(ranch, foal.id), false);
});

test('Flugschüsse bleiben gedeckelt und luftige Begleiter bleiben unverwundbar', () => {
 const {api, combat} = seededGame(3);
 const run = api.get().pfohlenRun;
 for (const unit of run.units) assert.ok(combat.choose(run, {id: 'fan', foalId: unit.id}));
 for (let i = 0; i < 40; i++) api.updatePfohlenFire(.3);
 const bullets = api.get().bullets;
 assert.equal(bullets.length, combat.maxProjectiles, 'Begleiter verdrängen nicht den Hauptangriff');
 assert.ok(bullets.some(bullet => bullet.foalKind === 'side'));
 api.fireCharge();
 assert.ok(api.get().bullets.some(bullet => !bullet.foalId));
 const unit = run.units[0], horse = api.get().player;
 bullets.length = 0;
 api.projectile(unit.x, unit.y, 0, 0, '#fff', 12, {kind: 'needle'});
 api.update(.001);
 assert.equal(api.get().hearts, 5);
 assert.equal(run.units[0], unit, 'direkter Treffer kann den Begleiter nicht entfernen');
 assert.ok(api.get().shots.some(shot => Math.hypot(shot.x - unit.x, shot.y - unit.y) < 20), 'Begleiter ist kein Schild');
 // The identical contact at the Pfert's location must still be dangerous.
 horse.inv = 0; horse.podCooldown = 20;
 api.projectile(horse.x, horse.y, 0, 0, '#fff', 12, {kind: 'needle'});
 api.update(.001);
 assert.equal(api.get().hearts, 4);
});

test('Hof-Menü: Aufstellung, Auftrag, persönliche Ränge und gemeinsamer Punktestand', async () => {
 const storage = memory(), ranch = R.load(storage).data;
 const foal = hatch(ranch, {palette: 2, pattern: 2});
 const traveler = hatch(ranch);
 assert.ok(R.save(storage, ranch));
 storage.setItem(M.key, JSON.stringify({version: 1, points: 2, seconds: 53, purchased: ['S1']}));
 const {api, controls, overlay} = gameWith(storage);
 const click = id => {
  const button = controls.get(id);
  assert.ok(button && !button.disabled && button.onclick, 'Schaltfläche ist bedienbar: ' + id);
  button.onclick();
 };
 click('ranch');
 click('ranch-foal-' + foal.id);
 click('ranch-join-formation');
 assert.match(overlay.innerHTML, /Flugformation · 1\/3.*Gegnerleben \+25 % · Feindgeschosse \+10 %/);
 assert.equal(controls.get('ranch-mission-plateau').disabled, true, 'ausgewähltes Pfohlen bleibt beim Pfert');
 click('ranch-combat-tree');
 assert.match(overlay.innerHTML, /0 \/ 100 Ränge · 2 gemeinsame freie Talentpunkte/);
 assert.equal(controls.get('ranch-talent-galopptakt').disabled, true);
 click('ranch-talent-reifung');
 await new Promise(setImmediate);
 assert.match(overlay.innerHTML, /1 \/ 100 Ränge · 1 gemeinsame freie Talentpunkte/);
 assert.equal(controls.get('ranch-talent-galopptakt').disabled, false);
 let saved = M.load(storage).data;
 assert.equal(saved.seconds, 53);
 assert.deepEqual(saved.purchased, ['S1']);
 assert.equal(M.foalRanks(saved, foal.id).reifung, 1);
 assert.ok(saved.ranchId && saved.ranchId === R.load(storage).data.profileId);
 click('ranch-foal-' + traveler.id);
 click('ranch-mission-plateau');
 assert.match(overlay.innerHTML, /noch 02:00 aktive Flugzeit · 4 Käse/);
 assert.equal(controls.get('ranch-join-formation').disabled, true);
 assert.ok(!controls.has('ranch-mission-claim'));
 const active = R.load(storage).data;
 R.advance(active, R.routes.plateau.seconds, 0);
 assert.ok(R.save(storage, active));
 api.goToStartMenu();
 click('ranch');
 click('ranch-foal-' + traveler.id);
 click('ranch-mission-claim');
 assert.equal(R.load(storage).data.cheese, 4);
 assert.ok(!controls.has('ranch-mission-claim'));
 click('ranch-foal-' + foal.id);
 if (!controls.has('ranch-talent-refund')) click('ranch-combat-tree');
 click('ranch-talent-refund');
 await new Promise(setImmediate);
 saved = M.load(storage).data;
 assert.equal(saved.points, 2);
 assert.deepEqual(M.foalRanks(saved, foal.id), {});
 assert.deepEqual(M.foalRanks(saved, traveler.id), {});
});

test('Spielstart lädt den aktuellen individuellen Talentstand und ignoriert identische Tier-IDs aus fremder Ranch', () => {
 const storage = memory(), ranch = R.load(storage).data;
 const foal = hatch(ranch);
 assert.ok(R.toggleFoal(ranch, foal.id));
 assert.ok(R.ensureRanchId(ranch));
 assert.ok(R.save(storage, ranch));
 const {api} = gameWith(storage);
 api.startRun('regular');
 assert.deepEqual(plain(units(api)[0].ranks), {});
 // The second tab spends a point while this game is running. The snapshot only updates next run.
 const data = M.buyFoal(M.validate({version: 1, points: 2, seconds: 222, purchased: []}), foal.id, 'reifung', ranch.profileId);
 assert.ok(M.save(storage, data));
 assert.deepEqual(plain(units(api)[0].ranks), {});
 api.startRun('regular');
 assert.deepEqual(plain(units(api)[0].ranks), {reifung: 1});
 const other = R.load(storage).data;
 other.profileId = 'zweite-ranch-ohne-die-alten-tiere';
 assert.ok(R.save(storage, other));
 api.startRun('regular');
 assert.equal(units(api)[0].id, foal.id);
 assert.deepEqual(plain(units(api)[0].ranks), {}, 'gleiche Nummer ist kein Nachweis der Tier-Identität');
});

test('Versorgung läuft ohne Beruf an; Aufzucht verbessert die Vorschau ohne laufende Beute umzuschreiben', () => {
 const ranch = R.load(memory()).data, one = hatch(ranch).id;
 const base = R.previewMission(ranch, one, 'plateau');
 assert.ok(R.startMission(ranch, one, 'plateau'));
 R.advance(ranch, base.seconds, 0);
 assert.ok(R.claimMission(ranch, one));
 assert.ok(R.startMission(ranch, one, 'plateau'));
 R.advance(ranch, base.seconds, 0);
 assert.ok(R.claimMission(ranch, one));
 for (let i = 0; i < 3; i++) assert.ok(R.train(ranch, one));
 assert.equal(R.levelOf(R.careOf(ranch, one)), 3);
 assert.ok(R.chooseCareer(ranch, one, 'farm'));
 const wineRoute = R.previewMission(ranch, one, 'terrassen');
 assert.ok(R.startMission(ranch, one, 'terrassen'));
 R.advance(ranch, wineRoute.seconds, 0);
 assert.ok(R.claimMission(ranch, one));
 assert.ok(R.startMission(ranch, one, 'plateau'));
 assert.ok(R.learn(ranch, one, 'first'), 'Beute ist tatsächlich im Berufssystem einsetzbar');
 assert.equal(R.missionStatus(ranch, one).amount, base.amount, 'bereits versprochene Beute bleibt stabil');
 assert.ok(R.previewMission(ranch, one, 'plateau').amount > base.amount, 'Berufsskill verbessert die folgende Käseroute');
 R.advance(ranch, base.seconds, 0);
 assert.ok(R.claimMission(ranch, one));
 assert.equal(R.standing(ranch).fame, 27, 'Fame kommt vom Tier und Beruf, nicht vom wiederholten Auftrag');
});

test('Einzelkarte und Taktflug behalten feste Besitzer, Auslösefenster und Tempogrenze', () => {
 const C = require('../Pfert/pfohlen-combat.js');
 const run = C.create([{id: 1}, {id: 2}], {1: {galopptakt: 5}});
 const [owner, other] = run.units;
 owner.attacks = 1; other.attacks = 1;
 for (const id of ['crust', 'horseshoe', 'cadence']) assert.ok(C.choose(run, {id, foalId: owner.id}));
 near(C.shotAmount(owner, 2, 1), .123);
 near(C.shotAmount(other, 2, 1), .1);
 near(C.tempo(owner, 2), 1.305, 1e-8, 'Frequenz und Talent wirken auf den vorgesehenen Begleiter');
 const target = {};
 C.pfertHit(run, target, 2, {main: false, manual: true});
 assert.equal(C.pfertTempo(run, 2.2), 1, 'kein Duo-Takt für Nebenprojektile');
 C.pfertHit(run, target, 2.3, {main: true, manual: true});
 near(C.pfertTempo(run, 2.5), 1.2);
 near(C.tempo(owner, 2.5), 1.48, 1e-8, 'Ränge und Karten teilen sich den Deckel');
 assert.equal(C.tempo(other, 2.5), 1);
 C.pfertHit(run, target, 5, {main: true, manual: true});
 assert.equal(C.pfertTempo(run, 5.1), 1, 'kein erneuter Trigger in der Abklingzeit');
 C.pfertHit(run, target, 8.4, {main: true, manual: true});
 assert.equal(C.pfertTempo(run, 8.5), 1.2, 'nach der Abklingzeit ist eine weitere Kombination möglich');
});

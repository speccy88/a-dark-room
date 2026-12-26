const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
process.chdir(__dirname+'/dist');
const read=path=>fs.readFileSync(path,'utf8');
let count=0;
function ensure(file){assert.ok(fs.statSync(file).size,file);count++;}
const html=read('index.html');
ensure("img/scenes.webp");
ensure("img/events.webp");
for(let level=1;level<=4;level++)ensure("img/embers"+level+".webp");
for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) ensure(m[1]);
for(const m of read('css/screen.css').matchAll(/url\(\.\.\/([^)]+)\)/g))ensure(m[1]);
for(const path of fs.readdirSync('.',{recursive:true}).filter(p=>p.endsWith('.js')))new vm.Script(read(path),{filename:path});
const globals={Engine:{saveGame(){},log(){}},State:{},$:{Dispatch(){return {publish(){}}}}};
for(const f of ['lang/langs.js','script/audioLibrary.js','script/state_manager.js','lib/base64.js'])vm.runInNewContext(read(f),globals);
for(const lang of Object.keys(globals.langs)){
 if(lang==='en')continue;
 ensure('lang/'+lang+'/strings.js');
 if(lang!=='lv')ensure('lang/'+lang+'/main.css');
}
for(const file of Object.values(globals.AudioLibrary)){
 ensure(file);
 assert.equal(fs.readFileSync(file).subarray(0,4).toString(),'fLaC');
}
const sm=globals.StateManager;
sm.set('game.fire.value',3);
sm.set('game.buildings["trading post"]',1);
sm.set('stores["cured meat"]',3);
sm.add('stores["cured meat"]',-5);
assert.equal(sm.get('stores["cured meat"]'),0);
assert.equal(sm.get("game.buildings['trading post']"),1);
sm.set('outfit[cured meat]',5);
assert.equal(sm.get("outfit['cured meat']"),5);
assert.equal(sm.get("game.fire.value"),3);
sm.remove('game.fire.value');
assert.equal(sm.get("game.fire.value"),undefined);
const sample=JSON.stringify({...globals.State,text:'pièce éclairée'});
assert.equal(globals.Base64.decode(globals.Base64.encode(sample)),sample);
assert.equal(Object.keys(globals.langs).length,26);
assert.equal(Object.keys(globals.AudioLibrary).length,86);
console.log('Verified',count,'asset references, including 26 language choices and 86 audio tracks. State and save checks passed.');

// Check the actual action handlers, including stokes at maximum heat.
const events=[];
const game={
  _ : text=>text, $:()=>null, $SM:sm, AudioLibrary:globals.AudioLibrary,
  AudioEngine:{playSound(){}},Notifications:{notify(){}},Button:{clearCooldown(){}},
  document:{dispatchEvent(e){ events.push([e.type,e.detail]); }},
  CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail;}}
};
vm.runInNewContext(read('script/room.js'), game);
game.Room.onFireChange=()=>{};
sm.set('stores.wood',4);
game.Room.lightFire();
assert.equal(events.length,0);
sm.set('stores.wood',7);
game.Room.lightFire();
assert.equal(sm.get('game.fire.value'),3);
game.Room.stokeFire();
assert.equal(sm.get('game.fire.value'),4);
game.Room.stokeFire();
assert.equal(sm.get('game.fire.value'),4);
assert.equal(sm.get('stores.wood'),0);
game.Room.stokeFire();
assert.deepEqual(events,[['hearth:action','ignite'],['hearth:action','stoke'],['hearth:action','stoke']]);
console.log('Ignition, stoke, maximum heat and wood shortage checks passed.');

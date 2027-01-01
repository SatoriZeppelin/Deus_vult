// Smoke-test the actual atlas entry point without opening a browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html'),elements={};
const noop=()=>{},ctx=new Proxy({measureText:()=>({width:16}),createRadialGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]??noop});
const canvas={clientWidth:1100,clientHeight:620,getContext:()=>ctx,setPointerCapture:noop};
for(const [,id] of html.matchAll(/id="([^"]+)"/g))elements[id]={style:{},value:'',children:Array.from({length:4},()=>({setAttribute:noop})),querySelector:()=>canvas,querySelectorAll:()=>[],reportValidity:noop};
const document={getElementById:id=>elements[id],createElement:()=>canvas};
let render;
const src=[...html.matchAll(/script defer src="([^"]+)"/g)].map(m=>read(m[1])).join('\n');
const {markStrongCultures,assimilationCount}=new Function(read('realms.js')+'\n'+read('cultures.js')+'\nreturn {markStrongCultures,assimilationCount}')();
for(const count of [1,2,3,4,5]){
 const mains=Array.from({length:12},()=>({strong:false}));
 markStrongCultures(mains,()=> (count-.5)/5);
 assert.equal(mains.filter(m=>m.strong).length,count);
}
const strong={strong:true},normal={strong:false};
assert.equal(assimilationCount(1000,.5,4000,strong,normal),198);
assert.equal(assimilationCount(1000,.5,4000,strong,strong),110);
assert.equal(assimilationCount(1000,.5,4000,normal,strong),110);
const api=new Function('document','window','innerWidth','devicePixelRatio','Path2D','ResizeObserver','requestAnimationFrame',src.replace(/\}\)\(\);\s*$/,`return {state:()=>({cultures,cells,sites,focusMain,era,scale,cx,cy,routes}),culturePaint}})();`).replace('(() => {','return (() => {'))(document,{addEventListener:noop},1100,1,class {lineTo(){}closePath(){}moveTo(){}},class {observe(){}},f=>{render=f;return 1});
const set=(id,value)=>elements[id].value=value;
set('rain','1');set('heat','0');set('template','continents');set('sea','auto');set('seed','A7K2M9Q4');
let signature;
for(const size of ['192x112','240x140','300x175','360x210','192x112']){
 set('mapSize',size);
 if(!signature)elements['atlas-open'].onclick();else elements.climateControls.onchange();render();
 const {cultures:k,cells,sites,scale,cx,cy,routes}=api.state();
 assert(cells.every(c=>c.road===(c.roadKind>0)&&c.river===(c.riverGrade>0)));
 assert(sites.every(c=>!c.port||c.rank<2&&cells[c.haven].ocean));
 for(const c of cells)if(c.river&&c.down.river&&!c.down.climate.startsWith('BW'))assert(c.riverGrade<=c.down.riverGrade);
 assert(cells.every(c=>!c.dryEnd||(c.river&&c.down?.height>0&&!c.down.river&&c.down.climate.startsWith('BW'))));
 for(const [a,b,kind] of routes){
  if(a.river===b.river||Math.max(a.riverGrade,b.riverGrade)<2)continue;
  assert(kind===2||a.population&&a.rank<2||b.population&&b.rank<2);
 }
 const realms=[...new Set(sites.map(c=>c.realm).filter(Boolean))];
 assert(sites.every(c=>c.realm),'Every inhabited settlement must belong to a realm');
 const villages=sites.filter(c=>c.rank===2),castles=sites.filter(c=>c.castle);
 const rural=realms.filter(r=>r.seats[0].castle);
 assert(castles.length&&castles.every(c=>c.population>0&&/[堡角塔望城垒厅]$/.test(c.meaning)));
 assert(villages.length&&villages.every(c=>!/[庄屯]$/.test(c.meaning)));
 assert(sites.filter(c=>/^[白黑红赤黄青蓝绿紫灰苍玄金银碧]/.test(c.meaning)).length<sites.length*.15);
 assert(cells.every(c=>!c.castle||sites.includes(c)));
 assert(rural.some(r=>!r.cities&&!r.towns&&r.castles===1&&r.villages>=3));
 assert(rural.every(r=>r.villages>0));
 const degree=new Int32Array(cells.length);
 const borders=routes.filter(([a,b])=>a.realm!==b.realm);
 assert(borders.length<routes.length*.1&&borders.every(([, ,kind])=>kind===2));
 for(const [a,b] of routes){degree[a.id]++;degree[b.id]++;assert(a.realm&&b.realm)}
 assert(cells.every(c=>c.road===(degree[c.id]>0)&&(degree[c.id]!==1||c.rank<2&&c.population)));
 const isolated=villages.filter(c=>!c.road).length;
 assert(isolated>villages.length*.7);
 console.log('castles/capitals',castles.length,rural.length,'off-road villages',isolated,villages.length,'border edges',borders.length,routes.length);
 const land=cells.filter(c=>c.height>0).length;
 assert(realms.length>12);
 assert(realms.some(r=>r.imperial&&r.form==='帝国'));
 const forms=new Set('帝国 王国 联合王国 大公国 公国 侯国 伯国 领地 选帝侯国 联盟 邦联 氏族领 部落 汗国 共和国 城邦 自由市'.split(' '));
 for(const key of ['meaning','phonetic','color'])assert.equal(new Set(realms.map(r=>r[key])).size,realms.length);
 for(const r of realms){
  assert(r.seats.every(c=>c.realm===r&&c.capital&&c.rank<2));
  assert(r.holdings.has(r.core));
  assert([...r.cultureShares.values()].every(v=>v>0&&v<=1));
  assert(forms.has(r.form));
  if(r.form==='公国')assert(r.area<Math.min(land*.03,360));
  if(r.form==='大公国')assert(r.area>=Math.min(land*.03,360)&&r.area<Math.min(land*.04,480));
  if(r.form==='共和国'){
   assert.equal(r.cities,1);assert.equal(r.seats[0].rank,0);
   assert(r.towns<=2&&r.area<=120&&r.area<land*.01&&r.holdings.size===1);
  }
 }
 console.log(size,'realms',realms.length,'republic areas',realms.filter(r=>r.form==='共和国').map(r=>r.area));
 const total=cells.reduce((s,c)=>s+c.ruralPop+(c.population||0),0);
 assert.equal(total,k.reduce((s,c)=>s+c.population,0));
 assert.equal(k.frames.length,13);assert.equal(k.ledger.length,60);
 assert(k.ledger.every(m=>m.before===m.after));assert(k.some(x=>x.crossed));
 assert(sites.every(c=>c.population&&k[c.culture]?.alive&&c.name));
 const powers=k.mains.filter(m=>m.strong);
 assert(powers.length>=1&&powers.length<=5&&powers.every(m=>!m.parents.length));
 const branches=powers.map(m=>{
  const n=m.children.filter(i=>k[i].population>0).length;
  assert.equal(n,m.beforeConsolidation<4?6:m.beforeConsolidation);
  return `${m.beforeConsolidation}->${n}`;
 });
 const conquests=k.flatMap(c=>c.events).filter(e=>e.type==='征服扩张');
 assert(conquests.length>0&&conquests.every(e=>e.count>0));
 for(const child of k.filter(c=>c.events[0].type==='归附')){
  assert(k.mains[child.main].strong&&child.born===1200&&child.population>0);
  assert(!k.frames[11].pop[child.id]);
  assert(k[child.parents[0]].events.some(e=>e.type==='被并入'&&e.related.includes(child.id)));
 }
 console.log('strong:',branches.join(', '),'conquests:',conquests.length);
 for(const m of k.mains){
  assert(k.groups[m.group].members.includes(m.id));
  assert.equal(new Set(m.children.map(i=>k[i].detailColor)).size,m.children.length);
  for(const i of m.children){assert.notEqual(m.name,k[i].name);assert.equal(k[i].color,m.color);assert.equal(k[i].main,m.id)}
 }
 for(const f of k.frames){
  let pop=0;
  for(const d of f.data)for(const a of [d.urban,d.rural])for(const p of a){assert(p.count>0&&k[p.id].born<=f.year);pop+=p.count}
  assert.equal(pop,f.pop.reduce((s,n)=>s+n,0));
 }
 console.log(size,'groups',k.groups.length,'mains',k.mains.length,'living leaves',k.filter(x=>x.alive).length,'first crossings',k.filter(x=>x.crossed).length,'population',total);
 if(size!=='192x112')continue;
 const result=JSON.stringify([powers.map(m=>m.id),k.frames.map(f=>f.pop),realms.map(r=>r.name),cells.map(c=>c.realm?.seats[0].id)]);
 if(signature)assert.equal(signature,result);signature=result;
 elements.layers.children[1].onclick();render();
 assert.match(elements.focusLabel.textContent,/★ 强势文化/);
 assert.match(elements.lineage.innerHTML,/★/);
 const click=c=>{const e={isPrimary:true,offsetX:550+(c.x-cx)*scale,offsetY:310+(c.y-cy)*scale};canvas.onpointerdown(e);canvas.onpointerup(e);render()};
 const pure=cells.filter(c=>c.cultureMix?.length===1);
 const m=k.mains.find(m=>m.children.filter(id=>pure.some(c=>c.culture===id)).length>1);
 const a=pure.find(c=>k[c.culture].main===m.id),b=pure.find(c=>k[c.culture].main===m.id&&c.culture!==a.culture);
 const foreign=pure.find(c=>k[c.culture].main!==m.id);
 const paint=(c,focus)=>api.culturePaint(k,[{id:c.culture,weight:1}],focus)[0].color;
 assert.equal(paint(a,null),paint(b,null));click(a);assert.equal(api.state().focusMain,m.id);
 assert.notEqual(paint(a,m.id),paint(b,m.id));assert.equal(paint(foreign,m.id),'#888984');
 assert.match(elements.inspect.textContent,/亚文化/);click(b);assert.equal(api.state().focusMain,m.id);
 click(foreign);assert.equal(api.state().focusMain,k[foreign.culture].main);click(cells[0]);assert.equal(api.state().focusMain,null);
 click(a);elements.unfocus.onclick();render();assert.equal(api.state().focusMain,null);
 const original=foreign.cultureMix;
 const mix=foreign.cultureMix=[{id:foreign.culture,weight:.45},{id:a.culture,weight:.30},{id:b.culture,weight:.25}];
 const overview=api.culturePaint(k,mix,null);
 assert.equal(overview.length,2);assert.equal(overview[0].color,m.color);assert.equal(overview[0].weight,.55);
 click(foreign);assert.equal(api.state().focusMain,m.id);
 const bands=api.culturePaint(k,mix,m.id);
 assert.deepEqual(bands.map(p=>p.color),[k[a.culture].detailColor,'#888984',k[b.culture].detailColor]);
 assert.deepEqual(bands.map(p=>p.weight),[.30,.45,.25]);
 foreign.cultureMix=original;elements.unfocus.onclick();render();
 set('era','0');elements.era.oninput();render();assert.equal(api.state().era,0);assert.equal(api.state().cells,cells);
 set('era','12');elements.era.oninput();render();assert.equal(api.state().scale,scale);
 elements.layers.children[0].onclick();render();
}
console.log('Culture and atlas checks passed');

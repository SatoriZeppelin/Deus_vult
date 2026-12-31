// Run with node tests/geography.cjs. No DOM or third-party modules required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = ['geography.js','realms.js','placeNames.js'].map(file =>
  fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');
const {geography,heightmapTemplates,terrainStream,worldProfiles,scoreCells,placeSettlements,
  generateCultures,expandCultures,layRoutes,settleRealms,nameWorld} = new Function(source + `
  return {geography,heightmapTemplates,terrainStream,worldProfiles,scoreCells,placeSettlements,
    generateCultures,expandCultures,layRoutes,settleRealms,nameWorld}`)();

function check(template,sea='auto',seed='1736',w=192,h=112) {
  let state=2166136261;
  for(const ch of seed) state=Math.imul(state^ch.codePointAt(0),16777619);
  const random=terrainStream(state),cells=geography(w,h,random,{template,sea});
  const land=cells.filter(c=>c.height>0),ocean=cells.filter(c=>c.ocean);
  const masses=new Map(),continents=new Set(),water=new Set();
  for(const c of cells){
    assert.equal(c.height>0,!c.lake&&!c.ocean);
    assert.equal(c.shallow,c.ocean&&c.height>=-200);
    if(c.ocean){assert(c.height<0);water.add(c.featureId)}
    if(c.height<=0)continue;
    assert(c.climate&&Number.isFinite(c.fertility));
    if(worldProfiles[template])assert(!c.near.includes(null));
    if(c.landKind==='大陆')continents.add(c.featureId);
    masses.set(c.featureId,(masses.get(c.featureId)||0)+1);
  }
  const areas=[...masses.values()].sort((a,b)=>b-a);
  const ratio=ocean.length/cells.length;
  const label=`${template} ${seed} ${w}x${h} sea=${sea} actual=${(ratio*100).toFixed(1)}%`;
  if(worldProfiles[template]||template==='atoll'){
    assert.equal(water.size,1,label);
    if(sea!=='auto')assert(Math.abs(ratio-sea)<.025,label);
    assert(ocean.some(c=>c.shallow)&&ocean.some(c=>c.height < -1000),label);
  }
  if(template==='continents'){
    assert(continents.size>=2&&continents.size<=4,label);
    assert(areas[continents.size]>land.length*.025,label);
    assert(areas.at(-1)>=4,label);
    console.log(label,'continents',continents.size,'largest',areas.slice(0,5).join(','));
  }
  if(template==='pangea')assert(areas[0]>land.length*.9,label);
  if(template==='archipelago')assert(areas[0]<land.length*.25,label);
  if(template==='atoll')assert(cells[Math.floor(h/2)*w+Math.floor(w/2)].ocean,label);
  if(template==='continents'&&seed==='1736'&&sea==='auto'&&w===192){
    scoreCells(cells,land);
    const sites=placeSettlements(cells,land,random),cultures=generateCultures(sites,random);
    expandCultures(cells,cultures);
    const {seaRoutes}=layRoutes(sites,cells),realms=settleRealms(sites,cells);
    nameWorld(land,sites,cultures,realms,terrainStream(42));
    assert(sites.length&&realms.length&&seaRoutes.length);
    for(const r of realms){
      assert(r.form&&!['伯爵领','法师领','商业共和国','商盟','城邦联盟','部落联盟'].includes(r.form));
      assert.equal(r.meaning,r.root+r.form);
      assert(r.phonetic.endsWith(r.form));
      if(r.form==='联合王国')assert(r.seats.length>1);
    }
    for(const key of ['meaning','phonetic'])assert.equal(new Set(realms.map(r=>r[key])).size,realms.length);
    assert(sites.every(c=>c.meaning&&c.phonetic&&(!c.port||cells[c.haven].ocean)));
    for(const route of seaRoutes)assert(route.every(c=>c.ocean||c.port));
  }
  return cells.map(c=>c.height);
}
for(const template of Object.keys(heightmapTemplates))check(template);
for(const [w,h] of [[240,140],[300,175],[360,210]])check('continents','auto','1736',w,h);
for(const sea of [.6,.8]){
  for(const template of [...Object.keys(worldProfiles),'atoll'])check(template,sea,'海峡');
  for(const seed of ['27','9','100','33','12345'])check('continents',sea,seed);
}
assert.deepEqual(check('random'),check('random'));
console.log('Geography checks passed');

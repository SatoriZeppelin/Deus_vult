// node tests/terrain.cjs [rain ...] — percentages averaged by world, not by cell.
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../geography.js'),'utf8');
const roads=require('node:fs').readFileSync(require('node:path').join(__dirname,'../realms.js'),'utf8');
const {geography,terrainStream,connectSites}=Function(src+'\n'+roads+';return {geography,terrainStream,connectSites}')();
// Two otherwise identical crossings: routing must follow the saddle on either side.
for(const kind of [1,2])for(const pass of [1,2]){
 const cells=Array.from({length:4},(_,id)=>({id,height:2100,relief:'山脉',riverGrade:0,pass:id===pass}));
 const [a,b,c,d]=cells;
 a.near=d.near=[b,c];b.near=c.near=[a,d];
 assert.deepEqual(connectSites([a,d],cells,kind)[0].map(n=>n.id).sort(),[0,pass,3]);
}
function largest(group){
 const left=new Set(group);let max=0;
 for(const c of left){
  left.delete(c);const queue=[c];
  for(const a of queue)for(const n of a.near)if(left.delete(n))queue.push(n);
  max=Math.max(max,queue.length);
 }
 return max;
}
console.log('rain width ridgeLand mountain hill core largestMountain desert steppe centralDesert largestDesert');
for(const rain of process.argv.length>2?process.argv.slice(2).map(Number):[1]){
 for(const [w,h] of [[192,112],[240,140],[300,175],[360,210]]){
 const sums=[];let lakeTotal=0,lakeOutflow=0,lakeOcean=0,dryEnds=0;
  for(const seed of ['A7K2M9Q4','Z9V8F2A7','C7M8Y6R9','G5L7W9T2']){
   let s=2166136261;for(const ch of seed)s=Math.imul(s^ch.codePointAt(0),16777619);
   const cells=geography(w,h,terrainStream(s),{rain}),land=cells.filter(c=>c.height>0);
   const ridges=cells.filter(c=>c.ridge),m=land.filter(c=>c.relief==='山脉'),d=land.filter(c=>c.type==='荒漠');
   const center=land.filter(c=>Math.abs(c.q/w-.5)<.25&&c.lat<.5);
   assert(land.some(c=>c.basin&&c.spill>c.height));
   assert(cells.every(c=>!c.basin||c.height>0&&!c.coast&&!c.ridge));
   assert(cells.every(c=>c.ocean||(!c.current&&!c.currentKind)));
   assert(cells.every(c=>!c.marineInfluence||c.near.some(n=>n?.ocean)));
   for(const kind of ['寒流','暖流'])assert(cells.some(c=>c.currentKind===kind));
   assert(land.every(c=>Number.isFinite(c.evapotranspiration)&&c.evapotranspiration>=0));
   if(rain===1){
    const rates=new Map(land.map(c=>[c.type,c.evapotranspiration]));
    assert(rates.get('湿地')>rates.get('阔叶林')&&rates.get('阔叶林')>rates.get('草原'));
    assert(d.some(c=>c.marineInfluence<-.18));
    assert(d.every(c=>c.climate.startsWith('BW')));
    const lakeById=new Map();
    for(const c of cells)if(c.lake){
     let g=lakeById.get(c.featureId);
     if(!g){g={cells:[],outlet:null,endorheic:c.endorheic};lakeById.set(c.featureId,g)}
     g.cells.push(c);
     assert.equal(c.endorheic,g.endorheic);
    }
    for(const c of land)if(c.lakeSources)for(const src of c.lakeSources)lakeById.get(src.featureId).outlet=c;
    for(const g of lakeById.values()){
     lakeTotal++;
     if(!g.endorheic){
      lakeOutflow++;
      let cur=g.outlet,steps=0;
      while(cur&&steps++<land.length){
       if(cur.ocean){lakeOcean++;break}
       if(cur.lake){const next=lakeById.get(cur.featureId);if(next.endorheic||!next.outlet)break;cur=next.outlet}
       else{if(!cur.river)break;cur=cur.down}
      }
      assert(steps<land.length,'lake outflow cycle detected');
     }
    }
    dryEnds+=land.filter(c=>c.dryEnd).length;
   }
   assert(land.every(c=>!c.dryEnd||(c.river&&c.down?.height>0&&!c.down.river&&c.down.climate.startsWith('BW'))));
   assert(land.some(c=>c.pass&&c.height<1500));
   assert(land.every(c=>c.down&&Number.isFinite(c.rain)&&c.rain>=0));
   const ratios=[ridges.filter(c=>c.height>0).length/ridges.length,m.length/land.length,
    land.filter(c=>c.relief==='丘陵').length/land.length,m.filter(c=>c.near.every(n=>n?.relief==='山脉')).length/m.length,
    largest(m)/m.length,d.length/land.length,land.filter(c=>c.type==='旱草原').length/land.length,
    center.filter(c=>c.type==='荒漠').length/center.length,largest(d)/land.length];
   ratios.forEach((v,i)=>{assert(Number.isFinite(v));sums[i]=(sums[i]||0)+v*25});
  }
 if(rain===1){
  assert(lakeTotal>0&&lakeOutflow/lakeTotal>.75&&lakeOcean/lakeTotal>.65,`lake drainage too low: ${lakeOutflow}/${lakeTotal} outflow, ${lakeOcean}/${lakeTotal} ocean`);
  assert(dryEnds>0,`expected desert river dry-ups on ${w}x${h}`);
 }
 console.log(rain,w,...sums.map(v=>v.toFixed(1)));
}
}

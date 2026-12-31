// node tests/terrain.cjs [rain ...] — percentages averaged by world, not by cell.
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../geography.js'),'utf8');
const {geography,terrainStream}=Function(src+';return {geography,terrainStream}')();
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
  const sums=[];
  for(const seed of ['A7K2M9Q4','Z9V8F2A7','C7M8Y6R9','G5L7W9T2']){
   let s=2166136261;for(const ch of seed)s=Math.imul(s^ch.codePointAt(0),16777619);
   const cells=geography(w,h,terrainStream(s),{rain}),land=cells.filter(c=>c.height>0);
   const ridges=cells.filter(c=>c.ridge),m=land.filter(c=>c.relief==='山脉'),d=land.filter(c=>c.type==='荒漠');
   const center=land.filter(c=>Math.abs(c.q/w-.5)<.25&&c.lat<.5);
   assert(land.some(c=>c.pass&&c.height<1500));
   assert(land.every(c=>c.down&&Number.isFinite(c.rain)&&c.rain>=0));
   const ratios=[ridges.filter(c=>c.height>0).length/ridges.length,m.length/land.length,
    land.filter(c=>c.relief==='丘陵').length/land.length,m.filter(c=>c.near.every(n=>n?.relief==='山脉')).length/m.length,
    largest(m)/m.length,d.length/land.length,land.filter(c=>c.type==='旱草原').length/land.length,
    center.filter(c=>c.type==='荒漠').length/center.length,largest(d)/land.length];
   ratios.forEach((v,i)=>{assert(Number.isFinite(v));sums[i]=(sums[i]||0)+v*25});
  }
  console.log(rain,w,...sums.map(v=>v.toFixed(1)));
 }
}

const assert=require('node:assert/strict');
const {rules,endings,candidates}=require('../placeLexicon.js');
const tags=[...new Set(rules.flatMap(r=>r.where.split(' ')).concat('湖岸'))];
const names=(...args)=>candidates(...args).map(c=>c.name);
const unique=new Set();
for(const kind of Object.keys(endings)){
 const pool=names(kind,tags);
 assert(pool.length&&new Set(pool).size===pool.length);
 for(const n of pool){
  assert(!/(.)\1|林场$|山口$|海角$|林地$|河湾$|高地$/.test(n),n);
  if(kind==='村庄')assert(!/[庄屯]$/.test(n),n);
  if(kind==='山系')assert(n.endsWith('山脉'));
  else if(kind==='河流')assert(n.endsWith('河'));
  else assert(n.length===2||n.length===3,n);
  unique.add(n);
 }
 for(const tag of [[],['荒地'],['草原'],['山地']])assert(!names(kind,tag).some(n=>/[港湾渡桥]$/.test(n)));
 console.log(kind,pool.length);
}
for(const [kind,ends] of [['城堡','堡角塔望城垒厅'],['城市','垒厅']]){
 const pool=names(kind,tags);
 for(const end of ends)assert(pool.some(n=>n.endsWith(end)),end);
 if(kind==='城堡')assert(pool.every(n=>ends.includes(n.at(-1))));
}
assert(names('村庄',['河岸']).includes('鹿饮村'));
assert(!names('村庄',['河岸']).includes('临湖庄'));
assert(names('村庄',['湖岸']).includes('临湖村'));
assert(!names('村庄',tags,{迁渡:true,建立者:'赫斯顿',家族:'赫斯',领主:'赫斯'}).some(n=>/[庄屯]$/.test(n)));
assert(names('城市',[]).includes('蜂巢城'));
assert(names('城市',['林缘']).includes('羊角城'));
assert(names('城市',['山地']).includes('断岩城'));
assert(names('城堡',['海岸']).includes('望海塔'));
assert(!names('城市',['海岸']).includes('王临港'));
assert(names('城市',['海岸'],{国王登陆:true}).includes('王临港'));
assert(names('城堡',[],{建立者:'赫斯顿'}).includes('赫斯顿堡'));
console.log('rules',rules.length,'unique',unique.size,'color', [...unique].filter(n=>/^[白黑红赤黄青蓝绿紫灰苍玄金银碧]/.test(n)).length);

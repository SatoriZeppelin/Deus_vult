function shuffled(items,random){
 const result=Array.from(items);
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}

function generateCultures(sites,random,limit){
 const count=Math.min(limit,sites.length,Math.max(3,Math.round(Math.sqrt(sites.length)*(.32+random()*.18))));
 const starts='艾奥贝布凯科洛莱兰莫诺罗塞索泰维沃温雷赫格哈霍瓦达德卡梅里米韦伊安阿西巴克弗托希斯萨欧塔';
 const tails='恩 尔 斯 克 顿 里 文 森 兰 德 林 伦 特 蒙 瑞 安 纳 亚 维 温 洛 宁 迪 伦德 里斯 兰德 雷恩 利安 维尔 罗斯 斯特 瑞克 尔顿 特林'.split(' ');
 const seasons=['开春','仲夏','秋收','冬至','新年','满月'];
 const rites=shuffled(seasons.flatMap(s=>['点灯','赛舟','集市','围猎','比武','祭祖','共宴','守夜'].map(r=>s+r)),random);
 const initials=shuffled(starts,random);
 return shuffled(sites,random).slice(0,count).map((origin,i)=>{
  const ending=shuffled(tails,random).slice(0,12);
  const name=initials[i]+ending.find(e=>!e.startsWith(initials[i]));
  const onset=shuffled(starts,random).slice(0,18);
  const families=shuffled(onset.flatMap(a=>ending.filter(b=>!b.startsWith(a)&&a+b!==name).map(b=>a+b)),random);
  return {origin,name,custom:rites[i],families};
 });
}

function settleRealms(sites,random,cultures){
 const titles=new Set(),spokenTitles=new Set();
 function realmName(seat,form){
  const options=cultures[seat.culture].families.map(n=>[n,n]);
  if(random()<.6)options.unshift([seat.meaning,seat.phonetic]);
  const [root,spoken]=options.find(([a,b])=>!titles.has(a)&&!spokenTitles.has(b));
  titles.add(root);spokenTitles.add(spoken);
  return {name:root+form,meaning:root+form,phonetic:spoken+form};
 }
 const colors=['#de6162','#48bda7','#aa8ae8','#ec9356','#629beb','#cf75a8','#99b855','#66cadc','#bd7654','#8088cf','#74b68b','#c08acf'];
 const cities=sites.filter(c=>c.rank===0).sort((a,b)=>b.population-a.population);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const realms=[],count=Math.min(cities.length,12,Math.max(2,Math.round(Math.sqrt(cities.length)*1.2)));
 // Disperse seats of power independently of the cultural origins.
 while(realms.length<count){
  let seat,score=-1;
  for(const c of cities){
   if(c.capital)continue;
   const value=realms.length?Math.min(...realms.map(r=>distance(c,r.seats[0])))*(.7+c.population/100000):c.population;
   if(value>score){seat=c;score=value}
  }
  const i=realms.length,shared=i%3===1&&cities.length>count;
  const realm={...realmName(seat,shared?'邦联':i%2?'公国':'王国'),color:colors[i],seats:[seat],shared};
  seat.capital=true;seat.realm=realm;realms.push(realm);
 }
 for(const r of realms.filter(r=>r.shared)){
  const other=cities.filter(c=>!c.capital).sort((a,b)=>distance(a,r.seats[0])-distance(b,r.seats[0]))[0];
  if(!other){r.shared=false;Object.assign(r,realmName(r.seats[0],'公国'));continue}
  other.capital=true;other.realm=r;r.seats.push(other);
 }
 // Towns and villages swear to a nearby city. Overseas holdings are possible.
 function pledge(c,centers){
  let best=Infinity;
  for(const s of centers){
   const cost=distance(c,s)*(s.culture===c.culture?.82:1)*(s.population>30000?.88:1);
   if(cost<best){best=cost;c.realm=s.realm}
  }
 }
 const seats=realms.flatMap(r=>r.seats);
 for(const c of cities)if(!c.capital)pledge(c,seats);
 for(const c of sites)if(!c.realm)pledge(c,cities);
 // Bounded multi-source expansion. Travel cost rises in mountains, falls on roads.
 const buckets=Array.from({length:21},()=>[]);
 for(const c of sites){c.cost=c.capital?0:[3,8,13][c.rank];buckets[c.cost].push(c)}
 buckets.forEach((queue,cost)=>{
  for(const c of queue){
   if(c.cost!==cost)continue;
   for(const n of c.near){
    if(!n||n.height<=0||n.name)continue;
    const next=cost+(n.road?1:2)+(n.relief==='山脉'?5:n.relief==='丘陵'?1:0)+(n.type==='冰原'?4:0);
    if(next>=buckets.length||next>=(n.cost??Infinity))continue;
    n.realm=c.realm;n.cost=next;buckets[next].push(n);
   }
  }
 });
 return realms;
}

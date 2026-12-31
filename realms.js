function shuffled(items,random){
 const result=Array.from(items);
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}

function scoreCells(cells,land){
 const habitability={冰原:0,苔原:9,针叶林:22,阔叶林:36,草原:40,旱草原:25,荒漠:8,雨林:23,湿地:17};
 for(const c of land){
  const river=c.river?9+5*Math.log2(1+(c.flux+c.confluence)/15):c.water?7:0;
  const harbor=c.harbor===1?14:c.harbor?6:0;
  const relief=c.height/120+(c.relief==='山脉'?20:c.relief==='丘陵'?4:0);
  const score=habitability[c.type]+.25*c.fertility+15-.95*Math.abs(c.temp-16)+river+harbor-relief;
  c.suitability=c.type==='冰原'?0:Math.max(0,Math.min(100,Math.round(score)));
  c.ruralPop=Math.round(c.suitability**2*.046*(.8+.4*c.shade));
 }
}

function placeSettlements(cells,land,random){
 const sites=[],candidates=land.filter(c=>c.suitability>8&&c.relief!=='山脉');
 for(const c of candidates)c.score=c.suitability*(.64+.45*random());
 candidates.sort((a,b)=>b.score-a.score);
 const nearby=new Map(),stride=cells.length;
 function crowded(c,spacing){
  const key=Math.floor(c.y/17)*stride+Math.floor(c.x/17);
  for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
   const bucket=nearby.get(key+row*stride+col);
   if(bucket)for(const s of bucket)if((s.x-c.x)**2+(s.y-c.y)**2<spacing*spacing)return true;
  }
  if(!nearby.has(key))nearby.set(key,[]);
  nearby.get(key).push(c);
  return false;
 }
 for(const [rank,spacing] of [17,8,4].entries()){
  const target=Math.round(rank?candidates.length/(rank===1?75:17):cells.length/448);
  let count=0;
  for(const c of candidates){
   if(count>=target)break;
   if(crowded(c,spacing))continue;
   c.rank=rank;c.port=c.haven!==null;
   c.population=[9000,1300,80][rank]+Math.floor(random()*[41000,6500,870][rank]*c.suitability/90);
   c.trade=c.port?'海贸':c.river?'河运':c.water?'渔业':c.relief==='丘陵'?'采矿':c.type.endsWith('林')?'林业':({荒漠:'商贸',苔原:'狩猎',旱草原:'放牧'}[c.type]||'农耕');
   sites.push(c);count++;
  }
 }
 return sites;
}

function ecology(c){
 if(c.river)return '河谷';
 if(c.harbor)return '航海';
 if(c.height>750)return '山地';
 if(c.type==='旱草原'||c.type==='荒漠'||c.type==='草原'&&c.fertility<65)return '游牧';
 if(c.type.endsWith('林'))return '林地';
 return c.fertility>55?'农耕':'泛生';
}

function generateCultures(sites,random,limit=12){
 const count=Math.min(limit,sites.length,Math.max(3,Math.round(Math.sqrt(sites.length)*(.32+random()*.18))));
 const seasons=['开春','仲夏','秋收','冬至','新年','满月'];
 const rites=shuffled(seasons.flatMap(s=>['点灯','赛舟','集市','围猎','比武','祭祖','共宴','守夜'].map(r=>s+r)),random);
 const cultures=[],pool=shuffled(sites,random),gap=new Float64Array(pool.length).fill(1);
 const represented=new Set();
 while(cultures.length<count){
  let best=-1,origin;
  for(let i=0;i<pool.length;i++){
   const c=pool[i],score=gap[i]*(30+c.suitability)*(represented.has(ecology(c))?1:1.8);
   if(score>best){best=score;origin=c}
  }
  const archetype=ecology(origin);
  cultures.push({origin,archetype,custom:rites[cultures.length]});represented.add(archetype);
  for(let i=0;i<pool.length;i++){
   const distance=(pool[i].x-origin.x)**2+(pool[i].y-origin.y)**2;
   gap[i]=cultures.length===1?distance:Math.min(gap[i],distance);
  }
 }
 return cultures;
}

// Competing fronts share a cost field. Water carries influence but never owns territory.
function spreadInfluence(cells,sources,travel,limit=Infinity){
 const heap=new CellHeap(cells.length),owner=new Int32Array(cells.length).fill(-1);
 for(const [c,i] of sources){heap.offer(c.id,0);owner[c.id]=i}
 while(heap.length){
  const id=heap.pop(),c=cells[id],i=owner[id],cost=heap.cost[id];
  for(const n of c.near){
   if(!n||heap.cost[n.id]<=cost)continue;
   const next=cost+travel(c,n,i);
   if(next<=limit&&heap.offer(n.id,next))owner[n.id]=i;
  }
 }
 return owner;
}

function expandCultures(cells,cultures){
 const owner=spreadInfluence(cells,cultures.map((k,i)=>[k.origin,i]),(c,n,i)=>{
  const k=cultures[i],kind=k.archetype;
  if(n.ocean)return (n.shallow?2.5:7)*(kind==='航海'?.45:kind==='游牧'?2:1);
  if(n.lake)return 3;
  const height=kind==='山地'?.2:n.relief==='山脉'?4:n.relief==='丘陵'?1:0;
  const native=n.type===k.origin.type?.78:1.18;
  return (native+height+(n.type!==c.type?.32:0))*(ecology(n)===kind?.62:1);
 });
 for(const c of cells)if(c.height>0&&(!c.cultureMix||!c.cultureMix.length)){c.culture=owner[c.id];c.cultureMix=[{id:c.culture,weight:1}]}
}
function expandRealms(cells,realms){
 const sources=realms.flatMap((r,i)=>r.seats.map(c=>[c,i]));
 const owner=spreadInfluence(cells,sources,(c,n,i)=>{
  if(n.ocean)return n.shipping?1.3:n.shallow?4:10;
  if(n.lake)return 6;
  const rugged=n.relief==='山脉'?5:n.relief==='丘陵'?1:0;
  const river=n.river&&!c.river?Math.min(4,Math.sqrt(n.flux/20)):0;
  const foreign=n.culture!==realms[i].seats[0].culture?.55:0;
  return (1+rugged+river+foreign+(n.suitability?0:2))*(n.road?.52:1);
 },Math.sqrt(cells.length)*.36);
 for(const c of cells)if(c.height>0)c.realm=realms[owner[c.id]];
}

function normalizeRealms(cells){
 for(const c of cells){
  if(c.height<=0||c.capital)continue;
  let allies=0,other=0;
  for(const n of c.near)if(n?.height>0){
   if(n.realm===c.realm)allies++;
   else if(n.realm)other++;
  }
  if(allies>1||other<2)continue;
  for(const n of c.near)if(n?.realm&&n.realm!==c.realm){
   let votes=0;
   for(const p of c.near)if(p?.realm===n.realm)votes++;
   if(votes>other/2&&votes>=allies+2){c.realm=n.realm;break}
  }
 }
}


function settleRealms(sites,cells){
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
  const realm={form:shared?'邦联':i%2?'公国':'王国',color:colors[i],seats:[seat],shared};
  seat.capital=true;seat.realm=realm;realms.push(realm);
 }
 for(const r of realms.filter(r=>r.shared)){
  const other=cities.filter(c=>!c.capital).sort((a,b)=>distance(a,r.seats[0])-distance(b,r.seats[0]))[0];
  if(!other){r.shared=false;r.form='公国';continue}
  other.capital=true;other.realm=r;r.seats.push(other);
 }
 expandRealms(cells,realms);
 normalizeRealms(cells);
 return realms;
}

// Grow a shortest-path forest from all terminals. Each meeting of fronts
// supplies a candidate link. Kruskal selects a network per connected feature.
function connectSites(starts,cells,sea){
 const paths=[];
 if(starts.length<2)return paths;
 const size=cells.length,heap=new CellHeap(size),owner=new Int32Array(size).fill(-1);
 const prev=new Int32Array(size).fill(-1),links=[];
 starts.forEach((c,i)=>{owner[c.id]=i;heap.offer(c.id,0)});
 while(heap.length){
  const id=heap.pop(),c=cells[id],cost=heap.cost[id];
  for(const n of c.near){
   if(!n)continue;
   if(sea){
    if(c.port?n.id!==c.haven:!n.ocean&&!(n.port&&n.haven===id))continue;
   }else if(n.height<=0)continue;
   const j=n.id;
   const step=sea?(n.port||c.port?1:c.shallow&&n.shallow?1:2.8):
    (1+Math.abs(n.height-c.height)/460+(n.river||c.river?1:0)+
     (n.type==='湿地'||c.type==='湿地'?1:0)+(n.relief==='山脉'||c.relief==='山脉'?3:0))*(n.road&&c.road?.35:1);
   if(heap.offer(j,cost+step)){
    owner[j]=owner[id];prev[j]=id;
   }else if(heap.pos[j]===-1&&owner[j]!==owner[id]){
    links.push({a:id,b:j,cost:cost+step+heap.cost[j]});
   }
  }
 }
 links.sort((a,b)=>a.cost-b.cost);
 const parent=Int32Array.from(starts,(_,i)=>i);
 function root(i){
  while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}
  return i;
 }
 for(const {a,b} of links){
  const x=root(owner[a]),y=root(owner[b]);
  if(x===y)continue;
  parent[x]=y;
  const path=[];
  for(let i=a;i>=0;i=prev[i])path.push(cells[i]);
  path.reverse();
  for(let i=b;i>=0;i=prev[i])path.push(cells[i]);
  for(const c of path){
   if(!sea)c.road=true;
   else if(c.ocean)c.shipping=true;
  }
  paths.push(path);
 }
 return paths;
}

function layRoutes(sites,cells){
 const roads=[],used=new Set();
 // Build trunk roads first so local paths can reuse them.
 for(const group of [sites.filter(c=>c.rank===0),sites]){
  for(const path of connectSites(group,cells,false)){
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],key=Math.min(a.id,b.id)*cells.length+Math.max(a.id,b.id);
    if(!used.has(key)){used.add(key);roads.push([a,b])}
   }
  }
 }
 const seaRoutes=connectSites(sites.filter(c=>c.port),cells,true);
 return {roads,seaRoutes};
}

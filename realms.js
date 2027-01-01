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
  const target=Math.max(1,Math.round((rank?candidates.length/(rank===1?75:17):cells.length/448)*[.72,.78,.72][rank]));
  let count=0;
  for(const c of candidates){
   if(count>=target)break;
   if(crowded(c,spacing))continue;
   c.rank=rank;c.port=rank<2&&c.haven!=null&&cells[c.haven]?.ocean;
   c.population=[9000,1300,80][rank]+Math.floor(random()*[41000,6500,870][rank]*c.suitability/90);
   c.trade=c.port?'海贸':c.river?'河运':c.water||c.harbor?'渔业':c.relief==='丘陵'?'采矿':c.type.endsWith('林')?'林业':({荒漠:'商贸',苔原:'狩猎',旱草原:'放牧'}[c.type]||'农耕');
   sites.push(c);count++;
  }
 }
 return sites;
}

function placeCastles(sites,random){
 const castles=[],candidates=[],villages=sites.filter(c=>c.rank===2);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 for(const c of villages){
  let cluster=0,market=24;
  for(const p of sites){
   if(p===c||p.featureId!==c.featureId)continue;
   const d=distance(c,p);
   if(p.rank<2)market=Math.min(market,d);
   else if(d<14)cluster+=1-d/20;
  }
  if(market<8||cluster<.9)continue;
  candidates.push({c,score:cluster*4+market+(c.relief==='丘陵'?3:0)+(c.river?2:0)+random()*3});
 }
 for(const {c} of candidates.sort((a,b)=>b.score-a.score)){
  if(castles.length>=Math.ceil(villages.length/22))break;
  if(castles.some(p=>distance(c,p)<26))continue;
  c.rank=1;c.castle=true;c.population=2200+Math.floor(random()*4200);
  castles.push(c);
 }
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
function spreadInfluence(cells,sources,travel,limit=Infinity,settlements=[]){
 const prev=settlements.length?new Int32Array(cells.length).fill(-1):null;
 const heap=new CellHeap(cells.length),owner=new Int32Array(cells.length).fill(-1);
 for(const [c,i] of sources){heap.offer(c.id,0);owner[c.id]=i}
 while(heap.length){
  const id=heap.pop(),c=cells[id],i=owner[id],cost=heap.cost[id];
  for(const n of c.near){
   if(!n||heap.cost[n.id]<=cost)continue;
   const next=cost+travel(c,n,i);
   if((prev||next<=limit)&&heap.offer(n.id,next)){
    owner[n.id]=i;
    if(prev)prev[n.id]=id;
   }
  }
 }
 // Beyond ordinary reach, keep only the paths to inhabited settlements.
 if(prev){
  const claimed=new Uint8Array(cells.length);
  for(const site of settlements){
   for(let id=site.id;id>=0&&heap.cost[id]>limit&&!claimed[id];id=prev[id])claimed[id]=1;
  }
  for(let id=0;id<owner.length;id++)if(heap.cost[id]>limit&&!claimed[id])owner[id]=-1;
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
// Use the same dominant main culture as the culture map, including mixed cells.
function settleRealms(sites,cells,cultures=[],random=terrainStream(cells.length)){
 const realms=[],areas=new Map(),branches=new Array(cells.length);
 const main=c=>branches[c.id]?.main??c.culture;
 for(const c of cells)if(c.height>0){
  c.capital=false;c.realm=undefined;
  branches[c.id]=cultures.mains?dominantBranch(cultures,c.cultureMix):cultures[c.culture];
  const id=main(c);
  if(id!=null)areas.set(id,(areas.get(id)||0)+1);
 }
 const centers=sites.filter(c=>c.rank<2&&c.population&&main(c)!=null)
  .sort((a,b)=>a.rank-b.rank||b.population-a.population);
 if(!centers.length)return realms;
 // Broad, continuous regions of consolidation and fragmentation anchored at settlements.
 const pole=centers[Math.floor(random()*centers.length)];
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const far=centers.reduce((a,b)=>dist(pole,a)>dist(pole,b)?a:b);
 const span=dist(pole,far)||1;
 const regions=[pole,far];
 while(regions.length<6){
  const gap=c=>Math.min(...regions.map(p=>dist(c,p)));
  const next=centers.reduce((a,b)=>gap(a)>gap(b)?a:b);
  if(gap(next)<span*.23)break;
  regions.push(next);
 }
 function consolidation(c){
  let sum=0,total=0;
  regions.forEach((p,i)=>{
   const w=1/(.018+(dist(c,p)/span)**2)**2;
   sum+=i%2?-w:w;total+=w;
  });
  return sum/total;
 }
 const byCulture=new Map();
 for(const seat of centers){
  const core=main(seat),local=byCulture.get(core)||[];
  const cohesion=branches[seat.id]?.cohesion??.5;
  const power=consolidation(seat);
  const spacing=seat.castle?15*(1+.4*power):(seat.rank?36:23)*(1+cohesion*.55)*(seat.road?1:.8)*(1+.55*power);
  if(local.some(r=>{
   const a=r.seats[0];
   if(a.featureId!==seat.featureId)return false;
   const distance=Math.hypot(a.x-seat.x,a.y-seat.y)+Math.abs(a.height-seat.height)/90;
   return distance<spacing*(branches[a.id]===branches[seat.id]?1:.72);
  }))continue;
  // Small outlying towns can remain dependent even across a cultural border.
  const autonomy=seat.castle ? .78-.2*power : (seat.port ? .55 : .32)*(1-.75*power);
  if(seat.rank&&realms.length&&random()>autonomy)continue;
  const i=realms.length,color=`hsl(${(i*137.508)%360} ${48+i%4*5}% ${53+i%3*7}%)`;
  const reach=seat.castle?12+random()*4:(seat.rank?10:22)*(1+random()*.65)*(1+.48*power);
  const r={core,seats:[seat],color,shared:false,reach,imperial:false};
  seat.capital=true;realms.push(r);local.push(r);byCulture.set(core,local);
 }
 function expand(){
  const owner=spreadInfluence(cells,realms.map((r,i)=>[r.seats[0],i]),(c,n,i)=>{
   const r=realms[i],scale=1/(r.reach*(r.imperial?1.6:1));
   if(n.ocean)return scale*(n.shipping===2?1.15:n.shipping?1.6:n.shallow?4:10);
   if(n.lake)return 6*scale;
   const seat=r.seats[0],home=branches[seat.id],branch=branches[n.id];
   const relief=n.relief==='山脉'?5:n.relief==='丘陵'?1:0;
   const terrain=(1+relief+(n.suitability?0:2))*(n.pass ? .55 : 1);
   const river=n.river&&!c.river?Math.min(4,Math.sqrt(n.flux/20)):0;
   let barrier=0;
   if(main(n)!=null&&main(n)!==r.core){
    const related=home?.group!=null&&home.group===branch?.group;
    barrier=r.imperial?.6:related?6:10;
   }else if(branch!==home)barrier=.45;
   return scale*((terrain+river)*(n.road?.55:1)+barrier);
  },1,sites);
  for(const r of realms){r.area=0;r.cities=0;r.towns=0;r.castles=0;r.villages=0;r.holdings=new Map()}
  for(const c of cells)if(c.height>0){
   const r=c.realm=realms[owner[c.id]];
   if(!r)continue;
   r.area++;
   if(c.population&&c.rank===0)r.cities++;
   if(c.population&&c.rank===1)r[c.castle?'castles':'towns']++;
   if(c.population&&c.rank===2)r.villages++;
   const id=main(c);
   if(id!=null)r.holdings.set(id,(r.holdings.get(id)||0)+1);
  }
 }
 expand();
 const land=cells.reduce((sum,c)=>sum+Number(c.height>0),0);
 // Rank actual holdings before granting the winning capital imperial reach.
 const strength=r=>(r.area+80*r.cities+12*r.towns)*(cultures.mains?.[r.core]?.strong?1.2:1);
 const cities=realms.filter(r=>r.seats[0].rank===0);
 const crown=(cities.length?cities:realms).reduce((a,b)=>strength(a)>=strength(b)?a:b);
 crown.imperial=true;
 expand();
 // A castle without a rural domain remains a settlement, not a sovereign seat.
 const dependent=realms.filter(r=>r!==crown&&r.seats[0].castle&&!r.villages);
 for(const r of dependent){
  r.seats[0].capital=false;
  realms.splice(realms.indexOf(r),1);
 }
 if(dependent.length)expand();
 assignRealmForms(realms,land,branches,random);
 for(const r of realms){
  r.cultureShares=new Map([...r.holdings].map(([id,count])=>[id,count/areas.get(id)]));
  if(r.form!=='联合王国')continue;
  const second=centers.find(c=>c.realm===r&&!c.capital&&c.rank===0);
  second.capital=true;r.seats.push(second);r.shared=true;
 }
 return realms;
}

function assignRealmForms(realms,land,branches,random){
 for(const r of realms){
  const seat=r.seats[0],culture=branches[seat.id]?.archetype??ecology(seat);
  const share=r.area/Math.min(land,12000),nomad=culture==='游牧';
  const tier=r.tier=r.imperial?'帝国':share>=.04?'王国':share>=.03?'大公国':
   share>=.01?'公国':share>=.005?'侯国':share>=.002?'伯国':'领地';
  const weights={[tier]:55};
  if(!r.imperial){
   const small=share<.01,regional=share<.04;
   if(regional){
    if(!small)weights.选帝侯国=3;
    if(r.towns+r.cities>=2)Object.assign(weights,{联盟:6,邦联:3});
    if(nomad||culture==='林地'||culture==='山地')Object.assign(weights,{氏族领:6,部落:4});
   }
   if(nomad)weights.汗国=22;
   if(r.cities>=2&&!regional)weights.联合王国=10;
   // A republic is a local city-state, never a territorial great power.
   if(small&&seat.rank===0&&r.cities===1&&r.towns<=2&&r.area<=120&&r.holdings.size===1){
    weights.共和国=seat.port||seat.river?55:12;
    if(!r.towns){weights.城邦=14;if(seat.port)weights.自由市=18}
   }
  }
  let roll=random()*Object.values(weights).reduce((sum,w)=>sum+w,0);
  for(const [form,w] of Object.entries(weights))if((roll-=w)<0){r.form=form;break}
 }
}

// Grow a shortest-path forest from all terminals. Each meeting of fronts
// supplies a candidate link. Kruskal selects a network per connected feature.
function connectSites(starts,cells,kind,mode='local'){
 const passable=c=>c.height>0&&(kind===2||c.riverGrade<2||(c.rank<2&&c.population>0));
 starts=starts.filter(passable);
 const paths=[];
 if(starts.length<2)return paths;
 const size=cells.length,heap=new CellHeap(size),owner=new Int32Array(size).fill(-1);
 const prev=new Int32Array(size).fill(-1),links=[];
 starts.forEach((c,i)=>{owner[c.id]=i;heap.offer(c.id,0)});
 while(heap.length){
  const id=heap.pop(),c=cells[id],cost=heap.cost[id];
  for(const n of c.near){
   if(!n||!passable(n))continue;
   const j=n.id,crossing=Math.max(c.riverGrade,n.riverGrade);
   const bridge=crossing>=2?((c.rank<2&&c.population||n.rank<2&&n.population)?1:crossing*3):crossing;
   const border=c.realm!==n.realm;
   if(border&&mode!=='trade')continue;
   const pass=(c.pass||n.pass)?.5:0;
   const step=(1+Math.abs(n.height-c.height)/460+bridge-pass+
    (n.type==='湿地'||c.type==='湿地'?1:0)+(n.relief==='山脉'||c.relief==='山脉'?3:0))*(n.road&&c.road ? .35 : 1);
   if(border){
    if(heap.pos[j]===-1&&owner[j]>=0&&cost+step+heap.cost[j]<=22)links.push({a:id,b:j,cost:cost+step+heap.cost[j]});
   }else if(heap.offer(j,cost+step)){
    owner[j]=owner[id];prev[j]=id;
   }else if(mode!=='trade'&&heap.pos[j]===-1&&owner[j]!==owner[id]){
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
 const used=new Set();
 for(const {a,b} of links){
  const x=root(owner[a]),y=root(owner[b]);
  if(x===y)continue;
  if(mode==='trade'){
   const left=cells[a].realm,right=cells[b].realm;
   if(used.has(left)||used.has(right))continue;
   used.add(left);used.add(right);
  }
  parent[x]=y;
  const path=[];
  for(let i=a;i>=0;i=prev[i])path.push(cells[i]);
  path.reverse();
  for(let i=b;i>=0;i=prev[i])path.push(cells[i]);
  paths.push(path);
 }
 return paths;
}

// Build hierarchical maritime lanes: trunk routes link major city ports (plus
// each maritime landmass's leading port) with offshore routing and selective
// cross-sea loops; branch routes connect town ports into the nearest trunk or port.
function buildSeaRoutes(ports,cells){
 const routes=[];
 if(ports.length<2)return routes;
 const size=cells.length;
 const isPort=new Uint8Array(size);
 for(const p of ports)isPort[p.id]=1;
 // Select trunk ports: all coastal cities plus the top town port on any landmass without one.
 const trunkSet=new Set(ports.filter(p=>p.rank===0));
 const byFeature=new Map();
 for(const p of ports){
  const best=byFeature.get(p.featureId);
  if(!best||p.rank<best.rank||p.rank===best.rank&&(p.population||0)>(best.population||0)){
   byFeature.set(p.featureId,p);
  }
 }
 for(const p of byFeature.values())trunkSet.add(p);
 const trunks=trunkSet.size>=2?[...trunkSet]:ports.slice();
 const trunkIds=new Set(trunks.map(p=>p.id));
 const stepCost=(c,n,trunk)=>{
  if(isPort[c.id]||isPort[n.id])return 1;
 const reuse=n.shipping===2?(trunk?.62:.55):n.shipping?.82:1;
 if(trunk){
  const d=n.coastDist;
  const base=d===-1?1.85:d===-2?1.08:d===-3?.96:n.shallow?1.0:1.22;
  return base*reuse;
 }
 return (n.coastDist===-1?1.35:n.shallow?1.0:1.55)*reuse;
};
 const trace=(prev,a,b)=>{
  const path=[];
  for(let i=a;i>=0;i=prev[i])path.push(cells[i]);
  path.reverse();
  for(let i=b;i>=0;i=prev[i])path.push(cells[i]);
  return path;
 };
 const mark=(path,kind)=>{
  path.kind=kind;
  const level=kind==='trunk'?2:1;
  for(const c of path)if(c.ocean)c.shipping=Math.max(c.shipping||0,level);
  routes.push(path);
 };
 const edgeKey=(a,b)=>a.id<b.id?`${a.id}:${b.id}`:`${b.id}:${a.id}`;
 const usedPairs=new Set();
 // 1. Trunk sea network: multi-source Voronoi front over trunk ports.
 {
  const heap=new CellHeap(size),owner=new Int32Array(size).fill(-1),prev=new Int32Array(size).fill(-1);
  const bestPair=new Map();
  trunks.forEach((p,i)=>{owner[p.id]=i;heap.offer(p.id,0)});
  while(heap.length){
   const id=heap.pop(),c=cells[id],cost=heap.cost[id],oi=owner[id];
   const portExit=isPort[id]&&trunkIds.has(id);
   for(const n of c.near){
    if(!n)continue;
    const j=n.id;
    if(portExit){if(!n.ocean)continue}
    else if(!n.ocean&&!(trunkIds.has(j)&&n.port))continue;
    const s=stepCost(c,n,true);
    if(heap.offer(j,cost+s)){
     owner[j]=oi;prev[j]=id;
    }else if(heap.pos[j]===-1&&owner[j]!==oi){
     const oj=owner[j],u=Math.min(oi,oj),v=Math.max(oi,oj),key=u*trunks.length+v;
     const total=cost+s+heap.cost[j];
     const cur=bestPair.get(key);
     if(!cur||total<cur.cost)bestPair.set(key,{a:id,b:j,u,v,cost:total});
    }
   }
  }
  const links=[...bestPair.values()].sort((a,b)=>a.cost-b.cost);
  const parent=Int32Array.from(trunks,(_,i)=>i);
  const root=i=>{while(i!==parent[i])i=parent[i]=parent[parent[i]];return i};
  const degree=new Uint16Array(trunks.length);
  const adj=Array.from({length:trunks.length},()=>[]);
  const addTrunk=link=>{
   const pa=trunks[link.u],pb=trunks[link.v],key=edgeKey(pa,pb);
   if(usedPairs.has(key))return false;
   const path=trace(prev,link.a,link.b);
   if(path.length<2||!path[0].port||!path.at(-1).port)return false;
   usedPairs.add(key);
   degree[link.u]++;degree[link.v]++;
   adj[link.u].push({to:link.v,cost:link.cost});
   adj[link.v].push({to:link.u,cost:link.cost});
   mark(path,'trunk');
   return true;
  };
  // First pass: Kruskal MST to connect all reachable trunk ports.
  const extras=[];
  for(const link of links){
   const x=root(link.u),y=root(link.v);
   if(x!==y){parent[x]=y;addTrunk(link)}
   else extras.push(link);
  }
  // Graph distance helper on current trunk graph to accept meaningful shortcut/cross-sea loops.
  const graphDist=(src,dst,limit)=>{
   const dist=new Float64Array(trunks.length).fill(Infinity),vis=new Uint8Array(trunks.length);
   dist[src]=0;
   for(let step=0;step<trunks.length;step++){
    let u=-1,best=Infinity;
    for(let i=0;i<trunks.length;i++)if(!vis[i]&&dist[i]<best){best=dist[i];u=i}
    if(u<0||u===dst||best>limit)break;
    vis[u]=1;
    for(const e of adj[u])if(best+e.cost<dist[e.to])dist[e.to]=best+e.cost;
   }
   return dist[dst];
  };
  // Second pass: add selective cross-sea and coastal shortcut trunk loops.
  const maxLoops=Math.max(4,Math.round(trunks.length*.45));
  let addedLoops=0;
  for(const link of extras){
   if(addedLoops>=maxLoops)break;
   const pa=trunks[link.u],pb=trunks[link.v];
   const cross=pa.featureId!==pb.featureId;
   const maxDeg=cross?4:3;
   if(degree[link.u]>=maxDeg||degree[link.v]>=maxDeg)continue;
   const detourRatio=cross?1.45:1.95;
   if(graphDist(link.u,link.v,link.cost*detourRatio)<link.cost*detourRatio)continue;
   if(addTrunk(link))addedLoops++;
  }
 }
 // 2. Branch sea routes: connect remaining town ports into the trunk network
 //    via multi-source Voronoi + Kruskal so coastal towns chain cleanly into
 //    nearby ports or merge onto existing trunk lanes without parallel clutter.
 const branches=ports.filter(p=>!trunkIds.has(p.id));
 if(branches.length){
  const heap=new CellHeap(size),owner=new Int32Array(size).fill(-1),prev=new Int32Array(size).fill(-1);
  const bestPair=new Map();
  ports.forEach((p,i)=>{owner[p.id]=i;heap.offer(p.id,0)});
  while(heap.length){
   const id=heap.pop(),c=cells[id],cost=heap.cost[id],oi=owner[id];
   const portExit=isPort[id];
   for(const n of c.near){
    if(!n)continue;
    const j=n.id;
    if(portExit){if(!n.ocean)continue}
    else if(!n.ocean&&!isPort[j])continue;
    const s=stepCost(c,n,false);
    if(heap.offer(j,cost+s)){
     owner[j]=oi;prev[j]=id;
    }else if(heap.pos[j]===-1&&owner[j]!==oi){
     const oj=owner[j],u=Math.min(oi,oj),v=Math.max(oi,oj);
     if(trunkIds.has(ports[u].id)&&trunkIds.has(ports[v].id))continue;
     const key=u*ports.length+v,total=cost+s+heap.cost[j];
     const cur=bestPair.get(key);
     if(!cur||total<cur.cost)bestPair.set(key,{a:id,b:j,u,v,cost:total});
    }
   }
  }
  const links=[...bestPair.values()].sort((a,b)=>a.cost-b.cost);
  const trunkRoot=ports.length;
  const parent=Int32Array.from({length:ports.length+1},(_,i)=>i<ports.length&&trunkIds.has(ports[i].id)?trunkRoot:i);
  const root=i=>{while(i!==parent[i])i=parent[i]=parent[parent[i]];return i};
  for(const link of links){
   const x=root(link.u),y=root(link.v);
   if(x===y)continue;
   const key=edgeKey(ports[link.u],ports[link.v]);
   if(usedPairs.has(key))continue;
   const path=trace(prev,link.a,link.b);
   if(path.length<2||!path[0].port||!path.at(-1).port)continue;
   parent[x]=y;
   usedPairs.add(key);
   mark(path,'branch');
  }
 }
 return routes;
}

function layRoutes(sites,cells){
 const roads=[],parent=Int32Array.from(cells,c=>c.id);
 const root=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};
 for(const c of cells){c.road=false;c.roadKind=0;c.shipping=0}
 const settled=sites.some(c=>c.realm);
 const hubs=sites.filter(c=>c.rank<2&&(!settled||c.realm));
 const major=hubs.filter(c=>c.rank===0||c.capital);
 function pave(paths,kind){
  for(const path of paths){
   if(root(path[0].id)===root(path.at(-1).id))continue;
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],x=root(a.id),y=root(b.id);
    if(x===y)continue;
    parent[x]=y;roads.push([a,b,kind]);a.road=b.road=true;
   }
  }
 }
 pave(connectSites(major,cells,2),2);
 pave(connectSites(hubs,cells,1),1);
 if(settled)pave(connectSites(major,cells,2,'trade'),2);
 // Remove redundant tails where a new path intersects an existing tree twice.
 const degree=new Int32Array(cells.length);
 for(const [a,b] of roads){degree[a.id]++;degree[b.id]++}
 const leaf=c=>degree[c.id]===1&&!(c.rank<2&&c.population);
 let kept=roads,changed;
 do{
  changed=false;
  kept=kept.filter(([a,b])=>{
   if(!leaf(a)&&!leaf(b))return true;
   degree[a.id]--;degree[b.id]--;changed=true;return false;
  });
 }while(changed);
 for(const c of cells)c.road=degree[c.id]>0;
 for(const [a,b,kind] of kept)for(const c of [a,b])c.roadKind=Math.max(c.roadKind,kind);
 const seaRoutes=buildSeaRoutes(sites.filter(c=>c.port),cells);
 return {roads:kept,seaRoutes};
}

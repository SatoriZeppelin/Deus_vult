function markStrongCultures(mains,random){
 const count=Math.floor(random()*Math.min(5,mains.length))+1;
 for(const main of shuffled(mains,random).slice(0,count))main.strong=true;
}

function assimilationCount(v,cohesion,majority,leading,minority){
 const pressure=leading.strong&&leading!==minority?1.8:1;
 return v<5?v:Math.floor(v*(1-cohesion)*(majority>v*3?.22:.045)*pressure);
}

// Population belongs only to leaves. Group and culture IDs refer to separate tables.
function evolveCultures(cells,sites,random,network,powerRandom=random){
 const land=cells.filter(c=>c.height>0),groups=[],mains=[],leaves=[],frames=[],ledger=[];
 const pick=a=>a[Math.floor(random()*a.length)],used=new Set();
 function name(){
  let n;
  do n=pick([... '阿贝兰维萨卡纳罗奥伊斯托雷瓦安莫赫布格塞'])+pick(['尔','格','拉','维','恩','里','多','诺','林','兰','洛','坦','蒙','达','森','伦'])+pick(['','','','斯','亚','安','尔','纳','德']);
  while(used.has(n)||/(.)\1/.test(n));
  used.add(n);return n;
 }
 const customs={航海:['潮祭','合舟捕鱼','春日修船'],河谷:['河灯节','合修堤渠','春汛赛舟'],林地:['秋猎','林间集市','冬日伐木'],山地:['夏季转牧','山谷集会','石垒祭祖'],农耕:['春耕礼','共用粮仓','丰收宴'],游牧:['赛马','换牧节','水源共用'],泛生:['新年共宴','冬至守夜','秋季集市']};
 const target=Math.max(1,Math.round(cells.length/1600+2));
 const groupCount=Math.max(1,Math.round(target/3));
 const hue=random()*360;
 function newMain(group,parents=[],influence=0){
  const id=mains.length,index=group.members.length;
  const shift=18*Math.sin(index*2.4);
  const m={id,group:group.id,name:name(),parents,children:[],strong:false,hue:group.hue+shift+influence,light:[64,76,54,69,59][index%5]};
  m.color=`hsl(${m.hue} 43% ${m.light}%)`;group.members.push(id);mains.push(m);return m;
 }
 let year=0;
 function event(k,type,c,extra={}){k.events.push({year,type,cell:c.id,...extra})}
 function birth(main,c,parents=[],type='发源'){
  const id=leaves.length,kind=ecology(c),inherited=parents.flatMap(i=>leaves[i].customs);
  const k={id,main:main.id,group:main.group,origin:c,core:c,parents,born:year,events:[],alive:true,population:0,
   name:name(),archetype:kind,customs:[...new Set([pick(customs[kind]),...inherited])].slice(0,4),
   color:main.color,detailColor:`hsl(${(groupCount*19+main.children.length*137.508)%360} 54% ${main.children.length%2?63:51}%)`,
   sailing:c.harbor?.76:c.river?.4:.12,cohesion:.25+.65*random()};
  k.meaning=k.phonetic=k.name;main.children.push(id);leaves.push(k);event(k,type,c,{related:parents});return k;
 }
 const sum=m=>{let n=0;for(const v of m.values())n+=v;return n};
 function add(m,id,n){const v=(m.get(id)||0)+n;if(v)m.set(id,v);else m.delete(id)}
 const rank=m=>[...m].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
 function shares(m){const total=sum(m);return rank(m).map(([id,count])=>({id,count,weight:count/total}))}
 const nodes=[],bySite=new Map(),islands=new Set();
 function hub(c){
  const p={id:nodes.length,c,links:[],rural:new Map(),urban:new Map(),capacity:0,contact:0,isolated:0};
  bySite.set(c,p);nodes.push(p);islands.add(c.featureId);return p;
 }
 for(const c of sites)hub(c);
 for(const c of land)if(c.ruralPop&&!islands.has(c.featureId))hub(c);
 const friction=Float32Array.from(cells,()=>.6+random()*.95);
 const cost=(c,n)=>n.height<=0?Infinity:friction[n.id]*(1+Math.abs(n.height-c.height)/300+
  (n.relief==='山脉'?(n.pass?.8:3):0)+(c.type!==n.type?.65:0))*(c.river&&n.river?.42:c.road&&n.road?.55:1);
 const owner=spreadInfluence(cells,nodes.map(p=>[p.c,p.id]),cost);
 const edges=new Map();
 function link(a,b,d,sea=false){
  if(!a||!b||a===b)return;
  const key=[Math.min(a.id,b.id),Math.max(a.id,b.id),sea].join(':');
  if(!edges.has(key)||edges.get(key).d>d)edges.set(key,{a,b,d,sea});
 }
 for(const c of land){
  const a=nodes[owner[c.id]];if(!a)continue;
  c.hub=a.id;a.capacity+=c.ruralPop;
  for(const n of c.near)if(n?.height>0&&owner[n.id]!==a.id){
   const b=nodes[owner[n.id]];if(!b)continue;
   const travel=cost(c,n)*Math.hypot(a.c.x-b.c.x,a.c.y-b.c.y);
   link(a,b,travel*(c.river&&n.river?.38:c.road&&n.road?.6:1));
  }
 }
 for(const path of network.seaRoutes)link(bySite.get(path[0]),bySite.get(path.at(-1)),path.reduce((s,c)=>s+(c.shallow?1:2),0),true);
 for(const {a,b,d,sea} of edges.values()){
  a.links.push({to:b,d,sea});b.links.push({to:a,d,sea});
 }
 // Sample distinct nuclei. Environmental barriers affect reach; unseeded islands
 // remain empty until migrants arrive by sea.
 const candidates=shuffled(nodes,random).sort((a,b)=>Number(b.c.rank===0)-Number(a.c.rank===0));
 const count=Math.min(nodes.length,Math.round(target*(2+random()*3)));
 const seeds=candidates.slice(0,count);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)+(a.featureId===b.featureId?0:18);
 const nearest=(p,list)=>list.reduce((a,b)=>distance(p.c,a.c)<=distance(p.c,b.c)?a:b);
 // Separate regional nuclei first, then attach every settlement to its nearest homeland.
 const founders=[];
 for(const p of seeds)p.gap=Infinity;
 while(founders.length<Math.min(target,Math.ceil(count/2))){
  const p=seeds.reduce((a,b)=>a.gap>=b.gap?a:b);founders.push(p);
  for(const q of seeds)q.gap=Math.min(q.gap,distance(p.c,q.c));
  let g;
  if(groups.length<groupCount){
   g={id:groups.length,name:name(),hue:(hue+137.508*groups.length)%360,members:[]};groups.push(g);
  }else g=groups[nearest(p,founders.slice(0,groups.length)).main.group];
  p.main=newMain(g);
 }
 for(const p of seeds){
  p.main??=nearest(p,founders).main;
  p.leaf=birth(p.main,p.c);
 }
 // Only founding cultures have a conquering homeland. Later splits keep their main.
 markStrongCultures(mains,powerRandom);
 const initial=spreadInfluence(cells,seeds.map(p=>[p.c,p.leaf.id]),cost);
 for(const p of nodes){
  const id=initial[p.c.id];if(id<0)continue;
  add(p.rural,id,Math.ceil(p.capacity*.34));add(p.urban,id,Math.ceil((p.c.population||0)*.15));
 }
 function census(){
  const best=new Float64Array(leaves.length);
  for(const k of leaves)k.population=0;
  for(const p of nodes)for(const m of [p.rural,p.urban])for(const [id,n] of m){
   const k=leaves[id];k.population+=n;
   if(n>best[id]){best[id]=n;k.nextCore=p.c}
  }
  for(const k of leaves)if(k.alive){
   if(!k.population){k.alive=false;k.died=year;event(k,'消亡',k.core);continue}
   if(k.core!==k.nextCore&&k.core.featureId!==k.nextCore.featureId)event(k,'核心转移',k.nextCore);
   k.core=k.nextCore;
  }
 }
 function snapshot(){
  const data=nodes.map(p=>{
   const all=new Map(p.rural);for(const [id,n] of p.urban)add(all,id,n);
   return {rural:shares(p.rural),urban:shares(p.urban),all:shares(all)};
  });
  frames.push({year,data,pop:leaves.map(k=>k.population),customs:leaves.map(k=>k.customs.join('、')),cores:leaves.map(k=>k.core.id)});
 }
 census();snapshot();
 function grow(m,limit){
  const n=sum(m);if(!n)return;
  const rate=.13*(1-n/Math.max(1,limit));
  for(const [id,v] of m)add(m,id,Math.max(-v,Math.round(v*rate)));
 }
 function contact(p,m){
  const sorted=rank(m);if(sorted.length<2){p.contact=0;return}
  const [[a,x],[b,y]]=sorted,A=leaves[a],B=leaves[b];
  const key=[a,b].sort().join(':');p.contact=p.pair===key?p.contact+1:1;p.pair=key;
  if(p.contact>=4&&y>=x*.18&&random()<.09){
   const rite=B.customs.find(t=>!A.customs.includes(t));
   if(rite&&A.customs.length<5){A.customs.push(rite);event(A,'习俗传入',p.c,{related:[b],rite})}
  }
  if(A.main!==B.main&&p.contact>=8&&y>x*.53&&y>45&&random()<.003){
   const main=newMain(groups[A.group],[A.main,B.main],Math.sin((mains[B.main].hue-mains[A.main].hue)*Math.PI/180)*18);
   const child=birth(main,p.c,[a,b],'融合');
   for(const [id,v] of [[a,x],[b,y]]){
    const n=Math.floor(v*.68);add(m,id,-n);add(m,child.id,n);event(leaves[id],'融合分支',p.c,{related:[child.id]});
   }
   p.contact=0;return;
  }
  for(const [id,v] of sorted.slice(1)){
   const n=assimilationCount(v,leaves[id].cohesion,x,mains[A.main],mains[leaves[id].main]);
   add(m,id,-n);add(m,a,n);
  }
 }
 // A campaign follows one frontier for several generations; later campaigns may reverse it.
 let fronts=[];
 function campaigns(){
  if(year%100===20){
   fronts=[];
   const basesByMain=mains.map(()=>[]);
   for(const p of nodes){
    const top=rank(p.rural)[0];if(top&&top[1]>60)basesByMain[leaves[top[0]].main].push(p);
   }
   for(const main of mains){
    if(random()>(main.strong?.95:.42))continue;
    const bases=basesByMain[main.id];
    if(bases.length)fronts.push({main,p:pick(bases),seen:new Set()});
   }
  }
  for(const front of fronts){
   const {p,main,seen}=front;if(seen.has(p.id))continue;
   seen.add(p.id);
   const [id]=rank(p.rural)[0]||[];if(leaves[id]?.main!==main.id)continue;
   const routes=p.links.filter(e=>!seen.has(e.to.id)&&e.to.rural.size&&(!e.sea||e.d<8+leaves[id].sailing*70));
   let best,score=0;
   for(const e of routes){
    const local=rank(e.to.rural)[0][0];
    const s=random()*(leaves[local].main===main.id?.35:1)/(1+e.d/8);
    if(s>score){score=s;best=e}
   }
   if(!best)continue;
   const q=best.to,[local]=rank(q.rural)[0];
   if(leaves[local].main!==main.id){
    const odds=(main.strong?1.15:.85)/(1+best.d/24);
    if(random()>odds)continue;
    const rate=.32+random()*.48;let converted=0;
    for(const m of [q.rural,q.urban])for(const [i,v] of m){
     if(leaves[i].main===main.id)continue;
     const n=Math.floor(v*rate*(m===q.urban?1:.86));
     add(m,i,-n);add(m,id,n);converted+=n;
    }
    if(converted){
     event(leaves[id],'征服扩张',q.c,{source:p.c.id,related:[local],count:converted});
     event(leaves[local],'失地',q.c,{related:[id]});
    }
   }
   front.p=q;
  }
 }
 // Annexation creates a successor identity: earlier snapshots retain the old parentage.
 function consolidate(){
  const powers=mains.filter(m=>m.strong);
  const living=m=>m.children.map(i=>leaves[i]).filter(k=>k.population>0);
  const total=()=>leaves.reduce((n,k)=>n+k.population,0);
  const before=total(),small=before/Math.max(1,leaves.filter(k=>k.population).length);
  for(const main of powers){
   main.beforeConsolidation=living(main).length;
   if(main.beforeConsolidation>=4)continue;
   while(living(main).length<6){
    const own=living(main),centres=own.length?own.map(k=>k.core):[leaves[main.children[0]].origin];
    const gap=c=>Math.min(...centres.map(a=>distance(c,a)));
    let donor,score=Infinity;
    for(const k of leaves){
     if(!k.population||mains[k.main].strong||k.population>small)continue;
     const d=gap(k.core),s=d+12*k.population/small;
     if(d<=36&&s<score){score=s;donor=k}
    }
    let site;
    if(!donor){
     // Isolated homelands can incorporate a local district, not a distant overseas people.
     for(const p of nodes)for(const m of [p.rural,p.urban])for(const [id,v] of m){
      const k=leaves[id];if(v<2||k.population<2)continue;
      const d=gap(p.c),other=mains[k.main];
      const s=d+100/Math.sqrt(v)+(other.strong?(other===main?15:1000):0);
      if(s<score){score=s;donor=k;site=p}
     }
    }
    if(!donor)throw Error('没有足够人口建立地方分支');
    const c=site?.c??donor.core,local=donor.main===main.id;
    const child=birth(main,c,[donor.id],local?'地方分化':'归附');
    let moved=0;
    for(const p of site?[site]:nodes)for(const m of [p.urban,p.rural]){
     const v=m.get(donor.id)||0,n=site?Math.floor(v*.68):v;
     if(n){add(m,donor.id,-n);add(m,child.id,n);moved+=n}
    }
    event(donor,local?'分裂':'被并入',c,{related:[child.id],count:moved});
    if(!site)donor.absorbedBy=child.id;
    census();
   }
  }
  if(total()!==before)throw Error('兼并人口不守恒');
 }
 for(year=20;year<=1200;year+=20){
  const moves=[];let before=0,after=0,migrants=0;
  for(const p of nodes){
   grow(p.rural,p.capacity);grow(p.urban,p.c.population||0);
   before+=sum(p.rural)+sum(p.urban);
   for(const m of [p.rural,p.urban]){
    const urban=m===p.urban;
    for(const [id,v] of m){
     if(v<8)continue;
     const k=leaves[id];
     if(random()<.17){
      const other=urban?p.rural:p.urban;
      if(urban?p.capacity:p.c.population)moves.push([m,other,id,Math.ceil(v*.018)]);
     }
    const strong=mains[k.main].strong;
    if(!p.links.length||random()>(urban?.65:.42)*(strong?1.35:1))continue;
     const {to,d,sea}=pick(p.links);
     if(sea&&(!p.c.harbor||d>6+95*(k.sailing+year/2800)))continue;
     const dest=to.c.population&&(urban||sea||!to.capacity)?to.urban:to.rural;
     const fit=ecology(to.c)===k.archetype?1.35:1;
    const n=Math.floor(v*fit*(sea?.15:.09)*(strong?1.5:1)/(1+d/12));if(!n)continue;
     moves.push([m,dest,id,n]);
     if(sea&&p.c.featureId!==to.c.featureId&&!k.crossed){
      k.crossed=year;event(k,'首次跨海',to.c,{source:p.c.id,count:n});
     }
    }
   }
  }
  // At most two small debits per source and identity, all based on the same census.
  for(const [from,to,id,n] of moves){add(from,id,-n);add(to,id,n);migrants+=n}
  campaigns();
  for(const p of nodes){
   after+=sum(p.rural)+sum(p.urban);
   contact(p,p.rural);contact(p.cityContact??={c:p.c},p.urban);
   const [first]=rank(p.rural);if(!first)continue;
   const [id,n]=first,k=leaves[id];
   p.isolated=k.core.featureId!==p.c.featureId&&p.local===id?p.isolated+1:0;p.local=id;
   if(p.isolated>=14&&n>90&&random()<.018){
    const child=birth(mains[k.main],p.c,[id],'分裂');
    for(const m of [p.rural,p.urban]){const v=Math.floor((m.get(id)||0)*.8);add(m,id,-v);add(m,child.id,v)}
    event(k,'分裂',p.c,{related:[child.id]});p.isolated=0;
   }
  }
  if(before!==after)throw Error('迁徙人口不守恒');ledger.push({year,before,after,migrants});
  if(year%100===0){
   // Absorption requires repeated local contact, never just proximity of origins.
   const totals=new Float64Array(leaves.length),pressure=leaves.map(()=>new Map());
   for(const p of nodes)for(const m of [p.rural,p.urban]){
    const top=rank(m)[0]?.[0];for(const [id,n] of m){totals[id]+=n;if(id!==top)add(pressure[id],top,n)}
   }
   for(const k of leaves){
    const [winner,n]=rank(pressure[k.id])[0]||[];
    if(!n||n<totals[k.id]*.72||totals[winner]<totals[k.id]*2||random()>.55)continue;
    const dominant=leaves[winner];
    for(const p of nodes)for(const m of [p.rural,p.urban])if(m.has(k.id)){add(m,winner,m.get(k.id));m.delete(k.id)}
    dominant.customs=[...new Set([...dominant.customs,...k.customs])].slice(0,6);
    event(dominant,'兼并',k.core,{related:[k.id]});event(k,'被兼并',k.core,{related:[winner]});k.absorbedBy=winner;
   }
   census();
   if(year===1200)consolidate();
   snapshot();
  }
 }
 for(const p of nodes)p.cursor=0;
 for(const p of nodes){
  if(p.c.population)p.c.population=sum(p.urban);
 }
 for(const c of land){
  const p=nodes[c.hub];
  if(p){
   c.start=p.cursor;c.end=p.cursor+=c.ruralPop;c.capacity=p.capacity;
  }
  const current=cultureCell(frames.at(-1),c);
  c.ruralPop=current.ruralCount;c.cultureMix=current.mix;c.culture=current.mix[0]?.id;
 }
 for(const k of leaves)k.custom=k.customs.join('、');
 return Object.assign(leaves,{groups,mains,frames,ledger,initialCount:count});
}

function cultureCell(frame,c){
 const data=frame.data[c.hub];
 if(!data)return {mix:[],urban:[],rural:[],ruralCount:0};
 const urban=c.rank==null?[]:data.urban;
 const total=data.rural.reduce((s,p)=>s+p.count,0);
 const ruralCount=c.capacity?Math.round(c.end*total/c.capacity)-Math.round(c.start*total/c.capacity):0;
 const rural=ruralCount?data.rural:[];
 if(!urban.length)return {mix:rural,urban,rural,ruralCount};
 const counts=new Map(urban.map(p=>[p.id,p.count]));
 for(const p of rural)counts.set(p.id,(counts.get(p.id)||0)+p.weight*ruralCount);
 const n=ruralCount+urban.reduce((s,p)=>s+p.count,0);
 const mix=[...counts].map(([id,count])=>({id,weight:count/n})).sort((a,b)=>b.weight-a.weight);
 return {mix,urban,rural,ruralCount};
}
// Aggregate sibling shares before choosing the base colour or drawing stripes.
function dominantBranch(cultures,mix){
 const totals=new Map();
 for(const {id,weight} of mix){const main=cultures[id].main;totals.set(main,(totals.get(main)||0)+weight)}
 let best,share=0;
 for(const [id,n] of totals)if(n>share){best=id;share=n}
 return cultures[mix.find(p=>cultures[p.id].main===best)?.id];
}
function culturePaint(cultures,mix,focus){
 const gray='#888984',weights=new Map();
 for(const {id,weight} of mix){const main=cultures[id].main,key=focus==null?main:main===focus?id:-1;weights.set(key,(weights.get(key)||0)+weight)}
 const parts=[...weights].sort((a,b)=>b[1]-a[1]);
 if(focus!=null&&mix.length){
  if(dominantBranch(cultures,mix).main!==focus)return [{color:gray,weight:1}];
  // The leading local branch stays underneath the minority stripes.
  if(parts[0][0]===-1)[parts[0],parts[1]]=[parts[1],parts[0]];
 }
 const visible=parts.slice(0,3).filter(([,w],i)=>!i||w>=.12),sum=visible.reduce((s,p)=>s+p[1],0);
 return visible.map(([id,w])=>({weight:w/sum,color:id<0?gray:focus==null?cultures.mains[id].color:cultures[id].detailColor}));
}

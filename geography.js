// Indexed binary heap. Each cell has at most one pending entry.
class CellHeap {
 constructor(size){
  this.ids=new Int32Array(size);
  this.pos=new Int32Array(size).fill(-1);
  this.cost=new Float64Array(size).fill(Infinity);
  this.length=0;
 }
 offer(id,value){
  const {cost,ids,pos}=this;
  if(value>=cost[id])return false;
  cost[id]=value;
  let i=pos[id];
  if(i<0)i=this.length++;
  while(i){
   const p=(i-1)>>1;
   if(cost[ids[p]]<=value)break;
   pos[ids[i]=ids[p]]=i;i=p;
  }
  pos[id]=i;ids[i]=id;return true;
 }
 pop(){
  const {cost,ids,pos}=this,id=ids[0],last=ids[--this.length];
  pos[id]=-1;
  if(!this.length)return id;
  let i=0;
  while(2*i+1<this.length){
   let j=2*i+1;
   if(j+1<this.length&&cost[ids[j+1]]<cost[ids[j]])j++;
   if(cost[ids[j]]>=cost[last])break;
   pos[ids[i]=ids[j]]=i;i=j;
  }
  ids[i]=last;pos[last]=i;
  return id;
 }
}

/* Azgaar Fantasy Map Generator — heightmaps and features
MIT License

Copyright 2017-2024 Max Haniyeu (Azgaar), azgaar.fmg@yandex.com

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

You can produce, without restrictions, any derivative works from the original
software and even reap commercial benefits from the sale of the secondary product.
The derivates include created maps, map images, screenshots, videos, and other materials.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const SEA_LEVEL=20;
const heightmapTemplates={
 volcano:{probability:3,template:`Hill 1 90-100 44-56 40-60
  Multiply 0.8 50-100 0 0
  Range 1.5 30-55 45-55 40-60
  Smooth 3 0 0 0
  Hill 1.5 35-45 25-30 20-75
  Hill 1 35-55 75-80 25-75
  Hill 0.5 20-25 10-15 20-25
  Mask 3 0 0 0`},
 highIsland:{probability:19,template:`Hill 1 90-100 65-75 47-53
  Add 7 all 0 0
  Hill 5-6 20-30 25-55 45-55
  Range 1 40-50 45-55 45-55
  Multiply 0.8 land 0 0
  Mask 3 0 0 0
  Smooth 2 0 0 0
  Trough 2-3 20-30 20-30 20-30
  Trough 2-3 20-30 60-80 70-80
  Hill 1 10-15 60-60 50-50
  Hill 1.5 13-16 15-20 20-75
  Range 1.5 30-40 15-85 30-40
  Range 1.5 30-40 15-85 60-70
  Pit 3-5 10-30 15-85 20-80`},
 lowIsland:{probability:9,template:`Hill 1 90-99 60-80 45-55
  Hill 1-2 20-30 10-30 10-90
  Smooth 2 0 0 0
  Hill 6-7 25-35 20-70 30-70
  Range 1 40-50 45-55 45-55
  Trough 2-3 20-30 15-85 20-30
  Trough 2-3 20-30 15-85 70-80
  Hill 1.5 10-15 5-15 20-80
  Hill 1 10-15 85-95 70-80
  Pit 5-7 15-25 15-85 20-80
  Multiply 0.4 20-100 0 0
  Mask 4 0 0 0`},
 continents:{probability:16,template:`Hill 1 80-85 60-80 40-60
  Hill 1 80-85 20-30 40-60
  Hill 6-7 15-30 25-75 15-85
  Multiply 0.6 land 0 0
  Hill 8-10 5-10 15-85 20-80
  Range 1-2 30-60 5-15 25-75
  Range 1-2 30-60 80-95 25-75
  Range 0-3 30-60 80-90 20-80
  Strait 2 vertical 0 0
  Strait 1 vertical 0 0
  Smooth 3 0 0 0
  Trough 3-4 15-20 15-85 20-80
  Trough 3-4 5-10 45-55 45-55
  Pit 3-4 10-20 15-85 20-80
  Mask 4 0 0 0`},
 archipelago:{probability:18,template:`Add 11 all 0 0
  Range 2-3 40-60 20-80 20-80
  Hill 5 15-20 10-90 30-70
  Hill 2 10-15 10-30 20-80
  Hill 2 10-15 60-90 20-80
  Smooth 3 0 0 0
  Trough 10 20-30 5-95 5-95
  Strait 2 vertical 0 0
  Strait 2 horizontal 0 0`},
 atoll:{probability:1,template:`Hill 1 75-80 50-60 45-55
  Hill 1.5 30-50 25-75 30-70
  Hill .5 30-50 25-35 30-70
  Smooth 1 0 0 0
  Multiply 0.2 25-100 0 0
  Hill 0.5 10-20 50-55 48-52`},
 mediterranean:{probability:5,template:`Range 4-6 30-80 0-100 0-10
  Range 4-6 30-80 0-100 90-100
  Hill 6-8 30-50 10-90 0-5
  Hill 6-8 30-50 10-90 95-100
  Multiply 0.9 land 0 0
  Mask -2 0 0 0
  Smooth 1 0 0 0
  Hill 2-3 30-70 0-5 20-80
  Hill 2-3 30-70 95-100 20-80
  Trough 3-6 40-50 0-100 0-10
  Trough 3-6 40-50 0-100 90-100`},
 peninsula:{probability:3,template:`Range 2-3 20-35 40-50 0-15
  Add 5 all 0 0
  Hill 1 90-100 10-90 0-5
  Add 13 all 0 0
  Hill 3-4 3-5 5-95 80-100
  Hill 1-2 3-5 5-95 40-60
  Trough 5-6 10-25 5-95 5-95
  Smooth 3 0 0 0
  Invert 0.4 both 0 0`},
 pangea:{probability:5,template:`Hill 1-2 25-40 15-50 0-10
  Hill 1-2 5-40 50-85 0-10
  Hill 1-2 25-40 50-85 90-100
  Hill 1-2 5-40 15-50 90-100
  Hill 8-12 20-40 20-80 48-52
  Smooth 2 0 0 0
  Multiply 0.7 land 0 0
  Trough 3-4 25-35 5-95 10-20
  Trough 3-4 25-35 5-95 80-90
  Range 5-6 30-40 10-90 35-65`},
 isthmus:{probability:2,template:`Hill 5-10 15-30 0-30 0-20
  Hill 5-10 15-30 10-50 20-40
  Hill 5-10 15-30 30-70 40-60
  Hill 5-10 15-30 50-90 60-80
  Hill 5-10 15-30 70-100 80-100
  Smooth 2 0 0 0
  Trough 4-8 15-30 0-30 0-20
  Trough 4-8 15-30 10-50 20-40
  Trough 4-8 15-30 30-70 40-60
  Trough 4-8 15-30 50-90 60-80
  Trough 4-8 15-30 70-100 80-100
  Invert 0.25 x 0 0`},
 shattered:{probability:7,template:`Hill 8 35-40 15-85 30-70
  Trough 10-20 40-50 5-95 5-95
  Range 5-7 30-40 10-90 20-80
  Pit 12-20 30-40 15-85 20-80`},
 taklamakan:{probability:1,template:`Hill 1-3 20-30 30-70 30-70
  Hill 2-4 60-85 0-5 0-100
  Hill 2-4 60-85 95-100 0-100
  Hill 3-4 60-85 20-80 0-5
  Hill 3-4 60-85 20-80 95-100
  Smooth 3 0 0 0`},
 oldWorld:{probability:8,template:`Range 3 70 15-85 20-80
  Hill 2-3 50-70 15-45 20-80
  Hill 2-3 50-70 65-85 20-80
  Hill 4-6 20-25 15-85 20-80
  Multiply 0.5 land 0 0
  Smooth 2 0 0 0
  Range 3-4 20-50 15-35 20-45
  Range 2-4 20-50 65-85 45-80
  Strait 3-7 vertical 0 0
  Trough 6-8 20-50 15-85 45-65
  Pit 5-6 20-30 10-90 10-90`},
 fractious:{probability:3,template:`Hill 12-15 50-80 5-95 5-95
  Mask -1.5 0 0 0
  Mask 3 0 0 0
  Add -20 30-100 0 0
  Range 6-8 40-50 5-95 10-90`},
};

function terrainPowers(size){
 const table=[
  [1000,.93,.75],[2000,.95,.77],[5000,.97,.79],[10000,.98,.81],
  [20000,.99,.82],[30000,.991,.83],[40000,.993,.84],[50000,.994,.86],
  [60000,.995,.87],[70000,.9955,.88],[80000,.996,.91],[90000,.9964,.92],[100000,.9973,.93]
 ];
 let [n,b,l]=table[0];
 for(const [next,blob,line] of table){
  if(size<=n)break;
  if(size<next){
   const t=(size-n)/(next-n);
   return [b+(blob-b)*t,l+(line-l)*t];
  }
  n=next;b=blob;l=line;
 }
 return [b,l];
}

// Separate streams keep the continent axes independent of resolution and detail.
function terrainStream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Fraction of land, not map area, reserved for the main land masses.
const worldProfiles={
 continents:[.35,.86],oldWorld:[.45,.89],pangea:[.45,.94],
 highIsland:[.33,.88],lowIsland:[.29,.87],volcano:[.23,.91],
 archipelago:[.21,.56],shattered:[.29,.65],fractious:[.39,.73]
};

// Plate-local curves sampled before any land is claimed.
function buildOrogens(cells,cores,W,H,template,seed,field){
 const rng=terrainStream(seed^0x9e3779b1),scale=H/168.5;
 const array=()=>new Float32Array(cells.length);
 const X=array(),Y=array(),noise=array(),uplift=array(),trench=array(),arc=array(),peaks=[];
 const wx=field(H*.11),wy=field(H*.14),fine=field(H*.036);
 for(const {id:i,x,y} of cells){
  noise[i]=fine(x,y);
  X[i]=x+H*(.021*wx(x,y)+.006*noise[i]);
  Y[i]=y+H*(.021*wy(x,y)+.006*fine(y,x));
 }
 function curve(p,x,y,a,length,bend,kind,peak){
  const dx=Math.cos(a),dy=Math.sin(a),phase=rng()*6.28;
  const bow=t=>bend*length*4*t*(1-t);
  const point=t=>({x:x+dx*length*t-dy*bow(t),y:y+dy*length*t+dx*bow(t)});
  const margin=kind==='margin',main=margin||kind==='collision',sea=kind==='arc';
  const spacing=scale*(29+15*rng()),width=scale**.7*(main?3.3:2.8);
  if(sea)for(let j=0;j<6;j++)peaks.push(point((j+.5)/6));
  for(let i=0;i<X.length;i++){
   const u=X[i]-x,v=Y[i]-y,s=u*dx+v*dy;
   const t=Math.max(0,Math.min(1,s/length)),side=v*dx-u*dy-bow(t);
   const d=Math.sqrt((s-t*length)**2+side*side),outside=margin&&side<0;
   if(p){
    const reach=main?(outside?.23:1.35):kind==='old'?.8:.68-.33*t;
    p.cost[i]=Math.min(p.cost[i],d/reach);
   }
   if((margin||sea)&&side<0)trench[i]=Math.max(trench[i],Math.max(0,1-Math.abs(d/scale-14)/9));
   if(d>width*6)continue;
   const wave=Math.sin(phase+s*Math.PI/spacing);
   const saddle=main?Math.max(0,1-Math.abs(wave)*3):0;
   if(main&&d<=.9){cells[i].ridge=true;if(saddle>.5)cells[i].pass=true}
   const q=d/(width*(outside?.7:margin?1.25:1));
   const envelope=sea?.62-.38*Math.cos(t*12*Math.PI):kind==='spur'?1-.48*t:1-.12*wave*wave;
   const crest=peak*envelope*(1+.14*noise[i])*(1-.66*saddle);
   // Narrow crest above broad foothills, with a raised shelf behind collision belts.
   const plateau=kind==='collision'&&side>0?20*Math.sin(Math.PI*t)*Math.exp(-(((q-3)/1.8)**2)):0;
   const z=crest*(.47*Math.exp(-q*q*2.4*scale**.65)+.53*Math.exp(-q*q*.14))+plateau;
   if(sea)arc[i]=Math.max(arc[i],z);
   else uplift[i]=Math.max(uplift[i],z);
  }
  return point;
 }
 for(const p of cores){
  p.cost=array().fill(Infinity);
  const r=Math.sqrt(p.target*2.598/Math.PI),a=(rng()-.5)*(cores.length===1?.6:3.1)+Math.PI*Math.floor(rng()*2);
  const dx=Math.cos(a),dy=Math.sin(a),large=['continents','oldWorld','pangea'].includes(template);
  const offset=large?.46*r:0,len=Math.min(r*1.85,H*.75/Math.max(.01,Math.abs(dy)));
  const x=p.x+dy*offset-dx*len/2,y=p.y-dx*offset-dy*len/2;
  const spine=curve(p,x,y,a,len,.16*rng()-.08,large?'margin':'collision',56);
  for(let j=0;j<4;j++){
   const b=spine((j+.3+rng()*.4)/4),dir=a+(j%2?1.95:1.12)+(rng()-.5)*.4;
   curve(p,b.x,b.y,dir,r*(.62+rng()*.65),rng()*.2-.1,'spur',49);
  }
  if(large){
   const b=spine(.28),dir=a+.95;
   curve(p,b.x,b.y,dir,r*1.42,.12,'collision',58);
   curve(p,p.x-dy*.62*r-dx*.8*r,p.y+dx*.62*r-dy*.8*r,a-.21,1.55*r,.09,'old',35);
  }
  const end=spine(1);
  curve(null,end.x,end.y,a,.34*H,rng()*.3-.15,'arc',44);
 }
 for(let j=0;j<4;j++)curve(null,W*(.1+rng()*.8),H*(j%2?.86:.14),rng()*Math.PI*2,.39*H,.13,'arc',47);
 return {uplift,trench,arc,peaks};
}

function buildLand(cells,cols,rows,h,template,sea,seed,field){
 const profile=worldProfiles[template];
 if(!profile)return false;
 const random=terrainStream(seed),islands=terrainStream(seed^0x543b10a9);
 const size=cells.length,W=(cols+.5)*Math.sqrt(3),H=rows*1.5+.5;
 const variation=(random()-.5)*.07;
 const budget=Math.round(size*(sea==='auto'||sea==null?profile[0]+variation:1-sea));
 const broken=['archipelago','shattered','fractious'].includes(template);
 const count=broken?5+Math.floor(random()*4):template==='continents'?2+Math.floor(random()**2*3):template==='oldWorld'?2:1;
 const angle=random()*Math.PI*2;
 const cores=[];
 for(let i=0;i<count;i++){
  // Stagger the axes and alternate the long and short coasts.
  const a=angle+i*2*Math.PI/count;
  const x=count===1?.5:count===2?.26+.48*i:.5+.31*Math.cos(a);
  const y=count===1?.5:count===2?.5+.12*Math.sin(a):.5+.29*Math.sin(a);
  const weight=template==='oldWorld'?(i?1:2.4):.65+random()*.75;
  cores.push({x:x*W,y:y*H,weight});
 }
 const sum=cores.reduce((s,p)=>s+p.weight,0);
 for(const p of cores)p.target=Math.round(budget*profile[1]*p.weight/sum);
 const belts=buildOrogens(cells,cores,W,H,template,seed,field);
 const warpX=field(H*.32),warpY=field(H*.27),bay=field(H*.12),detail=field(H*.039);
 const X=new Float32Array(size),Y=new Float32Array(size),rough=new Float32Array(size);
 const owner=new Int16Array(size),blocked=new Uint8Array(size);
 for(const c of cells){
  const {id:i,x,y}=c;
  X[i]=x+H*.055*warpX(x,y);Y[i]=y+H*.055*warpY(x,y);
  rough[i]=bay(x,y)*.23+detail(x,y)*.105;
  blocked[i]=c.near.includes(null)?1:0;
  h[i]=0;
 }
 const heap=new CellHeap(size),seen=new Int16Array(size),score=new Float32Array(size);
 let serial=0,total=0;
 function grow(p,target,rng,main=false){
  const radius=Math.sqrt(target*2.598/Math.PI),axes=[];
  const heading=count===1&&main?(rng()-.5)*.7:rng()*Math.PI;
  function branch(x,y,a,length,width){
   const dx=Math.cos(a)*length,dy=Math.sin(a)*length;
   axes.push({x,y,dx,dy,len2:length**2,width});
   return [x+dx,y+dy];
  }
  const round=main&&template==='volcano';
  if(!main||round)for(const sign of [0,Math.PI]){
   const a=heading+sign+(rng()-.5)*.65;
   const [x,y]=branch(p.x,p.y,a,radius*(round?.23:.6+rng()*.5),1);
  }
  const warp=Math.min(1,radius/(H*.17));
  serial++;heap.length=0;heap.pos.fill(-1);heap.cost.fill(Infinity);
  function offer(c){
   if(!c||blocked[c.id]||seen[c.id]===serial)return;
   const i=c.id;seen[i]=serial;
   const x=c.x+(X[i]-c.x)*warp,y=c.y+(Y[i]-c.y)*warp;
   let d=main&&!round?p.cost[i]**2:Infinity;
   for(const b of axes){
    const u=x-b.x,v=y-b.y,t=Math.max(0,Math.min(1,(u*b.dx+v*b.dy)/b.len2));
    d=Math.min(d,((u-t*b.dx)**2+(v-t*b.dy)**2)/(b.width*(1-.32*t))**2);
   }
   const edge=Math.min(c.x,W-c.x,c.y,H-c.y);
   score[i]=Math.sqrt(d)/radius-rough[i]*(main?.77:1)+Math.max(0,1-edge/(H*.12))**2*2;
   if(!main)score[i]-=belts.arc[i]*.009;
   heap.offer(i,score[i]);
  }
  let first=p.id;
  if(first==null){
   let best=Infinity;
   for(const c of cells)if(!blocked[c.id]){
    const d=(c.x-p.x)**2+(c.y-p.y)**2;
    if(d<best){first=c.id;best=d}
   }
  }
  offer(cells[first]);
  const land=[];
  while(heap.length&&land.length<target){
   const i=heap.pop(),c=cells[i];owner[i]=serial;land.push(i);
   for(const n of c.near)offer(n);
  }
  if(!main&&land.length<4){
   for(const i of land)owner[i]=0;
   return;
  }
  const limit=score[land.at(-1)];
  for(const i of land){
   const c=cells[i];blocked[i]=1;
   for(const n of c.near)if(n)blocked[n.id]=1;
   const inland=Math.min(1,Math.max(0,limit-score[i]));
   const z=Math.max(belts.uplift[i],main?0:belts.arc[i]);
   const cone=round?74*Math.max(0,1-Math.hypot(c.x-p.x,c.y-p.y)/radius):0;
   h[i]=Math.min(100,SEA_LEVEL+Math.max(cone,inland*14+z)*(template==='lowIsland'?.46:1));
  }
  total+=land.length;
 }
 // Protect the other nuclei from the first expansion, then release their buffers.
 for(const p of cores){
  for(const c of cells)if(!blocked[c.id]&&cores.some(q=>q!==p&&!q.done&&
   (c.x-q.x)**2+(c.y-q.y)**2<budget*profile[1]*q.weight/sum*.44))blocked[c.id]=2;
  grow(p,p.target,random,true);p.done=true;
  for(let i=0;i<size;i++)if(blocked[i]===2)blocked[i]=0;
 }
 // Place islands only in open sea. Distance from the mainland determines
 // whether a site can host a split-off island, a coastal group or a volcanic arc.
 const dist=seaDistances(cells,h),scale=rows/112;
 function site(lo,hi,aim){
  let best=Infinity,chosen;
  const x=aim?.x??islands()*W,y=aim?.y??islands()*H;
  for(const c of cells){
   const i=c.id;
   if(blocked[i]||dist[i]<lo||dist[i]>hi)continue;
   const d=(x-c.x)**2+(y-c.y)**2;
   if(d<best){best=d;chosen=c}
  }
  return chosen;
 }
 const reserve=budget-total;
 for(const proportion of [.37,.21,.12]){
  const target=Math.round(reserve*proportion),r=Math.sqrt(target/Math.PI);
  const p=site(Math.max(2,r*.8),r*1.6+4);
  if(p&&target>0)grow(p,target,islands);
 }
 for(const aim of belts.peaks){
  if(total>=budget)break;
  const p=site(2,Infinity,aim);
  if(!p||Math.hypot(p.x-aim.x,p.y-aim.y)>6*scale)continue;
  const target=Math.min(budget-total,Math.round(reserve*(.014+islands()*.021)));
  if(target>=4)grow(p,target,islands);
 }
 // If the arcs ran out of room, spend the balance on a separate oceanic island.
 if(budget-total>=4){
  const p=site(4,Infinity);
  if(p)grow(p,budget-total,islands);
 }
 return {owner,belts,mainCount:broken||['highIsland','lowIsland','volcano'].includes(template)?0:count};
}

function seaDistances(cells,h){
 const queue=new Int32Array(cells.length),dist=new Int32Array(cells.length).fill(-1);
 let tail=0;
 for(const c of cells)if(h[c.id]>=SEA_LEVEL){queue[tail++]=c.id;dist[c.id]=0}
 for(let j=0;j<tail;j++){
  const i=queue[j];
  for(const n of cells[i].near)if(n&&dist[n.id]<0){dist[n.id]=dist[i]+1;queue[tail++]=n.id}
 }
 // Only water reachable from the open boundary can host an offshore island.
 const open=new Uint8Array(cells.length);tail=0;
 for(const c of cells)if(dist[c.id]>0&&c.near.includes(null)){
  open[c.id]=1;queue[tail++]=c.id;
 }
 for(let j=0;j<tail;j++)for(const n of cells[queue[j]].near){
  if(n&&dist[n.id]>0&&!open[n.id]){open[n.id]=1;queue[tail++]=n.id}
 }
 for(let i=0;i<cells.length;i++)if(!open[i])dist[i]=-1;
 return dist;
}

function generateHeightmap(cells,cols,rows,random,template,sea='auto',seed=random()*4294967296>>>0){
 const noise=terrainStream(seed^0x51ee42);
 const field=scale=>terrainField(scale,noise);
 const aliases={'high-island':'highIsland','low-island':'lowIsland',pangaea:'pangea','old-world':'oldWorld','continents-main':'continents'};
 template=aliases[template]||template;
 if(template==='random'){
  const ids=Object.keys(heightmapTemplates);
  let roll=random()*ids.reduce((sum,id)=>sum+heightmapTemplates[id].probability,0);
  template=ids.find(id=>(roll-=heightmapTemplates[id].probability)<0)??ids.at(-1);
 }
 const size=cells.length,W=(cols+.5)*Math.sqrt(3),H=rows*1.5+.5;
 const [blobPower,linePower]=terrainPowers(size);
 const queue=new Int32Array(size+1);
 let heights=new Uint8Array(size);
 const lim=h=>Math.min(100,Math.max(0,h));
 const P=p=>p>=1||p>0&&random()<p;
 function rand(min,max){
  if(min===undefined)return random();
  if(max===undefined){max=min;min=0}
  return Math.floor(random()*(max-min+1))+min;
 }
 function getNumberInRange(r){
  if(typeof r!=='string')return 0;
  if(!Number.isNaN(+r))return ~~r + +P(+r-~~r);
  const sign=r[0]==='-'?-1:1;
  if(Number.isNaN(+r[0]))r=r.slice(1);
  const [a,b]=r.split('-');
  if(b===undefined)return 0;
  const value=rand(parseFloat(a)*sign,parseFloat(b));
  return value>=0?value:0;
 }
 function getPointInRange(range,length){
  const [a,b]=range.split('-'),min=parseInt(a,10)/100||0,max=parseInt(b,10)/100||min;
  return rand(min*length,max*length);
 }
 function slot(x,y){
  const r=Math.min(rows-1,Math.max(0,Math.round((y-1)/1.5)));
  const q=Math.min(cols-1,Math.max(0,Math.floor(x/Math.sqrt(3)-(r%2)*.5)));
  return r*cols+q;
 }
 function addHill(start,h){
  const change=new Uint8Array(size);
  change[start]=h;queue[0]=start;
  for(let head=0,tail=1;head<tail;head++){
   const q=queue[head];
   for(const n of cells[q].near)if(n&&!change[n.id]){
    change[n.id]=change[q]**blobPower*(random()*.2+.9);
    if(change[n.id]>1)queue[tail++]=n.id;
   }
  }
  for(let i=0;i<size;i++)heights[i]=lim(heights[i]+change[i]);
 }
 function addPit(start,h){
  const used=new Uint8Array(size);
  queue[0]=start;
  for(let head=0,tail=1;head<tail;head++){
   h=h**blobPower*(random()*.2+.9);
   if(h<1)return;
   for(const n of cells[queue[head]].near)if(n&&!used[n.id]){
    heights[n.id]=lim(heights[n.id]-h*(random()*.2+.9));
    used[n.id]=1;queue[tail++]=n.id;
   }
  }
 }
 function getRidge(start,end,used,randomness){
  const ridge=used?[start]:[],target=cells[end];
  if(used)used[start]=1;
  for(let cur=start;cur!==end&&ridge.length<size;){
   let min=Infinity;
   for(const n of cells[cur].near){
    if(!n||used?.[n.id])continue;
    let diff=(target.x-n.x)**2+(target.y-n.y)**2;
    if(random()>1-randomness)diff/=2;
    if(diff<min){min=diff;cur=n.id}
   }
   if(min===Infinity)break;
   ridge.push(cur);
   if(used)used[cur]=1;
  }
  return ridge;
 }
 function spreadRidge(ridge,h,sign,used){
  let frontier=ridge,rings=0;
  while(frontier.length){
   rings++;
   for(const i of frontier)heights[i]=lim(heights[i]+sign*h*(random()*.3+.85));
   h=h**linePower-1;
   if(h<2)break;
   const next=[];
   for(const i of frontier)for(const n of cells[i].near)if(n&&!used[n.id]){
    next.push(n.id);used[n.id]=1;
   }
   frontier=next;
  }
  return rings;
 }
 function addProminences(ridge,rings){
  for(let d=0;d<ridge.length;d+=6){
   let cur=ridge[d];
   for(let step=0;step<rings;step++){
    let min;
    for(const n of cells[cur].near)if(n&&(min===undefined||heights[n.id]<heights[min]))min=n.id;
    if(min===undefined)break;
    heights[min]=(heights[cur]*2+heights[min])/3;cur=min;
   }
  }
 }
 function addTerrain(tool,count,height,rx,ry){
  const total=getNumberInRange(count);
  for(let i=0;i<total;i++){
   const h=lim(getNumberInRange(height));
   let x,y,start;
   for(let tries=0;tries<50;tries++){
    x=getPointInRange(rx,W);y=getPointInRange(ry,H);start=slot(x,y);
    if(tool==='Hill'?heights[start]+h<=90:tool==='Range'||heights[start]>=SEA_LEVEL)break;
   }
   if(tool==='Hill'){addHill(start,h);continue}
   if(tool==='Pit'){addPit(start,h);continue}
   const range=tool==='Range',used=new Uint8Array(size);
   let ex,ey;
   for(let tries=0;tries<50;tries++){
    ex=random()*W*.8+W*.1;ey=random()*H*.7+H*.15;
    const dist=Math.abs(ey-y)+Math.abs(ex-x);
    if(dist>=W/8&&dist<=W/(range?3:2))break;
   }
   const ridge=getRidge(start,slot(ex,ey),used,range?.15:.2);
   addProminences(ridge,spreadRidge(ridge,h,range?1:-1,used));
  }
 }
 function addStrait(width,direction='vertical'){
  const desiredWidth=Math.min(getNumberInRange(width),cols/3);
  if(desiredWidth<1&&P(desiredWidth))return;
  const vert=direction==='vertical',used=new Uint8Array(size);
  const x=vert?Math.floor(random()*W*.4+W*.3):5;
  const y=vert?5:Math.floor(random()*H*.4+H*.3);
  const ex=vert?Math.floor(W-x-W*.1+random()*W*.2):W-5;
  const ey=vert?H-5:Math.floor(H-y-H*.1+random()*H*.2);
  let frontier=getRidge(slot(x,y),slot(ex,ey),null,.2);
  const step=.1/desiredWidth;
  for(let i=0;i<desiredWidth;i++){
   const exp=.9-step*(desiredWidth-i),next=[];
   for(const r of frontier)for(const n of cells[r].near)if(n&&!used[n.id]){
    used[n.id]=1;next.push(n.id);heights[n.id]**=exp;
   }
   frontier=next;
  }
 }
 function modify(range,add,mult,power){
  const [min,max]=range==='land'?[SEA_LEVEL,100]:range==='all'?[0,100]:range.split('-').map(Number);
  const land=min===SEA_LEVEL;
  heights=heights.map(h=>{
   if(h<min||h>max)return h;
   if(add)h=land?Math.max(h+add,SEA_LEVEL):h+add;
   if(mult!==1)h=land?(h-20)*mult+20:h*mult;
   if(power)h=land?(h-20)**power+20:h**power;
   return lim(h);
  });
 }
 function smooth(fr=2,add=0){
  heights=heights.map((h,i)=>{
   let sum=h,count=1;
   for(const n of cells[i].near)if(n){sum+=heights[n.id];count++}
   return fr===1?sum/count+add:lim((h*(fr-1)+sum/count+add)/fr);
  });
 }
 function mask(power=1){
  const fr=Math.abs(power)||1;
  heights=heights.map((h,i)=>{
   const nx=2*cells[i].x/W-1,ny=2*cells[i].y/H-1;
   const distance=(1-nx**2)*(1-ny**2);
   return lim((h*(fr-1)+h*(power<0?1-distance:distance))/fr);
  });
 }
 function invert(count,axes){
  if(!P(count))return;
  heights=heights.map((_,i)=>{
   const {q,r}=cells[i];
   return heights[(axes==='x'?r:rows-1-r)*cols+(axes==='y'?q:cols-1-q)];
  });
 }
 const script=heightmapTemplates[template]?.template??heightmapTemplates.continents.template;
 if(!worldProfiles[template]&&template!=='atoll')for(const line of script.split('\n')){
  const [tool,a,b,x,y]=line.trim().split(' ');
  switch(tool){
   case 'Strait':addStrait(a,b);break;
   case 'Add':modify(b,+a,1);break;
   case 'Multiply':modify(b,0,+a);break;
   case 'Smooth':smooth(+a);break;
   case 'Mask':mask(+a);break;
   case 'Invert':invert(+a,b);break;
   default:addTerrain(tool,a,b,x,y);
  }
 }
 const plan=buildLand(cells,cols,rows,heights,template,sea,seed,field);
 if(template==='atoll'){
  const noise=field(rows*.22),fraction=sea==='auto'?.068:1-sea;
  const radius=.36,half=fraction/(4*Math.PI*radius);
  for(const c of cells){
   const x=c.x/W-.5,y=c.y/H-.5;
   const d=Math.abs(Math.hypot(x,y)-radius+.023*noise(c.x,c.y));
   heights[c.id]=x>0&&Math.abs(y)<.012?14:lim(20+10*(1-d/half));
  }
 }else if(!plan&&sea!=null&&sea!=='auto'&&Number.isFinite(+sea)){
  const counts=new Uint32Array(101);
  for(const h of heights)counts[h]++;
  let best=Infinity,delta=0,water=0;
  for(let level=0;level<=101;level++){
   const error=Math.abs(water-size*sea);
   if(error<best||error===best&&Math.abs(20-level)<Math.abs(delta)){
    best=error;delta=20-level;
   }
   water+=counts[level]||0;
  }
  modify('all',delta,1);
 }
 markFeatures(cells,heights,template,plan);
 oceanFloor(cells,rows,field,plan?.belts);
}

// Propagate coastal steepness out to sea. A shelf ends at the 200 m contour.
function oceanFloor(cells,rows,field,belts){
 const bottom=field(rows*.23),banks=field(rows*.08),scale=rows/112;
 const slope=new Float32Array(cells.length),queue=[];
 for(const c of cells)if(c.ocean&&c.coastDist===-1){
  for(const n of c.near)if(n&&n.h>=SEA_LEVEL)slope[c.id]=Math.max(slope[c.id],n.h-SEA_LEVEL);
  queue.push(c);
 }
 const seen=new Uint8Array(cells.length);
 for(const c of queue){
  const d=-c.coastDist;
  let sum=0,count=0;
  for(const n of c.near)if(n?.ocean){
   if(n.coastDist===1-d){sum+=slope[n.id];count++}
   if(!seen[n.id]&&n.coastDist===-d-1){queue.push(n);seen[n.id]=1}
  }
  if(count)slope[c.id]=sum/count;
  const ridge=bottom(c.x,c.y),bank=banks(c.x,c.y);
  const trench=belts?.trench[c.id]||0,arc=belts?.arc[c.id]||0;
  const width=Math.max(.65,5+2.3*ridge+1.2*bank-slope[c.id]*.17-4*trench)*scale;
  const depth=d<=width?15+185*(d/width)**1.6:
   200+(3700-850*ridge-260*bank+2400*trench)*(1-Math.exp(-(d-width)/(5*scale)))*Math.exp(-arc/14);
  c.height=-Math.round(depth);c.shallow=c.height>=-200;
  c.h=Math.max(0,Math.floor(20/(1+depth/220)));
 }
}

function markFeatures(cells,h,template,plan){
 const size=cells.length,queue=new Int32Array(size),ids=new Int32Array(size);
 const t=new Int16Array(size);
 function markupGrid(){
  const features=[null];
  ids.fill(0);t.fill(0);
  for(let start=0;start<size;start++){
   if(ids[start])continue;
   const id=features.length,land=h[start]>=SEA_LEVEL;
   let tail=1,border=false;
   queue[0]=start;ids[start]=id;
   for(let j=0;j<tail;j++){
    const i=queue[j];
    for(const n of cells[i].near){
     if(!n){border=true;continue}
     if((h[n.id]>=SEA_LEVEL)!==land){t[i]=land?1:-1;continue}
     if(!ids[n.id]){ids[n.id]=id;queue[tail++]=n.id}
    }
   }
   features.push({start,border,count:tail,type:land?'island':border?'ocean':'lake'});
  }
  return features;
 }
 function addDeepDepressionLakes(features,limit=20){
  const checked=new Uint32Array(size),drainsAt=new Uint16Array(size).fill(65535);
  const stack=[];
  for(const c of cells){
   const i=c.id;
   if(h[i]<SEA_LEVEL||c.near.some(n=>!n||h[n.id]<h[i]))continue;
   const threshold=h[i]+limit;
   let deep=true,tail=1;
   stack.length=0;stack.push(i);queue[0]=i;checked[i]=i+1;
   while(deep&&stack.length){
    for(const n of cells[stack.pop()].near){
     if(!n||checked[n.id]===i+1||h[n.id]>=threshold)continue;
     if(h[n.id]<SEA_LEVEL||drainsAt[n.id]<=threshold){deep=false;break}
     checked[n.id]=i+1;stack.push(n.id);queue[tail++]=n.id;
    }
   }
   if(!deep){
    for(let j=0;j<tail;j++)drainsAt[queue[j]]=Math.min(drainsAt[queue[j]],threshold);
    continue;
   }
   const lake=[c,...c.near.filter(n=>h[n.id]===h[i])];
   for(const p of lake){
    h[p.id]=19;t[p.id]=-1;ids[p.id]=features.length;
    for(const n of p.near)if(n&&!lake.includes(n))t[n.id]=1;
   }
   features.push({type:'lake'});
  }
 }
 function openNearSeaLakes(features){
  for(const c of cells){
   const lake=features[ids[c.id]];
   if(lake.type!=='lake')continue;
   for(const shore of c.near){
    if(!shore||t[shore.id]!==1||h[shore.id]>22)continue;
    const ocean=shore.near.find(n=>n&&features[ids[n.id]].type==='ocean');
    if(!ocean)continue;
    h[shore.id]=19;t[shore.id]=-1;ids[shore.id]=ids[ocean.id];
    for(const n of shore.near)if(n&&h[n.id]>=SEA_LEVEL)t[n.id]=1;
    lake.type='ocean';
    break;
   }
  }
 }
 const initial=markupGrid(),before=plan&&h.slice();
 addDeepDepressionLakes(initial);
 if(template!=='atoll')openNearSeaLakes(initial);
 let features=markupGrid();
 if(plan){
  // Opening a coastal lake must not split a peninsula or sever an island.
  const parts=new Map(),split=new Set();
  for(const c of cells)if(h[c.id]>=SEA_LEVEL){
   const owner=plan.owner[c.id],id=ids[c.id];
   if(parts.has(owner)&&parts.get(owner)!==id)split.add(owner);
   parts.set(owner,id);
  }
  if(split.size){
   for(let i=0;i<size;i++)if(split.has(plan.owner[i]))h[i]=before[i];
   features=markupGrid();
  }
 }
 for(const c of cells)if(h[c.id]>=SEA_LEVEL&&c.near.some(n=>n&&features[ids[n.id]].type==='ocean'))features[ids[c.id]].marine=true;
 for(let id=1;id<features.length;id++){
  const f=features[id];
  const enclosed=!f.border&&!f.marine;
  const continent=plan?plan.owner[f.start]<=plan.mainCount:template!=='atoll'&&f.count>size/10;
  f.kind=f.type==='ocean'?'海洋':f.type==='lake'?(f.count>size/1000?'大湖':'小湖'):
   enclosed?'湖心岛':continent?'大陆':f.count>size/1000?'岛屿':'小岛';
 }
 let tail=0;
 for(let i=0;i<size;i++)if(t[i])queue[tail++]=i;
 for(let j=0;j<tail;j++){
  const i=queue[j];
  for(const n of cells[i].near)if(n&&!t[n.id]){
   t[n.id]=t[i]+Math.sign(t[i]);queue[tail++]=n.id;
  }
 }
 for(const c of cells){
  const i=c.id,f=features[ids[i]];
  c.h=h[i];c.featureId=ids[i];c.landKind=f.kind;
  c.ocean=f.type==='ocean';c.lake=f.type==='lake';
  c.coastDist=t[i];c.coast=t[i]===1;
  if(c.coast)for(const n of c.near)if(n&&features[ids[n.id]].type==='ocean'){
   c.haven??=n.id;c.harbor++;
  }
 }
}

// Point-up hexagons, odd rows offset east. Heights in metres, rainfall in mm/year.
// Smooth gradient noise on a triangular lattice, sampled in world space.
function terrainField(size,random){
  const gradients=Array.from({length:1024},()=>{
   const a=random()*Math.PI*2;return [Math.cos(a),Math.sin(a)];
  });
  const skew=(Math.sqrt(3)-1)/2,unskew=(3-Math.sqrt(3))/6;
  function contribution(i,j,x,y){
   const t=.5-x*x-y*y;
   if(t<=0)return 0;
   const [a,b]=gradients[(i*311+j*157)&1023];
   return t**4*(a*x+b*y);
  }
  return (x,y)=>{
   x=x/size+31.7;y=y/size+17.3;
   const s=(x+y)*skew,i=Math.floor(x+s),j=Math.floor(y+s);
   x+= (i+j)*unskew-i;y+= (i+j)*unskew-j;
   const a=x>y?1:0,b=1-a;
   return 96*(contribution(i,j,x,y)+contribution(i+a,j+b,x-a+unskew,y-b+unskew)+
    contribution(i+1,j+1,x-1+2*unskew,y-1+2*unskew));
  };
 }
// Subsidence between uplands; leave coasts, ridges and passes intact.
function formBasins(land,scale,random){
 const candidates=[],centers=[],radius=7*scale;
 for(const c of land){
  if(c.coastDist<4*scale||c.ridge||c.height<160||c.height>1400)continue;
  let high=0;
  for(let k=0;k<6;k++){
   let p=c;
   for(let j=0;j<Math.round(4*scale);j++)p=p?.near[k];
   if(p?.height>c.height+150)high++;
  }
  if(high>=3)candidates.push({c,score:high+random()+c.coastDist/(12*scale)});
 }
 for(const {c} of candidates.sort((a,b)=>b.score-a.score)){
  if(centers.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<radius*5))continue;
  centers.push(c);
  const angle=random()*Math.PI,cos=Math.cos(angle),sin=Math.sin(angle);
  for(const p of land){
   if(p.coast||p.ridge||p.featureId!==c.featureId)continue;
   const x=(p.x-c.x)/radius,y=(p.y-c.y)/radius;
   const d=Math.hypot(x*cos+y*sin,1.4*(y*cos-x*sin));
   if(d>=1.4)continue;
   const sink=Math.max(0,1-d*d)**2,rim=Math.max(0,1-Math.abs(d-1)/.4);
   p.height=Math.max(4,Math.round(p.height*(1-.65*sink)+120*rim));
   p.basin=d<.85;
  }
 }
}
// Coastal boundary currents: equatorward along western shores, poleward along eastern ones.
function coastalCurrents(cells,scale){
 const reach=Math.ceil(6*scale);
 function shore(c,k){
  for(let i=0;i<reach;i++){
   c=c.near[k];
   if(!c||c.lake)return 0;
   if(!c.ocean)return 1-i/reach;
  }
  return 0;
 }
 for(const c of cells)if(c.ocean&&-c.coastDist<=reach){
  const east=shore(c,1)+.5*(shore(c,0)+shore(c,2));
  const west=shore(c,4)+.5*(shore(c,3)+shore(c,5));
  const facing=Math.max(-1,Math.min(1,west-east));
  const belt=facing<0 ? .33 : .44;
  c.current=facing*Math.exp(-(((c.lat-belt)/.23)**2));
  if(Math.abs(c.current)<.08)c.current=0;
  else c.currentKind=c.current<0?'寒流':'暖流';
 }
 for(const c of cells)if(c.harbor){
  const anomaly=c.near.reduce((s,n)=>s+(n?.ocean?n.current:0),0)/c.harbor;
  c.marineInfluence=anomaly;
 }
}
function geography(cols, rows, random, {sea='auto', heat=0, rain=1, template='continents'}={}) {
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const seed=random()*4294967296>>>0;
 const scale=rows/112,wind=terrainField(42*scale,random),humidity=terrainField(20*scale,random),localMoisture=terrainField(8*scale,random);
 const cells=Array.from({length:cols*rows},(_,id)=>{
  const q=id%cols,r=Math.floor(id/cols);
  return {id,q,r,x:(q+(r%2)*.5+.5)*Math.sqrt(3),y:1+r*1.5,lat:Math.abs((r+.5)/rows*2-1),
   shade:random(),near:null,h:0,ocean:false,lake:false,shallow:false,featureId:0,landKind:'',
   coastDist:0,coast:false,haven:null,harbor:0,height:0,relief:'',temp:0,rain:0,flux:0,flow:0,basin:false,current:0,currentKind:'',evapotranspiration:0,
   river:false,riverGrade:0,confluence:0,water:false,down:null,spill:0,lakeSources:null,dryEnd:false,endorheic:false,suitability:0,ruralPop:0,road:false,roadKind:0,port:false};
 });
 for(const c of cells){
  const i=c.id,k=c.r%2,left=c.q>0,right=c.q<cols-1;
  const east=k&&!right,west=!k&&!left;
  c.near=[east?null:cells[i-cols+k]??null,right?cells[i+1]:null,east?null:cells[i+cols+k]??null,
   west?null:cells[i+cols+k-1]??null,left?cells[i-1]:null,west?null:cells[i-cols+k-1]??null];
 }
 generateHeightmap(cells,cols,rows,terrainStream(seed^0x84ab313),template,sea,seed);
 for(const c of cells){
  const h=c.h;
  if(!c.ocean)c.height=h>=SEA_LEVEL?(h-18)**2:h?Math.round((h-20)/h*50):-990;
  c.water=c.lake;
 }
 const land=cells.filter(c=>c.height>0),size=cells.length,edges=land.length*6;
 formBasins(land,scale,terrainStream(seed^0x62617369));
 coastalCurrents(cells,scale);
 for(const c of cells){
  c.relief=c.height>2000?'山脉':c.height>950?'丘陵':'平原';
  c.temp=Math.round(30-51*c.lat**1.55+heat+4*wind(c.q,c.r)-Math.max(0,c.height)*.006+2*(c.marineInfluence||0));
 }
 const from=new Int32Array(edges),carry=new Float32Array(edges),wet=new Float32Array(edges);
 const recycle=new Float32Array(size),decay=.954**(1/scale);
 const rates={冰原:0,苔原:.009,荒漠:.004,旱草原:.014,草原:.021,针叶林:.026,阔叶林:.03,雨林:.034,湿地:.039};
 function seasonalRain(season){
  let vapor=new Float32Array(size+1).fill(1),next=vapor.slice(),edge=0;
  const result=new Float32Array(size);
  for(const c of land){
   const i=c.id,lat=1-2*(c.r+.5)/rows,summer=lat*season>0?1:-1;
   const belt=Math.abs(lat-.085*season+.09*wind(c.q,c.r));
   recycle[i]=(c.type ? c.evapotranspiration : .023)/scale*clamp((c.temp+9+summer*6)/30,0,1);
   const west=clamp((belt-.28)/.16,0,1)*clamp((.85-belt)/.16,0,1);
   const monsoon=summer*Math.max(0,1-c.lat/.64)*1.7;
   vapor[i]=0;
   // Warm moist soils return more water through vegetation. Water cells stay saturated.
   const dry=.73-.1*humidity(c.q,c.r);
   result[i]=1650*rain*(1+.64*Math.exp(-((belt/.17)**2))-dry*Math.exp(-(((belt-.34)/.15)**2)))
    *(1+.27*humidity(c.q,c.r)+.17*localMoisture(c.q,c.r));
   const marine=c.marineInfluence||0;
   result[i]*=1+marine*(marine<0 ? .68 : .24);
   let total=0;
   for(let k=0;k<6;k++,edge++){
    const n=c.near[k],lift=clamp((c.height-Math.max(0,n?.height||0))/1800,0,1);
    const inland=clamp(c.coastDist-(n?.coastDist??0),-1,1);
    const w=(.05+.9*(k<3?1-west:west))*(k===1||k===4?.54:.23)*Math.exp(monsoon*inland);
    total+=w;from[edge]=n?.id??size;
    carry[edge]=w*decay*(1-.52*lift);wet[edge]=w*(1+.92*lift);
   }
   for(let j=edge-6;j<edge;j++){carry[j]/=total;wet[j]/=total}
  }
  for(let step=0;step<Math.ceil(55*scale);step++){
   let j=0;
   for(const c of land){
    let sum=0;
    for(const end=j+6;j<end;j++)sum+=vapor[from[j]]*carry[j];
    const cover=Math.min(1,sum*result[c.id]/900);
    next[c.id]=Math.min(1,sum+recycle[c.id]*cover);
   }
   [vapor,next]=[next,vapor];
  }
  edge=0;
  for(const c of land){
   let precip=0;
   for(const end=edge+6;edge<end;edge++)precip+=vapor[from[edge]]*wet[edge];
   result[c.id]*=.14+.86*precip;
  }
  return result;
 }
 // First estimate land cover, then feed its moisture back into both seasons.
function climatePass(){
for(const c of cells){
 c.confluence=0;c.flux=0;c.flow=0;c.river=false;c.riverGrade=0;
 c.down=null;c.spill=0;c.lakeSources=null;c.dryEnd=false;c.endorheic=false;
}
const jan=seasonalRain(-1),jul=seasonalRain(1);
const lakes=new Map();
for(const c of cells)if(c.lake){
 let L=lakes.get(c.featureId);
 if(!L){L={id:c.featureId,cells:[],shores:new Set(),minShore:Infinity,outlet:null,outletLake:null,spill:Infinity,blocked:false,inflow:0,outflow:0,surfaceNet:0,visited:false};lakes.set(c.featureId,L)}
 L.cells.push(c);
 for(const n of c.near)if(n&&n.height>0){
  L.shores.add(n);
  if(n.height<L.minShore)L.minShore=n.height;
 }
}
const heap=new CellHeap(size),order=new Int32Array(land.length),popped=new Uint8Array(size),largestFlow=new Float64Array(size);
const cycle=Array.from({length:12},(_,i)=>Math.cos(i*Math.PI/6));
for(const c of land){
 c.rain=Math.round((jan[c.id]+jul[c.id])/2);
 c.flux=c.rain/1200;
 // Synthetic monthly normals, January first. Coastal sites have milder winters.
 const amplitude=(2+21*c.lat)*(c.coast?.68:1);
 const sign=c.r<rows/2?-1:1;
 const wetSeason=(jan[c.id]-jul[c.id])/Math.max(1,jan[c.id]+jul[c.id]);
 c.monthTemp=cycle.map(v=>c.temp+amplitude*sign*v);
 c.monthRain=cycle.map(v=>c.rain/12*(1+wetSeason*v));
 c.climate=koppen(c.monthTemp,c.monthRain,c.r<rows/2);
 if(c.harbor){
  c.spill=c.height;c.down=c.near.find(n=>n?.ocean);heap.offer(c.id,c.spill);
 }
}
if(!heap.length&&land.length){
 let outlet=land[0];
 for(const c of land)if(c.height<outlet.height&&c.near.includes(null))outlet=c;
 outlet.spill=outlet.height;heap.offer(outlet.id,outlet.spill);
}
let count=0;
const lakeByOutlet=new Map();
while(heap.length){
 const c=cells[heap.pop()];
 popped[c.id]=1;order[count++]=c.id;
 for(const n of c.near){
  if(!n)continue;
  if(n.height>0){
   if(!popped[n.id]){
    const nv=Math.max(c.spill,n.height);
    if(nv<heap.cost[n.id]){n.spill=nv;n.down=c;heap.offer(n.id,nv)}
   }
  }else if(n.lake){
   const L=lakes.get(n.featureId);
   if(!L.visited){
    L.visited=true;L.outlet=c;L.outletLake=n;L.spill=c.spill;
    let cur=c,barrier=c.height,crossedRidge=false,crossedMtn=false;
    while(cur&&cur.height>0){
     if(cur.height>barrier)barrier=cur.height;
     if(cur.ridge)crossedRidge=true;
     if(cur.relief==='山脉')crossedMtn=true;
     cur=cur.down;
    }
    const rise=barrier-L.minShore;
    L.blocked=crossedMtn||(crossedRidge&&rise>=700)||rise>=950;
    if(!lakeByOutlet.has(c.id))lakeByOutlet.set(c.id,[]);
    lakeByOutlet.get(c.id).push(L);
    for(const s of L.shores){
     if(s===c||popped[s.id])continue;
     const nv=Math.max(c.spill,s.height);
     if(nv<=heap.cost[s.id]){
      s.spill=nv;s.down=s.near.find(x=>x?.lake&&x.featureId===L.id);heap.offer(s.id,nv);
     }
    }
   }
  }
 }
}
for(const L of lakes.values()){
 let rSum=0,tSum=0,n=0;
 for(const s of L.shores){rSum+=s.rain;tSum+=s.temp;n++}
 const avgRain=n?rSum/n:0,avgTemp=n?tSum/n:10;
 const lakeRain=L.cells.length*(avgRain/1200);
 const lakeEvap=L.cells.length*Math.max(.05,(avgTemp+10)/35*(avgRain<350?.9:.25));
 L.surfaceNet=lakeRain-lakeEvap;
}
while(count){
 const c=cells[order[--count]],d=c.down,zone=c.climate;
 const outs=lakeByOutlet.get(c.id);
 if(outs){
  for(const L of outs){
   if(L.blocked)continue;
   let out=Math.max(0,L.inflow+L.surfaceNet);
   if(out>=3&&!zone.startsWith('BW'))out=Math.max(out,15);
   L.outflow=out;
   if(out>0){
    c.flux+=out;
    if(out>=15){
     c.confluence+=Math.min(largestFlow[c.id],out);
     largestFlow[c.id]=Math.max(largestFlow[c.id],out);
     (c.lakeSources??=[]).push(L.outletLake);
    }
   }
  }
 }
 let flow=c.flux;
 if(zone.startsWith('BW')){
  const hot=zone==='BWh';
  const loss=(hot?3.5:2.24)+flow*(hot?.125:.075);
  flow=Math.max(0,flow-loss);
 }
 c.flow=c.flux=flow;c.river=!!d&&flow>=15;
 if(c.river)c.riverGrade=flow>=105?3:flow>=42?2:1;
 else{c.confluence=0;c.lakeSources=null}
 if(d){
  if(d.lake){
   const L=lakes.get(d.featureId);
   L.inflow+=flow;d.flux+=flow;
  }else if(d.height>0){
   d.flux+=flow;
   if(c.river){
    d.confluence+=Math.min(largestFlow[d.id],flow);
    largestFlow[d.id]=Math.max(largestFlow[d.id],flow);
   }
  }else{
   d.flux+=flow;
  }
 }
 c.water=c.river||c.near.some(n=>n?.lake);
 const irrigation=c.near.some(n=>n?.lake)?350:c.riverGrade*160;
 const retention=c.basin?Math.min(140,(c.spill-c.height)*.6,c.rain*.25):0;
 const t=c.temp,m=c.rain+irrigation+retention;
 const amplitude=(2+21*c.lat)*(c.coast?.68:1);
 c.oasis=zone.startsWith('BW')&&irrigation>=320&&m>440;
 c.type=zone==='EF'?'冰原':zone==='ET'?'苔原':c.oasis?'草原':zone.startsWith('BW')?'荒漠':zone.startsWith('BS')?'旱草原':
  zone==='Af'||zone==='Am'?'雨林':m>1550&&c.height<300?'湿地':zone==='Aw'?'草原':
  zone.startsWith('D')&&t<7?'针叶林':m>950?'阔叶林':'草原';
 c.evapotranspiration=rates[c.type];
 c.season=Math.round(365*Math.acos(clamp((6-t)/amplitude,-1,1))/Math.PI);
 c.fertility=Math.round(100*clamp(m/1050,0,1)*clamp(1-c.height/3800,0,1)*(c.type==='湿地'?.65:1));
}
for(const c of land)if(c.river&&c.down?.height>0&&!c.down.river)c.dryEnd=true;
for(const L of lakes.values()){
 const endorheic=L.blocked||!L.outlet?.river||!(L.outlet.lakeSources?.includes(L.outletLake));
 for(const p of L.cells)p.endorheic=endorheic;
}
}
 climatePass();
 climatePass();
 return cells;
}

// Köppen–Geiger, 0°C C/D boundary. Summer is Apr–Sep in the northern hemisphere.
function koppen(temp,precip,north=true){
 const sum=a=>a.reduce((s,v)=>s+v,0);
 const avg=sum(temp)/12,low=Math.min(...temp),high=Math.max(...temp),annual=sum(precip);
 const summer=precip.filter((_,i)=>(i>=3&&i<=8)===north);
 const winter=precip.filter((_,i)=>(i>=3&&i<=8)!==north);
 const dryLimit=20*avg+(sum(summer)>=.7*annual?280:sum(winter)>=.7*annual?0:140);
 if(annual<dryLimit)return (annual<dryLimit/2?'BW':'BS')+(avg>=18?'h':'k');
 if(high<10)return high<0?'EF':'ET';
 const driest=Math.min(...precip);
 if(low>=18)return driest>=60?'Af':driest>=100-annual/25?'Am':'Aw';
 const drySummer=Math.min(...summer)<Math.min(40,Math.max(...winter)/3);
 const dryWinter=Math.min(...winter)<Math.max(...summer)/10;
 const moisture=drySummer&&(!dryWinter||sum(summer)<sum(winter))?'s':dryWinter?'w':'f';
 const warmth=high>=22?'a':temp.filter(v=>v>=10).length>=4?'b':low< -38?'d':'c';
 return (low>0?'C':'D')+moisture+warmth;
}

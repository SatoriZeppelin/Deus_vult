// Point-up hexagons, odd rows offset east. Heights in metres, rainfall in mm/year.
function geography(cols, rows, random, {sea=.71, heat=0, rain=1}={}) {
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 // Smooth gradient noise on a triangular lattice, sampled in world space.
 function field(size){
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
 const [continent,bays,detail,warp,fold,wind,humidity]=[40,13,4,25,24,42,20].map(field);
 // Drifting plate centres. Only convergent boundaries receive strong uplift.
 const plates=Array.from({length:16},(_,i)=>{
  const a=random()*2*Math.PI;
  return {x:(i%4+.15+.7*random())*cols/4,y:(Math.floor(i/4)+.15+.7*random())*rows*.866/4,vx:Math.cos(a),vy:Math.sin(a)};
 });
 // Blend crust elevation across plate margins rather than drawing polygon edges.
 for(const p of plates)p.crust=continent(p.x,p.y)>0?.3:-.3;
 function tectonics(x,y){
  let a,b,d1=Infinity,d2=Infinity;
  for(const p of plates){
   const d=(p.x-x)**2+(p.y-y)**2;
   if(d<d1){b=a;d2=d1;a=p;d1=d}else if(d<d2){b=p;d2=d}
  }
  const ex=b.x-a.x,ey=b.y-a.y,len=Math.hypot(ex,ey);
  const convergence=((a.vx-b.vx)*ex+(a.vy-b.vy)*ey)/len;
  const gap=(d2-d1)/(2*len);
  const crust=a.crust+(b.crust-a.crust)*.5*Math.exp(-gap/3);
  const uplift=clamp(.24+.64*convergence,0,1)*Math.exp(-((gap/2.3)**2));
  return {crust,uplift};
 }
 // Warped basin boundaries cut channels through lowlands, leaving some land bridges.
 const channels=field(Math.max(25,cols*.38)),localMoisture=field(8);
 const cells=Array.from({length:cols*rows},(_,id)=>{
  const q=id%cols,r=Math.floor(id/cols),u=q+(r%2)*.5;
  const v=r*Math.sqrt(3)/2;
  const x=u+3*warp(u,v)+.85*bays(u,v),y=v+3*fold(u,v)+.85*bays(v,u);
  const lat=Math.abs((r+.5)/rows*2-1);
  const small=detail(u,v);
  const channel=Math.exp(-((channels(x,y)/(.133*Math.max(1,96/cols)))**2));
  const {crust,uplift}=tectonics(x,y);
  const base=crust+.51*continent(x,y)+.26*bays(x,y)+.1*small-.42*channel;
  const ridge=uplift*(1+.23*small);
  return {id,q,r,x:(u+.5)*Math.sqrt(3),y:1+r*1.5,lat,base,ridge,shade:random()};
 });
 for(const c of cells){
  const k=c.r%2;
  c.near=[[k,-1],[1,0],[k,1],[k-1,1],[-1,0],[k-1,-1]].map(([a,b])=>c.q+a<0||c.q+a>=cols?null:cells[c.id+a+b*cols]);
 }
 // Grow one connected ocean from the deepest basin, without imposing a coastal rim.
 const frontier=[],ocean=[];
 function offer(c){
  if(!c||c.queued)return;
  c.queued=true;
  let lo=0,hi=frontier.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(frontier[mid].base>c.base)lo=mid+1;else hi=mid}
  frontier.splice(lo,0,c);
 }
 offer(cells.reduce((lowest,c)=>c.base<lowest.base?c:lowest));
 const target=Math.round(cells.length*sea);
 let threshold=-Infinity;
 while(ocean.length<target&&frontier.length){
  const c=frontier.pop();c.ocean=true;ocean.push(c);
  threshold=Math.max(threshold,c.base);c.near.forEach(offer);
 }
 // Keep only the deepest enclosed depressions as lakes. They are not ocean area.
 const basins=cells.filter(c=>!c.queued&&c.base<threshold-.04).sort((a,b)=>a.base-b.base);
 for(const c of basins.slice(0,Math.round(cells.length*.008)))c.lake=true;
 for(const c of cells){
  const depth=Math.max(.015,c.base-threshold);
  c.coast=!c.ocean&&!c.lake&&c.near.some(n=>n?.ocean||n?.lake);
  if(c.ocean){
   const shelf=c.near.some(n=>n&&!n.ocean);
   c.height=-Math.round(shelf?30+180*c.shade:clamp(270+(threshold-c.base)*5200,270,6800));
  }else if(c.lake)c.height=-Math.ceil((threshold-c.base)*130);
  else c.height=Math.ceil(depth*1450+Math.min(1,depth*6)*c.ridge*3650);
  c.relief=c.height>2000?'山脉':c.height>950?'丘陵':'平原';
  c.temp=Math.round(30-51*c.lat**1.55+heat+4*wind(c.q,c.r)-Math.max(0,c.height)*.006);
 }
 // Moisture moves along three upwind hex edges. Cross-fade trade winds and westerlies.
 const land=cells.filter(c=>c.height>0);
 let vapor=Float32Array.from(cells,c=>c.height>0?0:1),next=vapor.slice();
 const winds=land.map(c=>{
  const west=clamp((c.lat-.29)/.16,0,1)*clamp((.84-c.lat)/.15,0,1);
  return c.near.map((n,i)=>{
   const w=(i<3?1-west:west)*(i===1||i===4?.54:.23);
   const rise=Math.max(0,c.height-Math.max(0,n?.height||0));
   return {id:n?.id,w,lift:Math.min(1,rise/1800)};
  });
 });
 for(let step=0;step<48;step++){
  for(let i=0;i<land.length;i++){
   const c=land[i];let carried=0,precip=0;
   for(const {id,w,lift} of winds[i]){
    const incoming=w*(vapor[id]??1);
    carried+=incoming*(.956-.48*lift);
    precip+=incoming*(1+.85*lift);
   }
   next[c.id]=carried;
   if(step===47){
    const belt=1+.66*Math.exp(-((c.lat/.16)**2))-.62*Math.exp(-(((c.lat-.33)/.13)**2));
    const moisture=1+.28*humidity(c.q,c.r)+.2*localMoisture(c.q,c.r);
    c.rain=Math.round(1650*rain*belt*moisture*(.16+.84*precip));
    c.flow=c.rain/1200;
   }
  }
  [vapor,next]=[next,vapor];
 }
 // Priority flood: every land tile drains to an earlier tile in the traversal.
 const queue=[],order=[];
 function enqueue(c){
  let lo=0,hi=queue.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(queue[mid].spill>c.spill)lo=mid+1;else hi=mid}
  queue.splice(lo,0,c);
 }
 for(const c of cells)if(c.coast){c.spill=c.height;c.down=c.near.find(n=>n?.height<=0);enqueue(c)}
 while(queue.length){
  const c=queue.pop();order.push(c);
  for(const n of c.near)if(n?.height>0&&!n.down){
   n.spill=Math.max(c.spill,n.height);n.down=c;enqueue(n);
  }
 }
 for(const c of order.reverse()){
  if(c.down.height>0)c.down.flow+=c.flow;
  c.river=c.flow>=15;
  const t=c.temp,m=c.rain+(c.river?230:0);
  // Synthetic monthly normals, January first. Coastal sites have milder winters.
  const amplitude=(2+21*c.lat)*(c.coast?.68:1);
  const summerPeak=c.r<rows/2?6:0;
  const wetSeason=clamp(1.5*wind(c.q,c.r)+.4-.7*c.lat,-.97,.97);
  const cycle=Array.from({length:12},(_,i)=>Math.cos((i-summerPeak)*Math.PI/6));
  c.monthTemp=cycle.map(v=>t+amplitude*v);
  c.monthRain=cycle.map(v=>c.rain/12*(1+wetSeason*v));
  c.climate=koppen(c.monthTemp,c.monthRain,c.r<rows/2);
  const zone=c.climate;
  c.type=zone==='EF'?'冰原':zone==='ET'?'苔原':zone.startsWith('BW')?'荒漠':zone.startsWith('BS')?'旱草原':
   zone==='Af'||zone==='Am'?'雨林':m>1550&&c.height<300?'湿地':zone==='Aw'?'草原':
   zone.startsWith('D')&&t<7?'针叶林':m>950?'阔叶林':'草原';
  c.season=Math.round(365*Math.acos(clamp((6-t)/amplitude,-1,1))/Math.PI);
  c.fertility=Math.round(100*clamp(m/1050,0,1)*clamp(1-c.height/3800,0,1)*(c.type==='湿地'?.65:1));
 }
 return cells;
}

// Connect each settlement to the cheapest earlier settlement or road on its island.
function layRoads(sites){
 const network=new Set(), roads=[];
 for(const start of sites){
  const queue=[[0,start]],cost=new Map([[start,0]]),prev=new Map();
  while(queue.length){
   const [d,c]=queue.pop();
   if(d!==cost.get(c))continue;
   if(network.has(c)){
    for(let n=c;prev.has(n);n=prev.get(n)){
     const p=prev.get(n);roads.push([n,p]);network.add(p);n.road=p.road=true;
    }
    break;
   }
   for(const n of c.near){
    if(!n||n.height<=0)continue;
    const next=d+1+Math.abs(n.height-c.height)/550+(n.river?1:0)+(n.type==='湿地'?2:0);
    if(next>=(cost.get(n)??Infinity))continue;
    cost.set(n,next);prev.set(n,c);
    let i=queue.length;while(i&&queue[i-1][0]<next)i--;
    queue.splice(i,0,[next,n]);
   }
  }
  network.add(start);
 }
 return roads;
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

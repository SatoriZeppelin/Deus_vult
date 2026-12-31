(() => {
'use strict';
const el=id=>document.getElementById(id), canvas=el('chart').querySelector('canvas'), ctx=canvas.getContext('2d');
const dx=Math.sqrt(3);
let cols,rows,W,H;
const terrain={冰原:'#dbe7ec',苔原:'#9ea99b',针叶林:'#507868',阔叶林:'#749658',草原:'#a9b665',旱草原:'#c2a768',荒漠:'#e0bd83',雨林:'#36775a',湿地:'#669789'};
const climates={
 Af:'#12624e',Am:'#229f78',Aw:'#91ce82',BWh:'#dc6841',BWk:'#e99c72',BSh:'#eabe48',BSk:'#f6dd91',
 Csa:'#91882c',Csb:'#bac557',Csc:'#e0e994',Cwa:'#407f36',Cwb:'#74ac44',Cwc:'#aed460',Cfa:'#198e9d',Cfb:'#5fbfc5',Cfc:'#a1e1da',
 Dsa:'#9071a3',Dsb:'#a38bc4',Dsc:'#c6a5df',Dsd:'#e7cafa',Dwa:'#68478a',Dwb:'#8567bb',Dwc:'#a998ed',Dwd:'#d7ccff',
 Dfa:'#254782',Dfb:'#426eb5',Dfc:'#719bdd',Dfd:'#acccf2',ET:'#bbc5ca',EF:'#f3f7ff'
};
function climateName(code){
 const name={Af:'热带雨林',Am:'热带季风',Aw:'热带草原',BWh:'热沙漠',BWk:'冷沙漠',BSh:'热半干旱',BSk:'冷半干旱',ET:'苔原',EF:'冰原'}[code];
 if(name)return code+' '+name;
 return code+' '+(code[0]==='C'?'温带':'大陆性')+({s:'夏干',w:'冬干',f:'湿润'}[code[1]])+({a:'热夏',b:'暖夏',c:'凉夏',d:'严冬'}[code[2]]);
}
let climateLegend;
let focusMain=null,era=12;
const historical=()=>layer===1&&era!==12;
const snapshot=()=>cultures.frames[era];
const localMix=c=>era===12?c.cultureMix:cultureCell(snapshot(),c).mix;
let cultures=[];
const kinds=['城市','城镇','村庄'],marks=['◆','■','●'],steps=[1,2.5,6];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const corners=Array.from({length:6},(_,i)=>[Math.sin(i*Math.PI/3),-Math.cos(i*Math.PI/3)]);
const tile=new Path2D();corners.forEach(([x,y])=>tile.lineTo(x,y));tile.closePath();
let routes=[],seaRoutes=[],legendLayer=-1;
let realms=[];
let nameMode=0;
function applyNames(){
 for(const k of cultures)k.name=nameMode?k.phonetic:k.meaning;
 for(const c of sites)c.name=nameMode?c.phonetic:c.meaning;
 for(const r of realms)r.name=nameMode?r.phonetic:r.meaning;
 legendLayer=-1;
}
const wild='#a49e8b';
el('mapKey').open=innerWidth>850;
el('overlays').onchange=()=>draw();
let cells,sites,markers=[],selected,layer=0,level=0,zoom=1,cx,cy,w,h,scale,dpr;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const chunks=new Map();
const chunkSize=512,maxChunks=64;
let frame=0,wheelTimer=0,previewFactor=1,previewGrid=false;
const zoomFactor=()=>2**Math.round(Math.log2(zoom));
const showGrid=()=>wheelTimer?previewGrid:level===2;
function generate(seed){
 const seedText=String(seed).toUpperCase();
 if(!/^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{8}$/.test(seedText)){el('seed').reportValidity();return}
 el('seed').value=seedText;era=12;focusMain=null;el('era').value=12;
 chunks.clear();
 clearTimeout(wheelTimer);wheelTimer=0;
 [cols,rows]=el('mapSize').value.split('x').map(Number);
 W=(cols+.5)*dx;H=rows*1.5+.5;
 let state=2166136261;
 for(const ch of seedText)state=Math.imul(state^ch.codePointAt(0),16777619);
 const random=terrainStream(state);
 const sea=el('sea').value;
 cells=geography(cols,rows,random,{template:el('template').value,sea:sea==='auto'?'auto':+sea,heat:+el('heat').value,rain:+el('rain').value});
 const land=cells.filter(c=>c.height>0);
 const present=new Set(land.map(c=>c.climate));
 climateLegend=Object.fromEntries(Object.entries(climates).filter(([code])=>present.has(code)).map(([code,color])=>[climateName(code),color]));
 legendLayer=-1;
 scoreCells(cells,land);
 sites=placeSettlements(cells,land,terrainStream(state^0x1da21));
 const network=layRoutes(sites,cells);
 cultures=evolveCultures(cells,sites,terrainStream(state^0x562f00),network,terrainStream(state^0x5aa917));
 if(sites.some(c=>!c.population)){
  for(const c of cells){c.road=false;c.shipping=false;if(c.rank!=null&&!c.population)c.port=false}
  sites=sites.filter(c=>c.population);
  ({roads:routes,seaRoutes}=layRoutes(sites,cells));
 }else ({roads:routes,seaRoutes}=network);
 const totals=[0,0,0];
 for(const c of sites)totals[c.rank]++;
 const percent=key=>(100*cells.filter(c=>c[key]).length/cells.length).toFixed(1)+'%';
 realms=settleRealms(sites,cells);
 nameWorld(land,sites,cultures,realms,terrainStream(state^0x57a37b19));
 el('lineage').value='';
 applyNames();
 el('stats').textContent=`海洋 ${percent('ocean')} · 湖泊 ${percent('lake')} · `+totals.map((n,i)=>`${n} ${kinds[i]}`).join(' · ')+` · ${sites.filter(c=>c.port).length} 港口 · 总人口 ${land.reduce((n,c)=>n+c.ruralPop+(c.population||0),0).toLocaleString()} 人`;
 selected=null;inspect();fit();
}
const mainLabel=m=>m.strong?`★${m.name}`:m.name;
function historyText(){
 const frame=snapshot(),k=cultures[+el('lineage').value];
 const pos=id=>`[${cells[id].q+1}, ${cells[id].r+1}]`;
 if(!k||k.born>frame.year){el('chronicle').textContent='暂无记录';return}
 const related=ids=>ids?.map(i=>cultures[i].name).join('、');
 const events=k.events.filter(e=>e.year<=frame.year).map(e=>[
  `${e.year}年`,e.type,related(e.related),e.rite,e.source!=null&&`${pos(e.source)} →`,pos(e.cell),e.count&&`${e.count}人`
 ].filter(Boolean).join(' '));
 el('chronicle').textContent=[`${cultures.groups[k.group].name}组 › ${mainLabel(cultures.mains[k.main])} › ${k.name}`,
  frame.pop[k.id]?`${frame.pop[k.id].toLocaleString()}人 · 核心 ${pos(frame.cores[k.id])}`:'已消亡',
  frame.customs[k.id],...events].join('\n');
}
function cultureLegend(){
 const f=snapshot(),list=el('lineage'),prior=list.value;
 list.innerHTML=cultures.filter(k=>k.born<=f.year).map(k=>`<option value="${k.id}">${mainLabel(cultures.mains[k.main])} › ${k.name}${f.pop[k.id]?'':'（消亡）'}</option>`).join('');
 list.value=prior!==''&&cultures[prior]?.born<=f.year?prior:'0';historyText();
 el('eraLabel').textContent=era===12?'当代':`距今 ${1200-f.year} 年`;
 const main=cultures.mains[focusMain];
 el('focusLabel').textContent=main?`${cultures.groups[main.group].name}组 › ${mainLabel(main)}${main.strong?'（强势文化）':''} · 亚文化`:'★ 强势文化 · 斜线表示混居 · 点击陆格查看亚文化';
 const entries=[];
 if(main){
  for(const id of main.children)if(f.pop[id])entries.push([cultures[id].name,cultures[id].detailColor]);
  entries.push(['其他主文化','#888984']);
 }else for(const g of cultures.groups)for(const id of g.members){
  const m=cultures.mains[id];if(m.children.some(i=>f.pop[i]))entries.push([`${g.name}组 · ${mainLabel(m)}`,m.color]);
 }
 return Object.fromEntries([...entries,['无人定居',wild]]);
}
function updateCulture(k){
 focusMain=k?.main??null;
 if(k)el('lineage').value=k.id;
 legendLayer=-1;chunks.clear();inspect();draw();
}
el('unfocus').onclick=()=>updateCulture(null);
el('lineage').onchange=historyText;
el('era').oninput=()=>{era=+el('era').value;updateCulture(null)};
function inspect(){
 const c=selected;
 const panel=el('inspect');
 if(!c){panel.textContent='点选查看地貌与聚落 · 拖动平移 · 滚轮缩放';return}
 const position=`[${c.q+1}, ${c.r+1}]`;
 if(c.height<=0){
  const type=c.lake?`湖泊（${c.landKind}）`:c.shallow?'浅海':'深海';
  panel.textContent=`${position} ${type} · 水深 ${-c.height} 米`+(c.shipping&&!historical()?' · 航线':'');
  return;
 }
 if(layer===1){
  const f=snapshot(),{mix,urban,rural,ruralCount}=cultureCell(f,c),leaf=dominantBranch(cultures,mix);
  const label=a=>a.map(p=>`${cultures[p.id].name} ${(p.weight*100).toFixed(1)}%`).join(' · ');
  panel.textContent=[position+' '+(era===12?'当代':`距今 ${1200-f.year} 年`),
   leaf?`${cultures.groups[leaf.group].name}文化组 › ${mainLabel(cultures.mains[leaf.main])}主文化 › ${leaf.name}亚文化`:'无人定居',
   leaf&&`${leaf.archetype} · ${f.customs[leaf.id]}`,
   urban.length&&`聚落 ${urban.reduce((s,p)=>s+p.count,0)}人 · ${label(urban)}`,
   ruralCount&&`乡村 ${ruralCount}人 · ${label(rural)}`].filter(Boolean).join('\n');return;
 }
 const k=cultures[c.culture],realm=c.realm;
 const area=[c.region,c.feature].filter(Boolean).map(n=>n[nameMode]);
 const shore=c.harbor===1?'天然良港':c.harbor?'海湾':c.coast?'湖岸':'';
 const lines=[
  [position,c.landKind,...area,shore,c.port?'港口':''].filter(Boolean).join(' · '),
  c.name&&`${c.name}（${c.capital?'★ 首都':kinds[c.rank]}） · ${c.trade} · ${c.nameOrigin} · ${c.population.toLocaleString()} 人`,
  `乡村人口 ${c.ruralPop.toLocaleString()} · 总人口 ${(c.ruralPop+(c.population||0)).toLocaleString()} · 宜居度 ${c.suitability}%`,
  k&&`${k.name}文化 · ${k.archetype} · ${k.custom}`,
  realm?`${realm.name} · ${realm.shared?'分权共都':'首都'} ${realm.seats.map(s=>s.name).join('、')}`:'无主之地',
  [c.type,c.relief,c.road?'道路':'',c.confluence?'河流交汇':c.river?'河流':'',`海拔 ${c.height} 米`].filter(Boolean).join(' · '),
  `柯本 ${climateName(c.climate)} · 年均 ${c.temp}°C · 年降水 ${c.rain} mm`,
  `生长季 ${c.season} 天 · 肥力 ${c.fertility}%`
 ];
 panel.textContent=lines.filter(Boolean).join('\n');
}
function fit(){cx=W/2;cy=H/2;zoom=1;draw()}
function resize(){
 if(el('atlas').hidden)return;
 w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.floor(w*dpr))canvas.width=w*dpr;
 if(canvas.height!==Math.floor(h*dpr))canvas.height=h*dpr;
 draw();
}
function inBounds(left,top,right,bottom){
 const result=[];
 const q0=Math.max(0,Math.floor(left/dx)-1),q1=Math.min(cols-1,Math.ceil(right/dx));
 const r0=Math.max(0,Math.floor(top/1.5)-1),r1=Math.min(rows-1,Math.ceil(bottom/1.5));
 for(let r=r0;r<=r1;r++)for(let q=q0;q<=q1;q++){
  const c=cells[r*cols+q];
  if(c.x>=left&&c.x<=right&&c.y>=top&&c.y<=bottom)result.push(c);
 }
 return result;
}
function draw(){
 if(!cells||!w)return;
 scale=Math.min(w/W,h/H)*zoom;level=zoom<1.7?0:zoom<3.7?1:2;
 if(!frame)frame=requestAnimationFrame(render);
}
function render(){
 frame=0;
 if(el('atlas').hidden||!w||!h)return;
 el('ratio').value=Number(zoom.toFixed(2))+'×';
 for(const [id,index] of [['zoomSteps',steps.indexOf(zoom)],['layers',layer],['namesMode',nameMode]])Array.from(el(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
 if(legendLayer!==layer){
  legendLayer=layer;
  el('cultureTools').hidden=layer!==1;
  const legend=layer===3?Object.fromEntries([...realms.map(r=>[r.name,r.color]),['无主之地',wild]]):layer===1?cultureLegend():layer===2?climateLegend:{...terrain,湖泊:'#609dae',浅海:'#51969e',深海:'#244b66'};
  el('legend').style.gridTemplateColumns=layer>=2?'1fr':'';
  el('legend').innerHTML=Object.entries(legend).map(([k,v])=>`<span><i style="background:${v}"></i>${k}</span>`).join('');
 }
 const show=['cities','towns','villages'].map(id=>el(id).checked);
 const capitals=el('capitals').checked;
 const shown=c=>!historical()&&(c.capital?capitals:show[c.rank]&&(c.rank<=level||c===selected));
 ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
 paintChunks();
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineCap='round';
 ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-cx,-cy);ctx.lineJoin='round';
 const visible=c=>Math.abs(c.x-cx)<w/scale/2+2&&Math.abs(c.y-cy)<h/scale/2+2;
 const holdings=new Map();
 if(layer===3&&el('realmNames').checked){
  for(const c of inBounds(cx-w/scale/2-2,cy-h/scale/2-2,cx+w/scale/2+2,cy+h/scale/2+2)){
   if(!c.realm)continue;
   if(!holdings.has(c.realm))holdings.set(c.realm,[]);
   holdings.get(c.realm).push(c);
  }
 }
 drawMarkers(visible,shown,holdings);
}
function paintChunks(){
 const shipping=!historical()&&el('seaRoutes').checked,roads=!historical()&&el('roads').checked,rivers=el('rivers').checked;
 const factor=wheelTimer?Math.min(previewFactor,zoomFactor()):zoomFactor();
 const density=Math.min(w/W,h/H)*dpr*factor;
 const unit=chunkSize/density,ratio=scale*dpr/density;
 const prefix=[layer,showGrid(),roads,rivers,shipping,density,dpr].join(':');
 const left=cx-w/(2*scale),top=cy-h/(2*scale);
 const endX=Math.min(W,left+w/scale),endY=Math.min(H,top+h/scale);
 for(let j=Math.max(0,Math.floor(top/unit));j*unit<endY;j++){
  for(let i=Math.max(0,Math.floor(left/unit));i*unit<endX;i++){
   const key=`${prefix}:${i}:${j}`;
   let image=chunks.get(key);
   if(image)chunks.delete(key);
   else image=makeChunk(i*unit,j*unit,unit,density,roads,rivers,shipping);
   chunks.set(key,image);
   if(chunks.size>maxChunks)chunks.delete(chunks.keys().next().value);
   const x=(i*unit-left)*scale*dpr,y=(j*unit-top)*scale*dpr;
   const size=chunkSize*ratio;
   ctx.drawImage(image,2,2,chunkSize,chunkSize,Math.round(x),Math.round(y),
    Math.round(x+size)-Math.round(x),Math.round(y+size)-Math.round(y));
  }
 }
}
function makeChunk(x,y,unit,density,roads,rivers,shipping){
 const image=document.createElement('canvas');
 image.width=image.height=chunkSize+4;
 const ctx=image.getContext('2d');
 ctx.setTransform(density,0,0,density,2-x*density,2-y*density);
 ctx.lineJoin=ctx.lineCap='round';
 const scale=density/dpr,pad=2+5/scale;
 const cells=inBounds(x-pad,y-pad,x+unit+pad,y+unit+pad);
 const visible=c=>c.x>=x-pad&&c.x<=x+unit+pad&&c.y>=y-pad&&c.y<=y+unit+pad;
 const coast=new Path2D(),border=new Path2D();
 for(const c of cells){
  const sea=c.height<=0;
  ctx.save();ctx.translate(c.x,c.y);
  const bands=layer===1&&!sea?culturePaint(cultures,localMix(c),focusMain):[];
  const color=c.lake?'#609dae':sea?(c.shallow?'#51969e':'#244b66'):layer===3?(c.realm?.color??wild):layer===1?(bands[0]?.color??wild):layer===2?climates[c.climate]:terrain[c.type];
  ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=1/scale;ctx.stroke(tile);ctx.fill(tile);
  if(bands.length>1){
   ctx.save();ctx.clip(tile);ctx.rotate(Math.PI/4);
   const period=clamp(8/scale,.27,1.05);
   let offset=-2-((c.x+c.y)/Math.SQRT2)%period;
   for(const part of bands.slice(1)){
    const width=period*part.weight;ctx.fillStyle=part.color;
    for(let x=offset;x<2;x+=period)ctx.fillRect(x,-2,width,4);
    offset+=width;
   }
   ctx.restore();
  }
  if(showGrid()){ctx.strokeStyle='#11272959';ctx.lineWidth=.85/scale;ctx.stroke(tile)}
  if(!sea)c.near.forEach((n,i)=>{
   const edge=n?.height<=0?coast:layer===3&&n&&n.realm!==c.realm?border:null;
   if(edge){const [a,b]=corners[i],[x,y]=corners[(i+1)%6];edge.moveTo(c.x+a,c.y+b);edge.lineTo(c.x+x,c.y+y)}
  });
  ctx.restore();
 }
 if(shipping){
  ctx.save();ctx.beginPath();
  for(const path of seaRoutes){
   if(!path.some(visible))continue;
   ctx.moveTo(path[0].x,path[0].y);
   for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);
  }
  ctx.lineWidth=Math.max(.075,1.2/scale);ctx.strokeStyle='#caefe6ad';
  ctx.setLineDash([4/scale,3/scale]);ctx.stroke();ctx.restore();
 }
 for(const [color,width] of [['#d7efd995',3],['#293e3c',1.2]]){ctx.strokeStyle=color;ctx.lineWidth=width/scale;ctx.stroke(coast)}
 if(layer===3){ctx.strokeStyle='#322936bb';ctx.lineWidth=1.4/scale;ctx.stroke(border)}
 ctx.lineCap='round';
 if(rivers)for(const c of cells)if(c.river){
  ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.down.x,c.down.y);
  const width=Math.max(1/scale,Math.min(.36,.055+.013*Math.sqrt(c.flow)));
  ctx.lineWidth=width+1/scale;ctx.strokeStyle='#244659a6';ctx.stroke();
  ctx.lineWidth=width;ctx.strokeStyle='#73c5e2';ctx.stroke();
 }
 if(roads){
  ctx.save();ctx.beginPath();
  for(const [a,b] of routes)if(visible(a)||visible(b)){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)}
  ctx.strokeStyle='#5c3f29bb';ctx.lineWidth=Math.max(.14,1.8/scale);ctx.stroke();
  ctx.strokeStyle='#f6d395';ctx.lineWidth=Math.max(.07,.9/scale);ctx.setLineDash([.39,.19]);ctx.stroke();ctx.restore();
 }
 return image;
}
function drawMarkers(visible,shown,holdings){
 if(selected){ctx.save();ctx.translate(selected.x,selected.y);ctx.strokeStyle='#fff8a4';ctx.lineWidth=2/scale;ctx.stroke(tile);ctx.restore()}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
 markers=sites.filter(c=>visible(c)&&shown(c)).map(c=>({c,x:(c.x-cx)*scale+w/2,y:(c.y-cy)*scale+h/2}));
 markers.sort((a,b)=>Number(!!b.c.capital)-Number(!!a.c.capital));
 const labels=[];
 if(layer===3&&el('realmNames').checked){
  ctx.font=`bold ${w<620?12:16}px serif`;ctx.lineWidth=3;ctx.strokeStyle='#fff4d6';ctx.fillStyle='#281e26';
  for(const [realm,tiles] of [...holdings].sort((a,b)=>b[1].length-a[1].length)){
   const half=ctx.measureText(realm.name).width/2+4;
   let best=Infinity,anchor;
   const center=tiles.reduce((p,t)=>({x:p.x+t.x/tiles.length,y:p.y+t.y/tiles.length}),{x:0,y:0});
   for(const t of tiles){
    const x=(t.x-cx)*scale+w/2,ty=(t.y-cy)*scale+h/2;
    if(x<half||x>w-half||ty<12||ty>h-12||labels.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.ty-ty)<21))continue;
    const score=distance(t,center)*scale+(markers.some(p=>Math.abs(p.x-x)<half+6&&Math.abs(p.y-ty)<17)?1000:0);
    if(score<best){best=score;anchor={x,ty,half}}
   }
   if(!anchor)continue;
   labels.push(anchor);ctx.strokeText(realm.name,anchor.x,anchor.ty);ctx.fillText(realm.name,anchor.x,anchor.ty);
  }
 }
 for(const m of markers){
  const {c,x,y}=m;
  const mark=c.capital?'★':marks[c.rank];
  ctx.font=`bold ${c.capital?21:[17,13,11][c.rank]}px serif`;ctx.lineWidth=3;ctx.strokeStyle='#241c23';ctx.fillStyle=c.realm?.color??wild;
  ctx.strokeText(mark,x,y);ctx.fillText(mark,x,y);
  if(!el('labels').checked||(layer===3&&!level))continue;
  const ty=y+17;
  ctx.font=`bold ${c.rank?12:14}px serif`;const half=ctx.measureText(c.name).width/2+3;
  if(markers.some(p=>p!==m&&Math.abs(p.x-x)<half+6&&Math.abs(p.y-ty)<14)||labels.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.ty-ty)<19))continue;
  labels.push({x,ty,half});m.ty=ty;m.half=half;
  ctx.strokeStyle='#fff0c9';ctx.fillStyle='#301e1b';ctx.lineWidth=3;
  ctx.strokeText(c.name,x,ty);ctx.fillText(c.name,x,ty);
 }
}
function magnify(z,x=0,y=0){z=clamp(z,1,Math.max(16,cols/6));const f=(1-zoom/z)/scale;cx=clamp(cx+x*f,0,W);cy=clamp(cy+y*f,0,H);zoom=z;if(z===1)fit();else draw()}
function buttons(id,fn){Array.from(el(id).children).forEach((b,i)=>b.onclick=()=>fn(i))}
buttons('layers',i=>{layer=i;updateCulture(null)});buttons('zoomSteps',i=>{if(selected){cx=selected.x;cy=selected.y}magnify(steps[i])});
buttons('namesMode',i=>{nameMode=i;applyNames();inspect();draw()});
Array.from(el('zoom').querySelectorAll('button')).forEach((b,i)=>b.onclick=()=>i===2?fit():magnify(zoom*(i?1/1.4:1.4)));
canvas.onwheel=e=>{
 e.preventDefault();
 if(!wheelTimer){previewFactor=zoomFactor();previewGrid=level===2}
 clearTimeout(wheelTimer);
 wheelTimer=setTimeout(()=>{wheelTimer=0;draw()},120);
 magnify(zoom*Math.exp(-e.deltaY*.002),e.offsetX-w/2,e.offsetY-h/2);
};
let drag;
canvas.onpointerdown=e=>{if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx,cy}};
canvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(Math.hypot(x,y)>4)drag.moved=true;
 if(drag.moved){cx=clamp(drag.cx-x/scale,0,W);cy=clamp(drag.cy-y/scale,0,H);draw()}
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{
 if(!drag||!e.isPrimary)return;
 if(!drag.moved){const x=cx+(e.offsetX-w/2)/scale,y=cy+(e.offsetY-h/2)/scale;
  const hit=markers.find(m=>Math.hypot(m.x-e.offsetX,m.y-e.offsetY)<10||(Math.abs(m.x-e.offsetX)<m.half&&Math.abs(m.ty-e.offsetY)<8));
  const cell=inBounds(x-1,y-1,x+1,y+1).find(c=>Math.abs(x-c.x)<=dx/2&&Math.abs(y-c.y)+Math.abs(x-c.x)/dx<=1);
  selected=layer===1?cell:hit?.c||cell;
  if(layer===1)updateCulture(selected?.height>0?dominantBranch(cultures,localMix(selected)):null);
  else {inspect();draw()}}
 drag=null;
};
el('seeds').onsubmit=e=>{e.preventDefault();generate(el('seed').value)};
el('seed').oninput=e=>{e.target.value=e.target.value.toUpperCase()};
el('shuffle').onclick=()=>{
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';let seed;
 do seed=Array.from({length:8},()=>chars[Math.floor(Math.random()*36)]).join('');while(!/[A-Z]/.test(seed)||!/[0-9]/.test(seed));
 generate(seed);
};
el('atlas-open').onclick=()=>{el('home').hidden=true;el('atlas').hidden=false;resize();if(!cells)generate(el('seed').value)};
el('atlas-back').onclick=()=>{el('atlas').hidden=true;el('home').hidden=false;el('atlas-open').focus()};
el('climateControls').onchange=()=>generate(el('seed').value);
new ResizeObserver(resize).observe(el('chart'));
window.addEventListener('resize',resize);
})();

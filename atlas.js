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
const colors=['#bc7263','#8ba976','#deb870','#998ab4','#75ada9','#db927b','#90a1c3','#c7bc96','#8db679','#cc8897','#baa459','#85b8c7'];
let cultures=[];
const kinds=['城市','城镇','村庄'],marks=['◆','■','●'],steps=[1,2.5,6];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const corners=Array.from({length:6},(_,i)=>[Math.sin(i*Math.PI/3),-Math.cos(i*Math.PI/3)]);
const tile=new Path2D();corners.forEach(([x,y])=>tile.lineTo(x,y));tile.closePath();
let routes=[],legendLayer=-1;
let realms=[];
let nameMode=0;
function applyNames(){
 for(const c of sites)c.name=nameMode?c.phonetic:c.meaning;
 for(const r of realms)r.name=nameMode?r.phonetic:r.meaning;
 legendLayer=-1;
}
const wild='#a49e8b';
el('mapKey').open=innerWidth>850;
el('overlays').onchange=()=>draw();
let cells,sites,markers=[],selected,layer=0,level=0,zoom=1,cx,cy,w,h,scale,dpr;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function generate(seed){
 [cols,rows]=el('mapSize').value.split('x').map(Number);
 W=(cols+.5)*dx;H=rows*1.5+.5;
 let state=2166136261;
 for(const ch of seed)state=Math.imul(state^ch.codePointAt(0),16777619);
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 cells=geography(cols,rows,random,{sea:+el('sea').value,heat:+el('heat').value,rain:+el('rain').value});
 const land=cells.filter(c=>c.height>0);
 const present=new Set(land.map(c=>c.climate));
 climateLegend=Object.fromEntries(Object.entries(climates).filter(([code])=>present.has(code)).map(([code,color])=>[climateName(code),color]));
 legendLayer=-1;
 sites=[];
 const candidates=land.filter(c=>c.type!=='冰原'&&c.relief!=='山脉');
 for(const c of candidates){
  c.score=random()+.2*c.coast+.32*c.river+.003*c.fertility+.0006*c.season-.012*Math.abs(c.temp-17)-.18*(c.relief==='丘陵');
 }
 candidates.sort((a,b)=>b.score-a.score);
 const totals=[];
 for(const [rank,spacing] of [17,8,4].entries()){
  const target=rank===0?Math.round(cols*rows/448):Math.round(candidates.length/(rank===1?75:17));
  let count=0;
  for(const c of candidates){
   if(count>=target)break;
   if(sites.some(s=>distance(s,c)<spacing))continue;
   c.rank=rank;c.population=[9000,1300,80][rank]+Math.floor(random()*[41000,6500,870][rank]);
   sites.push(c);count++;
  }
  totals.push(count);
 }
 // Naming retries must not shift culture origins or political generation.
 let nameState=state^0x57a37b19;
 nameSites(sites,()=>((nameState=Math.imul(nameState,1664525)+1013904223>>>0)/4294967296));
 // Cultural influence fades with distance; shared terrain and maritime contact extend it.
 cultures=generateCultures(sites,random,colors.length);
 const origins=cultures.map(k=>k.origin);
 for(const c of land){
  let best=Infinity;
  origins.forEach((s,i)=>{
   const cost=distance(c,s)*(c.type===s.type?.8:1)*(c.coast&&s.coast?.84:1);
   if(cost<best){best=cost;c.culture=i}
  });
 }
 sites.forEach(c=>{
  c.trade=c.coast?'渔业':c.relief==='丘陵'?'采矿':c.river?'河运':c.type.endsWith('林')?'林业':({荒漠:'商贸',苔原:'狩猎',旱草原:'放牧'}[c.type]||'农耕');
 });
 routes=layRoads(sites);
 realms=settleRealms(sites,random,cultures);
 applyNames();
 const percent=key=>(100*cells.filter(c=>c[key]).length/cells.length).toFixed(1)+'%';
 el('stats').textContent=`海洋 ${percent('ocean')} · 湖泊 ${percent('lake')} · `+totals.map((n,i)=>`${n} ${kinds[i]}`).join(' · ')+` · ${sites.reduce((n,c)=>n+c.population,0).toLocaleString()} 人`;
 selected=null;inspect();fit();
}
function inspect(){
 const c=selected;
 const site=c?.name?`${c.name}（${c.capital?'★ 首都':kinds[c.rank]}） · ${c.population.toLocaleString()} 人 · ${c.trade} · `:'';
 const allegiance=c?.realm?`${c.name?'效忠':'归属'}：${c.realm.name} · ${c.realm.shared?'分权共都':'首都'}：${c.realm.seats.map(s=>s.name).join('、')}`:'无主之地';
 el('inspect').textContent=!c?'点选查看选址条件 · 拖动平移 · 滚轮缩放':`[${c.q+1}, ${c.r+1}] `+(c.height<=0?`${c.lake?'湖泊':'海洋'} · 水深 ${-c.height} 米`:
 `${site}${cultures[c.culture]?.name??'未定'}文化 · ${cultures[c.culture]?.custom??'无聚落'}\n${allegiance}\n${c.type} / ${c.relief}${c.road?' / 道路':''}${c.river?' / 河流':''}${c.coast?' / 沿岸':''} · 海拔 ${c.height} m\n柯本 ${climateName(c.climate)} · 年均 ${c.temp}°C · 年降水 ${c.rain} mm\n生长季 ${c.season} 天 · 肥力 ${c.fertility}%`);
}
function fit(){cx=W/2;cy=H/2;zoom=1;draw()}
function resize(){if(el('atlas').hidden)return;w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2);canvas.width=w*dpr;canvas.height=h*dpr;draw()}
function draw(){
 if(!cells||!w)return;
 scale=Math.min(w/W,h/H)*zoom;level=zoom<1.7?0:zoom<3.7?1:2;
 el('ratio').value=Number(zoom.toFixed(2))+'×';
 for(const [id,index] of [['zoomSteps',steps.indexOf(zoom)],['layers',layer],['namesMode',nameMode]])Array.from(el(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
 if(legendLayer!==layer){
  legendLayer=layer;
  const legend=layer===3?Object.fromEntries([...realms.map(r=>[r.name,r.color]),['无主之地',wild]]):layer===1?Object.fromEntries(cultures.map((k,i)=>[k.name,colors[i]])):layer===2?climateLegend:{...terrain,湖泊:'#609dae',浅海:'#51969e',近海:'#386f85',深海:'#244b66'};
  el('legend').style.gridTemplateColumns=layer>=2?'1fr':'';
  el('legend').innerHTML=Object.entries(legend).map(([k,v])=>`<span><i style="background:${v}"></i>${k}</span>`).join('');
 }
 const show=['cities','towns','villages'].map(id=>el(id).checked);
 const capitals=el('capitals').checked;
 const shown=c=>c.capital?capitals:show[c.rank]&&(c.rank<=level||c===selected);
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 ctx.lineCap='round';
 ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-cx,-cy);ctx.lineJoin='round';
 const visible=c=>Math.abs(c.x-cx)<w/scale/2+2&&Math.abs(c.y-cy)<h/scale/2+2;
 const coast=new Path2D(),border=new Path2D(),holdings=new Map();
 for(const c of cells){
  if(!visible(c))continue;
  const sea=c.height<=0;
  ctx.save();ctx.translate(c.x,c.y);
  const color=c.lake?'#609dae':sea?(c.height>-230?'#51969e':c.height>-760?'#386f85':'#244b66'):layer===3?(c.realm?.color??wild):layer===1?colors[c.culture]:layer===2?climates[c.climate]:terrain[c.type];
  if(layer===3&&c.realm){
   if(!holdings.has(c.realm))holdings.set(c.realm,[]);
   holdings.get(c.realm).push(c);
  }
  ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=1/scale;ctx.stroke(tile);ctx.fill(tile);
  // Land uses the legend color directly; relief is reported in the selected cell.
  if(sea){
   const shade=(c.shade-.5)*.085;
   ctx.fillStyle=shade>0?`rgba(255,247,189,${shade})`:`rgba(30,21,10,${-shade})`;ctx.fill(tile);
  }
  if(level===2){ctx.strokeStyle='#11272959';ctx.lineWidth=.85/scale;ctx.stroke(tile)}
  if(!sea){
   c.near.forEach((n,i)=>{
    const edge=n?.height<=0?coast:layer===3&&n&&n.realm!==c.realm?border:null;
    if(edge){const [a,b]=corners[i],[x,y]=corners[(i+1)%6];edge.moveTo(c.x+a,c.y+b);edge.lineTo(c.x+x,c.y+y)}
   });
  }
  ctx.restore();
 }
 for(const [color,width] of [['#d7efd995',3],['#293e3c',1.2]]){ctx.strokeStyle=color;ctx.lineWidth=width/scale;ctx.stroke(coast)}
 if(layer===3){ctx.strokeStyle='#322936bb';ctx.lineWidth=1.4/scale;ctx.stroke(border)}
 ctx.lineCap='round';
 if(el('rivers').checked)for(const c of cells)if(c.river&&visible(c)){
  ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.down.x,c.down.y);
  const width=Math.max(1/scale,Math.min(.36,.055+.013*Math.sqrt(c.flow)));
  ctx.lineWidth=width+1/scale;ctx.strokeStyle='#244659a6';ctx.stroke();
  ctx.lineWidth=width;ctx.strokeStyle='#73c5e2';ctx.stroke();
 }
 if(el('roads').checked){
  ctx.save();ctx.beginPath();
  for(const [a,b] of routes)if(visible(a)||visible(b)){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)}
  ctx.strokeStyle='#5c3f29bb';ctx.lineWidth=Math.max(.14,1.8/scale);ctx.stroke();
  ctx.strokeStyle='#f6d395';ctx.lineWidth=Math.max(.07,.9/scale);ctx.setLineDash([.39,.19]);ctx.stroke();ctx.restore();
 }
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
  ctx.font=`bold ${c.capital?21:[17,13,11][c.rank]}px serif`;ctx.lineWidth=3;ctx.strokeStyle='#241c23';ctx.fillStyle=c.realm.color;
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
buttons('layers',i=>{layer=i;draw()});buttons('zoomSteps',i=>{if(selected){cx=selected.x;cy=selected.y}magnify(steps[i])});
buttons('namesMode',i=>{nameMode=i;applyNames();inspect();draw()});
Array.from(el('zoom').querySelectorAll('button')).forEach((b,i)=>b.onclick=()=>i===2?fit():magnify(zoom*(i?1/1.4:1.4)));
canvas.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.002),e.offsetX-w/2,e.offsetY-h/2)};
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
  const cell=cells.find(c=>Math.abs(x-c.x)<=dx/2&&Math.abs(y-c.y)+Math.abs(x-c.x)/dx<=1);
  selected=hit?.c||cell;inspect();draw()}
 drag=null;
};
el('seeds').onsubmit=e=>{e.preventDefault();generate(el('seed').value)};
el('shuffle').onclick=()=>{el('seed').value=Math.floor(Math.random()*1e9);generate(el('seed').value)};
el('atlas-open').onclick=()=>{el('home').hidden=true;el('atlas').hidden=false;resize();if(!cells)generate(el('seed').value)};
el('atlas-back').onclick=()=>{el('atlas').hidden=true;el('home').hidden=false;el('atlas-open').focus()};
el('climateControls').onchange=()=>generate(el('seed').value);
new ResizeObserver(resize).observe(el('chart'));
window.addEventListener('resize',resize);
})();

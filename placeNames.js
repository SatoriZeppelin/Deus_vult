// Each tradition supplies ethnonyms, old roots, local endings and paired literary names.
function nameWorld(land,sites,cultures,realms,random){
 const words=s=>s.split(' '), pick=a=>a[Math.floor(random()*a.length)];
 const traditions=[
  ['韦塞尔 赫斯廷 邓洛','艾尔 布林 韦斯 奥斯 邓 温 赫斯 兰 斯坦 阿什 克莱 贝尔 格伦 怀特 肯 罗瑟','顿 文 伯里 里 斯特 福德 威克 厄姆','鸦庭/雷文霍尔 旧墙/奥德沃尔 长夏庭/萨默考特 鹰憩城/霍克雷斯特','橡林/奥克伍德 牧人坡/谢泼山 石篱/斯通黑奇'],
  ['瓦兰 洛维尔 奥凡','蒙 贝勒 杜 莱 昂 瓦尔 布列 克莱尔 埃夫 索 米尔 阿尔 维 拉 罗 维勒','蒙 维尔 昂 尼 埃 纳克 杜尔 塞','百合庭/利斯库尔 白石宫/白勒宫 圣烛城/圣尚德勒 王后园/雷讷园','小教堂/沙佩勒 榆树庄/奥尔梅 老庄园/维耶庄'],
  ['赫森 奥斯兰 莱茵','艾森 霍恩 法尔肯 奥芬 海尔 林登 弗赖 埃伯 施泰因 布伦 沃尔夫 阿尔滕 格林 多恩 罗森 巴登','海姆 贝格 施泰因 菲尔德 豪森 巴赫 塔尔 林','铁门/艾森托尔 狼庭/沃尔夫霍夫 白塔城/魏斯图姆 棘冠堡/多恩克朗','椴树坪/林登费尔德 猎户庄/耶格霍夫 老井/阿尔滕布伦'],
  ['奥伦提亚 塞维亚 拉维纳','奥雷 卡斯 维拉 蒙特 阿尔 塞拉 卢 弗洛 科尔 马尔 维特 索尔 瓦勒 诺瓦 拉文 卡尔','提亚 纳 里亚 维奥 图姆 蒂诺 拉 诺','日升城/索拉里亚 七丘城/塞普提亚 圣辉庭/卢米纳 金穗城/奥雷亚','泉边村/方塔纳 白屋/卡萨尔巴 葡萄园/维尼亚'],
  ['斯卡恩 霍尔姆 韦斯特','斯卡 埃里 松 格里姆 霍尔 瓦尔 赫尔 乌尔 弗雷 斯滕 奥尔 哈尔 盖尔 拉格 维斯 孔斯','达尔 海姆 加德 斯塔 德 兰 伦 里克','长夜厅/朗纳特 冬尽城/温特恩 暮火厅/埃尔德霍尔 霜冠堡/弗罗斯特堡','松屋/富鲁胡斯 石圈/斯滕环 羊栏/绍加德'],
  ['维斯拉 鲁辛 米洛维亚','维舍 诺维 米洛 斯塔罗 贝洛 德拉 弗拉 波尔 卡门 斯维 亚罗 沃尔 拉多 格罗 多布 洛姆','维奇 沃 斯克 罗夫 伊茨 涅茨 维茨 卡','白垒/贝洛格勒 新都/诺维格勒 黎明城/佐里亚 圣林城/斯维托博尔','桦林村/别列佐沃 老集市/斯塔雷托尔格 蜂场/帕塞卡']
 ].map(([people,roots,ends,great,small])=>({people:words(people),roots:words(roots),ends:words(ends),great:words(great),small:words(small)}));
 const used=new Set(),seenPeople=new Set();
 function take(pair){
  if(pair.some(n=>used.has(n)||/(.)\1/.test(n)))return false;
  pair.forEach(n=>used.add(n));return true;
 }
 const pair=s=>s.includes('/')?s.split('/'):[s,s];
 const own=(t)=>pick(t.roots)+pick(t.ends);
 const order=shuffled(traditions,random);
 cultures.forEach((k,i)=>{
  const t=k.tradition=order[(k.group??i)%order.length];
  k.name??=pick(t.people.filter(n=>!seenPeople.has(n)))||own(t);seenPeople.add(k.name);
  k.families=shuffled(t.roots.flatMap(a=>t.ends.map(b=>a+b)),random).filter(n=>!/(.)\1/.test(n)&&n!==k.name);
 });
 const tradition=c=>order[c.featureId%order.length];
 const sea=c=>c.near.some(n=>n?.ocean);
 const cold=c=>c.temp<6;
 const high=c=>c.relief!=='平原'||c.near.some(n=>n?.relief==='山脉'&&n.height>0);
 function geographic(c){
  if(sea(c))return '暮海/伊文海 白崖/阿尔巴崖 长岸/朗斯特兰德 风湾/温德湾 盐岸/索尔特岸';
  if(c.river)return '河间/里维亚 九曲/诺文 河谷/瓦利斯 双河/杜林';
  if(cold(c))return '霜境/弗罗斯特 苍原/格雷兰 北境/诺德兰 雪原/斯诺兰';
  if(high(c))return '高地/海兰 断岭/布雷肯 铁丘/艾森丘 石境/斯坦兰';
  if(c.type==='荒漠')return '赤沙/鲁布拉 沙海/萨兰 焦土/布伦特';
  if(c.type.endsWith('林'))return '林海/西尔瓦 绿荫/维尔德 深林/丹伍德';
  return '长原/朗菲尔德 丰野/费尔登 金穗/奥雷亚 大平原/格兰平原';
 }
 const qualifiers=words('东 西 南 北 上 下 远 内 外 新 旧 大');
 for(const k of cultures){
  k.phonetic??=k.name;k.meaning??=k.name;
  k.region=pair(words(geographic(k.origin))[0]);
 }
 const featureNames=new Set(),translated=new Set();
 const first=words('白 苍 赤 青 玄 金 银 碧 霜 雪 风 雾 云 星 月 暮 晨 霞 长 远 暗 明 寒 秋 春 夏 冬 龙 鹰 鹿 鹤 松 柏 石 玉 铁');
 const last=words('岩 沙 泉 露 雨 鸣 岚 影 光 辉 羽 角 冠 狐 狼 隼 雁 帆 舟 苇 棘 梨 杉 桦 槐 柳 桥 堡 塔 钟 鼓 旗 盾 牙 爪 心');
 function feature(c,end){
  const t=tradition(c);let root=own(t);
  for(let n=0;featureNames.has(root+end)||/(.)\1/.test(root);n++)root=pick(t.roots)+pick(t.ends)+(n>12?pick(t.roots):'');
  featureNames.add(root+end);
  const capacity=first.length*last.length;
  for(let i=0;i<capacity*(qualifiers.length+1);i++){
   const j=(Math.floor(c.shade*capacity)+i)%capacity;
   const name=(qualifiers[Math.floor(i/capacity)-1]||'')+first[j%first.length]+last[Math.floor(j/first.length)]+end;
   if(translated.has(name))continue;
   translated.add(name);return [name,root+end];
  }
  throw new Error('地貌名词库不足');
 }
 // Tributaries inherit the name of the downstream river system.
 for(const c of land)if(c.river&&!c.feature){
  const path=[];let n=c;
  while(n?.river&&!n.feature){path.push(n);n=n.down}
  const river=n?.feature||feature(path[path.length-1],'河');
  for(const p of path)p.feature=river;
 }
 for(const c of land)if(c.relief==='山脉'&&!c.feature){
  const range=feature(c,'山脉'),queue=[c];c.feature=range;
  for(const p of queue)for(const n of p.near)if(n?.relief==='山脉'&&!n.feature){n.feature=range;queue.push(n)}
 }
 for(const c of land)if(!c.feature)c.feature=c.near.find(n=>n?.river||n?.relief==='山脉')?.feature;
 for(const r of realms){
  const seat=r.seats[0],k=cultures.mains?dominantBranch(cultures,seat.cultureMix):cultures[seat.culture];
  const regional=[k.region,...words(geographic(seat)).map(pair)];
  const roots=[...(random()<.4?[[k.meaning,k.phonetic]]:[]),...regional,
   ...qualifiers.map((prefix,i)=>[prefix+k.meaning,k.families[i]])];
  const available=([a,b])=>!used.has(a)&&!used.has(b)&&!used.has(a+r.form)&&!used.has(b+r.form);
  let choice=roots.find(available);
  for(let i=0;!choice&&i<first.length*last.length;i++){
   const j=(seat.id+i)%(first.length*last.length);
   const root=first[j%first.length]+last[Math.floor(j/first.length)];
   const family=k.families[j%k.families.length];
   const candidate=[root,i<k.families.length?family:family+k.tradition.ends[Math.floor(i/k.families.length)%k.tradition.ends.length]];
   if(available(candidate))choice=candidate;
  }
  const [a,b]=choice;
  r.root=a;r.meaning=a+r.form;r.phonetic=b+r.form;used.add(a);used.add(b);used.add(r.meaning);used.add(r.phonetic);
 }
 const tales=words('断誓城 归王城 余烬堡 长守堡 誓约庭 王陨城 破晓城 无眠城 赎罪城 圣恩城 七钟城 白鹿庭');
 const landmarks=words('石门 长风 鹿角 白岩 黑岩 王旗 暮钟 晨星 银冠 铁砧 旧垒 灰塔 圣钟 鹰翼 白盾 赤冠 烈日 隼翼 铁门 长烽');
 const common=words('石井 磨坊 石墙 白石 红土 黑岩 旧塔 旧驿 铁匠 石篱 风车 蜂巢 牧羊 陶窑 钟楼 白墙 长堤 旧堡 牧人 猎户 白鸽 斑鹿 野兔 灰狼 赤狐 石碑 长篱');
 const trees=words('双树 橡树 三榆 白桦 榛林 桤木 野梨 乌桕 红枫 榆树 荆棘 栗树 白杨 青松 老橡 落叶 松林 山梨 双松 银杉 黄栌 黑松 枫林 柳荫');
 const crops=words('黑麦 燕麦 亚麻 金麦 麦穗 苹果 葡萄 大麦 谷仓 牧草');
 const dry=words('白砾 灰石 旧营 岩羊 石井 黄岩 鹰巢 孤岩 断墙 砂岩 赤岩 龙骨 旧哨 石柱 风沙 深井 赤沙 白沙');
 const water=words('苇岸 白鹭 芦苇 浅滩 水磨 青柳 双桨 河湾 旧堤 石堰 流水 鱼鹰 水獭');
 const shore=words('白帆 海鸥 盐场 白礁 黑礁 灯塔 海风 渔火 归帆 潮汐 海雾 旧锚');
 const rock=words('隼峰 断崖 石羊 山鹰 青岩 白崖 铁矿 采石 灰岭 双峰 石阶 山泉');
 const frost=words('霜林 寒鸦 残雪 雪松 冰泉 冬青 北风 白霜 霜石 冻土 寒松');
 const plain=words('旧驿 石井 灰石 旧塔 羊栏 石墙 石碑 铁匠 钟楼 长路 鹰巢 红土');
 const history=new Map();
 const directions=words('上 下 东 西 南 北 新 旧');
 const ordered=[...sites].sort((a,b)=>Number(!!b.capital)-Number(!!a.capital)||a.rank-b.rank||b.population-a.population);
 for(const c of ordered){
  const t=tradition(c),city=c.rank===0,village=c.rank===2;
  const harsh=cold(c)||c.type==='荒漠';
  const ends=city?['城','堡','庭']:village?['村','村','庄']:['镇','集'];
  const local=[];
  if(sea(c)){local.push(...shore);ends.push(city?'港':'湾')}
  if(c.river||c.coast&&!sea(c)){local.push(...water);ends.push('渡');if(c.river)ends.push('桥')}
  if(high(c)){local.push(...rock);ends.push(city?'关':'岭')}
  if(c.castle)ends.splice(0,ends.length,'堡');
  if(cold(c))local.push(...frost);
  if(c.type==='荒漠')local.push(...dry);
  if(!harsh&&!city)local.push(...trees,...(c.fertility>=40?crops:[]));
  const general=city?landmarks:harsh?plain:common;
  function assign(name,origin,root=name){
   const prior=history.get(root)||[];
   if(prior.length>=4||prior.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<36)||!take([name]))return false;
   history.set(root,[...prior,c]);
   c.name=c.meaning=c.phonetic=name;c.nameOrigin=origin;return true;
  }
  if(city&&(c.capital||random()<.55)){
   const pool=[...t.great.map(s=>pair(s)[0]),...tales];
   for(const name of shuffled(pool,random))if(assign(name,'旧日传说'))break;
  }
  if(village&&!harsh&&random()<.12){
   for(const name of shuffled(['双树村','橡树村','三榆庄','老井村','磨坊村','榆树庄','石篱村','猎户庄'],random)){
    if(assign(name,'乡间俗称',name.slice(0,-1)))break;
   }
  }
  for(let i=0;!c.meaning&&i<48;i++){
   const root=pick(local.length&&random()<.6?local:general);
   assign(root+pick(ends),village?'乡间俗称':'地标得名',root);
  }
  // Even the largest worlds use only translated names when the short forms run out.
  if(!c.meaning){
   const roots=shuffled([...general,...local],random);
   search:for(const dir of shuffled(directions,random))for(const stem of roots){
    if(/^[旧新东西南北上下]/.test(stem))continue;
    for(const end of ends)if(assign(dir+stem+end,'分支聚落',dir+stem))break search;
   }
  }
  if(!c.meaning){
   const roots=shuffled([...general,...local],random);
   const features=shuffled(words('岗 坪 坡 原 丘 谷 台 岭 垣 塘 井 塔 门 坳 寨 哨'),random);
   expand:for(const part of features)for(const stem of roots){
    if(stem.includes(part))continue;
    for(const end of ends)if(assign(stem+part+end,'地标得名',stem+part))break expand;
   }
  }
  if(!c.meaning)throw new Error('聚落地名词库不足');
 }
}

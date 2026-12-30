// Place names are generated before cultures. Every pool pairs meaning with pronunciation.
function nameSites(sites,random){
 const pairs=s=>s.split(' ').map(x=>x.split('/'));
 const pick=a=>a[Math.floor(random()*a.length)];
 const endings=Object.fromEntries(pairs('堡/堡 城/顿 厅/霍尔 塔/托尔 望/沃奇 屯/顿 村/维尔 镇/顿 庄/厄姆 桥/布里奇 口/茅斯 渡/福德 溪/布鲁克 岸/班克 港/波特 湾/贝 滩/斯特兰 湖/米尔 泽/马什 沼/莫尔 林/伍德 丘/希尔 岭/里奇 岩/洛克 山/芒特 谷/戴尔 坡/赛德 原/菲尔德 田/克罗夫特 井/威克'));
 const pool=(words,ends)=>({roots:pairs(words),ends:ends.split(' ')});
 const sea=pool('白帆/怀特塞尔 沉船/雷克 海鸥/格尔 旧锚/安克 灯火/比肯 破桅/马斯特 海雾/西米斯特 白礁/怀特里夫 盐/索尔特 潮石/泰德斯通 渔夫/费舍尔 黑帆/布莱克塞尔 浪花/斯普雷','港 湾 滩 望 岸');
 const lake=pool('静水/斯蒂尔沃特 深水/迪普沃特 白浪/怀特韦夫 水鸟/福尔 渔网/奈特 鱼鹰/奥斯普里','湖 岸 湾');
 const river=pool('磨坊/米尔 石堰/斯通韦尔 浅水/沙洛 渡夫/费里曼 急流/拉什 白石/怀特斯通 双桨/奥尔 旧堤/戴克 水磨/沃特米尔','桥 口 渡 溪 湾');
 const ridge=pool('燧石/弗林特 鹰巢/艾里 石羊/拉姆 断崖/克利夫 石匠/梅森 碎岩/克拉格 黑石/布莱克斯通 高崖/海克利夫 隼/法尔肯','岭 岩 山 谷');
 const hill=pool('石灰/莱姆 赤土/拉塞特 白垩/查克 牧人/赫德曼 灰獾/巴杰 赭石/奥克尔 风磨/温德米尔','丘 岭 坡 谷');
 const marsh=pool('芦苇/里德 水獭/奥特 灰鹭/赫伦 黑泥/布莱克克莱 野鸭/马拉德 蛙鸣/弗罗格','沼 泽');
 const pine=pool('赤松/雷德派恩 黑杉/布莱克弗 云杉/斯普鲁斯 雪松/西达 松针/尼德尔 猎人/亨特','林');
 const wood=pool('老橡/奥尔多克 榛木/黑泽尔 白榆/怀特埃尔姆 桦木/伯奇 鹿角/安特勒 野猪/博尔 猎人/亨特','林');
 const jungle=pool('藤蔓/维恩 棕榈/帕姆 青藤/格林维恩 雨幕/雷恩 密枝/鲍 红木/雷德伍德','林');
 const sand=pool('流沙/桑德 枯井/德赖韦尔 白砾/查克 黄岩/邓斯通 盐壳/索尔特 红砂/雷德桑 风蚀/温德斯通 商旅/查普曼','井 岩 原');
 const frost=pool('冻土/弗罗斯特兰 寒风/科尔德温德 霜石/弗罗斯特斯通 白霜/莱姆 雪堆/德里夫特 寒鸦/多尔 北风/诺温德','原');
 const steppe=pool('短草/肖特格拉斯 干草/黑伊 灰马/格雷霍斯 长鞍/萨德尔 牧羊/谢泼德 野牛/奥罗克','原');
 const plain=pool('长草/朗格拉斯 风车/温德米尔 羊圈/福尔德 野兔/黑尔 牧人/赫德曼 矮篱/赫奇','原');
 const farm=pool('麦穗/惠特 谷仓/巴恩 旧犁/普劳 燕麦/奥茨 大麦/巴利 田鼠/莫尔','田 原');
 const colors=pairs('白/怀特 黑/布莱克 灰/格雷 赤/雷德 金/戈尔 银/西尔 青/格林 黄/耶洛');
 const count=pairs('老/奥尔德 双/特温 独/隆 三/斯里 七/塞文 高/海 矮/洛 古/埃尔德');
 function combine(left,right){return left.flatMap(([a,x])=>pairs(right).map(([b,y])=>[a+b,x+y]));}
 // Non-biological landmarks remain valid even on barren or frozen ground.
 const built=[...pairs('铁匠/史密斯 陶匠/波特 铁砧/安维尔 守卫/沃德 哨兵/森特里 兄弟/布拉泽 旧营/奥尔德坎普'),
  ...combine(colors,'石/斯通 旗/班纳 盾/希尔德 钟/贝尔 塔/托尔 墙/沃尔 冠/克朗 剑/布莱德 羽/芬'),
  ...combine(count,'塔/托尔 碑/马克 柱/波斯特 冢/巴罗 窑/基尔 楼/霍尔 哨/沃奇'),
  ...combine(pairs('石/斯通 铁/艾恩 铜/布拉斯 旧/奥尔德 新/纽 北/诺斯 南/索斯 西/韦斯特 东/伊斯特'),'钟/贝尔 门/盖特 塔/托尔 墙/沃尔 箭/阿罗 盾/希尔德 锤/哈默 釜/凯特尔 斧/阿克斯 环/林 灯/兰特 铃/奇姆 剑/布莱德 盔/赫尔姆')];
 sea.roots.push(...combine(colors,'帆/塞尔 礁/里夫 鸥/格尔 船/希普 锚/安克 浪/韦夫'));
 for(const p of [lake,river])p.roots.push(...combine(colors,'鱼/菲什 鹭/赫伦 水/沃特 鹅/甘德'));
 for(const p of [ridge,hill])p.roots.push(...combine(colors,'鹰/霍克 狼/沃夫 岩/洛克 羊/拉姆'));
 wood.roots.push(...combine(count,'橡/奥克 榆/埃尔姆 桦/伯奇 榛/黑泽尔 枫/梅普尔'));
 pine.roots.push(...combine(count,'松/派恩 杉/弗'));
 plain.roots.push(...combine(colors,'鹿/哈特 狐/福克斯 羊/拉姆 牛/布尔 兔/黑尔 隼/法尔肯'));
 sand.roots.push(...combine(colors,'砂/桑德 砾/格里特 尘/达斯特'));
 const short=[...colors,...pairs('红/雷德 苦/比特 旧/奥尔德 新/纽 长/朗 东/伊斯特 西/韦斯特 南/索斯 北/诺斯 石/斯通 铁/艾恩 铜/布拉斯 孤/隆 双/特温')];
 const personalStarts='艾 贝 霍 兰 塞 恩 奥 雷 瓦 伊 赫 卡 韦 戴 格 维 莫 泰 罗 科 阿尔 埃德 布雷'.split(' ');
 const personalEnds='尼斯 西斯 里安 维尔 利斯 蒙德 雷恩 纳德 里克 森 德 尔 文 斯 特温 兰德 瑞安 莉娅 琳娜'.split(' ');
 const tales=pairs('守夜/沃奇 停战/特鲁斯 归乡/霍姆 失地/洛斯特 自由/弗里 盟誓/奥思 孤儿/奥芬 寡妇/威多 兄弟/布拉泽 七子/塞文森 王后/奎因 先民/埃尔德 王冠/克朗 长眠/雷斯特 无主/洛德莱斯 赎罪/佩南斯 旧誓/奥尔德奥思 围城/西奇 流亡/埃克赛尔').map(root=>[root]);
 function stories(words,ends){return pairs(words).map(root=>[root,ends.split(' ')]);}
 const crossing=stories('女泉/梅登韦尔 失足/斯利普 溺王/德朗金 争渡/斯特赖夫 断桥/布罗肯布里奇','堡 城 镇 屯');
 const hardship=stories('艰难/哈德 苦辛/托尔 饥年/法明 长守/朗沃奇 流民/埃克赛尔','屯 村 堡');
 const sailing=stories('归帆/霍姆塞尔 避风/黑文 失船/雷克 寡妇/威多 守潮/泰德沃奇','港 湾 望');
 const used=new Set(),heard=new Set(),history=new Map();
 for(const c of sites){
  const near=c.near.filter(Boolean),land=near.filter(n=>n.height>0);
  const desert=c.type==='荒漠',cold=c.climate==='BWk'||c.temp<5||c.type==='苔原';
  const local=[],around=[];
  if(c.river)local.push(river,river);
  if(near.some(n=>n.ocean))local.push(sea,sea);
  if(near.some(n=>n.lake))local.push(lake,lake);
  if(c.relief==='丘陵')local.push(hill);
  if(land.some(n=>n.relief==='山脉'))around.push(ridge);
  if(land.some(n=>n.relief==='丘陵'))around.push(hill);
  if(!c.river&&land.some(n=>n.river))around.push(river);
  if(cold)local.push(frost);
  if(desert)local.push(sand,sand);
  else {
   if(c.type==='草原')local.push(plain);
   if(c.type==='旱草原')local.push(steppe);
   if(c.temp>=7&&c.temp<23&&c.fertility>=45&&c.type==='草原')local.push(farm);
   for(const [type,p] of [['针叶林',pine],['阔叶林',wood],['雨林',jungle],['湿地',marsh]]){
    if(p===jungle&&Math.min(...c.monthTemp)<18||p===wood&&cold||p===pine&&c.temp>14)continue;
    if(c.type===type)local.push(p);
    else if(!cold&&c.type!=='旱草原'&&land.some(n=>n.type===type))around.push(p);
   }
  }
  if(!local.length)local.push(plain);
  const civic=['堡 堡 城 厅 塔','堡 堡 镇 厅 屯','堡 村 屯 庄'][c.rank].split(' ');
  const terrain=local.flatMap(p=>p.ends);
  if(around.includes(ridge))terrain.push('岭','谷','山');
  if(around.includes(hill))terrain.push('坡');
  function assign([stem,reading],end,limit,kind='landmark'){
   if(kind!=='person'&&stem.length+end.length>3)return false;
   const prev=history.get(stem)||[];
   if(prev.length>=limit||prev.some(s=>Math.hypot(c.x-s.x,c.y-s.y)<32))return false;
   if(stem.endsWith(end[0])||reading.endsWith(endings[end]))return false;
   const name=stem+end,phonetic=reading+endings[end];
   if(used.has(name)||heard.has(phonetic)||/(林场|山口|海角)$/.test(name))return false;
   used.add(name);heard.add(phonetic);history.set(stem,[...prev,c]);
   c.nameKind=kind;
   c.name=c.meaning=name;c.phonetic=phonetic;return true;
  }
  let named=false;
  const roll=random();
  if(roll<.14){
   const person=pick(personalStarts)+pick(personalEnds);
   if(!/(.)\1/.test(person))named=assign([person,person],pick([...civic,...terrain]),1,'person');
  }else if(roll<.3){
   for(let i=0;i<8&&!named;i++)named=assign(pick(short),pick([...terrain,...civic]),3,'short');
  }else if(roll<.46){
   const options=[...tales];
   if(c.river)options.push(...crossing);
   if(cold||desert||c.fertility<30)options.push(...hardship);
   if(local.includes(sea))options.push(...sailing);
   for(let i=0;i<8&&!named;i++){
    const [root,ends]=pick(options);
    named=assign(root,pick(ends||[...terrain,...civic]),2,'tale');
   }
  }
  for(let i=0;i<64&&!named;i++){
   const source=around.length&&random()<.32?pick(around):pick(local);
   const neutral=random()<.24;
   const root=pick(neutral?built:source.roots);
   const end=pick(!neutral&&random()<.44?civic:terrain);
   named=assign(root,end,i<16||/马|鞍/.test(root[0])?1:2);
  }
  if(!named){
   const ends=shuffled(terrain,random);
   search:for(const root of shuffled(built,random))for(const end of ends){
    if(assign(root,end,Infinity)){named=true;break search}
   }
   if(!named)throw new Error('聚落地名词库不足');
  }
 }
}

// Shared, dependency-free checks for the FRY RADAR collectors.
export const DAY = 86_400_000;
export const FRY = /감자\s*튀김|감튀|케이준\s*(?:양념\s*감자|후라이|프라이)|크링클\s*(?:컷)?\s*프라이|감튀홀더|양념\s*감자|포테이토|(?:프[렌랜]치|후렌치)\s*(?:프라이|후라이)(?:즈)?|(?:치즈|트러플|칠리\s*치즈|웨지|컬리|와플|쉐이킹|스파이시|갈릭|고구마)\s*(?:프라이|후라이)|프라이즈|웨지\s*감자|french\s*fr(?:y|ies)/i;
export const TOPIC = /세일|세트업|사이즈업|리필|페스티벌|푸드트럭|리뉴얼|할인|쿠폰|이벤트|행사|축제|프로모션|신제품|신메뉴|신상|출시|선보|굿즈|홀더|콜라보|협업|시즈닝|소스|디핑|팝업|전문점|오픈|맛집|한정|무료|증정|판매|트렌드|소비|문화|화제/i;
export const EXCLUDE = /주가|증시|환율|부동산|정치|대통령|투자|암호화폐|코인|채용|가맹\s*모집|창업\s*비용|개인정보|먹방|만드는 법|레시피/i;
export const FOREIGN = /(?:해외|외국|세계\s*각국|유학생|[1-9]\d*개국)(?:에서|의|발|현지|시장|소식|을|에게)?|(?:일본|미국|중국|대만|홍콩|영국|프랑스|벨기에|독일|캐나다|호주|싱가포르|태국)(?:에서|현지|시장|매장|한정|출시|유행|소식)/i;
export const KOREA = /한국|국내|우리나라|서울|부산|대구|인천|광주|대전|울산|제주|경기도|대한민국/i;
export function cleanText(value){
  return String(value||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,' ').replace(/&#(x[0-9a-f]+|\d+);|&(amp|lt|gt|quot|apos|nbsp);/gi,(s,n,k)=>{
    if(n){try{return String.fromCodePoint(parseInt(n.replace(/^x/i,''),n[0].toLowerCase()==='x'?16:10));}catch{return '';}}
    return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[k.toLowerCase()]||s;
  }).replace(/\s+/g,' ').trim();
}
export function canonical(raw,base){
  try{
    let u=new URL(raw,base);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;
    if(u.hostname.endsWith('bing.com')&&u.searchParams.has('url'))u=new URL(u.searchParams.get('url'));
    if(!['http:','https:'].includes(u.protocol))return null;
    if(/^(?:www\.)?(?:bing\.com|news\.google\.com|google\.com)$/.test(u.hostname))return null;
    for(const k of [...u.searchParams.keys()])if(/^(?:utm_|fbclid|gclid|ref_src|igshid)/i.test(k))u.searchParams.delete(k);
    u.hash='';
    return u.href;
  }catch{return null;}
}
export function normalizeTitle(t){
  return cleanText(t).replace(/\s*[-|｜]\s*(?:뉴스|연합뉴스|뉴시스|매일경제|헤럴드경제|한국경제)\s*$/,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('ko-KR');
}
export function koreanRelated(title,url=''){
  let host='';
  try{host=new URL(url).hostname.toLowerCase()}catch{return false}
  if(/\.(?:jp|cn|tw|hk|sg|uk|de|fr|be|ca|au|th)$/.test(host)||/(?:^|\.)(?:note\.com|medium\.com|reddit\.com)$/.test(host))return false;
  return !FOREIGN.test(title)||KOREA.test(title);
}
export function classify(title,description=''){
  for(const s of [title,title+' '+description]){
    const checks=[['festival',/축제|페스티벌/],['discount',/세일|세트업|사이즈업|할인|쿠폰|특가|가격\s*인하|무료\s*증정/],['goods',/굿즈|감튀\s*홀더|감자튀김\s*홀더|키링|콜라보|협업|컬래버/],['sauce',/디핑|소스|시즈닝|맛가루/],['place',/맛집|전문점|팝업|푸드트럭|매장\s*오픈/],['new-product',/리뉴얼|신메뉴|신제품|신상|출시|재출시|선보/],['trend',/트렌드|문화|유행|인기|소비|통계|선호|순위/],['event',/이벤트|행사|프로모션|한정|증정|혜택/]];
    for(const [label,pattern] of checks)if(pattern.test(s))return label;
  }
  return 'other';
}
export function related(title,body=''){
  if(EXCLUDE.test(title)||!FRY.test(title+' '+body))return false;
  if(FRY.test(title))return true;
  const words=cleanText(body).slice(0,12000);
  const near=new RegExp('(?:'+FRY.source+')[\\s\\S]{0,140}(?:'+TOPIC.source+')|(?:'+TOPIC.source+')[\\s\\S]{0,140}(?:'+FRY.source+')','i');
  return TOPIC.test(title)&&near.test(words);
}
export function dateOnly(value){
  const m=String(value||'').match(/(20\d{2})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})/);
  if(!m)return null;
  const [y,mo,d]=m.slice(1).map(Number);
  const dt=new Date(Date.UTC(y,mo-1,d));
  return dt.getUTCFullYear()===y&&dt.getUTCMonth()===mo-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):null;
}
export function dateRange(value){
  const r=/(20\d{2}[-./년]\s*\d{1,2}[-./월]\s*\d{1,2}(?:일)?)\s*(?:~|～|–|—|부터|\s-\s)\s*(20\d{2}[-./년]\s*\d{1,2}[-./월]\s*\d{1,2}(?:일)?)/.exec(value||'');
  if(!r)return null;
  const eventStart=dateOnly(r[1]),eventEnd=dateOnly(r[2]);
  return eventStart&&eventEnd&&eventStart<=eventEnd?{eventStart,eventEnd}:null;
}
export function eventEndTime(end){return /^\d{4}-\d\d-\d\d$/.test(end||'')?Date.parse(end+'T23:59:59+09:00'):NaN;}
export function isCurrent(item,clock=Date.now(),maxAgeDays=14){
  const end=eventEndTime(item.eventEnd);
  if(Number.isFinite(end))return end>=clock;
  const published=Date.parse(item.publishedAt||'');
  return Number.isFinite(published)&&published<=clock&&clock-published<=maxAgeDays*DAY;
}
export function radarLookbackDays(lastCompletedAt,now=Date.now()){
  const stamp=Date.parse(lastCompletedAt||'');
  return Number.isFinite(stamp)&&stamp<=now?Math.min(30,Math.max(14,Math.ceil((now-stamp)/DAY)+2)):14;
}
export function irrelevantNewsTitle(title){
  return /매장\s*침입|(?:주문|직원|점원).{0,22}(?:위협|폭행)|흉기|살인|총격|절도|강도|음주운전|교통사고|美남성|美여성/.test(String(title||''));
}
export function dedupe(items){
  const byUrl=new Map(),byTitle=new Set(),byLongHeadline=new Set(),byMsnId=new Set();
  for(const item of items){
    if(!item||!item.url||!item.title)continue;
    const url=canonical(item.url);
    if(!url)continue;
    const host=new URL(url).hostname.replace(/^www\./,'');
    const key=host+'|'+normalizeTitle(item.title)+'|'+(item.eventStart||'')+'|'+(item.eventEnd||'');
    const titleKey=normalizeTitle(item.title).replace(/[‘’“”\"'…·.,!?:\s]/g,'');
    const date=String(item.publishedAt||item.eventStart||'').slice(0,10);
    const longKey=titleKey.length>=24&&date?titleKey+'|'+date:null;
    const msnId=/(?:^|\.)msn\.com$/.test(host)?new URL(url).pathname.match(/\/ar-([a-z\d]+)\/?$/i)?.[1]:null;
    if(byUrl.has(url)||byTitle.has(key)||(longKey&&byLongHeadline.has(longKey))||(msnId&&byMsnId.has(msnId)))continue;
    byUrl.set(url,{...item,url});byTitle.add(key);if(longKey)byLongHeadline.add(longKey);if(msnId)byMsnId.add(msnId);
  }
  return collapseRadarStories([...byUrl.values()]);
}

function storyCompact(s){return normalizeTitle(s).normalize("NFKC").replace(/[^a-z0-9가-힣]/gi,"");}

function storyFeatures(item){
 const title=String(item.title||""),summary=String(item.summary||""),text=title+" "+summary,compact=storyCompact(text);
 const brands=[["롯데리아",/롯데리아|롯데grs|lotteria/i],["맥도날드",/맥도날드|mcdonald/i],["버거킹",/버거킹|burger\s*king/i],["맘스터치",/맘스터치|mom.?s\s*touch/i],["kfc",/\bKFC\b|케이에프씨/i],["프랭크버거",/프랭크버거|frank\s*burger/i],["노브랜드버거",/노브랜드\s*버거|no\s*brand\s*burger/i],["쉐이크쉑",/쉐이크쉑|shake\s*shack/i],["파이브가이즈",/파이브\s*가이즈|five\s*guys/i],["파파이스",/파파이스|popeyes/i],["다운타우너",/다운타우너/i],["바스버거",/바스버거/i]].filter(([,re])=>re.test(text)).map(([name])=>name);
 const products=new Set();
 for(const m of text.matchAll(/[‘“'"]([^’”'"\n]{2,45})[’”'"]/g)){
  const name=storyCompact(m[1]);
  if(name.length>=4&&/감자튀김|포테이토|프라이|후라이|프라이즈|양념감자|감튀홀더|frenchfries/.test(name)&&!/할인|쿠폰|행사|증정|한정판매|출시|프로모션|가격/.test(name)&&!/^(?:감자튀김|포테이토|프라이즈|양념감자|감튀홀더|프렌치프라이)$/.test(name))products.add(name);
 }
 if(/k준포테이토/.test(compact))products.add("k준포테이토");
 if(/둠프라이/.test(compact))products.add("둠프라이");
 const follow=title.match(/재출시|재입고|판매\s*재개|기간\s*연장|조기\s*종료|판매\s*종료|품절|가격\s*(?:인상|인하)|판매량|후기|리뷰|추가\s*(?:출시|할인|증정)|리뉴얼/g)||[];
 const followKey=[...new Set(follow.map(storyCompact))].sort().join("|");
 const type=s=>/할인|쿠폰|특가|세트업|사이즈업|무료\s*증정|1\s*\+\s*1|2\s*\+\s*1/.test(s)?"offer":/출시|선보|신메뉴|신제품|신상|한정판|한정\s*판매|신규\s*메뉴/.test(s)?"launch":/축제|페스티벌|팝업|오픈/.test(s)?"place":/이벤트|행사|프로모션|증정|혜택/.test(s)?"event":"";
 const action=type(title)||type(summary),season=text.match(/크리스마스|할로윈|발렌타인|화이트데이|설날|추석|연말|월드컵/g)||[];
 const facts={price:[],percent:[],quantity:[]};
 for(const m of text.matchAll(/(\d[\d,]*)\s*(만|천)?\s*(원|%|개)/g)){
  const n=Number(m[1].replace(/,/g,""))*(m[2]==="만"?10000:m[2]==="천"?1000:1);
  facts[m[3]==="원"?"price":m[3]==="%"?"percent":"quantity"].push(n);
 }
 return {brands,products:[...products],action,followKey,season,menuCount:text.match(/(\d+)\s*종/)?.[1]||"",facts,title:storyCompact(title),body:storyCompact(summary),date:Date.parse(item.publishedAt||item.eventStart||item.collectedAt||""),start:item.eventStart||"",end:item.eventEnd||""};
}

function storySimilarity(a,b){
 if(Math.min(a.length,b.length)<20)return 0;
 const grams=s=>new Set(Array.from({length:s.length-3},(_,i)=>s.slice(i,i+4)));
 const x=grams(a),y=grams(b);let common=0;for(const g of x)if(y.has(g))common++;
 return common/Math.max(1,Math.min(x.size,y.size));
}

function storyCompatible(a,b){
 if(a.start&&b.start&&a.start!==b.start||a.end&&b.end&&a.end!==b.end)return false;
 if(a.followKey!==b.followKey)return false;
 if(a.action&&b.action&&a.action!==b.action)return false;
 if(a.brands.length&&b.brands.length&&!a.brands.some(x=>b.brands.includes(x)))return false;
 if(a.products.length&&b.products.length&&!a.products.some(x=>b.products.includes(x)))return false;
 for(const key of ["price","percent","quantity"]){const x=a.facts[key],y=b.facts[key];if(x.length&&y.length&&!x.some(v=>y.includes(v)))return false;}
 return true;
}

function sameRadarStory(a,b){
 if(!storyCompatible(a,b))return false;
 if(!Number.isFinite(a.date)||!Number.isFinite(b.date)||Math.abs(a.date-b.date)>10*DAY)return false;
 const sameBrand=a.brands.some(x=>b.brands.includes(x)),sameProduct=a.products.some(x=>b.products.includes(x));
 const titleScore=storySimilarity(a.title,b.title),bodyScore=storySimilarity(a.body,b.body);
 if(a.body.length>=50&&a.body===b.body)return true;
 if(a.title.length>=24&&a.title===b.title)return true;
 if(sameBrand&&sameProduct&&a.action&&a.action===b.action){
   if(a.action==="launch")return true;
   if(a.start&&b.start&&a.end&&b.end||titleScore>=.65&&bodyScore>=.5)return true;
 }
 if(sameBrand&&a.action==="launch"&&b.action==="launch"&&a.season.some(x=>b.season.includes(x))&&a.menuCount&&a.menuCount===b.menuCount&&a.menuCount!=="1")return true;
 if(sameBrand&&a.action&&a.action===b.action&&(titleScore>=.83&&bodyScore>=.35||bodyScore>=.76&&Math.min(a.body.length,b.body.length)>=55))return true;
 return bodyScore>=.9&&Math.min(a.body.length,b.body.length)>=75&&titleScore>=.55;
}

function storySourceRank(item){
 const host=String(item.url).match(/^https?:\/\/([^/:?#]+)/i)?.[1]?.toLowerCase()||"";
 const official=/(?:^|\.)(?:lotteeatz\.com|mcdonalds\.co\.kr|burgerking\.co\.kr|momstouch\.co\.kr|kfckorea\.com|frankburger\.co\.kr|shinsegaefood\.com|shakeshack\.kr|fiveguys\.co\.kr|popeyes\.co\.kr)$/.test(host)&&/공식/.test(String(item.source||""));
 return (official?100:0)+(!/(?:^|\.)(?:msn\.com|news\.google\.com)$/.test(host)?30:0)+(item.eventStart&&item.eventEnd?14:0)+(item.imageUrl?8:0)+(/감자튀김|포테이토|프라이|후라이|감튀/.test(item.title)?6:0)+Math.min(5,Math.floor(String(item.summary||"").length/40))-(item.recheckStatus==="unavailable"?5:0);
}

function collapseRadarStories(items){
 const groups=[];
 for(const item of items){
  if(!item?.url||!item.title)continue;
  const f=storyFeatures(item);
  const group=groups.find(g=>g.members.some(m=>sameRadarStory(f,m.f))&&g.members.every(m=>storyCompatible(f,m.f)));
  if(group){group.members.push({item,f});if(storySourceRank(item)>storySourceRank(group.best))group.best=item;}
  else groups.push({best:item,members:[{item,f}]});
 }
 return groups.map(g=>{
  const best=g.best;
  const aliases=g.members.flatMap(({item})=>[item.url,...(Array.isArray(item.duplicateSources)?item.duplicateSources:[])]).map(u=>canonical(u)).filter(u=>u&&u!==canonical(best.url));
  return aliases.length?{...best,duplicateSources:[...new Set(aliases)].slice(0,100)}:best;
 });
}

// Official Mom's Touch promotion links only, including the mobile template.
// Strip navigation/pagination parameters but never invent IDs.
export function momPromotionUrl(raw,base){
  try{
    const u=new URL(cleanText(raw),base);
    if(u.protocol!=='https:'||u.username||u.password||!['momstouch.co.kr','www.momstouch.co.kr'].includes(u.hostname))return null;
    if(!/^\/(?:m\/)?promotion\/view\.php$/i.test(u.pathname))return null;
    const idx=u.searchParams.get('idx');
    if(!/^\d+$/.test(idx||''))return null;
    u.search='?idx='+idx;u.hash='';
    return u.href;
  }catch{return null;}
}
export function momPromotionLinks(html,base){
  const found=new Map();
  const add=(raw,hint='')=>{
    const url=momPromotionUrl(raw,base);
    if(!url)return;
    const id=new URL(url).searchParams.get('idx');
    if(!found.has(id))found.set(id,{url,hint:cleanText(hint).slice(0,220)});
  };
  for(const m of String(html).matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi))add(m[1],m[2]);
  // Handles links embedded in inline scripts/data attributes and relative URLs.
  for(const m of String(html).matchAll(/(?<![\w./])(?:https?:\/\/(?:www\.)?momstouch\.co\.kr\/(?:m\/)?promotion\/|\/(?:m\/)?promotion\/|(?:\.\.\/)?promotion\/|(?:\.\/)?)view\.php\?[^"'\s<>]+/gi))add(m[0],html.slice(Math.max(0,m.index-100),m.index+200));
  return [...found.values()];
}

/* Official channel identity is checked on the hostname and path, including the
   channel landing page itself. A similar-looking channel or query is not trusted. */
export function officialHostAllowed(url,source){
  try{
    const target=new URL(url),host=target.hostname.toLowerCase();
    if(!['http:','https:'].includes(target.protocol))return false;
    if(host==='pf.kakao.com'){
      const channels=[...(source.channels||[])];
      if(source.host==='pf.kakao.com')channels.push(new URL(source.list).pathname.split('/').filter(Boolean)[0]);
      return channels.some(channel=>channel&&(target.pathname==='/'+channel||target.pathname.startsWith('/'+channel+'/')));
    }
    return [source.host,...(source.hosts||[])].some(allowed=>host===allowed||host.endsWith('.'+allowed));
  }catch{return false;}
}

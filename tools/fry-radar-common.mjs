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
  return [...byUrl.values()];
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

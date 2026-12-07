import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {fetchText,mapLimit} from './fry-radar-network.mjs';
import {dedupe,FRY as fry,canonical as canonicalSource,radarLookbackDays,irrelevantNewsTitle} from './fry-radar-common.mjs';

const output = new URL('../data/fry-radar.json', import.meta.url);
const now = new Date();
let priorHealth={};try{priorHealth=JSON.parse(await fs.readFile(new URL('../data/fry-radar-health.json',import.meta.url),'utf8'));}catch{}
const lookbackDays=radarLookbackDays(priorHealth.lastCompletedAt,now.getTime());
const queries = [
  // 국내 할인 및 이벤트
  '감튀 할인',
  '감튀 이벤트',
  '감자튀김 할인',
  '감자튀김 이벤트',
  '감자튀김 프로모션',
  '양념감자 할인',
  '감자튀김 축제',
  // 신메뉴
  '감자튀김 신메뉴',
  '양념감자 신메뉴',
  '프렌치프라이 신제품',
  // 국내 감자튀김 굿즈·콜라보
  '감자튀김 굿즈',
  '감튀홀더 굿즈',
  '감자튀김 콜라보',
  '프렌치프라이 한정판',
  // 소스·시즈닝
  '감자튀김 디핑소스',
  '감자튀김 시즈닝',
  '치즈프라이 신메뉴',
  // 국내 맛집·팝업
  '감자튀김 맛집',
  '감자튀김 전문점 오픈',
  '감자튀김 팝업스토어',
  // 감튀 트렌드
  '감자튀김 트렌드',
  '감자튀김 소비',
  '감자튀김 인기',
  // Independent brand-specific keyword searches help when a site has no public RSS.
  '맥도날드 감자튀김',
  '롯데리아 포테이토',
  '버거킹 감자튀김',
  '맘스터치 감자튀김',
  '프랭크버거 감자튀김',
  '노브랜드버거 감자튀김',
  '쉐이크쉑 감자튀김',
  '파이브가이즈 감자튀김',
  '다운타우너 감자튀김',
  '바스버거 감자튀김',
  '감자튀김 무료 증정',
  '감튀 1+1',
  '포테이토 쿠폰',
  '프라이데이 감자튀김',
  '감자튀김 팝업 행사',
  '감자튀김 기간 한정',
  '감자튀김 품절 재출시',
  '감자튀김 신상 소스',
  '감자튀김 브랜드 협업',
  'KFC 프라이 신메뉴',
  '파파이스 케이준후라이',
];

const brands=['맥도날드','롯데리아','버거킹','맘스터치','프랭크버거','노브랜드버거','쉐이크쉑','파이브가이즈','다운타우너','바스버거','KFC','파파이스'];
for(const brand of brands)queries.push(brand+' (감자튀김 OR 감튀 OR 포테이토 OR 프라이 OR 양념감자) 행사',brand+' 감자튀김 종료 연장');
// Additional tightly targeted terms; all are searched during each hourly collection.
queries.push(
  "감자튀김 특가",
  "감자튀김 세일",
  "감자튀김 1+1",
  "감자튀김 2+1",
  "감자튀김 쿠폰",
  "감자튀김 무료 쿠폰",
  "감자튀김 가격 인하",
  "감자튀김 기간 한정 할인",
  "감자튀김 배달 할인",
  "감자튀김 포장 할인",
  "감자튀김 멤버십 할인",
  "감자튀김 앱 쿠폰",
  "감자튀김 점심 할인",
  "감자튀김 사이드 세트 할인",
  "감자튀김 무료 세트업",
  "감튀 사이즈업",
  "감튀 리필 이벤트",
  "감튀 무한리필",
  "감자튀김 재출시",
  "감자튀김 리뉴얼",
  "감자튀김 신상",
  "감자튀김 한정 메뉴",
  "감자튀김 신제품 출시",
  "감자튀김 냉동 신제품",
  "냉동 감자튀김 출시",
  "편의점 감자튀김 신제품",
  "편의점 감자튀김 할인",
  "마트 감자튀김 할인",
  "프렌치프라이 신메뉴",
  "후렌치 후라이 할인",
  "후렌치 후라이 쿠폰",
  "프렌치 후라이 행사",
  "케이준 양념감자 할인",
  "케이준 양념감자 쿠폰",
  "케이준 감자튀김 신메뉴",
  "웨지감자 신메뉴",
  "웨지 프라이 출시",
  "크링클컷 감자튀김 출시",
  "크링클 프라이 행사",
  "컬리 프라이 출시",
  "와플 프라이 출시",
  "슈스트링 감자튀김",
  "치즈 감자튀김 신메뉴",
  "칠리치즈 프라이 출시",
  "트러플 감자튀김 신메뉴",
  "트러플 프라이 할인",
  "갈릭 감자튀김 신메뉴",
  "허니버터 감자튀김 출시",
  "고구마 프라이 신메뉴",
  "감자튀김 토핑 신메뉴",
  "감자튀김 소스 출시",
  "감자튀김 양념가루 신제품",
  "감자튀김 치즈소스",
  "감자튀김 소스 콜라보",
  "감자튀김 캐릭터 굿즈",
  "감튀 키링",
  "감자튀김 홀더 출시",
  "감튀 홀더 재출시",
  "감자튀김 한정판 굿즈",
  "감자튀김 캐릭터 콜라보",
  "감자튀김 패키지 콜라보",
  "감자튀김 푸드 페스티벌",
  "감자튀김 페스티벌",
  "감자튀김 푸드트럭",
  "감자튀김 푸드마켓",
  "감자튀김 대회",
  "감자튀김 축제 일정",
  "감자튀김 팝업 서울",
  "감자튀김 부산 맛집",
  "감자튀김 제주 맛집",
  "감자튀김 경기 맛집",
  "감자튀김 전문점 신장개업",
  "감자튀김 맛집 신규 매장",
  "감자튀김 맛집 추천",
  "감자튀김 판매량",
  "감자튀김 소비 트렌드",
  "감자튀김 인기 순위",
  "감자튀김 신제품 트렌드",
  "french fries Korea promotion",
  "french fries Korea new menu",
  "french fries Korea festival",
  "맘스터치 케이준양념감자 할인",
  "맘스터치 케이준 감자튀김 행사",
  "맘스터치 무료 세트업 감자튀김",
  "맘스터치 감튀 쿠폰",
  "맘스터치 사이드 메뉴 감자튀김",
  "맘스터치 감자튀김 신제품",
  "맘스터치 케이준양념감자 콜라보",
  "맘스터치 감튀 굿즈",
  "맘스터치 포테이토 프로모션",
  "맘스피자 감자튀김 행사",
  "맥도날드 후렌치후라이 쿠폰",
  "롯데리아 양념감자 신메뉴",
  "버거킹 쉐이킹프라이 행사",
  "KFC 감자튀김 할인",
  "파파이스 케이준 프라이 할인",
  "프랭크버거 감자튀김 행사",
  "노브랜드버거 감자튀김 할인",
  "쉐이크쉑 프라이 신메뉴",
  "파이브가이즈 프라이 행사"
);
const scheduledQueries=[...new Set(queries)];
console.log('[RSS 일정] 전체 '+scheduledQueries.length+'개 검색어 검사 / 최근 '+lookbackDays+'일');

const decode = value => String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#(x[\da-f]+|\d+);|&([a-z]+);/gi, (_, numeric, named) => {
  if (numeric) return String.fromCodePoint(parseInt(numeric.replace(/^x/i, ''), numeric.startsWith('x') ? 16 : 10));
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '})[named.toLowerCase()] || `&${named};`;
}).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const field = (xml, tag) => decode(xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))?.[1]);
const news = /세트업|사이즈업|리필|페스티벌|푸드트럭|리뉴얼|세일|할인|이벤트|행사|축제|신제품|신메뉴|신상|출시|증정|무료|프로모션|한정|쿠폰|특가|혜택|판매|선보|재출시|굿즈|홀더|키링|콜라보|협업|컬래버|디핑|소스|시즈닝|맛집|전문점|팝업|오픈|개점|트렌드|문화|유행|인기|화제|소비|조사|통계|선호|순위/i;
const exclude = /주가|증시|환율|부동산|정치|대통령|코인|투자|레시피|먹방|칼로리|건강|만드는 법|요리법/i;
// 해외 기사 자체는 제외하되 해외 브랜드의 국내 출시 소식은 허용합니다.
const overseasOnly = (title, url = '') => {
  let host;
  try { host = new URL(url).hostname.toLowerCase(); }
  catch { return true; }

  // 한국어로 번역된 해외 기사도 국내 소식으로 저장하지 않습니다.
  if (/(?:^|\.)(?:note\.com|medium\.com|reddit\.com)$/.test(host) ||
      /\.(?:jp|cn|tw|hk|sg|uk|de|fr|be|ca|au|th|vn|id|my)$/.test(host)) return true;

  const domestic = /한국|국내|우리나라|서울|부산|대구|인천|광주|대전|울산|제주|경기도|대한민국/i.test(title);
  const foreignTopic = /세계(?:의|에서|각국)|해외(?:에서|의|발|현지|시장|소식)|\d+개국|유학생|(?:일본|미국|중국|대만|홍콩|영국|프랑스|벨기에|독일|캐나다|호주|싱가포르|태국)(?:에서|현지|시장|매장|한정|출시|유행|소식)/i.test(title);
  return foreignTopic && !domestic;
};
// 제목의 주제부터 확인해 분류하고, 필요할 때만 설명을 참고합니다.
const category = (title, description = '') => {
  const rules = [
    ['festival', /축제|페스티벌/],
    ['discount', /세일|세트업|사이즈업|할인|쿠폰|특가|가격\s*인하|무료\s*증정/],
    ['goods', /굿즈|감튀\s*홀더|감자튀김\s*홀더|키링|한정판\s*(?:패키지|굿즈)|콜라보|협업|컬래버|기획\s*상품/],
    ['sauce', /디핑|소스|시즈닝|맛가루|양념\s*가루|트러플\s*마요/],
    ['place', /맛집|전문점|팝업|푸드트럭|매장\s*(?:오픈|개점)|(?:오픈|개점)한\s*(?:매장|가게)/],
    ['new-product', /리뉴얼|신메뉴|신제품|신상|신규\s*메뉴|출시|재출시|선보/],
    ['trend', /트렌드|문화|유행|인기|화제|소비|통계|조사|선호|순위|판매량/],
    ['event', /이벤트|행사|프로모션|한정|증정|혜택/]
  ];
  for (const text of [title, title + ' ' + description]) {
    for (const [key, pattern] of rules) if (pattern.test(text)) return key;
  }
  return 'other';
};
const canonical = raw => {
  try {
    let url = new URL(raw);
    if (url.hostname.endsWith('bing.com') && url.searchParams.has('url')) url = new URL(url.searchParams.get('url'));
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (/^(?:www\.)?(?:bing\.com|news\.google\.com)$/.test(url.hostname)) return null;
    for (const key of [...url.searchParams.keys()]) if (/^(?:utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    url.hash = '';
    return url.href;
  } catch { return null; }
};
const getFeed = async query => {
  const {text:xml}=await fetchText(`https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setlang=ko`,{timeout:8000,attempts:2});
  if(!/<rss\b/i.test(xml))throw Error('RSS 형식이 아닌 응답입니다.');
  return xml;
};
// Read the actual publisher page while verifying: never infer an image from a search result.
const verify = async url => {
  try {
    const page=await fetchText(url,{timeout:9000,attempts:2});
    if(!canonical(page.url))return null;
    const response={url:page.url};
    if(/application\/pdf/i.test(page.type))return {imageUrl:null,url:page.url};
    if(!/text\/html|application\/xhtml/i.test(page.type))return null;
    const html=page.text;
    const images=[];
    for(const tag of html.match(/<meta\s+[^>]*>/gi)||[]){
      const key=tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
      if(!['og:image','og:image:secure_url','twitter:image'].includes(key))continue;
      const image=tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
      if(image)images.push(image.replace(/&amp;/g,'&'));
    }
    let imageUrl=null;
    for(const raw of images){
      try{
        const candidate=new URL(raw,response.url);
        if(candidate.protocol==='https:'&&!/logo|favicon|sprite|placeholder|default|\.svg(?:$|\?)/i.test(candidate.href)){
          imageUrl=candidate.href;break;
        }
      }catch{}
    }
    return {imageUrl,url:canonical(page.url)};
  } catch { return null; }

};

let suppressed={items:[]};
try{suppressed=JSON.parse(await fs.readFile(new URL('../data/fry-radar-blocked.json',import.meta.url),'utf8'));}catch{}
const blockedIds=new Set((suppressed.items||[]).map(x=>x.id).filter(Boolean));
const blockedUrls=new Set((suppressed.items||[]).map(x=>x.url).filter(Boolean));
const allowedPost=item=>!blockedIds.has(item.id)&&!blockedUrls.has(canonical(item.url));
let previous;
try { previous = JSON.parse(await fs.readFile(output, 'utf8')); } catch { previous = {updatedAt:null,items:[]}; }
const existing = Array.isArray(previous.items) ? previous.items.filter(item => allowedPost(item) && !overseasOnly(item.title || '', item.url)).map(item => ({...item, category:category(item.title || '', item.summary || '')})) : [];
const found = new Map(existing.map(item => [item.url,item]));
let feedsSucceeded = 0;
let added = 0;
let failedFeeds=0, newsCandidates=0;
const feedFailures=[];
const feeds=await mapLimit(scheduledQueries,3,async query=>{
  try{return {query,xml:await getFeed(query)};}catch(error){return {query,error};}
});
const attemptedUrls=new Set();
for (const {query,xml,error} of feeds) {
  if(error){failedFeeds++;feedFailures.push({query,reason:error.message});continue;}
  feedsSucceeded++;
  newsCandidates += (xml.match(/<item\b/gi) || []).length;
  console.log(`[RSS 검색] ${query}: ${(xml.match(/<item\b/gi) || []).length}건 발견`);
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const item = match[1];
    const title = field(item,'title');
    let url = canonical(field(item,'link'));
    const source = field(item,'News:Source') || new URL(url || 'https://example.com').hostname;
    const description = field(item,'description');
    const published = new Date(field(item,'pubDate'));
    const searchText = `${title} ${description}`;
    if (!url || !fry.test(searchText) || !news.test(searchText) || (exclude.test(title)||irrelevantNewsTitle(title)) || overseasOnly(title,url) || !Number.isFinite(published.getTime())) continue;
    if (published > now || now - published > lookbackDays * 86400000) continue;
    if (!/[가-힣]/.test(title) || /\.jp$|\.cn$|\.tw$/.test(new URL(url).hostname)) continue;
    if (found.has(url)||blockedUrls.has(url)||attemptedUrls.has(url)) continue;
    attemptedUrls.add(url);
    console.log(`[검증 시도] ${title}`);

    const verifiedPage = await verify(url);
    if (!verifiedPage) {
      console.warn(`[원문 접근 실패] ${title}: ${url}`);
      continue;
    }
    url=canonicalSource(verifiedPage.url);
    if(!url||found.has(url)||blockedUrls.has(url)||overseasOnly(title,url))continue;
    const summary = description && fry.test(description) ? description.slice(0, 140) : title;
    const id = crypto.createHash('sha256').update(url).digest('hex').slice(0, 12);
    found.set(url,{id,title,url,summary,source,category:category(title,description),publishedAt:published.toISOString(),collectedAt:now.toISOString(),eventStart:null,eventEnd:null,...(verifiedPage.imageUrl?{imageUrl:verifiedPage.imageUrl}:{})});
    added++;
    console.log(`Added: ${title} — ${url}`);
  }
}

/* Google 뉴스 RSS 수집 */
const googleQueries = [
  '감자튀김 할인',
  '감자튀김 이벤트',
  '프렌치프라이 신제품',
  '감자튀김 신메뉴',
  '감튀 굿즈 콜라보',
  '감자튀김 디핑소스',
  '감자튀김 시즈닝',
  '감자튀김 맛집 팝업',
  '감자튀김 전문점 오픈',
  '감자튀김 트렌드',
  "감자튀김 쿠폰",
  "감자튀김 무료 세트업",
  "감자튀김 재출시",
  "후렌치후라이 할인",
  "케이준양념감자 행사",
  "감자튀김 페스티벌",
  "감자튀김 푸드트럭",
  "감자튀김 편의점 신제품",
  "냉동 감자튀김 출시",
  "감자튀김 캐릭터 굿즈",
  "감자튀김 홀더",
  "감자튀김 한정 메뉴",
  "맘스터치 감자튀김 할인",
  "맘스터치 케이준양념감자",
  "맘스터치 무료 세트업 행사"
];

const googleFeeds=await mapLimit(googleQueries,2,async query=>{
  try {
    const endpoint = new URL('https://news.google.com/rss/search');
    endpoint.searchParams.set('q', query);
    endpoint.searchParams.set('hl', 'ko');
    endpoint.searchParams.set('gl', 'KR');
    endpoint.searchParams.set('ceid', 'KR:ko');
    const {text:xml}=await fetchText(endpoint,{timeout:8000,attempts:2});
    if (!/<rss\b/i.test(xml)) throw Error('RSS 형식 오류');
    return {query,xml};
  }catch(error){return {query,error};}
});
let googleCandidates=0;
for (const {query,xml,error} of googleFeeds) {
  try {
    if(error)throw error;
    feedsSucceeded++;

    const matches = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)];
    googleCandidates+=matches.length;
    console.log(`[Google 뉴스] ${query}: ${matches.length}건 발견`);

    let checked = 0;
    let saved = 0;

    for (const [, item] of matches) {
      const title = field(item, 'title');
      const description = field(item, 'description');
      const publisher = field(item, 'source');
      const published = new Date(field(item, 'pubDate'));
      const searchText = `${title} ${description}`;

      if (!publisher || !fry.test(searchText) || !news.test(searchText)) continue;
      if (!/[가-힣]/.test(title) || (exclude.test(title)||irrelevantNewsTitle(title)) || !Number.isFinite(published.getTime())) continue;
      if (published > now || now - published > lookbackDays * 86400000) continue;

      let url;
      try {
        const link = new URL(field(item, 'link'));
        if (link.protocol !== 'https:' ||
            link.hostname !== 'news.google.com' ||
            !link.pathname.startsWith('/rss/articles/')) continue;
        url = link.href;
      } catch {
        continue;
      }

      if (overseasOnly(title,url)) continue;
      if (found.has(url)||blockedUrls.has(url)||attemptedUrls.has(url)) continue;
      attemptedUrls.add(url);
      if ([...found.values()].some(x => x.title === title)) continue;

      if (++checked > 6) break;
      const verifiedPage = await verify(url);
      if (!verifiedPage?.url) continue;
      url=verifiedPage.url;
      if(found.has(url)||blockedUrls.has(url)||overseasOnly(title,url))continue;

      const id = crypto.createHash('sha256')
        .update(url).digest('hex').slice(0, 12);

      found.set(url, {
        id,
        title,
        url,
        summary: title,
        source: `${publisher} (Google 뉴스 경유)`,
        category: category(title,description),
        publishedAt: published.toISOString(),
        collectedAt: now.toISOString(),
        eventStart: null,
        eventEnd: null,
        ...(verifiedPage.imageUrl?{imageUrl:verifiedPage.imageUrl}:{})
      });

      saved++;
      added++;
    }

    console.log(`[Google 뉴스 저장] ${query}: ${saved}건`);
  } catch (error) {
    failedFeeds++;feedFailures.push({query,provider:'Google',reason:error.message});
    console.warn(`[Google 뉴스 오류] ${query}: ${error.message}`);
  }
}
if (!feedsSucceeded) console.warn('[RSS 경고] 모든 피드 실패: 기존 게시글을 유지하며 공식 사이트 수집은 계속합니다.');
const items = dedupe([...found.values()].filter(allowedPost)).sort((a,b)=>
  (Date.parse(b.publishedAt || b.eventStart) || 0) - (Date.parse(a.publishedAt || a.eventStart) || 0)
).slice(0,250);
await fs.writeFile(output,JSON.stringify({updatedAt:feedsSucceeded?now.toISOString():previous.updatedAt,items},null,2)+'\n');
const healthFile = new URL('../data/fry-radar-health.json', import.meta.url);
let health={};
try{health=JSON.parse(await fs.readFile(healthFile,'utf8'));}catch{}
health.checkedAt=now.toISOString();
health.schedule='Daily 09:17 KST; recovery at 12:47 KST if needed; GitHub scheduling may be delayed';
health.news={lookbackDays,feedsSucceeded,failedFeeds,newsCandidates,googleCandidates,newVerified:added,availableQueries:scheduledQueries.length,attemptedBingQueries:scheduledQueries.length,attemptedGoogleQueries:googleQueries.length,rotatingOverHours:1,attemptedQueries:scheduledQueries,googleQueries,failures:feedFailures.slice(0,25),note:'Google News RSS publisher redirects are not assumed to be canonical article URLs. All Bing terms are attempted each collection with bounded concurrency and transient-error retries.'};
await fs.writeFile(healthFile,JSON.stringify(health,null,2)+'\n');
console.log(`Feeds: ${feedsSucceeded}; new verified items: ${added}; total: ${items.length}`);


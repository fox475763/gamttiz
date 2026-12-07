import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchText,mapLimit} from './fry-radar-network.mjs';
import {eventEvidence,reconcileEvent} from './fry-radar-recheck.mjs';
import {collectionDue} from './fry-radar-schedule.mjs';

test('hourly runs always execute; recovery only runs when stale',()=>{
  const now=Date.parse('2026-11-16T10:47:00Z');
  assert.equal(collectionDue('17 * * * *','2026-11-16T10:30:00Z',now),true);
  assert.equal(collectionDue('47 * * * *','2026-11-16T10:20:00Z',now),false);
  assert.equal(collectionDue('47 * * * *','2026-11-16T09:20:00Z',now),true);
  assert.equal(collectionDue('47 * * * *',null,now),true);
});
test('retry throttling and network failures, never retry a permanent 404',async()=>{
  let calls=0;const delays=[];
  const result=await fetchText('https://example.com',{wait:async n=>delays.push(n),fetcher:async()=>{
    calls++;if(calls===1)throw Error('network');
    return calls===2?new Response('',{status:429,headers:{'retry-after':'1'}}):new Response('ok');
  }});
  assert.equal(result.text,'ok');assert.equal(calls,3);assert.equal(delays.length,2);
  calls=0;
  await assert.rejects(fetchText('https://example.com',{wait:async()=>{},fetcher:async()=>{calls++;return new Response('',{status:404});}}),/404/);
  assert.equal(calls,1);
});
test('bounded work preserves input order',async()=>{
  let active=0,max=0;
  assert.deepEqual(await mapLimit([1,2,3,4],2,async n=>{active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,5));active--;return n*2;}),[2,4,6,8]);
  assert.equal(max,2);
});
test('date revisions preserve ID and history; ambiguous pages do not overwrite',()=>{
  const item={id:'stable',title:'롯데리아 리아스낵타임 할인',url:'https://example.com/event/1',eventEnd:'2026-11-30'};
  const evidence=eventEvidence('<main>롯데리아 리아스낵타임 할인 2026.11.01 ~ 2026.12.05 조기 종료될 수 있습니다.</main>');
  assert.equal(reconcileEvent(item,evidence,'2026-11-16T00:00:00Z'),true);
  assert.equal(item.id,'stable');assert.equal(item.eventEnd,'2026-12-05');assert.equal(item.eventStatus,undefined);
  assert.equal(item.eventChanges.length,1);
  const unrelated=eventEvidence('<main>다른 브랜드 이벤트 2026.11.01 ~ 2026.11.20 본 행사는 조기 종료되었습니다.</main>');
  assert.equal(reconcileEvent(item,unrelated,'2026-11-16T01:00:00Z'),false);
  assert.equal(item.eventEnd,'2026-12-05');
  const ended=eventEvidence('<main>롯데리아 리아스낵타임 할인 본 행사는 조기 종료되었습니다.</main>');
  assert.equal(reconcileEvent(item,ended,'2026-11-16T02:00:00Z'),true);
  assert.equal(item.eventStatus,'ended-early');
  assert.equal(eventEvidence('<div>일시적인 접속 오류</div>'),null);
  assert.equal(eventEvidence('<main>2026.11.01 ~ 2026.11.10 및 2026.11.20 ~ 2026.11.30</main>').range,null);
  const legacy='<div class="board-detail-wrap"><div>롯데리아 할인</div>2026.11.01 ~ 2026.11.30</div><div>2026.12.01 ~ 2026.12.31</div>';
  assert.equal(eventEvidence(legacy,'https://www.lotteeatz.com/event/main/selectEvent/1').range.eventEnd,'2026-11-30');
  assert.equal(eventEvidence(legacy,'https://unrelated.example/event'),null);
  const kfc={title:'KFC 둠프라이 행사',eventStart:'2026-11-10',eventEnd:'2027-01-04'};
  reconcileEvent(kfc,eventEvidence('<main>KFC 둠프라이 행사 11/10(화)~1/6(수)</main>'),'2026-11-16T00:00:00Z');
  assert.equal(kfc.eventEnd,'2027-01-06');
  assert.equal(kfc.recheckStatus,'verified');
});
import {canonical,cleanText,normalizeTitle,koreanRelated,classify,related,dateOnly,dateRange,eventEndTime,isCurrent,dedupe} from './fry-radar-common.mjs';
test('canonical URL removes tracking and rejects Google News intermediates',()=>{
  assert.equal(canonical('https://example.kr/post?utm_source=foo&id=12#anchor'),'https://example.kr/post?id=12');
  assert.equal(canonical('https://news.google.com/rss/articles/abc'),null);
  assert.equal(canonical('javascript:alert(1)'),null);
});
test('date parsing validates leap days and an explicit Korean campaign end',()=>{
  assert.equal(dateOnly('2026.11.31'),null);
  assert.equal(dateOnly('2024.02.29'),'2024-02-29');
  assert.deepEqual(dateRange('2026.11.01 ~ 2026.11.30'),{eventStart:'2026-11-01',eventEnd:'2026-11-30'});
  assert.equal(eventEndTime('2026-11-30'),Date.parse('2026-11-30T23:59:59+09:00'));
});
test('known ongoing campaigns survive old article date and end automatically',()=>{
  const a={publishedAt:'2026-08-10T00:00:00Z',eventEnd:'2026-11-30'};
  assert.equal(isCurrent(a,Date.parse('2026-11-11T09:00:00+09:00')),true);
  assert.equal(isCurrent(a,Date.parse('2026-12-01T09:00:00+09:00')),false);
  assert.equal(isCurrent({publishedAt:null},Date.now()),false);
});
test('fries topic relevance and domestic filtering',()=>{
  assert.equal(related('롯데리아 포테이토 할인','11월 한정'),true);
  assert.equal(related('버거킹 신메뉴','매장 공지'),false);
  assert.equal(koreanRelated('세계 5개국 감자튀김 문화','https://note.com/blog/article'),false);
  assert.equal(koreanRelated('일본에서 출시한 감자튀김','https://example.com/article'),false);
  assert.equal(koreanRelated('한국에서 판매하는 미국 브랜드 감튀','https://example.com/article'),true);
  assert.equal(classify('감자튀김 굿즈 콜라보'),'goods');
});
test('canonicalization avoids duplicate articles',()=>{
  const items=[{title:'감자튀김 할인',url:'https://example.com/a?utm_medium=feed'},{title:'감자튀김 할인',url:'https://example.com/a'},{title:'감자튀김 할인',url:'https://example.com/b'}];
  assert.equal(dedupe(items).length,1);
  assert.equal(dedupe([...items,{title:'감자튀김 할인',url:'https://another-brand.kr/a'}]).length,2);
});
test('HTML entities and CDATA are decoded',()=>{
  assert.equal(cleanText('<![CDATA[감자튀김 &amp; 소스]]>'),'감자튀김 & 소스');
  assert.equal(normalizeTitle(' 감자튀김  할인 - 뉴시스'),'감자튀김 할인');
});

import {momPromotionUrl,momPromotionLinks,FRY} from './fry-radar-common.mjs';
test('Mom promotion detail links recognize real desktop and mobile paths, reject impostors',()=>{
  const base='https://momstouch.co.kr/promotion/list.php';
  assert.equal(momPromotionUrl('view.php?idx=357&pageNo=1',base),'https://momstouch.co.kr/promotion/view.php?idx=357');
  assert.equal(momPromotionUrl('/m/promotion/view.php?idx=318',base),'https://momstouch.co.kr/m/promotion/view.php?idx=318');
  assert.equal(momPromotionUrl('https://unrelated.example/promotion/view.php?idx=999',base),null);
  assert.equal(momPromotionUrl('list.php?idx=2',base),null);
  assert.deepEqual(momPromotionLinks('<a href="view.php?idx=357&amp;pageNo=1">행사</a><a href="/m/promotion/view.php?idx=357">중복</a><a href="https://evil.example/promotion/view.php?idx=999">외부</a><script>const link="/promotion/view.php?idx=318";</script>',base).map(x=>new URL(x.url).searchParams.get('idx')),['357','318']);
});
test('new fries spelling variants are relevant without matching unrelated fried foods',()=>{
  for(const title of ['케이준양념감자 할인','프렌치 후라이 쿠폰','컬리 프라이 출시','와플프라이 신메뉴','쉐이킹프라이 행사','트러플 프라이 출시'])assert.equal(FRY.test(title),true,title);
  assert.equal(FRY.test('치킨 후라이드 할인'),false);
  assert.equal(related('맘스터치 무료 세트업 행사','무료 세트업 행사에는 케이준양념감자가 포함됩니다'),true);
});

test('official Kakao channel root and exact path accepted, spoofed channels rejected',async()=>{
  const {officialHostAllowed}=await import('./fry-radar-common.mjs');
  const burger={host:'burgerking.co.kr',list:'https://www.burgerking.co.kr/event',channels:['_xcBxnxah']};
  const down={host:'pf.kakao.com',list:'https://pf.kakao.com/_feexixj'};
  assert.equal(officialHostAllowed('https://pf.kakao.com/_xcBxnxah',burger),true);
  assert.equal(officialHostAllowed('https://pf.kakao.com/_xcBxnxah/contents/posts/123',burger),true);
  assert.equal(officialHostAllowed('https://pf.kakao.com/_xcBxnxah_fake',burger),false);
  assert.equal(officialHostAllowed('https://pf.kakao.com/other?next=/_feexixj',down),false);
  assert.equal(officialHostAllowed('https://pf.kakao.com/_feexixj',down),true);
  assert.equal(officialHostAllowed('https://www.burgerking.co.kr/event',burger),true);
  assert.equal(officialHostAllowed('https://burgerking.co.kr.fake.com/event',burger),false);
});

import {radarLookbackDays,irrelevantNewsTitle} from './fry-radar-common.mjs';
test('daily recovery only retries a missed or stale primary run',()=>{
  const now=Date.parse('2026-12-08T12:47:00+09:00');
  assert.equal(collectionDue('47 3 * * *','2026-12-08T09:20:00+09:00',now),false);
  assert.equal(collectionDue('47 3 * * *','2026-12-07T09:20:00+09:00',now),true);
  assert.equal(collectionDue('47 3 * * *',null,now),true);
  assert.equal(radarLookbackDays('2026-11-23T09:00:00+09:00',now),18);
  assert.equal(radarLookbackDays('2026-10-01T09:00:00+09:00',now),30);
});
test('reject unrelated crime headline and suppress identical syndicated articles',()=>{
  assert.equal(irrelevantNewsTitle('차 없이 드라이브스루 찾은 美남성…주문 안받자 위협·매장 침입'),true);
  assert.equal(irrelevantNewsTitle('롯데리아 케이준 감자튀김 신메뉴 출시'),false);
  const title='롯데리아 청년농부 국산 감자로 만든 케이준 포테이토 한정 출시';
  const publishedAt='2026-12-07T00:00:00Z';
  assert.equal(dedupe([{title,publishedAt,url:'https://example.com/a'},{title,publishedAt,url:'https://another.example/b'}]).length,1);
  assert.equal(dedupe([{title:'첫 기사',url:'https://www.msn.com/ko-kr/news/a/ar-ABC123'},{title:'다른 제목',url:'https://www.msn.com/ko-kr/money/b/ar-ABC123'}]).length,1);
});

test('different publishers reporting the same named product launch produce one story',()=>{
 const date='2026-11-27T03:00:00Z';
 const a={id:'a',title:"롯데리아, 국산 감자 활용 'K-준 포테이토' 출시…30만개 한정",summary:'롯데리아 K-준 포테이토 30만개 한정 출시',url:'https://www.msn.com/ko-kr/news/a/ar-AA12',publishedAt:date};
 const b={id:'b',title:'롯데리아, 청년농부 감자로 만든 케이준 감자튀김 30만개 한정 판매',summary:'롯데리아가 사이드 메뉴 ‘K-준 포테이토’를 선보인다. 30만 개 한정 판매',url:'https://publisher.example/b',publishedAt:date};
 const out=dedupe([a,b]);
 assert.equal(out.length,1);assert.equal(out[0].id,'b');assert.deepEqual(out[0].duplicateSources,[a.url]);
 assert.equal(dedupe([...out,a]).length,1);
 assert.equal(dedupe([a,{...b,title:'롯데리아 K-준 포테이토 품절',summary:'K-준 포테이토 품절 소식'}]).length,2);
 assert.equal(dedupe([a,{...b,title:'롯데리아 K-준 포테이토 할인 쿠폰',summary:'K-준 포테이토 할인'}]).length,2);
 assert.equal(dedupe([a,{...b,publishedAt:'2026-12-30T03:00:00Z'}]).length,2);
});
test('same brand and month do not merge different campaigns or incompatible offer dates',()=>{
 const a={title:'롯데리아 포테이토 할인',summary:'포테이토 할인 1500원',url:'https://example.com/a',eventStart:'2026-12-01',eventEnd:'2026-12-10'};
 const b={...a,url:'https://example.com/b',eventEnd:'2026-12-31'};
 const c={...a,url:'https://other.example/c',summary:'포테이토 할인 2500원'};
 assert.equal(dedupe([a,b,c]).length,3);
 const d={title:"롯데리아 '트러플 프라이' 출시",summary:'트러플 프라이 출시',url:'https://example.com/d',publishedAt:'2026-12-01'};
 const e={...d,title:"롯데리아 '치즈 프라이' 출시",summary:'치즈 프라이 출시',url:'https://example.com/e'};
 assert.equal(dedupe([d,e]).length,2);
});
test('Christmas four-menu launch is one story even when headlines differ',()=>{
 const a={title:'맥도날드, 치즈 4종에 트러플 더했다 … 크리스마스 한정 메뉴 출시',summary:'한국맥도날드가 크리스마스 시즌 한정 메뉴 4종을 선보인다',url:'https://example.com/a',publishedAt:'2026-11-24'};
 const b={title:'맥도날드, 크리스마스 앞두고 신메뉴 4종 출시… 치즈 풍미 강화',summary:'크리스마스 시즌을 맞아 한정 메뉴 4종을 선보인다',url:'https://other.example/b',publishedAt:'2026-11-23'};
 assert.equal(dedupe([a,b]).length,1);
});

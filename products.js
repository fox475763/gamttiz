const catalogProducts = [
  ["감띠", "Gamtti", "반듯한 몸과 살짝 내민 혀, 노란 표면에 흩어진 하얀 소금 알갱이를 담았어요."],
  ["뚱감띠", "Ttung Gamtti", "넓적한 몸과 두툼한 옆면이 돋보여요. 늘 옆자리를 비워 두는 뚱감띠예요."],
  ["케이준띠", "Cajuntti", "길고 가느다란 몸에 초록빛 케이준 시즈닝이 콕콕 박혀 있어요."],
  ["탄감띠", "Tan Gamtti", "짙은 갈색으로 튀겨진 몸 위로 하얀 눈과 미소가 또렷하게 보여요."],
  ["덜감띠", "Deol Gamtti", "약속에 늦을까 봐 일찍 나온 덜감띠의 연한 빛깔을 살렸어요."],
  ["케찹 감띠", "Ketchup Gamtti", "머리 위로 돌돌 말아 올린 빨간 케찹이 발끝까지 똑 떨어졌어요."],
  ["빙빙이", "BingBingi", "냉동실의 찬 기운이 남은 푸른 몸과 떨리는 입 모양을 담았어요."],
  ["휜감띠", "Hwin Gamtti", "활처럼 휜 몸과 활짝 벌린 입이 한눈에 들어와요."],
  ["감감이와 띠띠", "GamGami & TtiTti", "한 조각에서 갈라진 두 친구의 잘린 면이 퍼즐처럼 맞물려요."],
  ["울룩불룩띠", "Ulluk Bulluk tti", "가장자리의 물결과 앞면의 줄무늬가 굴곡을 따라 이어져요."],
  ["웨지감띠", "Weji Gamtti", "둥근 껍질과 평평한 단면 사이로 옆으로 누운 얼굴을 찾아보세요."],
  ["부스러끼", "Bueureokki", "작은 갈색 조각 사이로 두 눈을 빼꼼 내민 부스러끼예요."],
  ["두리감띠", "Duri Gamtti", "등을 맞댄 두 친구가 서로 다른 방향을 바라봐요."],
  ["촉촉감띠", "Chokchok Gamtti", "기름을 머금고 부드럽게 구부러진 몸을 따라 색이 조금씩 달라져요."],
  ["버터갈릭감띠", "Butter Garlic Gamtti", "연노란 버터갈릭 소스가 머리부터 몸까지 리본처럼 감싸고 있어요."],
  ["매콤감띠", "Spicy Gamtti", "주황빛으로 달아오른 몸과 머리 위에 피어오른 작은 불꽃을 담았어요."]
];
const catalogGrid = document.getElementById('catalog-grid');
const catalogDialog = document.getElementById('catalog-dialog');
catalogProducts.forEach(([name, english, description], index) => {
  const number = String(index + 1).padStart(2, '0');
  const image = `assets/keyring-${number}.png`;
  const card = document.createElement('button');
  card.type = 'button'; card.className = 'catalog-card';
  card.setAttribute('aria-label', `${name} 제품 정보 보기`);
  const img = document.createElement('img');
  img.src = image; const variants=window.GTZDisplayAssets?.[image];if(variants?.length){img.srcset=variants.map(([url,w])=>url+' '+w+'w').join(', ');img.sizes='(max-width:600px) 45vw, 300px';} img.alt = `${name} 키링 ${index>=14?'디자인 이미지':'제품 사진'}`; img.loading = 'lazy'; img.decoding = 'async';
  const text = document.createElement('span'); text.className = 'catalog-card-text';
  const num = document.createElement('small'); num.textContent = `No. ${number}`;
  const title = document.createElement('strong'); title.textContent = name;
  text.append(num, title); card.append(img, text);
  card.addEventListener('click', () => {
    document.getElementById('catalog-dialog-image').src = image;
    document.getElementById('catalog-dialog-image').alt = `${name} 키링 제품 소개 이미지`;
    document.getElementById('catalog-dialog-number').textContent = `KEYRING / No. ${number} · ${index >= 14 ? '디자인 시안' : '제품 사진'}`;
    document.getElementById('catalog-dialog-title').textContent = name;
    document.getElementById('catalog-dialog-english').textContent = english;
    document.getElementById('catalog-dialog-description').textContent = description;
    document.getElementById('catalog-original').href = image;
    catalogDialog.showModal(); catalogDialog.scrollTop = 0;
  });
  catalogGrid.append(card);
});
document.getElementById('catalog-close').addEventListener('click', () => catalogDialog.close());
catalogDialog.addEventListener('click', event => {
  if (event.target !== catalogDialog) return;
  const bounds = catalogDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) catalogDialog.close();
});

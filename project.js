(() => {
  'use strict';
  const profiles=[
  ["감띠", "다른 친구들이 나오기 전에 자리를 가지런히 정리한다. 새 친구가 보이면 먼저 한 걸음 다가가 말을 건넨다.\n“오늘도 기분 좋게 바삭!”"],
  ["뚱감띠", "시끌벅적한 모임에서도 혼자 남은 친구를 금세 알아본다. 자기 옆에는 언제나 한 자리를 비워 둔다.\n“여기, 내 옆에 앉아!”"],
  ["케이준띠", "향신료를 두른 길쭉한 감띠. 산책하다 낯선 골목을 보면 슬쩍 방향을 튼다. 새로 찾은 길은 친구들에게도 알려 준다.\n“향긋하지요?”"],
  ["탄감띠", "뜨거운 기름 속에서 몸이 짙은 갈색으로 변했다. 이제는 그때의 실수담으로 풀이 죽은 친구를 웃게 한다.\n“앗, 뜨거! 그래도 나답지?”"],
  ["덜감띠", "약속에 늦을까 봐 기름에서 일찍 나왔다. 먼저 도착한 김에 천천히 풍경을 보며 친구에게 건넬 인사를 생각한다.\n“내가 먼저 와서 기다릴게!”"],
  ["케찹 감띠", "머리 위에 빨간 케찹을 얹고 다닌다. 거울을 볼 때마다 오늘 기분에 어울리는 새로운 케찹 모양을 상상한다.\n“머리 어때? 꽤 멋지지?”"],
  ["빙빙이", "아직 냉동실의 찬 기운이 남아 있다. 낯선 곳에서는 잠시 주변을 살피다가 따뜻한 친구 곁으로 조금씩 다가간다.\n“잠깐만, 아직 좀 차가워!”"],
  ["휜감띠", "몸이 휘어진 방향으로 고개를 기울인다. 다른 친구들은 곧장 지나쳐 버린 풍경을 혼자 발견할 때가 많다.\n“어? 이쪽에도 길이 있었네!”"],
  ["감감이와 띠띠", "한 조각에서 나뉜 두 친구. 좋아하는 놀이는 달라도 이야기를 나누다 보면 어느새 같은 말을 동시에 꺼낸다.\n“나도 그 말 하려고 했어!”"],
  ["울룩불룩띠", "몸의 굴곡마다 재미있는 별명을 붙인다. 친구들이 미처 몰랐던 작은 특징도 누구보다 먼저 찾아낸다.\n“내 모양이 내 매력이야!”"],
  ["웨지감띠", "누워서 하늘을 오래 바라본다. 친구가 지쳐 옆에 누우면 함께 구름 속에서 감자를 닮은 모양을 찾는다.\n“저 구름, 감자처럼 보이지 않아?”"],
  ["부스러끼", "작은 소리에도 구석으로 쏙 숨는다. 친구의 목소리라는 걸 알아채면 두 눈을 빼꼼 내밀고 먼저 장난을 건다.\n“나 여기 있어… 찾았어?”"],
  ["두리감띠", "둘이 등을 맞대고 서로 다른 쪽을 본다. 한쪽이 놓친 풍경을 다른 쪽이 알려 주며 나란히 걸을 속도를 맞춘다.\n“뒤쪽은 내가 볼게!”"],
  ["촉촉감띠", "기름을 머금어 몸이 말랑하다. 다들 바쁘게 움직이는 중에도 편한 자리를 찾아 친구의 긴 이야기를 들어 준다.\n“조금 천천히 가도 괜찮아.”"],
  ["버터갈릭감띠", "몸에 버터갈릭 소스를 부드럽게 두른다. 처음 만나는 친구에게도 작은 칭찬을 건네 긴장을 풀어 준다.\n“오늘도 부드럽게, 달콤하게!”"],
  ["매콤감띠", "작은 불꽃을 달고 힘차게 앞장선다. 정작 자기가 먹은 매운맛에 놀랄 때도 있지만 금방 기운을 되찾는다.\n“앗 매워! 그래도 도전!”"]
];
  const lineup=document.getElementById('project-lineup');
  const dialog=document.getElementById('edition-character-dialog');
  if(lineup&&dialog){
    let selected=0;
    const image=document.getElementById('edition-character-image');
    const number=document.getElementById('edition-character-number');
    const title=document.getElementById('edition-character-title');
    const description=document.getElementById('edition-character-description');
    const path=i=>'assets/illustrations/friend-'+String(i+1).padStart(2,'0')+'.svg';
    function show(i){
      selected=(i+profiles.length)%profiles.length;
      const [name,copy]=profiles[selected];
      image.src=path(selected);image.alt=name+' 원본 일러스트';
      number.textContent='GAMTTIZ / NO. '+String(selected+1).padStart(2,'0');
      title.textContent=name;description.textContent=copy;
      if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}
    }
    const fragment=document.createDocumentFragment();
    profiles.forEach(([name],i)=>{
      const button=document.createElement('button');button.type='button';button.className='edition-character';button.setAttribute('aria-label',name+' 원본 일러스트와 특징 보기');
      const no=document.createElement('span');no.textContent='NO. '+String(i+1).padStart(2,'0');
      const art=document.createElement('img');art.src=path(i);art.alt=name;art.loading='lazy';art.decoding='async';
      const caption=document.createElement('strong');caption.textContent=name;
      button.append(no,art,caption);button.addEventListener('click',()=>show(i));fragment.append(button);
    });
    lineup.append(fragment);
    dialog.querySelector('.edition-dialog-close').addEventListener('click',()=>dialog.close());
    dialog.querySelectorAll('[data-char-dir]').forEach(button=>button.addEventListener('click',()=>show(selected+Number(button.dataset.charDir))));
    dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  }

})();
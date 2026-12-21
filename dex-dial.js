/* Native horizontal snap with the same current / near / far transitions as the dial. */
(() => {
  'use strict';
  const grid = document.querySelector('#dex-grid');
  const shell = grid.closest('.dex-dial');
  const slider = document.querySelector('#dex-scroll');
  const label = document.querySelector('#dex-dial-number');
  const detail = document.querySelector('#dex-detail');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {number} = GTZFriends;
  let cards = [], rail = [], active = -1, buffer = 0, stride = 0;
  let frame = 0, settled = 0, drag = null, target = null, suppressClick = false;

  const logical = pos => (pos - buffer + cards.length) % cards.length;
  const closest = () => Math.max(0, Math.min(rail.length - 1, Math.round(grid.scrollLeft / stride)));
  // Measure distance in card pitches, independent of the scaled hit boxes.
  let hoverOffset = 0;
  function dock() {
    frame = 0;
    if (!cards.length || reduced.matches || !stride) return;
    const focus = grid.scrollLeft/stride + hoverOffset;
    rail.forEach((card,i)=>{
      const distance = i-focus;
      const weight = Math.exp(-.95*distance*distance);
      const scale = (.83+.17*weight).toFixed(3);
      if (card.style.getPropertyValue('--dock-scale') === scale) return;
      card.style.setProperty('--dock-scale',scale);
      card.style.setProperty('--dock-rise',(-7*weight).toFixed(1)+'px');
    });
  }
  function hover(offset) {
    hoverOffset = offset;
    if (!frame) frame = requestAnimationFrame(sync);
  }
  grid.addEventListener('pointermove',e=>{
    if (e.pointerType!=='mouse' || drag || e.buttons || !stride || reduced.matches) return;
    const box=grid.getBoundingClientRect();
    hover((e.clientX-box.left-box.width/2)/stride);
  });
  grid.addEventListener('pointerleave',()=>hover(0));
  grid.addEventListener('pointerdown',()=>hover(0));
  reduced.addEventListener('change',()=>hover(0));
  function sync() {
    frame = 0;
    if (!cards.length) return;
    dock();
    const pos = closest();
    if (pos === active) return;
    active = pos;
    const index = logical(pos);
    rail.forEach((el,i) => {
      el.classList.toggle('is-dial-current', i === pos);
      el.classList.toggle('is-dial-near', Math.abs(i-pos) === 1);
      el.classList.toggle('is-dial-far', Math.abs(i-pos) > 1);
    });
    cards.forEach((card,i) => {
      card.tabIndex = i === index ? 0 : -1;
      if (i === index) card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
    });
    label.textContent = number(index+1) + ' / ' + number(cards.length);
    slider.value = String(index+1);
    slider.setAttribute('aria-valuetext',label.textContent+' · '+cards[index].getAttribute('aria-label'));
  }
  function go(pos, instant=false) {
    if (!cards.length) return;
    target = Math.max(0, Math.min(pos,rail.length-1));
    grid.scrollTo({left:target*stride, behavior:instant || reduced.matches ? 'instant' : 'smooth'});
    clearTimeout(settled);
    settled = setTimeout(settle, 170);
  }
  function settle() {
    if (drag || !cards.length) return;
    const pos = closest(), home = buffer + logical(pos);
    // Switch from the visual continuation to the real card after native inertia.
    if (home !== pos) grid.scrollTo({left:home*stride,behavior:'instant'});
    target = null;
    sync();
    if (grid.contains(document.activeElement) && document.activeElement !== grid)
      cards[logical(home)].focus({preventScroll:true});
  }
  function step(delta, focus=false) {
    if (cards.length < 2) return;
    let pos = (target ?? closest()) + delta;
    if (buffer && (pos < 0 || pos >= rail.length)) {
      go(buffer + logical(pos-delta),true);
      pos = target + delta;
    }
    go(pos);
    if (focus) cards[logical(target)].focus({preventScroll:true});
  }
  // Offscreen copies are presentation only. The 20 original buttons own all data and dialogs.
  function preview(card) {
    const el = document.createElement('div');
    el.className = card.className;
    el.setAttribute('aria-hidden','true');
    el.dataset.preview = '';
    el.innerHTML = card.innerHTML;
    el.addEventListener('click',()=>card.click());
    return el;
  }
  function reset(keep=false) {
    const prior = keep && active >= 0 ? cards[logical(active)] : null;
    clearTimeout(settled);
    grid.querySelectorAll('[data-preview]').forEach(el=>el.remove());
    for (const el of grid.children) {
      el.classList.remove('is-dial-current','is-dial-near','is-dial-far');
      el.removeAttribute('aria-current');
      el.tabIndex = -1;
    }
    cards = [...grid.querySelectorAll('button[data-friend-id]:not([hidden])')];
    active = -1;
    target = null;
    hoverOffset = 0;
    slider.max = String(Math.max(1,cards.length));
    slider.disabled = cards.length<2;
    shell.hidden = !cards.length;
    if (!cards.length) {label.textContent = '0 / 0';return;}
    const width = parseFloat(getComputedStyle(cards[0]).width);
    stride = width + parseFloat(getComputedStyle(grid).columnGap);
    const side = Math.ceil((grid.clientWidth-width)/(2*stride));
    buffer = cards.length > 2*side+1 ? Math.min(side+2, cards.length) : 0;
    if (buffer) {
      grid.prepend(...cards.slice(-buffer).map(preview));
      grid.append(...cards.slice(0,buffer).map(preview));
    }
    rail = [...grid.children].filter(el=>!el.hidden);
    go(buffer + Math.max(0,cards.indexOf(prior)),true);
    sync();
  }
  grid.addEventListener('scroll',()=>{
    hover(0);
    clearTimeout(settled);
    settled = setTimeout(settle,150);
  },{passive:true});
  slider.addEventListener('input',()=>{
    hoverOffset = 0;
    go(buffer + slider.valueAsNumber - 1,true);
    sync();
  });
  grid.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key) || !cards.length) return;
    e.preventDefault();
    if (e.key.startsWith('Arrow')) step(e.key==='ArrowLeft'?-1:1,true);
    else {
      const index = e.key==='Home'?0:cards.length-1;
      cards[index].focus({preventScroll:true});
      go(buffer+index);
    }
  });
  // Horizontal trackpad gestures and touch retain the browser's inertia.
  let lastWheel=0, sum=0, lastStep=0;
  grid.addEventListener('wheel',e=>{
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX)>=Math.abs(e.deltaY) || cards.length<2) return;
    const bounds = grid.getBoundingClientRect();
    if (bounds.top < -1 || bounds.bottom > innerHeight+1) return;
    const now=performance.now();
    if (now-lastWheel>160 || Math.sign(sum)!==Math.sign(e.deltaY)) sum=0;
    lastWheel=now;
    if ((logical(closest())===0 && e.deltaY<0) || (logical(closest())===cards.length-1 && e.deltaY>0)) return;
    e.preventDefault();
    sum+=e.deltaY*(e.deltaMode ? 40 : 1);
    if (Math.abs(sum)>=32 && now-lastStep>230) {
      step(Math.sign(sum)); sum=0; lastStep=now;
    }
  },{passive:false});
  grid.addEventListener('pointerdown',e=>{
    suppressClick=false;
    if (e.pointerType!=='mouse' || e.button!==0 || cards.length<2) return;
    drag={id:e.pointerId,x:e.clientX,left:grid.scrollLeft,start:closest()};
  });
  grid.addEventListener('pointermove',e=>{
    if (!drag || e.pointerId!==drag.id) return;
    const delta=drag.x-e.clientX;
    if (!suppressClick && Math.abs(delta)<6) return;
    if (!suppressClick) {
      suppressClick=true;
      grid.setPointerCapture(e.pointerId);
      grid.classList.add('is-dragging');
    }
    grid.scrollLeft=drag.left+delta;
  });
  function release(e) {
    if (!drag || drag.id!==e.pointerId) return;
    const delta=(grid.scrollLeft-drag.left)/stride;
    const start=drag.start;
    drag=null;
    if (!suppressClick) return;
    grid.classList.remove('is-dragging');
    go(start+(Math.abs(delta)>.15 ? Math.sign(delta)*Math.max(1,Math.round(Math.abs(delta))) : 0));
    setTimeout(()=>{suppressClick=false},0);
  }
  grid.addEventListener('pointerup',release);
  grid.addEventListener('pointercancel',release);
  grid.addEventListener('lostpointercapture',release);
  grid.addEventListener('click',e=>{
    if(suppressClick){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.querySelector('#dex-search').addEventListener('input',()=>reset());
  document.querySelector('#dex-sort').addEventListener('change',()=>reset());
  document.querySelectorAll('[data-dex-filter]').forEach(b=>b.addEventListener('click',()=>reset()));
  detail.addEventListener('close',()=>{
    const index=cards.findIndex(el=>el.classList.contains('is-selected'));
    if (index>=0) {go(buffer+index,true);sync();}
  });
  grid.tabIndex=-1;
  reset();
  if ('ResizeObserver' in window) new ResizeObserver(()=>reset(true)).observe(grid);
  else window.addEventListener('resize',()=>reset(true));
})();

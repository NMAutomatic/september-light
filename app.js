(() => {
  'use strict';
  const scene = document.getElementById('experience');
  const cake = document.getElementById('birthday-cake');
  const message = document.getElementById('wish-message');
  const hint = document.getElementById('cake-hint');
  const launchButton = document.getElementById('launch-fireworks');
  const status = document.getElementById('firework-status');
  const music = document.getElementById('birthday-music');
  const musicButton = document.getElementById('music-toggle');
  const musicLabel = document.getElementById('music-label');
  const musicStatus = document.getElementById('music-status');
  let musicRequested = false, musicAttempt = 0;
  music.volume = .65;

  function showMusicState(state) {
    const playing = state === 'playing';
    const loading = state === 'loading';
    musicButton.classList.toggle('is-playing', playing);
    musicButton.setAttribute('aria-pressed', String(playing));
    musicButton.setAttribute('aria-busy', String(loading));
    musicButton.setAttribute('aria-label', playing ? '暂停《生日快乐》' : loading ? '取消音乐播放' : '播放《生日快乐》');
    musicLabel.textContent = playing ? '暂停音乐' : loading ? '正在加载' : state === 'error' ? '重试音乐' : '开启音乐';
  }
  function pauseMusic() {
    musicRequested = false;
    musicAttempt++;
    music.pause();
    showMusicState('paused');
  }
  function musicFailed() {
    if (!musicRequested) return;
    pauseMusic();
    showMusicState('error');
    musicStatus.textContent = '音乐暂时没能播放，点一下音乐按钮可以重试。';
  }
  musicButton.addEventListener('click', async event => {
    event.stopPropagation();
    if (musicRequested) {
      pauseMusic();
      musicStatus.textContent = '音乐已暂停。';
      return;
    }
    musicRequested = true;
    const attempt = ++musicAttempt;
    musicStatus.textContent = '';
    showMusicState('loading');
    try {
      if (music.error) music.load();
      await music.play();
    } catch (error) {
      if (attempt === musicAttempt) musicFailed();
    }
  });
  music.addEventListener('playing', () => {
    if (!musicRequested || document.hidden) { pauseMusic(); return; }
    showMusicState('playing');
    musicStatus.textContent = '正在播放《生日快乐》的音乐盒旋律。';
  });
  music.addEventListener('waiting', () => { if (musicRequested) showMusicState('loading'); });
  music.addEventListener('pause', () => {
    if (musicRequested && music.paused) pauseMusic();
  });
  music.addEventListener('error', musicFailed);
  window.addEventListener('pagehide', pauseMusic);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.getElementById('fireworks');
  const ctx = canvas.getContext('2d');
  const starsCanvas = document.getElementById('stars');
  const starCtx = starsCanvas.getContext('2d');
  let width = 0, height = 0, dpr = 1;
  let rockets = [], sparks = [], raf = 0, lastFrame = 0;
  let out = false, showTimers = [], stillTimer = 0, resizeTimer = 0;
  let launchCount = 0, chosenPalette = 0, activePanel = 'wish', showEndTimer = 0;
  const palettes = [
    ['#f9de9f', '#eeb879', '#fff1c9'],
    ['#ecb4cb', '#f5dfd9', '#d6a0ca'],
    ['#b9b2ec', '#ebdcff', '#d2cbe9'],
    ['#edc584', '#eed4bd', '#e7a6a8']
  ];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function clearScheduledShow() {
    if (scene.classList.contains('is-showing')) document.getElementById('show-note').textContent = '烟花已暂停，点一下可以重新播放。';
    showTimers.forEach(clearTimeout);
    showTimers = [];
    clearTimeout(showEndTimer);
    scene.classList.remove('is-showing');
    launchButton.disabled = false;
  }
  function configureCanvas(element, context) {
    if (!context) return;
    element.width = Math.round(width * dpr);
    element.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawStars() {
    if (!starCtx) return;
    starCtx.clearRect(0, 0, width, height);
    let seed = 913;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const count = Math.min(100, Math.round(width * height / 8500));
    for (let i = 0; i < count; i++) {
      const x = random() * width, y = random() * height * .94;
      const radius = random() * 1.15 + .35;
      starCtx.globalAlpha = .14 + random() * .5;
      starCtx.fillStyle = i % 4 === 0 ? '#e4c19e' : '#ede1ea';
      starCtx.beginPath();
      starCtx.arc(x, y, radius, 0, Math.PI * 2);
      starCtx.fill();
      if (i % 13 === 0) {
        starCtx.globalAlpha *= .65;
        starCtx.fillRect(x - 3, y - .35, 6, .7);
        starCtx.fillRect(x - .35, y - 3, .7, 6);
      }
    }
    starCtx.globalAlpha = 1;
  }
  function stopAnimation() {
    cancelAnimationFrame(raf);
    raf = 0;
    lastFrame = 0;
    rockets = [];
    sparks = [];
    clearTimeout(stillTimer);
    if (ctx) ctx.clearRect(0, 0, width, height);
  }
  function resize() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    stopAnimation();
    configureCanvas(canvas, ctx);
    configureCanvas(starsCanvas, starCtx);
    drawStars();
  }
  function drawStillBurst(x, y, palette) {
    if (!ctx) return;
    clearTimeout(stillTimer);
    ctx.clearRect(0, 0, width, height);
    const radius = Math.min(width * .18, 96);
    for (let i = 0; i < 28; i++) {
      const angle = i / 28 * Math.PI * 2;
      ctx.fillStyle = palette[i % palette.length];
      ctx.globalAlpha = .8;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = .35;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * radius * .57, y + Math.sin(angle) * radius * .57, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    stillTimer = setTimeout(() => ctx.clearRect(0, 0, width, height), 1400);
  }
  function burst(x, y, palette, shape) {
    const count = width < 600 ? 62 : 88;
    const scale = Math.min(width / 680, 1);
    const speed = 135 + 95 * scale;
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2 + Math.random() * .04;
      const power = shape === 1 ? speed * (.9 + Math.random() * .1) : speed * (.32 + Math.random() * .68);
      const heartX = 16 * Math.pow(Math.sin(angle), 3);
      const heartY = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle));
      sparks.push({x, y, vx:shape === 3 ? heartX * speed / 17 : Math.cos(angle) * power, vy:shape === 3 ? heartY * speed / 17 : Math.sin(angle) * power,
        color:palette[i % palette.length], age:0, life:1.65 + Math.random() * 1.0,
        radius:.95 + Math.random() * .85, trail:[], gravity:shape === 2 ? 36 : 23,
        drag:shape === 2 ? .7 : 1.2});
    }
    if (sparks.length > 850) sparks.splice(0, sparks.length - 850);
  }
  function ensureFrame() {
    if (!raf && ctx && !document.hidden) {
      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  function launch(x, y, shapeOverride) {
    if (!ctx || document.hidden) return;
    x = clamp(x, 26, width - 26);
    y = clamp(y, 46, height * .8);
    const palette = palettes[activePanel === 'fireworks' ? chosenPalette : launchCount % palettes.length];
    launchCount++;
    if (reducedMotion.matches) {
      drawStillBurst(x, y, palette);
      return;
    }
    rockets.push({x:clamp(x + (Math.random() - .5) * 140, 20, width - 20), y:height + 12,
      targetX:x, targetY:y, age:0, duration:.5 + Math.random() * .18,
      palette, shape:shapeOverride ?? launchCount % 3, previous:[]});
    if (rockets.length > 10) rockets.shift();
    ensureFrame();
  }
  function frame(now) {
    raf = 0;
    if (!ctx || document.hidden) return;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .04) : 1 / 60;
    lastFrame = now;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    rockets = rockets.filter(rocket => {
      rocket.age += dt;
      const progress = Math.min(1, rocket.age / rocket.duration);
      const eased = 1 - Math.pow(1 - progress, 1.7);
      const x = rocket.x + (rocket.targetX - rocket.x) * eased;
      const y = rocket.y + (rocket.targetY - rocket.y) * eased;
      rocket.previous.push({x, y});
      if (rocket.previous.length > 7) rocket.previous.shift();
      ctx.strokeStyle = rocket.palette[0];
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = .65;
      ctx.beginPath();
      rocket.previous.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      ctx.stroke();
      ctx.fillStyle = '#fff1d9';
      ctx.globalAlpha = .95;
      ctx.beginPath(); ctx.arc(x, y, 1.9, 0, Math.PI * 2); ctx.fill();
      if (progress === 1) {
        burst(rocket.targetX, rocket.targetY, rocket.palette, rocket.shape);
        return false;
      }
      return true;
    });
    sparks = sparks.filter(spark => {
      spark.age += dt;
      if (spark.age >= spark.life) return false;
      spark.trail.push({x:spark.x, y:spark.y});
      if (spark.trail.length > 5) spark.trail.shift();
      spark.vx *= Math.exp(-spark.drag * dt);
      spark.vy *= Math.exp(-spark.drag * dt);
      spark.vy += spark.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      const fade = Math.pow(1 - spark.age / spark.life, 1.2);
      ctx.strokeStyle = spark.color;
      ctx.globalAlpha = fade * .62;
      ctx.lineWidth = spark.radius * .8;
      ctx.beginPath();
      spark.trail.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      ctx.lineTo(spark.x, spark.y); ctx.stroke();
      ctx.fillStyle = spark.color;
      ctx.globalAlpha = fade;
      ctx.beginPath(); ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (rockets.length || sparks.length) raf = requestAnimationFrame(frame);
    else { ctx.clearRect(0, 0, width, height); lastFrame = 0; }
  }
  function playShow(forWish = false) {
    clearScheduledShow();
    if (reducedMotion.matches) {
      launch(width * .5, height * .25);
      return;
    }
    const positions = forWish
      ? [[.22,.31,0],[.79,.27,250],[.5,.18,700]]
      : [[.25,.32,0],[.74,.26,280],[.48,.19,640],[.22,.47,1070],[.78,.43,1430]];
    for (const [x, y, delay] of positions) {
      showTimers.push(setTimeout(() => launch(width * x, height * y), delay));
    }
  }
  cake.addEventListener('click', event => {
    event.stopPropagation();
    out = !out;
    cake.classList.toggle('is-out', out);
    cake.setAttribute('aria-pressed', String(out));
    cake.setAttribute('aria-label', out ? '重新点亮蜡烛' : '吹灭蜡烛并许愿');
    message.classList.toggle('is-wished', out);
    message.textContent = out ? '愿你之后过得很好，万事胜意。' : '先许个愿吧。';
    hint.textContent = out ? '再点一次，可以重新点亮。' : '点一下蛋糕，吹灭蜡烛。';
    document.getElementById('wish-eyebrow').textContent = out ? 'MAY YOUR WISH COME TRUE' : 'MAKE A WISH';
    if (out) { clearScheduledShow(); showTimers.push(setTimeout(() => playShow(true), 650)); }
    else clearScheduledShow();
  });
  const showNote = document.getElementById('show-note');
  launchButton.addEventListener('click', event => {
    event.stopPropagation();
    clearScheduledShow();
    if (reducedMotion.matches) { launch(width * .5, height * .4, 3); showNote.textContent = '生日快乐，Talechen。'; return; }
    scene.classList.add('is-showing');
    launchButton.disabled = true;
    showNote.textContent = '烟花正在播放。';
    const sequence = [[.24,.35,0],[.76,.3,700],[.48,.22,1450],[.19,.48,2400],[.82,.42,2800],[.38,.3,3800],[.67,.22,4300],[.25,.25,5400],[.78,.28,5700],[.5,.37,7300,3]];
    sequence.forEach(([x,y,delay,shape]) => showTimers.push(setTimeout(() => launch(width*x,height*y,shape),delay)));
    showEndTimer = setTimeout(() => { scene.classList.remove('is-showing'); launchButton.disabled = false; showNote.textContent = '再点一次，可以重新播放。'; status.textContent = '生日烟花表演已结束。'; },10400);
  });
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function switchPanel(name, focus = false) {
    activePanel = name;
    clearScheduledShow(); stopAnimation();
    for (const tab of tabs) {
      const selected = tab.id === 'tab-' + name;
      tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
      if (selected && focus) tab.focus();
    }
    scene.dataset.scene = name;
    window.scrollTo({top:0,left:0,behavior:'auto'});
    showNote.textContent = '可以选颜色，也可以直接点夜空。';
  }
  tabs.forEach((tab,index) => {
    tab.addEventListener('click', () => switchPanel(tab.id.slice(4)));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); switchPanel(tabs[next].id.slice(4),true); }
    });
  });
  document.querySelector('.date-mark').addEventListener('click', event => {event.preventDefault(); switchPanel('wish');});
  document.querySelectorAll('[data-palette]').forEach(button => button.addEventListener('click', () => {
    chosenPalette = Number(button.dataset.palette);
    document.querySelectorAll('[data-palette]').forEach(b => { const selected = b === button; b.classList.toggle('is-selected',selected); b.setAttribute('aria-pressed',String(selected)); });
  }));
  const blessings = [
    ['Enjoy the little things.','多一点开心，少一点烦恼。'],
    ['Be yourself.','做自己喜欢的事。'],
    ['Keep going.','想尝试的事，就慢慢去做。'],
    ['Rest well.','忙的时候，也记得好好休息。'],
    ['Good luck.','接下来的一岁，顺顺利利。']
  ];
  const collected = new Set();
  const stars = [...document.querySelectorAll('[data-star]')];
  const points = [[105,177],[238,84],[364,150],[497,69],[595,189]];
  const resetStars = document.getElementById('reset-stars');
  stars.forEach(button => button.addEventListener('click', event => {
    event.stopPropagation();
    const i = Number(button.dataset.star), fresh = !collected.has(i);
    collected.add(i); button.setAttribute('aria-pressed','true');
    button.classList.remove('just-lit'); void button.offsetWidth; button.classList.add('just-lit');
    document.getElementById('star-word').textContent = blessings[i][0];
    document.getElementById('star-message').textContent = blessings[i][1];
    document.getElementById('star-progress').textContent = collected.size === 5 ? 'TALECHEN · 09.13 · 你的星座已点亮' : collected.size + ' / 5 颗星已点亮';
    let path = '';
    for(let j=0;j<4;j++) if(collected.has(j)&&collected.has(j+1)) path += 'M'+points[j].join(' ')+'L'+points[j+1].join(' ');
    document.getElementById('collected-lines').setAttribute('d',path);
    if (collected.size === 5) { resetStars.hidden = false; if(fresh) playShow(true); }
  }));
  resetStars.addEventListener('click', () => {
    collected.clear(); stars.forEach(b => {b.setAttribute('aria-pressed','false');b.classList.remove('just-lit');});
    document.getElementById('collected-lines').setAttribute('d','');
    document.getElementById('star-word').textContent = 'Five little wishes.';
    document.getElementById('star-message').textContent = '选一颗星星。';
    document.getElementById('star-progress').textContent = '0 / 5 颗星已点亮';
    resetStars.hidden = true; stars[0].focus(); clearScheduledShow(); stopAnimation();
  });
  const birthdayCard = document.getElementById('birthday-card');
  let cardOpen = false;
  birthdayCard.addEventListener('click',event => {
    event.stopPropagation();cardOpen=!cardOpen;
    birthdayCard.classList.toggle('is-open',cardOpen);birthdayCard.setAttribute('aria-pressed',String(cardOpen));birthdayCard.setAttribute('aria-label',cardOpen?'合上生日卡':'打开生日卡');
    if(cardOpen) birthdayCard.setAttribute('aria-describedby','card-back'); else birthdayCard.removeAttribute('aria-describedby');
    document.getElementById('card-front').setAttribute('aria-hidden',String(cardOpen));document.getElementById('card-back').setAttribute('aria-hidden',String(!cardOpen));
    document.getElementById('gift-fireworks').hidden=!cardOpen;
    document.getElementById('card-status').textContent=cardOpen?'点一下卡片，可以合上。':'生日快乐，Talechen。';
    document.getElementById('gift-panel').classList.toggle('is-opened',cardOpen);
    if(cardOpen) playShow(true); else {clearScheduledShow();stopAnimation();}
  });
  document.getElementById('gift-fireworks').addEventListener('click',()=>{switchPanel('fireworks',true);launchButton.click();});
  scene.addEventListener('click', event => {
    if (event.target.closest('button, a, nav') || event.detail === 0 || activePanel === 'gift') return;
    launch(event.clientX, event.clientY);
  });
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 100);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearScheduledShow(); stopAnimation(); pauseMusic(); }
  });
  const motionChanged = () => { clearScheduledShow(); stopAnimation(); };
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', motionChanged);
  else if (reducedMotion.addListener) reducedMotion.addListener(motionChanged);
  resize();
})();

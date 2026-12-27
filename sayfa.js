// silent previews run only while they are on screen; a film plays with sound after a click
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver(es => es.forEach(({target: v, isIntersecting}) => {
  if (v.controls) { if (!isIntersecting) v.pause(); return; }
  if (isIntersecting && !calm) v.play().catch(() => {}); else v.pause();
}), {rootMargin: '80px'});
document.querySelectorAll('video[data-loop]').forEach(v => seen.observe(v.closest('.cmp') ? v : v));

document.querySelectorAll('.player').forEach(p => {
  const name = p.closest('.work').querySelector('h2').textContent;
  const b = document.createElement('button');
  b.className = 'play'; b.type = 'button';
  b.textContent = 'Play with sound, ' + p.dataset.len;
  b.setAttribute('aria-label', `Play ${name} with sound, ${p.dataset.len}`);
  p.append(b);
  b.onclick = () => {
    const v = p.querySelector('video');
    v.muted = false; v.loop = false; v.controls = true; v.src = p.dataset.src;
    p.classList.add('on'); b.remove(); v.focus(); v.play().catch(() => {});
    v.onplay = () => document.querySelectorAll('.player.on video').forEach(o => o !== v && o.pause());
  };
});

// before and after: one file holds both pictures side by side, so they can never drift apart
document.querySelectorAll('.cmp').forEach(c => {
  const v = c.querySelector('video'), cv = c.querySelector('canvas'), g = cv.getContext('2d'), r = c.querySelector('input');
  const draw = () => {
    if (v.readyState < 2) return;
    const w = v.videoWidth / 2, h = v.videoHeight, x = r.value / 100;
    g.drawImage(v, w, 0, w, h, 0, 0, cv.width, cv.height);
    if (x > 0) g.drawImage(v, 0, 0, w * x, h, 0, 0, cv.width * x, cv.height);
  };
  const tick = () => { draw(); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick); };
  r.oninput = () => { c.style.setProperty('--x', r.value + '%'); draw(); };
  v.addEventListener('loadeddata', draw); tick();
  if (calm) v.preload = 'auto';
});

// the opening is calm: every film is a still, and only one of them moves at a time. Pointing at a film plays that one
const cells = [...document.querySelectorAll('.wall .cell')], wall = document.querySelector('.wall');
if (wall) {
  let now = -1, timer = 0, held = false, near = false;
  cells.forEach(c => { const v = c.querySelector('video'); c.style.backgroundImage = `url("${v.poster}")`; v.style.opacity = 0; });
  const only = i => {
    cells.forEach((c, n) => { const v = c.querySelector('video'); if (n !== i) { v.style.opacity = 0; v.pause(); } });
    if (i < 0) return;
    now = i; const v = cells[i].querySelector('video'); v.currentTime = 0;
    v.play().then(() => { if (now === i && !v.paused) v.style.opacity = 1; }).catch(() => {});
  };
  const next = () => { clearTimeout(timer); if (!near || held || calm) return; only((now + 1) % cells.length); timer = setTimeout(next, 4500); };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) next(); else { clearTimeout(timer); only(-1); } }, {threshold: .15}).observe(wall);
  cells.forEach((c, i) => {
    const on = () => { held = true; clearTimeout(timer); only(i); }, off = () => { held = false; clearTimeout(timer); timer = setTimeout(next, 900); };
    c.addEventListener('pointerenter', e => e.pointerType === 'mouse' && on()); c.addEventListener('pointerleave', e => e.pointerType === 'mouse' && off());
  });
}

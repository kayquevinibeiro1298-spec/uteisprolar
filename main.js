/* Úteis pro Lar — página de links. Técnica: palco fixo com <canvas> desenhando frames do vídeo
   conforme a rolagem (GSAP ScrollTrigger + Lenis), neve leve em canvas, cards revelados ao rolar. */
const V = window.HERO_VIDEO, N = V.quantidade;
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raiz = document.documentElement;
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/* ---------- Instagram (liga/desliga em config.js: window.INSTAGRAM.handle) ---------- */
(function aplicaInstagram() {
  const handle = (window.INSTAGRAM && window.INSTAGRAM.handle || '').replace(/^@/, '').trim();
  const url = handle ? `https://www.instagram.com/${handle}/` : '';
  const topo = document.getElementById('topo-ig');
  const fechoBtn = document.getElementById('fecho-ig');
  const fechoTxt = document.getElementById('fecho-txt');
  const rodape = document.getElementById('rodape-ig');
  if (!handle) return;
  if (topo) { topo.hidden = false; topo.href = url; topo.textContent = '@' + handle; }
  if (fechoBtn) { fechoBtn.hidden = false; fechoBtn.href = url; fechoBtn.textContent = 'Seguir @' + handle; }
  if (fechoTxt) fechoTxt.textContent = 'Novos achadinhos toda semana no Instagram.';
  if (rodape) { rodape.hidden = false; rodape.innerHTML = `<a href="${url}" target="_blank" rel="noopener">Instagram @${handle}</a> · `; }
})();


/* ---------- cards ---------- */
const grade = document.getElementById('grade');
grade.innerHTML = window.PRODUTOS.map(p => {
  const nota = p.nota ? `<p class="card__nota"><b>★ ${p.nota}</b> · ${p.vendidos} vendidos</p>` : (p.vendidos ? `<p class="card__nota">${p.vendidos} vendidos</p>` : '');
  const ouro = /até R\$|Mais vendido|mais em conta/i.test(p.selo) ? ' card__selo--ouro' : '';
  return `<article class="card" data-cats="${p.cats.join(' ')}">
    <div class="card__foto"><span class="card__selo${ouro}">${p.selo}</span><img src="${p.foto}" alt="${p.nome}" width="440" height="440" loading="lazy" decoding="async"></div>
    <div class="card__corpo">
      <h3 class="card__nome">${p.nome}</h3>
      <p class="card__ben">${p.beneficio}</p>
      ${nota}
      <div class="card__preco"><small>a partir de</small><strong>${brl(p.preco)}</strong></div>
      <p class="card__var">preço pode variar</p>
      <a class="card__btn" href="${p.link}" target="_blank" rel="sponsored noopener noreferrer" aria-label="Ver no Mercado Livre: ${p.nome}">Ver no Mercado Livre <span aria-hidden="true">→</span></a>
    </div></article>`;
}).join('');

/* filtros */
const chips = [...document.querySelectorAll('.chip')];
chips.forEach(c => c.addEventListener('click', () => {
  chips.forEach(x => x.classList.toggle('is-on', x === c));
  const cat = c.dataset.cat; let n = 0;
  grade.querySelectorAll('.card').forEach(el => {
    const ok = cat === 'todos' || el.dataset.cats.split(' ').includes(cat);
    el.classList.toggle('is-oculto', !ok); if (ok) { n++; if (window.gsap && !reduz) gsap.fromTo(el, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', delay: n * .05, overwrite: true }); }
  });
  document.getElementById('vazio').hidden = n > 0;
  if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 50);
}));

/* ---------- topo ---------- */
const topo = document.getElementById('topo'), folha = document.querySelector('.folha'), bar = document.querySelector('.progress');
let ultimoY = 0;
function atualizaTopo(y) {
  const sobreHero = folha.getBoundingClientRect().top > 60;
  topo.classList.toggle('is-solid', !sobreHero);
  if (Math.abs(y - ultimoY) > 4) { topo.classList.toggle('is-hidden', !sobreHero && y > ultimoY); ultimoY = y; }
  const h = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `translateX(-50%) scaleX(${h > 0 ? y / h : 0})`;
}
addEventListener('scroll', () => atualizaTopo(scrollY), { passive: true }); atualizaTopo(scrollY);

/* ---------- frases ---------- */
const frases = [...document.querySelectorAll('.frase')], passos = [...document.querySelectorAll('.hero__passos b')];
let fa = 0;
const mostra = i => { if (i === fa) return; frases[fa].classList.remove('is-on'); frases[i].classList.add('is-on'); passos.forEach((b, k) => b.classList.toggle('on', k === i)); fa = i; };

/* ---------- canvas de frames ---------- */
const canvas = document.getElementById('heroCanvas'), ctx = canvas.getContext('2d');
const imgs = new Array(N); let progresso = 0, ultima = -1, prox = 0, ativos = 0;
const pronto = im => im && im.complete && im.naturalWidth > 0;
const nome = i => `${V.pasta}/${String(i + 1).padStart(4, '0')}.webp`;
function pega() {
  while (ativos < 4 && prox < N) {
    const i = prox++, im = new Image(); imgs[i] = im; ativos++;
    im.onload = im.onerror = () => { ativos--; if (i === 0 && pronto(im)) { ultima = -1; render(); requestAnimationFrame(() => raiz.classList.add('frames-prontos')); } else if (Math.abs(i - progresso * (N - 1)) < 2) ultima = -1; pega(); };
    im.src = nome(i);
  }
}
const proximo = i => { for (let k = Math.min(i, N - 1); k >= 0; k--) if (pronto(imgs[k])) return imgs[k]; return null; };
function pinta(img, a, z) {
  const cw = canvas.width, ch = canvas.height, s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * z;
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.globalAlpha = a; ctx.drawImage(img, (cw - w) * V.focoX, (ch - h) * V.focoY, w, h);
}
function render() {
  const pos = progresso * (N - 1);
  if (Math.abs(pos - ultima) < .005) return;
  const a = Math.floor(pos), t = pos - a, f1 = proximo(a), f2 = proximo(Math.min(a + 1, N - 1));
  if (!f1) return; ultima = pos;
  const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const z = 1 + .05 * progresso; ctx.globalAlpha = 1; pinta(f1, 1, z);
  if (f2 && f2 !== f1 && t > .02) pinta(f2, t, z); ctx.globalAlpha = 1;
}
addEventListener('resize', () => { ultima = -1; render(); });

/* ---------- neve leve ---------- */
(function neve() {
  if (reduz) return;
  const c = document.getElementById('neve'), x = c.getContext('2d');
  let W, H, fl = []; const q = innerWidth < 600 ? 34 : 60;
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  size(); addEventListener('resize', size);
  for (let i = 0; i < q; i++) fl.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 2.2 + .6, v: Math.random() * .7 + .35, d: Math.random() * 6 });
  let t = 0, vis = true; document.addEventListener('visibilitychange', () => { vis = !document.hidden; if (vis) loop(); });
  function loop() {
    if (!vis) return; t += .01; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.8)';
    fl.forEach(f => { f.y += f.v; f.x += Math.sin(t + f.d) * .4; if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill(); });
    requestAnimationFrame(loop);
  }
  loop();
})();

function divide(el) {
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.append(' '); else { const w = document.createElement('span'); w.className = 'w'; w.innerHTML = `<span>${p}</span>`; f.append(w); } }); c.replaceWith(f); }
    else if (c.nodeType === 1) walk(c);
  });
  walk(el); return el.querySelectorAll('.w>span');
}

/* ---------- animações ---------- */
(function inicia() {
  if (!reduz) { pega(); } else { raiz.classList.add('estatico'); document.querySelector('.hero').style.height = '100svh'; return; }
  if (typeof gsap === 'undefined') { raiz.classList.add('estatico'); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (typeof Lenis !== 'undefined') {
    const lenis = new Lenis({ duration: 1.1 });
    lenis.on('scroll', () => { ScrollTrigger.update(); atualizaTopo(scrollY); });
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const al = a.getAttribute('href'); if (al.length > 1 && document.querySelector(al)) { e.preventDefault(); lenis.scrollTo(al, { offset: 0 }); } }));
  }
  gsap.from('.hero__texto .eyebrow,.hero__texto .btn', { y: 26, opacity: 0, duration: 1, stagger: .15, ease: 'power3.out', delay: .1 });
  gsap.from('.palco', { scale: 1.08, duration: 2.2, ease: 'power3.out' });
  const hero = document.querySelector('.hero');
  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: () => '+=' + Math.max(200, hero.offsetHeight - innerHeight * 1.3),
    scrub: .7, invalidateOnRefresh: true,
    onUpdate: s => { progresso = s.progress; mostra(progresso < .34 ? 0 : progresso < .67 ? 1 : 2); render(); }
  });
  gsap.to('.hero__scroll', { opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '+=160', scrub: true } });
  document.querySelectorAll('.split').forEach(el => gsap.from(divide(el), { yPercent: 110, duration: 1, ease: 'power4.out', stagger: .05, scrollTrigger: { trigger: el, start: 'top 88%' } }));
  gsap.utils.toArray('.reveal').forEach(el => gsap.from(el, { y: 24, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
  gsap.utils.toArray('.card').forEach(el => {
    gsap.from(el, { y: 60, opacity: 0, scale: .96, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
    gsap.from(el.querySelector('.card__foto img'), { scale: 1.18, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  });
  gsap.from('.fecho', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.fecho', start: 'top 92%' } });
  addEventListener('load', () => ScrollTrigger.refresh());
})();

/* =====================================================================
   hartz.lab — interações e animações
   ===================================================================== */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mq = q => { try { return window.matchMedia ? matchMedia(q) : null; } catch { return null; } };
  const root = document.documentElement;
  const body = document.body;

  /* "Reduzir movimento" (ativado, por exemplo, pelo modo de desempenho do Windows):
     o site continua funcionando, só troca movimentos grandes por transições suaves. */
  const reduced = !!(mq('(prefers-reduced-motion: reduce)') || {}).matches;
  const finePointer = !!(mq('(hover: hover) and (pointer: fine)') || {}).matches;

  /* Armazenamento protegido: alguns navegadores/modos bloqueiam e lançam erro */
  const safeStorage = type => {
    let s = null;
    try { s = window[type]; s.getItem('__t'); } catch { s = null; }
    return {
      get: k => { try { return s ? s.getItem(k) : null; } catch { return null; } },
      set: (k, v) => { try { s && s.setItem(k, v); } catch {} }
    };
  };
  const session = safeStorage('sessionStorage');

  /* Modo leve: máquinas fracas, economia de dados ou economia de energia.
     Desliga os efeitos mais caros (blur, sombras, paralaxe) e mantém o resto. */
  const conn = navigator.connection || {};
  let lite = !!(conn.saveData ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2));
  const setLite = () => { lite = true; root.classList.add('lite'); };
  if (lite) setLite();

  /* =====================================================================
     IDIOMA (PT-BR / EN-US)
     O português é lido do próprio HTML; o inglês vem do i18n.js
     ===================================================================== */
  const DICT = window.HZ_I18N || { pt: {}, en: {} };
  const PT = Object.assign({}, DICT.pt);
  $$('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (!(k in PT)) PT[k] = el.innerHTML.trim();
  });
  $$('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(';').forEach(pair => {
      const [attr, k] = pair.split(':');
      if (!(k in PT)) PT[k] = el.getAttribute(attr);
    });
  });
  const metaDesc = $('meta[name="description"]');

  // padrão: PT-BR. A escolha do visitante vale só enquanto a aba estiver aberta.
  let lang = session.get('hz-lang') === 'en' ? 'en' : 'pt';

  const t = k => (lang === 'en' && DICT.en[k] != null ? DICT.en[k] : PT[k]);

  function applyLang(next) {
    lang = next;
    root.lang = lang === 'en' ? 'en' : 'pt-BR';
    $$('[data-i18n]').forEach(el => {
      const v = t(el.dataset.i18n);
      if (v == null) return;
      el.innerHTML = el.classList.contains('btn-txt') ? `<span>${v}</span>` : v;
    });
    $$('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(pair => {
        const [attr, k] = pair.split(':');
        const v = t(k);
        if (v != null) el.setAttribute(attr, v);
      });
    });
    if (metaDesc) metaDesc.setAttribute('content', t('meta.desc'));
    session.set('hz-lang', lang);
    document.dispatchEvent(new CustomEvent('hz:lang'));
  }
  applyLang(lang);

  /* ---------- Texto rolante dos botões ---------- */
  $$('.btn-txt').forEach(el => {
    if (!el.firstElementChild) el.innerHTML = `<span>${el.innerHTML}</span>`;
  });

  /* Botão de idioma */
  $('.lang-toggle').addEventListener('click', () => {
    const next = lang === 'en' ? 'pt' : 'en';
    if (reduced) { applyLang(next); return; }
    body.classList.add('lang-switching');
    setTimeout(() => {
      applyLang(next);
      requestAnimationFrame(() => body.classList.remove('lang-switching'));
    }, 260);
  });

  /* =====================================================================
     TEMA (CLARO / ESCURO)
     ===================================================================== */
  const metaTheme = $('meta[name="theme-color"]');
  const syncThemeMeta = () => metaTheme && metaTheme.setAttribute('content', root.dataset.theme === 'dark' ? '#0a0a0a' : '#ffffff');
  syncThemeMeta();

  const themeBtn = $('.theme-toggle');
  const setTheme = (next, animate) => {
    const apply = () => { root.dataset.theme = next; syncThemeMeta(); };
    if (!animate || reduced || lite || !document.startViewTransition) { apply(); return; }
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  };
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    session.set('hz-theme', next);
    setTheme(next, true);
  });

  /* ---------- Pronto (depois do loader) ---------- */
  let markReady;
  const ready = new Promise(r => (markReady = r));

  /* ---------- Loader ---------- */
  const loader = $('.loader');
  const visited = session.get('hz-visited');
  let loaded = false;
  const finishLoading = () => {
    if (loaded) return;
    loaded = true;
    loader && loader.classList.add('done');
    body.classList.remove('is-loading');
    body.classList.add('ready');
    session.set('hz-visited', '1');
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(() => target.scrollIntoView(), 50);
    }
    setTimeout(markReady, 250);
  };

  if (!loader || reduced) {
    loader && loader.remove();
    finishLoading();
  } else {
    body.classList.add('is-loading');
    const dur = visited || lite ? 450 : 1300;
    const count = $('.loader-count b', loader);
    const bar = $('.loader-bar span', loader);
    const t0 = performance.now();
    const tick = now => {
      const p = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      count.textContent = Math.round(e * 100);
      bar.style.setProperty('--p', e);
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(finishLoading, 160);
    };
    requestAnimationFrame(tick);
    // garantia: mesmo se o requestAnimationFrame não rodar, o site aparece
    setTimeout(finishLoading, dur + 700);
    setTimeout(() => loader.remove(), dur + 2200);
  }

  /* ---------- Palavra que gira no título ---------- */
  const rot = $('.rotator');
  if (rot) {
    const word = $('.rotator-word', rot);
    const meter = document.createElement('span');
    meter.className = 'rotator-word';
    meter.setAttribute('aria-hidden', 'true');
    meter.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0';
    rot.appendChild(meter);
    const words = () => rot.dataset.words.split(',');
    const measure = txt => { meter.textContent = txt; return meter.getBoundingClientRect().width; };
    let i = 0;
    word.textContent = words()[0];
    const fit = () => { rot.style.width = measure(words()[i % words().length]) + 'px'; };
    document.fonts ? document.fonts.ready.then(fit) : fit();
    addEventListener('resize', fit);
    document.addEventListener('hz:lang', () => {
      word.textContent = words()[i % words().length];
      fit();
    });

    // funciona também com "reduzir movimento" (vira uma troca suave, sem deslizar)
    {
      ready.then(() => setInterval(() => {
        word.classList.remove('in');
        word.classList.add('out');
        setTimeout(() => {
          i = (i + 1) % words().length;
          word.textContent = words()[i];
          fit();
          word.classList.remove('out');
          word.classList.add('in');
        }, 480);
      }, 2600));
    }
  }

  /* ---------- Header, progresso e menu ---------- */
  const header = $('.header');
  const progress = $('.progress span');
  let lastY = scrollY;

  const burger = $('.burger');
  const mnav = $('.mnav');
  const setMenu = open => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', t(open ? 'a11y.menuClose' : 'a11y.menuOpen'));
    mnav.setAttribute('aria-hidden', String(!open));
    body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  $$('a', mnav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* Link ativo do menu conforme a seção visível */
  const navLinks = $$('[data-nav]');
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const s = $(a.getAttribute('href')); s && navIO.observe(s); });
  const clearIO = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) navLinks.forEach(a => a.classList.remove('on')); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['#home', '#comparativo', '#segmentos', '#contato'].forEach(s => $(s) && clearIO.observe($(s)));

  /* ---------- Revelação ao rolar ---------- */
  $$('[data-reveal]').forEach(el => {
    if (el.style.getPropertyValue('--d')) return;
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    const idx = sibs.indexOf(el);
    if (idx > 0) el.style.setProperty('--d', Math.min(idx * 0.07, 0.6) + 's');
  });
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      revealIO.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach(el => revealIO.observe(el));

  /* ---------- Contadores ---------- */
  const fmt = n => n.toLocaleString(lang === 'en' ? 'en-US' : 'pt-BR');
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      const el = en.target;
      const target = +el.dataset.count;
      if (reduced) return;
      el.textContent = '0';
      ready.then(() => {
        const t0 = performance.now(), dur = 1600;
        const step = now => {
          const p = clamp((now - t0) / dur);
          const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
          el.textContent = fmt(Math.round(target * e));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  /* ---------- Texto do "Sobre" que acende com a rolagem ---------- */
  const scrub = $('[data-scrub]');
  let scrubWords = [];
  const splitScrub = () => {
    if (!scrub || reduced) return;
    const frag = document.createDocumentFragment();
    [...scrub.childNodes].forEach(node => {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
        });
      } else if (node.nodeType === 1) {
        node.classList.add('w');
        frag.appendChild(node);
      }
    });
    scrub.innerHTML = '';
    scrub.appendChild(frag);
    scrubWords = $$('.w', scrub);
  };
  splitScrub();
  document.addEventListener('hz:lang', splitScrub);

  /* ---------- Linha do processo ---------- */
  const steps = $('.steps');
  const stepEls = $$('.step');
  const stepsLine = $('.steps-line span');

  /* ---------- Faixas (marquee) com velocidade pela rolagem ---------- */
  const marquees = $$('[data-marquee]').map(track => {
    const originals = [...track.children];
    const box = track.parentElement;
    let setW = track.scrollWidth;
    const fill = () => {
      while (track.scrollWidth < (box.clientWidth + setW) * 1.05) originals.forEach(c => track.appendChild(c.cloneNode(true)));
    };
    fill();
    return {
      track, dir: +track.dataset.marquee, x: 0,
      get w() { return setW; },
      remeasure() {
        setW = originals.reduce((a, c) => a + c.offsetWidth, 0) + parseFloat(getComputedStyle(track).columnGap || 0) * originals.length;
        fill();
      }
    };
  });
  const remeasureAll = () => marquees.forEach(m => m.remeasure());
  remeasureAll();
  document.fonts && document.fonts.ready.then(remeasureAll);
  addEventListener('resize', remeasureAll);
  document.addEventListener('hz:lang', remeasureAll);

  /* ---------- Paralaxe das cenas (mouse + rolagem) ---------- */
  const scenes = $$('[data-parallax]').map(el => ({
    el,
    layers: $$('.layer', el).map(l => ({ l, d: +l.dataset.depth || 0, x: 0, y: 0 }))
  }));
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (finePointer) {
    addEventListener('pointermove', e => {
      mouse.tx = e.clientX / innerWidth - 0.5;
      mouse.ty = e.clientY / innerHeight - 0.5;
    }, { passive: true });
  }

  /* Faixas fora da tela não são animadas (economiza CPU) */
  if ('IntersectionObserver' in window) {
    const mIO = new IntersectionObserver(entries => entries.forEach(en => {
      const m = marquees.find(mm => mm.track === en.target);
      if (m) m.vis = en.isIntersecting;
    }));
    marquees.forEach(m => { m.vis = true; mIO.observe(m.track); });
  } else marquees.forEach(m => (m.vis = true));

  /* Paralaxe só quando faz sentido (mouse preciso, sem "reduzir movimento", sem modo leve) */
  const parallaxOn = () => finePointer && !reduced && !lite;
  const resetLayers = () => scenes.forEach(s => s.layers.forEach(L => { L.x = L.y = 0; L.l.style.transform = ''; }));

  /* ---------- Loop principal ---------- */
  let velocity = 0, scrollDir = 1, lastT = 0;
  let lastMax = -1, lastLit = -1, lastStepP = -1;
  // medição de FPS nos primeiros segundos: se a máquina estiver sofrendo, entra no modo leve
  let fpsFrames = 0, fpsStart = 0, fpsDone = lite || reduced;

  const loop = now => {
    const dt = lastT ? Math.min(now - lastT, 100) : 16.7;
    lastT = now;
    const k = dt / 16.7; // compensa quadros mais lentos (economia de energia limita a 30 fps)

    if (!fpsDone && loaded) {
      if (!fpsStart) fpsStart = now;
      fpsFrames++;
      if (now - fpsStart > 2000) {
        fpsDone = true;
        const fps = fpsFrames * 1000 / (now - fpsStart);
        if (fps < 22) { setLite(); resetLayers(); }
      }
    }

    const y = scrollY;
    const vh = innerHeight;
    const dy = y - lastY;
    const doParallax = parallaxOn();

    // 1) leituras de layout primeiro
    const max = document.documentElement.scrollHeight - vh;
    const sceneRects = doParallax ? scenes.map(s => s.el.getBoundingClientRect()) : null;
    const scrubRect = scrubWords.length ? scrub.getBoundingClientRect() : null;
    const stepsRect = steps ? steps.getBoundingClientRect() : null;

    // 2) depois, só escritas (e só quando algo mudou)
    velocity = lerp(velocity, dy, 0.12);
    if (Math.abs(dy) > 0.5) scrollDir = dy > 0 ? 1 : -1;

    if (dy !== 0 || max !== lastMax) {
      header.classList.toggle('scrolled', y > 20);
      if (!body.classList.contains('menu-open')) {
        if (dy > 4 && y > 500) header.classList.add('hide');
        else if (dy < -4 || y < 500) header.classList.remove('hide');
      }
      progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      lastMax = max;
    }
    lastY = y;

    // faixas: com "reduzir movimento" andam devagar e sem acelerar com a rolagem
    marquees.forEach(m => {
      if (!m.vis || !(m.w > 0)) return;
      const boost = reduced ? 0 : Math.min(Math.abs(velocity) * 0.12, 9);
      const base = reduced ? 0.3 : 0.55;
      m.x -= (base + boost) * m.dir * (reduced ? 1 : scrollDir) * k;
      m.x %= m.w; if (m.x > 0) m.x -= m.w;
      m.track.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0)`;
    });

    if (doParallax) {
      mouse.x = lerp(mouse.x, mouse.tx, 0.07);
      mouse.y = lerp(mouse.y, mouse.ty, 0.07);
      scenes.forEach((s, si) => {
        const r = sceneRects[si];
        if (r.bottom < -100 || r.top > vh + 100) return;
        const sp = ((r.top + r.height / 2) - vh / 2) / vh;
        s.layers.forEach(L => {
          const tx = mouse.x * L.d * 1.4;
          const ty = mouse.y * L.d * 1.4 + sp * L.d * -2.2;
          if (Math.abs(L.x - tx) < 0.02 && Math.abs(L.y - ty) < 0.02) return; // parado: não escreve
          L.x = lerp(L.x, tx, 0.2);
          L.y = lerp(L.y, ty, 0.2);
          L.l.style.transform = `translate3d(${L.x.toFixed(2)}px,${L.y.toFixed(2)}px,0)`;
        });
      });
    }

    if (scrubRect) {
      const p = clamp((vh * 0.85 - scrubRect.top) / (scrubRect.height + vh * 0.3));
      const lit = Math.round(p * scrubWords.length);
      if (lit !== lastLit) {
        scrubWords.forEach((w, i) => w.classList.toggle('lit', i < lit));
        lastLit = lit;
      }
    }

    if (stepsRect) {
      const p = clamp((vh * 0.8 - stepsRect.top) / (vh * 0.55));
      if (Math.abs(p - lastStepP) > 0.001) {
        stepsLine.style.setProperty('--p', p);
        stepEls.forEach((s, i) => s.classList.toggle('active', p >= i / stepEls.length + 0.02));
        lastStepP = p;
      }
    }

  };
  // uma única cadeia de quadros
  const frame = now => { loop(now); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);

  /* Se o navegador pausar ou atrasar muito o requestAnimationFrame (economia de energia extrema),
     o header, a barra de progresso e os passos continuam reagindo à rolagem. */
  addEventListener('scroll', () => {
    const now = performance.now();
    if (now - lastT > 400) loop(now);
  }, { passive: true });

  /* ---------- Botões magnéticos ---------- */
  if (finePointer && !reduced) {
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (lite) return;
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * 0.22}px, ${y * 0.35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Cards com inclinação 3D ---------- */
  if (finePointer && !reduced) {
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (lite || !el.classList.contains('in')) return;
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('tilting');
        el.style.transform = `perspective(1400px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('tilting');
        el.style.transform = '';
      });
    });
  }

  /* ---------- Holofote que segue o mouse ---------- */
  $$('[data-spot], .work-cta').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left + 'px');
      el.style.setProperty('--my', e.clientY - r.top + 'px');
    });
  });

  /* ---------- FAQ com animação suave ---------- */
  const faqs = $$('.faq-item');
  const animateDetails = (d, open) => {
    const sum = $('summary', d);
    if (reduced || !d.animate) { d.open = open; return; }
    const border = d.offsetHeight - d.clientHeight;
    const start = d.offsetHeight;
    d.open = true;
    const end = (open ? d.scrollHeight : sum.offsetHeight) + border;
    if (d._anim) d._anim.cancel();
    const anim = d.animate({ height: [start + 'px', end + 'px'] }, { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
    d._anim = anim;
    anim.onfinish = () => { d.open = open; d._anim = null; };
  };
  faqs.forEach(d => {
    $('summary', d).addEventListener('click', e => {
      e.preventDefault();
      const willOpen = !d.open;
      if (willOpen) faqs.forEach(o => { if (o !== d && o.open) animateDetails(o, false); });
      animateDetails(d, willOpen);
    });
  });

  /* ---------- Copiar e-mail ---------- */
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const tip = $('.copy-tip', btn);
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
      } catch {
        location.href = 'mailto:' + btn.dataset.copy;
        return;
      }
      tip.textContent = t('contact.copied');
      btn.classList.add('copied');
      setTimeout(() => { btn.classList.remove('copied'); tip.textContent = t('contact.copy'); }, 1600);
    });
  });

  /* ---------- Deslize contínuo dos previews dos projetos ---------- */
  function fitPreviews() {
    $$('.art').forEach(art => {
      const img = $('img', art);
      if (!img || !img.naturalWidth) return;
      const W = art.clientWidth, H = art.clientHeight;
      if (!W || !H) return;
      const r = img.naturalHeight / img.naturalWidth;
      let dx = 0, dy = 0;
      if (r > H / W) {
        img.style.width = '100%'; img.style.height = 'auto';
        dy = Math.max(W * r - H, 0);
      } else {
        img.style.height = '100%'; img.style.width = 'auto';
        dx = Math.max(H / r - W, 0);
      }
      if (dx < 12 && dy < 12) {
        img.style.width = '112%'; img.style.height = 'auto';
        dx = W * 0.12; dy = Math.max(W * 1.12 * r - H, 0);
      }
      art.style.setProperty('--dx', -dx + 'px');
      art.style.setProperty('--dy', -dy + 'px');
    });
  }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(fitPreviews) : null;
  $$('.art').forEach(art => {
    ro && ro.observe(art);
    const img = $('img', art);
    if (img && !img.complete) img.addEventListener('load', fitPreviews);
  });
  addEventListener('load', fitPreviews);
  addEventListener('resize', fitPreviews);
  fitPreviews();

  /* Tudo inicializou: desarma a rede de segurança do <head> */
  window.__hzBooted = true;
})();

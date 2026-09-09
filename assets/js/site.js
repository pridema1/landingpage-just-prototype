/* JUST — base: utilitários, smooth scroll, cursor, header, hero, menu, modal.
   Script clássico (não módulo): file:// bloqueia import. Publica window.JUST. */
window.JUST = (function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  var API = { $: $, $$: $$, reduce: reduce };

  /* ---------- SMOOTH SCROLL ----------
     #smooth-wrapper fica fixo e #smooth-content é transladado.
     O body recebe a altura real do conteúdo para gerar a barra de rolagem. */
  var wrapper = $('#smooth-wrapper');
  var content = $('#smooth-content');
  var y = 0;

  function maxScroll() {
    return Math.max(0, content.offsetHeight - innerHeight);
  }

  function syncHeight() {
    body.style.height = content.offsetHeight + 'px';
  }

  function applyY() {
    content.style.transform = 'translate3d(0,' + (-y) + 'px,0)';
  }

  if (reduce) {
    body.classList.add('no-smooth');
    y = 0;
  } else {
    syncHeight();
    if (window.ResizeObserver) new ResizeObserver(syncHeight).observe(content);
    else addEventListener('resize', syncHeight);

    y = scrollY;
    applyY();
    (function tick() {
      var target = Math.min(scrollY, maxScroll());
      var d = target - y;
      y += Math.abs(d) < 0.08 ? d : d * 0.1;
      applyY();
      if (API.onFrame) API.onFrame(y);
      if (API.updateScrollbar) API.updateScrollbar();
      requestAnimationFrame(tick);
    })();
  }

  API.scroller = {
    get y() { return reduce ? scrollY : y; },
    /* Rola até o alvo. instant:true corta a inércia (usado sob a cortina). */
    scrollTo: function (target, opts) {
      var el = typeof target === 'string' ? $(target) : target;
      if (!el) return;
      /* desconta o header fixo para a seção não nascer escondida atrás dele */
      var off = header ? header.offsetHeight : 0;
      var top;
      if (reduce) {
        top = Math.max(0, el.getBoundingClientRect().top + scrollY - off);
        window.scrollTo(0, top);
        return;
      }
      top = Math.min(Math.max(0, el.getBoundingClientRect().top + y - off), maxScroll());
      window.scrollTo(0, top);
      if (opts && opts.instant) { y = top; applyY(); }
    }
  };

  /* Navegação por data-goto. motion.js substitui esta função pela versão
     com cortina de vídeo; o handler abaixo resolve JUST.navigate no clique. */
  API.navigate = function (sel) { API.scroller.scrollTo(sel); };

  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (!a) return;
    e.preventDefault();
    API.navigate(a.getAttribute('data-goto'));
  });

  /* ---------- BARRA DE ROLAGEM PRÓPRIA ----------
     Trilho de 1px com um traço por seção e polegar proporcional. Lê a posição
     interpolada do smooth scroll, então acompanha o movimento que se vê. */
  (function scrollbar() {
    var bar = $('#scrollbar');
    if (!bar) return;

    var track = $('.sb-track', bar);
    var thumb = $('.sb-thumb', bar);
    var label = $('.sb-label', bar);
    var lightSection = $('#contato');

    var marks = [
      { sel: '#top', name: 'Início' },
       { sel: '#manifesto', name: 'A JUST' },
       { sel: '#empreendimentos', name: 'Empreendimentos' },
       { sel: '#proximo', name: 'Próximo' },
       { sel: '#pilares', name: 'JustFix' },
      { sel: '#assinatura', name: 'Just+' },
      { sel: '#contato', name: 'Contato' }
    ].filter(function (m) { m.el = $(m.sel); return !!m.el; });

    marks.forEach(function (m) {
      m.tick = document.createElement('span');
      m.tick.className = 'sb-tick';
      m.at = 0;
      track.appendChild(m.tick);
    });

    function docMax() {
      return Math.max(1, reduce
        ? document.documentElement.scrollHeight - innerHeight
        : maxScroll());
    }
    function docPos() { return reduce ? scrollY : y; }

    var trackH = 0, thumbH = 30, lastP = -1;

    function measure() {
      trackH = track.offsetHeight;
      var contentH = reduce ? document.documentElement.scrollHeight : content.offsetHeight;
      thumbH = Math.max(30, Math.round(trackH * (innerHeight / contentH)));
      thumb.style.height = thumbH + 'px';
      var max = docMax();
      marks.forEach(function (m) {
        /* rect.top + posição atual = topo absoluto da seção no layout */
        m.at = Math.min(1, Math.max(0, (m.el.getBoundingClientRect().top + docPos()) / max));
        m.tick.style.top = (m.at * trackH) + 'px';
      });
      lastP = -1;
    }

    function update() {
      var p = Math.min(1, Math.max(0, docPos() / docMax()));
      if (Math.abs(p - lastP) < 0.0004) return;
       lastP = p;
       var travel = (trackH - thumbH) * p;
       thumb.style.transform = 'translateY(' + travel + 'px)';
       label.style.top = (travel + thumbH / 2) + 'px';
       var trackTop = track.getBoundingClientRect().top;
       var thumbTop = trackTop + travel;
       var thumbBottom = thumbTop + thumbH;
       var lightRect = lightSection && lightSection.getBoundingClientRect();
       bar.classList.toggle('on-light', !!(lightRect && lightRect.top <= thumbBottom && lightRect.bottom >= thumbTop));

       var cur = marks[0];
       marks.forEach(function (m) { if (p >= m.at - 0.01) cur = m; });
       marks.forEach(function (m) { m.tick.classList.toggle('on', m === cur); });
       label.textContent = cur.name;
    }
    API.updateScrollbar = update;

    /* arrasto: durante o arrasto a inércia é cortada, senão o polegar
       fica atrás do dedo e a barra parece emperrada */
    var dragging = false;
    function seek(e) {
      var r = track.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      var target = p * docMax();
      window.scrollTo(0, target);
      if (!reduce) { y = target; applyY(); update(); }
    }
    bar.addEventListener('pointerdown', function (e) {
      dragging = true;
      bar.classList.add('dragging');
      if (bar.setPointerCapture) bar.setPointerCapture(e.pointerId);
      seek(e);
      e.preventDefault();
    });
    bar.addEventListener('pointermove', function (e) { if (dragging) seek(e); });
    function endDrag() { dragging = false; bar.classList.remove('dragging'); }
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);

    measure();
    addEventListener('load', measure);
    addEventListener('resize', measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(content);
    if (reduce) addEventListener('scroll', update, { passive: true });
    update();
  })();

  /* ---------- HEADER ---------- */
  var header = $('.header');
  function onScroll() { header.classList.toggle('scrolled', (reduce ? scrollY : y) > 30); }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- CURSOR ---------- */
  var dot = $('.cursor-dot'), ring = $('.cursor-ring'), ringText = $('.cursor-ring span');
  var lightFooter = $('.footer');
  var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  function updateCursorTone() {
    var rect = lightFooter && lightFooter.getBoundingClientRect();
    var onLight = !!(rect && mx >= rect.left && mx <= rect.right && my >= rect.top && my <= rect.bottom);
    dot.classList.toggle('on-light', onLight);
    ring.classList.toggle('on-light', onLight);
  }
  addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY;
    dot.style.opacity = '1'; ring.style.opacity = '1';
    dot.style.transform = 'translate(' + (mx - 3.5) + 'px,' + (my - 3.5) + 'px)';
    updateCursorTone();
  });
  if (!reduce) (function ringLoop() {
    rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
    ring.style.transform = 'translate(' + (rx - ring.offsetWidth / 2) + 'px,' + (ry - ring.offsetHeight / 2) + 'px)';
    updateCursorTone();
    requestAnimationFrame(ringLoop);
  })();

  API.bindCursor = function (root) {
    $$('[data-cursor]', root || document).forEach(function (el) {
      if (el.dataset.cursorBound) return;
      el.dataset.cursorBound = '1';
      el.addEventListener('mouseenter', function () {
        ring.classList.add('is-label'); ringText.textContent = el.dataset.cursor || '';
      });
      el.addEventListener('mouseleave', function () {
        ring.classList.remove('is-label'); ringText.textContent = '';
      });
    });
  };
  API.bindCursor();

  /* ---------- BOTÕES MAGNÉTICOS ---------- */
  if (!reduce) $$('.magnetic').forEach(function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var r = btn.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.12;
      var yy = (e.clientY - r.top - r.height / 2) * 0.12;
      btn.style.transform = 'translate(' + x + 'px,' + yy + 'px)';
    });
    btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
  });

  /* ---------- HERO: VÍDEOS ---------- */
  var videos = $$('.hero-video');
  var thumbs = $$('.thumb');
  var shell = $('#videoShell');
  var stage = $('#heroStage');
  var names = ['BLANK RESIDENCE', 'NEO HOUSE', 'TRAVÉZA'];
  var active = 0, switching = false, dragStart = null;

  function playSafe(v) { var p = v && v.play ? v.play() : null; if (p && p.catch) p.catch(function () {}); }
  API.playSafe = playSafe;

  function swap(idx) {
    videos[active].classList.remove('active'); videos[active].pause(); thumbs[active].classList.remove('active');
    active = idx;
    videos[active].classList.add('active'); thumbs[active].classList.add('active');
    $('#heroProjectName').textContent = names[active];
    playSafe(videos[active]);
  }

  function activate(idx) {
    idx = (idx + videos.length) % videos.length;
    if (switching || idx === active) return;
    switching = true;
    setTimeout(function () { swap(idx); }, 450);
    setTimeout(function () { switching = false; }, 1020);
  }

  thumbs.forEach(function (t) { t.addEventListener('click', function () { activate(+t.dataset.slide); }); });
  $('.prev').addEventListener('click', function () { activate(active - 1); });
  $('.next').addEventListener('click', function () { activate(active + 1); });
  shell.addEventListener('pointerdown', function (e) {
    dragStart = e.clientX; if (shell.setPointerCapture) shell.setPointerCapture(e.pointerId);
  });
  shell.addEventListener('pointerup', function (e) {
    if (dragStart == null) return;
    var dx = e.clientX - dragStart;
    if (Math.abs(dx) > 42) activate(active + (dx < 0 ? 1 : -1));
    dragStart = null;
  });

  API.hero = {
    video: function () { return videos[active]; },
    start: function (t) {
      var v = videos[0];
      if (typeof t === 'number' && isFinite(t) && v.duration) { try { v.currentTime = t % v.duration; } catch (err) {} }
      playSafe(v);
    }
  };

  /* ---------- HERO: PARALLAX ---------- */
  if (!reduce) {
    stage.addEventListener('mousemove', function (e) {
      var r = stage.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      shell.style.transform = 'rotateY(' + (nx * 5) + 'deg) rotateX(' + (-ny * 4) + 'deg) translate(' + (nx * 8) + 'px,' + (ny * 8) + 'px)';
      $('.orbit').style.transform = 'translateY(-50%) rotate(' + (-14 + nx * 4) + 'deg) translate(' + (nx * 10) + 'px,' + (ny * 8) + 'px)';
    });
    stage.addEventListener('mouseleave', function () {
      shell.style.transform = ''; $('.orbit').style.transform = '';
    });
  }

  /* ---------- REVEAL NO SCROLL ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.16 });
  $$('[data-reveal]').forEach(function (el) { io.observe(el); });

  /* ---------- CARDS COM VÍDEO NO HOVER ---------- */
  $$('.project-card').forEach(function (card) {
    var v = $('video', card);
    if (!v) return;
    card.addEventListener('mouseenter', function () { playSafe(v); });
    card.addEventListener('mouseleave', function () { v.pause(); v.currentTime = 0; });
  });

  /* ---------- MENU ---------- */
  var menu = $('.menu-overlay');
  var menuClose = $('.menu-close', menu), menuPreviousFocus = null;
  function setMenu(open) {
    if (open) menuPreviousFocus = document.activeElement;
    body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    $('.menu-trigger').setAttribute('aria-expanded', String(open));
    if (open) menuClose.focus();
    else if (menuPreviousFocus && menuPreviousFocus.focus) { menuPreviousFocus.focus(); menuPreviousFocus = null; }
  }
  API.setMenu = setMenu;
  $('.menu-trigger').addEventListener('click', function () { setMenu(true); });
  menuClose.addEventListener('click', function () { setMenu(false); });

  /* ---------- MODAL ---------- */
  var modal = $('.project-modal'), modalVideo = $('.modal-media video'), modalImage = $('.modal-media img'), modalTitle = $('.modal-copy h3');
  var modalDescription = $('#modalProjectDescription'), modalType = $('#modalProjectType'), modalLocation = $('#modalProjectLocation');
  var modalIndex = $('#modalProjectIndex'), modalContact = $('.modal-contact'), modalPreviousFocus = null;
  var projectData = [
    { title: 'BLANK RESIDENCE', type: 'Residencial de alto padrão', location: 'Maringá · Paraná · Brasil', description: 'Uma leitura premium do viver contemporâneo, com arquitetura, paisagismo e experiência pensados como um único sistema.', src: 'assets/video-03.mp4', poster: 'assets/blank-residence.png' },
    { title: 'NEO HOUSE', type: 'Arquitetura contemporânea', location: 'Maringá · Paraná · Brasil', description: 'Linhas precisas e uma experiência de morar pensada para a vida urbana, com equilíbrio entre presença e conforto.', src: 'assets/video-02.mp4', poster: 'assets/neo-house.jpg' },
    { title: 'TRAVÉZA', type: 'Residencial contemporâneo', location: 'Maringá · Paraná · Brasil', description: 'Um residencial de presença marcante, desenhado para combinar conforto, materialidade e relação com a cidade.', src: 'assets/video-01.mp4', poster: 'assets/traveza.jpg' },
    { title: 'CIPRIANO', type: 'Residencial de alto padrão', location: 'Maringá · Paraná · Brasil', description: 'Proporção, materialidade e permanência reunidas em uma experiência residencial autoral.', src: '', poster: 'assets/cipriano.jpg' }
  ];
  API.projectData = projectData;

  function openProject(i) {
    var p = projectData[i];
    modalPreviousFocus = document.activeElement;
    modalTitle.textContent = p.title;
    modalDescription.textContent = p.description;
    modalType.textContent = p.type;
    modalLocation.textContent = p.location;
    modalIndex.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(projectData.length).padStart(2, '0');
    modalContact.href = 'mailto:contato@construtorajust.com.br?subject=' + encodeURIComponent('Interesse em ' + p.title);
    modalVideo.classList.toggle('active', !!p.src);
    modalImage.classList.toggle('active', !p.src);
    modalImage.src = p.poster;
    modalImage.alt = p.title;
    if (p.src) modalVideo.src = p.src;
    else { modalVideo.pause(); modalVideo.removeAttribute('src'); }
    body.classList.add('modal-open');
    modal.setAttribute('aria-hidden', 'false');
    $('.modal-close').focus();
    if (p.src) setTimeout(function () { playSafe(modalVideo); }, 180);
  }
  function closeProject() {
    body.classList.remove('modal-open');
    modal.setAttribute('aria-hidden', 'true');
    modalVideo.pause();
    modalVideo.classList.remove('active');
    modalImage.classList.remove('active');
    setTimeout(function () { modalVideo.removeAttribute('src'); modalImage.removeAttribute('src'); }, 900);
    if (modalPreviousFocus && modalPreviousFocus.focus) { modalPreviousFocus.focus(); modalPreviousFocus = null; }
  }
  API.openProject = openProject;

  /* ---------- FOOTER: LINKS COM PREVIEW ---------- */
  var footer = $('.footer'), footerPreview = $('.footer-preview', footer), footerPreviewImage = $('img', footerPreview);
  function showFooterPreview(i) {
    if (!footer || !footerPreview || !footerPreviewImage) return;
    footerPreviewImage.src = projectData[i].poster;
    footerPreviewImage.alt = projectData[i].title;
    footerPreview.classList.add('is-visible');
  }
  function hideFooterPreview() { if (footerPreview) footerPreview.classList.remove('is-visible'); }
  $$('[data-project-link]').forEach(function (link) {
    var i = +link.dataset.projectLink;
    link.addEventListener('mouseenter', function () { showFooterPreview(i); });
    link.addEventListener('mouseleave', hideFooterPreview);
    link.addEventListener('focus', function () { showFooterPreview(i); });
    link.addEventListener('blur', hideFooterPreview);
    link.addEventListener('click', function (e) { e.preventDefault(); openProject(i); });
  });

  $$('.project-card').forEach(function (card) {
    card.addEventListener('click', function () { openProject(+card.dataset.project); });
    card.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      openProject(+card.dataset.project);
    });
  });
  function trapFocus(e, root) {
    var focusable = $$('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])', root).filter(function (el) { return el.offsetParent !== null; });
    if (!focusable.length) return;
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  $('.modal-close').addEventListener('click', closeProject);
  addEventListener('keydown', function (e) {
    if (body.classList.contains('modal-open')) {
      if (e.key === 'Tab') trapFocus(e, modal);
      if (e.key === 'Escape') closeProject();
      return;
    }
    if (body.classList.contains('menu-open')) {
      if (e.key === 'Tab') trapFocus(e, menu);
      if (e.key === 'Escape') setMenu(false);
    }
  });

  /* ---------- HANDOFF DO LOADER ----------
     motion.js chama JUST.finishLoad() ao terminar o reveal. O timeout é a rede
     de segurança: se o GSAP não carregar, a página não fica presa no loader. */
  var loadDone = false;
  API.finishLoad = function () {
    if (loadDone) return;
    loadDone = true;
    body.classList.remove('is-loading');
    body.classList.add('revealed');
    var l = $('#loader');
    if (l) l.classList.add('gone');
  };
  if (reduce) API.finishLoad();
  else setTimeout(function () { API.finishLoad(); }, 9000);

  return API;
})();

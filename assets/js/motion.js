/* JUST — os quatro efeitos inspirados no SOHub:
   1. Loader Reveal com vídeo    2. Transição de seção com cortina de vídeo
   3. Next Project scroll-driven  4. Footer playground reativo ao mouse
   Cada efeito é autocontido e recebe apenas seu elemento raiz. */
(function (J) {
  'use strict';
  if (!J) return;

  var $ = J.$, $$ = J.$$, reduce = J.reduce;
  var hasGsap = typeof window.gsap !== 'undefined';

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* =========================================================
     1. LOADER REVEAL
     O painel claro abre por clip-path revelando o vídeo em tela cheia;
     o vídeo do hero recebe o currentTime do loader para dar corte casado.
     ========================================================= */
  function loaderReveal(root) {
    if (!root || reduce || !hasGsap) return;

    var video = $('.loader-video', root);
    var panel = $('.loader-panel', root);
    var logo = $('.loader-logo', root);
    var line = $('.loader-line i', root);
    var count = $('.loader-count', root);
    var progress = { v: 0 };
    var clip = { v: 0 };

    /* deslocamento do centro do logo do loader até o centro da marca do header */
    function brandDelta() {
      var brand = $('.brand img');
      if (!brand) return { x: 0, y: 0, s: 1 };
      var a = logo.getBoundingClientRect();
      var b = brand.getBoundingClientRect();
      return {
        x: (b.left + b.width / 2) - (a.left + a.width / 2),
        y: (b.top + b.height / 2) - (a.top + a.height / 2),
        s: b.width / a.width
      };
    }

    J.playSafe(video);

    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.to(logo, { opacity: 1, y: 0, duration: 0.75 }, 0.1)
      .to(line, { scaleX: 1, duration: 1.45, ease: 'power2.inOut' }, 0.1)
      .to(progress, {
        v: 100, duration: 1.45, ease: 'power2.inOut',
        onUpdate: function () {
          count.textContent = String(Math.round(progress.v)).padStart(3, '0');
        }
      }, 0.1)
      .to([line.parentNode, count.parentNode], { opacity: 0, duration: 0.35 }, '+=0.15')
      /* clip-path por proxy numérico: interpolação previsível entre navegadores */
      .to(clip, {
        v: 100, duration: 1.05, ease: 'expo.inOut',
        onUpdate: function () {
          panel.style.clipPath = 'inset(0 0 ' + clip.v + '% 0)';
        }
      })
      /* O logo do loader viaja até a marca do header e para exatamente sobre
         ela. Quando o loader some, a versão branca já está no mesmo ponto:
         a troca lê como um único logo, não como dois. */
      .to(logo, {
        x: function () { return brandDelta().x; },
        y: function () { return brandDelta().y; },
        scale: function () { return brandDelta().s; },
        duration: 1.05, ease: 'expo.inOut'
      }, '<')
      .to(video, { scale: 1, duration: 1.2, ease: 'power2.out' }, '<')
      .add(function () { document.body.classList.add('revealed'); }, '-=0.45')
      .to(root, {
        opacity: 0, duration: 0.6, ease: 'power2.inOut',
        onStart: function () { J.hero.start(video.currentTime); },
        onComplete: function () { video.pause(); J.finishLoad(); }
      }, '+=0.25');
  }

  /* =========================================================
     2. TRANSIÇÃO DE SEÇÃO COM VÍDEO
     A cortina cobre a viewport, o scroll salta sem inércia, a cortina sai.
     ========================================================= */
  function sectionTransition(root) {
    if (!root || reduce || !hasGsap) return;

    var video = $('video', root);
    var label = $('.curtain-label', root);
    var labelText = $('.curtain-text', label);
    var busy = false;
    gsap.set(root, { yPercent: 105 });
    var labels = {
      '#manifesto': 'A JUST',
      '#empreendimentos': 'Empreendimentos',
      '#proximo': 'Próximo',
      '#pilares': 'JustFix',
      '#assinatura': 'Just+',
      '#contato': 'Contato'
    };

    J.navigate = function (sel) {
      if (busy) { return; }
      if (!$(sel)) { return; }
      busy = true;
      J.setMenu(false);
      document.body.classList.add('in-transition');
      label.classList.toggle('is-brand', sel === '#top');
      labelText.textContent = labels[sel] || '';
      J.playSafe(video);

      gsap.timeline({
        onComplete: function () {
          gsap.set(root, { yPercent: 105, visibility: 'hidden' });
          root.classList.remove('out');
          document.body.classList.remove('in-transition');
          video.pause();
          busy = false;
        }
      })
        .set(root, { visibility: 'visible', yPercent: 105 })
        .set(label, { opacity: 0 })
        .to(root, { yPercent: 0, duration: 0.75, ease: 'power3.inOut' })
        .to(label, { opacity: 1, duration: 0.3 }, '-=0.3')
        .add(function () {
          J.scroller.scrollTo(sel, { instant: true });
          root.classList.add('out');
        })
        .to(label, { opacity: 0, duration: 0.25 }, '+=0.15')
        .to(root, { yPercent: -105, duration: 0.75, ease: 'power3.inOut' }, '-=0.1');
    };
  }

  /* =========================================================
     3. NEXT PROJECT
     A seção gruda por CSS sticky; o progresso vem do rect do track,
     lido no mesmo frame do smooth scroll. Sem pin do ScrollTrigger:
     pinar dentro de um container transformado briga com o smooth scroll.
     ========================================================= */
  function nextProject(track) {
    if (!track || reduce) return;

    var sticky = $('.np-sticky', track);
    var card = $('#npCard');
    var videos = $$('.np-video', card);
    var title = $('.np-title', card);
    var count = $('.np-count');
    var hint = $('.np-hint');
    var names = ['BLANK RESIDENCE', 'NEO HOUSE', 'TRAVÉZA', 'CIPRIANO', 'MATERA'];
    var current = -1;
    var last = -1;

    var W0 = 32, H0 = 44, R0 = 24, RB0 = 90; /* vw, vh, px, px */

    function setIndex(i) {
      if (i === current) return;
      if (current >= 0) {
        videos[current].classList.remove('active');
        if (videos[current].pause) videos[current].pause();
      }
      current = i;
      videos[i].classList.add('active');
      J.playSafe(videos[i]);
      title.textContent = names[i];
      count.textContent = String(i + 1).padStart(2, '0');
    }

    J.onFrame = function () {
      var r = track.getBoundingClientRect();
      var span = track.offsetHeight - innerHeight;
      if (span <= 0) return;
      var p = clamp(-r.top / span, 0, 1);
      if (Math.abs(p - last) < 0.0005) return;
      last = p;

      /* pin: mantém o bloco parado na viewport enquanto o track passa */
      sticky.style.transform = 'translate3d(0,' + clamp(-r.top, 0, span) + 'px,0)';

      var e = p * p * (3 - 2 * p); /* smoothstep */
      card.style.width = lerp(W0, 100, e) + 'vw';
      card.style.height = lerp(H0, 100, e) + 'vh';
      card.style.borderRadius = lerp(R0, 0, e) + 'px ' + lerp(R0, 0, e) + 'px ' +
                                lerp(RB0, 0, e) + 'px ' + lerp(R0, 0, e) + 'px';
      hint.style.opacity = String(1 - clamp(p * 3, 0, 1));

      setIndex(clamp(Math.floor(p * names.length), 0, names.length - 1));
    };

    setIndex(0);
  }

  /* =========================================================
     4. FOOTER PLAYGROUND
     Cada palavra guarda sua posição de repouso e é empurrada para longe
     do cursor com intensidade proporcional à proximidade.
     ========================================================= */
  function playground(root) {
    if (!root || reduce || !hasGsap) return;

    var words = $$('.pg-word', root);
    var RADIUS = 240;
    var PUSH = 95;

    words.forEach(function (w) {
      gsap.set(w, { xPercent: -50, yPercent: -50 });
      w.qx = gsap.quickTo(w, 'x', { duration: 0.7, ease: 'power3.out' });
      w.qy = gsap.quickTo(w, 'y', { duration: 0.7, ease: 'power3.out' });
    });

    /* As posições são percentuais, mas cada palavra é centrada em si mesma:
       sem o clamp pela própria largura, as das bordas saem da tela. */
    function layout() {
      var r = root.getBoundingClientRect();
      words.forEach(function (w) {
        var hw = w.offsetWidth / 2, hh = w.offsetHeight / 2;
        var x = parseFloat(w.dataset.x) / 100 * r.width;
        var yy = parseFloat(w.dataset.y) / 100 * r.height;
        w.style.left = clamp(x, hw + 12, r.width - hw - 12) + 'px';
        w.style.top = clamp(yy, hh + 8, r.height - hh - 8) + 'px';
      });
    }
    layout();
    addEventListener('resize', layout);

    root.addEventListener('mousemove', function (e) {
      words.forEach(function (w) {
        var r = w.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = cx - e.clientX, dy = cy - e.clientY;
        var d = Math.hypot(dx, dy);
        if (d > RADIUS || d === 0) { w.qx(0); w.qy(0); return; }
        var force = (1 - d / RADIUS) * PUSH;
        w.qx(dx / d * force);
        w.qy(dy / d * force);
      });
    });

    root.addEventListener('mouseleave', function () {
      words.forEach(function (w) { w.qx(0); w.qy(0); });
    });
  }

  /* =========================================================
     5. FOOTER PARALLAX
     O conteúdo desliza em velocidade diferente do fundo e a marca grande
     permanece cortada no limite inferior, como uma assinatura de página.
     ========================================================= */
  function footerParallax(root) {
    if (!root || reduce) return;
    var inner = $('.footer-inner', root);
    var logo = $('.footer-logo', root);
    if (!inner || !logo) return;

    var previous = J.onFrame;
    J.onFrame = function (scrollY) {
      if (previous) previous(scrollY);
      var r = root.getBoundingClientRect();
      var progress = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
      var contentY = lerp(42, -36, progress);
      var logoY = lerp(34, -8, progress);
      inner.style.transform = 'translate3d(0,' + contentY + 'px,0)';
      logo.style.transform = 'translate3d(-50%,' + logoY + 'px,0)';
    };
  }

  /* ---------- bootstrap ---------- */
  if (!hasGsap) {
    /* sem GSAP o protótipo continua navegável, só sem os efeitos */
    J.finishLoad();
    return;
  }

  sectionTransition($('#curtain'));
  nextProject($('#npTrack'));
  playground($('#playground'));
  footerParallax($('.footer[data-footer-parallax]'));

  if (document.readyState === 'complete') loaderReveal($('#loader'));
  else addEventListener('load', function () { loaderReveal($('#loader')); });
})(window.JUST);

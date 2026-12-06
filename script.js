// Jan Chalota — vanilla JS, no dependencies.
// Sections: nav, header shadow, scroll reveal, testimonial carousel,
// spotlight card hover, "Jak to działa" dialogs, sticky mobile CTA, i18n.

(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Mobile nav toggle ----
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---- Sticky header shadow/border once page scrolls past the top ----
  var header = document.getElementById('site-header');
  var sentinel = document.createElement('div');
  sentinel.style.position = 'absolute';
  sentinel.style.top = '0';
  sentinel.style.height = '1px';
  document.body.prepend(sentinel);
  if (header && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('scrolled', !entries[0].isIntersecting);
    }).observe(sentinel);
  }

  // ---- Reveal-on-scroll for elements marked .reveal (outside the hero,
  // which gets its own deterministic CSS-only entrance). Elements are
  // visible by default in CSS; only opt into the hidden pre-animation
  // state (.reveal-init) once we know we can also flip .is-visible, so
  // content can never end up stuck invisible. ----
  var revealEls = Array.prototype.filter.call(
    document.querySelectorAll('.reveal'),
    function (el) { return !el.closest('.hero'); }
  );
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px 150px 0px' });
    revealEls.forEach(function (el) {
      el.classList.add('reveal-init');
      io.observe(el);
    });
  }

  // ---- Testimonials carousel: moves on its own, no buttons. Pauses while
  // the visitor is actually touching/dragging it, resumes shortly after.
  // Container stays natively scrollable (mouse drag / touch swipe / arrow
  // keys), autoplay is just a courtesy on top. ----
  var carousel = document.getElementById('quotes-carousel');
  if (carousel && !reduceMotion) {
    var step = function () {
      var card = carousel.querySelector('.quote-card');
      return card ? card.getBoundingClientRect().width + 20 : carousel.clientWidth * 0.8;
    };
    var advance = function () {
      var atEnd = carousel.scrollLeft + carousel.clientWidth >= carousel.scrollWidth - 4;
      carousel.scrollTo({ left: atEnd ? 0 : carousel.scrollLeft + step(), behavior: 'smooth' });
    };
    var timer = null;
    var start = function () { stop(); timer = setInterval(advance, 4000); };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    ['pointerdown', 'touchstart', 'mouseenter'].forEach(function (ev) {
      carousel.addEventListener(ev, stop, { passive: true });
    });
    ['pointerup', 'touchend', 'mouseleave'].forEach(function (ev) {
      carousel.addEventListener(ev, function () { stop(); setTimeout(start, 3000); }, { passive: true });
    });
    start();
  }

  // ---- Spotlight cards: cursor-follow glow, desktop hover only.
  // Cheap: just two custom-property writes per pointermove, no reflow. ----
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.spot-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }

  // ---- "Jak to działa" dialogs: native <dialog>, no library ----
  document.querySelectorAll('[data-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dialog = document.getElementById(btn.getAttribute('data-dialog'));
      if (dialog && dialog.showModal) dialog.showModal();
    });
  });
  document.querySelectorAll('[data-close-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dialog = btn.closest('dialog');
      if (dialog) dialog.close();
    });
  });
  document.querySelectorAll('dialog.how-dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close(); // click landed on the backdrop, not the content
    });
  });

  // ---- Sticky mobile CTA: appears once the hero scrolls out of view ----
  var stickyCta = document.getElementById('sticky-cta');
  var heroEl = document.getElementById('top');
  if (stickyCta && heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      stickyCta.classList.toggle('is-visible', !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(heroEl);
  }

  // ---- Hero film: no autoplay for reduced-motion users (poster stays) ----
  var heroVideo = document.querySelector('.hero-bg');
  if (heroVideo && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heroVideo.removeAttribute('autoplay');
    heroVideo.pause();
  }
})();

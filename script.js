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

  // ---- Testimonials carousel: prev/next nudge native scroll by one card ----
  var carousel = document.getElementById('quotes-carousel');
  var prevBtn = document.getElementById('quotes-prev');
  var nextBtn = document.getElementById('quotes-next');
  if (carousel && prevBtn && nextBtn) {
    var step = function () {
      var card = carousel.querySelector('.quote-card');
      return card ? card.getBoundingClientRect().width + 20 : carousel.clientWidth * 0.8;
    };
    prevBtn.addEventListener('click', function () {
      carousel.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    nextBtn.addEventListener('click', function () {
      carousel.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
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

  // ---- i18n: PL is the literal page content, EN lives in one dictionary
  // below. Elements are tagged data-i18n="key" (or data-i18n-attr="content"
  // for meta tags). Original PL is cached from the live DOM on load, so
  // switching back never needs a duplicate PL copy anywhere. ----
  var translations = {
    en: {
      'meta.title': 'Jan Chalota | Personal Trainer & Manual Therapy, Kraków',
      'meta.desc': 'Personal training, online coaching and manual therapy in Kraków. A strong body without the marketing fluff, just a concrete plan built for you.',
      'nav.skip': 'Skip to content',
      'nav.uslugi': 'Services',
      'nav.omnie': 'About',
      'nav.cennik': 'Pricing',
      'nav.opinie': 'Reviews',
      'nav.faq': 'FAQ',
      'nav.trening': 'Personal Training',
      'nav.online': 'Online Coaching',
      'cta.write': 'Message me',
      'hero.eyebrow': 'Turning climbers into strongmen',
      'hero.h1': 'Training that builds.<br>Therapy that repairs.',
      'hero.sub': 'Personal training, online coaching and manual therapy for people who want to progress, not just survive the season.',
      'hero.cta.cennik': 'See pricing',
      'tag.load': 'LOAD MANAGEMENT',
      'tag.periodyzacja': 'PERIODIZATION',
      'tag.bol': 'PAIN REDUCTION',
      'tag.motoryka': 'MOTOR PREPARATION',
      'services.h2': 'Pick where we start.',
      'badge.polecane': 'Recommended',
      'services.hybrid.h3': 'Hybrid Package',
      'services.hybrid.p': "Manual therapy releases what's holding you back. Training builds what's missing. Alone, they work. Together, they work faster, and end up cheaper than buying both separately.",
      'services.hybrid.price1.label': '4 massages + online coaching <em>(1 month)</em>',
      'services.hybrid.price2.label': '8 massages + online coaching <em>(2 months, one massage a week)</em>',
      'services.hybrid.price1.label2': '4 massages + online coaching <em>(1 month)</em>',
      'services.hybrid.price2.label2': '8 massages + online coaching <em>(2 months, one massage a week)</em>',
      'how.btn': 'How it works',
      'services.masaz.h3': 'Manual Therapy & Massage',
      'services.masaz.p': "Deep tissue massage, joint mobilizations, active hands-on work. Not just relief, education too, so the same pain doesn't come back.",
      'services.masaz.price': '50 min massage: <strong>180 zł</strong>',
      'services.masaz.link': 'Full massage pricing',
      'services.trening.h3': 'Personal Training',
      'services.trening.p': "Strength, motor skills, climbing-specific prep. A concrete plan built for where you are now, not where you 'should' be.",
      'services.trening.price': '60 min session: <strong>180 zł</strong>',
      'services.trening.link': 'Full training pricing',
      'services.online.h3': 'Online Coaching',
      'services.online.p': 'An individual plan in Notion, technique video analysis, direct WhatsApp contact. For people who want to train on their own, not in the dark.',
      'services.online.price': 'From <strong>400 zł/mo</strong>',
      'services.online.link': 'Full online pricing',
      'about.h2': "Climbing didn't burn me out. Training stupidly did.",
      'about.body': "<p>I've been climbing since I was fourteen. It started with my dad taking me to a climbing gym, and a clean, simple obsession: drives to Kraków that ate up half a day, training sessions watched on the bus before I'd even arrived.</p><p>Two years in, that obsession turned into something else. I started building my self-worth around how much I could lift and how I looked. I trained too much, ate too little, tried diets I'd now talk any client out of. I sent my 8a. And I burned out.</p><p>Then came covid, and yoga. It taught me something no number of pull-ups ever could: distance from my own body, and attention to what it was actually telling me. I finished massage school. Started physiotherapy. And instead of choosing between hard training and soft manual work, I combined them.</p>",
      'about.quote': "“I don't sell you one method as the holy grail. What helps depends on you, on your history, and on how much you can actually sustain in your life.”",
      'about.cred1.k': 'Trainer',
      'about.cred1.v': "'medical' cert., though I know that title's a bit inflated",
      'about.cred2.k': 'Manual therapy',
      'about.cred2.v': 'deep tissue massage, joint mobilizations',
      'about.cred3.k': 'Physiotherapy',
      'about.cred3.v': '3rd year of studies',
      'process.h2': "Interview first, not a ready-made plan.",
      'process.1.h3': 'Interview, not guesswork',
      'process.1.p': "We start with a conversation and a short movement analysis, not a plan copied from the internet. I check mobility, movement patterns, breathing, and what's actually limiting your movement, instead of assuming what should hurt. Sometimes one good test tells me more than a long questionnaire.",
      'process.2.h3': "A plan that bends, not breaks",
      'process.2.p': "That's the base I build your plan on. Not a rigid sheet you follow regardless of how you feel. If a day “doesn't carry you”, we adjust the load. If you've got room, we push harder. A workout done at 70% of the plan beats no workout at all.",
      'process.3.h3': 'Movement plus manual work',
      'process.3.p': "Some sessions are training, some are manual therapy. One strengthens what you're building in the gym. The other releases the tension blocking that progress. Over time you learn to read your own body's signals instead of waiting for the next flare-up.",
      'pricing.hybrid.h3': 'Hybrid Packages',
      'pricing.hybrid.p': 'Massage and manual therapy plus online training coaching, in one price. Cheaper than buying both separately.',
      'pricing.trening.teaser': 'from 180 zł',
      'pricing.trening.note': 'Strength and motor training, in person. 60 minute session.',
      'pricing.common.single': 'Single session',
      'pricing.common.p4': '4-visit package',
      'pricing.common.p8': '8-visit package',
      'pricing.common.p12': '12-visit package',
      'pricing.trening.p4rate': '(150 zł/session)',
      'pricing.trening.p8rate': '(140 zł/session)',
      'pricing.trening.p12rate': '(130 zł/session)',
      'pricing.masaz.title': 'Massage',
      'pricing.masaz.teaser': 'from 130 zł',
      'pricing.masaz.note50': '50 minute massage',
      'pricing.masaz.p4rate': '(160 zł/session)',
      'pricing.masaz.p8rate': '(150 zł/session)',
      'pricing.masaz.reset': 'Deep reset',
      'pricing.masaz.karku': 'Neck, face & transbuccal massage',
      'pricing.masaz.stopy': 'Foot massage (30 min)',
      'pricing.masaz.note90': '90 minute massage',
      'pricing.masaz.resetplus': 'Deep reset + transbuccal',
      'pricing.masaz90.p4rate': '(240 zł/session)',
      'pricing.masaz90.p8rate': '(220 zł/session)',
      'pricing.online.teaser': 'from 400 zł/mo',
      'pricing.online.note': 'Included: an individual plan in Notion, unlimited technique video analysis, ongoing adjustments and direct WhatsApp contact.',
      'pricing.online.f2': '2 sessions / week',
      'pricing.online.f3': '3 sessions / week',
      'pricing.online.f4': '4 sessions / week',
      'pricing.online.f5': '5 sessions / week',
      'pricing.online.discountNote': 'Prepay for a longer period',
      'pricing.online.d3': '3 months upfront',
      'pricing.online.d6': '6 months upfront',
      'opinie.h2': "Don't just take my word for it.",
      'q1.p': '“The pain from my plantar fasciitis has almost completely gone. That comes down to consistent physiotherapy and professional help.”',
      'q1.cite': 'Client, foot pain therapy',
      'q2.p': '“I’ve become a lot more confident since I started paying attention to finger strength and footwork. My headspace changed.”',
      'q2.cite': 'Client, boulderer',
      'q3.p': "“My biceps have grown so much I have to stand on a box for Jefferson curls now, it's gotten too easy. My fingers got noticeably stronger, I stopped being scared of tearing one.”",
      'q3.cite': 'Client, strength training & climbing',
      'q4.p': '“We surfed and walked the whole trip, and I never felt my knee once.”',
      'q4.cite': 'Client, knee injury recovery',
      'q5.p': "“I sent a 6c onsight I was fighting on, but my headspace had changed and I stuck with it to the end. I stopped being afraid of hard onsights.”",
      'q5.cite': 'Client, climber',
      'q6.p': "“I hadn't tried a boulder since my finger injury, and today I flashed a 7 and an 8.”",
      'q6.cite': 'Client, finger injury recovery',
      'q7.p': '“My finger stopped hurting and I feel stable strength in it, hard to put into words.”',
      'q7.cite': 'Client, finger therapy',
      'q8.p': '“Got my dumbbell row up to 40 kg. I feel a lot more control over the movement than a year ago at 30 kg.”',
      'q8.cite': 'Client, strength training',
      'q9.p': '“Limb stabilization is clearly better. Core and dynamics are probably next.”',
      'q9.cite': 'Client, injury recovery',
      'loc.h2': 'Where to find me.',
      'loc.trening': 'Personal training',
      'loc.masaz': 'Massage & manual therapy',
      'loc.forteca': 'Forteca Climbing Centre',
      'loc.wspinanie': 'Training & climbing',
      'faq.h2': 'Questions I get the most.',
      'faq.1.q': 'Do I need to be in some kind of shape to start?',
      'faq.1.a': "No. Zero fitness isn't a problem, it's the starting point. I match the load to where you are now, not to where you “should” be.",
      'faq.2.q': 'Do you work with people recovering from injuries?',
      'faq.2.a': "Yes, that's a big part of my work. Fear of movement after an injury can do more damage than the injury itself. Training shows your body that movement is safe.",
      'faq.3.q': "Do I have to wait until the pain is completely gone before I go back to training?",
      'faq.3.a': "You don't have to wait for it to disappear entirely. That's one of the bigger myths in this industry. Staying still slows healing, well-dosed movement speeds it up.",
      'faq.4.q': "What if something hurts or I'm having an off day?",
      'faq.4.a': "We adjust the plan to how you're actually doing, we don't wait forever for the “perfect day”. A session done at 70% of the plan beats no session at all.",
      'faq.5.q': 'What does the first visit look like?',
      'faq.5.a': 'A conversation, a short movement analysis, and functional tests if needed. That decides whether we start with training, manual therapy, or both.',
      'faq.6.q': 'Does online coaching make sense if I train alone at home?',
      'faq.6.a': 'It does, if you want a plan that actually responds to what’s happening with you. You get an individual plan in Notion, technique video analysis, and direct contact, instead of training blind.',
      'faq.7.q': "Are you a 'medical trainer'?",
      'faq.7.a': "I do hold that certificate, yes. But honestly? It's more extended education than a magic title. What matters is whether I understand how your body adapts to load, not what's printed on the diploma.",
      'ctafinal.h2': "Message me before you put it off again.",
      'ctafinal.p': "No strings attached. Tell me what you're dealing with, and I'll come back with specifics, not a twenty-question survey.",
      'footer.tagline': 'Personal & online training, manual therapy. Kraków.',
      'footer.copy': '© 2026 Jan Chalota',
      'sticky.text': 'Ready to start?',
      'sticky.cta': 'Message',
      'how.trening.eyebrow': 'Personal Training',
      'how.trening.h3': 'How working together looks, step by step',
      'how.trening.1.h': 'Questionnaire & free consultation',
      'how.trening.1.p': 'You fill out a short questionnaire, we set up a free online call to nail down your goals and starting point.',
      'how.trening.2.h': 'Initial plan',
      'how.trening.2.p': 'I put together a plan outline for your goals and the time you actually have for training. We go over it together before we start.',
      'how.trening.3.h': 'First session',
      'how.trening.3.p': 'I check how you move, where your strengths and gaps are. I do this through normal exercises, not a separate round of range-of-motion testing.',
      'how.trening.4.h': 'Your progress sheet',
      'how.trening.4.p': 'You get a personal tracking sheet where I log your progress and drop in new plans. We check off milestones toward your goal.',
      'how.masaz.eyebrow': 'Manual Therapy & Massage',
      'how.masaz.h3': 'How a session looks, step by step',
      'how.masaz.1.h': 'Short interview',
      'how.masaz.1.p': 'Before you get on the table, I ask what hurts, since when, what makes it worse and what eases it.',
      'how.masaz.2.h': 'Movement diagnostics',
      'how.masaz.2.p': "I check your range, patterns, and what's actually limiting your movement, not just where it hurts.",
      'how.masaz.3.h': 'Table work',
      'how.masaz.3.p': 'Deep tissue massage, joint mobilizations, active work, matched to what I found in the interview.',
      'how.masaz.4.h': "What's next",
      'how.masaz.4.p': 'You get concrete pointers for between sessions, so the effect holds instead of fading in a week.',
      'how.online.eyebrow': 'Online Coaching',
      'how.online.h3': 'How working together looks, step by step',
      'how.online.1.h': 'Questionnaire & movement tests',
      'how.online.1.p': 'You fill out a sheet, record the movement tests from the list, and send them to me on WhatsApp before the call.',
      'how.online.2.h': 'Call with a ready outline',
      'how.online.2.p': 'I show up with an initial plan already sketched out. We go over it and fit it to your time and goals.',
      'how.online.3.h': 'Your Notion sheet',
      'how.online.3.p': 'Clickable exercises with an instructional video, technique notes, and a regression option if something turns out too hard.',
      'how.online.4.h': 'Weekly check-in',
      'how.online.4.p': "Once a week you tell me, by voice note or text, how it went. The more you tell me, the better I can tune the next week.",
      'how.hybrid.eyebrow': 'Hybrid Package',
      'how.hybrid.h3': 'How working together looks, step by step',
      'how.hybrid.1.h': 'Starts like online coaching',
      'how.hybrid.1.p': 'Questionnaire, movement tests, initial plan, and your sheet in Notion.',
      'how.hybrid.2.h': 'Massage once a week',
      'how.hybrid.2.p': "A manual therapy session releases the tension that's blocking progress in your training plan.",
      'how.hybrid.3.h': 'One rhythm, not two calendars',
      'how.hybrid.3.p': 'Training and manual therapy support each other instead of running in isolation.',
      'how.hybrid.4.h': 'Weekly check-in',
      'how.hybrid.4.p': 'Same as online coaching, plus ongoing plan adjustments after each manual therapy session.'
    }
  };

  (function initI18n() {
    var STORAGE_KEY = 'jc-lang';
    var nodes = document.querySelectorAll('[data-i18n]');
    var originals = new Map();
    nodes.forEach(function (el) {
      var attr = el.getAttribute('data-i18n-attr');
      originals.set(el, attr ? el.getAttribute(attr) : el.innerHTML);
    });

    var langPl = document.getElementById('lang-pl');
    var langEn = document.getElementById('lang-en');

    function apply(lang) {
      nodes.forEach(function (el) {
        var key = el.getAttribute('data-i18n');
        var attr = el.getAttribute('data-i18n-attr');
        var value = (lang === 'en' && translations.en[key] !== undefined)
          ? translations.en[key]
          : originals.get(el);
        if (attr) { el.setAttribute(attr, value); } else { el.innerHTML = value; }
      });
      document.documentElement.lang = lang;
      if (langPl) langPl.setAttribute('aria-pressed', String(lang === 'pl'));
      if (langEn) langEn.setAttribute('aria-pressed', String(lang === 'en'));
      try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    }

    if (langPl) langPl.addEventListener('click', function () { apply('pl'); });
    if (langEn) langEn.addEventListener('click', function () { apply('en'); });

    var saved;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (saved === 'en') apply('en');
  })();
})();

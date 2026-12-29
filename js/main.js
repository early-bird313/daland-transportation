(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SMS = '+12027749992';

  /* Header menu */
  const nav = $('#nav'), menuBtn = $('.menu-btn');
  const setMenu = open => { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open); };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });

  /* Hero video. Visitors who ask for less motion keep the still. */
  const media = $('.hero-media');
  if (!calm) {
    const v = document.createElement('video');
    v.muted = v.loop = v.autoplay = v.playsInline = true;
    v.poster = $('img', media).src;
    v.src = innerWidth <= 760 ? media.dataset.videoSmall : media.dataset.video;
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('error', () => v.remove());
    media.append(v);
    v.play().catch(() => {});
  }

  /* Quote form */
  const form = $('#quote'), f = form.elements;
  const steps = $$('[data-step]', form);
  const title = $('#quote-title'), stepText = $('#quote-step');
  const TITLES = ['Start with your trip', 'Where should we send your quote?', 'Your request is ready'];

  const now = new Date();
  f.travel_date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const showStep = (n, focus = true) => {
    steps.forEach(s => { s.hidden = +s.dataset.step !== n; });
    title.textContent = TITLES[n - 1];
    stepText.textContent = n < 3 ? `Step ${n} of 2` : '';
    if (focus) {
      title.focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 80) form.scrollIntoView({ block: 'start' });
    }
  };

  const MESSAGES = {
    service: 'Choose a service', pickup: 'Add a pickup location', destination: 'Add a destination',
    passengers: 'Enter 1 to 99 passengers', full_name: 'Add your name',
    contact_consent: 'Tick this so Daland can reply to you'
  };
  const clearError = el => {
    el.removeAttribute('aria-invalid');
    const old = $('.err', el.closest('label'));
    if (old) old.remove();
  };
  const setError = (el, msg) => {
    clearError(el);
    el.setAttribute('aria-invalid', 'true');
    const s = document.createElement('span');
    s.className = 'err';
    s.textContent = msg;
    el.closest('label').append(s);
  };
  const problem = el => {
    if (el.name === 'phone' && !el.value.trim() && !f.email.value.trim() && !f.email.validity.badInput) return 'Add a mobile number or an email';
    if (el.name === 'phone' && el.value.trim() && el.value.replace(/\D/g, '').length < 10) return 'Enter a 10-digit number';
    if (el.name === 'email' && !el.validity.valid) return 'Check the email address';
    if (el.name === 'travel_date' && !el.validity.valid) return el.validity.rangeUnderflow ? 'Choose today or later' : 'Choose a date';
    if (el.required && el.type !== 'checkbox' && !el.value.trim()) return MESSAGES[el.name];
    return el.validity.valid ? '' : MESSAGES[el.name] || 'Check this field';
  };
  const checkStep = n => {
    let first = null;
    $$('input, select, textarea', steps[n - 1]).forEach(el => {
      const msg = problem(el);
      if (msg) { setError(el, msg); first = first || el; } else clearError(el);
    });
    if (first) first.focus();
    return !first;
  };
  form.addEventListener('input', e => {
    clearError(e.target);
    if (e.target.name === 'email') clearError(f.phone);
  });

  const tripSummary = () => {
    const d = new Date(f.travel_date.value + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const n = f.passengers.value;
    return `${f.pickup.value.trim()} to ${f.destination.value.trim()}, ${d}, ${n} ${n === '1' ? 'passenger' : 'passengers'}`;
  };

  const next = () => {
    if (!checkStep(1)) return;
    $('#trip-line').textContent = tripSummary();
    showStep(2);
  };
  $('[data-next]').addEventListener('click', next);
  $('[data-back]').addEventListener('click', () => showStep(1));
  $('[data-reset]').addEventListener('click', () => { form.reset(); showStep(1); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!steps[0].hidden) return next();   // Enter pressed on step 1
    if (steps[1].hidden || !checkStep(2)) return;
    // DEMO: nothing is sent. Connect this to the WordPress quote handler before launch.
    const line = tripSummary();
    $('#done-line').textContent = line;
    const extra = f.details.value.trim();
    const body = `Hi Daland, I'd like a quote. ${f.service.value}: ${line}. Vehicle: ${f.vehicle.value}. Name: ${f.full_name.value.trim()}.${extra ? ' ' + extra : ''}`;
    $('#sms-trip').href = `sms:${SMS}?body=${encodeURIComponent(body)}`;
    showStep(3);
  });

  /* Any "quote" link opens the form with what the visitor already chose */
  const openQuote = (values = {}) => {
    setMenu(false);
    showStep(1, false);
    Object.entries(values).forEach(([k, v]) => { f[k].value = v; clearError(f[k]); });
    form.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    const empty = ['service', 'pickup', 'destination', 'travel_date', 'passengers'].map(n => f[n]).find(el => !el.value);
    (empty || $('[data-next]')).focus({ preventScroll: true });
  };
  $$('[data-quote]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const { service, vehicle } = a.dataset;
    openQuote({ ...(service && { service }), ...(vehicle && { vehicle }) });
  }));

  /* Services */
  const services = $$('.service'), photos = $$('.services-photo img');
  const openService = i => {
    services.forEach((s, j) => {
      s.classList.toggle('is-open', j === i);
      $('button', s).setAttribute('aria-expanded', j === i);
      $('.service-body', s).hidden = j !== i;
    });
    const current = photos.findIndex(p => p.classList.contains('is-on'));
    if (current === i) return;
    photos.forEach((p, j) => { p.classList.toggle('was-on', j === current); p.classList.toggle('is-on', j === i); });
  };
  services.forEach((s, i) => $('button', s).addEventListener('click', () => openService(i)));

  /* Airport map. Points are projected from real coordinates. */
  const PLACES = {
    IAD: { x: 127, y: 297, name: 'Dulles International (IAD)', air: 1, dx: 0, dy: -24, a: 'middle' },
    DCA: { x: 451, y: 399, name: 'Reagan National (DCA)', air: 1, dx: -20, dy: 12, a: 'end' },
    BWI: { x: 740, y: 73, name: 'BWI Airport', air: 1, dx: 0, dy: 46, a: 'middle' },
    DC: { x: 454, y: 332, name: 'Washington, DC', label: 'Washington', dx: 18, dy: 8, a: 'start' },
    Brandywine: { x: 600, y: 553, name: 'Brandywine, MD', dx: 18, dy: 8, a: 'start' },
    Waldorf: { x: 530, y: 625, name: 'Waldorf, MD', dx: 18, dy: 8, a: 'start' },
    'La Plata': { x: 502, y: 721, name: 'La Plata, MD', dx: 18, dy: 8, a: 'start' }
  };
  const NS = 'http://www.w3.org/2000/svg';
  Object.entries(PLACES).forEach(([key, p]) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'place' + (p.air ? ' air' : ''));
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', p.air ? 11 : 8);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', p.x + p.dx); t.setAttribute('y', p.y + p.dy); t.setAttribute('text-anchor', p.a);
    t.textContent = p.label || key;
    g.append(c, t);
    $('#places').append(g);
    p.g = g;
  });
  const route = $('#route');
  let fromAirport = true;
  const routeEnds = () => {
    const a = $('input[name=ap]:checked').value, b = $('input[name=pl]:checked').value;
    return fromAirport ? [a, b] : [b, a];
  };
  const drawRoute = () => {
    const [from, to] = routeEnds(), A = PLACES[from], B = PLACES[to];
    Object.entries(PLACES).forEach(([k, p]) => p.g.classList.toggle('on', k === from || k === to));
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, side = fromAirport ? 1 : -1;
    route.setAttribute('d', `M${A.x} ${A.y} Q${mx + (B.y - A.y) * .16 * side} ${my - (B.x - A.x) * .16 * side} ${B.x} ${B.y}`);
    $('#route-text').textContent = `${A.name} to ${B.name}`;
    if (!calm && route.animate) {
      const L = route.getTotalLength();
      route.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out' });
    }
  };
  $$('.chips input').forEach(i => i.addEventListener('change', drawRoute));
  $('#route-swap').addEventListener('click', () => { fromAirport = !fromAirport; drawRoute(); });
  $('#route-cta').addEventListener('click', e => {
    e.preventDefault();
    const [from, to] = routeEnds();
    openQuote({ service: 'Airport transfers', pickup: PLACES[from].name, destination: PLACES[to].name });
  });
  drawRoute();

  /* Fleet: swipe, arrows or thumbnails. Tap a photo to see it whole. */
  const viewer = $('#viewer');
  let open = null;
  const drawViewer = () => {
    const { slides, i } = open, img = $('img', slides[i]);
    $('#viewer-img').src = img.src;
    $('#viewer-img').alt = img.alt;
    $('#viewer-label').textContent = `${slides[i].dataset.label}, ${i + 1} of ${slides.length}`;
  };
  const moveViewer = d => {
    open.i = (open.i + d + open.slides.length) % open.slides.length;
    drawViewer();
  };
  $$('[data-view]').forEach(b => b.addEventListener('click', () => moveViewer(+b.dataset.view)));
  $('#viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') moveViewer(-1);
    if (e.key === 'ArrowRight') moveViewer(1);
  });
  viewer.addEventListener('close', () => {
    const { go, i, slides } = open;
    go(i, true);
    slides[i].focus({ preventScroll: true });
  });

  $$('.ride').forEach(ride => {
    const track = $('.track', ride), slides = $$('.slide', ride), label = $('.ride-label', ride);
    let now = -1;
    const thumbs = slides.map((s, i) => {
      const b = document.createElement('button'), im = $('img', s).cloneNode();
      b.type = 'button';
      b.setAttribute('aria-label', `Show ${s.dataset.label.toLowerCase()}`);
      im.alt = '';
      b.append(im);
      b.addEventListener('click', () => go(i));
      return b;
    });
    $('.thumbs', ride).append(...thumbs);
    const mark = i => {
      if (i === now) return;
      now = i;
      label.textContent = `${slides[i].dataset.label}, ${i + 1} of ${slides.length}`;
      thumbs.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      slides.forEach((s, j) => { s.tabIndex = j === i ? 0 : -1; });
    };
    const go = (i, instant) => track.scrollTo({ left: i * track.clientWidth, behavior: instant || calm ? 'instant' : 'smooth' });
    track.addEventListener('scroll', () => mark(Math.round(track.scrollLeft / track.clientWidth)), { passive: true });
    new ResizeObserver(() => go(now, true)).observe(track);
    $$('[data-dir]', ride).forEach(b => b.addEventListener('click', () => go((now + +b.dataset.dir + slides.length) % slides.length)));
    slides.forEach((s, i) => s.addEventListener('click', () => { open = { slides, i, go }; drawViewer(); viewer.showModal(); }));
    mark(0);
  });
  /* Step line fills with scroll */
  const list = $('#steps');
  const fill = () => {
    const r = list.getBoundingClientRect(), vh = innerHeight;
    const p = calm ? 1 : Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .45 + r.height * .3)));
    list.style.setProperty('--p', p.toFixed(3));
  };
  addEventListener('scroll', fill, { passive: true });
  addEventListener('resize', fill);
  fill();

  /* Hide the mobile bar while the form itself is on screen */
  new IntersectionObserver(([e]) => $('#mobile-bar').classList.toggle('is-hidden', e.isIntersecting), { threshold: .15 }).observe(form);
})();

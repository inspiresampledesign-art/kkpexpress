(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
  var hasGsap = window.gsap && window.ScrollTrigger;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- hero: frame-sequence scrub ---------- */
  var TOTAL = 150, url = function (i) { return 'assets/hero-frames/frame_' + String(i + 1).padStart(4, '0') + '.webp'; };
  var hero = $('#hero'), cv = $('#cv'), ctx = cv.getContext('2d', { alpha: false }), frames = [], loaded = 0, ready = false, cur = 0, tgt = 0, drawn = -1;
  var ovs = $$('.ov'), prog = 0;
  function done() { if (ready) return; ready = true; var p = $('#pre'); p.classList.add('out'); setTimeout(function () { p.remove(); }, 1100); }
  function load(i) {
    return new Promise(function (res) { var im = new Image(); im.onload = im.onerror = function () { frames[i] = im.naturalWidth ? im : null; loaded++; $('#pre-pct').textContent = Math.round(loaded / TOTAL * 100) + '%'; if (loaded >= TOTAL * 0.3) setTimeout(done, 900); res(); }; im.src = url(i); });
  }
  var order = [0], i, qi = 0, act = 0;
  for (i = 5; i < TOTAL; i += 5) order.push(i);
  for (i = 1; i < TOTAL; i++) if (i % 5) order.push(i);
  (function pump() { while (act < 6 && qi < order.length) { act++; load(order[qi++]).then(function () { act--; pump(); }); } })();
  setTimeout(done, 7000);

  function size() { var d = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); cv.width = r.width * d; cv.height = r.height * d; drawn = -1; draw(Math.round(cur)); }
  function draw(n) {
    var f = frames[n], d = 0; while (!f && d < TOTAL) { d++; f = frames[n - d] || frames[n + d]; n = frames[n - d] ? n - d : n + d; }
    if (!f || n === drawn) return; drawn = n;
    var s = Math.max(cv.width / f.naturalWidth, cv.height / f.naturalHeight) * 1.06, w = f.naturalWidth * s, h = f.naturalHeight * s;
    ctx.drawImage(f, (cv.width - w) * .4, (cv.height - h) * .25, w, h);   /* +6% crop trims the corner watermark */
  }
  addEventListener('resize', size); size();

  /* kinetic type: split headlines into words */
  ovs.forEach(function (o) {
    var h = $('h1,h2', o), sp = $('span', h), txt = h.textContent.replace(sp.textContent, '').trim();
    h.innerHTML = ''; h.appendChild(sp);
    txt.split(' ').forEach(function (t) { var w = document.createElement('span'); w.className = 'w'; w.style.cssText = 'display:inline-block;font-size:1em;color:inherit;letter-spacing:inherit;margin-right:.25em'; w.textContent = t; h.appendChild(w); });
  });
  var km = $('#mile-km'), fill = $('#mile-fill'), mile = $('.mile');
  function onHero(p) {
    prog = p; tgt = reduce ? 0 : p * (TOTAL - 1); var pc = p * 100;
    fill.style.height = pc + '%'; mile.style.setProperty('--y', pc + '%'); km.textContent = 'KM ' + String(Math.round(p * 1060)).padStart(3, '0');
    $('.hint').style.opacity = pc > 3 ? 0 : 1;
    ovs.forEach(function (o) {
      var a = +o.dataset.in, b = +o.dataset.out, f = 5, v = reduce ? (a === 2 ? 1 : 0) : pc < a ? 0 : pc < a + f ? (pc - a) / f : pc < b - f ? 1 : pc < b ? (b - pc) / f : 0;
      o.style.opacity = v ? 1 : 0;
      $$('.w', o).forEach(function (w, k) {                       /* staggered per word, in and out */
        var t = Math.max(0, Math.min(1, v * 1.6 - k * .22)); t = t * t * (3 - 2 * t);
        w.style.opacity = t; w.style.transform = 'translate3d(0,' + (1 - t) * 60 + 'px,0) skewY(' + (1 - t) * 6 + 'deg)';
      });
      $$('span:not(.w), p', o).forEach(function (e) { e.style.opacity = Math.min(1, v * 1.4); });
    });
  }
  (function tick() { cur += (tgt - cur) * (reduce ? 1 : .08); if (Math.abs(tgt - cur) < .01) cur = tgt; draw(Math.round(cur)); requestAnimationFrame(tick); })();

  if (!hasGsap) { addEventListener('scroll', function () { var r = hero.getBoundingClientRect(); onHero(Math.max(0, Math.min(1, -r.top / (hero.offsetHeight - innerHeight)))); }, { passive: true }); onHero(0); }
  else { ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: function (s) { onHero(s.progress); } }); onHero(0); }

  /* ---------- magnetic CTA ---------- */
  if (!touch && !reduce) $$('.mag').forEach(function (b) {
    b.addEventListener('mousemove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * .3 + 'px,' + (e.clientY - r.top - r.height / 2) * .4 + 'px)'; });
    b.addEventListener('mouseleave', function () { b.style.transform = ''; });
  });

  /* ---------- marquee (opposite directions, speeds with scroll) ---------- */
  var words = ['FMCG Distribution', 'Reefer Cold Chain', '3PL Warehousing', 'Express Line-Haul', 'Dedicated Fleet'];
  var tracks = $$('.track'); tracks.forEach(function (t) { var h = ''; for (var k = 0; k < 6; k++) words.forEach(function (w) { h += '<span>' + w + '</span>'; }); t.innerHTML = h; });
  var mx = [0, 0], lastY = scrollY, boost = 0;
  (function mq() {
    var y = scrollY; boost += (Math.min(Math.abs(y - lastY), 60) - boost) * .1; lastY = y;
    tracks.forEach(function (t, k) {
      var half = t.scrollWidth / 2, dir = k ? 1 : -1; mx[k] += dir * (reduce ? 0 : .6 + boost * .4);
      if (mx[k] < -half) mx[k] += half; if (mx[k] > 0) mx[k] -= half;
      t.style.translate = mx[k] + 'px 0';
    });
    requestAnimationFrame(mq);
  })();

  /* ---------- growth line + counters ---------- */
  function count(el) {
    var to = +el.dataset.to, dec = +el.dataset.dec || 0, suf = el.dataset.suf || '', t0 = performance.now();
    (function s(t) { var p = Math.min(1, (t - t0) / 1800), e = 1 - Math.pow(1 - p, 3); el.textContent = (to * e).toFixed(dec) + suf; if (p < 1) requestAnimationFrame(s); })(t0);
  }
  var gb = $('#grow-bar');
  new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); gb.style.transition = 'width 2.2s cubic-bezier(.22,1,.36,1)'; gb.style.width = '100%'; $$('[data-to]').forEach(function (el) { reduce ? (el.textContent = el.dataset.to + (el.dataset.suf || '')) : count(el); }); } }); }, { threshold: .35 }).observe($('.growth'));

  /* ---------- corridor map ---------- */
  var NS = 'http://www.w3.org/2000/svg', pt = function (lon, lat) { return [(lon - 71.5) * 60, (20.5 - lat) * 60]; };
  var BLR = pt(77.6, 13.2);
  var hubs = [
    { n: 'Chennai', ll: [80.27, 13.08], img: 1, t: 'Chennai', d: 'Scheduled daily departures on the Surface Express & trunk line corridor, with AI dash-cam monitoring on every run.' },
    { n: 'Hyderabad', ll: [78.48, 17.38], img: 3, t: 'Hyderabad', d: 'Full and part truck load line-haul across the South, run from a 106+ truck fleet with live GPS tracking.' },
    { n: 'Mumbai', ll: [72.88, 19.08], img: 5, t: 'Mumbai', d: 'High-velocity factory-to-CFA and distributor transport for FMCG brands, with strict FEFO and hygiene standards.' },
    { n: 'Pune', ll: [73.86, 18.52], img: 4, t: 'Pune', d: 'Time-bound and night delivery with zero-delay drops, tracked round the clock from our control tower.' },
    { n: 'Coimbatore', ll: [76.96, 11.0], img: 2, t: 'Coimbatore', d: 'WMS-run 3PL storage, pick-and-pack and cross-docking at CCTV-monitored distribution hubs.' },
    { n: 'Kochi', ll: [76.27, 9.93], img: 6, t: 'Kochi', d: 'Insulated, temperature-controlled reefers keeping chocolates, dairy and beverages safe on long hauls.' }
  ];
  var minor = [['Mysore', 76.65, 12.3], ['Thrissur', 76.2, 10.5], ['Hubli', 75.12, 15.36], ['Goa', 73.83, 15.5]];
  var gR = $('#routes'), gH = $('#hubs'), chips = $('#chips');
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (p || gH).appendChild(e); return e; }
  minor.forEach(function (m) { var p = pt(m[1], m[2]); el('circle', { cx: p[0], cy: p[1], r: 3.5, fill: 'rgba(233,237,245,.4)' }); el('text', { x: p[0] + 8, y: p[1] + 4, class: 'minor' }).textContent = m[0]; });
  hubs.forEach(function (h, k) {
    var p = pt(h.ll[0], h.ll[1]), cx = (BLR[0] + p[0]) / 2 + (k % 2 ? 30 : -30), cy = (BLR[1] + p[1]) / 2 - 24;
    h.path = el('path', { class: 'route', d: 'M' + BLR + ' Q' + cx + ' ' + cy + ' ' + p, pathLength: 1 }, gR);
    h.g = el('g', { class: 'hub', tabindex: 0, role: 'button', 'aria-label': h.n });
    el('circle', { cx: p[0], cy: p[1], r: 7 }, h.g); el('text', { x: p[0] + 13, y: p[1] + 5 }, h.g).textContent = h.n;
    h.g.addEventListener('mouseenter', function () { pick(k); }); h.g.addEventListener('click', function () { pick(k); }); h.g.addEventListener('focus', function () { pick(k); });
    h.b = document.createElement('button'); h.b.textContent = h.n; h.b.addEventListener('click', function () { pick(k); }); chips.appendChild(h.b);
  });
  var hq = el('g', { class: 'hub hq' }); el('circle', { class: 'pulse', cx: BLR[0], cy: BLR[1], r: 8 }, hq); el('circle', { cx: BLR[0], cy: BLR[1], r: 8 }, hq);
  el('text', { x: BLR[0] - 12, y: BLR[1] + 28, 'text-anchor': 'middle', style: 'fill:#F0C020' }, hq).textContent = 'Bangalore North';
  var dot = el('circle', { r: 5, fill: '#F0C020', opacity: 0 }, gH), act2 = -1, raf2;
  function pick(k) {
    if (k === act2) return; act2 = k; var h = hubs[k];
    hubs.forEach(function (x, j) { x.path.classList.toggle('on', j === k); x.g.classList.toggle('on', j === k); x.b.classList.toggle('on', j === k); });
    var shot = $('.shot'), showB = !shot.classList.contains('sw'), into = showB ? $('#hub-b') : $('#hub-a');
    into.src = 'assets/images/services/' + h.img + '.jpg'; into.alt = h.t + ' service'; shot.classList.toggle('sw', showB);
    $('#hub-t').textContent = h.t; $('#hub-p').textContent = h.d;
    cancelAnimationFrame(raf2); var t0 = performance.now();
    dot.setAttribute('opacity', reduce ? 0 : 1);
    (function mv(t) { var f = ((t - t0) / 2600) % 1, real = h.path.getPointAtLength(f * h.path.getTotalLength()); dot.setAttribute('cx', real.x); dot.setAttribute('cy', real.y); raf2 = requestAnimationFrame(mv); })(t0);
  }
  if (hasGsap && !reduce) {
    gsap.to('.route', { strokeDashoffset: 0, stagger: .15, ease: 'none', scrollTrigger: { trigger: '#network', start: 'top 70%', end: 'center 40%', scrub: true } });
  } else $$('.route').forEach(function (r) { r.style.strokeDashoffset = 0; });
  pick(0);

  /* ---------- horizontal fleet showcase ---------- */
  if (hasGsap) {
    ScrollTrigger.matchMedia({
      '(min-width: 861px)': function () {
        var track = $('.htrack'), dist = function () { return track.scrollWidth - innerWidth; };
        $$('.tx h3 span, .tx p span').forEach(function (s) { gsap.set(s, { yPercent: 110 }); });
        var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hpin', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: reduce ? true : .6, invalidateOnRefresh: true, anticipatePin: 1 } });
        tl.to(track, { x: function () { return -dist(); } }, 0);
        $$('.slide').forEach(function (sl, k) {
          tl.to($('img', sl), { x: '-20%' }, 0);                                                   /* parallax depth */
          var tw = gsap.to($$('.tx span', sl), { yPercent: 0, stagger: .12, duration: .9, ease: 'power3.out', paused: true });
          ScrollTrigger.create({ trigger: sl, containerAnimation: tl, start: 'left 70%', onEnter: function () { tw.play(); } });
          if (!k) tw.play();
        });
      },
      '(max-width: 860px)': function () { $$('.tx span').forEach(function (s) { gsap.set(s, { yPercent: 0 }); }); }
    });
  }

  /* ---------- truck glides with scroll velocity ---------- */
  var truck = $('.truck'), road = $('.road'), tx = 0, vel = 0, ly = scrollY;
  (function glide() {
    var y = scrollY; vel += (y - ly - vel) * .1; ly = y;
    var r = road.getBoundingClientRect(), vis = r.top < innerHeight && r.bottom > 0;
    if (vis) { var base = (innerHeight - r.top) / (innerHeight + r.height); tx = base * (innerWidth + 300) - 270 + (reduce ? 0 : vel * 4); truck.style.transform = 'translate3d(' + tx + 'px,0,0)'; }
    requestAnimationFrame(glide);
  })();

  /* ---------- quote form -> WhatsApp (dispatch desk) ---------- */
  $('#qf').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target;
    var m = 'Freight quote request\nName: ' + f.name.value + '\nPhone: ' + f.phone.value + '\nService: ' + f.svc.value + '\nApprox. weight: ' + f.wt.value;
    open('https://wa.me/919712976922?text=' + encodeURIComponent(m), '_blank', 'noopener');
  });
})();

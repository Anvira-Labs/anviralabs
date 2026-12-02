// ============================================================
// ANVIRA LABS — shared site behaviour
// ============================================================
document.documentElement.classList.add('js');
var AL_REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var AL_FINE = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

// Mobile nav toggle
(function () {
    var hamburger = document.querySelector('.hamburger');
    var navMenu = document.querySelector('.nav-menu');
    if (!hamburger || !navMenu) return;
    function set(open) {
        navMenu.classList.toggle('active', open);
        hamburger.classList.toggle('active', open);
        hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    hamburger.addEventListener('click', function () { set(!navMenu.classList.contains('active')); });
    navMenu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();

// Theme preview switcher: only appears when the URL contains ?themes
(function () {
    var params = new URLSearchParams(window.location.search);
    var keep = params.has('themes') || (function () { try { return sessionStorage.getItem('al-themes') === '1'; } catch (e) { return false; } })();
    if (!keep) return;
    try { sessionStorage.setItem('al-themes', '1'); } catch (e) {}
    var names = { clarity: 'Clarity', midnight: 'Midnight', ember: 'Ember', aurora: 'Aurora' };
    var bar = document.createElement('div');
    bar.className = 'theme-switch';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Preview theme');
    Object.keys(names).forEach(function (key) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = names[key];
        b.setAttribute('aria-pressed', document.documentElement.getAttribute('data-theme') === key ? 'true' : 'false');
        b.addEventListener('click', function () {
            document.documentElement.setAttribute('data-theme', key);
            try { sessionStorage.setItem('al-theme', key); } catch (e) {}
            bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        });
        bar.appendChild(b);
    });
    document.body.appendChild(bar);
})();

// Contact form, delivered by Web3Forms (same service as vipan.me).
// Without JS it still posts as a normal HTML form. Success is only shown once the
// service confirms delivery; on failure the visitor's text stays in the form.
(function () {
    var form = document.getElementById('contact-form');
    if (!form) return;
    var status = form.querySelector('.form-status');
    var submit = form.querySelector('button[type="submit"]');
    var topic = form.elements.topic;

    // ?topic=... links (from service pages) arrive with the matching topic chosen.
    var wanted = new URLSearchParams(window.location.search).get('topic');
    if (wanted) {
        Array.prototype.forEach.call(topic.options, function (o) { if (o.value === wanted) topic.value = wanted; });
    }

    function show(text, sent) {
        status.hidden = false;
        status.classList.toggle('is-success', !!sent);
        status.textContent = text;
        status.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.reportValidity()) return;
        var label = submit.textContent;
        var company = form.elements.company.value.trim();
        var topicLabel = topic.options[topic.selectedIndex].text;
        form.elements.subject.value = 'Anvira Labs enquiry: ' + topicLabel + (company ? ' (' + company + ')' : '');
        var failed = 'Your message could not be sent. Please email ' + form.getAttribute('data-fallback') + ' instead. Your text is still in the form so you can copy it.';

        submit.disabled = true;
        submit.textContent = 'Sending...';
        status.hidden = true;

        fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
            .then(function (res) {
                return res.json().then(function (data) { return res.ok && data.success === true; });
            })
            .then(function (sent) {
                if (sent) {
                    form.reset();
                    show('Thanks, your message has been sent. We will reply by email within one business day.', true);
                } else {
                    show(failed);
                }
            })
            .catch(function () { show(failed); })
            .then(function () {
                submit.disabled = false;
                submit.textContent = label;
            });
    });
})();


// ============================================================
// Motion layer (vanilla ports of Skiper UI / Vengeance UI patterns).
// Everything is decorative: with JS off or reduced motion, content is static and visible.
// ============================================================

// Run cb once per element when it scrolls into view.
function alOnView(els, cb, opts) {
    els = Array.prototype.slice.call(els);
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { cb(el, 0); }); return; }
    var io = new IntersectionObserver(function (entries) {
        var n = 0;
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            cb(entry.target, n++);
            io.unobserve(entry.target);
        });
    }, opts || { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
}

// Scroll progress bar + floating nav state
(function () {
    var navbar = document.querySelector('.navbar');
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var ticking = false;
    function update() {
        ticking = false;
        var y = window.scrollY || window.pageYOffset;
        if (navbar) navbar.classList.toggle('scrolled', y > 20);
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    update();
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
})();

// Current page in the nav, with a sliding pill indicator on desktop
(function () {
    var menu = document.querySelector('.nav-menu');
    if (!menu) return;
    var page = window.location.pathname.split('/').pop() || 'index.html';
    var links = menu.querySelectorAll('a[href]');
    var active = null;
    links.forEach(function (a) {
        if (a.getAttribute('href') === page) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); active = a; }
    });
    var ind = document.createElement('li');
    ind.className = 'nav-indicator';
    ind.setAttribute('aria-hidden', 'true');
    menu.appendChild(ind);
    menu.classList.add('has-indicator');
    function move(a) {
        if (!a || !a.offsetWidth) { ind.style.opacity = '0'; return; }
        ind.style.width = a.offsetWidth + 'px';
        ind.style.height = a.offsetHeight + 'px';
        ind.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
        ind.style.opacity = '1';
    }
    function reset() {
        ind.classList.add('no-anim');
        move(active);
        void ind.offsetWidth;
        ind.classList.remove('no-anim');
    }
    reset();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reset);
    window.addEventListener('resize', reset);
    links.forEach(function (a) {
        a.addEventListener('mouseenter', function () { move(a); });
        a.addEventListener('focus', function () { move(a); });
    });
    menu.addEventListener('mouseleave', function () { move(active); });
    menu.addEventListener('focusout', function (e) { if (!menu.contains(e.relatedTarget)) move(active); });
})();

// Client logo wall becomes an infinite marquee (clone is hidden from AT and tab order)
(function () {
    if (AL_REDUCED) return;
    var wall = document.querySelector('.logo-wall');
    if (!wall) return;
    var wrap = document.createElement('div');
    wrap.className = 'marquee reveal';
    var track = document.createElement('div');
    track.className = 'marquee-track';
    wall.parentNode.insertBefore(wrap, wall);
    wrap.appendChild(track);
    wall.classList.remove('reveal');
    track.appendChild(wall);
    var clone = wall.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a').forEach(function (a) { a.setAttribute('tabindex', '-1'); });
    track.appendChild(clone);
})();

// Word-by-word blur-in for headings
(function () {
    if (AL_REDUCED) return;
    var heads = document.querySelectorAll('.hero h1, .page-hero h1, .section-head h2, .cta-band h2, .service h2');
    heads.forEach(function (el) {
        var i = 0;
        (function walk(node) {
            Array.prototype.slice.call(node.childNodes).forEach(function (n) {
                if (n.nodeType === 3) {
                    var frag = document.createDocumentFragment();
                    n.textContent.split(/(\s+)/).forEach(function (part) {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
                        var w = document.createElement('span');
                        w.className = 'w';
                        w.style.setProperty('--i', i++);
                        w.textContent = part;
                        frag.appendChild(w);
                    });
                    node.replaceChild(frag, n);
                } else if (n.nodeType === 1) {
                    if (n.classList.contains('grad-text')) { n.classList.add('w', 'w-inline'); n.style.setProperty('--i', i++); }
                    else walk(n);
                }
            });
        })(el);
        el.classList.remove('reveal');
        el.classList.add('split');
    });
    alOnView(heads, function (el) { el.classList.add('in'); });
})();

// Reveal on scroll (blur + rise), staggered within each batch
(function () {
    alOnView(document.querySelectorAll('.reveal'), function (el, n) {
        setTimeout(function () { el.classList.add('in'); }, (n % 4) * 80);
    });
})();

// Count-up numbers ("15+", "+40%", "−22%" keep their prefix/suffix)
(function () {
    if (AL_REDUCED) return;
    alOnView(document.querySelectorAll('.fact-num'), function (el) {
        var m = el.textContent.match(/^(\D*)(\d+)([\s\S]*)$/);
        if (!m || +m[2] < 2) return;
        var to = +m[2], pre = m[1], suf = m[3], t0 = null, dur = 1500;
        function step(t) {
            if (t0 === null) t0 = t;
            var p = Math.min(1, (t - t0) / dur);
            el.textContent = pre + Math.round(to * (1 - Math.pow(1 - p, 4))) + suf;
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }, { threshold: 0.4 });
})();

// Text scramble on mono labels (monospace, so width never changes)
(function () {
    if (AL_REDUCED) return;
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#_';
    var els = Array.prototype.filter.call(document.querySelectorAll('.eyebrow, .service .num'), function (el) { return !el.children.length; });
    alOnView(els, function (el) {
        var final = el.textContent, frame = 0, frames = 16;
        var id = setInterval(function () {
            frame++;
            var out = '';
            for (var k = 0; k < final.length; k++) {
                var c = final[k];
                out += (/[\s·&\/,.]/.test(c) || k < final.length * frame / frames) ? c : chars[(Math.random() * chars.length) | 0];
            }
            el.textContent = out;
            if (frame >= frames) { clearInterval(id); el.textContent = final; }
        }, 32);
    });
})();

// Animated conic border beam on CTA panels
(function () {
    document.querySelectorAll('.cta-band, .form-card').forEach(function (el) {
        var b = document.createElement('span');
        b.className = 'beam';
        b.setAttribute('aria-hidden', 'true');
        el.insertBefore(b, el.firstChild);
    });
})();

// Cursor spotlight on cards
(function () {
    var cards = document.querySelectorAll('.card, .employer, .record .fact, .faq-item, .form-card, .service');
    cards.forEach(function (el) { el.classList.add('spot'); });
    if (!AL_FINE) return;
    document.addEventListener('pointermove', function (e) {
        var el = e.target.closest && e.target.closest('.spot');
        if (!el) return;
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
})();

// Subtle tilt on client and team cards, magnetic primary buttons (fine pointers only)
(function () {
    if (!AL_FINE || AL_REDUCED) return;
    document.querySelectorAll('.client-card, .team-card').forEach(function (el) {
        el.classList.add('tilt');
        el.addEventListener('pointermove', function (e) {
            var r = el.getBoundingClientRect();
            var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
            el.style.transform = 'perspective(900px) rotateX(' + (-y * 4).toFixed(2) + 'deg) rotateY(' + (x * 5).toFixed(2) + 'deg) translateY(-3px)';
        });
        el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
    document.querySelectorAll('.btn-primary, .btn-light').forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
            var r = el.getBoundingClientRect();
            var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
            el.style.transform = 'translate(' + (x * 0.18).toFixed(1) + 'px,' + (y * 0.3).toFixed(1) + 'px)';
        });
        el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
})();

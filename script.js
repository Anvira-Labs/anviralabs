// ============================================================
// ANVIRA LABS — shared site behaviour
// Theme is applied before first paint by the inline script in each page's <head>.
// ============================================================
document.documentElement.classList.add('js');
var AL_REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// Mobile nav toggle
(function () {
    var button = document.querySelector('.hamburger');
    var menu = document.getElementById('nav-menu');
    if (!button || !menu) return;
    function set(open) {
        menu.classList.toggle('open', open);
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    button.addEventListener('click', function () { set(!menu.classList.contains('open')); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); button.focus(); }
    });
})();

// Light/dark toggle. "midnight" is dark, "clarity" is light.
// A choice made here is saved; until then the site follows the system setting.
(function () {
    var root = document.documentElement;
    var button = document.querySelector('.theme-toggle');
    var colors = { midnight: '#041c2a', clarity: '#f3f7f6' };
    function current() { return root.getAttribute('data-theme') === 'clarity' ? 'clarity' : 'midnight'; }
    function paint(theme) {
        root.setAttribute('data-theme', theme);
        document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
            m.setAttribute('content', colors[theme]);
            m.removeAttribute('media');
        });
        if (button) button.setAttribute('aria-pressed', theme === 'midnight' ? 'true' : 'false');
    }
    paint(current());
    if (button) {
        button.addEventListener('click', function () {
            var next = current() === 'midnight' ? 'clarity' : 'midnight';
            paint(next);
            try { localStorage.setItem('al-theme', next); } catch (e) {}
        });
    }
    if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-color-scheme: light)');
        var follow = function (e) {
            var saved = null;
            try { saved = localStorage.getItem('al-theme'); } catch (err) {}
            if (saved !== 'midnight' && saved !== 'clarity') paint(e.matches ? 'clarity' : 'midnight');
        };
        if (mq.addEventListener) mq.addEventListener('change', follow);
        else if (mq.addListener) mq.addListener(follow);
    }
})();

// Meridian: daytime (06:00–18:00 local) in Gurugram and Brampton, drawn on the
// visitor's own 24-hour clock. Without JS the static fallback shows UTC.
(function () {
    var fig = document.querySelector('.meridian');
    if (!fig || !window.Intl || !Intl.DateTimeFormat) return;

    // Minutes east of UTC for a time zone at a given instant.
    function offsetMinutes(tz, date) {
        try {
            var parts = new Intl.DateTimeFormat('en-US', {
                timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit'
            }).formatToParts(date);
            var v = {};
            parts.forEach(function (p) { v[p.type] = p.value; });
            var asUTC = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour % 24, +v.minute);
            return Math.round((asUTC - date.getTime()) / 60000);
        } catch (e) { return null; }
    }
    function clock(tz, date) {
        return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
    }
    function zoneName(tz, date) {
        try {
            var p = new Intl.DateTimeFormat(tz === 'Asia/Kolkata' ? 'en-IN' : 'en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(date);
            for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') return p[i].value;
        } catch (e) {}
        return '';
    }
    function mod24(h) { return ((h % 24) + 24) % 24; }

    function draw() {
        var now = new Date();
        var viewer = -now.getTimezoneOffset(); // minutes east of UTC
        var nowH = now.getHours() + now.getMinutes() / 60;
        var ok = true;
        fig.querySelectorAll('.mer-row').forEach(function (row) {
            var tz = row.getAttribute('data-tz');
            var off = offsetMinutes(tz, now);
            if (off === null) { ok = false; return; }
            // City 06:00 expressed on the viewer's clock.
            var start = mod24(6 - off / 60 + viewer / 60);
            var track = row.querySelector('.mer-track');
            var spans = track.querySelectorAll('.mer-day');
            var a = spans[0], b = spans[1];
            if (start + 12 <= 24) {
                a.style.setProperty('--s', start); a.style.setProperty('--l', 12);
                b.style.setProperty('--l', 0);
            } else {
                a.style.setProperty('--s', start); a.style.setProperty('--l', 24 - start);
                b.style.setProperty('--s', 0); b.style.setProperty('--l', start + 12 - 24);
            }
            var t = row.querySelector('.mer-time');
            t.innerHTML = '<b>' + clock(tz, now) + '</b> ' + zoneName(tz, now);
        });
        if (!ok) return;
        fig.querySelectorAll('.mer-now').forEach(function (line) {
            line.style.setProperty('--n', nowH.toFixed(3));
            line.classList.add('on');
        });
        var capNow = fig.querySelector('.mer-cap-now');
        if (capNow) capNow.hidden = false;
        var scale = fig.querySelector('.mer-scale-label');
        if (scale) scale.textContent = 'Your time';
        var cap = fig.querySelector('.mer-cap-scale');
        if (cap) cap.textContent = 'on your local 24-hour clock';
    }

    draw();
    if (!AL_REDUCED) fig.classList.add('animate');
    setInterval(draw, 30000);
})();

// Contact form, delivered by Web3Forms.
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
        status.scrollIntoView({ behavior: AL_REDUCED ? 'auto' : 'smooth', block: 'nearest' });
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

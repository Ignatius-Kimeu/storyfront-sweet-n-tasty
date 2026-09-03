/* Sweet 'n' Tasty Temptations — shared behaviour.
   One file across every page so the browser caches it once. No libraries. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- splash ------------------------------------------------------ */
  var splash = document.querySelector('.splash');
  if (splash) {
    var hide = function () { splash.classList.add('gone'); };
    window.addEventListener('load', function () { setTimeout(hide, reduce ? 0 : 620); });
    setTimeout(hide, 3200); // never let a slow image hold the page hostage
  }

  /* ---------- smart sticky header ---------------------------------------- */
  var hdr = document.querySelector('.hdr');
  var drawer = document.querySelector('.drawer');
  var burger = document.querySelector('.burger');
  if (hdr) {
    var last = window.scrollY, ticking = false;
    var onScroll = function () {
      var y = window.scrollY;
      if (drawer && drawer.classList.contains('open')) { hdr.dataset.hidden = 'false'; last = y; ticking = false; return; }
      // hide going down (past the header's own height), show the moment you go up
      if (y > last + 4 && y > 120) hdr.dataset.hidden = 'true';
      else if (y < last - 4) hdr.dataset.hidden = 'false';
      last = y; ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      var open = drawer.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    drawer.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { drawer.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- scroll reveal ----------------------------------------------- */
  var rev = document.querySelectorAll('[data-reveal]');
  if (rev.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      rev.forEach(function (el) { el.classList.add('seen'); });
    } else {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var d = parseFloat(en.target.getAttribute('data-reveal')) || 0;
          en.target.style.transitionDelay = d + 's';
          en.target.classList.add('seen');
          ro.unobserve(en.target);
        });
      }, { rootMargin: '0px 0px -9% 0px', threshold: 0.06 });
      rev.forEach(function (el) { ro.observe(el); });
    }
  }

  /* ---------- photo lightbox ---------------------------------------------- */
  var lb = document.querySelector('.lb:not(.vlb)');
  var tiles = Array.prototype.slice.call(document.querySelectorAll('.tile'));
  if (lb && tiles.length) {
    var lbImg = lb.querySelector('img');
    var lbTitle = lb.querySelector('.lb__cap b');
    var lbNote = lb.querySelector('.lb__cap span');
    var lbCount = lb.querySelector('.lb__count');
    var idx = 0, opener = null;

    var show = function (i) {
      idx = (i + tiles.length) % tiles.length;
      var t = tiles[idx];
      lbImg.src = t.getAttribute('data-full');
      lbImg.alt = t.getAttribute('data-alt') || t.getAttribute('data-title') || '';
      lbTitle.textContent = t.getAttribute('data-title') || '';
      lbNote.textContent = t.getAttribute('data-note') || '';
      lbCount.textContent = (idx + 1) + ' / ' + tiles.length;
    };
    var open = function (i, from) {
      opener = from; show(i);
      lb.classList.add('open');
      requestAnimationFrame(function () { lb.classList.add('shown'); });
      document.body.style.overflow = 'hidden';
      lb.querySelector('.lb__close').focus();
    };
    var close = function () {
      lb.classList.remove('shown');
      setTimeout(function () { lb.classList.remove('open'); lbImg.removeAttribute('src'); }, 300);
      document.body.style.overflow = '';
      if (opener) opener.focus();
    };
    tiles.forEach(function (t, i) { t.addEventListener('click', function () { open(i, t); }); });
    lb.querySelector('.lb__close').addEventListener('click', close);
    lb.querySelector('.lb__prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb__next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb__stage')) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- films: autoplay muted in view, one sound at a time ---------- */
  var films = Array.prototype.slice.call(document.querySelectorAll('.film'));
  if (films.length) {
    films.forEach(function (f) {
      var v = f.querySelector('video');
      var btn = f.querySelector('.snd');
      if (!v) return;
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (ents) {
          ents.forEach(function (en) {
            if (en.isIntersecting) {
              var p = v.play();
              if (p && p.catch) p.catch(function () {});
              f.classList.add('playing');
            } else {
              v.pause();
              if (!v.muted) { v.muted = true; setIcon(btn, true); }
            }
          });
        }, { threshold: 0.4 });
        io.observe(f);
      }
      if (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var turningOn = v.muted;
          films.forEach(function (o) {
            var ov = o.querySelector('video');
            if (ov && ov !== v) { ov.muted = true; setIcon(o.querySelector('.snd'), true); }
          });
          v.muted = !turningOn;
          setIcon(btn, v.muted);
          if (turningOn) { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); }
        });
      }
    });
  }
  function setIcon(btn, muted) {
    if (!btn) return;
    btn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    btn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    btn.querySelector('use').setAttribute('href', muted ? '#i-mute' : '#i-sound');
  }

  /* ---------- film lightbox (tap a film for the full-size player) --------- */
  var vlb = document.querySelector('.vlb');
  if (vlb && films.length) {
    var vv = vlb.querySelector('video');
    var vsrc = vlb.querySelector('source');
    var vTitle = vlb.querySelector('.lb__cap b');
    var vNote = vlb.querySelector('.lb__cap span');
    var vCount = vlb.querySelector('.lb__count');
    var vIdx = 0;

    var vShow = function (i) {
      vIdx = (i + films.length) % films.length;
      var f = films[vIdx];
      vsrc.src = f.getAttribute('data-src');
      vv.setAttribute('poster', f.getAttribute('data-poster') || '');
      vv.load();
      vv.muted = false;
      var p = vv.play(); if (p && p.catch) p.catch(function () { vv.muted = true; vv.play(); });
      vTitle.textContent = f.getAttribute('data-title') || '';
      vNote.textContent = f.getAttribute('data-note') || '';
      vCount.textContent = (vIdx + 1) + ' / ' + films.length;
    };
    var vOpen = function (i) {
      films.forEach(function (o) { var ov = o.querySelector('video'); if (ov) { ov.pause(); ov.muted = true; setIcon(o.querySelector('.snd'), true); } });
      vShow(i);
      vlb.classList.add('open');
      requestAnimationFrame(function () { vlb.classList.add('shown'); });
      document.body.style.overflow = 'hidden';
      vlb.querySelector('.lb__close').focus();
    };
    var vClose = function () {
      vv.pause();
      vlb.classList.remove('shown');
      setTimeout(function () { vlb.classList.remove('open'); vsrc.removeAttribute('src'); vv.load(); }, 300);
      document.body.style.overflow = '';
    };
    films.forEach(function (f, i) {
      f.addEventListener('click', function () { vOpen(i); });
      f.setAttribute('tabindex', '0');
      f.setAttribute('role', 'button');
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vOpen(i); } });
    });
    vlb.querySelector('.lb__close').addEventListener('click', vClose);
    vlb.querySelector('.lb__prev').addEventListener('click', function () { vShow(vIdx - 1); });
    vlb.querySelector('.lb__next').addEventListener('click', function () { vShow(vIdx + 1); });
    vlb.addEventListener('click', function (e) { if (e.target === vlb || e.target.classList.contains('lb__stage')) vClose(); });
    document.addEventListener('keydown', function (e) {
      if (!vlb.classList.contains('open')) return;
      if (e.key === 'Escape') vClose();
      else if (e.key === 'ArrowLeft') vShow(vIdx - 1);
      else if (e.key === 'ArrowRight') vShow(vIdx + 1);
    });
  }

  /* ---------- booking wizard → pre-filled WhatsApp ------------------------ */
  var book = document.getElementById('bookform');
  if (book) {
    var WA = book.getAttribute('data-wa');
    var steps = Array.prototype.slice.call(book.querySelectorAll('.step'));
    var bars = Array.prototype.slice.call(book.querySelectorAll('.book__bar i'));
    var cur = 0;
    // each step carries its own error line — a single shared one would print
    // the message on a panel the visitor can no longer see
    var errOf = function () { return steps[cur].querySelector('.book__err'); };
    var clearErr = function () { steps.forEach(function (s) { var e = s.querySelector('.book__err'); if (e) e.classList.remove('on'); }); };
    var pick = { occasion: '', tiers: '' };

    var goto = function (n) {
      steps[cur].classList.remove('on');
      cur = Math.max(0, Math.min(steps.length - 1, n));
      steps[cur].classList.add('on');
      bars.forEach(function (b, i) { b.classList.toggle('on', i <= cur); });
      book.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      clearErr();
    };
    var fail = function (msg) { var e = errOf(); if (e) { e.textContent = msg; e.classList.add('on'); } };

    book.querySelectorAll('.opt').forEach(function (o) {
      o.addEventListener('click', function () {
        var group = o.getAttribute('data-group');
        book.querySelectorAll('.opt[data-group="' + group + '"]').forEach(function (s) { s.classList.remove('sel'); });
        o.classList.add('sel');
        pick[group] = o.getAttribute('data-val');
        clearErr();
      });
    });
    book.querySelectorAll('[data-next]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (cur === 0 && !pick.occasion) return fail('Pick what the cake is for, then we can continue.');
        if (cur === 1 && !pick.tiers) return fail('Choose a size — an estimate is fine, it can change later.');
        goto(cur + 1);
      });
    });
    book.querySelectorAll('[data-back]').forEach(function (b) {
      b.addEventListener('click', function () { goto(cur - 1); });
    });

    var send = book.querySelector('[data-send]');
    if (send) send.addEventListener('click', function () {
      var name = (document.getElementById('f-name').value || '').trim();
      var phone = (document.getElementById('f-phone').value || '').trim();
      var date = (document.getElementById('f-date').value || '').trim();
      var venue = (document.getElementById('f-venue').value || '').trim();
      var notes = (document.getElementById('f-notes').value || '').trim();
      if (!name) return fail('Add your name so Jane knows who she is replying to.');
      if (!phone) return fail('Add a phone number she can reach you on.');

      var L = [];
      L.push('Hi Sweet ‘n’ Tasty Temptations — I would like to enquire about a cake.');
      L.push('');
      L.push('Occasion: ' + pick.occasion);
      L.push('Size: ' + pick.tiers);
      if (date) L.push('Date needed: ' + date);
      if (venue) L.push('Venue / delivery: ' + venue);
      L.push('Name: ' + name);
      L.push('Phone: ' + phone);
      if (notes) { L.push(''); L.push('Details: ' + notes); }
      L.push('');
      L.push('(Sent from your website)');
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n')), '_blank', 'noopener');
    });
  }

  /* ---------- year stamp --------------------------------------------------- */
  var y = document.querySelectorAll('[data-year]');
  y.forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

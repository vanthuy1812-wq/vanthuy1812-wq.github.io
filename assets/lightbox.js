/* ============================================================
   XEM DASHBOARD TOÀN MÀN HÌNH (Lightbox)
   - Bấm ảnh có thuộc tính data-lightbox để mở.
   - Chuyển Dashboard: nút ‹ ›, phím ← →, hoặc vuốt trái/phải trên điện thoại.
   - Đóng: nút ×, phím Esc, hoặc bấm vùng tối quanh ảnh.
   Không có JavaScript thì link vẫn mở ảnh lớn trong tab mới như cũ.
   ============================================================ */
(function () {
  'use strict';

  function init() {
    var links = [].slice.call(document.querySelectorAll('a[data-lightbox]'));
    if (!links.length) return;

    var items = links.map(function (a) {
      var fig = a.closest('figure');
      var cap = fig && fig.querySelector('figcaption strong');
      var img = a.querySelector('img');
      return {
        src: a.getAttribute('href'),
        alt: img ? img.getAttribute('alt') : '',
        title: cap ? cap.textContent.replace(/\.\s*$/, '').trim() : ''
      };
    });

    var box, imgEl, titleEl, countEl, rawEl, idx = 0, lastFocus = null, oldOverflow = '';

    function build() {
      box = document.createElement('div');
      box.className = 'lb';
      box.hidden = true;
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Xem Dashboard toàn màn hình');
      box.innerHTML =
        '<div class="lb-bar">' +
          '<span class="lb-title"></span>' +
          '<span class="lb-count" aria-live="polite"></span>' +
          '<a class="lb-raw" target="_blank" rel="noopener">Mở ảnh gốc</a>' +
          '<button type="button" class="lb-close" aria-label="Đóng">×</button>' +
        '</div>' +
        '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
        '<button type="button" class="lb-nav lb-prev" aria-label="Dashboard trước">‹</button>' +
        '<button type="button" class="lb-nav lb-next" aria-label="Dashboard sau">›</button>';
      document.body.appendChild(box);
      imgEl = box.querySelector('.lb-img');
      titleEl = box.querySelector('.lb-title');
      countEl = box.querySelector('.lb-count');
      rawEl = box.querySelector('.lb-raw');

      box.querySelector('.lb-close').addEventListener('click', close);
      box.querySelector('.lb-prev').addEventListener('click', function () { go(-1); });
      box.querySelector('.lb-next').addEventListener('click', function () { go(1); });
      box.querySelector('.lb-stage').addEventListener('click', function (e) {
        if (e.target === e.currentTarget) close();
      });

      // Vuốt trái/phải (bỏ qua khi đang chụm hai ngón để phóng to)
      var sx = 0, sy = 0, multi = false;
      box.addEventListener('touchstart', function (e) {
        multi = e.touches.length > 1;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      }, { passive: true });
      box.addEventListener('touchmove', function (e) { if (e.touches.length > 1) multi = true; }, { passive: true });
      box.addEventListener('touchend', function (e) {
        if (multi || (window.visualViewport && window.visualViewport.scale > 1.05)) return;
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
      });

      document.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        else if (e.key === 'Tab') { // giữ tiêu điểm bên trong Lightbox
          var f = [].slice.call(box.querySelectorAll('a[href], button'));
          var i = f.indexOf(document.activeElement);
          e.preventDefault();
          f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
      });
    }

    function show(i) {
      idx = (i + items.length) % items.length;
      var it = items[idx];
      imgEl.src = it.src;
      imgEl.alt = it.alt;
      titleEl.textContent = it.title;
      countEl.textContent = (idx + 1) + ' / ' + items.length;
      rawEl.href = it.src;
      [idx - 1, idx + 1].forEach(function (j) { // tải trước ảnh kế bên
        var n = items[(j + items.length) % items.length];
        if (n) { var p = new Image(); p.src = n.src; }
      });
    }

    function go(step) {
      show(idx + step);
      var m = /dashboard-(\d+)-lon\./.exec(items[idx].src);
      if (window.vtTrack) {
        window.vtTrack('view_dashboard', {
          dashboard_id: m ? 'dashboard-' + m[1] : 'dashboard',
          dashboard_name: items[idx].title.replace(/^\s*\d+\s*·\s*/, ''),
          link_location: 'lightbox'
        });
      }
    }

    function open(i) {
      if (!box) build();
      lastFocus = document.activeElement;
      oldOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      box.hidden = false;
      show(i);
      box.querySelector('.lb-close').focus();
    }

    function close() {
      box.hidden = true;
      imgEl.removeAttribute('src');
      document.documentElement.style.overflow = oldOverflow;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // mở tab mới như cũ
        e.preventDefault();
        open(i);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

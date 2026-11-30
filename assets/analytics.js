/* ============================================================
   THỐNG KÊ TRUY CẬP PORTFOLIO: Google Analytics 4 + Microsoft Clarity
   - Chỉ tải công cụ khi khách bấm "Đồng ý" (trước đó không gửi gì).
   - Không gửi tên, email, số điện thoại hay nội dung nhập liệu.
   - Lọc lượt xem của chính chủ: mở trang với ?notrack=1 một lần trên mỗi
     trình duyệt/điện thoại (bật lại bằng ?notrack=0).
   Cùng một file cho cả hai Portfolio; trang nào thuộc Portfolio nào
   do thuộc tính data-portfolio trên thẻ <script> quyết định.
   ============================================================ */
(function () {
  'use strict';

  // ---- ĐIỀN MÃ Ở ĐÂY (để trống = tắt hoàn toàn, không hiện gì) ----
  var GA4_ID = '';      // Google Analytics 4, dạng 'G-XXXXXXXXXX'
  var CLARITY_ID = '';  // Microsoft Clarity, dạng 'abcd1234ef'
  // -------------------------------------------------------------------

  var CONSENT_KEY = 'vt_analytics_consent'; // 'granted' | 'denied'
  var INTERNAL_KEY = 'vt_internal';         // '1' = trình duyệt của chính chủ
  var me = document.currentScript;
  var SITE = (me && me.getAttribute('data-portfolio')) || 'khong-ro';
  var PRIVACY_URL = 'quyen-rieng-tu.html';

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  // Che thông tin liên hệ trong bản ghi Clarity (ô nhập liệu đã được Clarity che mặc định).
  function maskSensitive() {
    var els = document.querySelectorAll('a[href^="mailto:"], a[href^="tel:"], .contact, .cv-contact, [data-sensitive]');
    for (var i = 0; i < els.length; i++) els[i].setAttribute('data-clarity-mask', 'True');
  }

  // ---- Lọc traffic nội bộ: ?notrack=1 / ?notrack=0 ----
  (function handleNotrack() {
    var m = /[?&]notrack=([01])/.exec(location.search);
    if (!m) return;
    put(INTERNAL_KEY, m[1] === '1' ? '1' : null);
    try {
      var u = new URL(location.href);
      u.searchParams.delete('notrack');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  })();

  var configured = !!(GA4_ID || CLARITY_ID);
  var internal = get(INTERNAL_KEY) === '1';
  var gpc = navigator.globalPrivacyControl === true;
  var started = false;
  var queue = [];

  // ---- Gửi sự kiện ----
  function track(name, params) {
    var p = { portfolio: SITE };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) p[k] = params[k];
    if (started) {
      if (GA4_ID && window.gtag) window.gtag('event', name, p);
      if (CLARITY_ID && window.clarity) window.clarity('event', name);
    } else if (get(CONSENT_KEY) !== 'denied' && queue.length < 50) {
      queue.push([name, p]); // chờ khách đồng ý; từ chối thì bỏ
    }
  }

  window.vtTrack = track; // cho lightbox.js ghi nhận khi chuyển Dashboard

  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }

  function start() {
    if (started || !configured || internal) return;
    started = true;
    if (GA4_ID) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', {
        ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
        analytics_storage: 'granted'
      });
      window.gtag('js', new Date());
      window.gtag('config', GA4_ID, {
        content_group: SITE,          // phân biệt hai Portfolio (Nhóm nội dung)
        portfolio: SITE,
        allow_google_signals: false,  // không ghép dữ liệu tài khoản Google
        allow_ad_personalization_signals: false,
        cookie_expires: 60 * 60 * 24 * 180 // cookie _ga tối đa 6 tháng
      });
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID));
    }
    if (CLARITY_ID) {
      maskSensitive();
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      window.clarity('set', 'portfolio', SITE);
      loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_ID));
    }
    var q = queue; queue = [];
    for (var i = 0; i < q.length; i++) track(q[i][0], q[i][1]);
  }

  function clearCookies() {
    var host = location.hostname;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_clck|_clsk|CLID|ANONCHK|MR|MUID|SM)/.test(n)) return;
      ['', ';domain=' + host, ';domain=.' + host].forEach(function (d) {
        document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + d;
      });
    });
  }

  // ---- Thông báo đồng ý ----
  var CSS = '' +
    '.vt-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:1000;max-width:680px;margin:0 auto;' +
    'background:#fff;border:1px solid var(--line,#e5e7eb);border-top:3px solid var(--navy,#1e3a5f);border-radius:8px;' +
    'box-shadow:0 8px 24px rgba(15,23,42,.18);padding:16px;font-size:14px;line-height:1.55;color:var(--text,#1f2937)}' +
    '.vt-consent p{margin:0 0 12px}' +
    '.vt-consent .vt-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.vt-consent button{font:inherit;font-weight:600;cursor:pointer;padding:8px 18px;border-radius:6px;' +
    'border:1px solid var(--navy,#1e3a5f);background:var(--navy,#1e3a5f);color:#fff}' +
    '.vt-consent button.vt-no{background:#fff;color:var(--navy,#1e3a5f)}' +
    '.vt-consent a{color:var(--navy,#1e3a5f)}' +
    '.vt-privacy-links{margin-top:6px;font-size:13px}' +
    '.vt-privacy-links button{font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;' +
    'text-underline-offset:3px;cursor:pointer}' +
    '@media print{.vt-consent,.vt-privacy-links{display:none!important}}';

  var banner = null;
  function closeBanner() { if (banner) { banner.remove(); banner = null; } }
  function openBanner() {
    if (banner || !configured) return;
    banner = document.createElement('div');
    banner.className = 'vt-consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Đồng ý thống kê truy cập');
    var state = get(CONSENT_KEY);
    var now = state === 'granted' ? ' Hiện bạn <strong>đang đồng ý</strong>.' :
              state === 'denied' ? ' Hiện bạn <strong>đang từ chối</strong>.' : '';
    banner.innerHTML =
      '<p>Trang này dùng Google Analytics và Microsoft Clarity để thống kê ẩn danh lượt xem, ' +
      'nguồn truy cập và các mục được quan tâm. Không thu thập tên, email hay thông tin nhận dạng của bạn. ' +
      'Công cụ chỉ chạy khi bạn đồng ý.' + now + '</p>' +
      '<div class="vt-row"><button type="button" class="vt-yes">Đồng ý</button>' +
      '<button type="button" class="vt-no">Từ chối</button>' +
      '<a href="' + PRIVACY_URL + '">Chính sách quyền riêng tư</a></div>';
    banner.querySelector('.vt-yes').addEventListener('click', function () {
      put(CONSENT_KEY, 'granted'); closeBanner(); start();
    });
    banner.querySelector('.vt-no').addEventListener('click', function () {
      var was = get(CONSENT_KEY);
      put(CONSENT_KEY, 'denied'); queue = []; closeBanner();
      if (was === 'granted' || started) { clearCookies(); location.reload(); }
    });
    document.body.appendChild(banner);
  }

  function addFooterLinks() {
    var f = document.querySelector('.footer');
    if (!f) return;
    var p = document.createElement('p');
    p.className = 'vt-privacy-links';
    p.innerHTML = '<a href="' + PRIVACY_URL + '">Quyền riêng tư</a> · ' +
      (internal ? 'Đã tắt thống kê trên trình duyệt này (chính chủ)'
                : '<button type="button" data-vt-consent-open>Cài đặt thống kê</button>');
    f.appendChild(p);
  }

  // ---- Bắt sự kiện bấm ----
  function where(el) {
    if (el.closest('.vt-consent')) return 'consent';
    if (el.closest('.hero') || el.closest('.cv-actions') || el.closest('header')) return 'dau-trang';
    var art = el.closest('.project');
    if (art) return art.id || 'case-study';
    if (el.closest('.footer')) return 'chan-trang';
    return document.body.classList.contains('cv') ? 'trang-cv' : 'noi-dung';
  }

  function onClick(e) {
    var t = e.target;
    if (t.closest && t.closest('[data-vt-consent-open]')) { e.preventDefault(); openBanner(); return; }
    var a = t.closest && t.closest('a[href]');
    if (!a || a.closest('.lb')) return; // link trong Lightbox: lightbox.js tự ghi nhận
    var href = a.getAttribute('href');
    var dl = a.hasAttribute('download');
    var loc = where(a);
    var m;
    if (/(^|\/)files\/cv\.pdf$/.test(href)) {
      track(dl ? 'download_cv' : 'view_cv', dl ? { link_location: loc } : { link_location: loc, cv_format: 'pdf' });
    } else if (/(^|\/)files\/case-study\.pdf$/.test(href)) {
      track(dl ? 'download_case_study' : 'view_case_study', { link_location: loc });
    } else if ((m = /dashboard-(\d+)-lon\.webp$/.exec(href))) {
      var cap = a.closest('figure') && a.closest('figure').querySelector('figcaption strong');
      track('view_dashboard', {
        dashboard_id: 'dashboard-' + m[1],
        dashboard_name: cap ? cap.textContent.replace(/^\s*\d+\s*·\s*/, '').replace(/\.\s*$/, '').trim() : '',
        link_location: loc
      });
    } else if (/^mailto:/i.test(href)) {
      track('contact_email_click', { link_location: loc }); // không gửi địa chỉ email
    } else if (/(^|\/)cv\.html$/.test(href)) {
      track('open_cv_online', { link_location: loc });
    }
  }

  // ---- Lượt xem từng dự án (một lần mỗi lần tải trang) ----
  function watchProjects() {
    if (!('IntersectionObserver' in window)) return;
    var arts = document.querySelectorAll('article.project');
    if (!arts.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var need = Math.min(en.boundingClientRect.height, window.innerHeight) * 0.5;
        if (en.intersectionRect.height < need) return;
        io.unobserve(en.target);
        var h = en.target.querySelector('h3');
        track('view_project', {
          project_id: en.target.id || 'case-study',
          project_name: h ? h.textContent.trim() : ''
        });
      });
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    for (var i = 0; i < arts.length; i++) io.observe(arts[i]);
  }

  function init() {
    if (!configured) return; // chưa có mã đo: không hiện gì, không gửi gì
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    maskSensitive();
    addFooterLinks();
    document.addEventListener('click', onClick, true);
    if (internal) return; // chính chủ: không tải công cụ, không hiện thông báo

    var c = get(CONSENT_KEY);
    if (c === 'granted') start();
    else if (c === null && !gpc) openBanner();

    if (document.body.classList.contains('cv')) track('view_cv', { link_location: 'trang-cv', cv_format: 'online' });
    watchProjects();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* 커리어 나침반 도구함 - 공통 스크립트
   계산기 페이지 스크립트보다 먼저 실행되도록 <head>에서 불러옵니다.
   DOM이 필요한 초기화는 DOMContentLoaded 이후에 실행합니다. */
(function () {
  'use strict';

  // 숫자/금액 포맷 (즉시 사용 가능해야 함)
  function num(v) {
    if (!isFinite(v)) return '0';
    return Math.round(v).toLocaleString('ko-KR');
  }
  function won(v) {
    return num(v) + '원';
  }
  function manwon(v) {
    return num(v / 10000) + '만 원';
  }
  function pct(v, d) {
    return (v * 100).toFixed(d === undefined ? 2 : d) + '%';
  }

  window.CT = window.CT || {};
  window.CT.fmt = { num: num, won: won, manwon: manwon, pct: pct };

  // 입력값 안전 파싱
  window.CT.parseNum = function (el, fallback) {
    if (!el) return fallback || 0;
    var raw = String(el.value || '').replace(/[^0-9.\-]/g, '');
    var n = parseFloat(raw);
    return isFinite(n) ? n : (fallback || 0);
  };

  // 오류 메시지 표시
  window.CT.showErr = function (el, msg) {
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.classList.add('show');
    } else {
      el.textContent = '';
      el.classList.remove('show');
    }
  };

  // DOM 초기화
  function init() {
    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('siteNav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target && e.target.tagName === 'A') {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    var yr = document.getElementById('year');
    if (yr) yr.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

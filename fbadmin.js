// 세무ONE 의견함 — PC(요청대응/세무ONE_의견함.html, 열쇠는 의견함열쇠.js)와 휴대폰(https://mkenc3-ctrl.github.io/semuone-fb/, 열쇠는 QR로 받아 그 휴대폰에만)이 함께 씀
// 의견 목록·답·상태 저장 + (휴대폰) 앱을 닫아도 오는 알림 켜기 + (PC) 휴대폰으로 열쇠 옮기는 QR
(function () {
  'use strict';
  var U = 'https://kejugenyruuebbgemchj.supabase.co', P = 'sb_publishable_y16cMdr31ZVojGOVPP0QQQ_Hp5yU9Vg';
  var PHONE = 'https://mkenc3-ctrl.github.io/semuone-fb/';
  var STS = ['새', '확인', '처리 중', '끝'], rows = [], filt = '안 끝난 것', known = null, editing = false;
  var IS_PC = !!window.FBKEY;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function when(s) { var d = new Date(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  // 열쇠: PC는 파일, 휴대폰은 QR로 연 주소(#k=…)를 읽어 이 휴대폰에만 두고 주소창에서 지움
  var KEY = window.FBKEY || '';
  if (!KEY) {
    var m = /[#&]k=([0-9a-f]{64})/.exec(location.hash);
    if (m) { localStorage.setItem('semu_fbadmin_k', m[1]); history.replaceState(null, '', location.pathname); }
    KEY = localStorage.getItem('semu_fbadmin_k') || '';
  }

  function rpc(fn, b) {
    return fetch(U + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: P, 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
      .then(function (r) { return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) throw new Error((j && j.message) || '읽지 못했습니다'); return j; }); });
  }
  function beep() {
    if (!$('snd') || !$('snd').checked) return;
    try { var a = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25].forEach(function (t) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.18); }); } catch (e) { }
  }

  function load() {
    if (!KEY) { $('err').innerHTML = IS_PC ? '의견함열쇠.js 파일이 이 폴더에 없습니다.' : '이 휴대폰에는 아직 의견함 열쇠가 없습니다. 사무실 PC 바탕화면 「세무ONE 의견함」의 <b>「휴대폰에 알림 켜기」</b>에 나오는 QR을 휴대폰 카메라로 찍어 열어 주세요.'; $('state').textContent = '열쇠 없음'; return; }
    rpc('fb_admin_list', { p_key: KEY }).then(function (r) {
      $('err').textContent = '';
      var ids = r.map(function (x) { return x.id; });
      if (known) {
        var fresh = r.filter(function (x) { return known.indexOf(x.id) < 0; });
        if (fresh.length) { $('alert').style.display = 'block'; $('alert').textContent = '새 의견 ' + fresh.length + '건이 왔습니다 — ' + when(fresh[0].at); beep(); }
      }
      known = ids; rows = r;
      var n = r.filter(function (x) { return x.st === '새'; }).length;
      document.title = (n ? '(' + n + ') ' : '') + '세무ONE 의견함';
      $('state').textContent = '전체 ' + r.length + '건 · 새 의견 ' + n + '건 · ' + when(new Date()) + ' 확인';
      if (!editing) draw();
    }, function (e) {
      if (/열쇠/.test(e.message) && !IS_PC) { localStorage.removeItem('semu_fbadmin_k'); KEY = ''; }
      $('err').textContent = '불러오지 못했습니다: ' + e.message + (/열쇠/.test(e.message) ? '' : ' (인터넷 연결을 확인해 주세요. 1분 뒤 다시 해 봅니다)');
    });
  }
  function draw() {
    var F = ['안 끝난 것', '새', '확인', '처리 중', '끝', '모두'];
    $('filt').innerHTML = F.map(function (f) {
      var c = rows.filter(function (x) { return f === '모두' || (f === '안 끝난 것' ? x.st !== '끝' : x.st === f); }).length;
      return '<button data-f="' + f + '" class="' + (f === filt ? 'on' : '') + '">' + f + ' ' + c + '</button>';
    }).join('');
    var L = rows.filter(function (x) { return filt === '모두' || (filt === '안 끝난 것' ? x.st !== '끝' : x.st === filt); });
    $('list').innerHTML = L.length ? L.map(function (x) {
      return '<div class="card st-' + esc(x.st.split(' ')[0]) + '" data-id="' + x.id + '">' +
        '<div><span class="tag st">' + esc(x.st) + '</span><span class="tag">' + esc(x.cat || '') + '</span><span class="muted">#' + x.id + ' · ' + when(x.at) + ' · ' + esc(x.who || '이름 안 적음') + ' · 보낸 기기 ' + esc(x.sender) + '</span></div>' +
        (x.place ? '<div class="muted">화면: ' + esc(x.place) + '</div>' : '') +
        '<div class="body">' + esc(x.body) + '</div>' +
        '<textarea aria-label="답" placeholder="답 (보낸 분 화면에 보입니다)">' + esc(x.reply || '') + '</textarea>' +
        '<div class="row"><select aria-label="처리 상태">' + STS.map(function (s) { return '<option' + (s === x.st ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
        '<button class="pri" data-save="' + x.id + '">저장</button>' + (x.replied_at ? '<span class="muted">답한 때 ' + when(x.replied_at) + '</span>' : '') + '</div></div>';
    }).join('') : '<p class="muted">여기에 해당하는 의견이 없습니다.</p>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target, f = t.getAttribute && t.getAttribute('data-f');
    if (f) { filt = f; editing = false; draw(); return; }
    var id = t.getAttribute && t.getAttribute('data-save');
    if (id) {
      var card = t.closest('.card');
      t.disabled = true; t.textContent = '저장 중…';
      rpc('fb_admin_set', { p_key: KEY, p_id: +id, p_reply: card.querySelector('textarea').value, p_st: card.querySelector('select').value })
        .then(function () { editing = false; $('alert').style.display = 'none'; load(); }, function (er) { t.disabled = false; t.textContent = '저장'; alert('저장하지 못했습니다: ' + er.message); });
    }
  });
  document.addEventListener('input', function () { editing = true; });

  // ===== PC: 휴대폰으로 열쇠 옮기기(QR) =====
  function pcPhone() {
    var box = $('phone'); if (!box) return;
    rpc('fb_push_count', { p_key: KEY }).then(function (n) { $('devN').textContent = '알림 켠 휴대폰 ' + n + '대'; }, function () { });
    $('qrBtn').onclick = function () {
      var q = $('qr');
      if (!q.hidden) { q.hidden = true; q.innerHTML = ''; this.textContent = '휴대폰에 알림 켜기 (QR 보기)'; return; }
      if (!window.qrcode) { alert('QR 그림 도구(vendor/qrcode/qrcode.js)를 찾지 못했습니다.'); return; }
      var qr = qrcode(0, 'M'); qr.addData(PHONE + '#k=' + KEY); qr.make();
      q.innerHTML = '<div style="background:#fff;display:inline-block;padding:6px">' + qr.createSvgTag({ cellSize: 6, margin: 4 }) + '</div>' +
        '<ol><li>사장님 휴대폰 카메라로 이 QR을 찍어 나오는 주소를 엽니다(크롬·사파리).</li>' +
        '<li>열린 화면에서 <b>「휴대폰 바탕화면에 설치」</b> → 바탕화면에 생긴 「의견함」을 엽니다. <span class="muted">아이폰은 바탕화면에 설치한 앱에서만 알림이 됩니다.</span></li>' +
        '<li>그 앱에서 <b>「이 휴대폰에 알림 켜기」</b> → 「허용」을 누릅니다.</li></ol>' +
        '<p class="warn">이 QR은 의견함 열쇠입니다. 사장님 휴대폰으로만 찍고, 사진으로 남기거나 다른 사람에게 보내지 마세요. 다 하면 「QR 닫기」.</p>';
      q.hidden = false; this.textContent = 'QR 닫기';
    };
  }

  // ===== 휴대폰: 바탕화면 설치·알림 켜기 =====
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  function b64u(s) { var p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  function phoneSetup() {
    var box = $('phone'); if (!box) return;
    var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var STAND = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('fb-sw.js').catch(function () { });
    function st(t) { $('pushSt').textContent = t; }
    function refresh() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) { st(IOS && !STAND ? '아이폰은 먼저 바탕화면에 설치한 뒤, 그 앱에서 알림을 켤 수 있습니다.' : '이 브라우저는 휴대폰 알림을 지원하지 않습니다. 크롬(안드로이드)이나 사파리(아이폰, 바탕화면 설치 뒤)로 열어 주세요.'); return; }
      navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) {
        st(s ? '이 휴대폰에 알림이 켜져 있습니다. 앱을 닫아도 새 의견이 오면 알림이 옵니다.' : '아직 알림이 꺼져 있습니다.');
        $('pushOn').hidden = !!s; $('pushOff').hidden = !s;
      });
    }
    $('instBtn').hidden = STAND;
    $('instBtn').onclick = function () {
      if (deferred) { deferred.prompt(); deferred = null; return; }
      $('instHelp').hidden = false;
      $('instHelp').innerHTML = IOS ? '사파리 아래 <b>공유 단추</b>(네모에 위 화살표) → <b>「홈 화면에 추가」</b> → 「추가」. 바탕화면의 「의견함」을 열어 알림을 켜세요.' : '인터넷 앱 메뉴(점 세 개) → <b>「앱 설치」</b> 또는 <b>「홈 화면에 추가」</b>.';
    };
    $('pushOn').onclick = function () {
      if (!KEY) { alert('먼저 PC 의견함의 QR로 이 화면을 열어 주세요.'); return; }
      st('켜는 중…');
      Notification.requestPermission().then(function (p) {
        if (p !== 'granted') throw new Error('알림 허용이 필요합니다. 휴대폰 설정에서 이 앱의 알림을 허용해 주세요.');
        return fetch(U + '/functions/v1/fb-push', { headers: { apikey: P } }).then(function (r) { return r.json(); });
      }).then(function (j) {
        if (!j || !j.pub) throw new Error('알림 열쇠를 받지 못했습니다');
        return navigator.serviceWorker.ready.then(function (r) { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(j.pub) }); });
      }).then(function (s) {
        return rpc('fb_push_save', { p_key: KEY, p_sub: s.toJSON(), p_ua: navigator.userAgent });
      }).then(function () { refresh(); }, function (e) { st('켜지 못했습니다: ' + e.message); });
    };
    $('pushOff').onclick = function () {
      navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) {
        if (!s) return; var ep = s.endpoint; return s.unsubscribe().then(function () { return rpc('fb_push_remove', { p_key: KEY, p_endpoint: ep }); });
      }).then(refresh, function (e) { st('끄지 못했습니다: ' + e.message); });
    };
    refresh();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if ($('reload')) $('reload').onclick = function () { editing = false; load(); };
    if (IS_PC) pcPhone(); else phoneSetup();
    load(); setInterval(load, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  });
})();

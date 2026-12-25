(function () {
  'use strict';

  var PLAN = window.PLAN || [];
  var STORE = 'plan-ticks-v1';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var TOTAL = PLAN.reduce(function (n, d) { return n + d.tasks.length; }, 0);
  var FIRST = PLAN[0], LAST = PLAN[PLAN.length - 1];
  var view = null; // null = follow today

  function ar(x) { return String(x).replace(/[0-9]/g, function (c) { return AR[+c]; }); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---- ticks ---- */
  function loadTicks() {
    try { var raw = localStorage.getItem(STORE); var o = raw ? JSON.parse(raw) : {}; return (o && typeof o === 'object') ? o : {}; }
    catch (e) { return {}; }
  }
  function saveTicks(t) {
    try { localStorage.setItem(STORE, JSON.stringify(t)); } catch (e) {}
  }
  var ticks = loadTicks();
  function isDone(id) { return !!ticks[id]; }
  function setDone(id, on) {
    if (on) { ticks[id] = new Date().toISOString(); } else { delete ticks[id]; }
    saveTicks(ticks);
  }

  /* ---- dates ---- */
  function todayISO() {
    var q = null;
    try { q = new URLSearchParams(location.search).get('d'); } catch (e) {}
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    var d = new Date();
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function resolve(iso) {
    for (var i = 0; i < PLAN.length; i++) if (PLAN[i].date === iso) return { day: PLAN[i], kind: 'today' };
    if (iso < FIRST.date) return { day: FIRST, kind: 'before' };
    if (iso > LAST.date) return { day: LAST, kind: 'after' };
    for (var j = 0; j < PLAN.length; j++) if (PLAN[j].date > iso) return { day: PLAN[j], kind: 'rest' };
    return { day: LAST, kind: 'after' };
  }
  function weekdayOf(iso) {
    var names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return names[d.getDay()];
  }

  /* ---- progress ---- */
  function doneCount() {
    var n = 0;
    for (var i = 0; i < PLAN.length; i++) for (var j = 0; j < PLAN[i].tasks.length; j++) if (isDone(PLAN[i].tasks[j].id)) n++;
    return n;
  }
  function dayDone(day) {
    var n = 0;
    for (var j = 0; j < day.tasks.length; j++) if (isDone(day.tasks[j].id)) n++;
    return n;
  }
  function daysText(n) {
    if (n === 0) return 'لسه ما خلّصتش يوم كامل';
    if (n === 1) return '١ يوم كامل';
    if (n === 2) return '٢ يوم كامل';
    return ar(n) + ' أيام كاملة';
  }
  function daysDone() {
    var n = 0;
    for (var i = 0; i < PLAN.length; i++) if (dayDone(PLAN[i]) === PLAN[i].tasks.length) n++;
    return n;
  }

  /* ---- render ---- */
  function noteFor(res, iso) {
    if (res.kind === 'before') return 'الخطة لسه ما بدأتش. دي مهام أول يوم، ' + FIRST.label + '.';
    if (res.kind === 'after') return 'خلصت الـ٧٢ يوم كلهم. آخر يوم كان ' + LAST.label + '.';
    if (res.kind === 'rest') return 'النهاردة ' + weekdayOf(iso) + '، يوم راحة. دي مهام ' + res.day.label + ' اللي جاي.';
    return '';
  }

  function taskHTML(t) {
    var done = isDone(t.id);
    var tag = t.track === 'sp' ? '<span class="tag sp">إسباني</span>' : '<span class="tag ds">تصميم</span>';
    var video = t.video
      ? '<a class="video" href="' + esc(t.video.href) + '" target="_blank" rel="noopener noreferrer">' +
        '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z"/></svg>' +
        '<span>شوف الفيديو</span><span class="len">· ' + esc(t.video.len) + '</span></a>'
      : '';
    return '<li class="task' + (done ? ' done' : '') + '" data-id="' + esc(t.id) + '">' +
      '<label><input type="checkbox" data-id="' + esc(t.id) + '"' + (done ? ' checked' : '') + '>' +
      '<span class="box"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5.2 5.2L20 6.6"/></svg></span>' +
      '<span class="body"><span class="t">' + tag + esc(t.title.replace(/^(إسباني|تصميم) · /, '')) + '</span>' +
      '<span class="d">' + esc(t.detail) + '</span></span></label>' + video + '</li>';
  }

  function daysListHTML(curN) {
    var out = '';
    for (var i = 0; i < PLAN.length; i++) {
      var d = PLAN[i], dn = dayDone(d);
      out += '<li' + (d.n === curN ? ' class="cur"' : '') + '><button data-goto="' + d.n + '">' +
        '<span class="n">اليوم ' + ar(d.n) + '</span>' +
        '<span class="dt">' + esc(d.label) + '</span>' +
        '<span class="c' + (dn ? '' : ' zero') + '">' + ar(dn) + '/' + ar(d.tasks.length) + '</span></button></li>';
    }
    return out;
  }

  var showAll = false;

  function render() {
    var iso = todayISO();
    var res = resolve(iso);
    var today = res.day;
    var day = view ? PLAN.filter(function (d) { return d.n === view; })[0] || today : today;
    var dn = dayDone(day), dt = day.tasks.length;
    var overall = doneCount();
    var pct = TOTAL ? Math.round(overall / TOTAL * 100) : 0;
    var dpct = dt ? Math.round(dn / dt * 100) : 0;
    var note = (view === null) ? noteFor(res, iso) : '';
    var isToday = day.n === today.n && res.kind === 'today';
    var idx = PLAN.indexOf(day);

    var html = '' +
      '<header class="top">' +
        '<div class="brand"><h1>خطتي</h1><span class="sub">إسباني وتصميم، يوم بيوم</span></div>' +
        '<div class="overall"><div class="line"><span>خلّصت <b>' + ar(overall) + '</b> من ' + ar(TOTAL) + ' مهمة</span><span><bdi>' + ar(pct) + '٪</bdi></span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="line" style="margin-top:6px"><span>' + daysText(daysDone()) + ' من ' + ar(PLAN.length) + '</span><span>آخر يوم ' + esc(LAST.label.replace(/^\S+ /, '')) + '</span></div></div>' +
      '</header>' +
      '<section class="day">' +
        '<div class="daytop"><span class="chip">اليوم ' + ar(day.n) + '</span><span class="chip grey">الأسبوع ' + ar(Math.ceil(day.n / 6)) + '</span>' +
        (isToday ? '<span class="chip grey">النهاردة</span>' : '') + '</div>' +
        '<h2>' + esc(day.label) + '</h2>' +
        (note ? '<p class="note">' + esc(note) + '</p>' : '') +
        '<div class="daybar"><div class="line"><span>' + (dn === dt ? 'خلصت مهام اليوم ده كلها' : (isToday ? 'مهام النهاردة' : 'مهام اليوم')) + '</span><span>' + ar(dn) + ' من ' + ar(dt) + '</span></div>' +
        '<div class="bar"><i style="width:' + dpct + '%"></i></div></div>' +
        '<ul class="tasks">' + day.tasks.map(taskHTML).join('') + '</ul>' +
      '</section>' +
      '<section class="all"><button class="alltoggle" id="alltoggle">' + (showAll ? 'اقفل كل الأيام' : 'شوف كل الأيام (' + ar(PLAN.length) + ')') + '</button>' +
        (showAll ? '<ul class="days">' + daysListHTML(day.n) + '</ul>' : '') + '</section>' +
      '<div class="foot">' + esc(FIRST.label) + ' لحد ' + esc(LAST.label) + '<br>السبت راحة ومش محسوب</div>' +
      '<nav class="nav"><div class="inner">' +
        '<button id="prev"' + (idx <= 0 ? ' disabled' : '') + '>اللي فات</button>' +
        '<button id="today" class="primary"' + (view === null ? ' disabled' : '') + '>النهاردة</button>' +
        '<button id="next"' + (idx >= PLAN.length - 1 ? ' disabled' : '') + '>اللي جاي</button>' +
      '</div></nav>';

    el('app').innerHTML = html;
  }

  /* ---- events ---- */
  document.addEventListener('change', function (e) {
    var input = e.target;
    if (!input || input.tagName !== 'INPUT' || input.type !== 'checkbox') return;
    var id = input.getAttribute('data-id');
    setDone(id, input.checked);
    var li = input.closest('.task');
    if (li) li.classList.toggle('done', input.checked);
    render();
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    var goto = t.closest('[data-goto]');
    if (goto) { view = +goto.getAttribute('data-goto'); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (t.closest('#alltoggle')) { showAll = !showAll; render(); return; }
    if (t.closest('#prev')) { var iso = todayISO(), cur = view || resolve(iso).day.n; var i = PLAN.map(function (d) { return d.n; }).indexOf(cur); if (i > 0) { view = PLAN[i - 1].n; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } return; }
    if (t.closest('#next')) { var iso2 = todayISO(), cur2 = view || resolve(iso2).day.n; var i2 = PLAN.map(function (d) { return d.n; }).indexOf(cur2); if (i2 < PLAN.length - 1) { view = PLAN[i2 + 1].n; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } return; }
    if (t.closest('#today')) { view = null; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  });

  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();

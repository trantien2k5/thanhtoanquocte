/* Màn hình Thống Kê, AI Chẩn Đoán Năng Lực 10 Chuyên Đề & Ôn Câu Sai */
(function (TTQT) {
  'use strict';

  TTQT.renderHistory = function () {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var mastery = TTQT.getMasterySummary();
    var diag = TTQT.getAIDiagnostics();

    var sumS = 0, bestS = 0;
    st.attempts.forEach(function (a) {
      sumS += a.score10;
      if (a.score10 > bestS) bestS = a.score10;
    });
    var avg = st.attempts.length ? (sumS / st.attempts.length).toFixed(2) : '—';
    var best = st.attempts.length ? bestS.toFixed(2) : '—';

    return (
      '<div class="container page-body">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px">' +
          '<div><h1 style="margin:0;font-size:22px;font-weight:800">AI Phân Tích Năng Lực & Lịch Sử</h1><p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted)">Trình độ ước lượng: <strong>' + esc(diag.levelLabel) + '</strong> • ' + esc(diag.focusHint) + '</p></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            (diag.weakestConcept ? '<button class="btn btn-soft btn-sm" data-start-concept="' + esc(diag.weakestConcept.name) + '">' + ICONS.zap + ' Luyện chủ đề yếu nhất</button>' : '') +
            (st.wrongIds.length ? '<button class="btn btn-primary btn-sm" data-action="quick-wrong">' + ICONS.alert + ' Ôn ' + st.wrongIds.length + ' câu hay sai</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="stats-strip">' +
          '<div class="card stat-card"><div class="stat-icon" style="background:var(--primary-soft);color:var(--primary)">' + ICONS.zap + '</div><div><div style="font-size:20px;font-weight:800" class="tabular-nums">' + diag.readinessPct + '%</div><div style="font-size:12.5px;color:var(--text-muted)">Độ sẵn sàng thi</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:var(--success-soft);color:var(--success)">' + ICONS.check + '</div><div><div style="font-size:20px;font-weight:800" class="tabular-nums">' + mastery.mastered + '/' + mastery.total + '</div><div style="font-size:12.5px;color:var(--text-muted)">Câu đã vững</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:var(--warning-soft);color:var(--warning)">' + ICONS.clock + '</div><div><div style="font-size:20px;font-weight:800" class="tabular-nums">' + diag.dueCount + ' / ' + st.wrongIds.length + '</div><div style="font-size:12.5px;color:var(--text-muted)">Sắp quên / Hay sai</div></div></div>' +
          '<div class="card stat-card"><div class="stat-icon" style="background:var(--indigo-soft);color:var(--indigo)">' + ICONS.award + '</div><div><div style="font-size:20px;font-weight:800" class="tabular-nums">' + avg + ' / ' + best + '</div><div style="font-size:12.5px;color:var(--text-muted)">Điểm TB / Cao nhất</div></div></div>' +
        '</div>' +
        '<div class="card" style="padding:20px;margin-bottom:20px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px">' +
            '<h3 style="margin:0;font-size:16px;font-weight:800">Bản đồ năng lực 10 Chuyên đề TTQT</h3>' +
            '<span style="font-size:12.5px;color:var(--text-muted)">Bấm vào chuyên đề để luyện tập trung</span>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px">' +
            diag.concepts.map(function (c) {
              var pct = c.acc !== null ? c.acc : 0;
              var col = c.acc === null ? 'var(--border-strong)' : pct >= 80 ? 'var(--success)' : pct >= 55 ? 'var(--primary)' : 'var(--danger)';
              return '<button class="card" data-start-concept="' + esc(c.name) + '" style="padding:12px 14px;text-align:left;background:var(--bg-subtle);border:1px solid var(--border);border-radius:12px;width:100%">' +
                '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:6px;gap:8px"><span>' + esc(c.name) + '</span><span class="tabular-nums" style="color:' + (c.acc !== null && c.acc < 60 ? 'var(--danger)' : 'var(--text-secondary)') + ';flex-shrink:0">' + (c.acc !== null ? c.acc + '% đúng' : 'Chưa làm') + ' (' + c.seen + '/' + c.total + ')</span></div>' +
                '<div class="progress-track"><div class="progress-fill" style="width:' + (c.acc !== null ? pct : Math.round(c.mastered / c.total * 100)) + '%;background:' + col + '"></div></div>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="card" style="padding:20px"><h3 style="margin:0 0 14px;font-size:16px;font-weight:800">Nhật ký bài làm (' + st.attempts.length + ')</h3>' +
          (st.attempts.length === 0 ? '<div style="text-align:center;padding:28px 12px;color:var(--text-muted);font-size:14px">Bạn chưa hoàn thành lượt luyện tập hoặc đề thi nào.</div>' :
            '<div style="display:flex;flex-direction:column;gap:10px">' + st.attempts.map(function (a, idx) {
              var bCls = a.score10 >= 8 ? 'badge-green' : a.score10 >= 5 ? 'badge-blue' : 'badge-red';
              return '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;border-radius:12px;border:1px solid var(--border);background:var(--bg-subtle)">' +
                '<div><div style="font-weight:800;font-size:15px">' + esc(a.examTitle) + '</div><div style="font-size:12.5px;color:var(--text-muted);display:flex;gap:12px;flex-wrap:wrap;margin-top:3px"><span>' + new Date(a.submittedAt).toLocaleString('vi-VN') + '</span><span>Đúng ' + a.correctCount + '/' + a.totalCount + '</span><span>' + TTQT.fmtTime(a.secondsElapsed) + '</span></div></div>' +
                '<div style="display:flex;align-items:center;gap:10px"><span class="badge ' + bCls + '" style="font-size:13.5px;padding:5px 11px">' + a.score10.toFixed(2) + ' điểm</span><button class="btn btn-secondary btn-sm" data-view-att="' + idx + '">' + ICONS.eye + ' Xem lại</button></div>' +
              '</div>';
            }).join('') + '</div>') +
        '</div>' +
      '</div>'
    );
  };
})(window.TTQT = window.TTQT || {});

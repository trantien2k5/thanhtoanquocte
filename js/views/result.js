/* Màn hình Kết Quả & Phân Tích Chi Tiết */
(function (TTQT) {
  'use strict';

  TTQT.renderResult = function () {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var a = st.result;
    var s = a.score10;
    var grade = s >= 9 ? { l: 'Xuất sắc', c: 'var(--success)', b: 'badge-green' } : s >= 8 ? { l: 'Giỏi', c: 'var(--primary)', b: 'badge-blue' } : s >= 6.5 ? { l: 'Khá', c: 'var(--indigo)', b: 'badge-indigo' } : s >= 5 ? { l: 'Đạt yêu cầu', c: 'var(--warning)', b: 'badge-amber' } : { l: 'Cần ôn kỹ hơn', c: 'var(--danger)', b: 'badge-red' };

    var chMap = {};
    var tierMap = { nhan_biet: { l: 'Nhận biết', t: 0, c: 0 }, thong_hieu: { l: 'Thông hiểu', t: 0, c: 0 }, van_dung: { l: 'Vận dụng', t: 0, c: 0 } };
    a.details.forEach(function (d) {
      if (!chMap[d.chapter]) chMap[d.chapter] = { ch: d.chapter, t: 0, c: 0 };
      chMap[d.chapter].t += 1;
      if (d.isCorrect) chMap[d.chapter].c += 1;
      var tk = tierMap[d.tier] ? d.tier : 'thong_hieu';
      tierMap[tk].t += 1;
      if (d.isCorrect) tierMap[tk].c += 1;
    });

    var filtered = a.details.filter(function (d) {
      if (st.resultFilter === 'wrong') return d.userAnswer && !d.isCorrect;
      if (st.resultFilter === 'correct') return d.isCorrect;
      if (st.resultFilter === 'skipped') return !d.userAnswer;
      if (st.resultFilter === 'flagged') return d.isFlagged;
      return true;
    });

    var hasWrong = a.details.some(function (d) { return !d.isCorrect; });

    // AI phân tích lỗ hổng trong bài vừa nộp
    var cErr = {};
    a.details.forEach(function (d) {
      var cname = d.concept || (TTQT.BANK_MAP[d.uid] && TTQT.BANK_MAP[d.uid].concept) || ('Chương ' + d.chapter);
      if (!cErr[cname]) cErr[cname] = { name: cname, wrong: 0, total: 0 };
      cErr[cname].total += 1;
      if (!d.isCorrect) cErr[cname].wrong += 1;
    });
    var weakC = Object.keys(cErr).map(function (k) { return cErr[k]; }).filter(function (c) { return c.wrong > 0; }).sort(function (x, y) { return y.wrong - x.wrong; })[0];
    var aiBanner = weakC
      ? '<div class="card no-print" style="padding:14px 18px;margin-bottom:16px;background:var(--primary-soft);border-color:var(--primary-border);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">' +
          '<div style="font-size:13.5px"><strong>AI Phân Tích:</strong> Phần bạn mất điểm nhiều nhất là <strong>' + esc(weakC.name) + '</strong> (sai ' + weakC.wrong + '/' + weakC.total + ' câu). Hệ thống đã tự nâng ưu tiên chuyên đề này cho lượt sau.</div>' +
          '<button class="btn btn-primary btn-sm" data-start-concept="' + esc(weakC.name) + '">' + ICONS.zap + ' Luyện riêng chuyên đề này</button>' +
        '</div>'
      : '';

    return (
      '<div class="container page-body">' +
        '<div class="no-print" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px">' +
          '<button class="btn btn-secondary btn-sm" data-action="back-home">' + ICONS.left + ' Về Kho Đề Thi</button>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
            '<button class="btn btn-secondary btn-sm" data-action="export-csv">' + ICONS.download + ' Xuất CSV</button>' +
            '<button class="btn btn-secondary btn-sm" data-action="print-page">' + ICONS.print + ' In kết quả</button>' +
            '<button class="btn btn-soft btn-sm" data-retake="' + esc(a.examId) + '">' + ICONS.rotate + ' Thi lại đề này</button>' +
            (hasWrong ? '<button class="btn btn-primary btn-sm" data-action="retry-wrong">' + ICONS.alert + ' Làm lại ' + (a.wrongCount + a.skippedCount) + ' câu chưa đúng</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card" style="padding:24px;margin-bottom:20px"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;align-items:center">' +
          '<div style="display:flex;align-items:center;gap:18px">' +
            '<div style="width:96px;height:96px;border-radius:24px;background:var(--primary-soft);border:2px solid var(--primary-border);display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0">' +
              '<span class="tabular-nums" style="font-size:28px;font-weight:800;color:' + grade.c + ';line-height:1">' + s.toFixed(2) + '</span>' +
              '<span style="font-size:11.5px;color:var(--text-muted);font-weight:700;margin-top:3px">THANG 10</span>' +
            '</div>' +
            '<div><span class="badge ' + grade.b + '" style="margin-bottom:6px">' + ICONS.award + ' ' + grade.l + '</span>' +
            '<h2 style="margin:0;font-size:20px;font-weight:800">' + esc(a.examTitle) + '</h2>' +
            '<div style="font-size:13px;color:var(--text-muted);margin-top:4px">Hoàn thành lúc ' + new Date(a.submittedAt).toLocaleString('vi-VN') + '</div></div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">' +
            '<div style="padding:12px;border-radius:12px;background:var(--success-soft)"><div style="color:var(--success);font-weight:800;font-size:18px">' + a.correctCount + '/' + a.totalCount + '</div><div style="font-size:12px;color:var(--text-secondary)">Số câu đúng</div></div>' +
            '<div style="padding:12px;border-radius:12px;background:var(--danger-soft)"><div style="color:var(--danger);font-weight:800;font-size:18px">' + a.wrongCount + '</div><div style="font-size:12px;color:var(--text-secondary)">Số câu sai</div></div>' +
            '<div style="padding:12px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border)"><div style="font-weight:800;font-size:18px">' + a.skippedCount + '</div><div style="font-size:12px;color:var(--text-secondary)">Bỏ qua</div></div>' +
            '<div style="padding:12px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border)"><div style="font-weight:800;font-size:18px" class="tabular-nums">' + TTQT.fmtTime(a.secondsElapsed) + '</div><div style="font-size:12px;color:var(--text-secondary)">Thời gian' + (a.tabSwitches ? ' (Rời tab: ' + a.tabSwitches + ')' : '') + '</div></div>' +
          '</div>' +
        '</div></div>' +
        aiBanner +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:22px">' +
          '<div class="card" style="padding:18px"><h3 style="margin:0 0 14px;font-size:15.5px;font-weight:800">Phân tích theo 6 Chương</h3><div style="display:flex;flex-direction:column;gap:11px">' +
            Object.keys(chMap).sort().map(function (k) {
              var c = chMap[k]; var pct = Math.round(c.c / c.t * 100);
              var col = pct >= 70 ? 'var(--success)' : pct >= 50 ? 'var(--primary)' : 'var(--danger)';
              return '<div><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-bottom:4px"><span>Chương ' + c.ch + '</span><span class="tabular-nums">' + c.c + '/' + c.t + ' (' + pct + '%)</span></div><div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;background:' + col + '"></div></div></div>';
            }).join('') +
          '</div></div>' +
          '<div class="card" style="padding:18px"><h3 style="margin:0 0 14px;font-size:15.5px;font-weight:800">Phân tích theo Ma trận 3 tầng VHU</h3><div style="display:flex;flex-direction:column;gap:14px">' +
            Object.keys(tierMap).filter(function (k) { return tierMap[k].t > 0; }).map(function (k) {
              var t = tierMap[k]; var pct = Math.round(t.c / t.t * 100);
              var col = pct >= 70 ? 'var(--success)' : pct >= 50 ? 'var(--indigo)' : 'var(--warning)';
              return '<div><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-bottom:5px"><span>' + t.l + '</span><span class="tabular-nums">' + t.c + '/' + t.t + ' (' + pct + '%)</span></div><div class="progress-track" style="height:10px"><div class="progress-fill" style="width:' + pct + '%;background:' + col + '"></div></div></div>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="no-print" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px">' +
          '<h3 style="margin:0;font-size:17px;font-weight:800">Xem lại chi tiết (' + filtered.length + ')</h3>' +
          '<div class="chip-row">' +
            [['all','Tất cả (' + a.totalCount + ')'],['wrong','Làm sai (' + a.wrongCount + ')'],['skipped','Bỏ qua (' + a.skippedCount + ')'],['correct','Làm đúng (' + a.correctCount + ')'],['flagged','Đã cắm cờ']].map(function (f) {
              return '<button class="chip ' + (st.resultFilter === f[0] ? 'active' : '') + '" data-rfilter="' + f[0] + '">' + f[1] + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          filtered.map(function (d) {
            var isBm = st.bookmarks.indexOf(d.uid) !== -1;
            var statusBadge = d.isCorrect ? '<span class="badge badge-green">Đúng</span>' : d.userAnswer ? '<span class="badge badge-red">Sai (Chọn ' + d.userAnswer + ')</span>' : '<span class="badge badge-amber">Bỏ qua</span>';
            var opts = TTQT.LETTERS.map(function (l) {
              var cls = 'opt-item opt-locked';
              if (l === d.correctAnswer) cls += ' correct';
              else if (l === d.userAnswer && !d.isCorrect) cls += ' wrong';
              return '<div class="' + cls + '"><div class="opt-letter">' + l + '</div><div class="opt-body">' + esc(d.options[l]) + '</div></div>';
            }).join('');
            return (
              '<div class="card q-card">' +
                '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">' +
                  '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px"><span class="badge badge-indigo">Câu ' + d.displayNum + '</span><span class="badge badge-slate">Chương ' + d.chapter + '</span><span class="badge badge-slate">' + esc(d.tierLabel) + '</span>' + statusBadge + '</div>' +
                  '<button class="icon-btn no-print" style="width:34px;height:34px;' + (isBm ? 'border-color:var(--warning);color:var(--warning)' : '') + '" data-bm="' + esc(d.uid) + '">' + (isBm ? ICONS.bookmarkFill : ICONS.bookmark) + '</button>' +
                '</div>' +
                '<div class="q-text">' + esc(d.question) + '</div>' +
                '<div class="opt-list">' + opts + '</div>' +
                (d.explanation ? '<div class="explanation-box ' + (d.isCorrect ? '' : 'is-wrong') + '"><strong>Giải thích (Đáp án ' + d.correctAnswer + '): </strong>' + esc(d.explanation) + '</div>' : '') +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  };
})(window.TTQT = window.TTQT || {});

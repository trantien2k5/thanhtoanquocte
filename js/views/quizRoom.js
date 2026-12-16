/* Giao diện Phòng Thi chuẩn Azota + Luồng Luyện Liên Tục Siêu Tốc 100x */
(function (TTQT) {
  'use strict';

  function renderKbSnippetModal(q) {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    if (!st.showKbMatchModal || !q) return '';
    var match = TTQT.findKnowledgeMatch(q);
    if (!match) return '';

    var blocksHtml = match.section.blocks.map(function (b) {
      if (b.type === 'bullet') {
        return '<div style="display:flex;gap:8px;padding-left:' + (b.sub ? 18 : 2) + 'px;margin-bottom:6px;font-size:13.5px;color:var(--text-secondary)"><span style="color:var(--primary);font-weight:800">' + (b.sub ? '–' : '•') + '</span><span>' + esc(b.text) + '</span></div>';
      }
      if (b.type === 'text') return '<p style="margin:6px 0;font-size:13.5px;font-weight:600">' + esc(b.text) + '</p>';
      if (b.type === 'callout') {
        return '<div class="kb-callout ' + b.variant + '"><div style="font-weight:800;margin-bottom:4px">' + esc(b.title) + '</div>' + b.lines.map(function (l) { return '<div style="font-size:13px">' + esc(l) + '</div>'; }).join('') + '</div>';
      }
      if (b.type === 'table') {
        return '<div class="table-scroll"><table class="data-table"><thead><tr>' + b.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      }
      return '';
    }).join('');

    return (
      '<div class="modal-backdrop" data-action="close-kb-match">' +
        '<div class="modal-box" style="max-width:680px" data-stop="true">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px">' +
            '<div><span class="badge badge-blue" style="margin-bottom:4px">' + esc(match.chapterTitle) + '</span><h3 style="margin:0;font-size:17.5px;font-weight:800">' + esc(match.section.title) + '</h3></div>' +
            '<button class="icon-btn" data-action="close-kb-match">' + ICONS.x + '</button>' +
          '</div>' +
          '<div style="max-height:60vh;overflow-y:auto;padding-right:4px">' + blocksHtml + '</div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:14px">' +
            '<button class="btn btn-primary btn-sm" data-action="close-kb-match">Quay lại làm tiếp</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  TTQT.renderQuizRoom = function () {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var sess = st.session;
    var qs = sess.questions;
    var isCont = Boolean(sess.config.isContinuous);
    var isPrac = sess.config.mode === 'practice';
    var viewMode = isCont ? 'single' : (st.prefs.viewMode || sess.config.viewMode || 'single');
    var dur = (sess.config.durationMinutes || 0) * 60;
    var rem = dur > 0 ? Math.max(0, dur - sess.secondsElapsed) : null;
    var tCls = rem === null ? '' : rem <= 180 ? ' danger' : rem <= 600 ? ' warn' : '';

    var ansCount = qs.reduce(function (acc, q, i) { return sess.answers[q.uid + '_' + i] ? acc + 1 : acc; }, 0);
    var flagMap = {};
    sess.flagged.forEach(function (i) { flagMap[i] = true; });
    var mastery = TTQT.getMasterySummary();

    function buildQCard(q, idx) {
      var key = q.uid + '_' + idx;
      var chosen = sess.answers[key];
      var isBm = st.bookmarks.indexOf(q.uid) !== -1;
      var isFl = Boolean(flagMap[idx]);
      var showFb = isPrac && Boolean(chosen);
      var isOk = chosen === q.answer;
      var tierCls = q.tier === 'nhan_biet' ? 'badge-green' : q.tier === 'van_dung' ? 'badge-amber' : 'badge-blue';
      var smartTag = sess.config.isSmartPractice ? TTQT.getQuestionTag(q.uid, q.aiReason) : null;

      var optsHtml = TTQT.LETTERS.map(function (l) {
        var elim = Boolean(sess.eliminated[idx + '_' + l]);
        var cls = 'opt-item';
        if (elim && !showFb) cls += ' eliminated';
        if (showFb) {
          cls += ' opt-locked';
          if (l === q.answer) cls += ' correct';
          else if (chosen === l && l !== q.answer) cls += ' wrong';
        } else if (chosen === l) {
          cls += ' selected';
        }
        var elimBtn = !showFb ? '<button class="opt-elim-btn" data-elim="' + idx + ':' + l + '" title="Gạch bỏ đáp án loại trừ">' + ICONS.eyeOff + '</button>' : '';
        return '<div class="' + cls + '" data-pick="' + idx + ':' + l + '"><div class="opt-letter">' + l + '</div><div class="opt-body">' + esc(q.options[l]) + '</div>' + elimBtn + '</div>';
      }).join('');

      var fbHtml = '';
      if (showFb) {
        var autoMsg = (isOk && isCont && st.prefs.practiceAutoNext) ? ' <span style="font-weight:500;opacity:0.8">(Đang tự chuyển...)</span>' : '';
        fbHtml =
          '<div class="explanation-box ' + (isOk ? '' : 'is-wrong') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">' +
              '<span style="font-weight:800">' + (isOk ? '✓ Chính xác!' : '✕ Chưa đúng — Đáp án đúng là ' + q.answer) + autoMsg + '</span>' +
              '<button class="btn btn-secondary btn-sm" style="padding:3px 9px;min-height:28px;font-size:12px" data-action="open-kb-match">' + ICONS.book + ' Lý thuyết gốc</button>' +
            '</div>' +
            '<div>' + esc(q.explanation) + '</div>' +
          '</div>';
      }

      var retireBtn = sess.config.isSmartPractice
        ? '<button class="btn btn-sm btn-secondary" style="padding:4px 8px;min-height:32px" data-action="retire-current" title="Đã thuộc câu này — ẩn khỏi hàng đợi (Phím K)">' + ICONS.check + '<span class="hide-xs">Đã thuộc</span></button>'
        : '';

      return (
        '<div id="quiz-q-' + idx + '" class="card q-card" style="scroll-margin-top:84px">' +
          '<div class="q-card-head">' +
            '<div class="q-head-row">' +
              '<div class="q-head-badges">' +
                '<span class="badge badge-indigo" style="font-size:12px">' + (isCont ? 'Câu ' + (idx + 1) : 'Câu ' + (idx + 1) + ' / ' + qs.length) + '</span>' +
                '<span class="badge badge-slate">Chương ' + q.chapter + '</span>' +
                '<span class="badge ' + tierCls + '">' + esc(q.tierLabel) + '</span>' +
              '</div>' +
              '<div class="q-head-actions">' +
                retireBtn +
                '<button class="btn btn-sm btn-secondary" data-flag="' + idx + '" style="padding:4px 8px;min-height:32px;' + (isFl ? 'border-color:#f59e0b;color:#d97706;background:var(--warning-soft)' : '') + '">' + (isFl ? ICONS.flagFill : ICONS.flag) + '<span class="hide-xs">' + (isFl ? 'Đã cắm cờ' : 'Cắm cờ') + '</span></button>' +
                '<button class="icon-btn" style="width:32px;height:32px;' + (isBm ? 'border-color:var(--warning);color:var(--warning)' : '') + '" data-bm="' + esc(q.uid) + '" title="Đánh dấu sao">' + (isBm ? ICONS.bookmarkFill : ICONS.bookmark) + '</button>' +
              '</div>' +
            '</div>' +
            (smartTag ? '<div style="width:100%"><span class="badge ' + smartTag.cls + '">' + esc(smartTag.label) + '</span></div>' : '') +
          '</div>' +
          '<div class="q-card-body">' +
            '<div class="q-card-content">' +
              '<div class="q-text">' + esc(q.question) + '</div>' +
              '<div class="opt-list">' + optsHtml + '</div>' +
              fbHtml +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function buildPalette() {
      var indices = [];
      for (var i = 0; i < qs.length; i++) {
        var k = qs[i].uid + '_' + i;
        if (st.paletteFilter === 'unanswered' && sess.answers[k]) continue;
        if (st.paletteFilter === 'flagged' && !flagMap[i]) continue;
        indices.push(i);
      }
      var btns = indices.map(function (i) {
        var a = sess.answers[qs[i].uid + '_' + i];
        var cls = 'omr-btn';
        if (isPrac && a) cls += a === qs[i].answer ? ' correct' : ' wrong';
        else if (a) cls += ' answered';
        if (i === sess.currentIndex && viewMode === 'single') cls += ' current';
        return '<button class="' + cls + '" data-jump="' + i + '">' + (i + 1) + (flagMap[i] ? '<span class="omr-flag-dot"></span>' : '') + '</button>';
      }).join('');

      var rightCountLbl = isCont ? ('Đã thuộc: ' + mastery.mastered + '/' + mastery.total) : (sess.flagged.length + ' cắm cờ');
      var statFoot = isCont
        ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;font-size:11.5px">' +
            '<div style="padding:6px 4px;border-radius:8px;background:var(--primary-soft);color:var(--primary);font-weight:700">' + ansCount + ' đã làm</div>' +
            '<div style="padding:6px 4px;border-radius:8px;background:var(--success-soft);color:var(--success);font-weight:700">Chuỗi: ' + (sess.liveStreak || 0) + '</div>' +
            '<div style="padding:6px 4px;border-radius:8px;background:var(--indigo-soft);color:var(--indigo);font-weight:700">Vững: ' + mastery.pct + '%</div>' +
          '</div>'
        : '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;font-size:11.5px">' +
            '<div style="padding:6px 4px;border-radius:8px;background:var(--primary-soft);color:var(--primary);font-weight:700">' + ansCount + ' đã làm</div>' +
            '<div style="padding:6px 4px;border-radius:8px;background:var(--bg-subtle);color:var(--text-secondary);font-weight:700">' + (qs.length - ansCount) + ' còn lại</div>' +
            '<div style="padding:6px 4px;border-radius:8px;background:var(--warning-soft);color:var(--warning);font-weight:700">' + sess.flagged.length + ' cắm cờ</div>' +
          '</div>';

      return (
        '<div class="palette-inner">' +
          '<div class="palette-head">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
              '<div style="font-weight:800;font-size:14.5px">' + (isCont ? 'Tiến trình (' + ansCount + ' câu)' : 'Bảng câu hỏi (' + ansCount + '/' + qs.length + ')') + '</div>' +
              '<span style="font-size:12px;color:var(--text-muted)">' + rightCountLbl + '</span>' +
            '</div>' +
            '<div class="chip-row" style="gap:6px">' +
              '<button class="chip ' + (st.paletteFilter === 'all' ? 'active' : '') + '" style="padding:4px 10px;font-size:12px" data-pfilter="all">Tất cả</button>' +
              '<button class="chip ' + (st.paletteFilter === 'unanswered' ? 'active' : '') + '" style="padding:4px 10px;font-size:12px" data-pfilter="unanswered">Chưa làm</button>' +
              '<button class="chip ' + (st.paletteFilter === 'flagged' ? 'active' : '') + '" style="padding:4px 10px;font-size:12px" data-pfilter="flagged">Cắm cờ (' + sess.flagged.length + ')</button>' +
            '</div>' +
          '</div>' +
          '<div class="omr-scroll-wrap">' +
            '<div class="omr-grid' + (qs.length > 25 ? ' omr-compact' : '') + '">' + (btns || '') + '</div>' +
            (indices.length === 0 ? '<div style="text-align:center;padding:16px;font-size:13px;color:var(--text-muted)">Không có câu hỏi nào.</div>' : '') +
          '</div>' +
          '<div class="palette-foot">' +
            statFoot +
            '<button class="btn btn-primary" style="width:100%;margin-top:10px" data-action="ask-submit">' + ICONS.send + (isCont ? ' Kết thúc & Tổng kết' : ' Nộp bài (' + ansCount + '/' + qs.length + ')') + '</button>' +
          '</div>' +
        '</div>'
      );
    }

    var workspaceLeft = '';
    if (viewMode === 'single') {
      var ci = sess.currentIndex;
      var kbdHint = isCont
        ? '<span class="kbd-hint"><kbd>1–4</kbd> chọn • <kbd>K</kbd> thuộc làu • <kbd>Space</kbd> tiếp • <kbd>F</kbd> cờ</span>'
        : '<span class="kbd-hint"><kbd>A–D</kbd> / <kbd>1–4</kbd> chọn • <kbd>◀</kbd><kbd>▶</kbd> chuyển • <kbd>F</kbd> cắm cờ</span>';

      workspaceLeft =
        buildQCard(qs[ci], ci) +
        '<div class="q-nav-bar">' +
          '<button class="btn btn-secondary" ' + (ci === 0 ? 'disabled' : '') + ' data-action="prev-q">' + ICONS.left + ' Câu trước</button>' +
          kbdHint +
          (isCont || ci < qs.length - 1
            ? '<button class="btn btn-primary" data-action="next-q">Câu tiếp theo ' + ICONS.right + '</button>'
            : '<button class="btn btn-success" data-action="ask-submit">' + ICONS.send + ' Hoàn thành & Nộp bài</button>') +
        '</div>';
    } else {
      workspaceLeft = qs.map(function (q, i) { return buildQCard(q, i); }).join('');
    }

    var calcHtml = '';
    if (st.showCalc) {
      var keys = [['7','8','9','÷'],['4','5','6','×'],['1','2','3','-'],['0','.','=','+']];
      calcHtml =
        '<div class="card calc-popup no-print">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><span style="font-size:13px;font-weight:700">Máy tính tính tỷ giá</span><button class="icon-btn" style="width:28px;height:28px" data-action="toggle-calc">' + ICONS.x + '</button></div>' +
          '<div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:8px 12px;margin-bottom:10px;text-align:right">' +
            '<div style="font-size:12px;color:var(--text-muted);min-height:18px;word-break:break-all">' + esc(st.calcExpr || ' ') + '</div>' +
            '<div class="tabular-nums" style="font-size:22px;font-weight:800">' + esc(st.calcResult) + '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:6px">' +
            '<button class="btn btn-secondary btn-sm" data-calc="C">C</button><button class="btn btn-secondary btn-sm" data-calc="(">(</button><button class="btn btn-secondary btn-sm" data-calc=")">)</button><button class="btn btn-secondary btn-sm" data-calc="DEL">⌫</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">' +
            keys.reduce(function (a, b) { return a.concat(b); }, []).map(function (k) {
              var cls = k === '=' ? 'btn-primary' : ['÷','×','-','+'].indexOf(k) !== -1 ? 'btn-soft' : 'btn-secondary';
              return '<button class="btn btn-sm ' + cls + '" style="height:38px;font-size:15px" data-calc="' + k + '">' + k + '</button>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    var submitModal = st.showSubmitModal ?
      '<div class="modal-backdrop" data-action="close-submit"><div class="modal-box" style="max-width:440px" data-stop="true">' +
        '<h3 style="margin:0 0 10px;font-size:18px;font-weight:800">' + (isCont ? 'Kết thúc phiên luyện tập?' : 'Xác nhận nộp bài?') + '</h3>' +
        '<p style="font-size:14px;color:var(--text-secondary);margin:8px 0 16px">Bạn đã trả lời <strong>' + ansCount + (isCont ? '' : '/' + qs.length) + '</strong> câu hỏi' +
        (!isCont && qs.length - ansCount > 0 ? ' (còn <strong style="color:var(--danger)">' + (qs.length - ansCount) + ' câu chưa làm</strong>)' : '') +
        (sess.flagged.length ? ' và có <strong>' + sess.flagged.length + ' câu đang cắm cờ</strong>' : '') + '.</p>' +
        '<div style="display:flex;justify-content:flex-end;gap:10px">' +
          '<button class="btn btn-secondary" data-action="close-submit">Làm tiếp</button>' +
          '<button class="btn btn-primary" data-action="confirm-submit">' + ICONS.send + (isCont ? ' Xem tổng kết' : ' Nộp bài ngay') + '</button>' +
        '</div>' +
      '</div></div>' : '';

    var mobileDrawer = st.showMobilePalette ?
      '<div class="drawer-backdrop" data-action="close-mpalette"><div class="drawer-sheet" data-stop="true">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            (isCont ? '<button class="btn btn-sm ' + (st.prefs.practiceAutoNext ? 'btn-soft' : 'btn-secondary') + '" data-action="toggle-autonext">' + ICONS.zap + ' Tự chuyển: ' + (st.prefs.practiceAutoNext ? 'Bật' : 'Tắt') + '</button>' : '') +
            '<button class="btn btn-sm btn-secondary" data-action="cycle-font">' + ICONS.type + ' Cỡ chữ</button>' +
            '<button class="btn btn-sm btn-secondary" data-action="toggle-theme">' + (st.prefs.theme === 'dark' ? ICONS.sun + ' Sáng' : ICONS.moon + ' Tối') + '</button>' +
          '</div>' +
          '<button class="icon-btn" data-action="close-mpalette">' + ICONS.x + '</button>' +
        '</div>' +
        buildPalette() +
      '</div></div>' : '';

    var progressPct = isCont ? mastery.pct : (ansCount / qs.length * 100);
    var subInfo = isCont
      ? 'Liên tục ∞ • ' + ansCount + ' câu • Phủ ' + mastery.pct + '%'
      : (isPrac ? 'Luyện tập' : 'Thi thử') + ' • ' + ansCount + '/' + qs.length + ' câu';

    return (
      '<div class="exam-room-shell' + (viewMode === 'single' ? ' is-single' : '') + '">' +
        '<header class="exam-topbar"><div class="container exam-topbar-inner">' +
          '<div class="exam-topbar-row1">' +
            '<div class="exam-topbar-left-tools">' +
              '<button class="btn btn-secondary btn-sm" data-action="pause-exit" title="Lưu tiến độ và về trang chính">' + ICONS.pause + '<span>Lưu</span><span class="hide-xs"> &amp; Thoát</span></button>' +
              '<div class="show-xs-flex"><div id="quiz-timer-pill-xs" class="timer-pill tabular-nums' + tCls + '">' + ICONS.clock + ' ' + TTQT.fmtTime(rem !== null ? rem : sess.secondsElapsed) + '</div></div>' +
              '<div class="hide-xs" style="min-width:0"><div style="font-weight:800;font-size:14.5px;white-space:nowrap">' + esc(sess.examTitle) + '</div>' +
              '<div style="font-size:12px;color:var(--text-muted)">' + subInfo + '</div></div>' +
            '</div>' +
            '<div class="exam-topbar-right-tools">' +
              (sess.config.antiCheat ? '<span class="badge ' + (sess.tabSwitches ? 'badge-red' : 'badge-slate') + ' hide-xs">' + ICONS.shield + ' Rời tab: ' + sess.tabSwitches + '</span>' : '') +
              (isCont ? '<button class="btn btn-sm ' + (st.prefs.practiceAutoNext ? 'btn-soft' : 'btn-secondary') + ' hide-xs" data-action="toggle-autonext" title="Tự động qua câu mới sau 0.7s khi chọn đúng">' + ICONS.zap + ' Tự chuyển: ' + (st.prefs.practiceAutoNext ? 'Bật' : 'Tắt') + '</button>' : '') +
              '<div id="quiz-timer-pill" class="timer-pill tabular-nums hide-xs' + tCls + '">' + ICONS.clock + ' ' + TTQT.fmtTime(rem !== null ? rem : sess.secondsElapsed) + '</div>' +
              '<button class="icon-btn ' + (st.showCalc ? 'active' : '') + '" data-action="toggle-calc" title="Máy tính bỏ túi">' + ICONS.calc + '</button>' +
              '<button class="icon-btn hide-xs" data-action="cycle-font" title="Cỡ chữ">' + ICONS.type + '</button>' +
              (!isCont ? '<button class="icon-btn hide-xs" data-action="toggle-view" title="Đổi kiểu xem">' + (viewMode === 'single' ? ICONS.list : ICONS.grid) + '</button>' : '') +
              '<button class="icon-btn hide-xs" data-action="toggle-theme" title="Sáng/Tối">' + (st.prefs.theme === 'dark' ? ICONS.sun : ICONS.moon) + '</button>' +
              '<button class="btn btn-primary btn-sm" data-action="ask-submit">' + ICONS.send + ' <span>' + (isCont ? 'Tổng kết' : 'Nộp bài') + '</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="show-xs exam-topbar-row2">' +
            '<span style="font-weight:700;color:var(--text-primary)">' + esc(sess.examTitle) + '</span>' +
            '<span class="badge badge-slate" style="font-size:11px;padding:2px 8px">' + (isCont ? (ansCount + ' câu • Phủ ' + mastery.pct + '%') : (ansCount + '/' + qs.length + ' câu')) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="progress-track" style="height:3px;border-radius:0"><div class="progress-fill" style="width:' + progressPct + '%;border-radius:0"></div></div></header>' +
        (st.tabWarning ? '<div style="background:var(--danger);color:#fff;padding:10px 16px;font-size:13.5px;font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0"><span>Cảnh báo giám sát: Hệ thống ghi nhận bạn vừa rời khỏi màn hình làm bài (Tổng: ' + sess.tabSwitches + ' lần).</span><button data-action="dismiss-tabwarn" style="background:rgba(255,255,255,0.2);border:none;color:#fff;border-radius:6px;padding:4px 10px">Đã hiểu</button></div>' : '') +
        '<div class="container exam-workspace">' +
          '<div class="q-stage">' + workspaceLeft + '</div>' +
          '<aside class="card exam-palette-desktop">' + buildPalette() + '</aside>' +
        '</div>' +
        '<div class="exam-mobile-bar">' +
          '<button class="btn btn-secondary btn-sm" ' + (viewMode === 'single' && sess.currentIndex === 0 ? 'disabled' : '') + ' data-action="prev-q">' + ICONS.left + '</button>' +
          '<button class="btn btn-soft btn-sm" style="flex:1" data-action="open-mpalette">' + ICONS.grid + (isCont ? ' Đã làm (' + ansCount + ')' : ' Bảng câu (' + ansCount + '/' + qs.length + ')') + '</button>' +
          (isCont || (viewMode === 'single' && sess.currentIndex < qs.length - 1)
            ? '<button class="btn btn-primary btn-sm" data-action="next-q">Tiếp ' + ICONS.right + '</button>'
            : '<button class="btn btn-success btn-sm" data-action="ask-submit">' + ICONS.send + ' Nộp</button>') +
        '</div>' +
        calcHtml + submitModal + mobileDrawer + renderKbSnippetModal(qs[sess.currentIndex]) +
      '</div>'
    );
  };
})(window.TTQT = window.TTQT || {});

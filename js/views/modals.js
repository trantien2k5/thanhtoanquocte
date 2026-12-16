/* Modals gọn gàng: Chọn Đề Thi Thử & Cài Đặt Tổng Hợp */
(function (TTQT) {
  'use strict';

  function renderExamPickerModal() {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var p = st.prefs;

    var bestMap = {};
    st.attempts.forEach(function (a) {
      if (!bestMap[a.examId] || a.score10 > bestMap[a.examId]) bestMap[a.examId] = a.score10;
    });

    var examItems = TTQT.allExams().map(function (e) {
      var best = bestMap[e.id];
      var tag = e.isCustom ? 'Tự nhập' : e.isOriginal ? '0 trùng' : '3 tầng';
      return (
        '<button class="picker-exam-btn" data-start-exam="' + esc(e.id) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:6px">' +
            '<span style="font-weight:800;font-size:14.5px">' + esc(e.title) + '</span>' +
            (best !== undefined ? '<span class="badge badge-green">' + best.toFixed(1) + 'đ</span>' : '<span class="badge badge-slate">' + tag + '</span>') +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-muted)">' + e.questions.length + ' câu • ' + (p.examDuration || 75) + ' phút</div>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="modal-backdrop" data-action="close-modal">' +
        '<div class="modal-box" style="max-width:660px" data-stop="true">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">' +
            '<div>' +
              '<h2 style="margin:0;font-size:19px;font-weight:800">Chọn Đề Thi Thử</h2>' +
              '<p style="margin:3px 0 0;font-size:13px;color:var(--text-muted)">Bấm vào đề để vào phòng thi ngay • Đủ 9 đề chuẩn VHU</p>' +
            '</div>' +
            '<button class="icon-btn" data-action="close-modal">' + ICONS.x + '</button>' +
          '</div>' +

          '<button class="picker-random-btn" data-action="quick-random">' +
            '<div style="display:flex;align-items:center;gap:12px">' +
              '<div style="width:40px;height:40px;border-radius:11px;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center">' + ICONS.shuffle + '</div>' +
              '<div style="text-align:left">' +
                '<div style="font-weight:800;font-size:15px">Đề Thi Ngẫu Nhiên Chuẩn Ma Trận VHU</div>' +
                '<div style="font-size:12.5px;opacity:0.9">Bốc ngẫu nhiên 50 câu (15 Nhận biết • 18 Thông hiểu • 17 Vận dụng)</div>' +
              '</div>' +
            '</div>' +
            ICONS.play +
          '</button>' +

          '<div class="picker-grid">' + examItems + '</div>' +

          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid var(--border);font-size:12.5px;color:var(--text-muted)">' +
            '<span>Cấu hình: ' + (p.examDuration ? p.examDuration + ' phút' : 'Không giới hạn') + ' • ' + (p.viewMode === 'all' ? 'Xem cả đề' : 'Từng câu') + (p.examAntiCheat ? ' • Giám sát tab' : '') + '</span>' +
            '<button class="btn btn-secondary btn-sm" data-open-modal="settings" data-stab="exam">' + ICONS.settings + ' Tùy chỉnh thi thử</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderSettingsModal() {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var p = st.prefs;
    var tab = st.settingsTab || 'practice';

    var tabBody = '';
    if (tab === 'practice') {
      tabBody =
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          '<div><div class="set-lbl">Chế độ số câu mỗi lượt</div>' +
            '<div class="chip-row">' + [0, 10, 20, 30, 50].map(function (n) {
              return '<button class="chip ' + (p.practiceCount === n ? 'active' : '') + '" data-set-pcount="' + n + '">' + (n === 0 ? 'Liên tục ∞ (Tối ưu 100x)' : n + ' câu') + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span class="set-lbl" style="margin:0">Phạm vi Chương (' + p.practiceChapters.length + '/6)</span><button class="btn btn-secondary btn-sm" data-action="set-all-ch">' + (p.practiceChapters.length === 6 ? 'Bỏ hết' : 'Chọn hết') + '</button></div>' +
            '<div class="chip-row">' + TTQT.CHAPTERS.map(function (c) {
              return '<button class="chip ' + (p.practiceChapters.indexOf(c.id) !== -1 ? 'active' : '') + '" data-set-pch="' + c.id + '">' + c.short + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div><div class="set-lbl">Mức độ câu hỏi</div>' +
            '<div class="chip-row">' + TTQT.TIERS.map(function (t) {
              return '<button class="chip ' + (p.practiceTiers.indexOf(t.id) !== -1 ? 'active' : '') + '" data-set-ptier="' + t.id + '">' + t.label + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<label class="set-toggle"><span>Tự chuyển câu sau 0.7s khi chọn đúng (Siêu tốc)</span><input type="checkbox" id="set-p-autonext" ' + (p.practiceAutoNext ? 'checked' : '') + '></label>' +
          '<label class="set-toggle"><span>Hiện đáp án & giải thích ngay khi chọn</span><input type="checkbox" id="set-p-instant" ' + (p.practiceInstantFeedback ? 'checked' : '') + '></label>' +
          '<label class="set-toggle"><span>Đảo vị trí đáp án A / B / C / D</span><input type="checkbox" id="set-p-shufopt" ' + (p.practiceShuffleOptions ? 'checked' : '') + '></label>' +
        '</div>';
    } else if (tab === 'exam') {
      tabBody =
        '<div style="display:flex;flex-direction:column;gap:16px">' +
          '<div><div class="set-lbl">Thời gian làm bài thi thử</div>' +
            '<div class="chip-row">' + [[75,'75 phút (Chuẩn)'],[45,'45 phút'],[30,'30 phút'],[0,'Không giới hạn']].map(function (o) {
              return '<button class="chip ' + (p.examDuration === o[0] ? 'active' : '') + '" data-set-edur="' + o[0] + '">' + o[1] + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div><div class="set-lbl">Kiểu hiển thị phòng thi</div>' +
            '<div class="chip-row">' +
              '<button class="chip ' + (p.viewMode === 'single' ? 'active' : '') + '" data-set-view="single">Từng câu tập trung</button>' +
              '<button class="chip ' + (p.viewMode === 'all' ? 'active' : '') + '" data-set-view="all">Toàn bộ đề (Azota)</button>' +
            '</div>' +
          '</div>' +
          '<label class="set-toggle"><span>Đảo thứ tự câu hỏi trong đề</span><input type="checkbox" id="set-e-shufq" ' + (p.examShuffleQuestions ? 'checked' : '') + '></label>' +
          '<label class="set-toggle"><span>Đảo thứ tự đáp án A / B / C / D</span><input type="checkbox" id="set-e-shufo" ' + (p.examShuffleOptions ? 'checked' : '') + '></label>' +
          '<label class="set-toggle"><span>Giám sát rời tab (Chống gian lận Azota)</span><input type="checkbox" id="set-e-anticheat" ' + (p.examAntiCheat ? 'checked' : '') + '></label>' +
        '</div>';
    } else if (tab === 'import') {
      var parsed = st.impRaw.trim() ? TTQT.parseTextToQuestions(st.impRaw) : [];
      tabBody =
        '<div style="display:flex;flex-direction:column;gap:12px">' +
          (st.impNotice ? '<div style="padding:10px 12px;border-radius:10px;background:var(--success-soft);color:var(--success);font-weight:700;font-size:13px">' + esc(st.impNotice) + '</div>' : '') +
          '<input id="imp-title" class="input-field" type="text" placeholder="Tên đề thi tự nhập..." value="' + esc(st.impTitle) + '">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button class="btn btn-soft btn-sm" data-action="imp-sample">' + ICONS.spark + ' Chèn mẫu</button>' +
            '<label class="btn btn-secondary btn-sm" style="cursor:pointer">' + ICONS.upload + ' Tải .txt/.json<input id="imp-file" type="file" accept=".txt,.json,.md" hidden></label>' +
          '</div>' +
          '<textarea id="imp-raw" class="input-field" rows="7" placeholder="Dán Câu 1... *A. B. C. D. vào đây (dấu * hoặc ✓ trước/sau đáp án đúng)">' + esc(st.impRaw) + '</textarea>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
            '<span id="imp-count-txt" style="font-size:12.5px;color:var(--text-muted)">Nhận diện: ' + parsed.length + ' câu</span>' +
            '<button class="btn btn-primary btn-sm" ' + (parsed.length === 0 ? 'disabled' : '') + ' data-action="imp-save">Lưu vào mục Thi Thử</button>' +
          '</div>' +
        '</div>';
    } else {
      tabBody =
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          '<div><div class="set-lbl">Giao diện</div>' +
            '<div class="chip-row">' +
              '<button class="chip ' + (p.theme === 'light' ? 'active' : '') + '" data-set-theme="light">Sáng</button>' +
              '<button class="chip ' + (p.theme === 'dark' ? 'active' : '') + '" data-set-theme="dark">Tối (Dark Mode)</button>' +
            '</div>' +
          '</div>' +
          '<div><div class="set-lbl">Cỡ chữ câu hỏi</div>' +
            '<div class="chip-row">' + [[16,'Vừa (16px)'],[18,'To (18px)'],[20,'Rất to (20px)']].map(function (f) {
              return '<button class="chip ' + (p.fontSize === f[0] ? 'active' : '') + '" data-set-font="' + f[0] + '">' + f[1] + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div style="padding-top:10px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:8px">' +
            '<div class="set-lbl" style="margin:0">Quản lý dữ liệu học tập</div>' +
            '<button class="btn btn-secondary btn-sm" style="justify-content:flex-start" data-action="clear-retired">' + ICONS.rotate + ' Hiện lại các câu đã bấm "Thuộc làu" (' + Object.keys(TTQT.getRetiredMap()).length + ')</button>' +
            '<button class="btn btn-secondary btn-sm" style="justify-content:flex-start" data-action="clear-wrong">' + ICONS.trash + ' Xóa danh sách câu làm sai (' + st.wrongIds.length + ')</button>' +
            '<button class="btn btn-secondary btn-sm" style="justify-content:flex-start" data-action="clear-smart">' + ICONS.rotate + ' Đặt lại bộ nhớ thuật toán AI</button>' +
            '<button class="btn btn-danger-soft btn-sm" style="justify-content:flex-start" data-action="clear-history">' + ICONS.trash + ' Xóa toàn bộ lịch sử bài thi (' + st.attempts.length + ')</button>' +
          '</div>' +
        '</div>';
    }

    return (
      '<div class="modal-backdrop" data-action="close-modal">' +
        '<div class="modal-box" style="max-width:540px" data-stop="true">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
            '<h2 style="margin:0;font-size:19px;font-weight:800">Cài đặt</h2>' +
            '<button class="icon-btn" data-action="close-modal">' + ICONS.x + '</button>' +
          '</div>' +

          '<div class="chip-row" style="margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid var(--border)">' +
            [['practice','Luyện tập'],['exam','Thi thử'],['import','Nhập đề'],['system','Giao diện & Dữ liệu']].map(function (t) {
              return '<button class="chip ' + (tab === t[0] ? 'active' : '') + '" data-stab="' + t[0] + '">' + t[1] + '</button>';
            }).join('') +
          '</div>' +

          tabBody +

          '<div style="display:flex;justify-content:flex-end;margin-top:20px">' +
            '<button class="btn btn-primary" data-action="close-modal">Xong</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  TTQT.renderModals = function () {
    if (TTQT.state.modal === 'examPicker') return renderExamPickerModal();
    if (TTQT.state.modal === 'settings') return renderSettingsModal();
    return '';
  };
})(window.TTQT = window.TTQT || {});

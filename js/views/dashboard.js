/* Trang chủ tối giản: 2 thẻ hành động chính + 3 thẻ tra cứu/công cụ gọn gàng */
(function (TTQT) {
  'use strict';

  TTQT.renderDashboard = function () {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var p = st.prefs;
    var mastery = TTQT.getMasterySummary();

    var resumeHtml = '';
    if (st.inProgress) {
      var ansCnt = Object.keys(st.inProgress.answers || {}).length;
      resumeHtml =
        '<div class="card resume-bar">' +
          '<div style="display:flex;align-items:center;gap:12px;color:var(--warning)">' + ICONS.clock +
            '<div style="color:var(--text-primary)"><div style="font-weight:800;font-size:14.5px">Đang làm dở: ' + esc(st.inProgress.examTitle) + '</div>' +
            '<div style="font-size:12.5px;color:var(--text-secondary)">Đã chọn ' + ansCnt + '/' + st.inProgress.questions.length + ' câu • Tự động lưu</div></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px">' +
            '<button class="btn btn-secondary btn-sm" data-action="discard-progress">Bỏ</button>' +
            '<button class="btn btn-primary btn-sm" data-action="resume-exam">' + ICONS.rotate + ' Làm tiếp</button>' +
          '</div>' +
        '</div>';
    }

    var chLabel = p.practiceChapters.length === 6 ? 'Tất cả 6 chương' : p.practiceChapters.length + ' chương đã chọn';
    var diag = TTQT.getAIDiagnostics();
    var pCountLbl = p.practiceCount === 0 ? 'Liên tục ∞' + (p.practiceAutoNext ? ' • Tự chuyển câu' : '') : (p.practiceCount + ' câu / lượt');

    return (
      '<div class="container home-shell">' +
        '<div class="home-header">' +
          '<div>' +
            '<h1 class="home-title">Ôn tập Thanh toán quốc tế</h1>' +
            '<p class="home-sub">Ngân hàng ' + mastery.total + ' câu độc lập • 9 đề chuẩn VHU • Sẵn sàng thi: <strong>' + diag.readinessPct + '%</strong> (' + diag.levelLabel + ')</p>' +
          '</div>' +
          '<div class="home-progress-pill" title="Độ sẵn sàng thi dự báo theo thuật toán Ebbinghaus">' +
            '<div class="progress-track" style="width:120px;height:7px"><div class="progress-fill" style="width:' + diag.readinessPct + '%"></div></div>' +
            '<span class="tabular-nums" style="font-size:12.5px;font-weight:700;color:var(--primary)">' + diag.readinessPct + '%</span>' +
          '</div>' +
        '</div>' +

        resumeHtml +

        /* 2 Thẻ hành động chính */
        '<div class="primary-cards">' +
          '<div class="card action-card action-card-smart">' +
            '<div class="action-card-top">' +
              '<div class="action-icon smart">' + ICONS.zap + '</div>' +
              '<span class="badge badge-blue">AI Thích Ứng</span>' +
            '</div>' +
            '<div>' +
              '<h2 class="action-title">Luyện Tập Thông Minh</h2>' +
              '<p class="action-desc">' + esc(diag.focusHint) + '.</p>' +
            '</div>' +
            '<div class="action-meta">' + pCountLbl + ' • ' + chLabel + '</div>' +
            '<div class="action-footer">' +
              '<button class="btn btn-primary btn-lg" style="flex:1" data-action="start-smart">' + ICONS.play + ' Bắt đầu luyện ngay</button>' +
              '<button class="icon-btn" style="width:42px;height:42px" data-open-modal="settings" data-stab="practice" title="Cấu hình luyện tập">' + ICONS.settings + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="card action-card">' +
            '<div class="action-card-top">' +
              '<div class="action-icon exam">' + ICONS.file + '</div>' +
              '<span class="badge badge-indigo">9 Đề chuẩn VHU</span>' +
            '</div>' +
            '<div>' +
              '<h2 class="action-title">Thi Thử Như Thi Thật</h2>' +
              '<p class="action-desc">Chọn đề chuẩn 50 câu / 75 phút hoặc đề ngẫu nhiên. Đầy đủ đồng hồ, bảng OMR, cắm cờ và máy tính.</p>' +
            '</div>' +
            '<div class="action-meta">Thời gian: ' + (p.examDuration ? p.examDuration + ' phút' : 'Không giới hạn') + ' • ' + (p.examAntiCheat ? 'Giám sát tab: Bật' : 'Phòng thi chuẩn') + '</div>' +
            '<div class="action-footer">' +
              '<button class="btn btn-soft btn-lg" style="flex:1" data-open-modal="examPicker">' + ICONS.grid + ' Chọn đề & Vào thi</button>' +
              '<button class="icon-btn" style="width:42px;height:42px" data-open-modal="settings" data-stab="exam" title="Cấu hình thi thử">' + ICONS.settings + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 3 Thẻ tra cứu & công cụ gọn */
        '<div class="utility-cards">' +
          '<button class="card utility-card" data-view="knowledge">' +
            '<div class="utility-icon" style="background:var(--primary-soft);color:var(--primary)">' + ICONS.book + '</div>' +
            '<div style="min-width:0">' +
              '<div class="utility-title">Cẩm Nang 6 Chương</div>' +
              '<div class="utility-sub">Tra cứu công thức, UCP 600, bảng so sánh</div>' +
            '</div>' +
          '</button>' +

          '<button class="card utility-card" data-view="flashcard">' +
            '<div class="utility-icon" style="background:var(--indigo-soft);color:var(--indigo)">' + ICONS.layers + '</div>' +
            '<div style="min-width:0">' +
              '<div class="utility-title">Flashcard Ghi Nhớ</div>' +
              '<div class="utility-sub">Lật thẻ ôn nhanh câu yếu & câu đã lưu</div>' +
            '</div>' +
          '</button>' +

          '<button class="card utility-card" data-view="stats">' +
            '<div class="utility-icon" style="background:' + (st.wrongIds.length ? 'var(--danger-soft)' : 'var(--success-soft)') + ';color:' + (st.wrongIds.length ? 'var(--danger)' : 'var(--success)') + '">' + ICONS.chart + '</div>' +
            '<div style="min-width:0">' +
              '<div class="utility-title">Thống Kê & Câu Sai</div>' +
              '<div class="utility-sub">' + (st.wrongIds.length ? st.wrongIds.length + ' câu cần ôn lại • ' : '') + st.attempts.length + ' bài đã nộp</div>' +
            '</div>' +
          '</button>' +
        '</div>' +
      '</div>'
    );
  };
})(window.TTQT = window.TTQT || {});

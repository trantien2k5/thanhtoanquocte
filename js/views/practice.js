/* Màn hình Flashcard Ghi Nhớ (tích hợp lọc thông minh) */
(function (TTQT) {
  'use strict';

  function getFlashDeck() {
    var st = TTQT.state;
    if (st.flashDeckOrder) {
      return st.flashDeckOrder.map(function (id) { return TTQT.BANK_MAP[id]; }).filter(Boolean);
    }
    if (st.flashSource === 'wrong') {
      return TTQT.BANK.filter(function (q) { return st.wrongIds.indexOf(q.uid) !== -1; });
    }
    if (st.flashSource === 'bookmark') {
      return TTQT.BANK.filter(function (q) { return st.bookmarks.indexOf(q.uid) !== -1; });
    }
    if (st.flashSource === 'smart') {
      return TTQT.pickSmartQuestions({ count: 40 });
    }
    return TTQT.BANK;
  }

  TTQT.renderFlashcard = function () {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var deck = getFlashDeck();
    if (!st.flashDeckOrder && st.flashSource === 'smart') {
      st.flashDeckOrder = deck.map(function (q) { return q.uid; });
    }
    var safeIdx = deck.length ? Math.min(st.flashIdx, deck.length - 1) : 0;
    var card = deck[safeIdx];

    var body = '';
    if (card) {
      var isBm = st.bookmarks.indexOf(card.uid) !== -1;
      var tag = TTQT.getQuestionTag(card.uid);
      body =
        '<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">' +
          '<span class="badge badge-indigo">Thẻ ' + (safeIdx + 1) + ' / ' + deck.length + '</span>' +
          '<span class="badge ' + tag.cls + '">' + tag.label + '</span>' +
          '<button class="btn btn-secondary btn-sm" data-action="flash-shuffle">' + ICONS.shuffle + ' Đổi/Trộn thẻ</button>' +
          '<button class="btn btn-secondary btn-sm" data-bm="' + esc(card.uid) + '" style="' + (isBm ? 'color:var(--warning)' : '') + '">' + (isBm ? ICONS.bookmarkFill : ICONS.bookmark) + ' ' + (isBm ? 'Đã lưu' : 'Lưu thẻ') + '</button>' +
        '</div>' +
        '<div class="flashcard-wrap" data-action="flash-flip">' +
          '<div class="flashcard-inner ' + (st.flashFlipped ? 'flipped' : '') + '">' +
            '<div class="flashcard-face">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="badge badge-blue">Chương ' + card.chapter + ' • ' + esc(card.tierLabel) + '</span><span style="font-size:12px;color:var(--text-muted)">Nhấn để lật xem đáp án</span></div>' +
              '<div style="font-size:17.5px;font-weight:700;line-height:1.55;margin:18px 0">' + esc(card.question) + '</div>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;font-size:13.5px;color:var(--text-secondary)">' +
                TTQT.LETTERS.map(function (l) { return '<div style="padding:7px 10px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border)"><strong>' + l + '.</strong> ' + esc(card.options[l]) + '</div>'; }).join('') +
              '</div>' +
            '</div>' +
            '<div class="flashcard-face flashcard-back">' +
              '<div style="display:flex;justify-content:space-between;align-items:center"><span class="badge badge-green">Đáp án đúng: ' + card.answer + '</span><span style="font-size:12px;color:var(--text-muted)">Nhấn để quay lại</span></div>' +
              '<div style="margin:16px 0"><div style="font-size:17px;font-weight:800;color:var(--success);margin-bottom:10px">' + card.answer + '. ' + esc(card.options[card.answer]) + '</div>' +
              '<div style="font-size:14.5px;line-height:1.65;padding:14px;border-radius:12px;background:var(--bg-card);border:1px solid var(--border)"><strong>Giải thích: </strong>' + esc(card.explanation) + '</div></div>' +
              '<div style="font-size:12px;color:var(--text-muted)">' + esc(card.source || card.chapterName) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:center;gap:12px;margin-top:18px">' +
          '<button class="btn btn-secondary" ' + (safeIdx === 0 ? 'disabled' : '') + ' data-action="flash-prev">' + ICONS.left + ' Thẻ trước</button>' +
          '<button class="btn btn-soft" data-action="flash-flip">' + ICONS.rotate + ' Lật thẻ</button>' +
          '<button class="btn btn-primary" ' + (safeIdx >= deck.length - 1 ? 'disabled' : '') + ' data-action="flash-next">Thẻ tiếp ' + ICONS.right + '</button>' +
        '</div>';
    } else {
      body = '<div class="card" style="padding:36px;text-align:center;color:var(--text-muted)">Chưa có thẻ nào trong nhóm này.</div>';
    }

    return (
      '<div class="container page-body">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px">' +
          '<div><h1 style="margin:0;font-size:22px;font-weight:800">Flashcard Ghi Nhớ</h1><p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted)">Lật thẻ ôn nhanh theo thuật toán hoặc câu bạn đánh dấu</p></div>' +
          '<div class="chip-row">' +
            [['smart','Đề xuất thông minh'],['wrong','Câu hay sai (' + st.wrongIds.length + ')'],['bookmark','Đã lưu (' + st.bookmarks.length + ')'],['all','Tất cả (' + TTQT.BANK.length + ')']].map(function (o) {
              return '<button class="chip ' + (st.flashSource === o[0] ? 'active' : '') + '" data-fsrc="' + o[0] + '">' + o[1] + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        body +
      '</div>'
    );
  };
})(window.TTQT = window.TTQT || {});

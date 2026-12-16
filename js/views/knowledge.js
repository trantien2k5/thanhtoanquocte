/* Màn hình Cẩm Nang Kiến Thức 6 Chương & Tìm kiếm */
(function (TTQT) {
  'use strict';

  function renderKbBlock(b) {
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    if (b.type === 'bullet') {
      return '<div style="display:flex;gap:9px;padding-left:' + (b.sub ? 22 : 4) + 'px;margin-bottom:7px;font-size:14.5px;color:var(--text-secondary);line-height:1.62"><span style="color:var(--primary);font-weight:800">' + (b.sub ? '–' : '•') + '</span><span>' + esc(b.text) + '</span></div>';
    }
    if (b.type === 'text') {
      return '<p style="margin:8px 0;font-size:14.5px;font-weight:600">' + esc(b.text) + '</p>';
    }
    if (b.type === 'callout') {
      var isF = b.variant === 'formula';
      return '<div class="kb-callout ' + b.variant + '"><div style="display:flex;align-items:center;gap:7px;font-weight:800;margin-bottom:6px;color:' + (isF ? 'var(--primary)' : 'var(--warning)') + '">' + (isF ? ICONS.calc : ICONS.bulb) + ' ' + esc(b.title) + '</div>' + b.lines.map(function (l) { return '<div style="margin-bottom:4px">' + esc(l) + '</div>'; }).join('') + '</div>';
    }
    if (b.type === 'table') {
      return '<div class="table-scroll"><table class="data-table"><thead><tr>' + b.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    return '';
  }

  TTQT.renderKnowledge = function () {
    var st = TTQT.state;
    var esc = TTQT.esc;
    var ICONS = TTQT.ICONS;
    var KB = TTQT.KB;
    var q = st.kbSearch.trim().toLowerCase();
    var contentHtml = '';

    if (q) {
      var hits = [];
      KB.chapters.forEach(function (ch) {
        ch.sections.forEach(function (sec) {
          var matched = sec.blocks.filter(function (b) {
            if (b.type === 'bullet' || b.type === 'text') return b.text.toLowerCase().includes(q);
            if (b.type === 'callout') return b.lines.some(function (l) { return l.toLowerCase().includes(q); });
            if (b.type === 'table') return b.headers.some(function (h) { return h.toLowerCase().includes(q); }) || b.rows.some(function (r) { return r.some(function (c) { return c.toLowerCase().includes(q); }); });
            return false;
          });
          if (sec.title.toLowerCase().includes(q) || matched.length) {
            hits.push({ chTitle: ch.title, sec: sec, blocks: sec.title.toLowerCase().includes(q) ? sec.blocks : matched });
          }
        });
      });
      contentHtml =
        '<div style="margin-bottom:14px;font-size:14px;font-weight:700;color:var(--text-secondary)">Tìm thấy ' + hits.length + ' mục khớp với "' + esc(st.kbSearch) + '"</div>' +
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          (hits.length ? hits.map(function (h) {
            return '<div class="card" style="padding:18px"><span class="badge badge-blue" style="margin-bottom:8px">' + esc(h.chTitle) + '</span><h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800">' + esc(h.sec.title) + '</h3>' + h.blocks.map(renderKbBlock).join('') + '</div>';
          }).join('') : '<div class="card" style="padding:32px;text-align:center;color:var(--text-muted)">Không tìm thấy nội dung phù hợp.</div>') +
        '</div>';
    } else {
      var currCh = KB.chapters.filter(function (c) { return c.id === st.kbChapter; })[0] || KB.chapters[0];
      contentHtml =
        '<div class="kb-layout">' +
          '<aside class="card kb-sidebar"><div style="font-size:12.5px;font-weight:800;color:var(--text-muted);text-transform:uppercase;margin-bottom:10px;padding-left:6px">Mục lục 6 Chương</div><div style="display:flex;flex-direction:column;gap:5px">' +
            KB.chapters.map(function (ch) {
              var act = ch.id === st.kbChapter;
              return '<button data-kb-ch="' + ch.id + '" style="text-align:left;padding:10px 12px;border-radius:10px;border:none;background:' + (act ? 'var(--primary-soft)' : 'transparent') + ';color:' + (act ? 'var(--primary)' : 'var(--text-secondary)') + ';font-weight:' + (act ? 700 : 600) + ';font-size:13.5px;display:flex;align-items:flex-start;gap:8px">' + ICONS.book + '<span>' + esc(ch.title) + '</span></button>';
            }).join('') +
          '</div></aside>' +
          '<div style="display:flex;flex-direction:column;gap:16px">' +
            '<div class="card" style="padding:18px 22px;background:linear-gradient(135deg,var(--primary-soft),var(--indigo-soft));border-color:var(--primary-border)"><h2 style="margin:0;font-size:19px;font-weight:800">' + esc(currCh.title) + '</h2><div style="font-size:13px;color:var(--text-secondary);margin-top:4px">' + currCh.sections.length + ' chuyên mục trọng tâm • Công thức & Ví dụ thực tế</div></div>' +
            currCh.sections.map(function (sec) {
              return '<section class="card" style="padding:18px 22px"><h3 style="margin:0 0 12px;font-size:16.5px;font-weight:800;color:var(--primary)">' + esc(sec.title) + '</h3>' + sec.blocks.map(renderKbBlock).join('') + '</section>';
            }).join('') +
            (currCh.summaryTables || []).map(function (t) {
              return '<section class="card" style="padding:18px 22px"><h3 style="margin:0 0 10px;font-size:16px;font-weight:800">Bảng tổng hợp Chương ' + currCh.id + '</h3>' + renderKbBlock(t) + '</section>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    return (
      '<div class="container page-body">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px">' +
          '<div><h1 style="margin:0;font-size:22px;font-weight:800">' + esc(KB.title) + '</h1><p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted)">' + esc(KB.subtitle) + '</p></div>' +
          '<div style="position:relative;min-width:260px;flex:0 1 340px"><span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-muted);display:flex">' + ICONS.search + '</span><input id="kb-search-input" class="input-field" style="padding-left:36px" type="text" placeholder="Tra nhanh công thức, UCP 600, MT700..." value="' + esc(st.kbSearch) + '"></div>' +
        '</div>' +
        contentHtml +
      '</div>'
    );
  };
})(window.TTQT = window.TTQT || {});

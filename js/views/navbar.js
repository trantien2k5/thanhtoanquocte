/* Thanh điều hướng tối giản */
(function (TTQT) {
  'use strict';

  TTQT.renderNavbar = function () {
    var st = TTQT.state;
    var ICONS = TTQT.ICONS;
    var isSubView = Boolean(st.result) || st.view !== 'home';

    return (
      '<header class="navbar no-print"><div class="container navbar-inner">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          (isSubView
            ? '<button class="btn btn-secondary btn-sm" data-action="go-home">' + ICONS.left + ' <span class="hide-xs">Trang chính</span></button>'
            : '') +
          '<button class="brand" data-action="go-home">' +
            '<div class="brand-logo">' + ICONS.cap + '</div>' +
            '<div><div class="brand-title">TTQT Studio</div><div class="brand-sub">Thanh Toán Quốc Tế • VHU</div></div>' +
          '</button>' +
        '</div>' +
        '<div class="nav-actions">' +
          '<button class="icon-btn" data-action="toggle-theme" title="Đổi giao diện Sáng/Tối">' + (st.prefs.theme === 'dark' ? ICONS.sun : ICONS.moon) + '</button>' +
          '<button class="btn btn-secondary btn-sm" data-open-modal="settings" title="Cài đặt & Nhập đề">' + ICONS.settings + '<span>Cài đặt</span></button>' +
        '</div>' +
      '</div></header>'
    );
  };
})(window.TTQT = window.TTQT || {});

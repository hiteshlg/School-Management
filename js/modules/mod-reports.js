(function (global) {
  'use strict';
  function render(container) {
    const { t, esc } = global.SS_I18N;
    container.innerHTML =
      '<div class="phase-placeholder">' +
        '<div class="phase-placeholder-icon">📄</div>' +
        '<span class="badge badge-teal">' + esc(t('phase6Label')) + '</span>' +
        '<h2>' + esc(t('navReports')) + '</h2>' +
        '<p>' + esc(t('modReportsDesc')) + '</p>' +
        '<button type="button" class="btn btn-outline btn-sm" data-nav="home">&larr; ' + esc(t('backToHome')) + '</button>' +
      '</div>';
  }
  global.SS_MOD_REPORTS = { render };
})(window);

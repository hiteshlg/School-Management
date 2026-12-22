(function (global) {
  'use strict';
  function render(container) {
    const { t, esc } = global.SS_I18N;
    container.innerHTML =
      '<div class="phase-placeholder">' +
        '<div class="phase-placeholder-icon">🏆</div>' +
        '<span class="badge badge-teal">' + esc(t('phase5Label')) + '</span>' +
        '<h2>' + esc(t('navResult')) + '</h2>' +
        '<p>' + esc(t('modResultDesc')) + '</p>' +
        '<button type="button" class="btn btn-outline btn-sm" data-nav="home">&larr; ' + esc(t('backToHome')) + '</button>' +
      '</div>';
  }
  global.SS_MOD_RESULT = { render };
})(window);

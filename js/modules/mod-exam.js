(function (global) {
  'use strict';
  function render(container) {
    const { t, esc } = global.SS_I18N;
    container.innerHTML =
      '<div class="phase-placeholder">' +
        '<div class="phase-placeholder-icon"><svg width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></div>' +
        '<span class="badge badge-teal">' + esc(t('phase4Label')) + '</span>' +
        '<h2>' + esc(t('navExam')) + '</h2>' +
        '<p>' + esc(t('step4Desc')) + '</p>' +
        '<button type="button" class="btn btn-outline btn-sm" data-nav="home">&larr; ' + esc(t('backToHome')) + '</button>' +
      '</div>';
  }
  global.SS_MOD_EXAM = { render };
})(window);

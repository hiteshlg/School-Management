(function (global) {
  'use strict';
  function render(container) {
    const { t, esc } = global.SS_I18N;
    const st = global.SS_STORE.getState();
    const isOffline = global.SS_AUTH.isOfflineLocal();
    const udise = isOffline ? t('syncLocalOnly') : ((st && st.udiseCode) || global.SS_AUTH.getCurrentUdise());
    const syncedAt = st && st.lastSyncedAt ? new Date(st.lastSyncedAt).toLocaleString() : '—';

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title">' + esc(t('settingQuickAccount')) + '</h3><p class="card-subtitle">' + esc(t('settingQuickAccountDesc')) + '</p></div>' +
            '<span class="badge badge-teal">' + esc(t('phase2Label')) + '</span>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border-soft);">' +
              '<div>' +
                '<div style="font-size:12px;color:var(--text-muted);font-weight:600;">' + esc(t('udiseLabel')) + '</div>' +
                '<div style="font-size:18px;font-weight:700;color:var(--navy-800);letter-spacing:0.03em;">' + esc(udise) + '</div>' +
                (!isOffline ? '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Last Cloud Sync: ' + esc(syncedAt) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                (!isOffline ? '<button type="button" id="btn-p1-test-sync" class="btn btn-teal btn-sm">' + esc(t('btnSyncNow')) + '</button>' : '') +
                '<button type="button" data-action="logout" class="btn btn-danger-soft btn-sm">' + esc(isOffline ? t('btnSwitchToCloud') : t('btnLogout')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const syncBtn = document.getElementById('btn-p1-test-sync');
    if (syncBtn) {
      syncBtn.addEventListener('click', async function () {
        syncBtn.disabled = true;
        const sess = global.SS_AUTH.getSession();
        if (sess && !isOffline) {
          await global.SS_STORE.hydrateFromCloud(global.SS_AUTH.getClient(), sess.user.id, udise);
          if (global.SS_STORE.getSyncStatus() === 'synced') {
            global.SS_UI.showToast(t('syncSuccessMsg'), 'success');
          } else {
            global.SS_UI.showToast(t('syncFailMsg'), 'error');
          }
          render(container);
        }
        syncBtn.disabled = false;
      });
    }
  }
  global.SS_MOD_SETTING = { render };
})(window);

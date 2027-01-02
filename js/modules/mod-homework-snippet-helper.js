/* ==========================================================================
   STANDALONE HELPER: 1-TAP WHATSAPP DAILY HOMEWORK SNIPPET (આજનું ગૃહકાર્ય)
   - Matches clean Gujarati WhatsApp parent-group format:
       📅 તારીખ :: DD/MM/YYYY (વાર)
       "સુવિચાર"
       📚 આજનું ગૃહકાર્ય
       ⭕ ધોરણ 10 / ધોરણ 9 ... (1. Task. *(વિષય)*)
       🔆 નોંધ :: (optional)
   - Auto-pulls active classes & mapped subjects from SS_STORE
   - Zero SQL changes (UDISE-scoped localStorage draft persistence)
   ========================================================================== */
(function (global) {
  'use strict';

  const GU_DAYS = ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર'];

  const SUVICHAR_LIST = [
    'નિર્ણયમાં મક્કમતા, વ્યવહારમાં ચોકસાઈ તેમજ સમજણ પાક્કી એ જ ફરજ સાચી.',
    'નિયમિત અભ્યાસ અને સતત મહેનત જ સફળતાની સાચી ચાવી છે.',
    'શિક્ષણ એ સૌથી શક્તિશાળી શસ્ત્ર છે, જેનાથી તમે વિશ્વને બદલી શકો છો.',
    'આજની નાની મહેનત આવતીકાલની મોટી સફળતાનો પાયો નાખે છે.',
    'સમયની કદર કરનાર વિદ્યાર્થી જીવનમાં હંમેશા આગળ રહે છે.',
    'વિદ્યા વિનયથી શોભે છે — સારા સંસ્કાર અને અભ્યાસ બંને સાથે વિકસાવો.',
    'પ્રયત્ન કરવાનું ક્યારેય ન છોડો, કારણ કે દરેક ભૂલ આપણને નવું શીખવે છે.',
    'શિસ્ત, નિયમિતતા અને એકાગ્રતા — આ ત્રણ ગુણો શ્રેષ્ઠ વિદ્યાર્થીની ઓળખ છે.',
    'જે વિદ્યાર્થી દરરોજ થોડું નવું શીખે છે, તેને પરીક્ષાનો ડર ક્યારેય નથી લાગતો.',
    'વાંચનથી વિચાર સમૃદ્ધ થાય છે અને લખાણથી સમજણ પાક્કી થાય છે.',
    'મહેનતનો કોઈ વિકલ્પ નથી; સાચા દિલથી કરેલો પરિશ્રમ ક્યારેય વ્યર્થ જતો નથી.',
    'આત્મવિશ્વાસ અને સકારાત્મક વિચાર એ અડધી સફળતા સમાન છે.'
  ];

  const FALLBACK_SUBJECTS = [
    'ગુજરાતી', 'ગણિત', 'વિજ્ઞાન', 'અંગ્રેજી', 'સામાજિક વિજ્ઞાન',
    'સંસ્કૃત', 'હિન્દી', 'કમ્પ્યુટર', 'ચિત્રકામ', 'શારીરિક શિક્ષણ'
  ];

  const NOTE_PRESETS = [
    { chip: '✅ નિયમિત હાજરી', txt: 'દરેક વિદ્યાર્થીએ દરરોજ સમયસર અને નિયમિત શાળામાં હાજર રહેવું.' },
    { chip: '📝 ટેસ્ટ તૈયારી',  txt: 'આવનાર એકમ કસોટી / ટેસ્ટની પૂરી તૈયારી કરીને નોટબુક સાથે લાવવી.' },
    { chip: '👔 ગણવેશ & નોટબુક', txt: 'દરેક વિદ્યાર્થીએ સ્વચ્છ ગણવેશ અને વિષયવાર નોટબુક અચૂક સાથે લાવવી.' }
  ];

  function escHtml(v) {
    return (global.SS_I18N && global.SS_I18N.esc) ? global.SS_I18N.esc(v) : String(v == null ? '' : v);
  }

  function todayIso() {
    if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.todayIso === 'function') {
      return global.SS_OPS_CALC.todayIso();
    }
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function formatDateWithGuDay(iso) {
    const s = String(iso || todayIso()).slice(0, 10);
    const p = s.split('-').map(Number);
    if (p.length !== 3) return s;
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    const dayName = GU_DAYS[d.getUTCDay()] || '';
    const dStr = String(p[2]).padStart(2, '0') + '/' + String(p[1]).padStart(2, '0') + '/' + p[0];
    return dStr + (dayName ? (' (' + dayName + ')') : '');
  }

  function getDaySeedIndex(iso) {
    const p = String(iso || todayIso()).slice(0, 10).split('-').map(Number);
    if (p.length !== 3) return 0;
    return (p[0] + p[1] * 31 + p[2]) % SUVICHAR_LIST.length;
  }

  function storageKey(st) {
    const u = (st && st.udiseCode) || (st && st.school && st.school.udise_code) || 'local';
    const pref = (global.SS_CONFIG && global.SS_CONFIG.STORAGE_PREFIX) || 'ss_suite_';
    return pref + u + '_hw_snippet_v1';
  }

  function getClassDisplayLabel(cls, multiDivMap) {
    if (!cls) return 'ધોરણ';
    const std = String(cls.standard || '');
    const div = String(cls.division || '').trim();
    const stream = String(cls.stream || '').trim();
    let lbl = 'ધોરણ ' + std;
    if (div && (multiDivMap[std] || 0) > 1) lbl += ' (' + div + ')';
    if (stream) lbl += ' - ' + stream;
    return lbl;
  }

  function getClassSubjects(st, clsId) {
    const subById = {};
    (st.subjects || []).forEach(function (s) { subById[s.id] = s; });
    const mapped = (st.class_subject_map || [])
      .filter(function (m) { return m.class_id === clsId && subById[m.subject_id]; })
      .map(function (m) {
        const s = subById[m.subject_id];
        return s.name_gu || s.name_en || '';
      })
      .filter(Boolean);
    if (mapped.length) return mapped;
    const allSubs = (st.subjects || []).map(function (s) { return s.name_gu || s.name_en || ''; }).filter(Boolean);
    return allSubs.length ? allSubs : FALLBACK_SUBJECTS;
  }

  function buildSnippetText(draft, classes, multiDivMap) {
    const lines = [];
    lines.push('📅 *તારીખ :: ' + formatDateWithGuDay(draft.date) + '*');

    if (draft.use_quote && String(draft.quote || '').trim()) {
      const q = String(draft.quote || '').trim().replace(/^["“”]+|["“”]+$/g, '');
      lines.push('');
      lines.push('"' + q + '"');
    }

    const hwBlocks = [];
    classes.forEach(function (cls) {
      const rawItems = (draft.byClass && draft.byClass[cls.id]) || [];
      const valid = rawItems.filter(function (it) { return String(it.task || '').trim().length > 0; });
      if (!valid.length) return;
      const block = [];
      block.push('⭕ *' + getClassDisplayLabel(cls, multiDivMap) + '*');
      valid.forEach(function (it, idx) {
        const t = String(it.task || '').trim();
        const sub = String(it.subject || '').trim();
        block.push('');
        block.push((idx + 1) + '. ' + t + (sub ? (' *(' + sub + ')*') : ''));
      });
      hwBlocks.push(block.join('\n'));
    });

    if (hwBlocks.length) {
      lines.push('');
      lines.push('📚 *આજનું ગૃહકાર્ય*');
      hwBlocks.forEach(function (b) {
        lines.push('');
        lines.push(b);
      });
    }

    if (String(draft.note || '').trim()) {
      lines.push('');
      lines.push('🔆 *નોંધ ::*');
      lines.push('');
      lines.push(String(draft.note || '').trim());
    }

    return lines.join('\n');
  }

  function openHomeworkSnippetModal(st, opts) {
    const o = opts || {};
    const rawClasses = ((st && st.classes) || []).slice();
    // Sort higher standard first (like 10 then 9, matching user's daily WhatsApp pattern)
    const classes = rawClasses.sort(function (a, b) {
      const diff = (parseInt(b.standard, 10) || 0) - (parseInt(a.standard, 10) || 0);
      if (diff !== 0) return diff;
      return String(a.division || '').localeCompare(String(b.division || ''));
    });

    const multiDivMap = {};
    classes.forEach(function (c) {
      const k = String(c.standard || '');
      multiDivMap[k] = (multiDivMap[k] || 0) + 1;
    });

    const today = todayIso();
    let savedPrev = null;
    try {
      const raw = localStorage.getItem(storageKey(st));
      if (raw) savedPrev = JSON.parse(raw);
    } catch (e) { savedPrev = null; }

    let quoteIdx = getDaySeedIndex(today);
    const initByClass = {};
    classes.forEach(function (c) {
      const subs = getClassSubjects(st, c.id);
      if (savedPrev && savedPrev.date === today && savedPrev.byClass && Array.isArray(savedPrev.byClass[c.id]) && savedPrev.byClass[c.id].length) {
        initByClass[c.id] = JSON.parse(JSON.stringify(savedPrev.byClass[c.id]));
      } else {
        initByClass[c.id] = [{ task: '', subject: subs[0] || '' }];
      }
    });

    // If single-class focus was requested, prioritize that class at the top
    if (o.focusClassId) {
      classes.sort(function (a, b) {
        if (a.id === o.focusClassId) return -1;
        if (b.id === o.focusClassId) return 1;
        return 0;
      });
    }

    const draft = {
      date: (savedPrev && savedPrev.date === today) ? savedPrev.date : today,
      use_quote: savedPrev && savedPrev.use_quote !== undefined ? Boolean(savedPrev.use_quote) : true,
      quote: (savedPrev && savedPrev.date === today && savedPrev.quote) ? savedPrev.quote : SUVICHAR_LIST[quoteIdx],
      byClass: initByClass,
      note: (savedPrev && savedPrev.date === today && savedPrev.note) ? savedPrev.note : ''
    };

    const modalBox = document.querySelector('#app-modal .modal-box');
    const prevMaxW = modalBox ? modalBox.style.maxWidth : '';
    if (modalBox) modalBox.style.maxWidth = '740px';

    function restoreWidth() {
      if (modalBox) modalBox.style.maxWidth = prevMaxW || '600px';
    }

    function persistLocal() {
      try {
        localStorage.setItem(storageKey(st), JSON.stringify({
          date: draft.date,
          use_quote: draft.use_quote,
          quote: draft.quote,
          byClass: draft.byClass,
          note: draft.note,
          saved_at: new Date().toISOString()
        }));
      } catch (e) { /* ignore */ }
    }

    function syncFromDom() {
      const dEl = document.getElementById('hw-date');
      if (dEl && dEl.value) draft.date = dEl.value;
      const uqEl = document.getElementById('hw-use-quote');
      if (uqEl) draft.use_quote = uqEl.checked;
      const qEl = document.getElementById('hw-quote');
      if (qEl) draft.quote = qEl.value;
      const nEl = document.getElementById('hw-note');
      if (nEl) draft.note = nEl.value;

      classes.forEach(function (cls) {
        const rows = document.querySelectorAll('[data-hw-row="' + cls.id + '"]');
        if (rows.length) {
          const items = [];
          rows.forEach(function (r) {
            const tInp = r.querySelector('.hw-task-inp');
            const sInp = r.querySelector('.hw-sub-inp');
            items.push({
              task: tInp ? tInp.value : '',
              subject: sInp ? sInp.value : ''
            });
          });
          draft.byClass[cls.id] = items;
        }
      });
      persistLocal();
    }

    function updatePreviewOnly() {
      const pre = document.getElementById('hw-live-preview');
      if (pre) pre.textContent = buildSnippetText(draft, classes, multiDivMap);
    }

    function renderModal() {
      const previewTxt = buildSnippetText(draft, classes, multiDivMap);

      const classBlocksHtml = classes.length
        ? classes.map(function (cls) {
            const lbl = getClassDisplayLabel(cls, multiDivMap);
            const subs = getClassSubjects(st, cls.id);
            const dlId = 'hw-sub-dl-' + cls.id;
            const items = draft.byClass[cls.id] || [{ task: '', subject: subs[0] || '' }];

            const rowsHtml = items.map(function (it, idx) {
              return '<div data-hw-row="' + escHtml(cls.id) + '" style="display:grid;grid-template-columns:24px 1fr 145px 34px;gap:6px;align-items:center;">' +
                '<span style="font-size:12px;font-weight:700;color:var(--navy-800);text-align:center;">' + (idx + 1) + '.</span>' +
                '<input type="text" class="input-control hw-task-inp" style="height:36px;font-size:13px;" value="' + escHtml(it.task) + '" placeholder="દા.ત., પ્રકરણ-3 સ્વાધ્યાય લખી લાવવું." />' +
                '<input type="text" class="input-control hw-sub-inp" list="' + escHtml(dlId) + '" style="height:36px;font-size:12.5px;" value="' + escHtml(it.subject) + '" placeholder="વિષય" />' +
                '<button type="button" class="btn btn-danger-soft btn-sm" style="height:34px;padding:0;" data-hw-del-row="' + escHtml(cls.id) + '|' + idx + '" title="દૂર કરો">×</button>' +
              '</div>';
            }).join('');

            return '<div class="sub-box stack-sm" style="background:#F8FAFC;">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
                '<strong style="font-size:13px;color:var(--navy-800);">⭕ ' + escHtml(lbl) + '</strong>' +
                '<button type="button" class="chip-preset" data-hw-add-row="' + escHtml(cls.id) + '">➕ વિષય ઉમેરો</button>' +
              '</div>' +
              '<datalist id="' + escHtml(dlId) + '">' + subs.map(function (s) { return '<option value="' + escHtml(s) + '"></option>'; }).join('') + '</datalist>' +
              '<div class="stack-sm">' + rowsHtml + '</div>' +
            '</div>';
          }).join('')
        : '<div class="empty-inline-box"><strong>પહેલા સ્ટાફ અને વિષય વિભાગમાં ધોરણ ઉમેરો.</strong></div>';

      const bodyHtml =
        '<div class="stack-md">' +
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">📅 તારીખ (ઓટો વાર સાથે)</label>' +
              '<input type="date" id="hw-date" class="input-control" value="' + escHtml(draft.date) + '" /></div>' +
            '<div class="field-group" style="justify-content:flex-end;">' +
              '<div class="btn-row" style="justify-content:flex-end;">' +
                (savedPrev ? '<button type="button" id="btn-hw-load-prev" class="btn btn-soft btn-sm">♻️ છેલ્લું લાવો</button>' : '') +
                '<button type="button" id="btn-hw-clear" class="btn btn-outline btn-sm">🗑️ સાફ કરો</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="sub-box stack-sm">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<label class="check-pill" style="margin:0;"><input type="checkbox" id="hw-use-quote"' + (draft.use_quote ? ' checked' : '') + ' /> <strong>✨ આજનો સુવિચાર ઉમેરો</strong></label>' +
              '<button type="button" id="btn-hw-next-quote" class="chip-preset">🔄 નવો સુવિચાર</button>' +
            '</div>' +
            (draft.use_quote
              ? '<input type="text" id="hw-quote" class="input-control" style="height:38px;font-size:13px;" value="' + escHtml(draft.quote) + '" placeholder="સુવિચાર લખો..." />'
              : '') +
          '</div>' +

          '<div class="stack-sm">' + classBlocksHtml + '</div>' +

          '<div class="sub-box stack-sm">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<label class="field-label" style="margin:0;">🔆 ખાસ નોંધ (વૈકલ્પિક — ખાલી રાખશો તો મેસેજમાં નહીં આવે)</label>' +
              '<div class="btn-row">' +
                NOTE_PRESETS.map(function (np, i) {
                  return '<button type="button" class="chip-preset hw-note-preset" data-idx="' + i + '" style="font-size:11px;padding:3px 7px;">' + escHtml(np.chip) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<textarea id="hw-note" rows="2" class="textarea-control" placeholder="દા.ત., આવનાર સ્વાતંત્ર્ય દિનની ઉજવણીના ભાગરૂપે...">' + escHtml(draft.note) + '</textarea>' +
          '</div>' +

          '<div class="sub-box stack-sm" style="background:#ECFDF5;border:1.5px solid #A7F3D0;">' +
            '<div style="font-size:12px;font-weight:700;color:#065F46;">💬 WhatsApp સંદેશ પ્રિવ્યૂ (ઓટો ફોર્મેટ)</div>' +
            '<pre id="hw-live-preview" style="margin:0;white-space:pre-wrap;font-family:inherit;font-size:12.5px;line-height:1.55;color:#0F172A;max-height:170px;overflow:auto;">' + escHtml(previewTxt) + '</pre>' +
          '</div>' +
        '</div>';

      const footHtml =
        '<button type="button" id="btn-hw-close" class="btn btn-outline btn-sm">બંધ કરો</button>' +
        '<button type="button" id="btn-hw-copy" class="btn btn-teal btn-sm">📋 WhatsApp કોપી</button>' +
        '<button type="button" id="btn-hw-wa" class="btn btn-primary btn-sm">💬 WhatsApp માં ખોલો</button>';

      global.SS_UI.openModal('📚 આજનું ગૃહકાર્ય — 1-Tap WhatsApp સ્નિપેટ', bodyHtml, footHtml);

      const closeBtn = document.getElementById('btn-hw-close');
      if (closeBtn) closeBtn.addEventListener('click', function () { restoreWidth(); global.SS_UI.closeModal(); });
      document.querySelectorAll('#app-modal [data-close-modal]').forEach(function (el) {
        el.addEventListener('click', restoreWidth, { once: true });
      });
      const appModalEl = document.getElementById('app-modal');
      if (appModalEl && !appModalEl._hwBackdropBound) {
        appModalEl._hwBackdropBound = true;
        appModalEl.addEventListener('click', function (ev) {
          if (ev.target === appModalEl) restoreWidth();
        });
      }

      // Live input listeners
      ['hw-date', 'hw-quote', 'hw-note'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', function () { syncFromDom(); updatePreviewOnly(); });
      });
      const uqChk = document.getElementById('hw-use-quote');
      if (uqChk) uqChk.addEventListener('change', function () { syncFromDom(); renderModal(); });

      document.querySelectorAll('.hw-task-inp, .hw-sub-inp').forEach(function (el) {
        el.addEventListener('input', function () { syncFromDom(); updatePreviewOnly(); });
      });

      const nextQBtn = document.getElementById('btn-hw-next-quote');
      if (nextQBtn) {
        nextQBtn.addEventListener('click', function () {
          syncFromDom();
          quoteIdx = (quoteIdx + 1) % SUVICHAR_LIST.length;
          draft.quote = SUVICHAR_LIST[quoteIdx];
          draft.use_quote = true;
          persistLocal();
          renderModal();
        });
      }

      document.querySelectorAll('[data-hw-add-row]').forEach(function (b) {
        b.addEventListener('click', function () {
          syncFromDom();
          const cid = b.getAttribute('data-hw-add-row');
          const subs = getClassSubjects(st, cid);
          const arr = draft.byClass[cid] || [];
          const nextSub = subs[arr.length % subs.length] || '';
          arr.push({ task: '', subject: nextSub });
          draft.byClass[cid] = arr;
          persistLocal();
          renderModal();
        });
      });

      document.querySelectorAll('[data-hw-del-row]').forEach(function (b) {
        b.addEventListener('click', function () {
          syncFromDom();
          const parts = b.getAttribute('data-hw-del-row').split('|');
          const cid = parts[0];
          const idx = Number(parts[1]);
          const arr = (draft.byClass[cid] || []).slice();
          if (arr.length > 1) arr.splice(idx, 1);
          else arr[0] = { task: '', subject: arr[0] ? arr[0].subject : '' };
          draft.byClass[cid] = arr;
          persistLocal();
          renderModal();
        });
      });

      document.querySelectorAll('.hw-note-preset').forEach(function (b) {
        b.addEventListener('click', function () {
          const np = NOTE_PRESETS[Number(b.getAttribute('data-idx'))];
          if (!np) return;
          const el = document.getElementById('hw-note');
          if (el) {
            el.value = el.value.trim() ? (el.value.trim() + '\n' + np.txt) : np.txt;
            syncFromDom();
            updatePreviewOnly();
          }
        });
      });

      const loadPrevBtn = document.getElementById('btn-hw-load-prev');
      if (loadPrevBtn && savedPrev) {
        loadPrevBtn.addEventListener('click', function () {
          if (savedPrev.quote) draft.quote = savedPrev.quote;
          if (savedPrev.note) draft.note = savedPrev.note;
          if (savedPrev.byClass) {
            classes.forEach(function (c) {
              if (Array.isArray(savedPrev.byClass[c.id]) && savedPrev.byClass[c.id].length) {
                draft.byClass[c.id] = JSON.parse(JSON.stringify(savedPrev.byClass[c.id]));
              }
            });
          }
          persistLocal();
          global.SS_UI.showToast('♻️ છેલ્લું સેવ કરેલું ગૃહકાર્ય લોડ થયું!', 'info');
          renderModal();
        });
      }

      const clrBtn = document.getElementById('btn-hw-clear');
      if (clrBtn) {
        clrBtn.addEventListener('click', function () {
          classes.forEach(function (c) {
            const subs = getClassSubjects(st, c.id);
            draft.byClass[c.id] = [{ task: '', subject: subs[0] || '' }];
          });
          draft.note = '';
          persistLocal();
          renderModal();
        });
      }

      const copyBtn = document.getElementById('btn-hw-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', async function () {
          syncFromDom();
          const txt = buildSnippetText(draft, classes, multiDivMap);
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(txt);
            } else {
              const ta = document.createElement('textarea');
              ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
              document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
            }
            global.SS_UI.showToast('📋 આજનું ગૃહકાર્ય WhatsApp માટે કોપી થયું!', 'success');
          } catch (err) {
            global.SS_UI.showToast('કોપી કરવામાં મુશ્કેલી આવી.', 'error');
          }
        });
      }

      const waBtn = document.getElementById('btn-hw-wa');
      if (waBtn) {
        waBtn.addEventListener('click', function () {
          syncFromDom();
          const txt = buildSnippetText(draft, classes, multiDivMap);
          window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener,noreferrer');
        });
      }
    }

    renderModal();
  }

  global.SS_HW_SNIPPET = {
    openHomeworkSnippetModal: openHomeworkSnippetModal
  };
})(window);

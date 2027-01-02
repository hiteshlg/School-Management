/* ==========================================================================
   STANDALONE HELPER: SCHOOL LETTER PAD & OFFICIAL CORRESPONDENCE (+પત્ર વ્યવહાર કરો)
   - 7-Box Gujarati Letter Composer (સંબોધન, સરનામું, વિષય, સંદર્ભ, સંદેશ, નકલ રવાના, બિડાણ)
   - Unified Outward Numbering (YYYY-YY/01) via SS_OPS_CALC.nextOutwardNo
   - Auto-Logs to Principal Desk -> જાવક રજિસ્ટર (prn_circulars, direction: OUTWARD)
   - Reopen/Edit saved letters (no duplicate outward numbers) & 1-Click Clone
   - Optional Digital Signature toggle + Normal/Compact 1-Page Fit + Blank Letterhead PDF
   - Zero SQL changes; Strictly ZERO app credits inside exported PDFs
   ========================================================================== */
(function (global) {
  'use strict';

  const GU_DIGITS = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];

  function toGuNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return GU_DIGITS[Number(d)]; });
  }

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

  function fmtGuDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return '______ / ______ / 20____';
    const p = String(iso).slice(0, 10).split('-');
    return p[2] + ' / ' + p[1] + ' / ' + p[0];
  }

  function blankLine(val, widthPx) {
    const s = String(val || '').trim();
    if (s) return '<strong>' + escHtml(s) + '</strong>';
    return '<span style="display:inline-block;min-width:' + (widthPx || 100) + 'px;border-bottom:1px dotted #475569;">&nbsp;</span>';
  }

  function getRecipientPresets(meta) {
    const tal = (meta && meta.taluka) ? ('તા. ' + meta.taluka) : 'તાલુકો ______';
    const dist = (meta && meta.district) ? ('જિ. ' + meta.district) : 'જિલ્લો ______';
    return [
      { chip: '🏛️ DEO કચેરી',   sal: 'માનનીય જિલ્લા શિક્ષણાધિકારીશ્રી (DEO),', addr: 'જિલ્લા શિક્ષણાધિકારીશ્રીની કચેરી,\n' + dist },
      { chip: '🏢 મામલતદારશ્રી', sal: 'માનનીય મામલતદારશ્રી,',                     addr: 'મામલતદારશ્રીની કચેરી,\n' + tal + ', ' + dist },
      { chip: '🏢 TDO કચેરી',   sal: 'માનનીય તાલુકા વિકાસ અધિકારીશ્રી (TDO),',  addr: 'તાલુકા પંચાયત કચેરી,\n' + tal + ', ' + dist },
      { chip: '🏦 બેંક મેનેજર',  sal: 'માનનીય શાખા પ્રબંધકશ્રી,',                 addr: 'બેંકનું નામ અને શાખા,\n' + tal + ', ' + dist },
      { chip: '🚌 GSRTC ડેપો',  sal: 'માનનીય ડેપો મેનેજરશ્રી,',                  addr: 'ગુજરાત રાજ્ય માર્ગ વાહન વ્યવહાર નિગમ (GSRTC),\n' + tal + ', ' + dist },
      { chip: '🏫 TPEO / BRC',  sal: 'માનનીય તાલુકા પ્રાથમિક શિક્ષણાધિકારીશ્રી / BRC કો-ઓર્ડિનેટરશ્રી,', addr: 'BRC ભવન,\n' + tal + ', ' + dist },
      { chip: '🏘️ ગ્રામ પંચાયત', sal: 'માનનીય સરપંચશ્રી / તલાટી કમ મંત્રીશ્રી,',  addr: 'ગ્રામ પંચાયત કચેરી,\n' + ((meta && meta.village) ? ('મુ. ' + meta.village + ', ') : '') + tal + ', ' + dist }
    ];
  }

  function getCopyPresets(meta) {
    const dist = (meta && meta.district) ? (', ' + meta.district) : '';
    return [
      { chip: '+ DEO કચેરી',    line: 'માનનીય જિલ્લા શિક્ષણાધિકારીશ્રી (DEO) કચેરી' + dist + ' તરફ જાણ અર્થે.' },
      { chip: '+ પગાર શાખા',    line: 'પગાર અને હિસાબી શાખા, DEO કચેરી' + dist + ' તરફ આગળની કાર્યવાહી અર્થે.' },
      { chip: '+ BRC / CRC',    line: 'BRC / CRC કો-ઓર્ડિનેટરશ્રી તરફ જાણ અર્થે.' },
      { chip: '+ સંબંધિત સ્ટાફ', line: 'સંબંધિત શિક્ષકશ્રી / કર્મચારીશ્રી તરફ જાણ તથા અમલ અર્થે.' },
      { chip: '+ ઓફિસ ફાઈલ',   line: 'શાળાની ઓફિસ ફાઈલ / કચેરી નકલ.' }
    ];
  }

  /* ---------- SHARED ZERO-SQL PERSISTENCE (REUSES PROTECTED _staff_joining BUCKET) ---------- */
  function readStore(st) {
    const raw = st && st.school && st.school.remark_templates && st.school.remark_templates._staff_joining;
    const baseMeta = {
      school_type: 'GOVT',
      trust_name: '',
      village: '',
      taluka: '',
      district: '',
      phone: '',
      email: ''
    };
    if (!raw || typeof raw !== 'object') {
      return { version: 1, school_meta: baseMeta, records: {}, letters: [] };
    }
    return {
      version: 1,
      school_meta: Object.assign(baseMeta, raw.school_meta || {}),
      records: (raw.records && typeof raw.records === 'object') ? raw.records : {},
      letters: Array.isArray(raw.letters) ? raw.letters : []
    };
  }

  function writeStore(st, nextObj) {
    if (!st || !st.school || !global.SS_STORE) return;
    const curRt = (st.school.remark_templates && typeof st.school.remark_templates === 'object')
      ? st.school.remark_templates
      : { en: {}, gu: {} };
    // Keep up to 60 most recent letters to keep payload light & fast
    const trimmedLetters = Array.isArray(nextObj.letters) ? nextObj.letters.slice(0, 60) : [];
    const nextRt = Object.assign({}, curRt, {
      _staff_joining: {
        version: 1,
        school_meta: nextObj.school_meta || {},
        records: nextObj.records || {},
        letters: trimmedLetters
      }
    });
    global.SS_STORE.updateSchool({ remark_templates: nextRt });
  }

  function findLetterForCircular(st, circId, refNo) {
    const s = readStore(st);
    const list = s.letters || [];
    if (circId) {
      const hit = list.find(function (x) { return x.circular_id === circId; });
      if (hit) return hit;
    }
    if (refNo) {
      const clean = String(refNo).trim();
      const hit2 = list.find(function (x) { return String(x.outward_no || '').trim() === clean; });
      if (hit2) return hit2;
    }
    return null;
  }

  function getNextOutward(st) {
    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.nextOutwardNo === 'function') {
      return global.SS_OPS_CALC.nextOutwardNo(st, ay);
    }
    return ay + '/01';
  }

  function formatLinesHtml(rawText, autoNumber) {
    const lines = String(rawText || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return '';
    if (!autoNumber || lines.length === 1) {
      return lines.map(function (ln) { return '<div>' + escHtml(ln) + '</div>'; }).join('');
    }
    return lines.map(function (ln, idx) {
      const alreadyNum = /^(\([૦-૯0-9]+\)|[૦-૯0-9]+[.)])/.test(ln);
      return '<div>' + (alreadyNum ? '' : ('(' + toGuNum(idx + 1) + ') ')) + escHtml(ln) + '</div>';
    }).join('');
  }

  /* ---------- A4 GUJARATI OFFICIAL LETTER PDF GENERATOR (ZERO APP CREDITS) ---------- */
  async function exportLetterPdf(st, draft, opts) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      global.SS_UI.showToast('PDF એન્જિન ઉપલબ્ધ નથી.', 'error');
      return;
    }
    const isBlank = Boolean(opts && opts.blank);
    const school = st.school || {};
    const logoUrl = (school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (!isBlank && draft.include_sign && school.principal_sign_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path)
      : '';
    const saraswatiUrl = (global.SS_OPS_PDF && typeof global.SS_OPS_PDF.getSaraswatiDataUrl === 'function')
      ? await global.SS_OPS_PDF.getSaraswatiDataUrl()
      : './assets/saraswati.png';

    const sName = school.school_name_gu || school.school_name_en || 'શાળાનું નામ';
    const subTitle = school.subtitle_gu || school.subtitle_en || '';
    const addrParts = [
      school.address_gu || school.address_en || draft.village,
      draft.taluka ? ('તા. ' + draft.taluka) : '',
      draft.district ? ('જિ. ' + draft.district) : ''
    ].filter(Boolean);
    const addrLine = addrParts.join(', ');
    const contactParts = [
      'UDISE કોડ : ' + (school.udise_code || '___________'),
      school.gseb_index_no ? ('ઇન્ડેક્સ નં. : ' + school.gseb_index_no) : '',
      draft.school_phone ? ('ફોન : ' + draft.school_phone) : '',
      draft.school_email ? ('ઈમેલ : ' + draft.school_email) : ''
    ].filter(Boolean).join(' &nbsp;|&nbsp; ');

    const isCompact = draft.font_mode === 'compact';
    const bodyFont = isCompact ? '10.2px' : '11.4px';
    const bodyLine = isCompact ? '1.46' : '1.62';
    const sheetPad = isCompact ? '18px 24px' : '22px 28px';

    const iconH = (subTitle && addrLine) ? '64px' : (subTitle || addrLine) ? '58px' : '48px';
    const leftLogoSlot = logoUrl
      ? '<img src="' + logoUrl + '" style="height:' + iconH + ';width:' + iconH + ';object-fit:contain;flex-shrink:0;" />'
      : '<div style="width:' + iconH + ';flex-shrink:0;"></div>';
    const rightIconSlot = '<img src="' + saraswatiUrl + '" style="height:' + iconH + ';width:auto;max-width:' + iconH + ';object-fit:contain;flex-shrink:0;" />';
    const letterhead =
      '<div style="border-bottom:2px solid #1E3A5F;padding-bottom:8px;margin-bottom:' + (isCompact ? '10px' : '14px') + ';">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:24px;padding:0 24px;">' +
          leftLogoSlot +
          '<div style="flex:1;text-align:center;padding:0 10px;">' +
            '<div style="font-size:16.5px;font-weight:700;color:#1E3A5F;line-height:1.18;">' + escHtml(sName) + '</div>' +
            (subTitle ? '<div style="font-size:10px;font-weight:600;color:#0F766E;margin-top:1px;">' + escHtml(subTitle) + '</div>' : '') +
            (addrLine ? '<div style="font-size:10.2px;color:#334155;margin-top:2px;">સરનામું : ' + escHtml(addrLine) + '</div>' : '') +
            '<div style="font-size:9.3px;color:#475569;margin-top:2px;">' + escHtml(contactParts) + '</div>' +
          '</div>' +
          rightIconSlot +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:6px;border-top:1px dashed #94A3B8;font-size:10.8px;color:#0F172A;">' +
          '<div>જાવક નં. : ' + blankLine(isBlank ? '' : draft.outward_no, 125) + '</div>' +
          '<div>તારીખ : ' + blankLine(isBlank ? '' : (draft.letter_date ? fmtGuDate(draft.letter_date) : ''), 105) + '</div>' +
        '</div>' +
      '</div>';

    const pDesig = school.principal_desig_gu || 'આચાર્યશ્રી';
    const pName = school.principal_name_gu || school.principal_name_en || '';

    let innerBody = '';
    if (isBlank) {
      innerBody =
        '<div style="flex:1;"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:24px;">' +
          '<div style="font-size:10.5px;color:#334155;">સ્થળ : ' + blankLine(draft.village, 110) + '</div>' +
          '<div style="text-align:center;min-width:205px;">' +
            '<div style="font-size:10.8px;color:#1E293B;margin-bottom:4px;">આપનો / આપની વિશ્વાસુ,</div>' +
            '<div style="height:40px;"></div>' +
            '<div style="border-top:1px solid #334155;padding-top:4px;font-size:10.2px;font-weight:700;color:#1E3A5F;">' + escHtml(pDesig) + 'ની સહી અને શાળાનો ગોળ સિક્કો</div>' +
          '</div>' +
        '</div>';
    } else {
      const addrLines = String(draft.to_address || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      const refHtml = (draft.use_ref && String(draft.ref_text || '').trim())
        ? ('<div style="margin-top:4px;display:flex;gap:6px;"><strong style="white-space:nowrap;">સંદર્ભ :</strong><div>' + formatLinesHtml(draft.ref_text, true) + '</div></div>')
        : '';

      const paragraphs = String(draft.body_text || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
      const bodyParasHtml = paragraphs.length
        ? paragraphs.map(function (p) {
            return '<p style="margin:0 0 ' + (isCompact ? '7px' : '10px') + ';text-align:justify;text-indent:28px;white-space:pre-line;">' + escHtml(p) + '</p>';
          }).join('')
        : '<div style="min-height:140px;"></div>';

      const bidanHtml = String(draft.enclosures || '').trim()
        ? ('<div style="margin-top:10px;font-size:' + (isCompact ? '9.8px' : '10.5px') + ';line-height:1.48;">' +
            '<strong>બિડાણ :</strong>' +
            '<div style="margin-top:2px;padding-left:6px;">' + formatLinesHtml(draft.enclosures, true) + '</div>' +
          '</div>')
        : '';

      const copyHtml = String(draft.copy_to || '').trim()
        ? ('<div style="margin-top:12px;border-top:1px dashed #94A3B8;padding-top:7px;font-size:' + (isCompact ? '9.6px' : '10.2px') + ';line-height:1.48;">' +
            '<strong>નકલ રવાના (જાણ તથા આગળની કાર્યવાહી અર્થે) :</strong>' +
            '<div style="margin-top:2px;padding-left:6px;">' + formatLinesHtml(draft.copy_to, true) + '</div>' +
          '</div>')
        : '';

      innerBody =
        '<div>' +
          // Box 1 & 2: To + Salutation + Address
          '<div style="margin-bottom:' + (isCompact ? '9px' : '12px') + ';">' +
            '<div><strong>પ્રતિ,</strong></div>' +
            (draft.to_salutation ? ('<div style="font-weight:700;">' + escHtml(draft.to_salutation) + '</div>') : '') +
            addrLines.map(function (ln) { return '<div>' + escHtml(ln) + '</div>'; }).join('') +
          '</div>' +

          // Box 3 & 4: Subject + Optional Reference
          '<div style="margin:' + (isCompact ? '7px 0 10px' : '10px 0 13px') + ';padding:' + (isCompact ? '7px 10px' : '9px 12px') + ';background:#F8FAFC;border-left:3.5px solid #1E3A5F;border-radius:4px;">' +
            '<div style="display:flex;gap:6px;"><strong style="white-space:nowrap;">વિષય :</strong><div style="font-weight:700;color:#1E3A5F;">' + escHtml(draft.subject || '—') + '</div></div>' +
            refHtml +
          '</div>' +

          // Box 5: Salutation + Body Message
          '<div style="margin-bottom:' + (isCompact ? '6px' : '8px') + ';font-weight:600;">' + escHtml(draft.greeting || 'માનનીય સાહેબશ્રી,') + '</div>' +
          bodyParasHtml +

          // Signature & Place Row
          '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-top:' + (isCompact ? '16px' : '24px') + ';">' +
            '<div style="flex:1;">' +
              bidanHtml +
              (draft.village ? ('<div style="margin-top:10px;font-size:' + (isCompact ? '9.8px' : '10.4px') + ';color:#334155;">સ્થળ : <strong>' + escHtml(draft.village) + '</strong></div>') : '') +
            '</div>' +
            '<div style="text-align:center;min-width:205px;">' +
              '<div style="font-size:' + (isCompact ? '10.2px' : '10.8px') + ';color:#1E293B;margin-bottom:4px;">આપનો / આપની વિશ્વાસુ,</div>' +
              '<div style="height:' + (isCompact ? '34px' : '42px') + ';display:flex;align-items:center;justify-content:center;">' +
                (signUrl ? '<img src="' + signUrl + '" style="max-height:36px;max-width:130px;object-fit:contain;" />' : '') +
              '</div>' +
              '<div style="border-top:1px solid #334155;padding-top:3px;font-size:10.2px;font-weight:700;color:#1E3A5F;">' + escHtml(pDesig) + 'ની સહી અને શાળાનો ગોળ સિક્કો</div>' +
              (pName ? ('<div style="font-size:9.2px;color:#475569;margin-top:1px;">(' + escHtml(pName) + ')</div>') : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        copyHtml;
    }

    const sheetFlow = isBlank
      ? 'display:flex;flex-direction:column;justify-content:space-between;'
      : 'display:flex;flex-direction:column;justify-content:flex-start;';
    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:' + sheetPad + ';font-size:' + bodyFont + ';line-height:' + bodyLine + ';color:#0F172A;' + sheetFlow + '">' +
      letterhead + innerBody +
    '</div></div>';

    const rawName = isBlank
      ? ('Blank_Letterhead_' + (school.udise_code || 'School'))
      : ('Letter_' + (draft.outward_no || draft.letter_date || todayIso()));
    const fname = global.SS_PDF.cleanFilename(rawName) + '.pdf';
    const lbl = isBlank ? 'કોરો લેટરપેડ' : ('પત્ર — ' + (draft.outward_no || draft.subject || ''));
    await global.SS_PDF.renderPagesToPdf([{ label: lbl, html: html }], fname, { orientation: 'portrait' });
  }

  /* ---------- INTERACTIVE 7-BOX LETTER COMPOSER MODAL (+પત્ર વ્યવહાર કરો) ---------- */
  function openLetterModal(st, opts) {
    const o = opts || {};
    const store = readStore(st);
    const meta = store.school_meta;
    const today = todayIso();

    const editObj = o.letterId
      ? (store.letters || []).find(function (x) { return x.id === o.letterId; })
      : (o.circularId ? findLetterForCircular(st, o.circularId, o.refNo) : null);

    const isClone = Boolean(o.clone && editObj);
    const isEditing = Boolean(editObj && !isClone);

    const draft = {
      id: isEditing ? editObj.id : '',
      circular_id: isEditing ? (editObj.circular_id || '') : '',
      outward_no: isEditing ? (editObj.outward_no || '') : getNextOutward(st),
      letter_date: isEditing ? (editObj.letter_date || today) : today,
      to_salutation: editObj ? (editObj.to_salutation || '') : '',
      to_address: editObj ? (editObj.to_address || '') : '',
      subject: editObj ? (editObj.subject || '') : '',
      use_ref: editObj ? Boolean(editObj.use_ref) : false,
      ref_text: editObj ? (editObj.ref_text || '') : '',
      greeting: editObj ? (editObj.greeting || 'માનનીય સાહેબશ્રી,') : 'માનનીય સાહેબશ્રી,',
      body_text: editObj ? (editObj.body_text || '') : '',
      copy_to: editObj ? (editObj.copy_to || '') : '',
      enclosures: editObj ? (editObj.enclosures || '') : '',
      auto_log_outward: true,
      include_sign: editObj ? Boolean(editObj.include_sign) : false,
      font_mode: editObj ? (editObj.font_mode || 'normal') : 'normal',
      // Reusable school header contact fields
      village: meta.village || '',
      taluka: meta.taluka || '',
      district: meta.district || '',
      school_phone: meta.phone || '',
      school_email: meta.email || ''
    };

    let showSchoolHeaderEdit = !draft.village && !draft.district;
    let modalView = 'compose'; // 'compose' | 'history'

    const modalBox = document.querySelector('#app-modal .modal-box');
    const prevMaxW = modalBox ? modalBox.style.maxWidth : '';
    if (modalBox) modalBox.style.maxWidth = '760px';

    function restoreWidth() {
      if (modalBox) modalBox.style.maxWidth = prevMaxW || '600px';
    }

    function valOf(id, fb) {
      const el = document.getElementById(id);
      return el ? el.value : fb;
    }

    function syncFromDom() {
      if (modalView !== 'compose') return;
      draft.outward_no = valOf('lp-outno', draft.outward_no).trim();
      draft.letter_date = valOf('lp-date', draft.letter_date) || today;
      draft.to_salutation = valOf('lp-sal', draft.to_salutation).trim();
      draft.to_address = valOf('lp-addr', draft.to_address).trim();
      draft.subject = valOf('lp-subj', draft.subject).trim();
      const refChk = document.getElementById('lp-use-ref');
      if (refChk) draft.use_ref = refChk.checked;
      draft.ref_text = valOf('lp-ref', draft.ref_text).trim();
      draft.greeting = valOf('lp-greet', draft.greeting).trim() || 'માનનીય સાહેબશ્રી,';
      draft.body_text = valOf('lp-body', draft.body_text);
      draft.copy_to = valOf('lp-copy', draft.copy_to).trim();
      draft.enclosures = valOf('lp-enc', draft.enclosures).trim();
      const logChk = document.getElementById('lp-autolog');
      if (logChk) draft.auto_log_outward = logChk.checked;
      const signChk = document.getElementById('lp-sign');
      if (signChk) draft.include_sign = signChk.checked;
      draft.font_mode = valOf('lp-font', draft.font_mode);
      if (showSchoolHeaderEdit) {
        draft.village = valOf('lp-vil', draft.village).trim();
        draft.taluka = valOf('lp-tal', draft.taluka).trim();
        draft.district = valOf('lp-dist', draft.district).trim();
        draft.school_phone = valOf('lp-phone', draft.school_phone).trim();
        draft.school_email = valOf('lp-email', draft.school_email).trim();
      }
    }

    function saveLetterAndOutward(silent) {
      syncFromDom();
      if (!draft.subject) {
        global.SS_UI.showToast('કૃપા કરી પત્રનો વિષય દાખલ કરો.', 'error');
        return false;
      }
      if (!String(draft.body_text || '').trim()) {
        global.SS_UI.showToast('કૃપા કરી પત્રનો સંદેશ દાખલ કરો.', 'error');
        return false;
      }

      const curSt = global.SS_STORE.getState();
      const ay = (curSt.school && curSt.school.academic_year) || '2026-27';

      // 1. Auto-log or update in Outward Register (prn_circulars)
      if (draft.auto_log_outward) {
        const existingCirc = draft.circular_id
          ? (curSt.prn_circulars || []).find(function (c) { return c.id === draft.circular_id; })
          : null;
        const partyLabel = [
          draft.to_salutation.replace(/,\s*$/, ''),
          String(draft.to_address || '').split(/\r?\n/)[0] || ''
        ].filter(Boolean).join(' — ').slice(0, 140);

        const savedCirc = global.SS_STORE.upsertRow('prn_circulars', {
          id: existingCirc ? existingCirc.id : undefined,
          academic_year: (existingCirc && existingCirc.academic_year) || ay,
          direction: 'OUTWARD',
          ref_no: draft.outward_no || getNextOutward(curSt),
          letter_date: draft.letter_date || today,
          party_office: partyLabel || '—',
          subject: draft.subject,
          action_summary: (existingCirc && existingCirc.action_summary) || 'પત્ર વ્યવહાર PDF દ્વારા જારી',
          due_date: existingCirc ? (existingCirc.due_date || null) : null,
          status: (existingCirc && existingCirc.status) || 'FILED',
          drive_url: existingCirc ? (existingCirc.drive_url || '') : ''
        });
        if (savedCirc && savedCirc.id) draft.circular_id = savedCirc.id;
      }

      // 2. Save letter record & school contact meta cleanly inside protected _staff_joining bucket
      const freshSt = global.SS_STORE.getState();
      const nextStore = readStore(freshSt);
      nextStore.school_meta = Object.assign({}, nextStore.school_meta, {
        village: draft.village,
        taluka: draft.taluka,
        district: draft.district,
        phone: draft.school_phone,
        email: draft.school_email
      });

      const letterId = draft.id || global.SS_STORE.genUuid();
      draft.id = letterId;
      const record = {
        id: letterId,
        circular_id: draft.circular_id || '',
        outward_no: draft.outward_no,
        letter_date: draft.letter_date || today,
        to_salutation: draft.to_salutation,
        to_address: draft.to_address,
        subject: draft.subject,
        use_ref: Boolean(draft.use_ref),
        ref_text: draft.ref_text,
        greeting: draft.greeting,
        body_text: draft.body_text,
        copy_to: draft.copy_to,
        enclosures: draft.enclosures,
        include_sign: Boolean(draft.include_sign),
        font_mode: draft.font_mode || 'normal',
        updated_at: new Date().toISOString()
      };

      const filtered = (nextStore.letters || []).filter(function (x) { return x.id !== letterId; });
      nextStore.letters = [record].concat(filtered);
      writeStore(freshSt, nextStore);

      if (!silent) {
        global.SS_UI.showToast(
          draft.auto_log_outward
            ? ('પત્ર સેવ થયો અને જાવક રજિસ્ટરમાં (' + (draft.outward_no || '—') + ') નોંધાયો!')
            : 'પત્ર ડ્રાફ્ટ સેવ થયો!',
          'success'
        );
      }
      if (typeof o.onSaved === 'function') o.onSaved();
      return true;
    }

    function renderModal() {
      const curSt = global.SS_STORE.getState();
      const curStore = readStore(curSt);
      const savedLetters = curStore.letters || [];
      const recPresets = getRecipientPresets(draft);
      const copyPresets = getCopyPresets(draft);

      const modeBar =
        '<div class="auth-mode-tabs" style="grid-template-columns:1fr 1fr;">' +
          '<button type="button" class="auth-mode-btn ' + (modalView === 'compose' ? 'active' : '') + '" data-lp-view="compose" style="min-height:38px;font-size:12.5px;">✍️ ' + (draft.id ? 'પત્ર સુધારો (' + escHtml(draft.outward_no || 'Draft') + ')' : 'નવો પત્ર લખો') + '</button>' +
          '<button type="button" class="auth-mode-btn ' + (modalView === 'history' ? 'active' : '') + '" data-lp-view="history" style="min-height:38px;font-size:12.5px;">📚 બનાવેલ પત્રો (' + savedLetters.length + ')</button>' +
        '</div>';

      let bodyHtml = '';
      if (modalView === 'history') {
        const listRows = savedLetters.length
          ? '<div class="table-wrap" style="max-height:54vh;overflow:auto;"><table class="data-table"><thead><tr>' +
              '<th>જાવક નં. / તારીખ</th><th>પ્રતિ / વિષય</th><th class="text-right">ક્રિયા</th>' +
            '</tr></thead><tbody>' +
            savedLetters.map(function (lt) {
              return '<tr>' +
                '<td style="white-space:nowrap;font-size:12px;"><strong>' + escHtml(lt.outward_no || '—') + '</strong><div class="field-hint">' + escHtml(fmtGuDate(lt.letter_date)) + '</div></td>' +
                '<td style="font-size:12px;"><strong>' + escHtml(lt.subject || '—') + '</strong><div class="field-hint">' + escHtml(lt.to_salutation || '') + '</div></td>' +
                '<td class="text-right" style="white-space:nowrap;">' +
                  '<button type="button" class="btn btn-teal btn-sm" data-lp-hist-pdf="' + escHtml(lt.id) + '" title="PDF">📄</button> ' +
                  '<button type="button" class="btn btn-outline btn-sm" data-lp-hist-edit="' + escHtml(lt.id) + '" title="સુધારો">✏️</button> ' +
                  '<button type="button" class="btn btn-soft btn-sm" data-lp-hist-clone="' + escHtml(lt.id) + '" title="આ પત્ર પરથી નવો પત્ર">📋</button> ' +
                  '<button type="button" class="btn btn-danger-soft btn-sm" data-lp-hist-del="' + escHtml(lt.id) + '" title="દૂર કરો">🗑️</button>' +
                '</td>' +
              '</tr>';
            }).join('') +
            '</tbody></table></div>'
          : '<div class="empty-inline-box"><div style="font-size:26px;">✉️</div><strong>હજુ કોઈ પત્ર બનાવેલ નથી</strong><span class="field-hint">"નવો પત્ર લખો" ટેબમાંથી તમારો પ્રથમ સત્તાવાર પત્ર તૈયાર કરો.</span></div>';

        bodyHtml = '<div class="stack-md">' + listRows + '</div>';
      } else {
        const headerBox = showSchoolHeaderEdit
          ? ('<div class="sub-box stack-sm" style="background:#F8FAFC;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12px;color:var(--navy-800);">🏫 શાળાના લેટરહેડ સરનામાની વિગત (એકવાર સેવ કરો)</strong><button type="button" id="btn-lp-tog-hdr" class="btn btn-outline btn-sm" style="padding:2px 8px;font-size:11px;">છુપાવો</button></div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">ગામ / શહેર</label><input type="text" id="lp-vil" class="input-control" style="height:36px;" value="' + escHtml(draft.village) + '" placeholder="દા.ત., હીરાપુરા (જલોયા)" /></div>' +
                '<div class="field-group"><label class="field-label">તાલુકો</label><input type="text" id="lp-tal" class="input-control" style="height:36px;" value="' + escHtml(draft.taluka) + '" placeholder="દા.ત., સુઈગામ" /></div>' +
                '<div class="field-group"><label class="field-label">જિલ્લો</label><input type="text" id="lp-dist" class="input-control" style="height:36px;" value="' + escHtml(draft.district) + '" placeholder="દા.ત., વાવ-થરાદ" /></div>' +
              '</div>' +
              '<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">શાળાનો ફોન નં.</label><input type="text" id="lp-phone" class="input-control fin-num" style="height:36px;" value="' + escHtml(draft.school_phone) + '" /></div>' +
                '<div class="field-group"><label class="field-label">શાળાનો ઈમેલ</label><input type="email" id="lp-email" class="input-control" style="height:36px;" value="' + escHtml(draft.school_email) + '" /></div>' +
              '</div>' +
            '</div>')
          : ('<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--text-muted);padding:6px 10px;border-radius:8px;background:#F8FAFC;border:1px solid #E2E8F0;">' +
              '<span>🏫 <strong>' + escHtml(curSt.school.school_name_gu || curSt.school.school_name_en || 'શાળાનું નામ') + '</strong>' + (draft.taluka || draft.district ? (' (' + escHtml([draft.village, draft.taluka, draft.district].filter(Boolean).join(', ')) + ')') : '') + '</span>' +
              '<button type="button" id="btn-lp-tog-hdr" class="btn btn-soft btn-sm" style="padding:2px 8px;font-size:11px;">✏️ હેડર વિગત</button>' +
            '</div>');

        bodyHtml =
          '<div class="stack-md">' +
            headerBox +

            // Auto Outward No. + Date Strip
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">જાવક નં. (Auto: વર્ષ/ક્રમ)</label>' +
                '<div style="display:flex;gap:5px;">' +
                  '<input type="text" id="lp-outno" class="input-control fin-num" value="' + escHtml(draft.outward_no) + '" placeholder="દા.ત., 2026-27/01" />' +
                  '<button type="button" id="btn-lp-nextno" class="btn btn-soft btn-sm" title="આગળનો ઓટો જાવક નંબર લાવો">🔄</button>' +
                '</div>' +
              '</div>' +
              '<div class="field-group"><label class="field-label">પત્ર તારીખ (Auto)</label><input type="date" id="lp-date" class="input-control" value="' + escHtml(draft.letter_date) + '" /></div>' +
              '<div class="field-group"><label class="field-label">પેજ ફોર્મેટ (અક્ષર સાઈઝ)</label>' +
                '<select id="lp-font" class="select-control">' +
                  '<option value="normal"' + (draft.font_mode === 'normal' ? ' selected' : '') + '>સામાન્ય (Standard A4)</option>' +
                  '<option value="compact"' + (draft.font_mode === 'compact' ? ' selected' : '') + '>કોમ્પેક્ટ (લાંબા પત્ર માટે 1 પેજ)</option>' +
                '</select></div>' +
            '</div>' +

            // Box 1 & 2: સંબોધન & સરનામું (with paired presets)
            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">૧. સંબોધન અને ૨. સરનામું (પ્રતિ — ઝડપી પ્રીસેટ અથવા મેન્યુઅલ લખો)</div>' +
              '<div class="btn-row">' +
                recPresets.map(function (p, i) {
                  return '<button type="button" class="chip-preset lp-rec-preset" data-idx="' + i + '">' + escHtml(p.chip) + '</button>';
                }).join('') +
              '</div>' +
              '<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">૧. સંબોધન (કોને પત્ર લખવો છે)*</label><input type="text" id="lp-sal" class="input-control" value="' + escHtml(draft.to_salutation) + '" placeholder="દા.ત., માનનીય જિલ્લા શિક્ષણાધિકારીશ્રી (DEO)," /></div>' +
                '<div class="field-group"><label class="field-label">૨. સરનામું (કચેરી / સંસ્થાનું સરનામું)</label><textarea id="lp-addr" rows="2" class="textarea-control" placeholder="કચેરીનું નામ, તાલુકો, જિલ્લો">' + escHtml(draft.to_address) + '</textarea></div>' +
              '</div>' +
            '</div>' +

            // Box 3: વિષય + Box 4: સંદર્ભ (Tickable)
            '<div class="field-group"><label class="field-label">૩. વિષય (Subject)*</label><input type="text" id="lp-subj" class="input-control" value="' + escHtml(draft.subject) + '" placeholder="દા.ત., શાળાની જરૂરી માહિતી / દરખાસ્ત મોકલી આપવા બાબત." /></div>' +

            '<div class="sub-box stack-sm" style="background:#F8FAFC;">' +
              '<label class="check-pill" style="margin:0;width:fit-content;"><input type="checkbox" id="lp-use-ref"' + (draft.use_ref ? ' checked' : '') + ' /> <strong>૪. સંદર્ભ ઉમેરો (Reference — જો લાગુ પડતો હોય તો)</strong></label>' +
              (draft.use_ref
                ? '<div class="field-group"><textarea id="lp-ref" rows="2" class="textarea-control" placeholder="એકથી વધુ સંદર્ભ હોય તો નવી લીટીમાં લખો — PDF માં આપમેળે (૧), (૨) ક્રમ આવશે.">' + escHtml(draft.ref_text) + '</textarea></div>'
                : '') +
            '</div>' +

            // Box 5: સંદેશ
            '<div class="stack-sm">' +
              '<div class="form-grid-2" style="align-items:end;">' +
                '<div class="field-group"><label class="field-label">૫. સંદેશ — શરૂઆત સંબોધન</label><input type="text" id="lp-greet" class="input-control" style="height:38px;" value="' + escHtml(draft.greeting) + '" placeholder="માનનીય સાહેબશ્રી," /></div>' +
                '<div class="field-hint" style="padding-bottom:8px;">💡 નવો ફકરો પાડવા માટે Enter બે વાર દબાવો.</div>' +
              '</div>' +
              '<div class="field-group"><label class="field-label">પત્રનો મુખ્ય સંદેશ (Message Content)*</label>' +
                '<textarea id="lp-body" rows="6" class="textarea-control" placeholder="ઉપરોક્ત વિષય અન્વયે સવિનય જણાવવાનું કે...">' + escHtml(draft.body_text) + '</textarea></div>' +
            '</div>' +

            // Box 6 (નકલ રવાના) & Box 7 (બિડાણ)
            '<div class="form-grid-2">' +
              '<div class="sub-box stack-sm">' +
                '<label class="field-label" style="margin:0;">૬. નકલ રવાના (વૈકલ્પિક — એક લીટીમાં એક નામ)</label>' +
                '<div class="btn-row">' +
                  copyPresets.map(function (cp, i) {
                    return '<button type="button" class="chip-preset lp-copy-preset" data-idx="' + i + '" style="font-size:11px;padding:3px 7px;">' + escHtml(cp.chip) + '</button>';
                  }).join('') +
                '</div>' +
                '<textarea id="lp-copy" rows="3" class="textarea-control" placeholder="ખાલી રાખશો તો PDF માં પ્રિન્ટ નહીં થાય">' + escHtml(draft.copy_to) + '</textarea>' +
              '</div>' +
              '<div class="sub-box stack-sm">' +
                '<label class="field-label" style="margin:0;">૭. બિડાણ (Enclosures — વૈકલ્પિક)</label>' +
                '<div class="field-hint" style="margin:0;">એકથી વધુ બિડાણ નવી લીટીમાં લખો — આપમેળે ક્રમ આવશે.</div>' +
                '<textarea id="lp-enc" rows="4" class="textarea-control" placeholder="દા.ત., ઠરાવની પ્રમાણિત નકલ&#10;વિદ્યાર્થી યાદી">' + escHtml(draft.enclosures) + '</textarea>' +
              '</div>' +
            '</div>' +

            // Practical options strip
            '<div class="btn-row" style="justify-content:space-between;">' +
              '<div class="btn-row">' +
                '<label class="check-pill"><input type="checkbox" id="lp-autolog"' + (draft.auto_log_outward ? ' checked' : '') + ' /> 📥 જાવક રજિસ્ટરમાં ઓટો નોંધો</label>' +
                '<label class="check-pill"><input type="checkbox" id="lp-sign"' + (draft.include_sign ? ' checked' : '') + ' /> ✍️ આચાર્યની ડિજિટલ સહી છાપો</label>' +
              '</div>' +
              '<button type="button" id="btn-lp-blank" class="btn btn-soft btn-sm">📄 કોરો લેટરપેડ PDF</button>' +
            '</div>' +
          '</div>';
      }

      const footHtml = modalView === 'history'
        ? '<button type="button" id="btn-lp-close" class="btn btn-outline btn-sm">બંધ કરો</button>' +
          '<button type="button" id="btn-lp-new-fresh" class="btn btn-teal btn-sm">➕ નવો પત્ર લખો</button>'
        : '<button type="button" id="btn-lp-close" class="btn btn-outline btn-sm">બંધ કરો</button>' +
          '<button type="button" id="btn-lp-save" class="btn btn-soft btn-sm">💾 સેવ કરો</button>' +
          '<button type="button" id="btn-lp-pdf" class="btn btn-primary btn-sm">📄 પત્ર PDF બનાવો</button>';

      global.SS_UI.openModal('✉️ શાળા પત્ર વ્યવહાર (Official Letter Pad)', '<div class="stack-md">' + modeBar + bodyHtml + '</div>', footHtml);

      // Modal close & width cleanup
      const closeBtn = document.getElementById('btn-lp-close');
      if (closeBtn) closeBtn.addEventListener('click', function () { restoreWidth(); global.SS_UI.closeModal(); });
      document.querySelectorAll('#app-modal [data-close-modal]').forEach(function (el) {
        el.addEventListener('click', restoreWidth, { once: true });
      });
      const appModalEl = document.getElementById('app-modal');
      if (appModalEl && !appModalEl._lpBackdropBound) {
        appModalEl._lpBackdropBound = true;
        appModalEl.addEventListener('click', function (ev) {
          if (ev.target === appModalEl) restoreWidth();
        });
      }

      // View toggle
      document.querySelectorAll('[data-lp-view]').forEach(function (b) {
        b.addEventListener('click', function () {
          syncFromDom();
          modalView = b.getAttribute('data-lp-view');
          renderModal();
        });
      });

      if (modalView === 'history') {
        const newFresh = document.getElementById('btn-lp-new-fresh');
        if (newFresh) {
          newFresh.addEventListener('click', function () {
            openLetterModal(global.SS_STORE.getState(), { onSaved: o.onSaved });
          });
        }
        document.querySelectorAll('[data-lp-hist-pdf]').forEach(function (b) {
          b.addEventListener('click', function () {
            const lt = savedLetters.find(function (x) { return x.id === b.getAttribute('data-lp-hist-pdf'); });
            if (!lt) return;
            const merged = Object.assign({}, lt, {
              village: curStore.school_meta.village || '',
              taluka: curStore.school_meta.taluka || '',
              district: curStore.school_meta.district || '',
              school_phone: curStore.school_meta.phone || '',
              school_email: curStore.school_meta.email || ''
            });
            exportLetterPdf(curSt, merged, { blank: false });
          });
        });
        document.querySelectorAll('[data-lp-hist-edit]').forEach(function (b) {
          b.addEventListener('click', function () {
            openLetterModal(global.SS_STORE.getState(), { letterId: b.getAttribute('data-lp-hist-edit'), onSaved: o.onSaved });
          });
        });
        document.querySelectorAll('[data-lp-hist-clone]').forEach(function (b) {
          b.addEventListener('click', function () {
            openLetterModal(global.SS_STORE.getState(), { letterId: b.getAttribute('data-lp-hist-clone'), clone: true, onSaved: o.onSaved });
          });
        });
        document.querySelectorAll('[data-lp-hist-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            const lid = b.getAttribute('data-lp-hist-del');
            const ns = readStore(global.SS_STORE.getState());
            ns.letters = (ns.letters || []).filter(function (x) { return x.id !== lid; });
            writeStore(global.SS_STORE.getState(), ns);
            global.SS_UI.showToast('પત્ર ડ્રાફ્ટ દૂર થયો.', 'info');
            renderModal();
          });
        });
        return;
      }

      // Compose bindings
      const togHdr = document.getElementById('btn-lp-tog-hdr');
      if (togHdr) {
        togHdr.addEventListener('click', function () {
          syncFromDom();
          showSchoolHeaderEdit = !showSchoolHeaderEdit;
          renderModal();
        });
      }

      const nextNoBtn = document.getElementById('btn-lp-nextno');
      if (nextNoBtn) {
        nextNoBtn.addEventListener('click', function () {
          const n = getNextOutward(global.SS_STORE.getState());
          draft.outward_no = n;
          document.getElementById('lp-outno').value = n;
        });
      }

      const refChkEl = document.getElementById('lp-use-ref');
      if (refChkEl) {
        refChkEl.addEventListener('change', function () {
          syncFromDom();
          renderModal();
        });
      }

      document.querySelectorAll('.lp-rec-preset').forEach(function (b) {
        b.addEventListener('click', function () {
          syncFromDom();
          const p = recPresets[Number(b.getAttribute('data-idx'))];
          if (!p) return;
          draft.to_salutation = p.sal;
          draft.to_address = p.addr;
          document.getElementById('lp-sal').value = p.sal;
          document.getElementById('lp-addr').value = p.addr;
        });
      });

      document.querySelectorAll('.lp-copy-preset').forEach(function (b) {
        b.addEventListener('click', function () {
          const cp = copyPresets[Number(b.getAttribute('data-idx'))];
          const el = document.getElementById('lp-copy');
          if (!cp || !el) return;
          const cur = el.value.trim();
          el.value = cur ? (cur + '\n' + cp.line) : cp.line;
        });
      });

      const blankBtn = document.getElementById('btn-lp-blank');
      if (blankBtn) {
        blankBtn.addEventListener('click', function () {
          syncFromDom();
          exportLetterPdf(global.SS_STORE.getState(), draft, { blank: true });
        });
      }

      const saveBtn = document.getElementById('btn-lp-save');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          if (saveLetterAndOutward(false)) renderModal();
        });
      }

      const pdfBtn = document.getElementById('btn-lp-pdf');
      if (pdfBtn) {
        pdfBtn.addEventListener('click', async function () {
          if (!saveLetterAndOutward(true)) return;
          global.SS_UI.showToast('પત્ર સેવ થયો — A4 PDF તૈયાર થઈ રહી છે...', 'success');
          await exportLetterPdf(global.SS_STORE.getState(), draft, { blank: false });
          renderModal();
        });
      }
    }

    renderModal();
  }

  global.SS_LETTER_PAD = {
    openLetterModal: openLetterModal,
    findLetterForCircular: findLetterForCircular,
    exportLetterPdf: exportLetterPdf
  };
})(window);

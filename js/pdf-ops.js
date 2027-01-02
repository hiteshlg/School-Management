// Phase 8 v1.2.0
/* ==========================================================================
   PHASE 8 A4 PDF TEMPLATES — ATTENDANCE (#1), CLASS MGMT (#14), PRINCIPAL (#17)
   Uses SS_PDF.renderPagesToPdf & SS_PHOTOS.getAssetDataUrl.
   True flexbox vertical/horizontal alignment via .pdf-cell. ZERO UI credits.
   ========================================================================== */
(function (global) {
  'use strict';

  function cell(inner, alignCls, extraStyle) {
    return '<div class="pdf-cell ' + (alignCls || '') + '" style="' + (extraStyle || '') + '">' + inner + '</div>';
  }

  let cachedSaraswatiDataUrl = null;
  async function getSaraswatiDataUrl() {
    if (cachedSaraswatiDataUrl) return cachedSaraswatiDataUrl;
    try {
      const res = await fetch('./assets/saraswati.png');
      if (res && res.ok) {
        const blob = await res.blob();
        const dataUrl = await new Promise(function (resolve) {
          const r = new FileReader();
          r.onload = function () { resolve(r.result || './assets/saraswati.png'); };
          r.onerror = function () { resolve('./assets/saraswati.png'); };
          r.readAsDataURL(blob);
        });
        cachedSaraswatiDataUrl = dataUrl;
        return dataUrl;
      }
    } catch (e) { /* offline fallback */ }
    return './assets/saraswati.png';
  }

  async function loadBranding(school) {
    const logoUrl = (school && school.logo_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school && school.principal_sign_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    const saraswatiUrl = await getSaraswatiDataUrl();
    return { logoUrl: logoUrl, signUrl: signUrl, saraswatiUrl: saraswatiUrl };
  }

  function docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, compact, saraswatiUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const iconH = compact ? (addr ? '58px' : '50px') : (addr ? '68px' : '58px');
    const sImg = saraswatiUrl || cachedSaraswatiDataUrl || './assets/saraswati.png';
    const sidePad = compact ? '26px' : '22px';
    const leftLogoSlot = logoUrl
      ? '<img src="' + logoUrl + '" style="height:' + iconH + ';width:' + iconH + ';object-fit:contain;flex-shrink:0;" />'
      : '<div style="width:' + iconH + ';flex-shrink:0;"></div>';
    const rightIconSlot = '<img src="' + sImg + '" style="height:' + iconH + ';width:auto;max-width:' + iconH + ';object-fit:contain;flex-shrink:0;" />';
    return '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:24px;border-bottom:2px solid #1E3A5F;padding:0 ' + sidePad + ' ' + (compact ? '6px' : '9px') + ';margin-bottom:' + (compact ? '7px' : '10px') + ';">' +
      leftLogoSlot +
      '<div style="flex:1;text-align:center;padding:0 10px;">' +
        '<div style="font-size:' + (compact ? '14px' : '16px') + ';font-weight:700;color:#1E3A5F;line-height:1.18;">' + esc(name) + '</div>' +
        (addr ? '<div style="font-size:9.5px;color:#475569;margin-top:1px;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9.2px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') +
          (subMeta ? (' &bull; ' + esc(subMeta)) : '') + '</div>' +
        '<div style="margin-top:4px;display:inline-flex;align-items:center;justify-content:center;padding:3px 13px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.2px;font-weight:700;line-height:1.2;">' + esc(subtitle) + '</div>' +
      '</div>' +
      rightIconSlot +
    '</div>';
  }

  function sigFooterHtml(school, lang, signUrl, leftLabel, pageInfo) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const leftTxt = leftLabel || (isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign');

    return '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:6px;">' +
      '<div style="text-align:center;min-width:165px;">' +
        '<div style="height:28px;"></div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(leftTxt) + '</div>' +
      '</div>' +
      '<div style="font-size:9px;color:#64748B;font-weight:600;text-align:center;">' + esc(pageInfo || '') + '</div>' +
      '<div style="text-align:center;min-width:165px;">' +
        '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') +
        '</div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
      '</div>' +
    '</div>';
  }

  function paginate(list, perPage) {
    if (!list || !list.length) return [[]];
    const pages = [];
    for (let i = 0; i < list.length; i += perPage) pages.push(list.slice(i, i + perPage));
    return pages;
  }

  /* ---------- 1. MONTHLY STUDENT ATTENDANCE REGISTER (LANDSCAPE) ---------- */
  async function exportMonthlyAttendancePdf(monthData, cls, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const clsName = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(cls, isGu) : ('Std ' + cls.standard + '-' + cls.division);
    const mLabel = calc.fmtYmLabel(monthData.ym, lang);
    const subtitle = (isGu ? 'માસિક વિદ્યાર્થી હાજરી પત્રક — ' : 'MONTHLY STUDENT ATTENDANCE REGISTER — ') + clsName + ' (' + mLabel + ')';
    const subMeta = (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27') +
      ' • ' + (isGu ? 'નોંધાયેલ કાર્યદિવસ: ' : 'Marked Days: ') + monthData.markedWorkingDays;

    const days = monthData.days;
    const dayColW = (70 / days.length).toFixed(3);
    const chunks = paginate(monthData.rows, 18);
    const fmtAvg2 = function (v) { return (v !== null && v !== undefined && Number.isFinite(Number(v))) ? Number(v).toFixed(2) : '—'; };

    const pages = chunks.map(function (chunk, idx) {
      const headDays = days.map(function (dm) {
        const bg = !dm.isWorking ? '#E2E8F0' : (dm.code === 'E' ? '#FEF3C7' : '#EEF4FA');
        const col = !dm.isWorking ? '#64748B' : '#1E3A5F';
        return '<th style="width:' + dayColW + '%;background:' + bg + ';">' + cell(String(dm.day), '', 'font-size:7.6px;font-weight:700;padding:2px 0;min-height:22px;color:' + col + ';') + '</th>';
      }).join('');

      const bodyRows = chunk.length ? chunk.map(function (r) {
        const s = r.student;
        const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        const cells = days.map(function (dm) {
          let txt = r.byDay[dm.day] || '';
          let bg = '#FFFFFF', fg = '#334155';
          if (!dm.isWorking) { txt = dm.code; bg = '#F1F5F9'; fg = '#94A3B8'; }
          else if (txt === 'P') { bg = '#F0FDF4'; fg = '#15803D'; }
          else if (txt === 'A') { bg = '#FFF1F2'; fg = '#BE123C'; }
          else if (txt === 'L') { bg = '#FFFBEB'; fg = '#92400E'; }
          return '<td style="background:' + bg + ';">' + cell(esc(txt), '', 'font-size:7.6px;font-weight:700;padding:1px 0;min-height:19px;color:' + fg + ';') + '</td>';
        }).join('');
        return '<tr>' +
          '<td>' + cell(esc(s.roll_no || '—'), '', 'font-size:8.2px;font-weight:700;padding:1px 2px;min-height:19px;') + '</td>' +
          '<td>' + cell(esc(nm), 'pdf-cell-left', 'font-size:8.2px;font-weight:600;padding:1px 4px;min-height:19px;white-space:nowrap;overflow:hidden;') + '</td>' +
          cells +
          '<td>' + cell(String(r.P), '', 'font-size:8px;font-weight:700;color:#15803D;padding:1px 0;min-height:19px;') + '</td>' +
          '<td>' + cell(String(r.A), '', 'font-size:8px;font-weight:700;color:#BE123C;padding:1px 0;min-height:19px;') + '</td>' +
          '<td>' + cell(String(r.L), '', 'font-size:8px;font-weight:700;color:#92400E;padding:1px 0;min-height:19px;') + '</td>' +
          '<td>' + cell(r.pct !== null ? (r.pct + '%') : '—', '', 'font-size:7.6px;font-weight:700;color:#1E3A5F;padding:1px 0;min-height:19px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="' + (days.length + 6) + '">' + cell(isGu ? 'આ ધોરણમાં કોઈ ચાલુ વિદ્યાર્થી નથી.' : 'No active students.', '', 'min-height:30px;color:#64748B;') + '</tr>';

      const isLastPage = idx === chunks.length - 1;
      const totPVal = monthData.totalPresentDays != null ? monthData.totalPresentDays : 0;
      const totAVal = monthData.totalAbsentDays != null ? monthData.totalAbsentDays : 0;
      const totLVal = monthData.totalLeaveDays != null ? monthData.totalLeaveDays : 0;
      const totBPVal = monthData.totalBoysPresentDays != null ? monthData.totalBoysPresentDays : 0;
      const totGPVal = monthData.totalGirlsPresentDays != null ? monthData.totalGirlsPresentDays : 0;
      const mWorkDays = monthData.markedWorkingDays || 0;
      const avgVal = monthData.avgAttendance != null ? monthData.avgAttendance : (mWorkDays > 0 ? Math.round((totPVal / mWorkDays) * 100) / 100 : null);
      const avgBVal = monthData.avgBoysAttendance != null ? monthData.avgBoysAttendance : (mWorkDays > 0 ? Math.round((totBPVal / mWorkDays) * 100) / 100 : null);
      const avgGVal = monthData.avgGirlsAttendance != null ? monthData.avgGirlsAttendance : (mWorkDays > 0 ? Math.round((totGPVal / mWorkDays) * 100) / 100 : null);
      const totStu = monthData.totalStudents != null ? monthData.totalStudents : monthData.rows.length;

      const footRow = isLastPage ? (
        '<tr style="background:#F0F5FB;font-weight:700;">' +
          '<td colspan="2">' + cell(isGu ? 'કુલ હાજર (P)' : 'Daily Present (P)', 'pdf-cell-left', 'font-size:8px;font-weight:700;padding:2px 4px;min-height:20px;color:#1E3A5F;') + '</td>' +
          days.map(function (dm) {
            const dt = monthData.dailyTotals[dm.iso];
            return '<td>' + cell(dm.isWorking && dt.total > 0 ? String(dt.P) : '', '', 'font-size:7.2px;font-weight:700;color:#15803D;padding:1px 0;min-height:20px;') + '</td>';
          }).join('') +
          '<td style="background:#DCFCE7;">' + cell(String(totPVal), '', 'font-size:7.4px;font-weight:700;color:#15803D;padding:1px 0;min-height:20px;') + '</td>' +
          '<td style="background:#FFE4E6;">' + cell(String(totAVal), '', 'font-size:7.4px;font-weight:700;color:#BE123C;padding:1px 0;min-height:20px;') + '</td>' +
          '<td style="background:#FEF3C7;">' + cell(String(totLVal), '', 'font-size:7.4px;font-weight:700;color:#92400E;padding:1px 0;min-height:20px;') + '</td>' +
          '<td style="background:#EEF4FA;">' + cell(monthData.classAvgPct !== null ? (monthData.classAvgPct + '%') : '—', '', 'font-size:7.2px;font-weight:700;color:#1E3A5F;padding:1px 0;min-height:20px;') + '</td>' +
        '</tr>'
      ) : '';

      const avgSummaryBox = isLastPage ? (
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:7px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:5px 8px;background:#F8FAFC;text-align:center;">' +
            '<div style="font-size:7.8px;color:#475569;font-weight:700;">' + (isGu ? 'કુલ કાર્ય દિવસ' : 'Total Working Days') + '</div>' +
            '<div style="font-size:12.5px;font-weight:700;color:#1E3A5F;line-height:1.2;">' + mWorkDays + '</div>' +
            '<div style="font-size:7.4px;color:#64748B;">' + (isGu ? 'નોંધાયેલ સંખ્યા: ' : 'Enrolled: ') + totStu + ' (' + (monthData.boysEnrolled || 0) + (isGu ? ' કુ. / ' : 'B / ') + (monthData.girlsEnrolled || 0) + (isGu ? ' ક.' : 'G') + ')</div>' +
          '</div>' +
          '<div style="border:1px solid #BBF7D0;border-radius:7px;padding:5px 8px;background:#F0FDF4;text-align:center;">' +
            '<div style="font-size:7.8px;color:#15803D;font-weight:700;">' + (isGu ? 'કુલ હાજર સંખ્યા (સરવાળો)' : 'Total Present Student-Days') + '</div>' +
            '<div style="font-size:12.5px;font-weight:700;color:#15803D;line-height:1.2;">' + totPVal + '</div>' +
            '<div style="font-size:7.4px;color:#475569;">' + (isGu ? ('કુમાર: ' + totBPVal + ' • કન્યા: ' + totGPVal) : ('Boys: ' + totBPVal + ' • Girls: ' + totGPVal)) + '</div>' +
          '</div>' +
          '<div style="border:1.5px solid #0F766E;border-radius:7px;padding:5px 8px;background:#F0FDFA;text-align:center;">' +
            '<div style="font-size:7.8px;color:#0F766E;font-weight:700;">' + (isGu ? 'મહિનાની સરેરાશ હાજરી (કુલ ÷ કાર્ય દિવસ)' : 'Monthly Avg Attendance (Total ÷ Days)') + '</div>' +
            '<div style="font-size:13px;font-weight:700;color:#0B5D57;line-height:1.2;">' + esc(fmtAvg2(avgVal)) + (mWorkDays > 0 ? (' <span style="font-size:8px;font-weight:600;color:#475569;">(' + totPVal + ' ÷ ' + mWorkDays + ')</span>') : '') + '</div>' +
            '<div style="font-size:7.4px;color:#0F766E;font-weight:600;">' + (isGu ? ('કુમાર: ' + fmtAvg2(avgBVal) + ' • કન્યા: ' + fmtAvg2(avgGVal)) : ('Boys: ' + fmtAvg2(avgBVal) + ' • Girls: ' + fmtAvg2(avgGVal))) + '</div>' +
          '</div>' +
          '<div style="border:1px solid #BFDBFE;border-radius:7px;padding:5px 8px;background:#EFF6FF;text-align:center;">' +
            '<div style="font-size:7.8px;color:#1D4ED8;font-weight:700;">' + (isGu ? 'સરેરાશ હાજરી ટકાવારી (%)' : 'Average Attendance %') + '</div>' +
            '<div style="font-size:12.5px;font-weight:700;color:#1E3A5F;line-height:1.2;">' + (monthData.classAvgPct !== null ? (monthData.classAvgPct + '%') : '—') + '</div>' +
            '<div style="font-size:7.4px;color:#64748B;">' + (isGu ? ('ગેરહાજર: ' + totAVal + ' • રજા: ' + totLVal) : ('Absent: ' + totAVal + ' • Leave: ' + totLVal)) + '</div>' +
          '</div>' +
        '</div>'
      ) : '';

      return {
        label: subtitle + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:14px 16px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:3.5%;">' + cell(isGu ? 'રોલ' : 'R', '', 'font-size:7.8px;font-weight:700;min-height:22px;padding:1px;') + '</th>' +
                '<th style="width:14.5%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:8px;font-weight:700;min-height:22px;') + '</th>' +
                headDays +
                '<th style="width:2.7%;background:#DCFCE7;">' + cell('P', '', 'font-size:7.6px;font-weight:700;color:#15803D;padding:1px 0;min-height:22px;') + '</th>' +
                '<th style="width:2.7%;background:#FFE4E6;">' + cell('A', '', 'font-size:7.6px;font-weight:700;color:#BE123C;padding:1px 0;min-height:22px;') + '</th>' +
                '<th style="width:2.7%;background:#FEF3C7;">' + cell('L', '', 'font-size:7.6px;font-weight:700;color:#92400E;padding:1px 0;min-height:22px;') + '</th>' +
                '<th style="width:3.9%;background:#EEF4FA;">' + cell('%', '', 'font-size:7.6px;font-weight:700;color:#1E3A5F;padding:1px 0;min-height:22px;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + bodyRows + footRow + '</tbody>' +
            '</table>' +
            avgSummaryBox +
            '<div style="font-size:8.2px;color:#64748B;margin-top:5px;">' + (isGu ? 'સંકેત: P = હાજર • A = ગેરહાજર • L = રજા • S = રવિવાર • H = જાહેર રજા/વેકેશન • E = પરીક્ષા દિવસ' : 'Legend: P = Present • A = Absent • L = Leave • S = Sunday • H = Holiday • E = Exam Day') + '</div>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Attendance_' + cls.standard + cls.division + '_' + monthData.ym) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 2. LOW ATTENDANCE / CONTINUOUS ABSENCE WATCHLIST (PORTRAIT) ---------- */
  async function exportAbsenteeListPdf(rangeData, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const clsName = rangeData.cls && global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(rangeData.cls, isGu) : '';
    const subtitle = (isGu ? 'ઓછી હાજરી (< 75%) અને સતત ગેરહાજર યાદી' : 'LOW ATTENDANCE & CONTINUOUS ABSENCE LIST') + (clsName ? (' — ' + clsName) : '');
    const subMeta = calc.fmtDate(rangeData.from) + ' → ' + calc.fmtDate(rangeData.to) + ' • ' + (isGu ? 'કાર્યદિવસ: ' : 'Working Days: ') + rangeData.workingDays;

    const chunks = paginate(rangeData.lowList, 20);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (item, i) {
        const s = item.student;
        const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        const flag = item.isStreakAlert
          ? (isGu ? ('સતત ' + item.currentAbsentStreak + ' દિવસ ગેરહાજર') : (item.currentAbsentStreak + 'd Continuous Absent'))
          : (item.isCritical ? (isGu ? 'અતિ ગંભીર (< 60%)' : 'Critical (< 60%)') : (isGu ? 'ઓછી (< 75%)' : 'Low (< 75%)'));
        return '<tr>' +
          '<td>' + cell(String(idx * 20 + i + 1), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(s.gr_no), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(nm), 'pdf-cell-left', 'font-size:9.5px;font-weight:600;') + '</td>' +
          '<td>' + cell(esc(s.contact_no || s.mother_mobile || '—'), '', 'font-size:9.2px;') + '</td>' +
          '<td>' + cell(item.P + ' / ' + item.marked, '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(item.pct !== null ? (item.pct + '%') : '—', '', 'font-size:9.5px;font-weight:700;color:#BE123C;') + '</td>' +
          '<td>' + cell(esc(flag), '', 'font-size:8.8px;font-weight:700;color:#92400E;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? '✅ કોઈ વિદ્યાર્થી ઓછી હાજરી કે સતત ગેરહાજરીની યાદીમાં નથી.' : '✅ No students flagged for low attendance or continuous absence.', '', 'min-height:40px;color:#15803D;font-weight:600;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:6%;">' + cell('#', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell('GR', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:28%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'વાલી મોબાઇલ' : 'Mobile', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'હાજર / કુલ' : 'P / Days', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell('%', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'ચેતવણી કારણ' : 'Alert Reason', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Low_Attendance_Alerts_' + rangeData.to) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 3. STAFF MONTHLY MUSTER ROLL (LANDSCAPE) ---------- */
  async function exportStaffMusterPdf(staffData, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const mLabel = calc.fmtYmLabel(staffData.ym, lang);
    const subtitle = (isGu ? 'સ્ટાફ હાજરી અને રજા પત્રક (Staff Muster) — ' : 'STAFF MONTHLY MUSTER ROLL — ') + mLabel;
    const days = staffData.days;
    const dayColW = (67 / days.length).toFixed(3);

    const headDays = days.map(function (dm) {
      const bg = !dm.isWorking ? '#E2E8F0' : '#EEF4FA';
      return '<th style="width:' + dayColW + '%;background:' + bg + ';">' + cell(String(dm.day), '', 'font-size:7.6px;font-weight:700;padding:1px 0;min-height:22px;') + '</th>';
    }).join('');

    const bodyRows = staffData.rows.length ? staffData.rows.map(function (r, idx) {
      const t = r.staff;
      const cells = days.map(function (dm) {
        let txt = r.byDay[dm.day] || '';
        let bg = '#FFFFFF', fg = '#334155';
        if (!dm.isWorking) { txt = dm.code; bg = '#F1F5F9'; fg = '#94A3B8'; }
        else if (txt === 'P') { bg = '#F0FDF4'; fg = '#15803D'; }
        else if (txt === 'AB') { bg = '#FFF1F2'; fg = '#BE123C'; }
        else if (txt) { bg = '#FFFBEB'; fg = '#92400E'; }
        return '<td style="background:' + bg + ';">' + cell(esc(txt), '', 'font-size:6.8px;font-weight:700;padding:1px 0;min-height:22px;color:' + fg + ';') + '</td>';
      }).join('');
      return '<tr>' +
        '<td>' + cell(String(idx + 1), '', 'font-size:8px;min-height:22px;') + '</td>' +
        '<td>' + cell(esc(pickBi(t.name_en, t.name_gu)), 'pdf-cell-left', 'font-size:8.2px;font-weight:600;min-height:22px;padding:1px 4px;white-space:nowrap;overflow:hidden;') + '</td>' +
        cells +
        '<td>' + cell(String(r.counts.P), '', 'font-size:7.8px;font-weight:700;color:#15803D;padding:1px 0;min-height:22px;') + '</td>' +
        '<td>' + cell(String(r.counts.CL), '', 'font-size:7.8px;font-weight:700;color:#92400E;padding:1px 0;min-height:22px;') + '</td>' +
        '<td>' + cell(String(r.counts.ML + r.counts.EL), '', 'font-size:7.8px;font-weight:700;color:#1D4ED8;padding:1px 0;min-height:22px;') + '</td>' +
        '<td>' + cell(String(r.counts.OD), '', 'font-size:7.8px;font-weight:700;color:#0F766E;padding:1px 0;min-height:22px;') + '</td>' +
        '<td>' + cell(String(r.clYearUsed), '', 'font-size:7.8px;font-weight:700;color:#1E3A5F;padding:1px 0;min-height:22px;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="' + (days.length + 7) + '">' + cell(isGu ? 'કોઈ સ્ટાફ ઉમેરેલ નથી.' : 'No active staff.', '', 'min-height:36px;color:#64748B;') + '</tr>';

    const html = '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:14px 16px;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, (isGu ? 'વર્ષ: ' : 'Year: ') + staffData.ym.slice(0, 4), logoUrl, true) +
        '<table class="pdf-table">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:3%;">' + cell('#', '', 'font-size:7.6px;font-weight:700;min-height:22px;padding:1px;') + '</th>' +
            '<th style="width:16%;">' + cell(isGu ? 'શિક્ષક / કર્મચારી નામ' : 'Staff Name', 'pdf-cell-left', 'font-size:8px;font-weight:700;min-height:22px;') + '</th>' +
            headDays +
            '<th style="width:2.6%;">' + cell('P', '', 'font-size:7.2px;font-weight:700;color:#15803D;padding:1px 0;min-height:22px;') + '</th>' +
            '<th style="width:2.6%;">' + cell('CL', '', 'font-size:7px;font-weight:700;color:#92400E;padding:1px 0;min-height:22px;') + '</th>' +
            '<th style="width:2.8%;">' + cell('ML/EL', '', 'font-size:6.2px;font-weight:700;color:#1D4ED8;padding:1px 0;min-height:22px;') + '</th>' +
            '<th style="width:2.6%;">' + cell('OD', '', 'font-size:7px;font-weight:700;color:#0F766E;padding:1px 0;min-height:22px;') + '</th>' +
            '<th style="width:3.4%;">' + cell('YTD CL', '', 'font-size:6.2px;font-weight:700;color:#1E3A5F;padding:1px 0;min-height:22px;') + '</th>' +
          '</tr></thead>' +
          '<tbody>' + bodyRows + '</tbody>' +
        '</table>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'સિનિયર શિક્ષક / ક્લાર્ક સહી' : 'Senior Teacher Sign', '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Staff_Muster_' + staffData.ym) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 4. CLASS ROSTER SHEET (PORTRAIT) ---------- */
  async function exportClassRosterPdf(clsSnap, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const clsName = clsSnap.cls && global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(clsSnap.cls, isGu) : 'Class';
    const trName = clsSnap.teacher ? pickBi(clsSnap.teacher.name_en, clsSnap.teacher.name_gu) : '—';
    const subtitle = (isGu ? 'વર્ગ વિદ્યાર્થી યાદી (Class Roster) — ' : 'CLASS STUDENT ROSTER — ') + clsName;
    const subMeta = (isGu ? 'વર્ગ શિક્ષક: ' : 'Class Teacher: ') + trName + ' • ' + (isGu ? 'કુલ: ' : 'Total: ') + clsSnap.students.length + ' (' + clsSnap.boys + 'B/' + clsSnap.girls + 'G)';

    const chunks = paginate(clsSnap.students, 24);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (s, i) {
        const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        return '<tr>' +
          '<td>' + cell(String(idx * 24 + i + 1), '', 'font-size:9px;min-height:22px;') + '</td>' +
          '<td>' + cell(esc(s.roll_no || '—'), '', 'font-size:9.5px;font-weight:700;min-height:22px;') + '</td>' +
          '<td>' + cell(esc(s.gr_no), '', 'font-size:9.2px;font-weight:600;min-height:22px;') + '</td>' +
          '<td>' + cell(esc(nm), 'pdf-cell-left', 'font-size:9.5px;font-weight:600;min-height:22px;') + '</td>' +
          '<td>' + cell(s.gender === 'Boy' ? (isGu ? 'કુમાર' : 'Boy') : (isGu ? 'કન્યા' : 'Girl'), '', 'font-size:8.8px;min-height:22px;') + '</td>' +
          '<td>' + cell(esc(s.category || '—'), '', 'font-size:8.8px;font-weight:700;min-height:22px;') + '</td>' +
          '<td>' + cell(esc(s.contact_no || s.mother_mobile || '—'), '', 'font-size:9px;min-height:22px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'કોઈ વિદ્યાર્થી નથી.' : 'No students.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:6%;">' + cell('#', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'રોલ નં.' : 'Roll', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell('GR', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:36%;">' + cell(isGu ? 'વિદ્યાર્થીનું પૂરું નામ' : 'Student Full Name', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'જાતિ' : 'Gender', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'કેટેગરી' : 'Cat.', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:18%;">' + cell(isGu ? 'મોબાઇલ નં.' : 'Mobile', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Class_Roster_' + clsName) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 5. CLASS LOG / PARENT CALL REGISTER (PORTRAIT) ---------- */
  async function exportClassLogsPdf(notes, cls, school, lang, studentMap) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const clsName = cls && global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(cls, isGu) : '';
    const subtitle = (isGu ? 'વર્ગ નોંધ, વર્તન અને વાલી સંપર્ક પત્રક' : 'CLASS LOG & PARENT CONTACT RECORD') + (clsName ? (' — ' + clsName) : '');

    const chunks = paginate(notes, 16);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (n, i) {
        const stu = n.student_id && studentMap ? studentMap[n.student_id] : null;
        const stuNm = stu ? (isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) : (isGu ? 'આખો વર્ગ' : 'Whole Class');
        return '<tr>' +
          '<td>' + cell(String(idx * 16 + i + 1), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(n.entry_date)), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(n.entry_type), '', 'font-size:8.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(stuNm), 'pdf-cell-left', 'font-size:9px;font-weight:600;') + '</td>' +
          '<td>' + cell(esc([n.title, n.details].filter(Boolean).join(' — ')), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(n.status), '', 'font-size:8.5px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="6">' + cell(isGu ? 'કોઈ નોંધ નથી.' : 'No logs found.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, '', logoUrl, false) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:5%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'પ્રકાર' : 'Type', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'વિદ્યાર્થી' : 'Student', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:40%;">' + cell(isGu ? 'વિગત' : 'Title & Details', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:9px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Class_Logs_' + clsName) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 6. INWARD / OUTWARD CIRCULAR REGISTER (LANDSCAPE) ---------- */
  async function exportCircularRegisterPdf(circulars, dirFilter, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const list = (circulars || []).filter(function (c) { return dirFilter === 'ALL' || c.direction === dirFilter; })
      .sort(function (a, b) { return String(b.letter_date || '').localeCompare(String(a.letter_date || '')); });
    const subtitle = dirFilter === 'INWARD'
      ? (isGu ? 'આવક પત્રવ્યવહાર રજીસ્ટર (Inward Register)' : 'INWARD LETTER & CIRCULAR REGISTER')
      : dirFilter === 'OUTWARD'
        ? (isGu ? 'જાવક પત્રવ્યવહાર રજીસ્ટર (Outward Register)' : 'OUTWARD DISPATCH REGISTER')
        : (isGu ? 'આવક–જાવક પત્રવ્યવહાર રજીસ્ટર' : 'INWARD–OUTWARD LETTER REGISTER');

    const chunks = paginate(list, 14);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (c, i) {
        return '<tr>' +
          '<td>' + cell(String(idx * 14 + i + 1), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(c.direction === 'INWARD' ? (isGu ? 'આવક' : 'IN') : (isGu ? 'જાવક' : 'OUT'), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(c.ref_no || '—'), '', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(c.letter_date)), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(c.party_office || '—'), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(c.subject || '—'), 'pdf-cell-left', 'font-size:9.2px;font-weight:600;') + '</td>' +
          '<td>' + cell(esc(c.action_summary || '—'), 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(c.status), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'કોઈ પત્ર નોંધાયેલ નથી.' : 'No letters recorded.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'પ્રકાર' : 'Dir', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'પત્ર નં.' : 'Ref No.', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:17%;">' + cell(isGu ? 'કચેરી / મોકલનાર' : 'Office / Party', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:23%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:19%;">' + cell(isGu ? 'કરેલ કાર્યવાહી' : 'Action Taken', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'ક્લાર્ક / નોંધણીકાર સહી' : 'Clerk Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Circular_Register_' + dirFilter) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 7. OFFICIAL MEETING & RESOLUTION SHEET (PORTRAIT) ---------- */
  async function exportMeetingMinutesPdf(meeting, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const typeMap = {
      STAFF: isGu ? 'સ્ટાફ સભા અને ઠરાવ નોંધ' : 'STAFF MEETING MINUTES',
      SMC:   isGu ? 'SMC સભા અને ઠરાવ પત્રક' : 'SMC MEETING & RESOLUTIONS',
      PTA:   isGu ? 'વાલી-શિક્ષક (PTA) સભા નોંધ' : 'PTA MEETING MINUTES',
      OTHER: isGu ? 'શાળા સભા અને ઠરાવ નોંધ' : 'SCHOOL MEETING MINUTES'
    };
    const subtitle = typeMap[meeting.meeting_type] || typeMap.OTHER;
    const subMeta = (meeting.meeting_no ? ((isGu ? 'સભા/ઠરાવ નં.: ' : 'No.: ') + meeting.meeting_no + ' • ') : '') +
      (isGu ? 'તારીખ: ' : 'Date: ') + calc.fmtDate(meeting.meeting_date);

    const html = '<div class="pdf-page"><div class="pdf-sheet">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<table class="pdf-table" style="margin-bottom:12px;"><tbody>' +
          '<tr><td style="width:28%;background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'સભા પ્રકાર / નં.' : 'Type / Meeting No.', 'pdf-cell-left') + '</td><td>' + cell(esc(meeting.meeting_type + (meeting.meeting_no ? (' — ' + meeting.meeting_no) : '')), 'pdf-cell-left', 'font-weight:700;') + '</td></tr>' +
          '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'તારીખ' : 'Date', 'pdf-cell-left') + '</td><td>' + cell(esc(calc.fmtDate(meeting.meeting_date)), 'pdf-cell-left') + '</td></tr>' +
          '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'અધ્યક્ષ' : 'Chairperson', 'pdf-cell-left') + '</td><td>' + cell(esc(meeting.chairperson || '—'), 'pdf-cell-left') + '</td></tr>' +
          '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'હાજર સભ્યો' : 'Attendees', 'pdf-cell-left') + '</td><td>' + cell(esc(meeting.attendees_text || '—'), 'pdf-cell-left') + '</td></tr>' +
        '</tbody></table>' +
        '<div style="border:1.2px solid #CBD5E1;border-radius:10px;padding:12px 14px;background:#F8FAFC;margin-bottom:12px;">' +
          '<div style="font-size:11px;font-weight:700;color:#1E3A5F;margin-bottom:5px;">' + (isGu ? '1. સભાનો એજન્ડા (Agenda)' : '1. Meeting Agenda') + '</div>' +
          '<div style="font-size:11px;line-height:1.65;white-space:pre-wrap;color:#0F172A;">' + esc(meeting.agenda || '—') + '</div>' +
        '</div>' +
        '<div style="border:1.5px solid #0F766E;border-radius:10px;padding:14px 16px;background:#F0FDFA;min-height:240px;">' +
          '<div style="font-size:11.5px;font-weight:700;color:#0B5D57;margin-bottom:6px;">' + (isGu ? '2. ચર્ચા અને સર્વાનુમતે લેવાયેલા ઠરાવો (Resolutions)' : '2. Discussions & Resolutions Passed') + '</div>' +
          '<div style="font-size:11.2px;line-height:1.7;white-space:pre-wrap;color:#0F172A;">' + esc(meeting.resolutions || '—') + '</div>' +
        '</div>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, meeting.meeting_type === 'SMC' ? (isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign') : (isGu ? 'હાજર સ્ટાફ સહી' : 'Staff Representative Sign'), '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Meeting_' + meeting.meeting_type + '_' + meeting.meeting_date) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 8. PRINCIPAL EXECUTIVE INSPECTION BRIEF (PORTRAIT) ---------- */
  async function exportPrincipalBriefPdf(snap, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'આચાર્ય શાળા નિરીક્ષણ સારાંશ (Principal Executive Brief)' : 'PRINCIPAL EXECUTIVE SCHOOL BRIEF';
    const subMeta = (isGu ? 'તારીખ: ' : 'Date: ') + calc.fmtDate(snap.dateIso) + ' • ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27');

    const finTxt = (snap.finClosing !== null && global.SS_FIN_CALC)
      ? global.SS_FIN_CALC.fmtRs(snap.finClosing)
      : '—';

    const classAttRows = snap.schoolAtt.byClass.length ? snap.schoolAtt.byClass.map(function (c) {
      const cname = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(c.cls, isGu) : ('Std ' + c.cls.standard + '-' + c.cls.division);
      return '<tr>' +
        '<td>' + cell(esc(cname), 'pdf-cell-left', 'font-size:9.8px;font-weight:700;') + '</td>' +
        '<td>' + cell(String(c.active), '', 'font-size:9.8px;') + '</td>' +
        '<td>' + cell(c.marked > 0 ? String(c.P) : '—', '', 'font-size:9.8px;color:#15803D;font-weight:700;') + '</td>' +
        '<td>' + cell(c.marked > 0 ? String(c.A) : '—', '', 'font-size:9.8px;color:#BE123C;font-weight:700;') + '</td>' +
        '<td>' + cell(c.marked > 0 ? String(c.L) : '—', '', 'font-size:9.8px;color:#92400E;') + '</td>' +
        '<td>' + cell(c.pct !== null ? (c.pct + '%') : (isGu ? 'બાકી' : 'Pending'), '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6">' + cell(isGu ? 'કોઈ ધોરણ ઉમેરેલ નથી.' : 'No classes configured.', '', 'color:#64748B;') + '</tr>';

    const pendingCircRows = snap.pendingInward.concat(snap.pendingOutward).slice(0, 6).map(function (c) {
      return '<tr>' +
        '<td>' + cell(c.direction === 'INWARD' ? (isGu ? 'આવક' : 'IN') : (isGu ? 'જાવક' : 'OUT'), '', 'font-size:9px;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(c.ref_no || '—'), '', 'font-size:9px;') + '</td>' +
        '<td>' + cell(esc(c.subject), 'pdf-cell-left', 'font-size:9.2px;') + '</td>' +
        '<td>' + cell(esc(c.due_date ? calc.fmtDate(c.due_date) : '—'), '', 'font-size:9px;') + '</td>' +
      '</tr>';
    }).join('');

    const html = '<div class="pdf-page"><div class="pdf-sheet">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:9px;padding:8px;background:#F0F5FB;text-align:center;"><div style="font-size:8.8px;color:#475569;font-weight:600;">' + (isGu ? 'ચાલુ વિદ્યાર્થી (GR)' : 'Active GR') + '</div><div style="font-size:15px;font-weight:700;color:#1E3A5F;">' + snap.activeTotal + '</div><div style="font-size:8.5px;color:#64748B;">' + snap.activeBoys + 'B / ' + snap.activeGirls + 'G</div></div>' +
          '<div style="border:1px solid #BBF7D0;border-radius:9px;padding:8px;background:#F0FDF4;text-align:center;"><div style="font-size:8.8px;color:#15803D;font-weight:600;">' + (isGu ? 'આજની હાજરી' : "Today's Att.") + '</div><div style="font-size:15px;font-weight:700;color:#15803D;">' + (snap.schoolAtt.pct !== null ? (snap.schoolAtt.pct + '%') : '—') + '</div><div style="font-size:8.5px;color:#64748B;">' + snap.schoolAtt.P + ' / ' + snap.schoolAtt.marked + '</div></div>' +
          '<div style="border:1px solid #99F6E4;border-radius:9px;padding:8px;background:#F0FDFA;text-align:center;"><div style="font-size:8.8px;color:#0F766E;font-weight:600;">' + (isGu ? 'સ્ટાફ હાજર' : 'Staff Present') + '</div><div style="font-size:15px;font-weight:700;color:#0F766E;">' + snap.staffPresent + ' / ' + snap.staffCount + '</div><div style="font-size:8.5px;color:#64748B;">' + (isGu ? 'રજા: ' : 'Leave: ') + snap.staffOnLeave + '</div></div>' +
          '<div style="border:1px solid #FDE68A;border-radius:9px;padding:8px;background:#FFFBEB;text-align:center;"><div style="font-size:8.8px;color:#92400E;font-weight:600;">' + (isGu ? 'સંકલિત બેલેન્સ' : 'School Funds') + '</div><div style="font-size:13px;font-weight:700;color:#92400E;">' + esc(finTxt) + '</div><div style="font-size:8.5px;color:#64748B;">' + (isGu ? 'બાકી બિલ: ' : 'Bills: ') + snap.finPendingBills + '</div></div>' +
        '</div>' +

        '<div style="font-size:10.8px;font-weight:700;color:#1E3A5F;margin:8px 0 4px;">' + (isGu ? '1. ધોરણવાર આજની હાજરી સ્થિતિ' : "1. Class-Wise Today's Attendance") + '</div>' +
        '<table class="pdf-table">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:32%;">' + cell(isGu ? 'ધોરણ / વર્ગ' : 'Class', 'pdf-cell-left', 'font-size:9.5px;font-weight:700;') + '</th>' +
            '<th style="width:14%;">' + cell(isGu ? 'કુલ' : 'Total', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
            '<th style="width:13%;">' + cell('P', '', 'font-size:9.5px;font-weight:700;color:#15803D;') + '</th>' +
            '<th style="width:13%;">' + cell('A', '', 'font-size:9.5px;font-weight:700;color:#BE123C;') + '</th>' +
            '<th style="width:13%;">' + cell('L', '', 'font-size:9.5px;font-weight:700;color:#92400E;') + '</th>' +
            '<th style="width:15%;">' + cell('%', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
          '</tr></thead>' +
          '<tbody>' + classAttRows + '</tbody>' +
        '</table>' +

        '<div style="font-size:10.8px;font-weight:700;color:#1E3A5F;margin:12px 0 4px;">' + (isGu ? '2. બાકી પત્રવ્યવહાર અને કાર્યો' : '2. Pending Circulars & Action Items') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;"><div style="font-size:8.8px;color:#64748B;">' + (isGu ? 'બાકી આવક/જાવક' : 'Pending Letters') + '</div><div style="font-size:13px;font-weight:700;color:#1E3A5F;">' + (snap.pendingInward.length + snap.pendingOutward.length) + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;"><div style="font-size:8.8px;color:#64748B;">' + (isGu ? 'બાકી વર્ગ કાર્યો' : 'Open Class Tasks') + '</div><div style="font-size:13px;font-weight:700;color:#0F766E;">' + snap.openClassTasks.length + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;"><div style="font-size:8.8px;color:#64748B;">' + (isGu ? 'નોંધાયેલ સભાઓ' : 'Meetings Logged') + '</div><div style="font-size:13px;font-weight:700;color:#1E3A5F;">' + snap.meetings.length + '</div></div>' +
        '</div>' +
        (pendingCircRows
          ? ('<table class="pdf-table"><thead><tr style="background:#EEF4FA;"><th style="width:10%;">' + cell(isGu ? 'પ્રકાર' : 'Dir') + '</th><th style="width:18%;">' + cell(isGu ? 'પત્ર નં.' : 'Ref') + '</th><th style="width:54%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left') + '</th><th style="width:18%;">' + cell(isGu ? 'મુદત' : 'Due') + '</th></tr></thead><tbody>' + pendingCircRows + '</tbody></table>')
          : '<div style="border:1px dashed #CBD5E1;border-radius:8px;padding:12px;text-align:center;font-size:10px;color:#15803D;font-weight:600;">' + (isGu ? '✅ કોઈ બાકી પત્રવ્યવહાર નથી.' : '✅ No pending letters.') + '</div>') +
        '<div style="font-size:10.8px;font-weight:700;color:#1E3A5F;margin:12px 0 4px;">' + (isGu ? '3. સમિતિઓ (SMC / બાળ સમિતિ), વાર્ષિક પ્રવૃત્તિ અને OMR કસોટી સારાંશ' : '3. Committees (SMC / Bal Samiti), Annual Activities & OMR Pulse') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:6px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;"><div style="font-size:8.4px;color:#475569;font-weight:600;">' + (isGu ? 'SMC સભ્યો / ઠરાવ' : 'SMC Mem / Res') + '</div><div style="font-size:12.5px;font-weight:700;color:#1E3A5F;">' + (snap.smcMembersCount || 0) + ' / ' + (snap.smcResolutionsCount || 0) + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;"><div style="font-size:8.4px;color:#475569;font-weight:600;">' + (isGu ? 'બાળ સમિતિ / PTA' : 'Bal Samiti / PTA') + '</div><div style="font-size:12.5px;font-weight:700;color:#0F766E;">' + (snap.balSamitisCount || 0) + ' / ' + (snap.ptaMeetingsCount || 0) + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;"><div style="font-size:8.4px;color:#475569;font-weight:600;">' + (isGu ? 'વાર્ષિક ઇવેન્ટ / વિજેતા' : 'Events / Awards') + '</div><div style="font-size:12.5px;font-weight:700;color:#B45309;">' + (snap.eventsCount || 0) + ' / ' + (snap.awardsCount || 0) + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;"><div style="font-size:8.4px;color:#475569;font-weight:600;">' + (isGu ? 'OMR ટેસ્ટ / શીટ્સ' : 'OMR Tests / Graded') + '</div><div style="font-size:12.5px;font-weight:700;color:#1D4ED8;">' + (snap.omrTestsCount || 0) + ' / ' + (snap.omrGradedCount || 0) + '</div></div>' +
        '</div>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'નિરીક્ષણ અધિકારી સહી / શેર' : 'Inspecting Officer Sign', (isGu ? 'પ્રિન્ટ તારીખ: ' : 'Printed: ') + calc.fmtDate(calc.todayIso())) +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Principal_Brief_' + snap.dateIso) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 9. CLASS OVERALL PERFORMANCE & GRADING REPORT (PORTRAIT) ---------- */
  async function exportClassPerformancePdf(perf, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const clsName = perf.cls && global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(perf.cls, isGu) : 'Class';
    const trName = perf.teacher ? pickBi(perf.teacher.name_en, perf.teacher.name_gu) : '—';
    const subtitle = (isGu ? 'વર્ગ એકંદર પરફોર્મન્સ અને ગ્રેડિંગ પત્રક — ' : 'CLASS OVERALL PERFORMANCE & GRADING — ') + clsName;
    const subMeta = (isGu ? 'વર્ગ શિક્ષક: ' : 'Class Teacher: ') + trName + ' • ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27');

    const examRows = ['term1', 'term2', 'annual'].map(function (et) {
      const lbl = et === 'term1' ? (isGu ? 'પ્રથમ સત્ર' : 'First Term') : et === 'term2' ? (isGu ? 'દ્વિતીય સત્ર' : 'Second Term') : (isGu ? 'વાર્ષિક પરીક્ષા' : 'Annual Exam');
      const sm = perf.examResults && perf.examResults[et];
      return '<tr>' +
        '<td>' + cell('<strong>' + esc(lbl) + '</strong>', 'pdf-cell-left', 'font-size:9.5px;') + '</td>' +
        '<td>' + cell(sm ? String(sm.appeared) : '—', '', 'font-size:9.5px;') + '</td>' +
        '<td>' + cell(sm && sm.appeared > 0 ? (sm.passed + ' (' + sm.passPct + '%)') : '—', '', 'font-size:9.5px;color:#15803D;font-weight:700;') + '</td>' +
        '<td>' + cell(sm && sm.appeared > 0 ? (sm.avgPct + '%') : '—', '', 'font-size:9.5px;font-weight:700;color:#1E3A5F;') + '</td>' +
      '</tr>';
    }).join('');

    const rubricRows = perf.entries.length ? perf.entries.slice(0, 10).map(function (en) {
      const p = en.row;
      const sc = en.score;
      return '<tr>' +
        '<td>' + cell(esc(calc.fmtDate(p.eval_date)), '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(esc(p.period_label || '—'), 'pdf-cell-left', 'font-size:8.8px;font-weight:600;') + '</td>' +
        '<td>' + cell(sc.cleanliness + '/10', '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(sc.behaviour + '/10', '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(sc.assembly + '/10', '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(sc.homework + '/10', '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(sc.achievement + '/10', '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(sc.grade) + '</strong> (' + sc.pct + '%)', '', 'font-size:8.8px;color:#0F766E;') + '</td>' +
        '<td>' + cell(esc([p.achievements_text, p.remarks].filter(Boolean).join(' • ') || '—'), 'pdf-cell-left', 'font-size:8.5px;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="9">' + cell(isGu ? 'હજુ કોઈ વર્ગ ગ્રેડિંગ નોંધ ઉમેરેલ નથી.' : 'No class grading evaluations logged yet.', '', 'color:#64748B;') + '</tr>';

    const html = '<div class="pdf-page"><div class="pdf-sheet">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">' +
          '<div style="border:1.5px solid #1E3A5F;border-radius:9px;padding:8px;background:#EEF4FA;text-align:center;"><div style="font-size:8.8px;color:#1E3A5F;font-weight:700;">' + (isGu ? 'એકંદર વર્ગ ગ્રેડ' : 'Overall Grade') + '</div><div style="font-size:20px;font-weight:700;color:#1E3A5F;">' + esc(perf.overallGrade) + '</div><div style="font-size:8.5px;color:#475569;">' + (perf.overallPct !== null ? (perf.overallPct + '%') : '—') + '</div></div>' +
          '<div style="border:1px solid #BBF7D0;border-radius:9px;padding:8px;background:#F0FDF4;text-align:center;"><div style="font-size:8.8px;color:#15803D;font-weight:600;">' + (isGu ? 'પરિણામ સરેરાશ' : 'Academic Result') + '</div><div style="font-size:15px;font-weight:700;color:#15803D;">' + (perf.latestExamAvg !== null ? (perf.latestExamAvg + '%') : '—') + '</div><div style="font-size:8.5px;color:#64748B;">' + (perf.latestPassPct !== null ? ('Pass: ' + perf.latestPassPct + '%') : '—') + '</div></div>' +
          '<div style="border:1px solid #99F6E4;border-radius:9px;padding:8px;background:#F0FDFA;text-align:center;"><div style="font-size:8.8px;color:#0F766E;font-weight:600;">' + (isGu ? 'સ્વચ્છતા / વર્તન / સિદ્ધિ' : 'Co-Scholastic Avg') + '</div><div style="font-size:15px;font-weight:700;color:#0F766E;">' + (perf.rubricAvgPct !== null ? (perf.rubricAvgPct + '%') : '—') + '</div><div style="font-size:8.5px;color:#64748B;">' + perf.entries.length + ' ' + (isGu ? 'મૂલ્યાંકન' : 'Reviews') + '</div></div>' +
          '<div style="border:1px solid #FDE68A;border-radius:9px;padding:8px;background:#FFFBEB;text-align:center;"><div style="font-size:8.8px;color:#92400E;font-weight:600;">' + (isGu ? 'માસિક હાજરી %' : 'Monthly Att. %') + '</div><div style="font-size:15px;font-weight:700;color:#92400E;">' + (perf.monthAttPct !== null ? (perf.monthAttPct + '%') : '—') + '</div><div style="font-size:8.5px;color:#64748B;">' + perf.studentCount + ' ' + (isGu ? 'વિદ્યાર્થી' : 'Students') + '</div></div>' +
        '</div>' +

        '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin:6px 0 4px;">' + (isGu ? '1. પરીક્ષા પરિણામ પ્રદર્શન (Result Performance)' : '1. Academic Exam Performance') + '</div>' +
        '<table class="pdf-table" style="margin-bottom:12px;">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:32%;">' + cell(isGu ? 'પરીક્ષા સત્ર' : 'Exam Term', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
            '<th style="width:18%;">' + cell(isGu ? 'ઉપસ્થિત' : 'Appeared', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
            '<th style="width:26%;">' + cell(isGu ? 'ઉત્તીર્ણ (Pass %)' : 'Passed (Pass %)', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
            '<th style="width:24%;">' + cell(isGu ? 'વર્ગ સરેરાશ %' : 'Class Avg %', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '</tr></thead><tbody>' + examRows + '</tbody>' +
        '</table>' +

        '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin:6px 0 4px;">' + (isGu ? '2. સ્વચ્છતા, શિસ્ત/વર્તન, પ્રાર્થના, હોમવર્ક અને વિદ્યાર્થી સિદ્ધિઓ મૂલ્યાંકન' : '2. Cleanliness, Behaviour, Assembly, Notebooks & Achievements Log') + '</div>' +
        '<table class="pdf-table">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:10%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
            '<th style="width:12%;">' + cell(isGu ? 'માસ/સત્ર' : 'Period', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
            '<th style="width:7.5%;">' + cell(isGu ? 'સ્વચ્છ.' : 'Clean', '', 'font-size:8.2px;font-weight:700;') + '</th>' +
            '<th style="width:7.5%;">' + cell(isGu ? 'વર્તન' : 'Behav', '', 'font-size:8.2px;font-weight:700;') + '</th>' +
            '<th style="width:7.5%;">' + cell(isGu ? 'પ્રાર્થ.' : 'Assem', '', 'font-size:8.2px;font-weight:700;') + '</th>' +
            '<th style="width:7.5%;">' + cell(isGu ? 'હોમ.' : 'HW', '', 'font-size:8.2px;font-weight:700;') + '</th>' +
            '<th style="width:7.5%;">' + cell(isGu ? 'સિદ્ધિ' : 'Achiev', '', 'font-size:8.2px;font-weight:700;') + '</th>' +
            '<th style="width:11.5%;">' + cell(isGu ? 'ગ્રેડ' : 'Grade', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
            '<th style="width:29%;">' + cell(isGu ? 'સિદ્ધિઓ / નોંધ' : 'Highlights / Remarks', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
          '</tr></thead><tbody>' + rubricRows + '</tbody>' +
        '</table>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', (isGu ? 'પ્રિન્ટ તારીખ: ' : 'Printed: ') + calc.fmtDate(calc.todayIso())) +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Class_Performance_' + clsName) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 10. OFFICIAL 4-TYPE NOTICE PDF (PORTRAIT) ---------- */
  async function exportOfficialNoticePdf(notice, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const typeLabels = {
      TEACHER: isGu ? 'શિક્ષક / સ્ટાફ નોટિસ (Teacher Notice)' : 'TEACHER / STAFF NOTICE',
      SCHOOL:  isGu ? 'જાહેર શાળા નોટિસ (School Notice)' : 'GENERAL SCHOOL NOTICE',
      CLASS:   isGu ? 'વર્ગ નોટિસ (Class Notice)' : 'CLASS NOTICE',
      PARENT:  isGu ? 'વિદ્યાર્થી – વાલી નોટિસ (Parent Notice)' : 'STUDENT & PARENT NOTICE'
    };
    const subtitle = typeLabels[notice.notice_type] || typeLabels.SCHOOL;
    const subMeta = (notice.notice_no ? ((isGu ? 'નોટિસ નં.: ' : 'Notice No.: ') + notice.notice_no + ' • ') : '') +
      (isGu ? 'તારીખ: ' : 'Date: ') + calc.fmtDate(notice.notice_date);

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:26px 28px;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:1px solid #CBD5E1;border-radius:8px;background:#F8FAFC;font-size:11px;margin-bottom:14px;">' +
          '<span><strong>' + (isGu ? 'નોટિસ નં.: ' : 'Notice No.: ') + '</strong>' + esc(notice.notice_no || '—') + '</span>' +
          '<span><strong>' + (isGu ? 'પ્રતિ: ' : 'To: ') + '</strong>' + esc(notice.target_label || (isGu ? 'સંબંધિત સર્વે' : 'All Concerned')) + '</span>' +
          '<span><strong>' + (isGu ? 'તારીખ: ' : 'Date: ') + '</strong>' + esc(calc.fmtDate(notice.notice_date)) + '</span>' +
        '</div>' +
        '<div style="padding:10px 14px;border-left:4px solid #1E3A5F;background:#EEF4FA;border-radius:6px;margin-bottom:16px;font-size:12.5px;font-weight:700;color:#1E3A5F;">' +
          (isGu ? 'વિષય: ' : 'Subject: ') + esc(notice.subject || '—') +
        '</div>' +
        '<div style="border:1.2px solid #CBD5E1;border-radius:10px;padding:18px 20px;min-height:420px;font-size:12.5px;line-height:1.95;white-space:pre-wrap;color:#0F172A;background:#FFFFFF;">' +
          esc(notice.body_text || '') +
        '</div>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, notice.notice_type === 'TEACHER' ? (isGu ? 'નોટિસ જોયાની સ્ટાફ સહી' : 'Staff Acknowledgment Sign') : (isGu ? 'શાળાનો સિક્કો' : 'School Seal'), '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Notice_' + (notice.notice_no || notice.notice_date)) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 11. VISITOR REGISTER PDF (LANDSCAPE) ---------- */
  async function exportVisitorRegisterPdf(visitors, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const list = (visitors || []).slice().sort(function (a, b) {
      return String(b.visit_date || '').localeCompare(String(a.visit_date || ''));
    });
    const subtitle = isGu ? 'શાળા મુલાકાતી રજીસ્ટર (Visitor Register)' : 'SCHOOL VISITOR REGISTER';
    const chunks = paginate(list, 15);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (v, i) {
        return '<tr>' +
          '<td>' + cell(String(idx * 15 + i + 1), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(v.visit_date)), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(v.visitor_name), 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(v.org_desig || '—'), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(v.mobile || '—'), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(v.purpose || '—'), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(v.in_time || '—'), '', 'font-size:9px;font-weight:700;color:#15803D;') + '</td>' +
          '<td>' + cell(esc(v.out_time || '—'), '', 'font-size:9px;font-weight:700;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(v.remarks || '—'), 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="9">' + cell(isGu ? 'કોઈ મુલાકાતી નોંધાયેલ નથી.' : 'No visitors logged.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:17%;">' + cell(isGu ? 'મુલાકાતીનું નામ' : 'Visitor Name', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'હોદ્દો / સંસ્થા' : 'Org / Designation', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'મોબાઇલ' : 'Mobile', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:17%;">' + cell(isGu ? 'મુલાકાતનું કારણ' : 'Purpose', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'આવ્યા' : 'In', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'ગયા' : 'Out', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'નોંધ / સહી' : 'Remarks', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'નોંધણીકાર સહી' : 'Register Keeper Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Visitor_Register_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 12. STAFF MOVEMENT REGISTER PDF (LANDSCAPE) ---------- */
  async function exportMovementRegisterPdf(movements, school, lang) {
    const calc = global.SS_OPS_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const list = (movements || []).slice().sort(function (a, b) {
      return String(b.move_date || '').localeCompare(String(a.move_date || ''));
    });
    const subtitle = isGu ? 'સ્ટાફ મૂવમેન્ટ રજીસ્ટર (Staff Movement Register)' : 'STAFF MOVEMENT REGISTER';
    const chunks = paginate(list, 15);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (m, i) {
        return '<tr>' +
          '<td>' + cell(String(idx * 15 + i + 1), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(m.move_date)), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(m.staff_name || '—'), 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(m.reason || '—'), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(m.out_time || '—'), '', 'font-size:9px;font-weight:700;color:#BE123C;') + '</td>' +
          '<td>' + cell(esc(m.in_time || '—'), '', 'font-size:9px;font-weight:700;color:#15803D;') + '</td>' +
          '<td>' + cell(m.status === 'RETURNED' ? (isGu ? 'પરત આવ્યા' : 'Returned') : (isGu ? 'બહાર છે' : 'Out'), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(m.remarks || '—'), 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'કોઈ મૂવમેન્ટ નોંધાયેલ નથી.' : 'No staff movements logged.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'શિક્ષક / કર્મચારી નામ' : 'Staff Name', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:25%;">' + cell(isGu ? 'જવાનું કારણ / સ્થળ' : 'Reason / Destination', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'જવા સમય' : 'Out Time', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'પરત સમય' : 'Return', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'નોંધ / સહી' : 'Remarks', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'કર્મચારી સહી' : 'Staff Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Movement_Register_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  global.SS_OPS_PDF = {
    getSaraswatiDataUrl,
    exportMonthlyAttendancePdf,
    exportAbsenteeListPdf,
    exportStaffMusterPdf,
    exportClassRosterPdf,
    exportClassLogsPdf,
    exportCircularRegisterPdf,
    exportMeetingMinutesPdf,
    exportPrincipalBriefPdf,
    exportClassPerformancePdf,
    exportOfficialNoticePdf,
    exportVisitorRegisterPdf,
    exportMovementRegisterPdf
  };
})(window);

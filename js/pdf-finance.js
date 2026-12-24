/* ==========================================================================
   PHASE 7 FINANCE A4 PDF TEMPLATES — PORTRAIT (794x1123) & LANDSCAPE (1122x794)
   Uses SS_PDF.renderPagesToPdf & SS_PHOTOS.getAssetDataUrl.
   True flexbox middle/center alignment via .pdf-cell. ZERO UI footer credits.
   ========================================================================== */
(function (global) {
  'use strict';

  function cell(inner, alignCls, extraStyle) {
    return '<div class="pdf-cell ' + (alignCls || '') + '" style="' + (extraStyle || '') + '">' + inner + '</div>';
  }

  async function loadBranding(school) {
    const logoUrl = (school && school.logo_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school && school.principal_sign_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    return { logoUrl: logoUrl, signUrl: signUrl };
  }

  function docHeaderHtml(school, lang, subtitle, fy, logoUrl, compact) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compact ? '6px' : '9px') + ';margin-bottom:' + (compact ? '8px' : '10px') + ';">' +
      (logoUrl ? '<img src="' + logoUrl + '" style="width:' + (compact ? '44px' : '54px') + ';height:' + (compact ? '44px' : '54px') + ';object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:' + (compact ? '14.5px' : '16.5px') + ';font-weight:700;color:#1E3A5F;line-height:1.22;">' + esc(name) + '</div>' +
        (addr ? '<div style="font-size:10px;color:#475569;margin-top:1px;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9.5px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') +
          ' &bull; ' + (isGu ? 'નાણાકીય વર્ષ (FY): ' : 'Financial Year (FY): ') + esc(fy) + '</div>' +
        '<div style="margin-top:5px;display:inline-flex;align-items:center;justify-content:center;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.5px;font-weight:700;">' + esc(subtitle) + '</div>' +
      '</div>' +
    '</div>';
  }

  function sigFooterHtml(school, lang, signUrl, leftLabel, pageInfo) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const leftTxt = leftLabel || (isGu ? 'હિસાબનીશ / SMC અધ્યક્ષ સહી' : 'Accountant / SMC Chair Sign');

    return '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding-top:10px;border-top:1px dashed #94A3B8;margin-top:8px;">' +
      '<div style="text-align:center;min-width:170px;">' +
        '<div style="height:30px;"></div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:10px;font-weight:700;color:#1E3A5F;">' + esc(leftTxt) + '</div>' +
      '</div>' +
      '<div style="font-size:9.5px;color:#64748B;font-weight:600;text-align:center;">' + esc(pageInfo || '') + '</div>' +
      '<div style="text-align:center;min-width:170px;">' +
        '<div style="height:30px;display:flex;align-items:center;justify-content:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:28px;max-width:110px;object-fit:contain;" />' : '') +
        '</div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:10px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
      '</div>' +
    '</div>';
  }

  function paginate(list, perPage) {
    if (!list.length) return [[]];
    const pages = [];
    for (let i = 0; i < list.length; i += perPage) {
      pages.push(list.slice(i, i + perPage));
    }
    return pages;
  }

  /* ---------- 1. SINGLE ACCOUNT BOOK (CASH / PRINCIPAL / SMC) — LANDSCAPE ---------- */
  async function exportAccountBookPdf(snap, accountCode, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const meta = calc.getAccountMeta(accountCode);
    const accStat = snap.accounts[accountCode];

    const titleMap = {
      CASH:      isGu ? 'રોકડ રોજમેળ (Cash Book)' : 'SCHOOL CASH BOOK',
      PRINCIPAL: isGu ? 'આચાર્ય ખાતાવહી (Principal Account Book)' : 'PRINCIPAL ACCOUNT BOOK',
      SMC:       isGu ? 'SMC ખાતાવહી (SMC Account Book)' : 'SMC ACCOUNT BOOK'
    };
    const subtitle = titleMap[accountCode] || meta.gu;

    // Filter rows affecting this account
    const relevant = snap.txs.filter(function (item) {
      const tx = item.tx;
      if (tx.tx_type === 'REVERSAL') return item.deltaByAcc[accountCode] !== 0;
      return tx.account_code === accountCode || tx.contra_to_account === accountCode;
    });

    const chunks = paginate(relevant, 14);
    const pages = chunks.map(function (chunk, idx) {
      const rowsHtml = chunk.length ? chunk.map(function (item) {
        const tx = item.tx;
        const delta = item.deltaByAcc[accountCode] || 0;
        const inAmt = delta > 0 ? calc.fmtRs(delta) : '—';
        const outAmt = delta < 0 ? calc.fmtRs(Math.abs(delta)) : '—';
        const grantObj = tx.grant_id && snap.grantMap[tx.grant_id] ? snap.grantMap[tx.grant_id].grant : null;
        const grantLbl = grantObj ? pickBi(grantObj.name_en, grantObj.name_gu, '') : (isGu ? 'જનરલ' : 'General');
        const typeLbl = tx.tx_type === 'CONTRA'
          ? (tx.account_code === accountCode ? ('→ ' + calc.getAccountLabel(tx.contra_to_account, lang)) : ('← ' + calc.getAccountLabel(tx.account_code, lang)))
          : tx.tx_type;
        const narr = [tx.party, tx.narration, tx.smc_res_no ? ('ઠરાવ: ' + tx.smc_res_no) : ''].filter(Boolean).join(' • ');
        const strike = item.isReversed ? 'text-decoration:line-through;color:#94A3B8;' : '';

        return '<tr style="' + strike + '">' +
          '<td>' + cell(esc(calc.fmtDate(tx.tx_date)), '', 'font-size:9.5px;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(tx.voucher_no || '—'), '', 'font-size:9.5px;font-weight:700;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(typeLbl), '', 'font-size:9px;font-weight:600;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(grantLbl), 'pdf-cell-left', 'font-size:9.5px;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(narr || '—'), 'pdf-cell-left', 'font-size:9.5px;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(inAmt), 'pdf-cell-right', 'font-size:9.8px;font-weight:700;color:#15803D;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(outAmt), 'pdf-cell-right', 'font-size:9.8px;font-weight:700;color:#BE123C;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtRs(item.runningByAcc[accountCode])), 'pdf-cell-right', 'font-size:9.8px;font-weight:700;color:#1E3A5F;min-height:26px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'આ નાણાકીય વર્ષમાં કોઈ એન્ટ્રી નોંધાયેલ નથી.' : 'No entries recorded for this FY.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      const summaryStrip = (idx === chunks.length - 1) ? (
        '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:8px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:6px 8px;background:#F8FAFC;text-align:center;"><div style="font-size:9px;color:#64748B;font-weight:600;">' + (isGu ? 'ઉઘડતી સિલક' : 'Opening') + '</div><div style="font-size:12px;font-weight:700;color:#1E3A5F;">' + esc(calc.fmtRs(accStat.opening)) + '</div></div>' +
          '<div style="border:1px solid #BBF7D0;border-radius:8px;padding:6px 8px;background:#F0FDF4;text-align:center;"><div style="font-size:9px;color:#15803D;font-weight:600;">' + (isGu ? 'કુલ આવક' : 'Receipts') + '</div><div style="font-size:12px;font-weight:700;color:#15803D;">' + esc(calc.fmtRs(accStat.receipts)) + '</div></div>' +
          '<div style="border:1px solid #FECDD3;border-radius:8px;padding:6px 8px;background:#FFF1F2;text-align:center;"><div style="font-size:9px;color:#BE123C;font-weight:600;">' + (isGu ? 'કુલ ખર્ચ' : 'Payments') + '</div><div style="font-size:12px;font-weight:700;color:#BE123C;">' + esc(calc.fmtRs(accStat.payments)) + '</div></div>' +
          '<div style="border:1px solid #DBEAFE;border-radius:8px;padding:6px 8px;background:#EFF6FF;text-align:center;"><div style="font-size:9px;color:#1D4ED8;font-weight:600;">' + (isGu ? 'કોન્ટ્રા (+ / -)' : 'Net Contra') + '</div><div style="font-size:12px;font-weight:700;color:#1D4ED8;">' + esc(calc.fmtRs(accStat.contraIn - accStat.contraOut)) + '</div></div>' +
          '<div style="border:1.5px solid #1E3A5F;border-radius:8px;padding:6px 8px;background:#EEF4FA;text-align:center;"><div style="font-size:9px;color:#1E3A5F;font-weight:700;">' + (isGu ? 'બંધ સિલક' : 'Closing Balance') + '</div><div style="font-size:12.5px;font-weight:700;color:#1E3A5F;">' + esc(calc.fmtRs(accStat.closing)) + '</div></div>' +
        '</div>'
      ) : '';

      return {
        label: subtitle + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, snap.fy, logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:9%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'વાઉચર નં.' : 'Voucher', '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'પ્રકાર' : 'Type', '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'ગ્રાન્ટ / ફંડ' : 'Grant / Fund', '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</th>' +
                '<th style="width:26%;">' + cell(isGu ? 'વિગત / પાર્ટી / ઠરાવ નં.' : 'Particulars / Party', '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'જમા (+)' : 'Credit (+)', '', 'font-size:9.8px;font-weight:700;color:#15803D;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'ઉધાર (-)' : 'Debit (-)', '', 'font-size:9.8px;font-weight:700;color:#BE123C;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'સિલક' : 'Balance', '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
            summaryStrip +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, '', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    const fname = global.SS_PDF.cleanFilename(meta.prefix + '_Book_' + snap.fy) + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'landscape' });
  }

  /* ---------- 2. COMBINED 3-ACCOUNT SUMMARY & RECONCILIATION (PORTRAIT) ---------- */
  async function exportCombinedSummaryPdf(snap, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'સંકલિત શાળા હિસાબ અને ખાતા મેળવણી પત્રક' : 'COMBINED 3-ACCOUNT SUMMARY & RECONCILIATION';

    const accRows = calc.ACCOUNTS.map(function (m) {
      const a = snap.accounts[m.code];
      return '<tr>' +
        '<td>' + cell(esc(isGu ? m.gu : m.en), 'pdf-cell-left', 'font-weight:700;font-size:10px;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(a.opening)), 'pdf-cell-right', 'font-size:10px;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(a.receipts)), 'pdf-cell-right', 'font-size:10px;color:#15803D;font-weight:600;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(a.payments)), 'pdf-cell-right', 'font-size:10px;color:#BE123C;font-weight:600;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(a.contraIn - a.contraOut)), 'pdf-cell-right', 'font-size:10px;color:#1D4ED8;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(a.closing)), 'pdf-cell-right', 'font-size:10.5px;font-weight:700;color:#1E3A5F;') + '</td>' +
      '</tr>';
    }).join('');

    const grantRows = snap.grants.length ? snap.grants.map(function (gs) {
      const nm = pickBi(gs.grant.name_en, gs.grant.name_gu, 'Grant');
      return '<tr>' +
        '<td>' + cell(esc(nm), 'pdf-cell-left', 'font-size:9.8px;font-weight:600;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(gs.opening)), 'pdf-cell-right', 'font-size:9.8px;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(gs.received)), 'pdf-cell-right', 'font-size:9.8px;color:#15803D;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(gs.spent)), 'pdf-cell-right', 'font-size:9.8px;color:#BE123C;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(gs.closing)), 'pdf-cell-right', 'font-size:10px;font-weight:700;color:#1E3A5F;') + '</td>' +
        '<td>' + cell(gs.utilPct + '%', '', 'font-size:9.8px;font-weight:700;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6">' + cell(isGu ? 'કોઈ ગ્રાન્ટ ઉમેરેલ નથી.' : 'No grants defined.', '', 'color:#64748B;') + '</tr>';

    const healthRows = snap.health.checks.map(function (chk) {
      const icon = chk.ok ? '✅' : (chk.warnOnly ? '⚠️' : '❌');
      const col = chk.ok ? '#15803D' : (chk.warnOnly ? '#92400E' : '#BE123C');
      return '<div style="font-size:10px;font-weight:600;color:' + col + ';padding:3px 0;">' + icon + ' ' + esc(isGu ? chk.gu : chk.en) + '</div>';
    }).join('');

    const html = '<div class="pdf-page"><div class="pdf-sheet">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, snap.fy, logoUrl, false) +
        '<div style="font-size:11px;font-weight:700;color:#1E3A5F;margin:6px 0 4px;">' + (isGu ? '1. ત્રણેય ખાતાવાર સારાંશ (Cash / Principal / SMC)' : '1. Account-Wise Summary') + '</div>' +
        '<table class="pdf-table">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:24%;">' + cell(isGu ? 'ખાતાનું નામ' : 'Account', '', 'font-size:10px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'ઉઘડતી' : 'Opening', '', 'font-size:10px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'કુલ આવક' : 'Receipts', '', 'font-size:10px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'કુલ ખર્ચ' : 'Payments', '', 'font-size:10px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'કોન્ટ્રા નેટ' : 'Net Contra', '', 'font-size:10px;font-weight:700;') + '</th>' +
            '<th style="width:16%;">' + cell(isGu ? 'બંધ સિલક' : 'Closing', '', 'font-size:10px;font-weight:700;') + '</th>' +
          '</tr></thead>' +
          '<tbody>' + accRows +
            '<tr style="background:#EEF4FA;font-weight:700;">' +
              '<td>' + cell(isGu ? 'કુલ સંકલિત શાળા બેલેન્સ' : 'TOTAL COMBINED', 'pdf-cell-left', 'font-size:10.2px;font-weight:700;color:#1E3A5F;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.totals.opening)), 'pdf-cell-right', 'font-size:10.2px;font-weight:700;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.totals.receipts)), 'pdf-cell-right', 'font-size:10.2px;font-weight:700;color:#15803D;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.totals.payments)), 'pdf-cell-right', 'font-size:10.2px;font-weight:700;color:#BE123C;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.totals.netContra)), 'pdf-cell-right', 'font-size:10.2px;font-weight:700;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.totals.closing)), 'pdf-cell-right', 'font-size:11px;font-weight:700;color:#1E3A5F;') + '</td>' +
            '</tr>' +
          '</tbody>' +
        '</table>' +

        '<div style="font-size:11px;font-weight:700;color:#1E3A5F;margin:12px 0 4px;">' + (isGu ? '2. ગ્રાન્ટ અને ફંડ વપરાશ સારાંશ' : '2. Grant & Fund Balance Summary') + '</div>' +
        '<table class="pdf-table">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:32%;">' + cell(isGu ? 'ગ્રાન્ટ / ફંડ' : 'Grant / Fund', '', 'font-size:9.8px;font-weight:700;') + '</th>' +
            '<th style="width:14%;">' + cell(isGu ? 'ઉઘડતી' : 'Opening', '', 'font-size:9.8px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'મળેલ' : 'Received', '', 'font-size:9.8px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'ખર્ચ' : 'Spent', '', 'font-size:9.8px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'બાકી સિલક' : 'Balance', '', 'font-size:9.8px;font-weight:700;') + '</th>' +
            '<th style="width:9%;">' + cell('%', '', 'font-size:9.8px;font-weight:700;') + '</th>' +
          '</tr></thead>' +
          '<tbody>' + grantRows +
            '<tr style="background:#F8FAFC;">' +
              '<td>' + cell(isGu ? 'જનરલ / બિન-ગ્રાન્ટ પૂલ' : 'General / Unallocated Pool', 'pdf-cell-left', 'font-size:9.8px;font-weight:600;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.grantTotals.unallocatedOpening)), 'pdf-cell-right', 'font-size:9.8px;') + '</td>' +
              '<td colspan="2">' + cell('—', '', 'font-size:9.5px;color:#64748B;') + '</td>' +
              '<td>' + cell(esc(calc.fmtRs(snap.grantTotals.unallocatedClosing)), 'pdf-cell-right', 'font-size:10px;font-weight:700;') + '</td>' +
              '<td>' + cell('—', '', 'font-size:9.5px;') + '</td>' +
            '</tr>' +
          '</tbody>' +
        '</table>' +

        '<div style="margin-top:12px;border:1px solid #CBD5E1;border-radius:10px;padding:10px 12px;background:#F8FAFC;">' +
          '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin-bottom:4px;">' + (isGu ? '3. સ્વચાલિત હિસાબ મેળવણી તપાસ (Audit Parity)' : '3. Automated Reconciliation Health') + '</div>' +
          healthRows +
        '</div>' +

        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;"><div style="font-size:9px;color:#64748B;">' + (isGu ? 'કુલ બિલ નોંધાયેલ' : 'Total Bills') + '</div><div style="font-size:12px;font-weight:700;color:#1E3A5F;">' + snap.bills.length + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;"><div style="font-size:9px;color:#64748B;">' + (isGu ? 'દાતા (રોકડ + વસ્તુ)' : 'Donors (Cash + In-Kind)') + '</div><div style="font-size:12px;font-weight:700;color:#0F766E;">' + snap.donors.length + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;"><div style="font-size:9px;color:#64748B;">' + (isGu ? 'ડેડસ્ટોક કિંમત' : 'Active Dead Stock') + '</div><div style="font-size:12px;font-weight:700;color:#1E3A5F;">' + esc(calc.fmtRs(snap.assetSummary.activeValue)) + '</div></div>' +
        '</div>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, '', (isGu ? 'પ્રિન્ટ તારીખ: ' : 'Printed: ') + calc.fmtDate(calc.todayIso())) +
    '</div></div>';

    const fname = global.SS_PDF.cleanFilename('School_Accounts_Summary_' + snap.fy) + '.pdf';
    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], fname, { orientation: 'portrait' });
  }

  /* ---------- 3. GRANT UTILIZATION STATEMENT (PORTRAIT) ---------- */
  async function exportGrantPdf(snap, grantId, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const gs = snap.grantMap[grantId];
    if (!gs) return;
    const gName = pickBi(gs.grant.name_en, gs.grant.name_gu, 'Grant');
    const subtitle = (isGu ? 'ગ્રાન્ટ વપરાશ પત્રક — ' : 'GRANT UTILIZATION STATEMENT — ') + gName;

    const gTxs = snap.txs.filter(function (row) {
      return row.tx.grant_id === grantId && !row.isReversed && row.tx.tx_type !== 'REVERSAL';
    });

    const chunks = paginate(gTxs, 16);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (row, i) {
        const tx = row.tx;
        return '<tr>' +
          '<td>' + cell(String(idx * 16 + i + 1), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(tx.tx_date)), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(tx.voucher_no || '—'), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.getAccountLabel(tx.account_code, lang)), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc([tx.party, tx.narration, tx.smc_res_no ? ('ઠરાવ: ' + tx.smc_res_no) : ''].filter(Boolean).join(' • ') || '—'), 'pdf-cell-left', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(tx.tx_type === 'RECEIPT' ? esc(calc.fmtRs(tx.amount_paise)) : '—', 'pdf-cell-right', 'font-size:9.5px;color:#15803D;font-weight:700;') + '</td>' +
          '<td>' + cell(tx.tx_type === 'PAYMENT' ? esc(calc.fmtRs(tx.amount_paise)) : '—', 'pdf-cell-right', 'font-size:9.5px;color:#BE123C;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'આ ગ્રાન્ટમાં કોઈ વ્યવહાર નોંધાયેલ નથી.' : 'No transactions under this grant.', '', 'color:#64748B;') + '</tr>';

      return {
        label: gName + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, snap.fy, logoUrl, false) +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px;">' +
              '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:6px;text-align:center;"><div style="font-size:9px;color:#64748B;">' + (isGu ? 'ઉઘડતી સિલક' : 'Opening') + '</div><div style="font-size:11.5px;font-weight:700;">' + esc(calc.fmtRs(gs.opening)) + '</div></div>' +
              '<div style="border:1px solid #BBF7D0;border-radius:8px;padding:6px;text-align:center;background:#F0FDF4;"><div style="font-size:9px;color:#15803D;">' + (isGu ? 'મળેલ ગ્રાન્ટ' : 'Received') + '</div><div style="font-size:11.5px;font-weight:700;color:#15803D;">' + esc(calc.fmtRs(gs.received)) + '</div></div>' +
              '<div style="border:1px solid #FECDD3;border-radius:8px;padding:6px;text-align:center;background:#FFF1F2;"><div style="font-size:9px;color:#BE123C;">' + (isGu ? 'કુલ ખર્ચ' : 'Total Spent') + '</div><div style="font-size:11.5px;font-weight:700;color:#BE123C;">' + esc(calc.fmtRs(gs.spent)) + '</div></div>' +
              '<div style="border:1.5px solid #1E3A5F;border-radius:8px;padding:6px;text-align:center;background:#EEF4FA;"><div style="font-size:9px;color:#1E3A5F;font-weight:700;">' + (isGu ? 'બાકી સિલક (' + gs.utilPct + '%)' : 'Balance (' + gs.utilPct + '%)') + '</div><div style="font-size:11.5px;font-weight:700;color:#1E3A5F;">' + esc(calc.fmtRs(gs.closing)) + '</div></div>' +
            '</div>' +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:6%;">' + cell('#', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'વાઉચર' : 'Voucher', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:14%;">' + cell(isGu ? 'ખાતું' : 'Account', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:30%;">' + cell(isGu ? 'વિગત / પાર્ટી' : 'Details', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'આવક' : 'Receipt', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'ખર્ચ' : 'Spent', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, '', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    const fname = global.SS_PDF.cleanFilename('Grant_' + gName + '_' + snap.fy) + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }

  /* ---------- 4. BOX-FILE BILL INDEX SHEET (LANDSCAPE) ---------- */
  async function exportBillIndexPdf(snap, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'બિલ ફાઈલ ઇન્ડેક્સ પત્રક (Bill Vault Index)' : 'SCHOOL BILL BOX-FILE INDEX';

    const chunks = paginate(snap.bills, 15);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (eb, i) {
        const b = eb.bill;
        const g = b.grant_id && snap.grantMap[b.grant_id] ? pickBi(snap.grantMap[b.grant_id].grant.name_en, snap.grantMap[b.grant_id].grant.name_gu, '') : '—';
        return '<tr>' +
          '<td>' + cell(String(idx * 15 + i + 1), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(b.file_no || '—'), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(b.bill_no), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(b.bill_date)), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(b.vendor), 'pdf-cell-left', 'font-size:9.5px;font-weight:600;') + '</td>' +
          '<td>' + cell(esc(b.items_summary || '—'), 'pdf-cell-left', 'font-size:9.2px;') + '</td>' +
          '<td>' + cell(esc(g), 'pdf-cell-left', 'font-size:9.2px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtRs(eb.amountPaise)), 'pdf-cell-right', 'font-size:9.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtRs(eb.paidPaise)), 'pdf-cell-right', 'font-size:9.8px;color:#15803D;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(eb.status), '', 'font-size:9px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="10">' + cell(isGu ? 'કોઈ બિલ નોંધાયેલ નથી.' : 'No bills recorded.', '', 'color:#64748B;') + '</tr>';

      return {
        label: subtitle + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, snap.fy, logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:8%;">' + cell(isGu ? 'ફાઈલ નં.' : 'File No', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'બિલ નં.' : 'Bill No', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:16%;">' + cell(isGu ? 'વેપારી / પાર્ટી' : 'Vendor', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:18%;">' + cell(isGu ? 'વસ્તુ વિગત' : 'Items', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'ગ્રાન્ટ' : 'Grant', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'કુલ રકમ' : 'Amount', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:8%;">' + cell(isGu ? 'ચૂકવેલ' : 'Paid', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, '', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Bill_Index_' + snap.fy) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 5. DONOR THANK-YOU RECEIPT (PORTRAIT) & DONOR REGISTER ---------- */
  async function exportDonorReceiptPdf(donor, fy, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'દાતા આભાર પત્ર / દાન પહોંચ' : 'DONATION RECEIPT & ACKNOWLEDGMENT';
    const isCash = donor.donation_type === 'CASH';

    const html = '<div class="pdf-page"><div class="pdf-sheet">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, fy, logoUrl, false) +
        '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#1E3A5F;margin:10px 0 14px;padding:8px 12px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">' +
          '<span>' + (isGu ? 'પહોંચ નં.: ' : 'Receipt No.: ') + esc(donor.receipt_no || '—') + '</span>' +
          '<span>' + (isGu ? 'તારીખ: ' : 'Date: ') + esc(calc.fmtDate(donor.donor_date)) + '</span>' +
        '</div>' +
        '<div style="border:1.5px solid #0F766E;border-radius:12px;padding:22px 24px;background:#F0FDFA;font-size:13.5px;line-height:1.85;color:#0F172A;">' +
          (isGu
            ? ('સવિનય જણાવવાનું કે શ્રી/શ્રીમતી <strong>' + esc(donor.donor_name) + '</strong>' +
               (donor.village_org ? (' (' + esc(donor.village_org) + ')') : '') +
               ' તરફથી શાળાના શૈક્ષણિક વિકાસ અર્થે ' +
               (donor.occasion ? ('<strong>' + esc(donor.occasion) + '</strong> નિમિત્તે ') : '') +
               (isCash
                 ? ('રોકડ રકમ <strong>' + esc(calc.fmtRs(donor.amount_paise)) + '</strong> (' + esc(calc.getAccountLabel(donor.account_code || 'CASH', 'gu')) + ')')
                 : ('વસ્તુ ભેટ: <strong>' + esc(donor.item_desc) + '</strong> (અંદાજિત કિંમત ' + esc(calc.fmtRs(donor.amount_paise)) + ')')) +
               ' સપ્રેમ પ્રાપ્ત થયેલ છે. શાળા પરિવાર આપશ્રીના ઉદાર સહકાર બદલ હૃદયપૂર્વક આભાર વ્યક્ત કરે છે.')
            : ('We gratefully acknowledge with sincere thanks the generous ' + (isCash ? 'cash contribution' : 'in-kind gift') +
               ' from <strong>' + esc(donor.donor_name) + '</strong>' +
               (donor.village_org ? (' (' + esc(donor.village_org) + ')') : '') +
               (donor.occasion ? (' on the occasion of <strong>' + esc(donor.occasion) + '</strong>') : '') + ': ' +
               (isCash
                 ? ('<strong>' + esc(calc.fmtRs(donor.amount_paise)) + '</strong>')
                 : ('<strong>' + esc(donor.item_desc) + '</strong> (Approx. ' + esc(calc.fmtRs(donor.amount_paise)) + ')')) +
               '. The school family deeply appreciates your support for our students.')) +
        '</div>' +
        '<table class="pdf-table" style="margin-top:16px;">' +
          '<tbody>' +
            '<tr><td style="width:32%;background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'દાન પ્રકાર' : 'Donation Type', 'pdf-cell-left') + '</td><td>' + cell(isCash ? (isGu ? 'રોકડ / બેંક દાન' : 'Cash / Bank Donation') : (isGu ? 'વસ્તુ દાન (In-Kind)' : 'In-Kind Item Donation'), 'pdf-cell-left', 'font-weight:700;') + '</td></tr>' +
            '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'રકમ / અંદાજિત કિંમત' : 'Amount / Value', 'pdf-cell-left') + '</td><td>' + cell(esc(calc.fmtRs(donor.amount_paise)), 'pdf-cell-left', 'font-weight:700;color:#0F766E;') + '</td></tr>' +
            (donor.item_desc ? '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'વસ્તુ વિગત' : 'Item Description', 'pdf-cell-left') + '</td><td>' + cell(esc(donor.item_desc), 'pdf-cell-left') + '</td></tr>' : '') +
            (donor.remarks ? '<tr><td style="background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'નોંધ' : 'Remarks', 'pdf-cell-left') + '</td><td>' + cell(esc(donor.remarks), 'pdf-cell-left') + '</td></tr>' : '') +
          '</tbody>' +
        '</table>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Donor_Receipt_' + (donor.receipt_no || donor.donor_name)) + '.pdf', { orientation: 'portrait' });
  }

  async function exportDonorRegisterPdf(snap, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'શાળા દાતા રજીસ્ટર (Donor Register)' : 'SCHOOL DONOR REGISTER';

    const chunks = paginate(snap.donors, 16);
    const pages = chunks.map(function (chunk, idx) {
      const rows = chunk.length ? chunk.map(function (d, i) {
        return '<tr>' +
          '<td>' + cell(String(idx * 16 + i + 1), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(d.receipt_no || '—'), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(d.donor_date)), '', 'font-size:9.5px;') + '</td>' +
          '<td>' + cell(esc(d.donor_name + (d.village_org ? (' (' + d.village_org + ')') : '')), 'pdf-cell-left', 'font-size:9.5px;font-weight:600;') + '</td>' +
          '<td>' + cell(d.donation_type === 'CASH' ? (isGu ? 'રોકડ' : 'Cash') : (isGu ? 'વસ્તુ' : 'In-Kind'), '', 'font-size:9.2px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(d.item_desc || d.occasion || '—'), 'pdf-cell-left', 'font-size:9.2px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtRs(d.amount_paise)), 'pdf-cell-right', 'font-size:9.8px;font-weight:700;color:#0F766E;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'કોઈ દાતા નોંધાયેલ નથી.' : 'No donors recorded.', '', 'color:#64748B;') + '</tr>';

      return {
        label: subtitle + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, snap.fy, logoUrl, false) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:6%;">' + cell('#', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'પહોંચ નં.' : 'Receipt', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:26%;">' + cell(isGu ? 'દાતાનું નામ / ગામ' : 'Donor Name', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'પ્રકાર' : 'Type', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:19%;">' + cell(isGu ? 'વસ્તુ / નિમિત્ત' : 'Item / Occasion', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'રકમ / કિંમત' : 'Amount / Value', '', 'font-size:9.5px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, '', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Donor_Register_' + snap.fy) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 6. DEAD STOCK REGISTER (LANDSCAPE) & ROOM ASSET CARD (PORTRAIT) ---------- */
  function dsRegOf(a) {
    return /^SSA/i.test(String((a && a.asset_code) || '').trim()) ? 'SSA' : 'DSR';
  }

  function fyRange(fyStr) {
    const m = String(fyStr || '2026-27').match(/^(\d{4})/);
    const y1 = m ? parseInt(m[1], 10) : new Date().getFullYear();
    return { start: y1 + '-04-01', end: (y1 + 1) + '-03-31', y1: y1, y2: y1 + 1 };
  }

  const DS_CATS_GU = {
    Furniture: 'ફર્નિચર (Furniture)',
    Electronics: 'ઇલેક્ટ્રોનિક્સ / IT (Electronics)',
    Lab: 'પ્રયોગશાળા (Lab)',
    Sports: 'રમતગમત (Sports)',
    Library: 'પુસ્તકાલય (Library)',
    Other: 'અન્ય (Other)'
  };
  const DS_COND_GU = {
    GOOD: 'સારી (GOOD)',
    REPAIR: 'સમારકામ (REPAIR)',
    UNUSABLE: 'બિનઉપયોગી (UNUSABLE)',
    WRITTEN_OFF: 'કમી / રાઇટ-ઓફ'
  };

  async function exportDeadStockPdf(snap, school, lang, roomFilter, opts) {
    const calc = global.SS_FIN_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const o = opts || {};
    const regFilter = o.regFilter || 'ALL';
    const roomTeacher = o.roomTeacher || '';

    let list = (snap.assets || []).slice();
    if (regFilter !== 'ALL') {
      list = list.filter(function (a) { return dsRegOf(a) === regFilter; });
    }
    if (roomFilter) {
      list = list.filter(function (a) { return a.room_location === roomFilter && a.condition !== 'WRITTEN_OFF'; });
    }

    const isRoomCard = Boolean(roomFilter);
    const regTag = regFilter === 'SSA'
      ? (isGu ? ' (સમગ્ર શિક્ષા — SSA)' : ' (Samagra Shiksha — SSA)')
      : regFilter === 'DSR'
        ? (isGu ? ' (શાળા DSR)' : ' (School DSR)')
        : '';
    const subtitle = isRoomCard
      ? ((isGu ? 'રૂમ-વાઇઝ ડેડસ્ટોક કાર્ડ — ' : 'ROOM ASSET CARD — ') + roomFilter)
      : ((isGu ? 'શાળા ડેડસ્ટોક રજીસ્ટર' : 'SCHOOL DEAD STOCK REGISTER') + regTag);
    const subMeta = snap.fy + (roomTeacher ? (' • ' + (isGu ? 'રૂમ/વર્ગ ઇન્ચાર્જ: ' : 'Room/Class Incharge: ') + roomTeacher) : '');

    const totalQty = list.reduce(function (s, a) { return s + (a.condition === 'WRITTEN_OFF' ? 0 : (Number(a.qty) || 1)); }, 0);
    const totalVal = list.reduce(function (s, a) { return s + (a.condition === 'WRITTEN_OFF' ? 0 : (Number(a.total_paise) || 0)); }, 0);

    const perPage = isRoomCard ? 16 : 14;
    const chunks = paginate(list, perPage);
    const pages = chunks.map(function (chunk, idx) {
      const rows = chunk.length ? chunk.map(function (a, i) {
        const regLbl = dsRegOf(a);
        const codeTxt = [a.asset_code, a.register_page].filter(Boolean).join(' / ') || '—';
        const condTxt = (isGu ? (DS_COND_GU[a.condition] || a.condition) : a.condition) + (a.writeoff_smc_res ? (' • ઠરાવ:' + a.writeoff_smc_res) : '');
        return '<tr>' +
          '<td>' + cell(String(idx * perPage + i + 1), '', 'font-size:9px;') + '</td>' +
          '<td>' + cell('<div style="font-weight:700;">' + esc(codeTxt) + '</div><div style="font-size:7.8px;color:#0F766E;">' + regLbl + '</div>', '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(a.item_name) + '</strong>' + (a.specs ? ('<div style="font-size:8px;color:#475569;">' + esc(a.specs) + '</div>') : ''), 'pdf-cell-left', 'font-size:9.2px;') + '</td>' +
          '<td>' + cell(String(a.qty || 1), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtRs(a.total_paise)), 'pdf-cell-right', 'font-size:9.2px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(a.acquired_date)), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(a.source), '', 'font-size:8.6px;font-weight:700;') + '</td>' +
          (!isRoomCard ? ('<td>' + cell(esc(a.room_location || '—'), '', 'font-size:8.8px;') + '</td>') : '') +
          '<td>' + cell(esc(condTxt), '', 'font-size:8.5px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="' + (isRoomCard ? 8 : 9) + '">' + cell(isGu ? 'કોઈ ડેડસ્ટોક નોંધાયેલ નથી.' : 'No assets found.', '', 'color:#64748B;') + '</tr>';

      const totRow = (idx === chunks.length - 1 && list.length)
        ? ('<tr style="background:#EEF4FA;font-weight:700;">' +
            '<td colspan="3">' + cell(isGu ? 'કુલ સક્રિય ડેડસ્ટોક (કમી સિવાય)' : 'Total Active Dead Stock (excl. Written-Off)', 'pdf-cell-right', 'font-size:9.2px;font-weight:700;') + '</td>' +
            '<td>' + cell(String(totalQty), '', 'font-size:9.5px;font-weight:700;color:#1E3A5F;') + '</td>' +
            '<td>' + cell(esc(calc.fmtRs(totalVal)), 'pdf-cell-right', 'font-size:9.5px;font-weight:700;color:#0F766E;') + '</td>' +
            '<td colspan="' + (isRoomCard ? 3 : 4) + '">' + cell('', '', 'font-size:8.5px;') + '</td>' +
          '</tr>')
        : '';

      return {
        label: subtitle + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page' + (isRoomCard ? '' : ' landscape') + '"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, !isRoomCard) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:5%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'કોડ / પેજ' : 'Code / Page', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:27%;">' + cell(isGu ? 'વસ્તુનું નામ અને વિગત' : 'Item & Specs', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:6%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'કુલ કિંમત' : 'Total Cost', 'pdf-cell-right', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'ખરીદ તારીખ' : 'Date', '', 'font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:8%;">' + cell(isGu ? 'સ્રોત' : 'Source', '', 'font-size:9px;font-weight:700;') + '</th>' +
                (!isRoomCard ? ('<th style="width:10%;">' + cell(isGu ? 'રૂમ / સ્થળ' : 'Room', '', 'font-size:9px;font-weight:700;') + '</th>') : '') +
                '<th style="width:10%;">' + cell(isGu ? 'સ્થિતિ' : 'Condition', '', 'font-size:9px;font-weight:700;') + '</th>' +
              '</tr></thead>' +
              '<tbody>' + rows + totRow + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isRoomCard ? (isGu ? ('રૂમ ઇન્ચાર્જ સહી' + (roomTeacher ? ' (' + roomTeacher + ')' : '')) : 'Room Incharge Sign') : (isGu ? 'ડેડસ્ટોક ઇન્ચાર્જ સહી' : 'Stock Incharge Sign'), (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    const fname = global.SS_PDF.cleanFilename((isRoomCard ? ('Room_Asset_Card_' + roomFilter) : ('DeadStock_Register_' + regFilter)) + '_' + snap.fy) + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: isRoomCard ? 'portrait' : 'landscape' });
  }

  /* ---------- 8. ANNUAL DEAD STOCK TARIJ PDF (AS ON 31 MARCH) ---------- */
  async function exportDeadStockTarijPdf(snap, school, lang, regFilter) {
    const calc = global.SS_FIN_CALC;
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const rf = regFilter || 'ALL';
    const rng = fyRange(snap.fy);
    const cats = ['Furniture', 'Electronics', 'Lab', 'Sports', 'Library', 'Other'];
    const buckets = {};
    cats.forEach(function (c) {
      buckets[c] = { opQ: 0, opV: 0, addQ: 0, addV: 0, woQ: 0, woV: 0, clQ: 0, clV: 0 };
    });

    let dsrCnt = 0, dsrVal = 0, ssaCnt = 0, ssaVal = 0;
    let goodQ = 0, repQ = 0, unuQ = 0;

    (snap.assets || []).forEach(function (a) {
      if (rf !== 'ALL' && dsRegOf(a) !== rf) return;
      const cat = buckets[a.category] ? a.category : 'Other';
      const b = buckets[cat];
      const q = Number(a.qty) || 1;
      const v = Number(a.total_paise) || 0;
      const acq = String(a.acquired_date || '');
      const woDt = String(a.writeoff_date || '');
      const isWo = a.condition === 'WRITTEN_OFF';

      // Exclude items acquired after FY end
      if (acq && acq > rng.end) return;

      // Was it already written off BEFORE this FY started?
      if (isWo && woDt && woDt < rng.start) return;

      if (!acq || acq < rng.start) {
        b.opQ += q; b.opV += v;
      } else {
        b.addQ += q; b.addV += v;
      }

      if (isWo && (!woDt || (woDt >= rng.start && woDt <= rng.end))) {
        b.woQ += q; b.woV += v;
      } else {
        b.clQ += q; b.clV += v;
        if (dsRegOf(a) === 'SSA') { ssaCnt += q; ssaVal += v; } else { dsrCnt += q; dsrVal += v; }
        if (a.condition === 'GOOD') goodQ += q;
        else if (a.condition === 'REPAIR') repQ += q;
        else unuQ += q;
      }
    });

    const tot = { opQ: 0, opV: 0, addQ: 0, addV: 0, woQ: 0, woV: 0, clQ: 0, clV: 0 };
    const rows = cats.map(function (c, i) {
      const b = buckets[c];
      Object.keys(tot).forEach(function (k) { tot[k] += b[k]; });
      return '<tr>' +
        '<td>' + cell(String(i + 1), '', 'font-size:9.2px;font-weight:700;') + '</td>' +
        '<td>' + cell('<strong>' + esc(isGu ? (DS_CATS_GU[c] || c) : c) + '</strong>', 'pdf-cell-left', 'font-size:9.4px;') + '</td>' +
        '<td>' + cell(String(b.opQ), '', 'font-size:9.2px;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(b.opV)), 'pdf-cell-right', 'font-size:9.2px;') + '</td>' +
        '<td>' + cell(String(b.addQ), '', 'font-size:9.2px;color:#15803D;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(b.addV)), 'pdf-cell-right', 'font-size:9.2px;color:#15803D;') + '</td>' +
        '<td>' + cell(String(b.woQ), '', 'font-size:9.2px;color:#BE123C;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(calc.fmtRs(b.woV)), 'pdf-cell-right', 'font-size:9.2px;color:#BE123C;') + '</td>' +
        '<td>' + cell('<strong>' + b.clQ + '</strong>', '', 'font-size:9.5px;color:#1E3A5F;') + '</td>' +
        '<td>' + cell('<strong>' + esc(calc.fmtRs(b.clV)) + '</strong>', 'pdf-cell-right', 'font-size:9.5px;color:#0F766E;') + '</td>' +
      '</tr>';
    }).join('');

    const totRow = '<tr style="background:#EEF4FA;font-weight:700;">' +
      '<td colspan="2">' + cell(isGu ? 'કુલ સરવાળો (Grand Total)' : 'Grand Total', 'pdf-cell-right', 'font-size:9.6px;font-weight:700;') + '</td>' +
      '<td>' + cell(String(tot.opQ), '', 'font-size:9.5px;font-weight:700;') + '</td>' +
      '<td>' + cell(esc(calc.fmtRs(tot.opV)), 'pdf-cell-right', 'font-size:9.5px;font-weight:700;') + '</td>' +
      '<td>' + cell(String(tot.addQ), '', 'font-size:9.5px;font-weight:700;color:#15803D;') + '</td>' +
      '<td>' + cell(esc(calc.fmtRs(tot.addV)), 'pdf-cell-right', 'font-size:9.5px;font-weight:700;color:#15803D;') + '</td>' +
      '<td>' + cell(String(tot.woQ), '', 'font-size:9.5px;font-weight:700;color:#BE123C;') + '</td>' +
      '<td>' + cell(esc(calc.fmtRs(tot.woV)), 'pdf-cell-right', 'font-size:9.5px;font-weight:700;color:#BE123C;') + '</td>' +
      '<td>' + cell(String(tot.clQ), '', 'font-size:9.8px;font-weight:700;color:#1E3A5F;') + '</td>' +
      '<td>' + cell(esc(calc.fmtRs(tot.clV)), 'pdf-cell-right', 'font-size:9.8px;font-weight:700;color:#0F766E;') + '</td>' +
    '</tr>';

    const regTag = rf === 'SSA' ? (isGu ? ' — સમગ્ર શિક્ષા (SSA)' : ' — SSA Register') : rf === 'DSR' ? (isGu ? ' — શાળા DSR' : ' — School DSR') : '';
    const subtitle = (isGu ? ('વાર્ષિક ડેડસ્ટોક તારીજ (તા. 31-03-' + rng.y2 + ' અંતિત)') : ('ANNUAL DEAD STOCK TARIJ SUMMARY (As on 31-03-' + rng.y2 + ')')) + regTag;

    const html = '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:18px 22px;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, (isGu ? 'નાણાકીય વર્ષ: ' : 'Financial Year: ') + snap.fy, logoUrl, true) +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;"><div style="font-size:8.5px;color:#475569;font-weight:600;">' + (isGu ? 'બંધ સિલક કુલ નંગ' : 'Closing Total Qty') + '</div><div style="font-size:14px;font-weight:700;color:#1E3A5F;">' + tot.clQ + '</div></div>' +
          '<div style="border:1px solid #99F6E4;border-radius:8px;padding:7px;text-align:center;background:#F0FDFA;"><div style="font-size:8.5px;color:#0F766E;font-weight:600;">' + (isGu ? 'બંધ સિલક કુલ મૂલ્ય' : 'Closing Book Value') + '</div><div style="font-size:13.5px;font-weight:700;color:#0F766E;">' + esc(calc.fmtRs(tot.clV)) + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;"><div style="font-size:8.5px;color:#475569;font-weight:600;">' + (isGu ? 'શાળા DSR / SSA નંગ' : 'DSR / SSA Qty') + '</div><div style="font-size:12.5px;font-weight:700;color:#1E3A5F;">DSR: ' + dsrCnt + ' • SSA: ' + ssaCnt + '</div></div>' +
          '<div style="border:1px solid #FDE68A;border-radius:8px;padding:7px;text-align:center;background:#FFFBEB;"><div style="font-size:8.5px;color:#92400E;font-weight:600;">' + (isGu ? 'સારી / સમારકામ / બિનઉપયોગી' : 'Good / Repair / Unusable') + '</div><div style="font-size:12px;font-weight:700;color:#92400E;">' + goodQ + ' / ' + repQ + ' / ' + unuQ + '</div></div>' +
        '</div>' +
        '<table class="pdf-table">' +
          '<thead>' +
            '<tr style="background:#EEF4FA;">' +
              '<th rowspan="2" style="width:5%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th rowspan="2" style="width:23%;">' + cell(isGu ? 'વસ્તુ વર્ગ (Category)' : 'Asset Category', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th colspan="2">' + cell(isGu ? 'શરૂઆતની સિલક (01-04-' + rng.y1 + ')' : 'Opening Stock', '', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th colspan="2">' + cell(isGu ? 'ચાલુ વર્ષે ઉમેરો (+)' : 'Additions (+)', '', 'font-size:9px;font-weight:700;color:#15803D;') + '</th>' +
              '<th colspan="2">' + cell(isGu ? 'કમી / રાઇટ-ઓફ (-)' : 'Written-Off (-)', '', 'font-size:9px;font-weight:700;color:#BE123C;') + '</th>' +
              '<th colspan="2">' + cell(isGu ? 'બંધ સિલક (31-03-' + rng.y2 + ')' : 'Closing Stock', '', 'font-size:9px;font-weight:700;color:#0F766E;') + '</th>' +
            '</tr>' +
            '<tr style="background:#F8FAFC;">' +
              '<th style="width:6%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'રકમ ₹' : 'Value ₹', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:6%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'રકમ ₹' : 'Value ₹', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:6%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'રકમ ₹' : 'Value ₹', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:6%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'રકમ ₹' : 'Value ₹', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' + rows + totRow + '</tbody>' +
        '</table>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'ડેડસ્ટોક ઇન્ચાર્જ સહી' : 'Stock Incharge Sign', (isGu ? 'તારીજ પ્રિન્ટ: ' : 'Printed: ') + calc.fmtDate(calc.todayIso())) +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('DeadStock_Tarij_' + rf + '_' + snap.fy) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 9. PHYSICAL VERIFICATION CERTIFICATE PDF (ભૌતિક ખરાઈ પ્રમાણપત્ર) ---------- */
  async function exportVerificationCertPdf(assets, meta, school, lang) {
    const calc = global.SS_FIN_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const active = (assets || []).filter(function (a) { return a.condition !== 'WRITTEN_OFF'; });
    const verOk = active.filter(function (a) { return a.verify_status === 'VERIFIED'; });
    const verRep = active.filter(function (a) { return a.verify_status === 'NEEDS_REPAIR'; });
    const verMiss = active.filter(function (a) { return a.verify_status === 'MISSING'; });
    const unchk = active.length - verOk.length - verRep.length - verMiss.length;
    const totQty = active.reduce(function (s, a) { return s + (Number(a.qty) || 1); }, 0);
    const totVal = active.reduce(function (s, a) { return s + (Number(a.total_paise) || 0); }, 0);
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const vDate = calc.fmtDate((meta && meta.verifyDate) || calc.todayIso());
    const witness = (meta && meta.witnessName) || '';
    const incharge = (meta && meta.inchargeName) || '';
    const remarks = (meta && meta.remarks) || '';
    const fy = (meta && meta.fy) || (school.academic_year || '2026-27');

    const subtitle = isGu ? 'વાર્ષિક ડેડસ્ટોક ભૌતિક ખરાઈ પ્રમાણપત્ર' : 'ANNUAL DEAD STOCK PHYSICAL VERIFICATION CERTIFICATE';
    const issueItems = verRep.concat(verMiss);
    const issueRows = issueItems.slice(0, 12).map(function (a, i) {
      const stTxt = a.verify_status === 'MISSING' ? (isGu ? 'ખૂટતી (MISSING)' : 'MISSING') : (isGu ? 'સમારકામ જરૂરી' : 'NEEDS REPAIR');
      return '<tr>' +
        '<td>' + cell(String(i + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(a.asset_code || a.register_page || '—'), '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(a.item_name) + '</strong>', 'pdf-cell-left', 'font-size:9px;') + '</td>' +
        '<td>' + cell(esc(a.room_location || '—'), '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(String(a.qty || 1), '', 'font-size:9px;font-weight:700;') + '</td>' +
        '<td>' + cell('<strong style="color:' + (a.verify_status === 'MISSING' ? '#BE123C' : '#B45309') + ';">' + esc(stTxt) + '</strong>', '', 'font-size:8.8px;') + '</td>' +
      '</tr>';
    }).join('');

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:22px 26px;border:1.5px solid #1E3A5F;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, (isGu ? 'ખરાઈ તારીખ: ' : 'Verification Date: ') + vDate + ' • FY ' + fy, logoUrl, false) +
        '<div style="font-size:12px;line-height:1.9;color:#0F172A;text-align:justify;margin:10px 0 14px;">' +
          (isGu
            ? ('આથી પ્રમાણિત કરવામાં આવે છે કે <strong>' + esc(sName) + '</strong> ના ડેડસ્ટોક રજીસ્ટરમાં નોંધાયેલ તમામ સક્રિય સાધન-સામગ્રીની વાર્ષિક ભૌતિક ખરાઈ તા. <strong>' + esc(vDate) + '</strong> ના રોજ રૂબરૂ ચકાસણી કરીને પૂર્ણ કરવામાં આવેલ છે. કુલ <strong>' + active.length + '</strong> નોંધ (<strong>' + totQty + '</strong> નંગ, કુલ અંદાજિત પુસ્તકીય મૂલ્ય <strong>' + esc(calc.fmtRs(totVal)) + '</strong>) ની રૂમ-વાર અને રજીસ્ટર મુજબ ચકાસણીની વિગત નીચે મુજબ છે:')
            : ('This is to certify that annual physical verification of all active Dead Stock assets of <strong>' + esc(sName) + '</strong> was carried out on <strong>' + esc(vDate) + '</strong> covering <strong>' + active.length + '</strong> entries (<strong>' + totQty + '</strong> items, total book value <strong>' + esc(calc.fmtRs(totVal)) + '</strong>). The verification summary is recorded below:')) +
        '</div>' +

        '<table class="pdf-table" style="margin-bottom:14px;">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th>' + cell(isGu ? 'કુલ સક્રિય નોંધ' : 'Total Active', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
            '<th>' + cell(isGu ? 'ભૌતિક રીતે બરાબર (Verified)' : 'Verified OK', '', 'font-size:9.2px;font-weight:700;color:#15803D;') + '</th>' +
            '<th>' + cell(isGu ? 'સમારકામ જરૂરી' : 'Needs Repair', '', 'font-size:9.2px;font-weight:700;color:#B45309;') + '</th>' +
            '<th>' + cell(isGu ? 'ખૂટતી વસ્તુ (Missing)' : 'Missing', '', 'font-size:9.2px;font-weight:700;color:#BE123C;') + '</th>' +
            '<th>' + cell(isGu ? 'ચકાસણી બાકી' : 'Pending', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '</tr></thead>' +
          '<tbody><tr>' +
            '<td>' + cell('<strong>' + active.length + ' (' + totQty + ' ' + (isGu ? 'નંગ' : 'Qty') + ')</strong>', '', 'font-size:10.5px;min-height:30px;') + '</td>' +
            '<td>' + cell('<strong style="color:#15803D;">' + verOk.length + '</strong>', '', 'font-size:11px;min-height:30px;') + '</td>' +
            '<td>' + cell('<strong style="color:#B45309;">' + verRep.length + '</strong>', '', 'font-size:11px;min-height:30px;') + '</td>' +
            '<td>' + cell('<strong style="color:#BE123C;">' + verMiss.length + '</strong>', '', 'font-size:11px;min-height:30px;') + '</td>' +
            '<td>' + cell('<strong>' + unchk + '</strong>', '', 'font-size:11px;min-height:30px;') + '</td>' +
          '</tr></tbody>' +
        '</table>' +

        (issueRows
          ? ('<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin-bottom:5px;">' + (isGu ? 'સમારકામ જરૂરી / ખૂટતી વસ્તુઓની વિગત:' : 'Items Flagged for Repair / Missing:') + '</div>' +
             '<table class="pdf-table" style="margin-bottom:12px;"><thead><tr style="background:#FFFBEB;">' +
               '<th style="width:7%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
               '<th style="width:16%;">' + cell(isGu ? 'કોડ / પેજ' : 'Code', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
               '<th style="width:33%;">' + cell(isGu ? 'વસ્તુનું નામ' : 'Item', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
               '<th style="width:16%;">' + cell(isGu ? 'રૂમ' : 'Room', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
               '<th style="width:9%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
               '<th style="width:19%;">' + cell(isGu ? 'ખરાઈ સ્થિતિ' : 'Status', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
             '</tr></thead><tbody>' + issueRows + '</tbody></table>')
          : '<div style="border:1px solid #BBF7D0;background:#F0FDF4;border-radius:8px;padding:10px 14px;font-size:10.5px;font-weight:600;color:#15803D;margin-bottom:12px;">✅ ' + (isGu ? 'તમામ ચકાસાયેલ ડેડસ્ટોક સાધન-સામગ્રી ભૌતિક રીતે ઉપલબ્ધ અને બરાબર જણાઈ છે.' : 'All verified assets were found physically present and in good order.') + '</div>') +

        (remarks ? ('<div style="border:1px solid #CBD5E1;border-radius:8px;background:#F8FAFC;padding:8px 12px;font-size:10.2px;color:#334155;"><strong>' + (isGu ? 'ખરાઈ નોંધ: ' : 'Verification Remarks: ') + '</strong>' + esc(remarks) + '</div>') : '') +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;padding-top:16px;border-top:1px dashed #94A3B8;margin-top:14px;text-align:center;font-size:9.5px;font-weight:700;color:#1E3A5F;">' +
        '<div><div style="height:30px;"></div><div style="border-top:1px solid #334155;padding-top:4px;">' + (isGu ? 'પંચ / SMC પ્રતિનિધિ સહી' : 'SMC Witness Sign') + (witness ? ('<div style="font-size:8.5px;font-weight:500;color:#475569;">' + esc(witness) + '</div>') : '') + '</div></div>' +
        '<div><div style="height:30px;"></div><div style="border-top:1px solid #334155;padding-top:4px;">' + (isGu ? 'ડેડસ્ટોક ઇન્ચાર્જ સહી' : 'Stock Incharge Sign') + (incharge ? ('<div style="font-size:8.5px;font-weight:500;color:#475569;">' + esc(incharge) + '</div>') : '') + '</div></div>' +
        '<div><div style="height:30px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:28px;max-width:110px;object-fit:contain;" />' : '') + '</div><div style="border-top:1px solid #334155;padding-top:4px;">' + (isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી અને સિક્કો') : (school.principal_desig_en || 'Principal Sign & Stamp')) + '</div></div>' +
      '</div>' +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('DeadStock_Verification_Cert_' + fy) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 10. WRITE-OFF SCHEDULE (બાદપત્રક) + DEO SANCTION LETTER PDF ---------- */
  async function exportWriteOffPackPdf(snap, school, lang, regFilter) {
    const calc = global.SS_FIN_CALC;
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const rf = regFilter || 'ALL';

    const list = (snap.assets || []).filter(function (a) {
      if (rf !== 'ALL' && dsRegOf(a) !== rf) return false;
      return a.condition === 'WRITTEN_OFF' || a.condition === 'UNUSABLE';
    });

    const totQty = list.reduce(function (s, a) { return s + (Number(a.qty) || 1); }, 0);
    const totVal = list.reduce(function (s, a) { return s + (Number(a.total_paise) || 0); }, 0);
    const resNos = Array.from(new Set(list.map(function (a) { return (a.writeoff_smc_res || '').trim(); }).filter(Boolean))).join(', ');
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const today = calc.fmtDate(calc.todayIso());

    // Page 1: Official DEO Covering Letter (Secondary School)
    const letterTitle = isGu ? 'બિનઉપયોગી ડેડસ્ટોક કમી (બાદપત્રક) મંજૂરી દરખાસ્ત પત્ર' : 'PROPOSAL LETTER FOR DEAD STOCK WRITE-OFF SANCTION';
    const page1 = {
      label: letterTitle,
      html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:24px 28px;border:1.5px solid #1E3A5F;">' +
        '<div>' +
          docHeaderHtml(school, lang, letterTitle, (isGu ? 'તારીખ: ' : 'Date: ') + today + ' • FY ' + snap.fy, logoUrl, false) +
          '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#1E3A5F;margin:10px 0 14px;border-bottom:1px solid #CBD5E1;padding-bottom:6px;">' +
            '<span>' + (isGu ? 'જાવક નં.: ___________________' : 'Outward No.: ___________________') + '</span>' +
            '<span>' + (isGu ? 'તારીખ: ' : 'Date: ') + esc(today) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;line-height:1.75;color:#0F172A;margin-bottom:14px;">' +
            (isGu
              ? ('પ્રતિશ્રી,<br/><strong>જિલ્લા શિક્ષણાધિકારીશ્રી (DEO),</strong><br/>જિલ્લા શિક્ષણાધિકારીશ્રીની કચેરી' + (addr ? (', ' + esc(addr)) : '') + '.')
              : ('To,<br/><strong>The District Education Officer (DEO),</strong><br/>Office of the District Education Officer' + (addr ? (', ' + esc(addr)) : '') + '.')) +
          '</div>' +
          '<div style="text-align:center;font-size:12.5px;font-weight:700;color:#1E3A5F;text-decoration:underline;margin-bottom:14px;">' +
            (isGu ? 'વિષય: શાળાના બિનઉપયોગી / ભંગાર ડેડસ્ટોક સાધન-સામગ્રી કમી (રાઇટ-ઓફ) કરવાની મંજૂરી મળવા બાબત.' : 'Subject: Request for sanction to write off unusable / condemned school dead stock items.') +
          '</div>' +
          '<div style="font-size:12px;line-height:1.95;color:#0F172A;text-align:justify;margin-bottom:16px;">' +
            (isGu
              ? ('માનનીય સાહેબશ્રી,<br/>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;સવિનય ઉપરોક્ત વિષય અન્વયે જણાવવાનું કે અત્રેની <strong>' + esc(sName) + '</strong> માં વર્ષોથી વપરાશમાં રહેલ તથા હાલમાં સંપૂર્ણપણે બિનઉપયોગી / સમારકામ થઈ શકે તેમ ન હોય તેવા કુલ <strong>' + list.length + '</strong> નોંધના <strong>' + totQty + '</strong> નંગ (કુલ મૂળ ખરીદ કિંમત <strong>' + esc(calc.fmtRs(totVal)) + '</strong>) ડેડસ્ટોક રજીસ્ટરમાંથી કમી કરવા શાળા વ્યવસ્થાપન સમિતિ (SMC)' + (resNos ? (' ના ઠરાવ નં. <strong>' + esc(resNos) + '</strong>') : '') + ' અન્વયે સર્વાનુમતે નિર્ણય લેવામાં આવેલ છે.<br/>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;આ સાથે કમી કરવાપાત્ર વસ્તુઓનું વિગતવાર <strong>બાદપત્રક (Write-Off Schedule)</strong> સામેલ રાખી રજૂ કરેલ છે. તો નિયમાનુસાર ડેડસ્ટોક કમી કરવા તથા ભંગાર નિકાલની મંજૂરી આપવા સવિનય વિનંતી છે.')
              : ('Respected Sir/Madam,<br/>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;With reference to the subject cited above, <strong>' + esc(sName) + '</strong> submits herewith the detailed Write-Off Schedule for <strong>' + list.length + '</strong> dead stock entries comprising <strong>' + totQty + '</strong> unusable/condemned items with an original book value of <strong>' + esc(calc.fmtRs(totVal)) + '</strong>' + (resNos ? (' as approved vide SMC Resolution No. <strong>' + esc(resNos) + '</strong>') : '') + '.<br/>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;It is kindly requested to grant administrative sanction to write off and dispose of the listed items as per government norms.')) +
          '</div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;background:#F8FAFC;padding:10px 14px;font-size:11px;line-height:1.7;color:#334155;">' +
            '<strong>' + (isGu ? 'બિડાણ (Enclosures):' : 'Enclosures:') + '</strong><br/>' +
            '1. ' + (isGu ? 'ડેડસ્ટોક કમી / બાદપત્રક (આગામી પાને સામેલ)' : 'Detailed Dead Stock Write-Off Schedule (attached overleaf)') + '<br/>' +
            '2. ' + (isGu ? 'SMC ઠરાવની પ્રમાણિત નકલ' : 'Certified copy of SMC Resolution') + (resNos ? (' (' + esc(resNos) + ')') : '') +
          '</div>' +
        '</div>' +
        sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', (isGu ? 'પેજ 1 (DEO દરખાસ્ત પત્ર)' : 'Page 1 (DEO Covering Letter)')) +
      '</div></div>'
    };

    // Page 2+: Detailed Write-Off Schedule (Landscape)
    const schedSub = isGu ? 'ડેડસ્ટોક કમી / બાદપત્રક (Write-Off & Condemnation Schedule)' : 'DEAD STOCK WRITE-OFF / CONDEMNATION SCHEDULE';
    const chunks = paginate(list, 14);
    const schedPages = chunks.map(function (chunk, idx) {
      const rows = chunk.length ? chunk.map(function (a, i) {
        const stLbl = a.condition === 'WRITTEN_OFF' ? (isGu ? 'કમી કરેલ (Written-Off)' : 'Written-Off') : (isGu ? 'કમી માટે સૂચિત (Unusable)' : 'Proposed (Unusable)');
        return '<tr>' +
          '<td>' + cell(String(idx * 14 + i + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc([a.asset_code, a.register_page].filter(Boolean).join(' / ') || '—'), '', 'font-size:8.6px;font-weight:700;') + '</td>' +
          '<td>' + cell('<strong>' + esc(a.item_name) + '</strong>' + (a.specs ? ('<div style="font-size:7.8px;color:#475569;">' + esc(a.specs) + '</div>') : ''), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(esc(calc.fmtDate(a.acquired_date)), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(String(a.qty || 1), '', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(calc.fmtRs(a.total_paise)), 'pdf-cell-right', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(a.writeoff_smc_res || '—'), '', 'font-size:8.6px;font-weight:700;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(a.writeoff_date ? calc.fmtDate(a.writeoff_date) : '—'), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(stLbl + (a.remarks ? (' • ' + a.remarks) : '')), 'pdf-cell-left', 'font-size:8.3px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="9">' + cell(isGu ? 'કોઈ કમી અથવા બિનઉપયોગી વસ્તુ નોંધાયેલ નથી.' : 'No written-off or unusable items found.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      const totRow = (idx === chunks.length - 1 && list.length)
        ? ('<tr style="background:#FFF1F2;font-weight:700;">' +
            '<td colspan="4">' + cell(isGu ? 'કુલ કમી / બાદપત્રક સરવાળો' : 'Total Write-Off Schedule', 'pdf-cell-right', 'font-size:9.2px;font-weight:700;') + '</td>' +
            '<td>' + cell(String(totQty), '', 'font-size:9.5px;font-weight:700;color:#BE123C;') + '</td>' +
            '<td>' + cell(esc(calc.fmtRs(totVal)), 'pdf-cell-right', 'font-size:9.5px;font-weight:700;color:#BE123C;') + '</td>' +
            '<td colspan="3">' + cell('', '', '') + '</td>' +
          '</tr>')
        : '';

      return {
        label: schedSub,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 20px;">' +
          '<div>' +
            docHeaderHtml(school, lang, schedSub, 'FY ' + snap.fy + ' • ' + (isGu ? 'કુલ વસ્તુ: ' : 'Items: ') + totQty, logoUrl, true) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:5%;">' + cell('#', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'કોડ / પેજ' : 'Code/Page', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:23%;">' + cell(isGu ? 'વસ્તુનું નામ' : 'Item Name', 'pdf-cell-left', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:10%;">' + cell(isGu ? 'ખરીદ તા.' : 'Acq. Date', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:6%;">' + cell(isGu ? 'નંગ' : 'Qty', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'મૂળ કિંમત' : 'Book Value', 'pdf-cell-right', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:10%;">' + cell(isGu ? 'SMC ઠરાવ' : 'SMC Res.', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'કમી તા.' : 'WO Date', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:13%;">' + cell(isGu ? 'સ્થિતિ / કારણ' : 'Status / Reason', 'pdf-cell-left', 'font-size:8.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + rows + totRow + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'ડેડસ્ટોક ઇન્ચાર્જ સહી' : 'Stock Incharge Sign', (isGu ? 'બાદપત્રક પેજ ' : 'Schedule Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf([page1].concat(schedPages), global.SS_PDF.cleanFilename('DeadStock_WriteOff_DEO_Pack_' + snap.fy) + '.pdf', { orientation: 'portrait' });
  }

  global.SS_FIN_PDF = {
    exportAccountBookPdf,
    exportCombinedSummaryPdf,
    exportGrantPdf,
    exportBillIndexPdf,
    exportDonorReceiptPdf,
    exportDonorRegisterPdf,
    exportDeadStockPdf,
    exportDeadStockTarijPdf,
    exportVerificationCertPdf,
    exportWriteOffPackPdf
  };
})(window);

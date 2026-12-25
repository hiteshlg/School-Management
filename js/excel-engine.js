/* ==========================================================================
   UNIFIED EXCEL (.xlsx) & OFFLINE UTF-8 CSV FALLBACK ENGINE (SheetJS)
   ========================================================================== */
(function (global) {
  'use strict';

  function triggerBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportSheets(sheets, baseFilename) {
    const cleanName = global.SS_PDF ? global.SS_PDF.cleanFilename(baseFilename) : baseFilename;
    if (global.XLSX && global.XLSX.utils) {
      try {
        const wb = global.XLSX.utils.book_new();
        sheets.forEach(function (sh) {
          const rows = (sh.rows && sh.rows.length) ? sh.rows : [{ Info: 'No records' }];
          const ws = global.XLSX.utils.json_to_sheet(rows);
          global.XLSX.utils.book_append_sheet(wb, ws, String(sh.name || 'Sheet').slice(0, 31));
        });
        global.XLSX.writeFile(wb, cleanName + '.xlsx');
        global.SS_UI.showToast(cleanName + '.xlsx ડાઉનલોડ થયું!', 'success');
        return;
      } catch (e) {
        console.warn('SheetJS export error, falling back to CSV:', e);
      }
    }
    // Offline CSV fallback for first sheet
    const firstRows = (sheets[0] && sheets[0].rows) || [];
    if (!firstRows.length) {
      global.SS_UI.showToast('એક્સપોર્ટ માટે કોઈ ડેટા નથી.', 'error');
      return;
    }
    const headers = Object.keys(firstRows[0]);
    const esc = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    const csv = '\uFEFF' + [headers.map(esc).join(',')].concat(firstRows.map(function (r) {
      return headers.map(function (h) { return esc(r[h]); }).join(',');
    })).join('\r\n');
    triggerBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), cleanName + '.csv');
    global.SS_UI.showToast(cleanName + '.csv ડાઉનલોડ થયું!', 'info');
  }

  function getGrMismatchLabel(s, isGu) {
    if (!s) return '';
    const norm = function (v) { return String(v || '').trim().replace(/\s+/g, ' ').toUpperCase(); };
    const grN = norm(s.full_name_en);
    const idN = norm(s.id_card_name);
    const nameDiff = Boolean(idN && grN && idN !== grN);
    const grD = String(s.dob || '').slice(0, 10);
    const idD = String(s.id_card_dob || '').slice(0, 10);
    const dobDiff = Boolean(/^\d{4}-\d{2}-\d{2}$/.test(grD) && /^\d{4}-\d{2}-\d{2}$/.test(idD) && grD !== idD);
    if (!nameDiff && !dobDiff) return '';
    const parts = [];
    if (nameDiff) parts.push(isGu ? 'નામ અલગ' : 'Name Mismatch');
    if (dobDiff) parts.push(isGu ? 'જન્મ તા. અલગ' : 'DOB Mismatch');
    return parts.join(' + ');
  }

  function buildGrRowObject(s, idx, calc, ay, lang) {
    const isGu = lang === 'gu';
    const age = calc.calculateAgeAsOfJuly31(s.dob, ay);
    return {
      'Sr No': idx + 1,
      'GR No': s.gr_no || '',
      'Status': String(s.status || '').toUpperCase(),
      'Full Name (GU)': s.full_name_gu || '',
      'Full Name (EN)': s.full_name_en || '',
      'Std': s.standard || '',
      'Stream': s.stream || '-',
      'Div': s.division || '',
      'Roll No': s.roll_no || '',
      'Gender': s.gender || '',
      'Father Name': s.father_name || '',
      'DOB': calc.formatDisplayDate(s.dob),
      'DOB in Words': calc.dobToWords(s.dob, lang),
      'Age (31 July)': age ? (isGu ? age.gu : age.en) : '',
      'Birthplace': s.birth_place || '',
      'Admission Date': calc.formatDisplayDate(s.admission_date),
      'Admitted Std': s.admitted_std || '',
      'Previous School': s.previous_school || '',
      'Native Place': s.native_place || '',
      'Child UID': s.child_uid || '',
      'APAAR ID': s.apaar_id || '',
      'PEN ID': s.pen_id || '',
      'Official ID Name': s.id_card_name || '',
      'Official ID DOB': s.id_card_dob ? calc.formatDisplayDate(s.id_card_dob) : '',
      'ID Mismatch': getGrMismatchLabel(s, isGu),
      'Mother Name': s.mother_full_name || '',
      'Mobile': s.contact_no || '',
      'Mother Mobile': s.mother_mobile || '',
      'Address': s.address || '',
      'Village/City': s.village_city || '',
      'Pincode': s.pincode || '',
      'Category': s.category || '',
      'Caste': s.caste || '',
      'Religion': s.religion || '',
      'Minority': s.minority_status || '',
      'Blood Group': s.blood_group || '',
      'Bank Name': s.bank_name || '',
      'IFSC': s.ifsc_code || '',
      'Account No': s.account_no || '',
      'Ration Card': s.ration_card_no || '',
      'BPL / AAY': s.bpl_status || 'None',
      'NCC / NSS / Scouts': s.ncc_nss || 'None',
      'Free Bicycle': s.free_bicycle || 'No',
      'Prev Year Attendance': s.prev_year_attendance || '',
      'Prev Year Result %': s.prev_year_pct || '',
      'Board Seat No': s.board_seat_no || '',
      'Board Reg No': s.board_reg_no || '',
      'LC No': s.lc_no || '',
      'Leaving Date': calc.formatDisplayDate(s.leaving_date),
      'Leaving Reason': s.leaving_reason || ''
    };
  }

  function exportGrWorkbook(st, opts) {
    const options = opts || {};
    const calc = global.SS_GR_CALC;
    const lang = global.SS_I18N.getLang();
    const school = st.school || {};
    const ay = options.academicYear || school.academic_year || '2026-27';
    let list = (st.students || []).slice();

    if (options.scope === 'completed') list = list.filter(function (s) { return s.status !== 'draft'; });
    else if (options.scope === 'class' && options.standard) list = list.filter(function (s) { return String(s.standard) === String(options.standard); });

    const sheets = [];

    if (!options.onlyInwardOutward) {
      const masterRows = list.map(function (s, idx) {
        return buildGrRowObject(s, idx, calc, ay, lang);
      });
      sheets.push({ name: 'Master GR Register', rows: masterRows });

      const ov = (st.tarij_overrides || []).find(function (o) { return o.academic_year === ay; });
      const tj = calc.computeTarij(list, ay, ov);
      const clsRows = tj.classStreamRows.map(function (r) {
        return { 'Class & Stream': lang === 'gu' ? r.gu : r.en, Boys: r.boys, Girls: r.girls, Total: r.total };
      });
      clsRows.push({ 'Class & Stream': lang === 'gu' ? 'કુલ સરવાળો' : 'Grand Total', Boys: tj.activeBoys, Girls: tj.activeGirls, Total: tj.activeTotal });
      sheets.push({ name: 'Class & Stream', rows: clsRows });

      const catRows = tj.categoryMatrix.map(function (r) {
        return {
          Std: 'Std ' + r.standard, 'SC B': r.scB, 'SC G': r.scG, 'ST B': r.stB, 'ST G': r.stG,
          'OBC B': r.obcB, 'OBC G': r.obcG, 'GEN B': r.genB, 'GEN G': r.genG,
          'Tot B': r.totalBoys, 'Tot G': r.totalGirls, Total: r.total
        };
      });
      sheets.push({ name: 'Category Matrix', rows: catRows });
    }

    const io = calc.computeInwardOutward(list, ay);
    const ioRows = [
      { Section: 'Summary', Metric: '1st June Opening (' + ay + ')', Count: io.openingStrength, Details: school.school_name_en || school.school_name_gu || '' },
      { Section: 'Summary', Metric: 'Total Inward (Admissions)', Count: io.inwardCount, Details: '' },
      { Section: 'Summary', Metric: 'Total Outward (LC / Left)', Count: io.outwardCount, Details: '' },
      { Section: 'Summary', Metric: 'Current Strength', Count: io.currentStrength, Details: 'Opening + Inward - Outward' }
    ];
    io.inwardStudents.forEach(function (s) {
      ioRows.push({ Section: 'Inward', Metric: 'GR ' + s.gr_no + ' - ' + (s.full_name_en || s.full_name_gu), Count: 1, Details: 'Std ' + s.standard + ' | ' + calc.formatDisplayDate(s.admission_date) });
    });
    io.outwardStudents.forEach(function (s) {
      ioRows.push({ Section: 'Outward', Metric: 'GR ' + s.gr_no + ' - ' + (s.full_name_en || s.full_name_gu), Count: -1, Details: 'LC ' + (s.lc_no || '-') + ' | ' + calc.formatDisplayDate(s.leaving_date) });
    });
    sheets.push({ name: 'Inward-Outward', rows: ioRows });

    const fname = options.onlyInwardOutward ? ('Inward_Outward_' + ay) : ('Master_GR_' + ay);
    exportSheets(sheets, fname);
  }



  function exportFilteredGrList(st, filteredStudents, filterMeta) {
    const calc = global.SS_GR_CALC;
    const lang = global.SS_I18N.getLang();
    const isGu = lang === 'gu';
    const school = (st && st.school) || {};
    const ay = school.academic_year || '2026-27';
    const list = Array.isArray(filteredStudents) ? filteredStudents : [];
    const meta = filterMeta || {};

    if (!list.length) {
      global.SS_UI.showToast(isGu ? 'એક્સપોર્ટ કરવા માટે આ ફિલ્ટરમાં કોઈ વિદ્યાર્થી નથી.' : 'No students in current filter to export.', 'error');
      return;
    }

    const rows = list.map(function (s, idx) {
      return buildGrRowObject(s, idx, calc, ay, lang);
    });

    let boys = 0, girls = 0, mismatchCnt = 0, apaarPending = 0, penPending = 0, bplCnt = 0;
    const catCnt = { GEN: 0, SC: 0, ST: 0, OBC: 0 };
    list.forEach(function (s) {
      if (s.gender === 'Boy') boys++;
      else if (s.gender === 'Girl') girls++;
      const c = catCnt[s.category] !== undefined ? s.category : 'GEN';
      catCnt[c]++;
      if (getGrMismatchLabel(s, isGu)) mismatchCnt++;
      if (!String(s.apaar_id || '').trim()) apaarPending++;
      if (!String(s.pen_id || '').trim()) penPending++;
      if (s.bpl_status === 'BPL' || s.bpl_status === 'AAY') bplCnt++;
    });

    const summaryRows = [
      { Metric: 'School Name', Value: school.school_name_en || school.school_name_gu || '' },
      { Metric: 'UDISE Code', Value: school.udise_code || '' },
      { Metric: 'Academic Year', Value: ay },
      { Metric: 'Applied Filters', Value: meta.summaryLabel || 'All' },
      { Metric: 'Total Students Exported', Value: list.length },
      { Metric: 'Boys / Girls', Value: boys + ' / ' + girls },
      { Metric: 'Category (GEN / SC / ST / OBC)', Value: catCnt.GEN + ' / ' + catCnt.SC + ' / ' + catCnt.ST + ' / ' + catCnt.OBC },
      { Metric: 'BPL / AAY Students', Value: bplCnt },
      { Metric: 'Official ID Mismatch Count', Value: mismatchCnt },
      { Metric: 'APAAR ID Pending', Value: apaarPending },
      { Metric: 'PEN ID Pending', Value: penPending },
      { Metric: 'Exported On', Value: new Date().toISOString().slice(0, 10) }
    ];

    const tagPart = meta.fileTag ? ('_' + meta.fileTag) : '';
    const fname = 'GR_Filtered' + tagPart + '_' + ay;
    exportSheets([
      { name: 'Filtered GR List', rows: rows },
      { name: 'Filter Summary', rows: summaryRows }
    ], fname);
  }


  function exportResultWorkbook(st, opts) {
    const options = opts || {};
    const calc = global.SS_RES_CALC;
    const exCalc = global.SS_EXAM_CALC;
    const lang = global.SS_I18N.getLang();
    const isGu = lang === 'gu';
    const examType = options.examType || 'term1';
    const classId = options.classId || (st.classes && st.classes[0] && st.classes[0].id);
    if (!classId) {
      global.SS_UI.showToast(isGu ? 'કોઈ ધોરણ ઉપલબ્ધ નથી.' : 'No class available.', 'error');
      return;
    }

    const res = calc.computeClassResult(st, classId, examType);
    const cmp = calc.computeCrossExamComparison(st, classId, 'overall');
    const cat = calc.computeCategoryWiseResult(st, examType, classId);

    // Sheet 1: Consolidated Class Result Ledger
    const ledgerRows = res.rows.map(function (r) {
      const obj = {
        'Roll No': r.student.roll_no,
        'GR No': r.student.gr_no,
        'Student Name': isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu),
        'Category': r.student.category,
        'Gender': r.student.gender
      };
      res.subjects.forEach(function (sp) {
        const ev = r.subResults[sp.subject.id];
        obj[sp.subject.name_en + ' (/' + sp.totalMax + ')'] = ev && ev.status === 'absent' ? 'AB' : (ev && ev.totalObt !== null ? ev.totalObt : '');
      });
      obj['Part A Total'] = r.partAObt !== null ? r.partAObt : '';
      obj['Part A Max'] = r.partAMax;
      obj['Percentage (%)'] = r.pct !== null ? r.pct : '';
      obj['Grade'] = r.grade;
      obj['Rank'] = r.rank || '';
      obj['Result'] = String(r.overallStatus || '').toUpperCase();
      return obj;
    });

    // Sheet 2: Section-Wise Marks Breakdown
    const secRows = [];
    res.rows.forEach(function (r) {
      res.subjects.forEach(function (sp) {
        const ev = r.subResults[sp.subject.id];
        if (!ev || ev.status === 'blank') return;
        secRows.push({
          'Roll No': r.student.roll_no,
          'GR No': r.student.gr_no,
          'Student': r.student.full_name_en || r.student.full_name_gu,
          'Subject': sp.subject.name_en,
          'Mode': sp.rule.mode,
          'Sec A': ev.secValues.A != null ? ev.secValues.A : '',
          'Sec B': ev.secValues.B != null ? ev.secValues.B : '',
          'Sec C': ev.secValues.C != null ? ev.secValues.C : '',
          'Sec D': ev.secValues.D != null ? ev.secValues.D : '',
          'Sec E': ev.secValues.E != null ? ev.secValues.E : '',
          'Internal': ev.internalObt != null ? ev.internalObt : '',
          'Total Obtained': ev.isAbsent ? 'AB' : (ev.totalObt != null ? ev.totalObt : ''),
          'Max': sp.totalMax,
          'Pct %': ev.pct != null ? ev.pct : '',
          'Grade': ev.grade,
          'Remark': ev.remark || ''
        });
      });
    });

    // Sheet 3: Cross-Exam Comparison
    const cmpRows = cmp.rows.map(function (r) {
      return {
        'Roll No': r.student.roll_no,
        'GR No': r.student.gr_no,
        'Student': r.student.full_name_en || r.student.full_name_gu,
        'Term 1 (%)': r.term1.pct !== null ? r.term1.pct : '',
        'Term 2 (%)': r.term2.pct !== null ? r.term2.pct : '',
        'Annual (%)': r.annual.pct !== null ? r.annual.pct : '',
        'Delta (%)': r.delta !== null ? r.delta : ''
      };
    });

    // Sheet 4: Category-Wise Result
    const catRows = [];
    cat.cats.forEach(function (c) {
      ['Boy', 'Girl', 'Total'].forEach(function (g) {
        const b = cat.matrix[c][g];
        catRows.push({
          Category: c, Gender: g, Enrolled: b.enrolled, Appeared: b.appeared,
          Pass: b.passed, Fail: b.failed, Absent: b.absent, 'Pass %': b.passPct,
          A: b.grades.A, B: b.grades.B, C: b.grades.C, D: b.grades.D, E: b.grades.E
        });
      });
    });

    const fname = 'Result_' + exCalc.classShort(res.cls) + '_' + examType;
    exportSheets([
      { name: 'Class Result Ledger', rows: ledgerRows },
      { name: 'Section-Wise Marks', rows: secRows },
      { name: 'Exam Comparison', rows: cmpRows },
      { name: 'Category Result', rows: catRows }
    ], fname);
  }


  function exportFinanceWorkbook(snap, lang) {
    const calc = global.SS_FIN_CALC;
    if (!calc || !snap) return;
    const isGu = lang === 'gu';
    const { pickBi } = global.SS_I18N;

    const accRows = calc.ACCOUNTS.map(function (m) {
      const a = snap.accounts[m.code];
      return {
        Account: isGu ? m.gu : m.en,
        'Opening (Rs)': calc.fromPaise(a.opening),
        'Receipts (Rs)': calc.fromPaise(a.receipts),
        'Payments (Rs)': calc.fromPaise(a.payments),
        'Contra Net (Rs)': calc.fromPaise(a.contraIn - a.contraOut),
        'Closing Balance (Rs)': calc.fromPaise(a.closing)
      };
    });
    accRows.push({
      Account: isGu ? 'કુલ સંકલિત શાળા બેલેન્સ' : 'TOTAL COMBINED',
      'Opening (Rs)': calc.fromPaise(snap.totals.opening),
      'Receipts (Rs)': calc.fromPaise(snap.totals.receipts),
      'Payments (Rs)': calc.fromPaise(snap.totals.payments),
      'Contra Net (Rs)': calc.fromPaise(snap.totals.netContra),
      'Closing Balance (Rs)': calc.fromPaise(snap.totals.closing)
    });

    const txRows = snap.txs.map(function (row) {
      const tx = row.tx;
      const g = tx.grant_id && snap.grantMap[tx.grant_id] ? pickBi(snap.grantMap[tx.grant_id].grant.name_en, snap.grantMap[tx.grant_id].grant.name_gu, '') : 'General';
      return {
        Date: calc.fmtDate(tx.tx_date),
        Voucher: tx.voucher_no,
        Type: tx.tx_type,
        Reversed: row.isReversed ? 'YES' : '',
        Account: calc.getAccountLabel(tx.account_code, lang),
        'Contra To': tx.contra_to_account ? calc.getAccountLabel(tx.contra_to_account, lang) : '',
        Grant: g,
        Mode: tx.mode,
        Party: tx.party,
        'SMC Res No': tx.smc_res_no,
        Narration: tx.narration,
        'Amount (Rs)': calc.fromPaise(tx.amount_paise),
        'Combined Running Bal (Rs)': calc.fromPaise(row.runningTotal)
      };
    });

    const grantRows = snap.grants.map(function (gs) {
      return {
        'Grant (GU)': gs.grant.name_gu,
        'Grant (EN)': gs.grant.name_en,
        'Order Ref': gs.grant.order_ref,
        'Sanctioned (Rs)': calc.fromPaise(gs.sanctioned),
        'Opening (Rs)': calc.fromPaise(gs.opening),
        'Received (Rs)': calc.fromPaise(gs.received),
        'Spent (Rs)': calc.fromPaise(gs.spent),
        'Balance (Rs)': calc.fromPaise(gs.closing),
        'Utilized %': gs.utilPct,
        Deadline: gs.grant.deadline ? calc.fmtDate(gs.grant.deadline) : ''
      };
    });

    const billRows = snap.bills.map(function (eb) {
      const b = eb.bill;
      return {
        'File No': b.file_no,
        'Bill No': b.bill_no,
        'Bill Date': calc.fmtDate(b.bill_date),
        Vendor: b.vendor,
        Items: b.items_summary,
        'SMC Res No': b.smc_res_no,
        'Total (Rs)': calc.fromPaise(eb.amountPaise),
        'Paid (Rs)': calc.fromPaise(eb.paidPaise),
        'Remaining (Rs)': calc.fromPaise(eb.remainingPaise),
        Status: eb.status,
        'Drive URL': b.drive_url
      };
    });

    const donorRows = snap.donors.map(function (d) {
      return {
        'Receipt No': d.receipt_no,
        Date: calc.fmtDate(d.donor_date),
        'Donor Name': d.donor_name,
        'Village / Org': d.village_org,
        Type: d.donation_type,
        Account: d.account_code || '-',
        Item: d.item_desc,
        Occasion: d.occasion,
        'Amount / Value (Rs)': calc.fromPaise(d.amount_paise)
      };
    });

    const assetRows = snap.assets.map(function (a) {
      return {
        'Page / Code': a.register_page || a.asset_code,
        'Item Name': a.item_name,
        Category: a.category,
        Specs: a.specs,
        Qty: a.qty,
        'Rate (Rs)': calc.fromPaise(a.rate_paise),
        'Total Cost (Rs)': calc.fromPaise(a.total_paise),
        Date: calc.fmtDate(a.acquired_date),
        Source: a.source,
        Room: a.room_location,
        Condition: a.condition,
        'Write-Off SMC Res': a.writeoff_smc_res,
        'Last Verified': a.last_verified_date ? calc.fmtDate(a.last_verified_date) : ''
      };
    });

    exportSheets([
      { name: '3-Account Summary', rows: accRows },
      { name: 'Cashbook Ledger', rows: txRows },
      { name: 'Grants', rows: grantRows },
      { name: 'Bill Vault', rows: billRows },
      { name: 'Donors', rows: donorRows },
      { name: 'Dead Stock', rows: assetRows }
    ], 'School_Finance_FY_' + snap.fy);
  }


  function exportAttendanceWorkbook(st, cls, ym, lang) {
    const calc = global.SS_OPS_CALC;
    if (!calc || !cls) return;
    const isGu = lang === 'gu';
    const mData = calc.computeClassMonthlyAttendance(st, cls, ym);
    const rows = mData.rows.map(function (r) {
      const s = r.student;
      const obj = {
        'Roll No': s.roll_no || '',
        'GR No': s.gr_no || '',
        'Student Name': isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu),
        Gender: s.gender || ''
      };
      mData.days.forEach(function (dm) {
        obj['D' + dm.day] = !dm.isWorking ? dm.code : (r.byDay[dm.day] || '');
      });
      obj.Present = r.P;
      obj.Absent = r.A;
      obj.Leave = r.L;
      obj['Pct (%)'] = r.pct !== null ? r.pct : '';
      return obj;
    });
    const clsTag = (cls.standard || '') + (cls.division || '');
    exportSheets([{ name: 'Monthly Attendance', rows: rows }], 'Attendance_Std' + clsTag + '_' + ym);
  }

  function exportStaffMusterWorkbook(st, ym, lang) {
    const calc = global.SS_OPS_CALC;
    if (!calc) return;
    const { pickBi } = global.SS_I18N;
    const sData = calc.computeStaffMonthlyAttendance(st, ym);
    const rows = sData.rows.map(function (r, idx) {
      const obj = {
        'Sr No': idx + 1,
        'Staff Name': pickBi(r.staff.name_en, r.staff.name_gu),
        Designation: pickBi(r.staff.designation_en, r.staff.designation_gu)
      };
      sData.days.forEach(function (dm) {
        obj['D' + dm.day] = !dm.isWorking ? dm.code : (r.byDay[dm.day] || '');
      });
      obj.Present = r.counts.P;
      obj.CL = r.counts.CL;
      obj.ML = r.counts.ML;
      obj.EL = r.counts.EL;
      obj.OD = r.counts.OD;
      obj.HD = r.counts.HD;
      obj.AB = r.counts.AB;
      obj['YTD CL'] = r.clYearUsed;
      return obj;
    });
    exportSheets([{ name: 'Staff Muster', rows: rows }], 'Staff_Muster_' + ym);
  }

  function exportClassRosterWorkbook(clsSnap, lang) {
    if (!clsSnap || !clsSnap.cls) return;
    const isGu = lang === 'gu';
    const rows = (clsSnap.students || []).map(function (s, idx) {
      return {
        'Sr No': idx + 1,
        'Roll No': s.roll_no || '',
        'GR No': s.gr_no || '',
        'Full Name (GU)': s.full_name_gu || '',
        'Full Name (EN)': s.full_name_en || '',
        Gender: s.gender || '',
        Category: s.category || '',
        Mobile: s.contact_no || s.mother_mobile || ''
      };
    });
    const clsTag = (clsSnap.cls.standard || '') + (clsSnap.cls.division || '');
    exportSheets([{ name: 'Class Roster', rows: rows }], 'Class_Roster_Std' + clsTag);
  }

  function exportPrincipalWorkbook(st, lang) {
    const calc = global.SS_OPS_CALC;
    if (!calc) return;
    const circRows = (st.prn_circulars || []).map(function (c, i) {
      return {
        'Sr No': i + 1,
        Direction: c.direction,
        'Ref No': c.ref_no,
        Date: calc.fmtDate(c.letter_date),
        'Office / Party': c.party_office,
        Subject: c.subject,
        Action: c.action_summary,
        'Due Date': c.due_date ? calc.fmtDate(c.due_date) : '',
        Status: c.status,
        'Drive URL': c.drive_url
      };
    });
    const meetRows = (st.prn_meetings || []).map(function (m, i) {
      return {
        'Sr No': i + 1,
        Type: m.meeting_type,
        'Meeting No': m.meeting_no,
        Date: calc.fmtDate(m.meeting_date),
        Chairperson: m.chairperson,
        Attendees: m.attendees_text,
        Agenda: m.agenda,
        Resolutions: m.resolutions,
        Status: m.status
      };
    });
    const logRows = (st.prn_logs || []).map(function (l, i) {
      return {
        'Sr No': i + 1,
        Date: calc.fmtDate(l.log_date),
        Type: l.log_type,
        'Officer / Staff': l.officer_or_staff,
        Title: l.title,
        Details: l.details,
        'Follow-Up': l.followup_date ? calc.fmtDate(l.followup_date) : '',
        Status: l.status
      };
    });
    const noticeRows = (st.prn_notices || []).map(function (n, i) {
      return {
        'Sr No': i + 1,
        'Notice No': n.notice_no,
        Date: calc.fmtDate(n.notice_date),
        Type: n.notice_type,
        Target: n.target_label,
        Subject: n.subject,
        Body: n.body_text
      };
    });
    const visitorRows = (st.prn_visitors || []).map(function (v, i) {
      return {
        'Sr No': i + 1,
        Date: calc.fmtDate(v.visit_date),
        'Visitor Name': v.visitor_name,
        'Org / Desig': v.org_desig,
        Mobile: v.mobile,
        Purpose: v.purpose,
        'In Time': v.in_time,
        'Out Time': v.out_time,
        Remarks: v.remarks
      };
    });
    const moveRows = (st.prn_movements || []).map(function (m, i) {
      return {
        'Sr No': i + 1,
        Date: calc.fmtDate(m.move_date),
        'Staff Name': m.staff_name,
        Reason: m.reason,
        'Out Time': m.out_time,
        'In Time': m.in_time,
        Status: m.status,
        Remarks: m.remarks
      };
    });
    const ay = (st.school && st.school.academic_year) || '2026-27';
    exportSheets([
      { name: 'Circulars', rows: circRows },
      { name: 'Official Notices', rows: noticeRows },
      { name: 'Visitor Register', rows: visitorRows },
      { name: 'Movement Register', rows: moveRows },
      { name: 'Meetings', rows: meetRows },
      { name: 'Principal Logbook', rows: logRows }
    ], 'Principal_Desk_' + ay);
  }

  function exportDivyangWorkbook(st, lang) {
    const isGu = lang === 'gu';
    const stuMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const rows = (st.gr_divyang || []).map(function (d, i) {
      const s = stuMap[d.student_id] || {};
      return {
        'Sr No': i + 1,
        'GR No': s.gr_no || '',
        'Student Name (GU)': s.full_name_gu || '',
        'Student Name (EN)': s.full_name_en || '',
        Std: (s.standard || '') + '-' + (s.division || ''),
        Status: s.status || '',
        'Disability Type': d.disability_type,
        'Disability %': d.disability_pct,
        'UDID No': d.udid_no,
        'Cert No': d.cert_no,
        'Assistive Aids': d.assistive_aids,
        'Exam Writer': d.reader_writer_needed ? 'YES' : 'NO',
        'Escort Allowance': d.escort_allowance ? 'YES' : 'NO',
        Scholarship: d.scholarship_status,
        'IEP Notes': d.iep_notes
      };
    });
    const ay = (st.school && st.school.academic_year) || '2026-27';
    exportSheets([{ name: 'Divyang CWSN Register', rows: rows }], 'Divyang_CWSN_' + ay);
  }

  function exportStaffMasterWorkbook(st, lang) {
    const { pickBi } = global.SS_I18N;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const rec = (st.timetables || []).find(function (x) { return x.academic_year === ay; });
    const val = global.SS_TIMETABLE ? global.SS_TIMETABLE.validateGrid((rec && rec.grid_data) || {}, st) : { teacherCounts: {} };
    const staffMap = {};
    (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const staffRows = (st.staff || []).map(function (t, i) {
      return {
        'Sr No': i + 1,
        'Name (GU)': t.name_gu || '',
        'Name (EN)': t.name_en || '',
        'Designation (GU)': t.designation_gu || '',
        'Designation (EN)': t.designation_en || '',
        Qualification: t.qualification || '',
        'Subject Specialty': t.subject_specialty || '',
        'Joining Date': t.joining_date || '',
        'GPF/CPF/PRAN': t.gpf_cpf_no || '',
        'Pay Level': t.pay_grade || '',
        Mobile: t.mobile || '',
        'CL Quota': t.cl_quota || 12,
        'Assigned Periods': (val.teacherCounts && val.teacherCounts[t.id]) || 0,
        'Weekly Limit': t.weekly_period_limit || 36
      };
    });

    const leaveRows = (st.staff_leaves || []).map(function (lv, i) {
      const t = staffMap[lv.staff_id];
      const inc = lv.incharge_staff_id ? staffMap[lv.incharge_staff_id] : null;
      return {
        'Sr No': i + 1,
        'Staff Name': t ? pickBi(t.name_en, t.name_gu) : '',
        'Leave Type': lv.leave_type,
        From: lv.from_date,
        To: lv.to_date,
        Days: lv.days_count,
        Reason: lv.reason,
        Incharge: inc ? pickBi(inc.name_en, inc.name_gu) : '',
        Status: lv.status
      };
    });

    const trainRows = (st.staff_trainings || []).map(function (tr, i) {
      const t = staffMap[tr.staff_id];
      return {
        'Sr No': i + 1,
        'Staff Name': t ? pickBi(t.name_en, t.name_gu) : '',
        'Training Title': tr.training_title,
        Organizer: tr.organizer,
        From: tr.from_date,
        To: tr.to_date,
        Days: tr.days_count,
        Mode: tr.mode,
        Venue: tr.venue,
        'Cert No': tr.cert_no
      };
    });

    const compOffRows = (st.staff_comp_offs || []).map(function (c, i) {
      const t = staffMap[c.staff_id];
      return {
        'Sr No': i + 1,
        'Staff Name': t ? pickBi(t.name_en, t.name_gu) : '',
        'Holiday Duty Date': c.work_date,
        'Days Earned': c.days_earned,
        Reason: c.reason,
        'Order Ref': c.order_ref
      };
    });

    exportSheets([
      { name: 'Staff Profiles', rows: staffRows },
      { name: 'Leave Register', rows: leaveRows },
      { name: 'Comp-Off Credits', rows: compOffRows },
      { name: 'Training Register', rows: trainRows }
    ], 'Staff_Master_' + ay);
  }

  function exportCommitteesWorkbook(st, lang) {
    const { pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const smcRows = (st.smc_members || []).map(function (m, i) {
      return {
        'Sr No': i + 1,
        'Member Name': m.member_name,
        Role: m.designation_gu || m.role_type,
        Gender: m.gender,
        Category: m.category,
        Mobile: m.mobile,
        'Child Info': m.child_info,
        'Term Start': m.term_start || '',
        'Term End': m.term_end || ''
      };
    });

    const resRows = (st.smc_resolutions || []).map(function (r, i) {
      return {
        'Sr No': i + 1,
        'Resolution No': r.resolution_no,
        Date: r.resolution_date,
        Time: r.resolution_time,
        Agenda: r.agenda_title,
        Decision: r.decision_mode,
        Resolution: r.resolution_text,
        Status: r.status,
        Implementation: r.implementation_note
      };
    });

    const planRows = (st.smc_work_plan || []).map(function (p, i) {
      return {
        'Sr No': i + 1,
        Category: p.category,
        'Work Title': p.work_title,
        Quarter: p.target_quarter,
        'Est Cost (Rs)': p.est_cost_rupees,
        Responsible: p.responsible,
        Status: p.status,
        Remarks: p.remarks
      };
    });

    const balRows = (st.bal_samitis || []).map(function (b, i) {
      const pres = b.president_student_id ? stuMap[b.president_student_id] : null;
      const guide = b.guide_staff_id ? staffMap[b.guide_staff_id] : null;
      const mems = (Array.isArray(b.member_student_ids) ? b.member_student_ids : []).map(function (sid) {
        const s = stuMap[sid];
        return s ? (isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) : '';
      }).filter(Boolean).join(', ');
      return {
        'Sr No': i + 1,
        'Committee (GU)': b.committee_name_gu,
        'Committee (EN)': b.committee_name_en,
        Duties: b.duties_desc,
        President: pres ? (isGu ? (pres.full_name_gu || pres.full_name_en) : (pres.full_name_en || pres.full_name_gu)) : '',
        Members: mems,
        'Guide Teacher': guide ? pickBi(guide.name_en, guide.name_gu) : ''
      };
    });

    const ptaRows = (st.pta_meetings || []).map(function (p, i) {
      return {
        'Sr No': i + 1,
        'Meeting No': p.meeting_no,
        Date: p.meeting_date,
        Time: p.meeting_time,
        Scope: p.target_label,
        Venue: p.venue,
        'Parents Present': Array.isArray(p.present_student_ids) ? p.present_student_ids.length : 0,
        Agenda: p.agenda_text,
        Minutes: p.minutes_text
      };
    });

    exportSheets([
      { name: 'SMC Members', rows: smcRows },
      { name: 'SMC Resolutions', rows: resRows },
      { name: 'SMC Annual Plan', rows: planRows },
      { name: 'Bal Samitis', rows: balRows },
      { name: 'Parent Meetings', rows: ptaRows }
    ], 'Committees_Meetings_' + ay);
  }


  /* ---------- 10. ANNUAL ACTIVITIES & AWARDS WORKBOOK (v2.3) ---------- */
  function exportActivitiesWorkbook(st, lang) {
    const isGu = lang === 'gu';
    const { pickBi } = global.SS_I18N;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const evRows = (st.act_events || []).map(function (ev, i) {
      const coord = ev.coordinator_staff_id ? staffMap[ev.coordinator_staff_id] : null;
      return {
        'Sr No': i + 1,
        Date: ev.event_date,
        'Title (GU)': ev.title_gu,
        'Title (EN)': ev.title_en,
        Category: ev.category,
        Level: ev.level,
        Boys: ev.boys_count || 0,
        Girls: ev.girls_count || 0,
        Total: (Number(ev.boys_count) || 0) + (Number(ev.girls_count) || 0),
        Coordinator: coord ? pickBi(coord.name_en, coord.name_gu) : '',
        Venue: ev.venue || '',
        Status: ev.status,
        Report: ev.report_text || ''
      };
    });

    const awRows = (st.act_awards || []).map(function (aw, i) {
      const s = aw.student_id ? stuMap[aw.student_id] : null;
      const g = aw.guide_staff_id ? staffMap[aw.guide_staff_id] : null;
      return {
        'Sr No': i + 1,
        Date: aw.award_date,
        Student: s ? (isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) : (aw.student_label || ''),
        'Std-Div': s ? ((s.standard || '') + (s.division ? '-' + s.division : '')) : '',
        'GR No': s ? (s.gr_no || '') : '',
        Competition: aw.competition_name,
        Level: aw.level,
        Rank: aw.rank_position,
        'Guide Teacher': g ? pickBi(g.name_en, g.name_gu) : '',
        'Cert No': aw.cert_no || '',
        Remarks: aw.remarks || ''
      };
    });

    exportSheets([
      { name: 'Annual Events', rows: evRows },
      { name: 'Competition Winners', rows: awRows }
    ], 'Annual_Activities_' + ay);
  }

  /* ---------- 11. OMR SNAPGRADE SCOREBOARD & ITEM ANALYSIS WORKBOOK (v2.3) ---------- */
  function exportOmrWorkbook(st, test, lang) {
    if (!test) return;
    const results = (st.omr_results || []).filter(function (r) { return r.test_id === test.id; })
      .sort(function (a, b) { return (Number(b.score) || 0) - (Number(a.score) || 0); });
    const scoreRows = results.map(function (r, i) {
      return {
        Rank: i + 1,
        'Roll / GR': r.roll_no || '',
        'Student Name': r.student_name || '',
        Correct: r.correct_count || 0,
        Wrong: r.wrong_count || 0,
        Blank: r.blank_count || 0,
        Score: r.score || 0,
        'Max Score': r.max_score || 0,
        'Percentage %': r.percentage || 0,
        'Scan Mode': r.scan_mode || 'MANUAL'
      };
    });

    const qCnt = Number(test.question_count) || 25;
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];
    const itemRows = [];
    for (let q = 0; q < qCnt; q++) {
      let c = 0, w = 0, bl = 0;
      const k = (key[q] || '').toUpperCase();
      results.forEach(function (r) {
        const resp = (Array.isArray(r.responses) ? (r.responses[q] || '') : '').toUpperCase();
        if (!resp) bl++;
        else if (k && resp === k) c++;
        else w++;
      });
      itemRows.push({
        Question: 'Q' + (q + 1),
        'Answer Key': k || '',
        Correct: c,
        Wrong: w,
        Blank: bl,
        'Accuracy %': results.length ? Math.round((c / results.length) * 100) : 0
      });
    }

    exportSheets([
      { name: 'OMR Scoreboard', rows: scoreRows },
      { name: 'Item Analysis', rows: itemRows }
    ], 'OMR_' + String(test.title || 'Test').replace(/[^a-zA-Z0-9_-]+/g, '_'));
  }

  global.SS_EXCEL = {
    exportSheets,
    exportGrWorkbook,
    exportFilteredGrList,
    exportResultWorkbook,
    exportFinanceWorkbook,
    exportAttendanceWorkbook,
    exportStaffMusterWorkbook,
    exportClassRosterWorkbook,
    exportPrincipalWorkbook,
    exportDivyangWorkbook,
    exportStaffMasterWorkbook,
    exportCommitteesWorkbook,
    exportActivitiesWorkbook,
    exportOmrWorkbook
  };
})(window);

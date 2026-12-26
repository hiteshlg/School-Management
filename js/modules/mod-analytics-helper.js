/* ==========================================================================
   STANDALONE SMART ANALYTICS & CUSTOM REPORTS HELPER (v2.8.7 — Opinion Upgrade 5)
   Zero SQL changes. Keeps mod-reports.js & mod-class-mgmt.js slim & clean.
   Provides:
     1. Custom Student Column-Picker (A4 PDF & Excel Export)
     2. UDISE+ Summary Tables (Standard UDISE+ Numeric Codes) + Missing Docs Audit
     3. Academic Intervention & Student Progress Radar (Attendance × Exams × OMR)
   ========================================================================== */
(function (global) {
  'use strict';

  let subPanel = 'custom'; // 'custom' | 'udise' | 'intervention'
  let cpClassId = 'all';
  let cpCat = 'ALL';
  let cpGender = 'ALL';
  let cpStatus = 'active';
  let cpSelectedCols = ['gr_no', 'roll_no', 'full_name', 'class_div', 'gender', 'category', 'dob', 'mobile', 'pen_id', 'apaar_id'];
  let mdClassId = 'all';
  let intClassId = '';
  let intFilter = 'all'; // 'all' | 'dual' | 'academic' | 'attendance' | 'improving'

  function isGu() { return !global.SS_I18N || global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N ? global.SS_I18N.esc(v) : String(v == null ? '' : v); }
  function pickBi(en, gu, fb) { return global.SS_I18N ? global.SS_I18N.pickBi(en, gu, fb) : (gu || en || fb || ''); }

  function fmtDateShort(iso) {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '—';
    const p = s.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function bankAccOf(s) { return (s && (s.account_no || s.bank_account_no || s.bank_acc_no || s.bank_ac_no || s.bank_account)) || ''; }
  function bankIfscOf(s) { return (s && (s.ifsc_code || s.bank_ifsc || s.ifsc)) || ''; }
  function bankNameOf(s) { return (s && (s.bank_name || s.bank_branch)) || ''; }
  function bplOf(s) {
    if (!s) return '';
    const parts = [];
    const st = String(s.bpl_status || s.ration_card_type || '').trim();
    if (st && st !== 'None') parts.push(st);
    else if (s.is_bpl) parts.push('BPL');
    const rc = String(s.ration_card_no || '').trim();
    if (rc) parts.push(rc);
    return parts.join(' • ');
  }

  /* ---------- UDISE+ NUMERIC CODE MAPPINGS ---------- */
  function udiseGenderCode(g) {
    const v = String(g || '').toLowerCase();
    if (v === 'boy' || v === 'male' || v === 'કુમાર') return '1';
    if (v === 'girl' || v === 'female' || v === 'કન્યા') return '2';
    return '3';
  }
  function udiseCatCode(c) {
    const v = String(c || '').toUpperCase();
    if (v === 'SC') return '2';
    if (v === 'ST') return '3';
    if (v === 'OBC' || v === 'SEBC') return '4';
    return '1'; // General
  }

  /* ---------- SHARED MISSING DOCS / PROFILE AUDIT HELPER ---------- */
  function getStudentMissingDocs(s, guFlag) {
    const gu = guFlag !== undefined ? guFlag : isGu();
    const missing = [];
    if (!s) return missing;
    if (!String(s.pen_id || '').trim()) missing.push('PEN');
    if (!String(s.apaar_id || '').trim()) missing.push('APAAR');
    if (!String(s.child_uid || '').trim()) missing.push('UID');
    if (!String(s.photo_path || '').trim()) missing.push(gu ? 'ફોટો' : 'Photo');
    if (!String(s.contact_no || s.mother_mobile || '').trim()) missing.push(gu ? 'મોબાઈલ' : 'Mobile');
    if (!String(s.dob || '').trim()) missing.push('DOB');
    const hasAcc = Boolean(String(bankAccOf(s)).trim());
    const hasIfsc = Boolean(String(bankIfscOf(s)).trim());
    if (!hasAcc && !hasIfsc) missing.push(gu ? 'બેંક/IFSC' : 'Bank/IFSC');
    else if (!hasAcc) missing.push(gu ? 'બેંક ખાતા નં.' : 'Bank A/C');
    else if (!hasIfsc) missing.push('IFSC');
    return missing;
  }

  function getClassMissingSummary(st, classId, guFlag) {
    const gu = guFlag !== undefined ? guFlag : isGu();
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    let stus = (st.students || []).filter(function (s) { return s.status === 'active'; });
    if (cls) {
      stus = stus.filter(function (s) {
        return s.class_id === cls.id || (String(s.standard) === String(cls.standard) && String(s.division || 'A') === String(cls.division || 'A'));
      });
    }
    const items = [];
    stus.forEach(function (s) {
      const m = getStudentMissingDocs(s, gu);
      if (m.length > 0) items.push({ student: s, missing: m });
    });
    return { totalActive: stus.length, incompleteCount: items.length, items: items };
  }

  /* ---------- COLUMN DEFINITIONS FOR CUSTOM COLUMN-PICKER ---------- */
  const STUDENT_COLUMNS = [
    { id: 'gr_no',      gu: 'GR નં.',       en: 'GR No.',        val: function (s) { return s.gr_no || ''; } },
    { id: 'roll_no',    gu: 'રોલ નં.',      en: 'Roll No.',      val: function (s) { return s.roll_no || ''; } },
    { id: 'full_name',  gu: 'વિદ્યાર્થીનું નામ', en: 'Student Name', val: function (s, gu) { return gu ? (s.full_name_gu || s.full_name_en || '') : (s.full_name_en || s.full_name_gu || ''); } },
    { id: 'class_div',  gu: 'ધોરણ-વર્ગ',    en: 'Class-Div',     val: function (s) { return (s.standard || '') + (s.division ? ('-' + s.division) : ''); } },
    { id: 'gender',     gu: 'જાતિ',          en: 'Gender',        val: function (s, gu) { return s.gender === 'Girl' ? (gu ? 'કન્યા' : 'Girl') : (gu ? 'કુમાર' : 'Boy'); } },
    { id: 'category',   gu: 'કેટેગરી',       en: 'Category',      val: function (s) { return s.category || 'GEN'; } },
    { id: 'dob',        gu: 'જન્મ તારીખ',   en: 'DOB',           val: function (s) { return fmtDateShort(s.dob); } },
    { id: 'father',     gu: 'પિતાનું નામ',   en: "Father's Name", val: function (s) { return s.father_name || s.father_first_name || ''; } },
    { id: 'mother',     gu: 'માતાનું નામ',   en: "Mother's Name", val: function (s) { return s.mother_full_name || ''; } },
    { id: 'mobile',     gu: 'વાલી મોબાઈલ',   en: 'Parent Mobile', val: function (s) { return s.contact_no || s.mother_mobile || ''; } },
    { id: 'pen_id',     gu: 'PEN ID',        en: 'PEN ID',        val: function (s) { return s.pen_id || ''; } },
    { id: 'apaar_id',   gu: 'APAAR ID',      en: 'APAAR ID',      val: function (s) { return s.apaar_id || ''; } },
    { id: 'child_uid',  gu: 'ચાઈલ્ડ UID',   en: 'Child UID',     val: function (s) { return s.child_uid || ''; } },
    { id: 'bank_acc',   gu: 'બેંક ખાતા નં.', en: 'Bank A/C No.',  val: function (s) { return bankAccOf(s); } },
    { id: 'bank_ifsc',  gu: 'IFSC કોડ',      en: 'IFSC Code',     val: function (s) { return bankIfscOf(s); } },
    { id: 'blood_grp',  gu: 'બ્લડ ગ્રુપ',    en: 'Blood Group',   val: function (s) { return s.blood_group || ''; } },
    { id: 'bpl',        gu: 'BPL / રેશન',   en: 'BPL / Ration',  val: function (s) { return bplOf(s); } },
    { id: 'address',    gu: 'ગામ / સરનામું', en: 'Village / Addr',val: function (s) {
      const a = String(s.address || '').trim();
      const v = String(s.village_city || s.village || '').trim();
      if (a && v && a.toLowerCase().indexOf(v.toLowerCase()) !== -1) return a;
      return [a, v].filter(Boolean).join(', ');
    } }
  ];

  const COL_PRESETS = [
    { id: 'basic', gu: 'સામાન્ય વર્ગ યાદી', en: 'Basic Roster', cols: ['gr_no', 'roll_no', 'full_name', 'class_div', 'gender', 'category', 'dob', 'mobile'] },
    { id: 'udise', gu: 'UDISE / PEN / APAAR', en: 'UDISE IDs', cols: ['gr_no', 'full_name', 'class_div', 'gender', 'category', 'dob', 'pen_id', 'apaar_id', 'child_uid'] },
    { id: 'schol', gu: 'શિષ્યવૃત્તિ (બેંક & IFSC)', en: 'Scholarship & Bank', cols: ['gr_no', 'full_name', 'class_div', 'category', 'gender', 'mobile', 'bank_acc', 'bank_ifsc', 'bpl'] }
  ];

  function getFilteredCustomStudents(st) {
    const classes = st.classes || [];
    const cls = cpClassId !== 'all' ? classes.find(function (c) { return c.id === cpClassId; }) : null;
    return (st.students || []).filter(function (s) {
      if (cpStatus === 'active' && s.status !== 'active') return false;
      if (cls && !(s.class_id === cls.id || (String(s.standard) === String(cls.standard) && String(s.division || 'A') === String(cls.division || 'A')))) return false;
      if (cpCat !== 'ALL' && String(s.category || 'GEN').toUpperCase() !== cpCat) return false;
      if (cpGender !== 'ALL' && s.gender !== cpGender) return false;
      return true;
    }).sort(function (a, b) {
      if (String(a.standard) !== String(b.standard)) return (parseInt(a.standard, 10) || 0) - (parseInt(b.standard, 10) || 0);
      return (parseInt(a.roll_no, 10) || parseInt(a.gr_no, 10) || 9999) - (parseInt(b.roll_no, 10) || parseInt(b.gr_no, 10) || 9999);
    });
  }

  /* ---------- PANEL C DATA: ACADEMIC INTERVENTION RADAR ---------- */
  function computeInterventionData(st, classId) {
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    if (!cls) return null;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const exCalc = global.SS_EXAM_CALC;
    const resCalc = global.SS_RES_CALC;
    const opsCalc = global.SS_OPS_CALC;

    const students = exCalc ? exCalc.getActiveStudentsForClass(st, cls) : (st.students || []).filter(function (s) { return s.status === 'active' && s.class_id === cls.id; });

    // 1. Attendance % per student (Term-to-Date)
    const attByStu = {};
    if (opsCalc && typeof opsCalc.computeStudentAttendanceRange === 'function') {
      const dr = opsCalc.getTermDateRange ? opsCalc.getTermDateRange(ay, 'annual') : { from: ay.slice(0, 4) + '-06-01' };
      const rg = opsCalc.computeStudentAttendanceRange(st, cls.id, dr.from, opsCalc.todayIso());
      if (rg && Array.isArray(rg.rows)) {
        rg.rows.forEach(function (r) {
          if (r.student) attByStu[r.student.id] = r.pct;
        });
      }
    }

    // 2. Cross-Exam Marks Progression (Term 1 -> Term 2 -> Annual)
    const cmpByStu = {};
    if (resCalc && typeof resCalc.computeCrossExamComparison === 'function') {
      const cmp = resCalc.computeCrossExamComparison(st, cls.id, 'overall');
      if (cmp && Array.isArray(cmp.rows)) {
        cmp.rows.forEach(function (r) {
          if (r.student) cmpByStu[r.student.id] = r;
        });
      }
    }

    // 3. OMR Unit Test Average % per student
    const omrStats = {};
    (st.omr_results || []).forEach(function (r) {
      if (!r.student_id) return;
      let pct = null;
      if (r.percentage != null && !isNaN(Number(r.percentage))) pct = Number(r.percentage);
      else if (r.score != null && Number(r.max_marks) > 0) pct = (Number(r.score) / Number(r.max_marks)) * 100;
      if (pct !== null) {
        if (!omrStats[r.student_id]) omrStats[r.student_id] = { sum: 0, cnt: 0 };
        omrStats[r.student_id].sum += pct;
        omrStats[r.student_id].cnt += 1;
      }
    });

    // 4. Weakest Subject / Section Focus across class
    const weakFocus = [];
    if (resCalc && typeof resCalc.getClassMappedSubjects === 'function' && typeof resCalc.computeSubjectDiagnostics === 'function') {
      const examPick = ['annual', 'term2', 'term1'].find(function (et) {
        return (st.res_marks || []).some(function (m) { return m.class_id === cls.id && m.exam_type === et; });
      }) || 'term1';
      const mapped = resCalc.getClassMappedSubjects(st, cls, examPick);
      mapped.forEach(function (sp) {
        const d = resCalc.computeSubjectDiagnostics(st, cls.id, sp.subject.id, examPick);
        if (d && d.classAvgPct != null && d.tiers && d.tiers.needs_improvement) {
          weakFocus.push({
            subject: sp.subject,
            avgPct: d.classAvgPct,
            remedialCnt: d.tiers.needs_improvement.length,
            weakSec: d.weakestSection || null
          });
        }
      });
      weakFocus.sort(function (a, b) { return a.avgPct - b.avgPct; });
    }

    // Combine per student
    const rows = students.map(function (stu) {
      const attPct = attByStu[stu.id] != null ? Number(attByStu[stu.id]) : null;
      const cmp = cmpByStu[stu.id] || null;
      const t1 = cmp && cmp.term1 ? cmp.term1.pct : null;
      const t2 = cmp && cmp.term2 ? cmp.term2.pct : null;
      const ann = cmp && cmp.annual ? cmp.annual.pct : null;
      const latestExam = ann !== null ? ann : (t2 !== null ? t2 : t1);
      const delta = cmp ? cmp.delta : null;
      const omrAvg = omrStats[stu.id] ? Math.round((omrStats[stu.id].sum / omrStats[stu.id].cnt) * 10) / 10 : null;
      const omrCnt = omrStats[stu.id] ? omrStats[stu.id].cnt : 0;

      const lowAtt = attPct !== null && attPct < 75;
      const lowAcad = (latestExam !== null && latestExam < 40) || (delta !== null && delta <= -5);
      let band = 'ontrack';
      if (lowAtt && lowAcad) band = 'dual';
      else if (lowAcad) band = 'academic';
      else if (lowAtt) band = 'attendance';
      else if (delta !== null && delta >= 3) band = 'improving';

      return {
        student: stu,
        attPct: attPct,
        t1: t1, t2: t2, ann: ann,
        latestExam: latestExam,
        delta: delta,
        omrAvg: omrAvg,
        omrCnt: omrCnt,
        band: band
      };
    });

    const bandRank = { dual: 0, academic: 1, attendance: 2, ontrack: 3, improving: 4 };
    rows.sort(function (a, b) {
      if (bandRank[a.band] !== bandRank[b.band]) return bandRank[a.band] - bandRank[b.band];
      return (a.latestExam != null ? a.latestExam : 999) - (b.latestExam != null ? b.latestExam : 999);
    });

    return {
      cls: cls,
      rows: rows,
      counts: {
        dual: rows.filter(function (r) { return r.band === 'dual'; }).length,
        academic: rows.filter(function (r) { return r.band === 'academic'; }).length,
        attendance: rows.filter(function (r) { return r.band === 'attendance'; }).length,
        improving: rows.filter(function (r) { return r.band === 'improving'; }).length
      },
      weakFocus: weakFocus.slice(0, 4)
    };
  }

  /* ==========================================================================
     RENDERER INSIDE REPORTS MODULE
     ========================================================================== */
  function renderSmartReportsTab(st, isGuFlag) {
    const gu = isGuFlag !== undefined ? isGuFlag : isGu();
    const classes = st.classes || [];
    if (!intClassId || !classes.some(function (c) { return c.id === intClassId; })) {
      intClassId = (classes[0] && classes[0].id) || '';
    }

    const subBar =
      '<div class="subtab-bar">' +
        '<button type="button" class="subtab-btn' + (subPanel === 'custom' ? ' active' : '') + '" data-an-sub="custom">📋 ' + (gu ? 'કસ્ટમ કોલમ-પિકર' : 'Custom Column-Picker') + '</button>' +
        '<button type="button" class="subtab-btn' + (subPanel === 'udise' ? ' active' : '') + '" data-an-sub="udise">🏛️ ' + (gu ? 'UDISE+ & ખૂટતા ડોક્યુમેન્ટ' : 'UDISE+ & Missing Docs') + '</button>' +
        '<button type="button" class="subtab-btn' + (subPanel === 'intervention' ? ' active' : '') + '" data-an-sub="intervention">🎯 ' + (gu ? 'ઉપચાર અને પ્રગતિ રડાર' : 'Intervention Radar') + '</button>' +
      '</div>';

    let content = '';
    if (subPanel === 'custom') content = buildCustomPickerHtml(st, gu);
    else if (subPanel === 'udise') content = buildUdiseAndDocsHtml(st, gu);
    else content = buildInterventionHtml(st, gu);

    return '<div class="stack-lg">' + subBar + content + '</div>';
  }

  function buildCustomPickerHtml(st, gu) {
    const classes = st.classes || [];
    const exCalc = global.SS_EXAM_CALC;
    const matched = getFilteredCustomStudents(st);
    const activeCols = STUDENT_COLUMNS.filter(function (c) { return cpSelectedCols.includes(c.id); });

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📋</span><span>' + (gu ? 'કસ્ટમ વિદ્યાર્થી રિપોર્ટ (Custom Column-Picker)' : 'Custom Student Report Builder (Column-Picker)') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'DEO / SVS / તાલુકા કચેરીની માંગ મુજબ જરૂરી કોલમ ટીક કરી 10 સેકન્ડમાં A4 PDF અથવા Excel બનાવો.' : 'Pick any columns & filters to instantly generate DEO/SVS A4 PDF or Excel lists.') + '</p></div>' +
          '<div class="btn-row">' +
            '<span class="badge badge-navy">' + matched.length + ' ' + (gu ? 'વિદ્યાર્થી' : 'Students') + '</span>' +
            '<button type="button" id="btn-an-custom-pdf" class="btn btn-primary btn-sm">📄 A4 PDF</button>' +
            '<button type="button" id="btn-an-custom-xl" class="btn btn-teal btn-sm">📊 Excel (.xlsx)</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="form-grid-4">' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ / વર્ગ' : 'Class') + '</label>' +
              '<select id="an-cp-cls" class="select-control" style="height:38px;">' +
                '<option value="all">' + (gu ? 'તમામ ધોરણો' : 'All Classes') + '</option>' +
                classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (cpClassId === c.id ? ' selected' : '') + '>' + esc(exCalc ? exCalc.classLabel(c, gu) : ('Std ' + c.standard)) + '</option>'; }).join('') +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'કેટેગરી' : 'Category') + '</label>' +
              '<select id="an-cp-cat" class="select-control" style="height:38px;">' +
                ['ALL', 'GEN', 'SC', 'ST', 'OBC'].map(function (c) { return '<option value="' + c + '"' + (cpCat === c ? ' selected' : '') + '>' + (c === 'ALL' ? (gu ? 'બધી કેટેગરી' : 'All') : c) + '</option>'; }).join('') +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'જાતિ' : 'Gender') + '</label>' +
              '<select id="an-cp-gen" class="select-control" style="height:38px;">' +
                '<option value="ALL"' + (cpGender === 'ALL' ? ' selected' : '') + '>' + (gu ? 'બધા' : 'All') + '</option>' +
                '<option value="Boy"' + (cpGender === 'Boy' ? ' selected' : '') + '>' + (gu ? 'કુમાર (Boys)' : 'Boys') + '</option>' +
                '<option value="Girl"' + (cpGender === 'Girl' ? ' selected' : '') + '>' + (gu ? 'કન્યા (Girls)' : 'Girls') + '</option>' +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ' : 'Status') + '</label>' +
              '<select id="an-cp-stat" class="select-control" style="height:38px;">' +
                '<option value="active"' + (cpStatus === 'active' ? ' selected' : '') + '>' + (gu ? 'માત્ર ચાલુ (Active)' : 'Active Only') + '</option>' +
                '<option value="all"' + (cpStatus === 'all' ? ' selected' : '') + '>' + (gu ? 'તમામ (LC/Draft સહિત)' : 'All Records') + '</option>' +
              '</select></div>' +
          '</div>' +

          '<div class="sub-box stack-sm">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
              '<strong style="font-size:12.5px;color:var(--navy-800);">✅ ' + (gu ? 'રિપોર્ટમાં જોઈતા કોલમ પસંદ કરો (' + activeCols.length + '):' : 'Select Columns (' + activeCols.length + '):') + '</strong>' +
              '<div class="btn-row">' +
                COL_PRESETS.map(function (pr) {
                  return '<button type="button" class="chip-preset" data-an-preset="' + pr.id + '">⚡ ' + esc(gu ? pr.gu : pr.en) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              STUDENT_COLUMNS.map(function (col) {
                const chk = cpSelectedCols.includes(col.id);
                return '<label class="check-pill" style="cursor:pointer;"><input type="checkbox" class="an-cp-col" value="' + col.id + '"' + (chk ? ' checked' : '') + ' /> ' + esc(gu ? col.gu : col.en) + '</label>';
              }).join('') +
            '</div>' +
          '</div>' +

          (matched.length && activeCols.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th>' +
                activeCols.map(function (c) { return '<th>' + esc(gu ? c.gu : c.en) + '</th>'; }).join('') +
              '</tr></thead><tbody>' +
                matched.slice(0, 15).map(function (s, idx) {
                  return '<tr><td>' + (idx + 1) + '</td>' +
                    activeCols.map(function (c) { return '<td>' + esc(c.val(s, gu) || '—') + '</td>'; }).join('') +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>' +
              (matched.length > 15 ? ('<div class="field-hint" style="text-align:center;">' + (gu ? ('પ્રિવ્યુમાં પ્રથમ 15 વિદ્યાર્થીઓ — PDF/Excel માં તમામ ' + matched.length + ' વિદ્યાર્થીઓ આવશે.') : ('Previewing first 15 — PDF & Excel export all ' + matched.length + ' students.')) + '</div>') : ''))
            : '<div class="empty-inline-box"><strong>' + (gu ? 'કોઈ મેળ ખાતા વિદ્યાર્થી નથી' : 'No matching students') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  function buildUdiseAndDocsHtml(st, gu) {
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; });
    const stds = Array.from(new Set(activeStudents.map(function (s) { return String(s.standard || ''); }).filter(Boolean)))
      .sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); });
    const cats = ['GEN', 'SC', 'ST', 'OBC'];
    const catLabels = { GEN: '1-GEN', SC: '2-SC', ST: '3-ST', OBC: '4-OBC' };

    const matrixRows = stds.map(function (sd) {
      const grp = activeStudents.filter(function (s) { return String(s.standard) === sd; });
      const b = grp.filter(function (s) { return s.gender !== 'Girl'; }).length;
      const g = grp.filter(function (s) { return s.gender === 'Girl'; }).length;
      const catCells = cats.map(function (ct) {
        const cB = grp.filter(function (s) { return (s.category || 'GEN') === ct && s.gender !== 'Girl'; }).length;
        const cG = grp.filter(function (s) { return (s.category || 'GEN') === ct && s.gender === 'Girl'; }).length;
        return '<td class="text-center fin-num">' + cB + ' / ' + cG + '</td>';
      }).join('');
      return '<tr><td><strong>' + (gu ? 'ધોરણ ' : 'Std ') + esc(sd) + '</strong></td>' + catCells +
        '<td class="text-center fin-num"><strong>' + b + ' / ' + g + '</strong></td>' +
        '<td class="text-center fin-num"><strong>' + grp.length + '</strong></td></tr>';
    }).join('');

    const activeStaff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const stfMale = activeStaff.filter(function (t) { return t.gender !== 'Female'; }).length;
    const stfFem = activeStaff.filter(function (t) { return t.gender === 'Female'; }).length;
    const cwsnCnt = (st.gr_divyang || []).length;

    // Missing Docs Audit
    const classes = st.classes || [];
    const exCalc = global.SS_EXAM_CALC;
    const mdSum = getClassMissingSummary(st, mdClassId === 'all' ? '' : mdClassId, gu);

    return (
      '<div class="stack-lg">' +
        // UDISE+ Summary Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🏛️</span><span>' + (gu ? 'UDISE+ સારાંશ અને ન્યુમેરિક કોડ નિકાસ' : 'UDISE+ Summary & Coded Excel Export') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'UDISE+ પોર્ટલ કોડ મુજબ (લિંગ: 1-કુમાર, 2-કન્યા • કેટેગરી: 1-GEN, 2-SC, 3-ST, 4-OBC) તૈયાર સંખ્યા પત્રક.' : 'Ready enrolment & staff counts mapped to standard UDISE+ codes (Gender 1/2, Category 1–4).') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-an-udise-pdf" class="btn btn-primary btn-sm">📄 UDISE+ PDF</button>' +
              '<button type="button" id="btn-an-udise-xl" class="btn btn-teal btn-sm">📊 UDISE+ Excel</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">👨‍🎓 ' + (gu ? 'કુલ ચાલુ વિદ્યાર્થી: ' : 'Total Active: ') + activeStudents.length + '</span>' +
              '<span class="badge badge-teal">👨‍🏫 ' + (gu ? 'સ્ટાફ: ' : 'Staff: ') + activeStaff.length + ' (1-M: ' + stfMale + ' • 2-F: ' + stfFem + ')</span>' +
              '<span class="badge badge-warn">♿ CWSN / ' + (gu ? 'દિવ્યાંગ: ' : 'Divyang: ') + cwsnCnt + '</span>' +
              '<span class="badge badge-muted">🤝 SMC: ' + (st.smc_members || []).filter(function (m) { return m.is_active !== false; }).length + '</span>' +
            '</div>' +
            (stds.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'ધોરણ' : 'Std') + '</th>' +
                  cats.map(function (c) { return '<th class="text-center">' + catLabels[c] + ' (1/2)</th>'; }).join('') +
                  '<th class="text-center">' + (gu ? 'કુલ (1-B / 2-G)' : 'Total (1-B/2-G)') + '</th><th class="text-center">' + (gu ? 'કુલ' : 'Total') + '</th></tr></thead><tbody>' + matrixRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><strong>' + (gu ? 'કોઈ ચાલુ GR વિદ્યાર્થી નથી' : 'No active GR students') + '</strong></div>') +
          '</div>' +
        '</div>' +

        // Missing Documents / Incomplete Profile Checklist Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📂</span><span>' + (gu ? 'વર્ગવાર ખૂટતા ડોક્યુમેન્ટ અને અપૂર્ણ GR પ્રોફાઈલ' : 'Class-Wise Missing Documents & Incomplete GR Profiles') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? ('કુલ ' + mdSum.totalActive + ' ચાલુ વિદ્યાર્થીઓમાંથી ' + mdSum.incompleteCount + ' ની વિગત ખૂટે છે (PEN / APAAR / UID / ફોટો / મોબાઈલ / બેંક).') : (mdSum.incompleteCount + ' of ' + mdSum.totalActive + ' active students have missing fields (PEN / APAAR / UID / Photo / Mobile / Bank).')) + '</p></div>' +
            '<div class="btn-row">' +
              '<select id="an-md-cls" class="select-control" style="height:34px;width:auto;font-size:12px;">' +
                '<option value="all">' + (gu ? 'બધા વર્ગો' : 'All Classes') + '</option>' +
                classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (mdClassId === c.id ? ' selected' : '') + '>' + esc(exCalc ? exCalc.classLabel(c, gu) : ('Std ' + c.standard)) + '</option>'; }).join('') +
              '</select>' +
              '<button type="button" id="btn-an-md-xl" class="btn btn-outline btn-sm">📊 Excel</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (mdSum.items.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>GR</th><th>' + (gu ? 'વિદ્યાર્થી / ધોરણ' : 'Student / Class') + '</th><th>' + (gu ? 'ખૂટતી વિગતો' : 'Missing Fields') + '</th><th class="text-right">' + (gu ? 'સુધારો' : 'Edit') + '</th></tr></thead><tbody>' +
                  mdSum.items.slice(0, 40).map(function (it) {
                    const s = it.student;
                    return '<tr>' +
                      '<td><strong>' + esc(s.gr_no || '—') + '</strong></td>' +
                      '<td><strong>' + esc(gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + '</strong><div class="field-hint">' + (gu ? 'ધો. ' : 'Std ') + esc(s.standard + (s.division ? ('-' + s.division) : '')) + '</div></td>' +
                      '<td><div class="btn-row">' + it.missing.map(function (m) { return '<span class="badge badge-danger" style="font-size:10.5px;">' + esc(m) + '</span>'; }).join('') + '</div></td>' +
                      '<td class="text-right"><button type="button" class="btn btn-primary btn-sm" data-an-edit-stu="' + esc(s.id) + '">✏️ GR</button></td>' +
                    '</tr>';
                  }).join('') +
                '</tbody></table></div>')
              : '<div class="tt-banner tt-banner-ok">✅ ' + (gu ? 'તમામ ચાલુ વિદ્યાર્થીઓની મુખ્ય વિગતો (PEN, APAAR, UID, ફોટો, મોબાઈલ, બેંક) 100% પૂર્ણ છે!' : 'All active students have 100% complete core documents & IDs!') + '</div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildInterventionHtml(st, gu) {
    const classes = st.classes || [];
    const exCalc = global.SS_EXAM_CALC;
    if (!classes.length) {
      return '<div class="empty-inline-box"><strong>' + (gu ? 'પહેલા ધોરણ અને વિદ્યાર્થીઓ ઉમેરો' : 'Add Classes & Students first') + '</strong></div>';
    }
    const data = computeInterventionData(st, intClassId);
    if (!data) return '';

    const shownRows = data.rows.filter(function (r) {
      return intFilter === 'all' || r.band === intFilter;
    });

    const bandMeta = {
      dual:       { cls: 'badge-danger',  gu: '🚨 બેવડું જોખમ (હાજરી+અભ્યાસ)', en: '🚨 Dual Risk (Att+Acad)' },
      academic:   { cls: 'badge-warn',    gu: '⚠️ ઉપચાર જરૂરી',                en: '⚠️ Academic Support' },
      attendance: { cls: 'badge-warn',    gu: '📅 હાજરી <75%',                  en: '📅 Attendance <75%' },
      improving:  { cls: 'badge-success', gu: '📈 સુધારો (Improving)',          en: '📈 Improving' },
      ontrack:    { cls: 'badge-teal',    gu: '✅ સંતોષકારક',                   en: '✅ On Track' }
    };

    const focusHtml = data.weakFocus.length
      ? '<div class="sub-box stack-sm"><div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">🧩 ' + (gu ? 'વર્ગમાં વધુ ધ્યાન માંગતા વિષયો અને વિભાગ (A–E):' : 'Subjects & Sections Needing Class Focus:') + '</div><div class="btn-row">' +
          data.weakFocus.map(function (wf) {
            return '<span class="badge ' + (wf.avgPct < 50 ? 'badge-danger' : 'badge-navy') + '">' +
              esc(pickBi(wf.subject.name_en, wf.subject.name_gu)) + ': ' + wf.avgPct + '%' +
              (wf.weakSec ? (' • Sec ' + wf.weakSec.key + ' (' + wf.weakSec.avgPct + '%)') : '') +
              (wf.remedialCnt ? (' • ' + (gu ? 'ઉપચાર: ' : 'Rem: ') + wf.remedialCnt) : '') +
            '</span>';
          }).join('') +
        '</div></div>'
      : '';

    return (
      '<div class="stack-lg">' +
        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" style="border-top-color:#DC2626;" data-an-iflt="dual"><div class="kpi-label">🚨 ' + (gu ? 'બેવડું જોખમ' : 'Dual Risk') + '</div><div class="kpi-value" style="color:var(--danger-700);">' + data.counts.dual + '</div><div class="kpi-sub">' + (gu ? 'હાજરી <75% અને અભ્યાસ નબળો' : 'Att <75% & Low Marks') + '</div></button>' +
          '<button type="button" class="kpi-card accent-amber" data-an-iflt="academic"><div class="kpi-label">⚠️ ' + (gu ? 'શૈક્ષણિક ઉપચાર' : 'Academic Support') + '</div><div class="kpi-value" style="color:var(--warn-800);">' + data.counts.academic + '</div><div class="kpi-sub">' + (gu ? '<40% અથવા ગુણ ઘટાડો' : '<40% or Declining') + '</div></button>' +
          '<button type="button" class="kpi-card accent-blue" data-an-iflt="attendance"><div class="kpi-label">📅 ' + (gu ? 'ઓછી હાજરી (<75%)' : 'Low Attendance') + '</div><div class="kpi-value">' + data.counts.attendance + '</div><div class="kpi-sub">' + (gu ? 'વાલી સંપર્ક જરૂરી' : 'Parent follow-up') + '</div></button>' +
          '<button type="button" class="kpi-card accent-teal" data-an-iflt="improving"><div class="kpi-label">📈 ' + (gu ? 'પ્રગતિશીલ વિદ્યાર્થી' : 'Improving Trend') + '</div><div class="kpi-value" style="color:var(--success-700);">' + data.counts.improving + '</div><div class="kpi-sub">' + (gu ? 'સત્ર મુજબ +3% સુધારો' : '+3% exam improvement') + '</div></button>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🎯</span><span>' + (gu ? 'વિદ્યાર્થી ઉપચાર અને પ્રગતિ રડાર (હાજરી × પરીક્ષા × OMR)' : 'Academic Intervention & Student Progress Radar') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<select id="an-int-cls" class="select-control" style="height:36px;width:auto;font-size:12.5px;">' +
                classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (intClassId === c.id ? ' selected' : '') + '>' + esc(exCalc ? exCalc.classLabel(c, gu) : ('Std ' + c.standard)) + '</option>'; }).join('') +
              '</select>' +
              '<button type="button" id="btn-an-int-pdf" class="btn btn-teal btn-sm">📄 ' + (gu ? 'ઉપચાર પ્લાન PDF' : 'Intervention PDF') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            focusHtml +
            '<div class="btn-row">' +
              ['all', 'dual', 'academic', 'attendance', 'improving'].map(function (fk) {
                const fl = fk === 'all' ? (gu ? 'બધા (' + data.rows.length + ')' : 'All (' + data.rows.length + ')') : (gu ? bandMeta[fk].gu : bandMeta[fk].en);
                return '<button type="button" class="filter-chip' + (intFilter === fk ? ' active' : '') + '" data-an-iflt="' + fk + '">' + esc(fl) + '</button>';
              }).join('') +
            '</div>' +
            (shownRows.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr>' +
                  '<th>' + (gu ? 'વિદ્યાર્થી / રોલ' : 'Student / Roll') + '</th>' +
                  '<th class="text-center">' + (gu ? 'હાજરી %' : 'Att %') + '</th>' +
                  '<th class="text-center">T1 → T2 → ' + (gu ? 'વાર્ષિક' : 'Ann') + '</th>' +
                  '<th class="text-center">' + (gu ? 'ફેરફાર' : 'Trend') + '</th>' +
                  '<th class="text-center">' + (gu ? 'OMR સરેરાશ' : 'OMR Avg') + '</th>' +
                  '<th class="text-center">' + (gu ? 'ઉપચાર સ્થિતિ' : 'Intervention Band') + '</th>' +
                '</tr></thead><tbody>' +
                  shownRows.map(function (r) {
                    const s = r.student;
                    const bm = bandMeta[r.band] || bandMeta.ontrack;
                    const fmtP = function (v) { return v !== null ? (v.toFixed(0) + '%') : '—'; };
                    return '<tr>' +
                      '<td><strong>' + esc(gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + '</strong><div class="field-hint">GR ' + esc(s.gr_no || '—') + (s.roll_no ? (' • #' + esc(s.roll_no)) : '') + '</div></td>' +
                      '<td class="text-center fin-num" style="font-weight:700;color:' + (r.attPct !== null && r.attPct < 75 ? 'var(--danger-700)' : 'var(--navy-800)') + ';">' + (r.attPct !== null ? (r.attPct.toFixed(1) + '%') : '—') + '</td>' +
                      '<td class="text-center fin-num">' + fmtP(r.t1) + ' → ' + fmtP(r.t2) + ' → ' + fmtP(r.ann) + '</td>' +
                      '<td class="text-center fin-num">' + (r.delta !== null ? ('<span class="badge ' + (r.delta >= 0 ? 'badge-success' : 'badge-danger') + '">' + (r.delta >= 0 ? '+' : '') + r.delta.toFixed(1) + '%</span>') : '—') + '</td>' +
                      '<td class="text-center fin-num">' + (r.omrAvg !== null ? (r.omrAvg + '% (' + r.omrCnt + ')') : '—') + '</td>' +
                      '<td class="text-center"><span class="badge ' + bm.cls + '">' + esc(gu ? bm.gu : bm.en) + '</span></td>' +
                    '</tr>';
                  }).join('') +
                '</tbody></table></div>')
              : '<div class="empty-inline-box"><strong>' + (gu ? 'આ ફિલ્ટરમાં કોઈ વિદ્યાર્થી નથી' : 'No students in this filter') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
     PDF & EXCEL EXPORTS
     ========================================================================== */
  async function exportCustomReportPdf(st, gu) {
    const matched = getFilteredCustomStudents(st);
    const activeCols = STUDENT_COLUMNS.filter(function (c) { return cpSelectedCols.includes(c.id); });
    if (!matched.length || !activeCols.length) {
      global.SS_UI.showToast(gu ? 'ઓછામાં ઓછો 1 વિદ્યાર્થી અને 1 કોલમ પસંદ કરો.' : 'Select at least 1 student and 1 column.', 'error');
      return;
    }
    const sc = st.school || {};
    const sName = pickBi(sc.school_name_en, sc.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
    const title = gu ? 'કસ્ટમ વિદ્યાર્થી માહિતી પત્રક' : 'CUSTOM STUDENT REPORT';
    const isLand = activeCols.length > 6;
    const perPage = isLand ? 20 : 28;
    const pages = [];

    for (let i = 0; i < matched.length; i += perPage) {
      const chunk = matched.slice(i, i + perPage);
      const rows = chunk.map(function (s, idx) {
        return '<tr><td><div class="pdf-cell">' + (i + idx + 1) + '</div></td>' +
          activeCols.map(function (c) { return '<td><div class="pdf-cell ' + (c.id === 'full_name' || c.id === 'address' ? 'pdf-cell-left' : '') + '" style="font-size:8.5px;">' + esc(c.val(s, gu) || '—') + '</div></td>'; }).join('') +
        '</tr>';
      }).join('');

      pages.push({
        label: title + ' (' + (Math.floor(i / perPage) + 1) + ')',
        html: '<div class="pdf-page' + (isLand ? ' landscape' : '') + '"><div class="pdf-sheet" style="padding:14px 16px;">' +
          '<div style="text-align:center;border-bottom:2px solid #1E3A5F;padding-bottom:6px;margin-bottom:8px;">' +
            '<div style="font-size:14px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
            '<div style="font-size:9px;color:#475569;">UDISE: ' + esc(sc.udise_code || '—') + ' &bull; ' + (gu ? 'કુલ વિદ્યાર્થી: ' : 'Total: ') + matched.length + '</div>' +
            '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(title) + '</div>' +
          '</div>' +
          '<table class="pdf-table"><thead><tr style="background:#EEF4FA;"><th><div class="pdf-cell" style="font-size:8.5px;">#</div></th>' +
            activeCols.map(function (c) { return '<th><div class="pdf-cell" style="font-size:8.5px;">' + esc(gu ? c.gu : c.en) + '</div></th>'; }).join('') +
          '</tr></thead><tbody>' + rows + '</tbody></table>' +
        '</div></div>'
      });
    }
    await global.SS_PDF.renderPagesToPdf(pages, 'Custom_Student_Report_' + (sc.academic_year || 'AY') + '.pdf', { orientation: isLand ? 'landscape' : 'portrait' });
  }

  function exportCustomReportExcel(st, gu) {
    if (!global.XLSX) { global.SS_UI.showToast('XLSX unavailable', 'error'); return; }
    const matched = getFilteredCustomStudents(st);
    const activeCols = STUDENT_COLUMNS.filter(function (c) { return cpSelectedCols.includes(c.id); });
    if (!matched.length || !activeCols.length) { global.SS_UI.showToast(gu ? 'ડેટા ઉપલબ્ધ નથી.' : 'No data to export.', 'error'); return; }
    const rows = matched.map(function (s, idx) {
      const obj = { '#': idx + 1 };
      activeCols.forEach(function (c) { obj[gu ? c.gu : c.en] = c.val(s, gu); });
      return obj;
    });
    const wb = global.XLSX.utils.book_new();
    global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(rows), 'Custom_Report');
    global.XLSX.writeFile(wb, 'Custom_Student_Report_' + new Date().toISOString().slice(0, 10) + '.xlsx');
  }

  function exportUdiseExcel(st) {
    if (!global.XLSX) { global.SS_UI.showToast('XLSX unavailable', 'error'); return; }
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; });
    const stds = Array.from(new Set(activeStudents.map(function (s) { return String(s.standard || ''); }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); });
    const summaryRows = stds.map(function (sd) {
      const grp = activeStudents.filter(function (s) { return String(s.standard) === sd; });
      const row = { Standard: sd };
      ['GEN', 'SC', 'ST', 'OBC'].forEach(function (ct) {
        row[ct + '_Boy(1)'] = grp.filter(function (s) { return (s.category || 'GEN') === ct && s.gender !== 'Girl'; }).length;
        row[ct + '_Girl(2)'] = grp.filter(function (s) { return (s.category || 'GEN') === ct && s.gender === 'Girl'; }).length;
      });
      row.Total_Boys = grp.filter(function (s) { return s.gender !== 'Girl'; }).length;
      row.Total_Girls = grp.filter(function (s) { return s.gender === 'Girl'; }).length;
      row.Total = grp.length;
      return row;
    });

    const codedStus = activeStudents.map(function (s, idx) {
      return {
        Sr: idx + 1,
        GR_No: s.gr_no || '',
        Standard: s.standard || '',
        Division: s.division || 'A',
        Student_Name_EN: s.full_name_en || s.full_name_gu || '',
        Gender_Code_1B_2G: udiseGenderCode(s.gender),
        Category_Code_1G_2SC_3ST_4OBC: udiseCatCode(s.category),
        DOB: s.dob ? String(s.dob).slice(0, 10) : '',
        PEN_ID: s.pen_id || '',
        APAAR_ID: s.apaar_id || '',
        Child_UID: s.child_uid || '',
        Father_Name: s.father_name || '',
        Mother_Name: s.mother_full_name || '',
        Mobile: s.contact_no || s.mother_mobile || ''
      };
    });

    const staffRows = (st.staff || []).filter(function (t) { return t.is_active !== false; }).map(function (t, idx) {
      return {
        Sr: idx + 1,
        Name: t.name_en || t.name_gu || '',
        Designation: t.designation_en || t.designation_gu || '',
        Gender_Code: udiseGenderCode(t.gender),
        Category_Code: udiseCatCode(t.social_category),
        Appointment_Nature: t.appointment_nature || 'Regular',
        HRPN_No: t.hrpn_no || '',
        CTS_Code: t.cts_teacher_code || '',
        Mobile: t.mobile || ''
      };
    });

    const wb = global.XLSX.utils.book_new();
    global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(summaryRows.length ? summaryRows : [{ Info: 'No active students' }]), 'UDISE_Enrolment');
    global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(codedStus.length ? codedStus : [{ Info: 'No active students' }]), 'UDISE_Students_Coded');
    global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(staffRows.length ? staffRows : [{ Info: 'No active staff' }]), 'UDISE_Staff');
    global.XLSX.writeFile(wb, 'UDISE_Plus_Summary_' + ((st.school && st.school.udise_code) || 'School') + '.xlsx');
  }

  async function exportUdisePdf(st, gu) {
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; });
    const stds = Array.from(new Set(activeStudents.map(function (s) { return String(s.standard || ''); }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); });
    const sc = st.school || {};
    const sName = pickBi(sc.school_name_en, sc.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
    const title = gu ? 'UDISE+ સારાંશ પત્રક (ધોરણ × જાતિ × લિંગ)' : 'UDISE+ SCHOOL ENROLMENT SUMMARY';
    const rows = stds.map(function (sd) {
      const grp = activeStudents.filter(function (s) { return String(s.standard) === sd; });
      const b = grp.filter(function (s) { return s.gender !== 'Girl'; }).length;
      const g = grp.filter(function (s) { return s.gender === 'Girl'; }).length;
      const cc = ['GEN', 'SC', 'ST', 'OBC'].map(function (ct) {
        const cB = grp.filter(function (s) { return (s.category || 'GEN') === ct && s.gender !== 'Girl'; }).length;
        const cG = grp.filter(function (s) { return (s.category || 'GEN') === ct && s.gender === 'Girl'; }).length;
        return '<td><div class="pdf-cell">' + cB + ' / ' + cG + '</div></td>';
      }).join('');
      return '<tr><td><div class="pdf-cell"><strong>' + (gu ? 'ધોરણ ' : 'Std ') + esc(sd) + '</strong></div></td>' + cc + '<td><div class="pdf-cell"><strong>' + b + ' / ' + g + '</strong></div></td><td><div class="pdf-cell"><strong>' + grp.length + '</strong></div></td></tr>';
    }).join('');
    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 20px;">' +
      '<div style="text-align:center;border-bottom:2px solid #1E3A5F;padding-bottom:8px;margin-bottom:12px;">' +
        '<div style="font-size:15px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
        '<div style="font-size:10px;color:#334155;">UDISE: ' + esc(sc.udise_code || '—') + ' &bull; AY: ' + esc(sc.academic_year || '2026-27') + ' &bull; ' + (gu ? 'કુલ વિદ્યાર્થી: ' : 'Total: ') + activeStudents.length + ' &bull; CWSN: ' + (st.gr_divyang || []).length + '</div>' +
        '<div style="margin-top:5px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.5px;font-weight:700;">' + esc(title) + '</div>' +
      '</div>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;"><th><div class="pdf-cell">' + (gu ? 'ધોરણ' : 'Std') + '</div></th><th><div class="pdf-cell">1-GEN (1/2)</div></th><th><div class="pdf-cell">2-SC (1/2)</div></th><th><div class="pdf-cell">3-ST (1/2)</div></th><th><div class="pdf-cell">4-OBC (1/2)</div></th><th><div class="pdf-cell">1-B / 2-G</div></th><th><div class="pdf-cell">' + (gu ? 'કુલ' : 'Total') + '</div></th></tr></thead><tbody>' + (rows || '<tr><td colspan="7"><div class="pdf-cell">—</div></td></tr>') + '</tbody></table>' +
    '</div></div>';
    await global.SS_PDF.renderPagesToPdf([{ label: title, html: html }], 'UDISE_Summary_' + (sc.udise_code || 'School') + '.pdf', { orientation: 'portrait' });
  }

  async function exportInterventionPdf(st, gu) {
    const data = computeInterventionData(st, intClassId);
    if (!data) return;
    const sc = st.school || {};
    const sName = pickBi(sc.school_name_en, sc.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
    const cLbl = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(data.cls, gu) : ('Std ' + data.cls.standard);
    const title = gu ? ('વિદ્યાર્થી ઉપચાર અને પ્રગતિ પત્રક — ' + cLbl) : ('ACADEMIC INTERVENTION PLAN — ' + cLbl);
    const focusRows = data.rows.filter(function (r) { return r.band === 'dual' || r.band === 'academic' || r.band === 'attendance'; });
    const useRows = focusRows.length ? focusRows : data.rows;
    const tRows = useRows.map(function (r, idx) {
      const s = r.student;
      const fmtP = function (v) { return v !== null ? (v.toFixed(0) + '%') : '—'; };
      return '<tr>' +
        '<td><div class="pdf-cell">' + (idx + 1) + '</div></td>' +
        '<td><div class="pdf-cell pdf-cell-left"><strong>' + esc(gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + '</strong> (GR ' + esc(s.gr_no || '—') + ')</div></td>' +
        '<td><div class="pdf-cell">' + (r.attPct !== null ? (r.attPct.toFixed(1) + '%') : '—') + '</div></td>' +
        '<td><div class="pdf-cell">' + fmtP(r.t1) + ' → ' + fmtP(r.t2) + ' → ' + fmtP(r.ann) + '</div></td>' +
        '<td><div class="pdf-cell">' + (r.omrAvg !== null ? (r.omrAvg + '%') : '—') + '</div></td>' +
        '<td><div class="pdf-cell">' + esc(r.band.toUpperCase()) + '</div></td>' +
        '<td><div class="pdf-cell"></div></td>' +
      '</tr>';
    }).join('');
    const html = '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
      '<div style="text-align:center;border-bottom:2px solid #1E3A5F;padding-bottom:6px;margin-bottom:10px;">' +
        '<div style="font-size:14.5px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
        '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(title) + '</div>' +
      '</div>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:5%;"><div class="pdf-cell">#</div></th>' +
        '<th style="width:26%;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'વિદ્યાર્થીનું નામ' : 'Student') + '</div></th>' +
        '<th style="width:10%;"><div class="pdf-cell">' + (gu ? 'હાજરી %' : 'Att %') + '</div></th>' +
        '<th style="width:18%;"><div class="pdf-cell">T1 → T2 → Ann</div></th>' +
        '<th style="width:10%;"><div class="pdf-cell">OMR %</div></th>' +
        '<th style="width:13%;"><div class="pdf-cell">' + (gu ? 'શ્રેણી' : 'Priority') + '</div></th>' +
        '<th style="width:18%;"><div class="pdf-cell">' + (gu ? 'ઉપચાર કાર્ય યોજના' : 'Remedial Action') + '</div></th>' +
      '</tr></thead><tbody>' + (tRows || '<tr><td colspan="7"><div class="pdf-cell">—</div></td></tr>') + '</tbody></table>' +
    '</div></div>';
    await global.SS_PDF.renderPagesToPdf([{ label: title, html: html }], global.SS_PDF.cleanFilename('Intervention_Plan_' + cLbl) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- BIND EVENTS INSIDE REPORTS ---------- */
  function bindSmartReportsEvents(container, st, gu, rerenderFn) {
    container.querySelectorAll('[data-an-sub]').forEach(function (b) {
      b.addEventListener('click', function () { subPanel = b.getAttribute('data-an-sub'); rerenderFn(); });
    });

    const bindSel = function (id, setter) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', function () { setter(el.value); rerenderFn(); });
    };
    bindSel('an-cp-cls',  function (v) { cpClassId = v; });
    bindSel('an-cp-cat',  function (v) { cpCat = v; });
    bindSel('an-cp-gen',  function (v) { cpGender = v; });
    bindSel('an-cp-stat', function (v) { cpStatus = v; });
    bindSel('an-md-cls',  function (v) { mdClassId = v; });
    bindSel('an-int-cls', function (v) { intClassId = v; });

    container.querySelectorAll('.an-cp-col').forEach(function (chk) {
      chk.addEventListener('change', function () {
        cpSelectedCols = Array.from(container.querySelectorAll('.an-cp-col:checked')).map(function (c) { return c.value; });
        rerenderFn();
      });
    });

    container.querySelectorAll('[data-an-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        const pr = COL_PRESETS.find(function (p) { return p.id === b.getAttribute('data-an-preset'); });
        if (pr) { cpSelectedCols = pr.cols.slice(); rerenderFn(); }
      });
    });

    container.querySelectorAll('[data-an-iflt]').forEach(function (b) {
      b.addEventListener('click', function () { intFilter = b.getAttribute('data-an-iflt'); rerenderFn(); });
    });

    container.querySelectorAll('[data-an-edit-stu]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sid = b.getAttribute('data-an-edit-stu');
        if (global.SS_MOD_GR && global.SS_MOD_GR.queueEditStudent) global.SS_MOD_GR.queueEditStudent(sid, 'reports');
        if (global.SS_UI) global.SS_UI.navigateTo('gr', true);
      });
    });

    const bCpPdf = document.getElementById('btn-an-custom-pdf');
    if (bCpPdf) bCpPdf.addEventListener('click', function () { exportCustomReportPdf(st, gu); });
    const bCpXl = document.getElementById('btn-an-custom-xl');
    if (bCpXl) bCpXl.addEventListener('click', function () { exportCustomReportExcel(st, gu); });
    const bUdPdf = document.getElementById('btn-an-udise-pdf');
    if (bUdPdf) bUdPdf.addEventListener('click', function () { exportUdisePdf(st, gu); });
    const bUdXl = document.getElementById('btn-an-udise-xl');
    if (bUdXl) bUdXl.addEventListener('click', function () { exportUdiseExcel(st); });
    const bMdXl = document.getElementById('btn-an-md-xl');
    if (bMdXl) bMdXl.addEventListener('click', function () {
      if (!global.XLSX) return;
      const sum = getClassMissingSummary(st, mdClassId === 'all' ? '' : mdClassId, gu);
      const rows = sum.items.map(function (it, idx) {
        return {
          '#': idx + 1,
          GR_No: it.student.gr_no || '',
          Name: gu ? (it.student.full_name_gu || it.student.full_name_en) : (it.student.full_name_en || it.student.full_name_gu),
          Std: (it.student.standard || '') + (it.student.division ? ('-' + it.student.division) : ''),
          Missing_Fields: it.missing.join(', ')
        };
      });
      const wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(rows.length ? rows : [{ Status: 'All Complete' }]), 'Missing_Docs');
      global.XLSX.writeFile(wb, 'Missing_Documents_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    });
    const bIntPdf = document.getElementById('btn-an-int-pdf');
    if (bIntPdf) bIntPdf.addEventListener('click', function () { exportInterventionPdf(st, gu); });
  }

  /* ---------- MODAL FOR CLASS MANAGEMENT MISSING DOCS QUICK DRAWER ---------- */
  function openClassMissingDocsModal(st, classId, classLabelTxt) {
    const gu = isGu();
    const sum = getClassMissingSummary(st, classId, gu);
    const body = sum.items.length
      ? ('<div class="stack-sm">' +
          '<div class="field-hint">' + (gu ? ('કુલ ' + sum.totalActive + ' માંથી ' + sum.incompleteCount + ' વિદ્યાર્થીની વિગત ખૂટે છે — સીધું GR સુધારવા ✏️ દબાવો.') : (sum.incompleteCount + ' of ' + sum.totalActive + ' students have missing GR details.')) + '</div>' +
          '<div class="table-wrap" style="max-height:320px;overflow-y:auto;"><table class="data-table"><thead><tr><th>GR</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th>' + (gu ? 'ખૂટતી વિગત' : 'Missing') + '</th><th></th></tr></thead><tbody>' +
            sum.items.map(function (it) {
              const s = it.student;
              return '<tr><td><strong>' + esc(s.gr_no || '—') + '</strong></td><td><strong>' + esc(gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + '</strong></td>' +
                '<td>' + it.missing.map(function (m) { return '<span class="badge badge-danger" style="font-size:10px;margin:1px;">' + esc(m) + '</span>'; }).join('') + '</td>' +
                '<td><button type="button" class="btn btn-primary btn-sm an-md-jump" data-sid="' + esc(s.id) + '">✏️</button></td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>')
      : '<div class="tt-banner tt-banner-ok">✅ ' + (gu ? 'આ વર્ગના તમામ વિદ્યાર્થીઓની મુખ્ય વિગતો પૂર્ણ છે!' : 'All students in this class have complete core documents!') + '</div>';

    global.SS_UI.openModal('📂 ' + (gu ? 'ખૂટતા ડોક્યુમેન્ટ — ' : 'Missing Docs — ') + classLabelTxt, body,
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'બંધ કરો' : 'Close') + '</button>');

    document.querySelectorAll('.an-md-jump').forEach(function (b) {
      b.addEventListener('click', function () {
        const sid = b.getAttribute('data-sid');
        global.SS_UI.closeModal();
        if (global.SS_MOD_GR && global.SS_MOD_GR.queueEditStudent) global.SS_MOD_GR.queueEditStudent(sid, 'class_mgmt');
        if (global.SS_UI) global.SS_UI.navigateTo('gr', true);
      });
    });
  }

  global.SS_ANALYTICS = {
    getStudentMissingDocs: getStudentMissingDocs,
    getClassMissingSummary: getClassMissingSummary,
    openClassMissingDocsModal: openClassMissingDocsModal,
    renderSmartReportsTab: renderSmartReportsTab,
    bindSmartReportsEvents: bindSmartReportsEvents
  };
})(window);

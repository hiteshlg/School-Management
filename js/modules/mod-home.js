/* ==========================================================================
   MODULE 1: HOME OVERVIEW DASHBOARD + INSTANT GLOBAL QUICK SEARCH (v2.7.2)
   Searches across Students (GR/PEN/APAAR/Mobile/Name), Staff, SMC Members,
   Bills, Circulars, Notices, Dead Stock & School Tours — 100% Offline.
   ========================================================================== */
(function (global) {
  'use strict';

  let gsQuery = '';
  let gsScope = 'all'; // 'all' | 'students' | 'staff' | 'smc' | 'office'
  let tickerExpanded = false;
  let tickerPaused = false;
  let sessionRandomQaOrder = null;

  function ensureUnifiedTileStyles() {
    if (document.getElementById('ss-unified-tiles-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-unified-tiles-css';
    style.textContent =
      '.ss-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
      '.ss-ws-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#FFFFFF;margin:0;line-height:1.25;min-width:0;}' +
      '.ss-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
      '.ss-ws-select{height:36px;border-radius:10px;border:none;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;min-width:140px;max-width:250px;cursor:pointer;}' +
      '.ss-sec-bar{display:flex;align-items:center;gap:10px;padding:9px 13px;border-radius:14px;background:#FFFFFF;border:1.5px solid #CBD5E1;box-shadow:0 2px 8px rgba(15,23,42,0.05);}' +
      '.ss-sec-select{height:38px;border-radius:10px;border:1.5px solid #0F766E;font-size:13.5px;font-weight:700;padding:0 12px;background:#F0FDFA;color:#1E3A5F;flex:1;min-width:0;cursor:pointer;}' +
      '.ss-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;}' +
      '.ss-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:22px 14px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:11px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:178px;width:100%;}' +
      '.ss-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.ss-hub-tile:active{transform:translateY(0);}' +
      '.ss-hub-circle{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:27px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
      '.ss-hub-name{font-size:14.2px;font-weight:700;color:#1E3A5F;line-height:1.32;}' +
      '.ss-hub-pill{font-size:11.8px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;font-variant-numeric:tabular-nums;}' +
      '.ss-hub-pill.is-warn{color:#92400E;background:#FFFBEB;border-color:#FDE68A;}' +
      '.ss-hub-pill.is-danger{color:#B91C1C;background:#FEF2F2;border-color:#FECACA;}' +
      '@media (max-width:640px){.ss-ws-bar{padding:10px 12px;gap:8px;}.ss-ws-title.hide-mob{display:none;}.ss-ws-controls.full-mob{width:100%;}.ss-ws-controls.full-mob .ss-ws-select{flex:1;min-width:0;max-width:none;}.ss-sec-bar{padding:8px 10px;gap:8px;}}' +
      '@media (max-width:540px){.ss-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.ss-hub-tile{padding:16px 10px 14px;min-height:158px;gap:8px;}.ss-hub-circle{width:54px;height:54px;font-size:23px;}.ss-hub-name{font-size:13px;}.ss-hub-pill{font-size:11px;padding:2.5px 9px;}}';
    document.head.appendChild(style);
  }

  function ensureGlobalSearchStyles() {
    if (document.getElementById('ss-global-search-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-global-search-css';
    style.textContent =
      '.gs-card{background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:16px;padding:10px 12px;box-shadow:0 3px 12px rgba(30,58,95,0.06);transition:border-color 0.15s ease,box-shadow 0.15s ease;}' +
      '.gs-card:focus-within{border-color:#0F766E;box-shadow:0 4px 16px rgba(15,118,110,0.12);}' +
      '.gs-input-row{display:flex;align-items:center;gap:8px;}' +
      '.gs-icon{font-size:18px;flex-shrink:0;line-height:1;}' +
      '.gs-input{flex:1;min-width:0;border:none;outline:none;background:transparent;font-family:inherit;font-size:14px;font-weight:600;color:#0F172A;height:36px;}' +
      '.gs-input::placeholder{color:#64748B;font-weight:500;}' +
      '.gs-clear-btn{appearance:none;border:none;background:#F1F5F9;color:#475569;width:28px;height:28px;border-radius:50%;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.gs-clear-btn:hover{background:#E2E8F0;color:#0F172A;}' +
      '.gs-results-wrap{margin-top:10px;padding-top:10px;border-top:1px dashed #CBD5E1;}' +
      '.gs-item{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid #E2E8F0;border-radius:12px;background:#F8FAFC;}' +
      '.gs-item-main{flex:1;min-width:190px;}' +
      '.gs-item-title{font-size:13.8px;font-weight:700;color:#1E3A5F;line-height:1.3;}' +
      '.gs-item-meta{font-size:11.8px;color:#475569;margin-top:2px;line-height:1.4;}' +
      '.gs-item-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}';
    document.head.appendChild(style);
  }

  function ensureHomeActionStyles() {
    if (document.getElementById('ss-home-ticker-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-home-ticker-css';
    style.textContent =
      '.pw-card{background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:16px;overflow:hidden;box-shadow:0 3px 12px rgba(30,58,95,0.06);}' +
      '.pw-card.has-urgent{border-color:#FCA5A5;}' +
      '.pw-card.all-clear{border-color:#86EFAC;background:linear-gradient(135deg,#F0FDF4 0%,#ECFDF5 100%);}' +
      '.pw-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;flex-wrap:wrap;}' +
      '.pw-label{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;flex-shrink:0;}' +
      '.pw-label-urgent{background:#FEF2F2;color:#B91C1C;border:1px solid #FECACA;}' +
      '.pw-label-warn{background:#FFFBEB;color:#92400E;border:1px solid #FDE68A;}' +
      '.pw-label-ok{background:#DCFCE7;color:#166534;border:1px solid #86EFAC;}' +
      '.pw-marquee-wrap{flex:1;min-width:180px;overflow:hidden;position:relative;mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%);-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%);}' +
      '.pw-marquee-track{display:inline-flex;align-items:center;gap:10px;white-space:nowrap;animation:ss-pw-scroll 34s linear infinite;will-change:transform;}' +
      '.pw-marquee-wrap:hover .pw-marquee-track,.pw-marquee-track.is-paused{animation-play-state:paused;}' +
      '@keyframes ss-pw-scroll{0%{transform:translateX(0);}100%{transform:translateX(-50%);}}' +
      '.pw-pill{appearance:none;display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;font-size:12.2px;font-weight:700;cursor:pointer;font-family:inherit;border:1px solid #CBD5E1;background:#F8FAFC;color:#1E3A5F;transition:transform 0.12s ease;}' +
      '.pw-pill:hover{transform:translateY(-1px);}' +
      '.pw-pill.sev-urgent{background:#FEF2F2;color:#991B1B;border-color:#FECACA;}' +
      '.pw-pill.sev-warn{background:#FFFBEB;color:#92400E;border-color:#FDE68A;}' +
      '.pw-pill.sev-info{background:#F0FDFA;color:#0F766E;border-color:#99F6E4;}' +
      '.pw-tools{display:flex;align-items:center;gap:6px;flex-shrink:0;margin-left:auto;}' +
      '.pw-exp-list{border-top:1px dashed #CBD5E1;padding:10px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;background:#F8FAFC;}' +
      '.pw-exp-item{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:12px;border:1px solid #E2E8F0;background:#FFFFFF;text-align:left;cursor:pointer;font-family:inherit;width:100%;}' +
      '.pw-exp-item.sev-urgent{border-left:4px solid #DC2626;}' +
      '.pw-exp-item.sev-warn{border-left:4px solid #D97706;}' +
      '.pw-exp-item.sev-info{border-left:4px solid #0F766E;}' +
      '.bday-strip{background:linear-gradient(135deg,#FFFBEB 0%,#FEF3C7 50%,#FFEDD5 100%);border:1.5px solid #F59E0B;border-radius:16px;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;box-shadow:0 4px 14px rgba(245,158,11,0.14);}' +
      '.bday-strip-chips{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;min-width:200px;}' +
      '.bday-person-chip{display:inline-flex;align-items:center;gap:6px;background:#FFFFFF;border:1px solid #FCD34D;border-radius:999px;padding:4px 8px 4px 11px;font-size:12.5px;font-weight:700;color:#78350F;}';
    document.head.appendChild(style);
  }

  function todayIsoLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDaysIso(iso, delta) {
    const p = String(iso || todayIsoLocal()).split('-');
    const dt = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10) + delta);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  function isSchoolHoliday(st, iso) {
    const p = String(iso || '').split('-');
    if (p.length !== 3) return false;
    const dt = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    const hol = (st.att_holidays || []).find(function (h) {
      return String(h.holiday_date || '').slice(0, 10) === iso;
    });
    if (hol) {
      if (hol.is_working_day || hol.holiday_type === 'WORKING_DAY') return false;
      return true;
    }
    return dt.getDay() === 0;
  }

  function collectPendingWorkItems(st, refIso, isGu) {
    const items = [];
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; });
    const activeStaff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const classes = st.classes || [];
    const holiday = isSchoolHoliday(st, refIso);

    if (!holiday) {
      const unmarkedClasses = classes.filter(function (c) {
        const hasStu = activeStudents.some(function (s) {
          return s.class_id === c.id || (String(s.standard) === String(c.standard) && String(s.division || 'A') === String(c.division || 'A'));
        });
        if (!hasStu) return false;
        const marked = (st.att_student_daily || []).some(function (a) {
          return a.class_id === c.id && String(a.att_date || '').slice(0, 10) === refIso;
        });
        return !marked;
      });
      if (unmarkedClasses.length > 0) {
        const preview = unmarkedClasses.slice(0, 2).map(function (c) {
          return (isGu ? 'ધો.' : 'Std ') + c.standard + (c.division ? ('-' + c.division) : '');
        }).join(', ');
        items.push({
          sev: 'urgent', icon: '✅', nav: 'attendance',
          text: isGu
            ? ('વિદ્યાર્થી હાજરી બાકી (' + unmarkedClasses.length + ' વર્ગ: ' + preview + (unmarkedClasses.length > 2 ? '…' : '') + ')')
            : ('Student Attendance Unmarked (' + unmarkedClasses.length + ' class: ' + preview + (unmarkedClasses.length > 2 ? '…' : '') + ')')
        });
      }

      const staffAttRow = (st.att_staff_daily || []).find(function (a) {
        return String(a.att_date || '').slice(0, 10) === refIso;
      });
      if (activeStaff.length > 0 && !staffAttRow) {
        items.push({
          sev: 'urgent', icon: '👨‍🏫', nav: 'attendance',
          text: isGu ? 'સ્ટાફ હાજરી (મસ્ટર) નોંધવાની બાકી છે' : 'Staff Muster Not Marked Yet'
        });
      }

      const absentStaffIds = new Set();
      if (staffAttRow && staffAttRow.entries && typeof staffAttRow.entries === 'object') {
        Object.keys(staffAttRow.entries).forEach(function (sid) {
          const val = staffAttRow.entries[sid];
          const code = String(typeof val === 'object' && val ? (val.status || '') : (val || '')).toUpperCase();
          if (code && code !== 'P' && code !== 'PRESENT' && code !== 'LATE' && code !== 'HD') {
            absentStaffIds.add(sid);
          }
        });
      }
      (st.staff_leaves || []).forEach(function (lv) {
        const f = String(lv.from_date || '').slice(0, 10);
        const to = String(lv.to_date || lv.from_date || '').slice(0, 10);
        const stt = String(lv.status || '').toLowerCase();
        if (f && refIso >= f && refIso <= to && stt !== 'rejected' && stt !== 'cancelled' && lv.staff_id) {
          absentStaffIds.add(lv.staff_id);
        }
      });
      if (absentStaffIds.size > 0) {
        const hasProxy = (st.tt_proxies || []).some(function (p) {
          return String(p.proxy_date || '').slice(0, 10) === refIso;
        });
        if (!hasProxy) {
          items.push({
            sev: 'urgent', icon: '🔄', nav: 'staff',
            text: isGu
              ? (absentStaffIds.size + ' ગેરહાજર શિક્ષક માટે ઓટો-પ્રોક્સી ગોઠવવાનું બાકી')
              : ('Auto-Proxy Pending for ' + absentStaffIds.size + ' Absent Staff')
          });
        }
      }
    }

    const outStaff = (st.prn_movements || []).filter(function (m) {
      return String(m.move_date || '').slice(0, 10) === refIso && m.out_time && !m.in_time;
    });
    if (outStaff.length > 0) {
      items.push({
        sev: 'urgent', icon: '🚶', nav: 'principal',
        text: isGu
          ? (outStaff.length + ' સ્ટાફ સભ્ય મૂવમેન્ટ રજીસ્ટરમાં હજુ "OUT" છે')
          : (outStaff.length + ' Staff Still Marked "OUT" in Movement Register')
      });
    }

    const dueLimit = addDaysIso(refIso, 3);
    const overdueLetters = (st.prn_circulars || []).filter(function (c) {
      const stt = String(c.status || 'pending').toLowerCase();
      if (stt === 'completed' || stt === 'done' || stt === 'replied' || stt === 'closed') return false;
      const due = String(c.due_date || '').slice(0, 10);
      return Boolean(due && due <= refIso);
    });
    const soonLetters = (st.prn_circulars || []).filter(function (c) {
      const stt = String(c.status || 'pending').toLowerCase();
      if (stt === 'completed' || stt === 'done' || stt === 'replied' || stt === 'closed') return false;
      const due = String(c.due_date || '').slice(0, 10);
      return Boolean(due && due > refIso && due <= dueLimit);
    });
    if (overdueLetters.length > 0) {
      items.push({
        sev: 'urgent', icon: '📨', nav: 'principal',
        text: isGu
          ? (overdueLetters.length + ' આવક/જાવક પત્રની મુદત પૂર્ણ (જવાબ બાકી)')
          : (overdueLetters.length + ' Overdue Office Circular(s) Need Reply')
      });
    } else if (soonLetters.length > 0) {
      items.push({
        sev: 'warn', icon: '📨', nav: 'principal',
        text: isGu
          ? (soonLetters.length + ' પત્રની મુદત આગામી 3 દિવસમાં')
          : (soonLetters.length + ' Circular(s) Due Within 3 Days')
      });
    }

    const pendLogs = (st.prn_logs || []).filter(function (lg) {
      const stt = String(lg.status || '').toLowerCase();
      return stt === 'pending' || stt === 'open' || stt === 'follow_up';
    });
    if (pendLogs.length > 0) {
      items.push({
        sev: 'warn', icon: '📒', nav: 'principal',
        text: isGu
          ? (pendLogs.length + ' લોગબુક / નિરીક્ષણ નોંધ પર કાર્યવાહી બાકી')
          : (pendLogs.length + ' Pending Logbook / Inspection Follow-Up(s)')
      });
    }

    const pendRes = (st.smc_resolutions || []).filter(function (r) {
      const stt = String(r.status || 'pending').toLowerCase();
      return stt !== 'completed' && stt !== 'implemented' && stt !== 'done' && stt !== 'verified' && stt !== 'closed';
    });
    if (pendRes.length > 0) {
      items.push({
        sev: 'warn', icon: '🤝', nav: 'committees',
        text: isGu
          ? (pendRes.length + ' SMC ઠરાવનો અમલ બાકી')
          : (pendRes.length + ' SMC Resolution(s) Pending Implementation')
      });
    }

    const unpaidBills = (st.fin_bills || []).filter(function (b) {
      const stt = String(b.status || '').toUpperCase();
      if (stt === 'PAID' || stt === 'CANCELLED') return false;
      if (stt === 'PENDING' || stt === 'PARTIAL' || stt === 'UNPAID') return true;
      return (Number(b.amount_paise) || 0) > (Number(b.paid_paise) || 0);
    });
    if (unpaidBills.length > 0) {
      items.push({
        sev: 'warn', icon: '🧾', nav: 'finance',
        text: isGu
          ? (unpaidBills.length + ' બિલની ચુકવણી બાકી')
          : (unpaidBills.length + ' Unpaid / Pending Bill(s)')
      });
    }

    const tourLim = addDaysIso(refIso, 15);
    const soonTours = (st.school_tours || []).filter(function (tr) {
      const fd = String(tr.from_date || '').slice(0, 10);
      const stt = String(tr.status || '').toLowerCase();
      return Boolean(fd && fd >= refIso && fd <= tourLim && stt !== 'completed' && stt !== 'cancelled');
    });
    if (soonTours.length > 0) {
      items.push({
        sev: 'warn', icon: '🚌', nav: 'tour',
        text: isGu
          ? ('શાળા પ્રવાસ "' + (soonTours[0].tour_title || '') + '" આગામી 15 દિવસમાં (' + fmtDateShort(soonTours[0].from_date) + ')')
          : ('Upcoming Tour "' + (soonTours[0].tour_title || '') + '" on ' + fmtDateShort(soonTours[0].from_date))
      });
    }

    const drafts = (st.students || []).filter(function (s) { return s.status === 'draft'; });
    if (drafts.length > 0) {
      items.push({
        sev: 'info', icon: '🗂️', nav: 'gr',
        text: isGu
          ? (drafts.length + ' અપૂર્ણ GR વિદ્યાર્થી ડ્રાફ્ટ પૂર્ણ કરવાના બાકી')
          : (drafts.length + ' Incomplete GR Draft Profile(s)')
      });
    }

    return { items: items, isHoliday: holiday };
  }

  function buildPendingTickerHtml(st, isGu) {
    const { esc } = global.SS_I18N;
    const todayIso = todayIsoLocal();
    const res = collectPendingWorkItems(st, todayIso, isGu);
    const items = res.items;
    const urgentCnt = items.filter(function (x) { return x.sev === 'urgent'; }).length;

    if (items.length === 0) {
      return '<div class="pw-card all-clear">' +
        '<div class="pw-bar">' +
          '<span class="pw-label pw-label-ok">✅ ' +
            (res.isHoliday
              ? (isGu ? 'રજાનો દિવસ — આજે કોઈ બાકી કામ નથી' : 'Holiday Today — No Pending Work')
              : (isGu ? 'આજનું બધું કામ પૂર્ણ' : 'All Caught Up Today')) +
          '</span>' +
        '</div>' +
      '</div>';
    }

    const pillsHtml = items.map(function (it) {
      return '<button type="button" class="pw-pill sev-' + it.sev + '" data-nav="' + it.nav + '">' +
        '<span>' + it.icon + '</span><span>' + esc(it.text) + '</span>' +
      '</button>';
    }).join('');

    const expandedHtml = tickerExpanded
      ? ('<div class="pw-exp-list">' +
          items.map(function (it) {
            return '<button type="button" class="pw-exp-item sev-' + it.sev + '" data-nav="' + it.nav + '">' +
              '<span style="font-size:12.8px;font-weight:700;color:#1E3A5F;">' + it.icon + ' ' + esc(it.text) + '</span>' +
              '<span style="font-size:11.5px;font-weight:700;color:#0F766E;white-space:nowrap;">' + (isGu ? 'ખોલો →' : 'Open →') + '</span>' +
            '</button>';
          }).join('') +
        '</div>')
      : '';

    return '<div class="pw-card' + (urgentCnt > 0 ? ' has-urgent' : '') + '">' +
      '<div class="pw-bar">' +
        '<span class="pw-label ' + (urgentCnt > 0 ? 'pw-label-urgent' : 'pw-label-warn') + '">' +
          (urgentCnt > 0 ? '🔔 ' : '📌 ') +
          (isGu ? ('બાકી કામ: ' + items.length) : ('Pending: ' + items.length)) +
        '</span>' +
        '<div class="pw-marquee-wrap" id="home-pw-marquee" title="' + (isGu ? 'રોકવા માટે ટેપ કરો' : 'Tap/Hover to pause') + '">' +
          '<div class="pw-marquee-track' + (tickerPaused ? ' is-paused' : '') + '">' +
            pillsHtml + pillsHtml +
          '</div>' +
        '</div>' +
        '<div class="pw-tools">' +
          '<button type="button" id="home-pw-toggle" class="btn btn-soft btn-sm" style="height:30px;padding:0 9px;font-size:11.5px;">' +
            (tickerExpanded ? (isGu ? '▲ સંકેલો' : '▲ Hide') : (isGu ? '📋 બધા જુઓ' : '📋 All')) +
          '</button>' +
        '</div>' +
      '</div>' +
      expandedHtml +
    '</div>';
  }

  function buildHomeBirthdayStripHtml(st, bSum, isGu) {
    if (!bSum || !bSum.today || bSum.today.length === 0) return '';
    const { esc } = global.SS_I18N;
    const chips = bSum.today.map(function (p) {
      const waPh = cleanWaPhone(p.mobile);
      const waMsg = global.SS_MOD_WISH && global.SS_MOD_WISH.buildWhatsAppMessage
        ? encodeURIComponent(global.SS_MOD_WISH.buildWhatsAppMessage(p, st, true))
        : '';
      const waUrl = waPh ? ('https://wa.me/' + waPh + '?text=' + waMsg) : ('https://wa.me/?text=' + waMsg);
      return '<span class="bday-person-chip">' +
        '<span>' + (p.kind === 'staff' ? '👨‍🏫 ' : '🎂 ') + esc(p.name) + '</span>' +
        '<button type="button" class="btn btn-primary btn-sm" style="padding:2px 8px;font-size:11px;border-radius:999px;" data-home-bday-card="' + esc(p.id) + '" data-home-bday-kind="' + p.kind + '">🎨 ' + (isGu ? 'કાર્ડ' : 'Card') + '</button>' +
        '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm" style="padding:2px 8px;font-size:11px;border-radius:999px;">💬</a>' +
      '</span>';
    }).join('');

    return '<div class="bday-strip">' +
      '<div style="font-size:13.5px;font-weight:700;color:#92400E;white-space:nowrap;">🎉 ' +
        (isGu ? ('આજે ' + bSum.today.length + ' જન્મદિવસ!') : (bSum.today.length + ' Birthday' + (bSum.today.length > 1 ? 's' : '') + ' Today!')) +
      '</div>' +
      '<div class="bday-strip-chips">' + chips + '</div>' +
      '<button type="button" class="btn btn-outline btn-sm" data-nav="wish" style="background:#FFFFFF;border-color:#F59E0B;color:#92400E;">✨ ' + (isGu ? 'બધા જુઓ' : 'Open Studio') + '</button>' +
    '</div>';
  }

  function normSearchText(v) {
    const guDigits = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
    return String(v == null ? '' : v)
      .replace(/[૦-૯]/g, function (ch) { return String(guDigits.indexOf(ch)); })
      .toLowerCase()
      .trim();
  }

  function cleanWaPhone(raw) {
    const d = String(raw || '').replace(/\D/g, '');
    if (d.length === 10) return '91' + d;
    if (d.length === 12 && d.indexOf('91') === 0) return d;
    return '';
  }

  function fmtDateShort(iso) {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '—';
    const p = s.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function runGlobalSearch(st, rawQuery) {
    const q = normSearchText(rawQuery);
    if (!q) return { students: [], staff: [], smc: [], office: [] };
    const tokens = q.split(/\s+/).filter(Boolean);
    const matchesAll = function (hay) {
      const h = normSearchText(hay);
      for (let i = 0; i < tokens.length; i++) {
        if (h.indexOf(tokens[i]) === -1) return false;
      }
      return true;
    };

    // 1. Students (GR)
    const students = (st.students || []).filter(function (s) {
      return matchesAll([
        s.full_name_gu, s.full_name_en, s.id_card_name,
        s.gr_no, s.roll_no, s.standard, s.division,
        s.contact_no, s.mother_mobile,
        s.pen_id, s.apaar_id, s.child_uid,
        s.father_name, s.mother_full_name, s.village, s.address
      ].join(' '));
    }).sort(function (a, b) {
      // Exact GR number match floats to top
      const aExact = normSearchText(a.gr_no) === q ? 0 : 1;
      const bExact = normSearchText(b.gr_no) === q ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (b.status === 'active' && a.status !== 'active') return 1;
      return (parseInt(a.gr_no, 10) || 99999) - (parseInt(b.gr_no, 10) || 99999);
    });

    // 2. Staff
    const staff = (st.staff || []).filter(function (t) {
      return matchesAll([
        t.name_gu, t.name_en, t.designation_gu, t.designation_en,
        t.mobile, t.email, t.employee_code, t.main_subject, t.staff_category
      ].join(' '));
    });

    // 3. SMC Members
    const smc = (st.smc_members || []).filter(function (m) {
      return matchesAll([
        m.member_name, m.designation_gu, m.designation_en,
        m.role_key, m.mobile, m.occupation, m.village
      ].join(' '));
    });

    // 4. Office: Tours, Circulars, Notices, Bills, Donors, Dead Stock
    const office = [];
    (st.school_tours || []).forEach(function (tr) {
      const venues = tr.tour_data && Array.isArray(tr.tour_data.venues) ? tr.tour_data.venues.join(' ') : '';
      if (matchesAll([tr.tour_title, tr.district, tr.from_date, venues].join(' '))) {
        office.push({
          kind: 'tour', icon: '🚌', nav: 'tour',
          title: tr.tour_title || 'Tour',
          meta: [tr.from_date ? fmtDateShort(tr.from_date) : '', tr.district || '', tr.status || ''].filter(Boolean).join(' • ')
        });
      }
    });
    (st.prn_notices || []).forEach(function (n) {
      if (matchesAll([n.notice_no, n.subject, n.target_label, n.body_text].join(' '))) {
        office.push({
          kind: 'notice', icon: '📢', nav: 'principal',
          title: (n.notice_no ? (n.notice_no + ' — ') : '') + (n.subject || ''),
          meta: [fmtDateShort(n.notice_date), n.target_label || ''].filter(Boolean).join(' • ')
        });
      }
    });
    (st.prn_circulars || []).forEach(function (c) {
      if (matchesAll([c.ref_no, c.subject, c.party_office, c.direction].join(' '))) {
        office.push({
          kind: 'circular', icon: '📨', nav: 'principal',
          title: (c.ref_no ? (c.ref_no + ' — ') : '') + (c.subject || ''),
          meta: [c.direction || '', fmtDateShort(c.letter_date), c.party_office || ''].filter(Boolean).join(' • ')
        });
      }
    });
    (st.fin_bills || []).forEach(function (b) {
      if (matchesAll([b.bill_no, b.file_no, b.vendor, b.items_summary, b.smc_res_no].join(' '))) {
        const rs = global.SS_FIN_CALC ? global.SS_FIN_CALC.fmtRs(b.amount_paise) : ('₹' + Math.round((Number(b.amount_paise) || 0) / 100));
        office.push({
          kind: 'bill', icon: '🧾', nav: 'finance',
          title: (b.bill_no || 'Bill') + ' — ' + (b.vendor || ''),
          meta: [fmtDateShort(b.bill_date), rs, b.items_summary || ''].filter(Boolean).join(' • ')
        });
      }
    });
    (st.fin_donors || []).forEach(function (d) {
      if (matchesAll([d.receipt_no, d.donor_name, d.village_org, d.item_desc, d.occasion].join(' '))) {
        const rs = global.SS_FIN_CALC ? global.SS_FIN_CALC.fmtRs(d.amount_paise) : '';
        office.push({
          kind: 'donor', icon: '🎁', nav: 'finance',
          title: (d.donor_name || '') + (d.receipt_no ? (' (' + d.receipt_no + ')') : ''),
          meta: [fmtDateShort(d.donor_date), rs, d.item_desc || d.village_org || ''].filter(Boolean).join(' • ')
        });
      }
    });
    (st.fin_assets || []).forEach(function (a) {
      if (matchesAll([a.asset_code, a.register_page, a.item_name, a.room_location, a.specs].join(' '))) {
        office.push({
          kind: 'asset', icon: '🪑', nav: 'finance',
          title: (a.asset_code ? (a.asset_code + ' — ') : '') + (a.item_name || ''),
          meta: [a.room_location || '', 'Qty ' + (a.qty || 1), a.condition || ''].filter(Boolean).join(' • ')
        });
      }
    });

    return { students: students, staff: staff, smc: smc, office: office };
  }

  function renderGlobalSearchResultsHtml(st, isGu) {
    const { esc, pickBi } = global.SS_I18N;
    if (!gsQuery.trim()) return '';

    const res = runGlobalSearch(st, gsQuery);
    const totalAll = res.students.length + res.staff.length + res.smc.length + res.office.length;

    const scopes = [
      { id: 'all',      label: (isGu ? 'બધા' : 'All') + ' (' + totalAll + ')' },
      { id: 'students', label: '👨‍🎓 ' + (isGu ? 'વિદ્યાર્થી' : 'Students') + ' (' + res.students.length + ')' },
      { id: 'staff',    label: '👨‍🏫 ' + (isGu ? 'સ્ટાફ' : 'Staff') + ' (' + res.staff.length + ')' },
      { id: 'smc',      label: '🤝 SMC (' + res.smc.length + ')' },
      { id: 'office',   label: '🗂️ ' + (isGu ? 'બિલ / પત્ર / પ્રવાસ' : 'Bills / Office / Tours') + ' (' + res.office.length + ')' }
    ];

    const scopeBar = '<div class="btn-row" style="margin-bottom:10px;">' +
      scopes.map(function (sc) {
        return '<button type="button" class="filter-chip' + (gsScope === sc.id ? ' active' : '') + '" data-gs-scope="' + sc.id + '">' + esc(sc.label) + '</button>';
      }).join('') +
    '</div>';

    if (totalAll === 0) {
      return '<div class="gs-results-wrap">' + scopeBar +
        '<div style="text-align:center;padding:16px 8px;color:var(--text-muted);font-size:13px;">🔍 ' +
          (isGu ? ('"' + esc(gsQuery.trim()) + '" માટે કોઈ રેકોર્ડ મળ્યો નથી.') : ('No matching records found for "' + esc(gsQuery.trim()) + '".')) +
        '</div></div>';
    }

    const cards = [];
    const LIMIT = 20;

    if (gsScope === 'all' || gsScope === 'students') {
      res.students.forEach(function (s) {
        if (cards.length >= LIMIT) return;
        const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        const mob = s.contact_no || s.mother_mobile || '';
        const waPh = cleanWaPhone(mob);
        const stBadge = s.status === 'lc_issued'
          ? '<span class="badge badge-danger">LC</span>'
          : s.status === 'passed_out'
            ? '<span class="badge badge-navy">Pass-Out</span>'
            : s.status === 'draft'
              ? '<span class="badge badge-warn">Draft</span>'
              : '<span class="badge badge-success">' + (isGu ? 'ચાલુ' : 'Active') + '</span>';

        const metaParts = [
          'GR ' + (s.gr_no || '—'),
          (isGu ? 'ધો. ' : 'Std ') + (s.standard || '—') + (s.division ? ('-' + s.division) : ''),
          s.roll_no ? ('#' + s.roll_no) : '',
          mob ? ('📞 ' + mob) : '',
          s.pen_id ? ('PEN: ' + s.pen_id) : '',
          s.apaar_id ? ('APAAR: ' + s.apaar_id) : ''
        ].filter(Boolean).join(' • ');

        cards.push(
          '<div class="gs-item">' +
            '<div class="gs-item-main">' +
              '<div class="gs-item-title">👨‍🎓 ' + esc(nm) + ' ' + stBadge + '</div>' +
              '<div class="gs-item-meta">' + esc(metaParts) + '</div>' +
            '</div>' +
            '<div class="gs-item-actions">' +
              '<button type="button" class="btn btn-soft btn-sm" data-gs-stu-view="' + esc(s.id) + '" title="' + (isGu ? 'ઝડપી માહિતી' : 'Quick View') + '">👁️</button>' +
              (mob ? '<a href="tel:' + esc(mob) + '" class="btn btn-outline btn-sm" title="Call">📞</a>' : '') +
              (waPh ? '<a href="https://wa.me/' + waPh + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="WhatsApp">💬</a>' : '') +
              '<button type="button" class="btn btn-primary btn-sm" data-gs-stu-edit="' + esc(s.id) + '">✏️ ' + (isGu ? 'GR' : 'Edit') + '</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-gs-stu-rep="' + esc(s.id) + '">📄</button>' +
            '</div>' +
          '</div>'
        );
      });
    }

    if (gsScope === 'all' || gsScope === 'staff') {
      res.staff.forEach(function (t) {
        if (cards.length >= LIMIT) return;
        const nm = pickBi(t.name_en, t.name_gu);
        const desig = pickBi(t.designation_en, t.designation_gu);
        const mob = t.mobile || '';
        const waPh = cleanWaPhone(mob);
        const meta = [desig, t.main_subject || '', mob ? ('📞 ' + mob) : ''].filter(Boolean).join(' • ');
        cards.push(
          '<div class="gs-item">' +
            '<div class="gs-item-main">' +
              '<div class="gs-item-title">👨‍🏫 ' + esc(nm) + ' <span class="badge badge-teal">' + (isGu ? 'સ્ટાફ' : 'Staff') + '</span></div>' +
              '<div class="gs-item-meta">' + esc(meta) + '</div>' +
            '</div>' +
            '<div class="gs-item-actions">' +
              (mob ? '<a href="tel:' + esc(mob) + '" class="btn btn-outline btn-sm">📞</a>' : '') +
              (waPh ? '<a href="https://wa.me/' + waPh + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">💬</a>' : '') +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="staff">' + (isGu ? 'ખોલો' : 'Open') + '</button>' +
            '</div>' +
          '</div>'
        );
      });
    }

    if (gsScope === 'all' || gsScope === 'smc') {
      res.smc.forEach(function (m) {
        if (cards.length >= LIMIT) return;
        const mob = m.mobile || '';
        const waPh = cleanWaPhone(mob);
        const role = pickBi(m.designation_en, m.designation_gu, m.role_key || 'SMC');
        const meta = [role, mob ? ('📞 ' + mob) : '', m.occupation || ''].filter(Boolean).join(' • ');
        cards.push(
          '<div class="gs-item">' +
            '<div class="gs-item-main">' +
              '<div class="gs-item-title">🤝 ' + esc(m.member_name || '—') + ' <span class="badge badge-navy">SMC</span></div>' +
              '<div class="gs-item-meta">' + esc(meta) + '</div>' +
            '</div>' +
            '<div class="gs-item-actions">' +
              (mob ? '<a href="tel:' + esc(mob) + '" class="btn btn-outline btn-sm">📞</a>' : '') +
              (waPh ? '<a href="https://wa.me/' + waPh + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">💬</a>' : '') +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="committees">' + (isGu ? 'ખોલો' : 'Open') + '</button>' +
            '</div>' +
          '</div>'
        );
      });
    }

    if (gsScope === 'all' || gsScope === 'office') {
      res.office.forEach(function (o) {
        if (cards.length >= LIMIT) return;
        cards.push(
          '<div class="gs-item">' +
            '<div class="gs-item-main">' +
              '<div class="gs-item-title">' + o.icon + ' ' + esc(o.title) + '</div>' +
              '<div class="gs-item-meta">' + esc(o.meta) + '</div>' +
            '</div>' +
            '<div class="gs-item-actions">' +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="' + esc(o.nav) + '">' + (isGu ? 'વિભાગ ખોલો →' : 'Open →') + '</button>' +
            '</div>' +
          '</div>'
        );
      });
    }

    const activeTotal = gsScope === 'all' ? totalAll
      : gsScope === 'students' ? res.students.length
      : gsScope === 'staff' ? res.staff.length
      : gsScope === 'smc' ? res.smc.length
      : res.office.length;

    const footNote = activeTotal > LIMIT
      ? '<div style="font-size:11.5px;color:var(--text-muted);text-align:center;margin-top:6px;">' +
          (isGu ? ('કુલ ' + activeTotal + ' માંથી પ્રથમ ' + LIMIT + ' પરિણામો દેખાય છે — વધુ ચોક્કસ શબ્દ લખો.') : ('Showing top ' + LIMIT + ' of ' + activeTotal + ' matches — refine query to narrow down.')) +
        '</div>'
      : '';

    return '<div class="gs-results-wrap">' + scopeBar +
      (cards.length
        ? ('<div class="stack-sm">' + cards.join('') + '</div>' + footNote)
        : '<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:12.5px;">' + (isGu ? 'આ વિભાગમાં કોઈ પરિણામ નથી.' : 'No matches in this filter.') + '</div>') +
    '</div>';
  }

  function openStudentQuickModal(studentId, st, isGu) {
    const { esc } = global.SS_I18N;
    const s = (st.students || []).find(function (x) { return x.id === studentId; });
    if (!s) return;
    const nmGu = s.full_name_gu || '';
    const nmEn = s.full_name_en || '';
    const mob = s.contact_no || s.mother_mobile || '';
    const waPh = cleanWaPhone(mob);

    const kv = function (lbl, val, copyVal) {
      if (!val) return '';
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid #F1F5F9;font-size:13px;">' +
        '<span style="color:var(--text-muted);font-weight:600;">' + esc(lbl) + '</span>' +
        '<span style="display:flex;align-items:center;gap:6px;font-weight:700;color:var(--navy-800);text-align:right;">' +
          '<span>' + esc(val) + '</span>' +
          (copyVal ? '<button type="button" class="btn btn-outline btn-sm" style="padding:2px 6px;font-size:11px;" data-gs-copy="' + esc(copyVal) + '" title="Copy">📋</button>' : '') +
        '</span>' +
      '</div>';
    };

    const body =
      '<div class="stack-md">' +
        '<div class="sub-box">' +
          '<div style="font-size:15.5px;font-weight:700;color:var(--navy-800);">' + esc(nmGu || nmEn) + '</div>' +
          (nmGu && nmEn && nmGu !== nmEn ? ('<div style="font-size:12.5px;color:var(--text-muted);">' + esc(nmEn) + '</div>') : '') +
          '<div class="btn-row" style="margin-top:6px;">' +
            '<span class="badge badge-navy">GR ' + esc(s.gr_no || '—') + '</span>' +
            '<span class="badge badge-teal">' + (isGu ? 'ધો. ' : 'Std ') + esc((s.standard || '—') + (s.division ? ('-' + s.division) : '')) + '</span>' +
            (s.roll_no ? '<span class="badge badge-muted">Roll #' + esc(s.roll_no) + '</span>' : '') +
            (s.category ? '<span class="badge badge-muted">' + esc(s.category) + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div style="border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">' +
          kv(isGu ? 'જન્મ તારીખ (DOB)' : 'Date of Birth', s.dob ? fmtDateShort(s.dob) : '—') +
          kv(isGu ? 'પિતાનું નામ' : "Father's Name", s.father_name || s.father_first_name || '') +
          kv(isGu ? 'માતાનું નામ' : "Mother's Name", s.mother_full_name || '') +
          kv(isGu ? 'વાલી મોબાઈલ' : 'Parent Mobile', mob, mob) +
          kv('PEN ID', s.pen_id || '', s.pen_id || '') +
          kv('APAAR ID', s.apaar_id || '', s.apaar_id || '') +
          kv(isGu ? 'ચાઈલ્ડ UID' : 'Child UID', s.child_uid || '', s.child_uid || '') +
          kv(isGu ? 'ગામ / સરનામું' : 'Address', [s.village, s.address].filter(Boolean).join(', ')) +
        '</div>' +
        (function () {
          const awards = (st.act_awards || []).filter(function (aw) { return aw.student_id === s.id; });
          if (!awards.length) return '';
          return '<div class="sub-box stack-sm">' +
            '<div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">🏆 ' + (isGu ? ('શાળા સિદ્ધિઓ અને પુરસ્કાર (' + awards.length + ')') : ('School Achievements & Awards (' + awards.length + ')')) + '</div>' +
            '<div class="btn-row">' +
              awards.map(function (aw) {
                const lbl = [aw.position || aw.rank, aw.competition_name || aw.award_title || aw.event_name, aw.level].filter(Boolean).join(' • ');
                return '<span class="badge badge-warn" style="font-size:11px;">🏅 ' + esc(lbl || (isGu ? 'પુરસ્કાર' : 'Award')) + '</span>';
              }).join('') +
            '</div>' +
          '</div>';
        })() +
      '</div>';

    const foot =
      (mob ? '<a href="tel:' + esc(mob) + '" class="btn btn-outline btn-sm">📞 ' + (isGu ? 'કોલ' : 'Call') + '</a>' : '') +
      (waPh ? '<a href="https://wa.me/' + waPh + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">💬 WhatsApp</a>' : '') +
      '<button type="button" id="gs-m-rep" class="btn btn-teal btn-sm">📄 ' + (isGu ? 'રિપોર્ટ્સ' : 'Reports') + '</button>' +
      '<button type="button" id="gs-m-edit" class="btn btn-primary btn-sm">✏️ ' + (isGu ? 'GR સુધારો' : 'Edit in GR') + '</button>';

    global.SS_UI.openModal(isGu ? '👨‍🎓 વિદ્યાર્થી ઝડપી પ્રોફાઈલ' : '👨‍🎓 Student Quick Profile', body, foot);

    document.querySelectorAll('[data-gs-copy]').forEach(function (cb) {
      cb.addEventListener('click', function () {
        const val = cb.getAttribute('data-gs-copy') || '';
        if (navigator.clipboard && val) {
          navigator.clipboard.writeText(val).then(function () {
            global.SS_UI.showToast(isGu ? '📋 કોપી થયું: ' + val : '📋 Copied: ' + val, 'success');
          }).catch(function () {});
        }
      });
    });

    const editBtn = document.getElementById('gs-m-edit');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        global.SS_UI.closeModal();
        if (global.SS_MOD_GR && global.SS_MOD_GR.queueEditStudent) {
          global.SS_MOD_GR.queueEditStudent(s.id, 'home');
        }
        global.SS_UI.navigateTo('gr', true);
      });
    }
    const repBtn = document.getElementById('gs-m-rep');
    if (repBtn) {
      repBtn.addEventListener('click', function () {
        global.SS_UI.closeModal();
        if (global.SS_MOD_REPORTS && global.SS_MOD_REPORTS.openForStudent) {
          global.SS_MOD_REPORTS.openForStudent(s.id);
        } else {
          global.SS_UI.navigateTo('reports', true);
        }
      });
    }
  }

  function updateSearchPanelInPlace(container) {
    const st = global.SS_STORE.getState();
    if (!st) return;
    const isGu = global.SS_I18N.getLang() === 'gu';
    const host = container.querySelector('#home-gs-results');
    const clrBtn = container.querySelector('#home-gs-clear');
    if (clrBtn) clrBtn.style.display = gsQuery.trim() ? 'flex' : 'none';
    if (host) host.innerHTML = renderGlobalSearchResultsHtml(st, isGu);
  }

  function bindHomeEvents(container) {
    if (container.dataset.homeBound === '1') return;
    container.dataset.homeBound = '1';

    container.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'home-gs-input') {
        gsQuery = e.target.value;
        updateSearchPanelInPlace(container);
      }
    });

    container.addEventListener('click', function (e) {
      const pwTog = e.target.closest('#home-pw-toggle');
      if (pwTog) {
        tickerExpanded = !tickerExpanded;
        renderHome(container);
        return;
      }

      const bCard = e.target.closest('[data-home-bday-card]');
      if (bCard && global.SS_MOD_WISH && global.SS_MOD_WISH.getBirthdaySummary) {
        const sid = bCard.getAttribute('data-home-bday-card');
        const skind = bCard.getAttribute('data-home-bday-kind');
        const bSum = global.SS_MOD_WISH.getBirthdaySummary(global.SS_STORE.getState());
        const found = bSum.all.find(function (x) { return x.id === sid && x.kind === skind; });
        if (found) global.SS_MOD_WISH.openStudioForPerson(found, 'birthday');
        return;
      }

      const mq = e.target.closest('#home-pw-marquee');
      if (mq && !e.target.closest('[data-nav]')) {
        tickerPaused = !tickerPaused;
        const trk = mq.querySelector('.pw-marquee-track');
        if (trk) trk.classList.toggle('is-paused', tickerPaused);
        return;
      }

      const clr = e.target.closest('#home-gs-clear');
      if (clr) {
        gsQuery = '';
        gsScope = 'all';
        const inp = container.querySelector('#home-gs-input');
        if (inp) { inp.value = ''; inp.focus(); }
        updateSearchPanelInPlace(container);
        return;
      }

      const scBtn = e.target.closest('[data-gs-scope]');
      if (scBtn) {
        gsScope = scBtn.getAttribute('data-gs-scope') || 'all';
        updateSearchPanelInPlace(container);
        return;
      }

      const viewBtn = e.target.closest('[data-gs-stu-view]');
      if (viewBtn) {
        const st = global.SS_STORE.getState();
        openStudentQuickModal(viewBtn.getAttribute('data-gs-stu-view'), st, global.SS_I18N.getLang() === 'gu');
        return;
      }

      const editBtn = e.target.closest('[data-gs-stu-edit]');
      if (editBtn) {
        const sid = editBtn.getAttribute('data-gs-stu-edit');
        if (global.SS_MOD_GR && global.SS_MOD_GR.queueEditStudent) {
          global.SS_MOD_GR.queueEditStudent(sid, 'home');
        }
        global.SS_UI.navigateTo('gr', true);
        return;
      }

      const repBtn = e.target.closest('[data-gs-stu-rep]');
      if (repBtn) {
        const sid = repBtn.getAttribute('data-gs-stu-rep');
        if (global.SS_MOD_REPORTS && global.SS_MOD_REPORTS.openForStudent) {
          global.SS_MOD_REPORTS.openForStudent(sid);
        } else {
          global.SS_UI.navigateTo('reports', true);
        }
      }
    });
  }

  function renderHome(container) {
    ensureUnifiedTileStyles();
    ensureGlobalSearchStyles();
    ensureHomeActionStyles();
    const { t, esc, pickBi } = global.SS_I18N;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const school = st.school || {};
    const students = Array.isArray(st.students) ? st.students : [];
    const staff = Array.isArray(st.staff) ? st.staff : [];
    const classes = Array.isArray(st.classes) ? st.classes : [];
    const subjects = Array.isArray(st.subjects) ? st.subjects : [];
    const csm = Array.isArray(st.class_subject_map) ? st.class_subject_map : [];
    const examPlans = Array.isArray(st.res_exam_plans) ? st.res_exam_plans : [];
    const marks = Array.isArray(st.res_marks) ? st.res_marks : [];

    const activeStudents = students.filter(function (s) { return s.status === 'active'; });
    const draftCount = students.filter(function (s) { return s.status === 'draft'; }).length;
    const lcCount = students.filter(function (s) { return s.status === 'lc_issued'; }).length;

    // Category x Gender Counts (Active GR)
    const cats = ['GEN', 'SC', 'ST', 'OBC'];
    const catMap = { GEN: { b: 0, g: 0, t: 0 }, SC: { b: 0, g: 0, t: 0 }, ST: { b: 0, g: 0, t: 0 }, OBC: { b: 0, g: 0, t: 0 } };
    let totalBoys = 0;
    let totalGirls = 0;

    // Standard-wise Counts (9-12)
    const stds = ['9', '10', '11', '12'];
    const stdMap = { '9': { b: 0, g: 0, t: 0 }, '10': { b: 0, g: 0, t: 0 }, '11': { b: 0, g: 0, t: 0 }, '12': { b: 0, g: 0, t: 0 } };

    activeStudents.forEach(function (s) {
      const c = catMap[s.category] ? s.category : 'GEN';
      catMap[c].t += 1;
      if (s.gender === 'Boy') { catMap[c].b += 1; totalBoys += 1; }
      else if (s.gender === 'Girl') { catMap[c].g += 1; totalGirls += 1; }

      const stdKey = String(s.standard || '');
      if (stdMap[stdKey]) {
        stdMap[stdKey].t += 1;
        if (s.gender === 'Boy') stdMap[stdKey].b += 1;
        else if (s.gender === 'Girl') stdMap[stdKey].g += 1;
      }
    });

    const totalGendered = totalBoys + totalGirls;
    const boysPct = totalGendered > 0 ? Math.round((totalBoys / totalGendered) * 100) : 50;
    const girlsPct = totalGendered > 0 ? (100 - boysPct) : 50;

    // Exam terms readiness
    const hasTerm = function (examType) {
      return examPlans.some(function (p) { return p.exam_type === examType; }) ||
             marks.some(function (m) { return m.exam_type === examType; });
    };
    const termStates = [
      { key: 'term1',  label: t('term1Short'),  ready: hasTerm('term1') },
      { key: 'term2',  label: t('term2Short'),  ready: hasTerm('term2') },
      { key: 'annual', label: t('annualShort'), ready: hasTerm('annual') }
    ];

    const expectedEntries = activeStudents.length > 0 && csm.length > 0
      ? activeStudents.reduce(function (sum, stu) {
          return sum + csm.filter(function (m) { return m.class_id === stu.class_id; }).length;
        }, 0)
      : 0;
    const enteredCount = marks.length;
    const marksPct = expectedEntries > 0 ? Math.min(100, Math.round((enteredCount / expectedEntries) * 100)) : 0;

    const schoolDisplayName = pickBi(school.school_name_en, school.school_name_gu, t('appTitle'));
    const isGu = global.SS_I18N.getLang() === 'gu';
    const toursCnt = Array.isArray(st.school_tours) ? st.school_tours.length : 0;
    const bSum = (global.SS_MOD_WISH && typeof global.SS_MOD_WISH.getBirthdaySummary === 'function')
      ? global.SS_MOD_WISH.getBirthdaySummary(st)
      : { today: [], upcoming7: [], counts: { today: 0, upcoming7: 0 } };
    const wishTilePill = bSum.counts.today > 0
      ? (isGu ? ('🎂 આજે ' + bSum.counts.today + ' જન્મદિવસ!') : ('🎂 ' + bSum.counts.today + ' Birthday Today!'))
      : bSum.counts.upcoming7 > 0
        ? (isGu ? ('📅 7 દિવસમાં: ' + bSum.counts.upcoming7) : ('📅 Next 7d: ' + bSum.counts.upcoming7))
        : (isGu ? '🌟 માસનો સિતારો' : '🌟 Month Hero');
    const wishTilePillCls = bSum.counts.today > 0 ? ' is-warn' : '';

    const modulesList = [
      { id: 'attendance', icon: '✅',  color: '#15803D', title: t('navAttendance'), pill: isGu ? 'દૈનિક હાજરી' : 'Daily Roll Call' },
      { id: 'class_mgmt', icon: '🏫',  color: '#0369A1', title: t('navClassMgmt'),  pill: classes.length + (isGu ? ' વર્ગ' : ' Classes') },
      { id: 'staff',      icon: '👨‍🏫', color: '#0F766E', title: t('navStaff'),      pill: staff.length + (isGu ? ' સ્ટાફ' : ' Staff') },
      { id: 'gr',         icon: '🗂️',  color: '#1E3A5F', title: t('navGr'),         pill: activeStudents.length + (isGu ? ' વિદ્યાર્થી' : ' Students') },
      { id: 'exam',       icon: '📝',  color: '#D97706', title: t('navExam'),       pill: examPlans.length + '/3 ' + (isGu ? 'સત્ર' : 'Terms') },
      { id: 'result',     icon: '🏆',  color: '#2563EB', title: t('navResult'),     pill: marksPct + '% ' + (isGu ? 'એન્ટ્રી' : 'Entered') },
      { id: 'finance',    icon: '💰',  color: '#047857', title: t('navFinance'),    pill: isGu ? '૩ ખાતા & બિલ' : '3 Accounts' },
      { id: 'committees', icon: '🤝',  color: '#C2410C', title: t('navCommittees'), pill: isGu ? 'SMC & બાળ સમિતિ' : 'SMC & Bal Samiti' },
      { id: 'tour',       icon: '🚌',  color: '#0D9488', title: isGu ? 'શાળા પ્રવાસ' : 'School Tours', pill: toursCnt + (isGu ? ' પ્રવાસ' : ' Tours') },
      { id: 'activities', icon: '🎉',  color: '#BE123C', title: t('navActivities'), pill: (st.act_events || []).length + (isGu ? ' પ્રવૃત્તિ' : ' Events') },
      { id: 'wish',       icon: '✨',  color: '#E11D48', title: isGu ? 'શુભેચ્છા અને સન્માન' : 'Wish & Honour', pill: wishTilePill, pillCls: wishTilePillCls },
      { id: 'omr',        icon: '📷',  color: '#4F46E5', title: t('navOmr'),        pill: (st.omr_tests || []).length + (isGu ? ' ટેસ્ટ' : ' Tests') },
      { id: 'principal',  icon: '🎖️',  color: '#B45309', title: t('navPrincipal'),  pill: isGu ? 'નોટિસ & રજીસ્ટર' : 'Office Desk' },
      { id: 'reports',    icon: '📄',  color: '#7C3AED', title: t('navReports'),    pill: 'A4 PDF & Excel' },
      { id: 'setting',    icon: '⚙️',  color: '#334155', title: t('navSetting'),    pill: school.academic_year || '2026-27' }
    ];

    container.innerHTML =
      '<div class="stack-lg">' +
        // 1. Compact Hero Banner
        '<div class="hero-banner">' +
          '<svg class="hero-bg-art" width="150" height="90" viewBox="0 0 150 90" fill="none" aria-hidden="true">' +
            '<rect x="18" y="46" width="18" height="44" rx="5" fill="#FFFFFF"/>' +
            '<rect x="46" y="30" width="18" height="60" rx="5" fill="#5EEAD4"/>' +
            '<rect x="74" y="18" width="18" height="72" rx="5" fill="#FFFFFF"/>' +
            '<rect x="102" y="8" width="18" height="82" rx="5" fill="#FBBF24"/>' +
          '</svg>' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🏫</span><span>' + esc(schoolDisplayName) + '</span></h2>' +
                '<p class="hero-banner-sub">' + esc(t('heroSubtitle')) + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero hero-cta-desktop" data-nav="setting">⚙️ ' + esc(t('heroCtaSetup')) + '</button>' +
              '<button type="button" class="hero-cta-mobile" data-nav="setting">⚙️ ' + esc(t('heroCtaShort')) + '</button>' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<span class="hero-chip">' + esc(t('chipOfflineReady')) + '</span>' +
              '<span class="hero-chip">' + esc(school.pin_enabled ? t('chipPinOn') : t('chipPinOff')) + '</span>' +
              '<span class="hero-chip">' + esc(t('academicYear')) + ': ' + esc(school.academic_year || '2026-27') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 1A. Actionable Pending-Work News Ticker + Conditional Birthday Strip
        buildPendingTickerHtml(st, isGu) +
        buildHomeBirthdayStripHtml(st, bSum, isGu) +

        // 1B. Instant Global Quick Search Bar (Students, Staff, SMC, Bills, Letters, Tours)
        '<div class="gs-card">' +
          '<div class="gs-input-row">' +
            '<span class="gs-icon" aria-hidden="true">🔍</span>' +
            '<input type="search" id="home-gs-input" class="gs-input" autocomplete="off" value="' + esc(gsQuery) + '" placeholder="' + (isGu ? 'ઝડપી શોધ: GR નં., વિદ્યાર્થી/શિક્ષક/SMC નામ, મોબાઈલ, PEN, APAAR, બિલ...' : 'Quick Search: GR No., Student/Staff/SMC Name, Mobile, PEN, APAAR, Bill...') + '" />' +
            '<button type="button" id="home-gs-clear" class="gs-clear-btn" style="display:' + (gsQuery.trim() ? 'flex' : 'none') + ';" aria-label="Clear">&times;</button>' +
          '</div>' +
          '<div id="home-gs-results">' + renderGlobalSearchResultsHtml(st, isGu) + '</div>' +
        '</div>' +

        // 2. 4 Colourful Clickable KPI Cards
        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-nav="gr">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiStudents')) + '</span><span class="kpi-emoji-badge kpi-bg-navy">🗂️</span></div>' +
            '<div class="kpi-value">' + activeStudents.length + '</div>' +
            '<div class="kpi-sub">' + esc(activeStudents.length === 0 && draftCount === 0 && lcCount === 0 ? t('kpiStudentsEmpty') : t('kpiStudentsSub', { draft: draftCount, lc: lcCount })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card accent-teal" data-nav="staff">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiClassesStaff')) + '</span><span class="kpi-emoji-badge kpi-bg-teal">👨‍🏫</span></div>' +
            '<div class="kpi-value">' + classes.length + '</div>' +
            '<div class="kpi-sub">' + esc(classes.length === 0 && staff.length === 0 ? t('kpiClassesEmpty') : t('kpiClassesStaffSub', { staff: staff.length, subjects: subjects.length })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card accent-blue" data-nav="result">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiMarksProgress')) + '</span><span class="kpi-emoji-badge kpi-bg-blue">🏆</span></div>' +
            '<div class="kpi-value">' + marksPct + '%</div>' +
            '<div class="kpi-sub">' + esc(t('kpiMarksProgressSub', { entered: enteredCount, expected: expectedEntries })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card accent-amber" data-nav="exam">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiExamReadiness')) + '</span><span class="kpi-emoji-badge kpi-bg-amber">📝</span></div>' +
            '<div class="kpi-value">' + examPlans.length + ' / 3</div>' +
            '<div class="kpi-sub">' + esc(t('kpiExamReadinessSub', { plans: examPlans.length })) + '</div>' +
          '</button>' +
        '</div>' +

        // 3. Smart Quick Actions Row (Top 6 Most Used, or 6 Random for New Users)
        (function () {
          const qaPool = [
            { id: 'attendance', icon: '✅',  label: t('qaAttendance') },
            { id: 'gr',         icon: '🗂️',  label: t('qaAddStudent') },
            { id: 'result',     icon: '🏆',  label: t('qaEnterMarks') },
            { id: 'exam',       icon: '📝',  label: t('qaExamPlan') },
            { id: 'staff',      icon: '👨‍🏫', label: t('qaStaffSubject') },
            { id: 'class_mgmt', icon: '🏫',  label: t('qaClassMgmt') },
            { id: 'finance',    icon: '💰',  label: t('qaFinance') },
            { id: 'committees', icon: '🤝',  label: t('qaCommittees') },
            { id: 'activities', icon: '🎉',  label: t('qaActivities') },
            { id: 'wish',       icon: '✨',  label: isGu ? 'શુભેચ્છા & સન્માન' : 'Wish & Honour' },
            { id: 'tour',       icon: '🚌',  label: isGu ? 'શાળા પ્રવાસ' : 'School Tours' },
            { id: 'omr',        icon: '📷',  label: t('qaOmr') },
            { id: 'principal',  icon: '🎖️',  label: t('qaPrincipal') },
            { id: 'reports',    icon: '📄',  label: t('qaReports') },
            { id: 'setting',    icon: '⚙️',  label: t('qaSettings') }
          ];

          if (!sessionRandomQaOrder) {
            const ids = qaPool.map(function (x) { return x.id; });
            for (let i = ids.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
            }
            sessionRandomQaOrder = ids;
          }

          let usage = {};
          try {
            const u = (st && st.udiseCode) || (school && school.udise_code) || 'local';
            const pref = (global.SS_CONFIG && global.SS_CONFIG.STORAGE_PREFIX) || 'ss_suite_';
            usage = JSON.parse(localStorage.getItem(pref + u + '_qa_usage_v1') || '{}') || {};
          } catch (e) { usage = {}; }

          const usedItems = qaPool
            .filter(function (item) { return (Number(usage[item.id]) || 0) > 0; })
            .sort(function (a, b) { return (Number(usage[b.id]) || 0) - (Number(usage[a.id]) || 0); });

          const picked = usedItems.slice(0, 6);
          const pickedIds = new Set(picked.map(function (x) { return x.id; }));
          if (picked.length < 6) {
            for (let k = 0; k < sessionRandomQaOrder.length && picked.length < 6; k++) {
              const rid = sessionRandomQaOrder[k];
              if (!pickedIds.has(rid)) {
                const found = qaPool.find(function (x) { return x.id === rid; });
                if (found) { picked.push(found); pickedIds.add(rid); }
              }
            }
          }

          const hasUsage = usedItems.length > 0;
          const badgeTxt = hasUsage
            ? (isGu ? 'સૌથી વધુ વપરાતા 6' : 'Top 6 Most Used')
            : (isGu ? 'ઝડપી સૂચનો' : 'Quick Suggestions');

          return '<div class="card">' +
            '<div class="card-pad stack-md">' +
              '<h3 class="card-title"><span>⚡</span><span>' + esc(t('quickActionsTitle')) + '</span></h3>' +
              '<div class="quick-actions-wrap">' +
                picked.map(function (item) {
                  return '<button type="button" class="qa-btn qa-btn-soft" data-nav="' + item.id + '"><span>' + item.icon + '</span><span>' + esc(item.label) + '</span></button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>';
        })() +

        // 4. Balanced 2-Column Insights
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📊</span><span>' + esc(t('catCardTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('catCardSub')) + '</p></div>' +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="gr">' + esc(t('openLabel')) + '</button>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="cat-mini-grid">' +
                cats.map(function (c) {
                  return '<div class="cat-mini-box">' +
                    '<div class="cat-mini-head"><span>' + c + '</span></div>' +
                    '<div class="cat-mini-val">' + catMap[c].t + '</div>' +
                    '<div class="cat-mini-split">' + esc(t('boysShort')) + ': <strong>' + catMap[c].b + '</strong> &bull; ' + esc(t('girlsShort')) + ': <strong>' + catMap[c].g + '</strong></div>' +
                  '</div>';
                }).join('') +
              '</div>' +
              '<div class="card-summary-strip">' +
                '<div class="ratio-meta-row">' +
                  '<span>👦 ' + esc(t('boysShort')) + ': <strong>' + totalBoys + '</strong> &bull; 👧 ' + esc(t('girlsShort')) + ': <strong>' + totalGirls + '</strong></span>' +
                  '<span class="badge badge-navy">' + esc(t('totalActiveLabel')) + ': ' + activeStudents.length + '</span>' +
                '</div>' +
                '<div class="ratio-bar-track" aria-hidden="true">' +
                  '<div class="ratio-bar-boys" style="width:' + (totalGendered > 0 ? boysPct : 0) + '%;"></div>' +
                  '<div class="ratio-bar-girls" style="width:' + (totalGendered > 0 ? girlsPct : 0) + '%;"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🏫</span><span>' + esc(t('classStrengthTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('classStrengthSub')) + '</p></div>' +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="staff">' + esc(t('openLabel')) + '</button>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="cat-mini-grid">' +
                stds.map(function (sd) {
                  return '<div class="cat-mini-box">' +
                    '<div class="cat-mini-head"><span>' + esc(t('stdPrefix')) + ' ' + sd + '</span></div>' +
                    '<div class="cat-mini-val">' + stdMap[sd].t + '</div>' +
                    '<div class="cat-mini-split">' + esc(t('boysShort')) + ': <strong>' + stdMap[sd].b + '</strong> &bull; ' + esc(t('girlsShort')) + ': <strong>' + stdMap[sd].g + '</strong></div>' +
                  '</div>';
                }).join('') +
              '</div>' +
              '<div class="card-summary-strip">' +
                '<div class="term-status-row">' +
                  termStates.map(function (ts) {
                    return '<div class="term-status-chip ' + (ts.ready ? 'ready' : '') + '">' +
                      '<span class="term-status-name">' + esc(ts.label) + '</span>' +
                      '<span class="term-status-val">' + esc(ts.ready ? t('termReady') : t('termPending')) + '</span>' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 5. Main App Modules Directory (Unified Spacious Tiles)
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🧩</span><span>' + esc(t('mainSectionsTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('mainSectionsSub')) + '</p></div>' +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="ss-hub-grid">' +
              modulesList.map(function (m) {
                return '<button type="button" class="ss-hub-tile" data-nav="' + m.id + '">' +
                  '<div class="ss-hub-circle" style="background:' + m.color + ';">' + m.icon + '</div>' +
                  '<div class="ss-hub-name">' + esc(m.title) + '</div>' +
                  '<div class="ss-hub-pill' + (m.pillCls || '') + '">' + esc(m.pill) + '</div>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindHomeEvents(container);
  }

  global.SS_MOD_HOME = { render: renderHome };
})(window);

/* ==========================================================================
   MODULE 14: SHALA PRAVAS (શાળા પ્રવાસ — EDUCATIONAL TOUR MANAGEMENT) v2.6.0
   Phase 1: Spacious Tours Hub + Slim Mobile Header + Route & Details +
            GR-Linked & Manual Student/Staff Roster (Auto Age & 15:1 Ratio) +
            Bus Auto-Seating & Tap-to-Swap + Official 19-Point DEO Approval PDF.
   ========================================================================== */
(function (global) {
  'use strict';

  const GUJARAT_DISTRICTS = [
    'અમદાવાદ', 'અમરેલી', 'આણંદ', 'અરવલ્લી', 'બનાસકાંઠા', 'વાવ-થરાદ',
    'ભરૂચ', 'ભાવનગર', 'બોટાદ', 'છોટાઉદેપુર', 'દાહોદ', 'ડાંગ',
    'દેવભૂમિ દ્વારકા', 'ગાંધીનગર', 'ગીર સોમનાથ', 'જામનગર', 'જૂનાગઢ',
    'કચ્છ', 'ખેડા', 'મહીસાગર', 'મહેસાણા', 'મોરબી', 'નર્મદા', 'નવસારી',
    'પંચમહાલ', 'પાટણ', 'પોરબંદર', 'રાજકોટ', 'સાબરકાંઠા', 'સુરત',
    'સુરેન્દ્રનગર', 'તાપી', 'વડોદરા', 'વલસાડ'
  ];

  const DUTY_ROLES = [
    'પ્રવાસ કન્વીનર (Lead)',
    'મહિલા એસ્કોર્ટ (Lady Escort)',
    'બસ ઇન્ચાર્જ',
    'ફર્સ્ટ એઇડ ઇન્ચાર્જ',
    'હિસાબ ઇન્ચાર્જ',
    'શિસ્ત અને હેડકાઉન્ટ ઇન્ચાર્જ',
    'ભોજન અને રહેઠાણ વ્યવસ્થા',
    'એસ્કોર્ટ શિક્ષક'
  ];

  const TOUR_TILE_COLORS = ['#1E3A5F', '#0F766E', '#2563EB', '#D97706', '#7C3AED', '#15803D'];

  let viewMode = 'hub';       // 'hub' | 'workspace'
  let activeTourId = '';
  let activeSection = ''; // '' (7-tile menu) | 'details' | 'roster' | 'seating' | 'approval' | 'id_qr' | 'whatsapp' | 'accounts'
  let activeBusId = '';
  let seatSplitMode = 'left_right'; // 'left_right' | 'front_back'
  let selectedSeatKey = '';   // seatNo string for tap-to-swap
  let selectedDocIds = null;  // array of doc IDs for approval pack
  let activeCpId = '';        // active headcount checkpoint id
  let hcBusFilter = 'all';    // bus filter for headcount
  let waSearch = '';          // search filter for WhatsApp student cards
  let waDelayMins = 30;       // delay minutes for broadcast message
  let qrCameraStream = null;
  let qrScanRaf = 0;
  let hostEl = null;

  const DEFAULT_CHECKPOINTS = [
    { id: 'cp_dep',    label: '૧. શાળાએથી પ્રસ્થાન' },
    { id: 'cp_arrive', label: '૨. પ્રવાસ સ્થળે આગમન' },
    { id: 'cp_ret',    label: '૩. પરત પ્રસ્થાન' },
    { id: 'cp_home',   label: '૪. શાળાએ સુરક્ષિત પરત' }
  ];

  const EXPENSE_PRESETS = [
    'બસ ભાડું / ટ્રાન્સપોર્ટ અને ટોલ',
    'વિદ્યાર્થી અને સ્ટાફ ભોજન',
    'નાસ્તો, ચા અને પીવાનું પાણી',
    'પ્રવેશ ટિકિટ અને ગાઈડ',
    'રાત્રિરોકાણ / હોલ ભાડું',
    'ફર્સ્ટ-એઇડ અને દવા',
    'ID કાર્ડ અને સ્ટેશનરી',
    'પરચુરણ ખર્ચ'
  ];

  const INCOME_PRESETS = [
    'શાળા પ્રવાસ ગ્રાન્ટ',
    'SMC / લોકફાળો / દાન',
    'સ્ટાફ ફાળો',
    'અન્ય આવક'
  ];

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }
  function todayIso() { return global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10); }
  function uid(p) { return (p || 'tr') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }

  function ensureTourStyles() {
    if (document.getElementById('tr-hub-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'tr-hub-inline-css';
    style.textContent =
      '.tr-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
      '.tr-ws-top-row{display:flex;align-items:center;gap:8px;width:100%;flex-wrap:nowrap;}' +
      '.tr-ws-select{height:38px;border-radius:10px;border:none;font-size:13.5px;font-weight:700;padding:0 12px;background:#FFFFFF;color:#1E3A5F;flex:1;min-width:0;cursor:pointer;}' +
      '.tr-sec-bar{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:#FFFFFF;border:1.5px solid #CBD5E1;box-shadow:0 2px 8px rgba(15,23,42,0.05);}' +
      '.tr-sec-lbl{font-size:12.5px;font-weight:700;color:#1E3A5F;white-space:nowrap;flex-shrink:0;}' +
      '.tr-sec-select{height:40px;border-radius:10px;border:1.5px solid #0F766E;font-size:13.5px;font-weight:700;padding:0 12px;background:#F0FDFA;color:#1E3A5F;flex:1;min-width:0;cursor:pointer;}' +
      '.tr-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:18px;}' +
      '.tr-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:24px 16px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:11px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:190px;}' +
      '.tr-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.tr-hub-circle{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
      '.tr-hub-name{font-size:14.5px;font-weight:700;color:#1E3A5F;line-height:1.35;}' +
      '.tr-hub-pill{font-size:12px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;font-variant-numeric:tabular-nums;}' +
      '.tr-hub-pill.is-warn{color:#92400E;background:#FFFBEB;border-color:#FDE68A;}' +
      '.tr-bus-shell{border:2px solid #1E3A5F;border-radius:16px;padding:12px;background:#F8FAFC;}' +
      '.tr-seat-btn{appearance:none;border:1.5px solid #CBD5E1;background:#FFFFFF;border-radius:10px;padding:6px 4px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;font-family:inherit;transition:transform 0.12s ease,box-shadow 0.12s ease;width:100%;overflow:hidden;}' +
      '.tr-seat-btn:hover{transform:translateY(-1px);box-shadow:0 4px 10px rgba(15,23,42,0.08);}' +
      '.tr-seat-btn.is-boy{background:#EFF6FF;border-color:#3B82F6;color:#1E40AF;}' +
      '.tr-seat-btn.is-girl{background:#FDF2F8;border-color:#EC4899;color:#9D174D;}' +
      '.tr-seat-btn.is-teacher{background:#FEF3C7;border-color:#D97706;color:#92400E;}' +
      '.tr-seat-btn.is-selected{outline:3px solid #0F766E;outline-offset:1px;transform:scale(1.03);}' +
      '@media (max-width:640px){.tr-ws-bar{padding:10px 12px;}.tr-sec-bar{padding:9px 12px;gap:8px;}.tr-sec-lbl{font-size:12px;}}' +
      '@media (max-width:540px){.tr-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.tr-hub-tile{padding:18px 10px 16px;min-height:166px;gap:9px;}.tr-hub-circle{width:56px;height:56px;font-size:24px;}.tr-hub-name{font-size:13.2px;}}';
    document.head.appendChild(style);
  }

  function defaultTourData(district) {
    const tPdf = global.SS_TOUR_PDF;
    return {
      tourScope: 'state',
      district: district || '',
      taluka: '',
      departTime: '06:00',
      returnTime: '20:00',
      defaultFee: 0,
      parentMeetingDate: '',
      riskyVenue: 'no',
      riskyVenueNote: '',
      venues: [],
      routeStops: [],
      grStudentIds: [],
      manualStudents: [],
      studentMeta: {}, // { [stuId]: { consent: bool, feePaid: bool } }
      duties: [],      // [{ id, staffId?, name, designation, gender, mobile, role, busId }]
      buses: [],       // [{ id, label, regNo, mode, operator, capacity, layoutPreset, driverName, driverMobile, licenceNo, conductorName, conductorMobile, hasGps, hasFireSafety, rcExpiry, insExpiry, fitnessExpiry, permitExpiry, pucExpiry }]
      seatAssignments: {}, // { [busId]: { [seatNo]: { type:'student'|'teacher', id } } }
      seatingLocked: false,
      hideParentOnId: false,
      headcountCheckpoints: DEFAULT_CHECKPOINTS.map(function (c) { return { id: c.id, label: c.label, present: {} }; }),
      boardingSignOff: {},
      dropoffSignOff: {},
      incidents: [],
      ledger: [],
      photos: [],
      completionReturned: '',
      completionNotes: '',
      itemsToCarry: ['શાળા ઓળખપત્ર (ID Card)', 'પીવાના પાણીની બોટલ', 'જરૂરી કપડાં / ટોપી', 'નાસ્તો અને જરૂરી દવા'],
      packetMeta: {
        outwardNo: '',
        outwardDate: todayIso(),
        schoolType: 'સરકારી',
        principalMobile: '',
        deoRefNo: (tPdf && tPdf.DEFAULT_DEO_REF) || 'જિ.શિ.અ. કચેરીના પત્રક્રમાંક: મા.વિ.૩-૪/પ્રવાસ/૨૦૨૪-૨૫/૨૭૦૮૮, તા.૦૯/૧૧/૨૦૨૪',
        govBodyType: 'smc',
        smcResNo: '૦૧',
        smcResDate: todayIso(),
        deoAddressee: 'પ્રતિ,\n' + (tPdf ? tPdf.getDefaultAddressee('state', district || '') : ('જિલ્લા શિક્ષણાધિકારીશ્રી,\nજિલ્લો: ' + (district || '________'))),
        policeStation: 'પોલીસ ઇન્સ્પેક્ટરશ્રી,\nસ્થાનિક પોલીસ સ્ટેશન,\nજિલ્લો: ' + (district || '________'),
        rtoOffice: 'પ્રાદેશિક વાહન વ્યવહાર અધિકારીશ્રી (RTO),\nRTO કચેરી,\nજિલ્લો: ' + (district || '________')
      }
    };
  }

  function normalizeTour(row) {
    const td = Object.assign(defaultTourData(row && row.district), (row && row.tour_data) || {});
    if (!Array.isArray(td.venues)) td.venues = [];
    if (!Array.isArray(td.routeStops)) td.routeStops = [];
    if (!Array.isArray(td.grStudentIds)) td.grStudentIds = [];
    if (!Array.isArray(td.manualStudents)) td.manualStudents = [];
    if (!td.studentMeta || typeof td.studentMeta !== 'object') td.studentMeta = {};
    if (!Array.isArray(td.duties)) td.duties = [];
    if (!Array.isArray(td.buses)) td.buses = [];
    if (!td.seatAssignments || typeof td.seatAssignments !== 'object') td.seatAssignments = {};
    if (!td.packetMeta || typeof td.packetMeta !== 'object') td.packetMeta = defaultTourData(row && row.district).packetMeta;
    if (!Array.isArray(td.headcountCheckpoints) || !td.headcountCheckpoints.length) {
      td.headcountCheckpoints = DEFAULT_CHECKPOINTS.map(function (c) { return { id: c.id, label: c.label, present: {} }; });
    }
    if (!td.boardingSignOff || typeof td.boardingSignOff !== 'object') td.boardingSignOff = {};
    if (!td.dropoffSignOff || typeof td.dropoffSignOff !== 'object') td.dropoffSignOff = {};
    if (!Array.isArray(td.incidents)) td.incidents = [];
    if (!Array.isArray(td.ledger)) td.ledger = [];
    if (!Array.isArray(td.photos)) td.photos = [];
    if (!Array.isArray(td.itemsToCarry)) td.itemsToCarry = defaultTourData().itemsToCarry;
    return Object.assign({}, row, { tour_data: td });
  }

  function saveTour(tourRow) {
    const clean = normalizeTour(tourRow);
    return global.SS_STORE.upsertRow('school_tours', {
      id: clean.id,
      academic_year: clean.academic_year || (global.SS_STORE.getState().school && global.SS_STORE.getState().school.academic_year) || '2026-27',
      tour_title: clean.tour_title || '',
      from_date: clean.from_date || null,
      to_date: clean.to_date || clean.from_date || null,
      district: clean.district || clean.tour_data.district || '',
      status: clean.status || 'PLANNING',
      tour_data: clean.tour_data
    });
  }

  /* ---------- RESOLVE GR + MANUAL STUDENTS & STAFF ESCORTS ---------- */
  function resolveTourRoster(tour, st) {
    const tPdf = global.SS_TOUR_PDF;
    const td = tour.tour_data;
    const grById = {};
    (st.students || []).forEach(function (s) { grById[s.id] = s; });
    const staffById = {};
    (st.staff || []).forEach(function (t) { staffById[t.id] = t; });
    const gu = isGu();

    const students = [];
    (td.grStudentIds || []).forEach(function (sid) {
      const s = grById[sid];
      if (!s) return;
      const meta = td.studentMeta[sid] || {};
      const dob = s.dob ? String(s.dob).slice(0, 10) : '';
      students.push({
        id: s.id,
        source: 'gr',
        grNo: s.gr_no || '',
        rollNo: s.roll_no || '',
        name: gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu),
        std: String(s.standard || ''),
        div: String(s.division || ''),
        gender: s.gender === 'Girl' ? 'Girl' : 'Boy',
        dob: dob,
        age: tPdf ? tPdf.calcAgeYears(dob, tour.from_date) : null,
        parentMobile: s.contact_no || s.mother_mobile || '',
        bloodGroup: s.blood_group || '',
        photoPath: s.photo_path || '',
        consent: Boolean(meta.consent),
        feePaid: Boolean(meta.feePaid),
        medicalNote: meta.medicalNote || '',
        altEmergencyPhone: meta.altEmergencyPhone || '',
        altEmergencyRel: meta.altEmergencyRel || '',
        emergencyVerified: Boolean(meta.emergencyVerified)
      });
    });

    (td.manualStudents || []).forEach(function (m) {
      const meta = td.studentMeta[m.id] || {};
      const dob = m.dob ? String(m.dob).slice(0, 10) : '';
      students.push({
        id: m.id,
        source: 'manual',
        grNo: m.grNo || '',
        rollNo: '',
        name: m.name || '',
        std: String(m.std || ''),
        div: String(m.div || ''),
        gender: m.gender === 'Girl' ? 'Girl' : 'Boy',
        dob: dob,
        age: tPdf ? tPdf.calcAgeYears(dob, tour.from_date) : null,
        parentMobile: m.parentMobile || '',
        bloodGroup: m.bloodGroup || '',
        photoPath: '',
        consent: Boolean(meta.consent),
        feePaid: Boolean(meta.feePaid),
        medicalNote: meta.medicalNote || m.medicalNote || '',
        altEmergencyPhone: meta.altEmergencyPhone || '',
        altEmergencyRel: meta.altEmergencyRel || '',
        emergencyVerified: Boolean(meta.emergencyVerified)
      });
    });

    students.sort(function (a, b) {
      const sc = String(a.std).localeCompare(String(b.std), 'en', { numeric: true });
      if (sc !== 0) return sc;
      const dc = String(a.div).localeCompare(String(b.div));
      if (dc !== 0) return dc;
      return String(a.name).localeCompare(String(b.name));
    });

    const staff = (td.duties || []).map(function (d) {
      const tr = d.staffId ? staffById[d.staffId] : null;
      return {
        id: d.id,
        staffId: d.staffId || '',
        name: tr ? pickBi(tr.name_en, tr.name_gu) : (d.name || '—'),
        designation: tr ? pickBi(tr.designation_en, tr.designation_gu) : (d.designation || 'શિક્ષક'),
        gender: tr && tr.gender ? tr.gender : (d.gender || 'Male'),
        mobile: (tr && tr.mobile) ? tr.mobile : (d.mobile || ''),
        role: d.role || 'એસ્કોર્ટ શિક્ષક',
        busId: d.busId || ''
      };
    });

    const boysCount = students.filter(function (s) { return s.gender !== 'Girl'; }).length;
    const girlsCount = students.filter(function (s) { return s.gender === 'Girl'; }).length;
    const femaleStaffCount = staff.filter(function (t) { return t.gender === 'Female'; }).length;
    const minTeachers = students.length > 0 ? Math.max(1, Math.ceil(students.length / 15)) : 1;
    const leadStaff = staff.find(function (t) { return String(t.role || '').indexOf('કન્વીનર') !== -1; }) || staff[0] || null;

    return {
      students: students,
      boysCount: boysCount,
      girlsCount: girlsCount,
      staff: staff,
      femaleStaffCount: femaleStaffCount,
      minTeachers: minTeachers,
      ratioOk: staff.length >= minTeachers,
      ladyEscortOk: girlsCount === 0 || femaleStaffCount > 0,
      leadStaff: leadStaff
    };
  }

  /* ---------- BUS LAYOUT & AUTO-SEATING ENGINE ---------- */
  function buildBusLayout(bus) {
    const preset = (bus && bus.layoutPreset) || 'bus_2x3_52';
    const cap = Math.max(8, Math.min(70, Number(bus && bus.capacity) || 52));
    let leftCols = 2, rightCols = 3, rearSize = 5;
    if (preset === 'bus_2x2_40') { leftCols = 2; rightCols = 2; rearSize = 4; }
    else if (preset === 'mini_2x2_32') { leftCols = 2; rightCols = 2; rearSize = 4; }
    else if (preset === 'tempo_1x2_26') { leftCols = 1; rightCols = 2; rearSize = 4; }

    const perRow = leftCols + rightCols;
    const useRear = rearSize > 0 && cap > perRow + rearSize;
    const mainCap = useRear ? cap - rearSize : cap;
    const numRows = Math.ceil(mainCap / perRow);
    const rows = [];
    const allSeats = [];
    let seatNum = 1;

    for (let r = 0; r < numRows; r++) {
      const left = [], right = [];
      for (let c = 0; c < leftCols; c++) {
        if (seatNum > mainCap) break;
        const s = { seatNo: seatNum++, row: r, side: 'L', col: c };
        left.push(s); allSeats.push(s);
      }
      for (let c = 0; c < rightCols; c++) {
        if (seatNum > mainCap) break;
        const s = { seatNo: seatNum++, row: r, side: 'R', col: c };
        right.push(s); allSeats.push(s);
      }
      rows.push({ row: r, left: left, right: right });
    }
    const rearBench = [];
    if (useRear) {
      for (let c = 0; c < rearSize && seatNum <= cap; c++) {
        const s = { seatNo: seatNum++, row: numRows, side: 'REAR', col: c };
        rearBench.push(s); allSeats.push(s);
      }
    }
    return { capacity: allSeats.length, leftCols: leftCols, rightCols: rightCols, rows: rows, rearBench: rearBench, allSeats: allSeats };
  }

  function runAutoSeating(tour, resolved, splitMode) {
    const buses = tour.tour_data.buses || [];
    if (!buses.length) return {};
    const girls = resolved.students.filter(function (s) { return s.gender === 'Girl'; });
    const boys = resolved.students.filter(function (s) { return s.gender !== 'Girl'; });
    const assignments = {};

    // Distribute staff across buses
    const busStaff = {};
    buses.forEach(function (b) { busStaff[b.id] = []; });
    const unassignedStaff = [];
    resolved.staff.forEach(function (t) {
      if (t.busId && busStaff[t.busId]) busStaff[t.busId].push(t);
      else unassignedStaff.push(t);
    });
    unassignedStaff.forEach(function (t, i) {
      const target = buses[i % buses.length];
      busStaff[target.id].push(t);
    });

    let gIdx = 0, bIdx = 0;
    buses.forEach(function (b) {
      const layout = buildBusLayout(b);
      const busMap = {};
      const used = new Set();

      // 1. Place Teachers in front seats
      (busStaff[b.id] || []).forEach(function (tr) {
        const free = layout.allSeats.find(function (s) { return !used.has(s.seatNo); });
        if (free) {
          busMap[String(free.seatNo)] = { type: 'teacher', id: tr.id };
          used.add(free.seatNo);
        }
      });

      const freeSeats = layout.allSeats.filter(function (s) { return !used.has(s.seatNo); });
      if (splitMode === 'left_right') {
        const leftSeats = freeSeats.filter(function (s) { return s.side === 'L'; });
        const rightSeats = freeSeats.filter(function (s) { return s.side === 'R'; });
        const rearSeats = freeSeats.filter(function (s) { return s.side === 'REAR'; });
        leftSeats.forEach(function (s) {
          if (gIdx < girls.length) {
            busMap[String(s.seatNo)] = { type: 'student', id: girls[gIdx++].id };
            used.add(s.seatNo);
          }
        });
        rightSeats.forEach(function (s) {
          if (bIdx < boys.length) {
            busMap[String(s.seatNo)] = { type: 'student', id: boys[bIdx++].id };
            used.add(s.seatNo);
          }
        });
        const rem = rearSeats.concat(leftSeats, rightSeats).filter(function (s) { return !used.has(s.seatNo); });
        rem.forEach(function (s) {
          if (gIdx < girls.length) {
            busMap[String(s.seatNo)] = { type: 'student', id: girls[gIdx++].id };
            used.add(s.seatNo);
          } else if (bIdx < boys.length) {
            busMap[String(s.seatNo)] = { type: 'student', id: boys[bIdx++].id };
            used.add(s.seatNo);
          }
        });
      } else {
        // Front = Girls, Back = Boys
        freeSeats.forEach(function (s) {
          if (gIdx < girls.length) {
            busMap[String(s.seatNo)] = { type: 'student', id: girls[gIdx++].id };
            used.add(s.seatNo);
          } else if (bIdx < boys.length) {
            busMap[String(s.seatNo)] = { type: 'student', id: boys[bIdx++].id };
            used.add(s.seatNo);
          }
        });
      }
      assignments[b.id] = busMap;
    });
    return assignments;
  }

  function computeHalt(arr, dep) {
    if (!arr || !dep) return '';
    const a = arr.split(':').map(Number);
    const d = dep.split(':').map(Number);
    if (a.length !== 2 || d.length !== 2) return '';
    let m = (d[0] * 60 + d[1]) - (a[0] * 60 + a[1]);
    if (m <= 0) return '';
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return (h ? (h + ' ક.') : '') + (rem ? (' ' + rem + ' મિ.') : '');
  }

  /* ---------- v2.8.6 SAFETY HELPERS (EXPIRY ALERTS, CAPACITY, EMERGENCY SHEET PDF) ---------- */
  function getBusExpiryAlerts(bus, tourEndIso, gu) {
    const refIso = String(tourEndIso || todayIso()).slice(0, 10);
    const docs = [
      { key: 'rcExpiry',      gu: 'RC',      en: 'RC' },
      { key: 'insExpiry',     gu: 'વીમો',    en: 'Insurance' },
      { key: 'fitnessExpiry', gu: 'ફિટનેસ',  en: 'Fitness' },
      { key: 'permitExpiry',  gu: 'પરમીટ',   en: 'Permit' },
      { key: 'pucExpiry',     gu: 'PUC',     en: 'PUC' },
      { key: 'licenceExpiry', gu: 'લાયસન્સ', en: 'Driver Licence' }
    ];
    const alerts = [];
    docs.forEach(function (d) {
      const val = bus && bus[d.key] ? String(bus[d.key]).slice(0, 10) : '';
      if (val && /^\d{4}-\d{2}-\d{2}$/.test(val) && val <= refIso) {
        alerts.push({ key: d.key, label: gu ? d.gu : d.en, expiry: val });
      }
    });
    return alerts;
  }

  function getTourSafetyStats(tour, res, gu) {
    const td = tour.tour_data || {};
    const buses = td.buses || [];
    const totalSeats = buses.reduce(function (s, b) { return s + (Number(b.capacity) || 0); }, 0);
    const totalPeople = res.students.length + res.staff.length;
    const tourEnd = tour.to_date || tour.from_date || todayIso();
    const expiredDocs = [];
    buses.forEach(function (b) {
      getBusExpiryAlerts(b, tourEnd, gu).forEach(function (item) {
        expiredDocs.push({ busLabel: b.regNo || b.label || 'Bus', label: item.label, expiry: item.expiry });
      });
    });
    const consentDone = res.students.filter(function (s) { return s.consent; }).length;
    const verifiedDone = res.students.filter(function (s) { return s.emergencyVerified; }).length;
    const medicalCnt = res.students.filter(function (s) { return Boolean(s.medicalNote); }).length;
    const capacityShort = buses.length > 0 && totalPeople > totalSeats;
    return {
      totalSeats: totalSeats,
      totalPeople: totalPeople,
      capacityShort: capacityShort,
      expiredDocs: expiredDocs,
      consentDone: consentDone,
      verifiedDone: verifiedDone,
      medicalCnt: medicalCnt
    };
  }

  function currentTimeShort() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  async function exportEmergencyContactSheetPdf(tour, res, st) {
    const gu = isGu();
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      global.SS_UI.showToast(gu ? 'PDF એન્જિન લોડ થયું નથી.' : 'PDF engine unavailable.', 'error');
      return;
    }
    const td = tour.tour_data || {};
    const sc = (st && st.school) || {};
    const sName = pickBi(sc.school_name_en, sc.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
    const pName = pickBi(sc.principal_name_en, sc.principal_name_gu, '—');
    const pMob = sc.phone || sc.principal_mobile || '—';
    const dtTxt = global.SS_TOUR_PDF ? (global.SS_TOUR_PDF.fmtDateIN(tour.from_date) + (tour.to_date && tour.to_date !== tour.from_date ? (' - ' + global.SS_TOUR_PDF.fmtDateIN(tour.to_date)) : '')) : (tour.from_date || '—');
    const busMap = {};
    (td.buses || []).forEach(function (b) { busMap[b.id] = b.regNo || b.label || 'બસ'; });
    const slMap = computeSeatLookup(tour);

    const staffRows = (res.staff || []).map(function (t, i) {
      return '<tr><td><div class="pdf-cell">' + (i + 1) + '</div></td>' +
        '<td><div class="pdf-cell pdf-cell-left"><strong>' + esc(t.name) + '</strong> (' + esc(t.designation) + ')</div></td>' +
        '<td><div class="pdf-cell">' + esc(t.role) + '</div></td>' +
        '<td><div class="pdf-cell">' + esc(t.busId && busMap[t.busId] ? busMap[t.busId] : '—') + '</div></td>' +
        '<td><div class="pdf-cell"><strong>' + esc(t.mobile || '—') + '</strong></div></td></tr>';
    }).join('') || '<tr><td colspan="5"><div class="pdf-cell">—</div></td></tr>';

    const busRows = (td.buses || []).map(function (b, i) {
      return '<tr><td><div class="pdf-cell">' + (i + 1) + '</div></td>' +
        '<td><div class="pdf-cell"><strong>' + esc(b.regNo || b.label) + '</strong></div></td>' +
        '<td><div class="pdf-cell pdf-cell-left">' + esc(b.operator || '—') + '</div></td>' +
        '<td><div class="pdf-cell pdf-cell-left">' + esc(b.driverName || '—') + (b.licenceNo ? ('<br/><span style="font-size:8px;color:#475569;">Lic: ' + esc(b.licenceNo) + '</span>') : '') + '</div></td>' +
        '<td><div class="pdf-cell"><strong>' + esc(b.driverMobile || '—') + '</strong></div></td></tr>';
    }).join('') || '<tr><td colspan="5"><div class="pdf-cell">—</div></td></tr>';

    const medList = (res.students || []).filter(function (s) { return Boolean(s.medicalNote); });
    const medHtml = medList.length
      ? '<div style="margin:8px 0;padding:7px 10px;border:1.5px solid #DC2626;border-radius:8px;background:#FEF2F2;font-size:9px;color:#991B1B;">' +
          '<strong>🩺 ' + (gu ? 'વિશેષ આરોગ્ય / એલર્જી ધ્યાન યાદી (' + medList.length + '): ' : 'Medical / Allergy Watchlist (' + medList.length + '): ') + '</strong>' +
          medList.map(function (s) { return esc(s.name + ' (' + s.std + ') — ' + s.medicalNote); }).join(' &bull; ') +
        '</div>'
      : '';

    const perPage = 24;
    const stuChunks = [];
    for (let i = 0; i < Math.max(1, res.students.length); i += perPage) {
      stuChunks.push(res.students.slice(i, i + perPage));
    }

    const title = gu ? 'શાળા પ્રવાસ — કેન્દ્રીય કટોકટી સંપર્ક શીટ (Central Emergency Contact Sheet)' : 'SCHOOL TOUR — CENTRAL EMERGENCY CONTACT SHEET';
    const pages = [];

    pages.push({
      label: title + ' (1/' + (1 + stuChunks.length) + ')',
      html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:16px 18px;">' +
        '<div style="text-align:center;border-bottom:2px solid #B91C1C;padding-bottom:6px;margin-bottom:8px;">' +
          '<div style="font-size:14.5px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
          '<div style="font-size:9.5px;color:#334155;">' + esc(tour.tour_title || '') + ' &bull; ' + esc(dtTxt) + ' &bull; ' + esc((td.venues || []).join(', ')) + '</div>' +
          '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#B91C1C;color:#FFFFFF;font-size:10px;font-weight:700;">🆘 ' + esc(title) + '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px;">' +
          '<div style="border:1.5px solid #B91C1C;border-radius:8px;padding:6px;text-align:center;background:#FEF2F2;"><div style="font-size:8.5px;color:#991B1B;font-weight:700;">' + (gu ? 'પોલીસ / કટોકટી' : 'Police / SOS') + '</div><div style="font-size:14px;font-weight:800;color:#B91C1C;">112 / 100</div></div>' +
          '<div style="border:1.5px solid #0F766E;border-radius:8px;padding:6px;text-align:center;background:#F0FDFA;"><div style="font-size:8.5px;color:#0F766E;font-weight:700;">' + (gu ? 'એમ્બ્યુલન્સ' : 'Ambulance') + '</div><div style="font-size:14px;font-weight:800;color:#0F766E;">108</div></div>' +
          '<div style="border:1.5px solid #1E3A5F;border-radius:8px;padding:6px;text-align:center;background:#EEF4FA;"><div style="font-size:8.5px;color:#1E3A5F;font-weight:700;">' + (gu ? 'ચાઇલ્ડ હેલ્પલાઇન' : 'Childline') + '</div><div style="font-size:14px;font-weight:800;color:#1E3A5F;">1098</div></div>' +
          '<div style="border:1.5px solid #D97706;border-radius:8px;padding:6px;text-align:center;background:#FFFBEB;"><div style="font-size:8.5px;color:#92400E;font-weight:700;">' + (gu ? 'આચાર્યશ્રી સંપર્ક' : 'Principal Phone') + '</div><div style="font-size:10px;font-weight:700;color:#78350F;">' + esc(pName) + '<br/>' + esc(pMob) + '</div></div>' +
        '</div>' +
        medHtml +
        '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin:8px 0 4px;">👨‍🏫 ' + (gu ? '૧. પ્રવાસ એસ્કોર્ટ સ્ટાફ સંપર્ક યાદી' : '1. Escort Staff Contacts') + '</div>' +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;"><th style="width:6%;"><div class="pdf-cell">#</div></th><th style="width:34%;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'શિક્ષક / હોદ્દો' : 'Staff / Designation') + '</div></th><th style="width:24%;"><div class="pdf-cell">' + (gu ? 'ફરજ' : 'Duty') + '</div></th><th style="width:16%;"><div class="pdf-cell">' + (gu ? 'બસ' : 'Bus') + '</div></th><th style="width:20%;"><div class="pdf-cell">' + (gu ? 'મોબાઈલ' : 'Mobile') + '</div></th></tr></thead><tbody>' + staffRows + '</tbody></table>' +
        '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin:10px 0 4px;">🚌 ' + (gu ? '૨. બસ, ટ્રાવેલ્સ અને ડ્રાઇવર સંપર્ક યાદી' : '2. Bus & Driver Contacts') + '</div>' +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;"><th style="width:6%;"><div class="pdf-cell">#</div></th><th style="width:20%;"><div class="pdf-cell">' + (gu ? 'વાહન નં.' : 'Reg No') + '</div></th><th style="width:24%;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'ટ્રાવેલ્સ / ડેપો' : 'Operator') + '</div></th><th style="width:30%;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'ડ્રાઇવર / લાયસન્સ' : 'Driver / Licence') + '</div></th><th style="width:20%;"><div class="pdf-cell">' + (gu ? 'મોબાઈલ' : 'Mobile') + '</div></th></tr></thead><tbody>' + busRows + '</tbody></table>' +
      '</div></div>'
    });

    stuChunks.forEach(function (chunk, cIdx) {
      const sRows = chunk.length ? chunk.map(function (s, idx) {
        const sl = slMap[s.id] || {};
        const alt = [s.altEmergencyPhone, s.altEmergencyRel ? ('(' + s.altEmergencyRel + ')') : ''].filter(Boolean).join(' ');
        return '<tr>' +
          '<td><div class="pdf-cell">' + (cIdx * perPage + idx + 1) + '</div></td>' +
          '<td><div class="pdf-cell pdf-cell-left"><strong>' + esc(s.name) + '</strong></div></td>' +
          '<td><div class="pdf-cell">' + esc(s.std + (s.div ? ('-' + s.div) : '')) + (sl.seatNo ? (' / #' + sl.seatNo) : '') + '</div></td>' +
          '<td><div class="pdf-cell">' + esc(s.bloodGroup || '—') + '</div></td>' +
          '<td><div class="pdf-cell"><strong>' + esc(s.parentMobile || '—') + '</strong>' + (s.emergencyVerified ? ' ✓' : '') + '</div></td>' +
          '<td><div class="pdf-cell">' + esc(alt || '—') + '</div></td>' +
          '<td><div class="pdf-cell pdf-cell-left" style="font-size:8.2px;color:' + (s.medicalNote ? '#B91C1C' : '#64748B') + ';">' + esc(s.medicalNote || '—') + '</div></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7"><div class="pdf-cell">—</div></td></tr>';

      pages.push({
        label: title + ' (' + (cIdx + 2) + '/' + (1 + stuChunks.length) + ')',
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #1E3A5F;padding-bottom:5px;margin-bottom:8px;">' +
            '<strong style="font-size:11.5px;color:#1E3A5F;">👨‍🎓 ' + (gu ? '૩. વિદ્યાર્થી વાલી અને કટોકટી સંપર્ક યાદી' : '3. Student Parent & Emergency Contacts') + ' — ' + esc(tour.tour_title || '') + '</strong>' +
            '<span style="font-size:9px;color:#475569;">' + (cIdx + 2) + '/' + (1 + stuChunks.length) + '</span>' +
          '</div>' +
          '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
            '<th style="width:5%;"><div class="pdf-cell">#</div></th>' +
            '<th style="width:24%;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</div></th>' +
            '<th style="width:12%;"><div class="pdf-cell">' + (gu ? 'ધો. / સીટ' : 'Std / Seat') + '</div></th>' +
            '<th style="width:7%;"><div class="pdf-cell">' + (gu ? 'બ્લડ' : 'BG') + '</div></th>' +
            '<th style="width:17%;"><div class="pdf-cell">' + (gu ? 'મુખ્ય વાલી મો.' : 'Parent Mobile') + '</div></th>' +
            '<th style="width:17%;"><div class="pdf-cell">' + (gu ? 'વૈકલ્પિક સંપર્ક' : 'Alt Contact') + '</div></th>' +
            '<th style="width:18%;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'આરોગ્ય / એલર્જી' : 'Medical Note') + '</div></th>' +
          '</tr></thead><tbody>' + sRows + '</tbody></table>' +
        '</div></div>'
      });
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Tour_Emergency_Sheet_' + (tour.tour_title || 'Tour')) + '.pdf', { orientation: 'portrait' });
  }

  function stopQrCamera() {
    if (qrScanRaf) { cancelAnimationFrame(qrScanRaf); qrScanRaf = 0; }
    if (qrCameraStream) {
      try { qrCameraStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ }
      qrCameraStream = null;
    }
  }

  function playScanBeep(ok) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = ok ? 880 : 280;
      gain.gain.value = 0.14;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (ok ? 0.13 : 0.25));
      setTimeout(function () { try { ctx.close(); } catch (e) { /* ignore */ } }, 350);
    } catch (e) { /* ignore */ }
  }

  function computeSeatLookup(tour) {
    const out = {};
    const td = tour.tour_data || {};
    const buses = td.buses || [];
    const assigns = td.seatAssignments || {};
    buses.forEach(function (b) {
      const layout = buildBusLayout(b);
      const bm = assigns[b.id] || {};
      const byBench = {};
      layout.allSeats.forEach(function (s) {
        const occ = bm[String(s.seatNo)];
        if (!occ || occ.type !== 'student') return;
        const bk = s.side === 'REAR' ? 'REAR' : ('r' + s.row + '_' + s.side);
        if (!byBench[bk]) byBench[bk] = [];
        byBench[bk].push({ seatNo: s.seatNo, id: occ.id });
      });
      Object.keys(byBench).forEach(function (bk) {
        const grp = byBench[bk];
        grp.forEach(function (item, idx) {
          let buddyId = '';
          if (grp.length > 1) {
            buddyId = (idx + 1 < grp.length) ? grp[idx + 1].id : grp[idx - 1].id;
          }
          out[item.id] = { busId: b.id, busReg: b.regNo || b.label || '', seatNo: item.seatNo, buddyId: buddyId };
        });
      });
    });
    return out;
  }

  function computeTripFinancials(tour, res) {
    const td = tour.tour_data || {};
    const fee = Math.max(0, Number(td.defaultFee) || 0);
    const students = (res && res.students) || [];
    const paidCount = students.filter(function (s) { return s.feePaid; }).length;
    const expectedFees = students.length * fee;
    const collectedFees = paidCount * fee;
    const ledger = td.ledger || [];
    const extraIncomes = ledger.filter(function (x) { return x.kind === 'income'; });
    const expenses = ledger.filter(function (x) { return x.kind === 'expense'; });
    const extraIncSum = extraIncomes.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0);
    const totalExpense = expenses.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0);
    const totalIncome = collectedFees + extraIncSum;
    const balance = totalIncome - totalExpense;
    const perHead = students.length > 0 ? Math.round(totalExpense / students.length) : 0;
    return {
      fee: fee,
      paidCount: paidCount,
      expectedFees: expectedFees,
      collectedFees: collectedFees,
      extraIncomes: extraIncomes,
      expenses: expenses,
      extraIncSum: extraIncSum,
      totalIncome: totalIncome,
      totalExpense: totalExpense,
      balance: balance,
      perHead: perHead
    };
  }

  function cleanWaPhone(raw) {
    const d = String(raw || '').replace(/\D/g, '');
    if (d.length === 10) return '91' + d;
    if (d.length === 12 && d.indexOf('91') === 0) return d;
    return '';
  }

  function buildBroadcastText(tplId, tour, res, st, delayMins) {
    const sc = (st && st.school) || {};
    const sName = sc.school_name_gu || sc.school_name_en || 'શાળા';
    const td = tour.tour_data || {};
    const venues = (td.venues || []).join(', ') || tour.tour_title || 'પ્રવાસ સ્થળ';
    const now = new Date();
    const tStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const lead = res.leadStaff;
    const contactLine = lead && lead.mobile ? ('\n\n📞 ' + lead.name + ': ' + lead.mobile) : '';
    const hdr = '🚌 *' + sName + '*\n📌 *' + (tour.tour_title || 'શૈક્ષણિક પ્રવાસ') + '*\n🕒 સમય: ' + tStr + '\n\n';
    const guD = global.SS_TOUR_PDF ? global.SS_TOUR_PDF.toGuDigits : function (v) { return String(v); };

    if (tplId === 'departed') return hdr + 'નમસ્તે વાલીશ્રી,\nઅમારી શાળાના પ્રવાસની બસ તમામ વિદ્યાર્થીઓની હાજરી ગણતરી પૂર્ણ કરી શાળાએથી સુરક્ષિત પ્રસ્થાન કરી ચૂકી છે. સૌ બાળકો આનંદમાં છે.' + contactLine;
    if (tplId === 'halt') return hdr + 'નમસ્તે વાલીશ્રી,\nપ્રવાસ બસ નાસ્તા / વિરામ સ્ટોપ પર સુરક્ષિત રોકાઈ છે. તમામ વિદ્યાર્થીઓ કુશળ છે અને ટૂંક સમયમાં આગળ પ્રસ્થાન કરીશું.' + contactLine;
    if (tplId === 'reached') return hdr + 'નમસ્તે વાલીશ્રી,\nઅમે પ્રવાસના મુખ્ય સ્થળ *' + venues + '* ખાતે સુરક્ષિત પહોંચી ગયા છીએ. તમામ વિદ્યાર્થીઓ સુરક્ષિત અને ઉત્સાહમાં છે.' + contactLine;
    if (tplId === 'delayed') return hdr + 'નમસ્તે વાલીશ્રી,\nટ્રાફિક / રૂટ સંજોગોના કારણે બસ નિર્ધારિત સમય કરતા આશરે *' + guD(delayMins || 30) + ' મિનિટ* મોડી પહોંચવાની શક્યતા છે. સૌ બાળકો સંપૂર્ણ સુરક્ષિત છે.' + contactLine;
    if (tplId === 'returning') return hdr + 'નમસ્તે વાલીશ્રી,\nપ્રવાસ સુખદ રીતે પૂર્ણ કરી અમારી બસ તમામ વિદ્યાર્થીઓની ગણતરી સાથે *શાળા તરફ પરત આવવા* નીકળી ગઈ છે. અંદાજિત પરત સમય: ' + (td.returnTime || '—') + '.' + contactLine;
    return hdr + 'નમસ્તે વાલીશ્રી,\nપ્રવાસની બસ તમામ વિદ્યાર્થીઓ સાથે *શાળા કેમ્પસ ખાતે સુરક્ષિત પરત પહોંચી ગઈ છે.* વાલીશ્રીને વિનંતી કે પોતાના બાળકને શાળાએથી તેડી જવા પધારો.' + contactLine;
  }

  function buildStudentCardWaText(stu, sl, buddy, tour, res, st) {
    const sc = (st && st.school) || {};
    const sName = sc.school_name_gu || sc.school_name_en || 'શાળા';
    const td = tour.tour_data || {};
    const tPdf = global.SS_TOUR_PDF;
    const dtTxt = tPdf ? tPdf.fmtDateIN(tour.from_date) : (tour.from_date || '—');
    const lines = [
      '🚌 *' + sName + '*',
      '📌 *શૈક્ષણિક પ્રવાસ માહિતી કાર્ડ*',
      '',
      '👤 *વિદ્યાર્થી:* ' + stu.name,
      '🎓 *ધોરણ:* ' + (stu.std || '—') + (stu.div ? ('-' + stu.div) : '') + (stu.grNo ? (' (GR ' + stu.grNo + ')') : ''),
      '🗺️ *પ્રવાસ:* ' + (tour.tour_title || '—'),
      '📅 *તારીખ:* ' + dtTxt,
      '📍 *સ્થળ:* ' + ((td.venues || []).join(', ') || tour.tour_title || '—'),
      '🚌 *બસ નં.:* ' + ((sl && sl.busReg) || 'નક્કી થવાની બાકી'),
      '💺 *સીટ નં.:* ' + ((sl && sl.seatNo) ? String(sl.seatNo) : '—'),
      '🤝 *જોડીદાર:* ' + (buddy ? buddy.name : '—'),
      '⏰ *સમય:* પ્રસ્થાન ' + (td.departTime || '—') + ' | પરત ' + (td.returnTime || '—')
    ];
    if ((td.itemsToCarry || []).length) {
      lines.push('', '🎒 *સાથે લાવવાની વસ્તુઓ:*');
      td.itemsToCarry.slice(0, 5).forEach(function (it) { lines.push('• ' + it); });
    }
    if (res.leadStaff && res.leadStaff.mobile) {
      lines.push('', '📞 *પ્રવાસ કન્વીનર:* ' + res.leadStaff.name + ' (' + res.leadStaff.mobile + ')');
    }
    return lines.join('\n');
  }

  async function copyTourText(txt, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      global.SS_UI.showToast(okMsg, 'success');
    } catch (e) {
      global.SS_UI.showToast('Copy failed', 'error');
    }
  }

  async function hydrateTourPhotos(tour) {
    const photos = (tour && tour.tour_data && tour.tour_data.photos) || [];
    for (let i = 0; i < photos.length; i++) {
      const ph = photos[i];
      if (!ph.path || !global.SS_PHOTOS) continue;
      const el = document.getElementById('tr-photo-img-' + ph.id);
      if (!el) continue;
      const u = await global.SS_PHOTOS.getAssetDataUrl(ph.path);
      if (u && document.getElementById('tr-photo-img-' + ph.id)) {
        document.getElementById('tr-photo-img-' + ph.id).innerHTML = '<img src="' + u + '" style="width:100%;height:100%;object-fit:cover;" />';
      }
    }
  }

  function refresh() {
    stopQrCamera();
    if (hostEl) render(hostEl);
  }

  /* ==========================================================================
     MAIN RENDERER: SPACIOUS TOURS HUB OR SLIM WORKSPACE
     ========================================================================== */
  function render(container) {
    hostEl = container;
    ensureTourStyles();
    const st = global.SS_STORE.getState();
    if (!st) return;
    const gu = isGu();
    const tPdf = global.SS_TOUR_PDF;

    const tours = (st.school_tours || []).map(normalizeTour).sort(function (a, b) {
      return String(b.from_date || b.created_at || '').localeCompare(String(a.from_date || a.created_at || ''));
    });

    if (viewMode === 'workspace') {
      const activeTour = tours.find(function (t) { return t.id === activeTourId; });
      if (!activeTour) {
        viewMode = 'hub';
        activeTourId = '';
      } else {
        renderWorkspace(container, st, activeTour, tours, gu);
        bindEvents(container);
        if (activeSection === 'accounts') hydrateTourPhotos(activeTour);
        return;
      }
    }

    // SPACIOUS TOURS HUB
    const statusLbl = function (s) {
      if (s === 'APPROVED') return gu ? 'મંજૂર (Approved)' : 'Approved';
      if (s === 'COMPLETED') return gu ? 'પૂર્ણ (Done)' : 'Completed';
      return gu ? 'આયોજન (Planning)' : 'Planning';
    };

    const tilesHtml = tours.length
      ? '<div class="tr-hub-grid">' + tours.map(function (tr, idx) {
          const res = resolveTourRoster(tr, st);
          const col = TOUR_TILE_COLORS[idx % TOUR_TILE_COLORS.length];
          const dtTxt = tr.from_date ? (tPdf ? tPdf.fmtDateIN(tr.from_date) : tr.from_date) : (gu ? 'તારીખ બાકી' : 'Date TBD');
          return '<button type="button" class="tr-hub-tile" data-tr-act="open-tour" data-id="' + esc(tr.id) + '">' +
            '<div class="tr-hub-circle" style="background:' + col + ';">🚌</div>' +
            '<div class="tr-hub-name">' + esc(tr.tour_title || (gu ? 'શૈક્ષણિક પ્રવાસ' : 'School Tour')) + '</div>' +
            '<div class="tr-hub-pill">' + esc(dtTxt) + ' • ' + res.students.length + ' ' + (gu ? 'વિદ્યાર્થી' : 'Stu') + '</div>' +
            '<span class="badge ' + (tr.status === 'APPROVED' ? 'badge-success' : tr.status === 'COMPLETED' ? 'badge-navy' : 'badge-warn') + '" style="font-size:10.5px;">' + esc(statusLbl(tr.status)) + '</span>' +
          '</button>';
        }).join('') + '</div>'
      : '<div class="empty-inline-box"><div style="font-size:34px;">🚌</div><strong>' + (gu ? 'હજુ કોઈ શાળા પ્રવાસ બનાવેલ નથી' : 'No school tours planned yet') + '</strong><span class="field-hint">' + (gu ? 'નવો શૈક્ષણિક પ્રવાસ બનાવો — GR માંથી વિદ્યાર્થી, સ્ટાફ એસ્કોર્ટ, બસ બેઠક અને ૧૯-મુદ્દા DEO મંજૂરી PDF 1-ક્લિકમાં તૈયાર થશે.' : 'Create a school tour with GR student linking, staff escort ratio checks, bus seating & official 19-point DEO approval PDFs.') + '</span><button type="button" class="btn btn-teal btn-sm" data-tr-act="new-tour" style="margin-top:8px;">➕ ' + (gu ? 'પ્રથમ પ્રવાસ બનાવો' : 'Create First Tour') + '</button></div>';

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="tr-ws-bar" style="padding:14px 16px;">' +
          '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
            '<span style="font-size:20px;line-height:1;">🚌</span>' +
            '<h2 style="margin:0;font-size:16px;font-weight:700;color:#FFFFFF;line-height:1.25;">' + (gu ? 'શાળા પ્રવાસ સંચાલન' : 'School Tour Management') + '</h2>' +
          '</div>' +
          '<button type="button" class="btn btn-white-hero btn-sm" data-tr-act="new-tour" style="white-space:nowrap;">➕ ' + (gu ? 'નવો પ્રવાસ' : 'New Tour') + '</button>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🗺️</span><span>' + (gu ? 'આયોજિત પ્રવાસો (' + tours.length + ')' : 'School Tours (' + tours.length + ')') + '</span></h3></div>' +
            '<span class="badge badge-teal">GR ' + (gu ? 'લિંક + ૧૯-મુદ્દા PDF' : 'Linked + 19-Pt PDF') + '</span>' +
          '</div>' +
          '<div class="card-pad">' + tilesHtml + '</div>' +
        '</div>' +
      '</div>';

    bindEvents(container);
  }

  /* ==========================================================================
     TOUR WORKSPACE (SLIM HEADER + 4 FOCUSED SECTIONS)
     ========================================================================== */
  function renderWorkspace(container, st, tour, allTours, gu) {
    const res = resolveTourRoster(tour, st);
    const td = tour.tour_data || {};
    const tPdf = global.SS_TOUR_PDF;
    const listTours = Array.isArray(allTours) && allTours.length ? allTours : [tour];
    const buses = td.buses || [];
    const totalCap = buses.reduce(function (a, b) { return a + (Number(b.capacity) || 0); }, 0);
    const stopsCnt = (td.routeStops || []).length;
    const fin = computeTripFinancials(tour, res);
    const photosCnt = (td.photos || []).length;
    const dtShort = tour.from_date ? (tPdf ? tPdf.fmtDateIN(tour.from_date) : String(tour.from_date).slice(0, 10)) : (gu ? 'તારીખ બાકી' : 'Date TBD');
    const rosterWarn = res.students.length > 0 && (!res.ratioOk || !res.ladyEscortOk);

    const sections = [
      {
        id: 'details', icon: '🗺️', color: '#1E3A5F',
        title: gu ? 'વિગત અને રૂટ' : 'Details & Route',
        label: gu ? '૧. વિગત અને રૂટ' : '1. Details & Route',
        pill: stopsCnt > 0 ? (dtShort + ' • ' + stopsCnt + (gu ? ' સ્ટોપ' : ' stops')) : dtShort,
        warn: false
      },
      {
        id: 'roster', icon: '👨‍🎓', color: '#0F766E',
        title: gu ? 'વિદ્યાર્થી અને સ્ટાફ' : 'Students & Staff',
        label: gu ? '૨. વિદ્યાર્થી અને સ્ટાફ (' + res.students.length + ')' : '2. Students & Staff (' + res.students.length + ')',
        pill: (rosterWarn ? '⚠️ ' : '') + res.students.length + (gu ? ' વિદ્યાર્થી • ' : ' Stu • ') + res.staff.length + (gu ? ' સ્ટાફ' : ' Staff'),
        warn: rosterWarn
      },
      (function () {
        const sStats = getTourSafetyStats(tour, res, gu);
        const busWarn = sStats.capacityShort || sStats.expiredDocs.length > 0;
        const pTxt = !buses.length
          ? (gu ? 'બસ ઉમેરો' : 'Add Bus')
          : sStats.expiredDocs.length > 0
            ? ('⚠️ ' + sStats.expiredDocs.length + (gu ? ' કાગળ મુદત પૂર્ણ!' : ' Doc Expired!'))
            : sStats.capacityShort
              ? ('⚠️ ' + sStats.totalPeople + '/' + sStats.totalSeats + (gu ? ' સીટ ઓછી!' : ' Over Cap!'))
              : (buses.length + (gu ? ' બસ • ' : ' Bus • ') + totalCap + (gu ? ' સીટ' : ' seats'));
        return {
          id: 'seating', icon: '🚌', color: '#2563EB',
          title: gu ? 'બસ અને બેઠક' : 'Buses & Seating',
          label: gu ? '૩. બસ અને બેઠક (' + buses.length + ')' : '3. Buses & Seating (' + buses.length + ')',
          pill: pTxt,
          warn: busWarn
        };
      })(),
      {
        id: 'approval', icon: '📄', color: '#7C3AED',
        title: gu ? '૧૯-મુદ્દા મંજૂરી PDF' : '19-Pt Approval PDF',
        label: gu ? '૪. ૧૯-મુદ્દા મંજૂરી PDF' : '4. 19-Pt Approval PDF',
        pill: gu ? 'DEO ફાઈલ PDF' : 'Official DEO Pack',
        warn: false
      },
      {
        id: 'id_qr', icon: '🪪', color: '#D97706',
        title: gu ? 'ID કાર્ડ & હેડકાઉન્ટ' : 'ID Cards & Headcount',
        label: gu ? '૫. ID કાર્ડ & હેડકાઉન્ટ' : '5. ID Cards & Headcount',
        pill: gu ? 'QR & સુરક્ષા ID' : 'QR & Safety IDs',
        warn: false
      },
      {
        id: 'whatsapp', icon: '💬', color: '#15803D',
        title: gu ? 'WhatsApp & કાર્ડ' : 'WhatsApp & Cards',
        label: gu ? '૬. WhatsApp સંદેશ & કાર્ડ' : '6. WhatsApp & Trip Cards',
        pill: gu ? '૬ સંદેશ • PNG કાર્ડ' : '6 Alerts • PNG Cards',
        warn: false
      },
      {
        id: 'accounts', icon: '💰', color: '#BE123C',
        title: gu ? 'હિસાબ અને ફોટા' : 'Accounts & Photos',
        label: gu ? '૭. હિસાબ અને ફોટા' : '7. Accounts & Photos',
        pill: (fin.totalIncome > 0 || fin.totalExpense > 0)
          ? ('₹' + Math.round(fin.balance).toLocaleString('en-IN') + ' • ' + photosCnt + '/6 ' + (gu ? 'ફોટા' : 'Pics'))
          : (gu ? ('હિસાબ • ' + photosCnt + '/6 ફોટા') : ('Accounts • ' + photosCnt + '/6 Pics')),
        warn: false
      }
    ];

    // Row 1 (Always visible, identical to Class Management): [ ← બધા પ્રવાસ ] | [ 🚌 Selected પ્રવાસ ⌄ ]
    const topTourBar =
      '<div class="tr-ws-bar">' +
        '<div class="tr-ws-top-row">' +
          '<button type="button" class="btn btn-white-hero btn-sm" data-tr-act="back-hub" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'બધા પ્રવાસ' : 'All Tours') + '</button>' +
          '<select id="tr-tour-switch" class="tr-ws-select" aria-label="' + (gu ? 'પ્રવાસ પસંદ કરો' : 'Select Tour') + '">' +
            listTours.map(function (tr) {
              return '<option value="' + esc(tr.id) + '"' + (tr.id === tour.id ? ' selected' : '') + '>🚌 ' + esc(tr.tour_title || (gu ? 'શૈક્ષણિક પ્રવાસ' : 'Tour')) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
      '</div>';

    // 7-TILE TOUR MENU (when no section is currently open)
    if (!activeSection) {
      const statusTxt = tour.status === 'APPROVED'
        ? (gu ? 'મંજૂર (Approved)' : 'Approved')
        : tour.status === 'COMPLETED'
          ? (gu ? 'પૂર્ણ (Completed)' : 'Completed')
          : (gu ? 'આયોજન (Planning)' : 'Planning');

      const menuTilesHtml = sections.map(function (s) {
        return '<button type="button" class="tr-hub-tile" data-tr-act="open-sec" data-val="' + s.id + '">' +
          '<div class="tr-hub-circle" style="background:' + s.color + ';">' + s.icon + '</div>' +
          '<div class="tr-hub-name">' + esc(s.title) + '</div>' +
          '<div class="tr-hub-pill' + (s.warn ? ' is-warn' : '') + '">' + esc(s.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          topTourBar +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🚌</span><span>' + esc(tour.tour_title || (gu ? 'શાળા પ્રવાસ' : 'School Tour')) + '</span></h3></div>' +
              '<span class="badge ' + (tour.status === 'APPROVED' ? 'badge-success' : tour.status === 'COMPLETED' ? 'badge-navy' : 'badge-warn') + '">' + esc(statusTxt) + '</span>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="tr-hub-grid">' + menuTilesHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    // INSIDE A SECTION: Row 1 + Row 2 (← પ્રવાસ મેનુ | Section Dropdown) + Section Content
    let bodyHtml = '';
    if (activeSection === 'details') bodyHtml = buildDetailsHtml(tour, gu);
    else if (activeSection === 'roster') bodyHtml = buildRosterHtml(tour, res, st, gu);
    else if (activeSection === 'seating') bodyHtml = buildSeatingHtml(tour, res, gu);
    else if (activeSection === 'approval') bodyHtml = buildApprovalHtml(tour, res, st, gu);
    else if (activeSection === 'id_qr') bodyHtml = buildIdQrHtml(tour, res, gu);
    else if (activeSection === 'whatsapp') bodyHtml = buildWhatsappHtml(tour, res, st, gu);
    else bodyHtml = buildAccountsHtml(tour, res, gu);

    container.innerHTML =
      '<div class="stack-md">' +
        topTourBar +
        '<div class="tr-sec-bar">' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="back-tour-menu" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'પ્રવાસ મેનુ' : 'Tour Menu') + '</button>' +
          '<select id="tr-sec-switch" class="tr-sec-select" aria-label="' + (gu ? 'પ્રવાસ વિભાગ' : 'Tour Section') + '">' +
            sections.map(function (s) {
              return '<option value="' + s.id + '"' + (s.id === activeSection ? ' selected' : '') + '>' + s.icon + ' ' + esc(s.label) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        bodyHtml +
      '</div>';
  }

  /* ---------- SECTION 1: DETAILS & DAY-TO-DAY ROUTE ---------- */
  function buildDetailsHtml(tour, gu) {
    const td = tour.tour_data;
    const tPdf = global.SS_TOUR_PDF;
    const days = tPdf ? tPdf.calcDays(tour.from_date, tour.to_date) : 1;

    // 15-day advance DEO notice indicator
    let noticeBadge = '';
    if (tour.from_date) {
      const f = String(tour.from_date).slice(0, 10).split('-').map(Number);
      const t = todayIso().split('-').map(Number);
      const diff = Math.round((Date.UTC(f[0], f[1] - 1, f[2]) - Date.UTC(t[0], t[1] - 1, t[2])) / 86400000);
      const reqDays = td.tourScope === 'out-of-state' ? 30 : td.tourScope === 'foreign' ? 60 : 15;
      if (diff >= reqDays) noticeBadge = '<span class="badge badge-success">✓ ' + (gu ? (diff + ' દિવસ બાકી (નિયમ ' + reqDays + ' દિન)') : (diff + 'd ahead (Min ' + reqDays + 'd)')) + '</span>';
      else if (diff >= 0) noticeBadge = '<span class="badge badge-warn">⚠️ ' + (gu ? (diff + ' દિવસ બાકી — ' + reqDays + ' દિન અગાઉ મંજૂરી જરૂરી') : (diff + 'd left — ' + reqDays + 'd advance notice required')) + '</span>';
    }

    const stops = td.routeStops || [];
    const stopRows = stops.length ? stops.map(function (s, idx) {
      return '<tr>' +
        '<td class="text-center"><strong>' + (gu ? 'દિવસ ' : 'Day ') + (s.day || 1) + '</strong></td>' +
        '<td><strong>' + esc(s.place || '—') + '</strong>' + (s.notes ? ('<div class="field-hint">' + esc(s.notes) + '</div>') : '') + '</td>' +
        '<td class="text-center">' + esc(s.arrival || '—') + ' → ' + esc(s.departure || '—') + (s.halt ? ('<div class="field-hint">' + esc(s.halt) + '</div>') : '') + '</td>' +
        '<td class="text-right" style="white-space:nowrap;">' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="move-stop" data-id="' + idx + '" data-val="-1"' + (idx === 0 ? ' disabled' : '') + '>↑</button> ' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="move-stop" data-id="' + idx + '" data-val="1"' + (idx === stops.length - 1 ? ' disabled' : '') + '>↓</button> ' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="edit-stop" data-id="' + esc(s.id) + '">✏️</button> ' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="del-stop" data-id="' + esc(s.id) + '">🗑️</button>' +
        '</td>' +
      '</tr>';
    }).join('') : '';

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🗺️</span><span>' + (gu ? 'પ્રવાસની મુખ્ય વિગતો' : 'Tour Details & Scope') + '</span></h3></div>' +
            '<div class="btn-row">' + noticeBadge +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="dup-tour">📋 ' + (gu ? 'કોપી કરો' : 'Duplicate') + '</button>' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="del-tour">🗑️ ' + (gu ? 'દૂર કરો' : 'Delete') + '</button>' +
            '</div>' +
          '</div>' +
          '<form id="form-tr-details" class="card-pad stack-md">' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રવાસનું નામ*' : 'Tour Title*') + '</label><input type="text" id="td-title" class="input-control" value="' + esc(tour.tour_title) + '" placeholder="દા.ત. સોમનાથ – દ્વારકા શૈક્ષણિક પ્રવાસ" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રવાસ પ્રકાર (DEO નિયમ)' : 'Tour Scope') + '</label><select id="td-scope" class="select-control">' +
                '<option value="state"' + (td.tourScope === 'state' ? ' selected' : '') + '>રાજ્યમાં (ગુજરાત અંદર — 15 દિન અગાઉ)</option>' +
                '<option value="out-of-state"' + (td.tourScope === 'out-of-state' ? ' selected' : '') + '>રાજ્ય બહાર (30 દિન અગાઉ)</option>' +
                '<option value="foreign"' + (td.tourScope === 'foreign' ? ' selected' : '') + '>વિદેશ પ્રવાસ (60 દિન અગાઉ)</option>' +
              '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ (Status)' : 'Status') + '</label><select id="td-status" class="select-control">' +
                '<option value="PLANNING"' + (tour.status === 'PLANNING' ? ' selected' : '') + '>' + (gu ? 'આયોજન (Planning)' : 'Planning') + '</option>' +
                '<option value="APPROVED"' + (tour.status === 'APPROVED' ? ' selected' : '') + '>' + (gu ? 'મંજૂર (Approved)' : 'Approved') + '</option>' +
                '<option value="COMPLETED"' + (tour.status === 'COMPLETED' ? ' selected' : '') + '>' + (gu ? 'પૂર્ણ (Completed)' : 'Completed') + '</option>' +
              '</select></div>' +
            '</div>' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રસ્થાન તારીખ*' : 'Start Date*') + '</label><input type="date" id="td-from" class="input-control" value="' + esc(tour.from_date ? String(tour.from_date).slice(0, 10) : '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'પરત તારીખ (' + days + ' દિવસ)' : 'End Date (' + days + 'd)') + '</label><input type="date" id="td-to" class="input-control" value="' + esc(tour.to_date ? String(tour.to_date).slice(0, 10) : '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રસ્થાન સમય' : 'Depart Time') + '</label><input type="time" id="td-dep" class="input-control" value="' + esc(td.departTime || '06:00') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'પરત સમય' : 'Return Time') + '</label><input type="time" id="td-ret" class="input-control" value="' + esc(td.returnTime || '20:00') + '" /></div>' +
            '</div>' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'જિલ્લો (ગુજરાત)' : 'District (Gujarat)') + '</label>' +
                '<select id="td-dist" class="select-control"><option value="">— પસંદ કરો —</option>' +
                  GUJARAT_DISTRICTS.map(function (d) { return '<option value="' + esc(d) + '"' + ((tour.district || td.district) === d ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'તાલુકો' : 'Taluka') + '</label><input type="text" id="td-tal" class="input-control" value="' + esc(td.taluka || '') + '" placeholder="દા.ત. સુઈગામ / થરાદ" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'વાલી બેઠક તારીખ' : 'Parent Meeting Date') + '</label><input type="date" id="td-pmeet" class="input-control" value="' + esc(td.parentMeetingDate || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી ફાળો (₹)' : 'Default Fee (₹)') + '</label><input type="number" id="td-fee" min="0" class="input-control fin-num" value="' + esc(td.defaultFee || 0) + '" /></div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'મુલાકાતના સ્થળો (અલ્પવિરામથી અલગ)' : 'Places / Venues (comma separated)') + '</label><input type="text" id="td-venues" class="input-control" value="' + esc((td.venues || []).join(', ')) + '" placeholder="દા.ત. સોમનાથ, ગીર, દ્વારકા" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'જોખમી સ્થળ (બોટિંગ / રોપ-વે)?' : 'Risky Venue (Boating / Ropeway)?') + '</label>' +
                '<div style="display:grid;grid-template-columns:120px 1fr;gap:6px;">' +
                  '<select id="td-risky" class="select-control"><option value="no"' + (td.riskyVenue !== 'yes' ? ' selected' : '') + '>ના (સુરક્ષિત)</option><option value="yes"' + (td.riskyVenue === 'yes' ? ' selected' : '') + '>હા</option></select>' +
                  '<input type="text" id="td-risky-note" class="input-control" value="' + esc(td.riskyVenueNote || '') + '" placeholder="' + (gu ? 'જો હા, તો સુરક્ષા વિગત' : 'Safety note if yes') + '" />' +
                '</div></div>' +
            '</div>' +
            '<div class="field-group"><label class="field-label">🎒 ' + (gu ? 'વિદ્યાર્થીએ સાથે લાવવાની વસ્તુઓ (અલ્પવિરામથી અલગ — WhatsApp & PNG કાર્ડમાં આવશે)' : 'Items Students Must Carry (comma separated — for WhatsApp & PNG Cards)') + '</label>' +
              '<input type="text" id="td-items" class="input-control" value="' + esc((td.itemsToCarry || []).join(', ')) + '" placeholder="શાળા ઓળખપત્ર (ID Card), પાણીની બોટલ, ટોપી, નાસ્તો" /></div>' +
            '<div style="display:flex;justify-content:flex-end;">' +
              '<button type="submit" class="btn btn-teal">💾 ' + (gu ? 'વિગતો સેવ કરો' : 'Save Tour Details') + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +

        // Day-to-Day Route Stops Builder
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📍</span><span>' + (gu ? 'પ્રતિદિન (Day-to-Day) રૂટ અને સમયપત્રક (' + stops.length + ')' : 'Day-to-Day Route Schedule (' + stops.length + ')') + '</span></h3></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-tr-act="add-stop">➕ ' + (gu ? 'સ્ટોપ ઉમેરો' : 'Add Stop') + '</button>' +
          '</div>' +
          '<div class="card-pad">' +
            (stops.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">' + (gu ? 'દિવસ' : 'Day') + '</th><th>' + (gu ? 'સ્થળ / વિગત' : 'Place / Notes') + '</th><th class="text-center">' + (gu ? 'સમય / રોકાણ' : 'Timing / Halt') + '</th><th class="text-right">' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + stopRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:24px;">📍</div><strong>' + (gu ? 'હજુ કોઈ રૂટ સ્ટોપ ઉમેરેલ નથી' : 'No route stops added yet') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SECTION 2: GR + MANUAL STUDENTS & STAFF ESCORTS ---------- */
  function buildRosterHtml(tour, res, st, gu) {
    const busMap = {};
    (tour.tour_data.buses || []).forEach(function (b) { busMap[b.id] = b.regNo || b.label || 'બસ'; });

    const sStats = getTourSafetyStats(tour, res, gu);
    const allConsentOk = res.students.length > 0 && sStats.consentDone === res.students.length;
    const complianceBar =
      '<div class="card" style="border-left:4px solid ' + (res.ratioOk && res.ladyEscortOk ? 'var(--success-600)' : 'var(--warn-600)') + ';">' +
        '<div class="card-pad" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div class="btn-row">' +
            '<span class="badge badge-navy">👨‍🎓 ' + (gu ? 'વિદ્યાર્થી: ' : 'Students: ') + res.students.length + ' (' + (gu ? 'કુ.' : 'B:') + res.boysCount + ' • ' + (gu ? 'ક.' : 'G:') + res.girlsCount + ')</span>' +
            '<span class="badge ' + (res.ratioOk ? 'badge-success' : 'badge-danger') + '">' + (res.ratioOk ? '✓ ' : '⚠️ ') + (gu ? 'સ્ટાફ (15:1): ' : 'Staff (15:1): ') + res.staff.length + ' / ' + res.minTeachers + '</span>' +
            '<span class="badge ' + (res.ladyEscortOk ? 'badge-success' : 'badge-danger') + '">' + (res.ladyEscortOk ? '✓ ' : '⚠️ ') + (gu ? 'મહિલા એસ્કોર્ટ: ' : 'Lady Escort: ') + res.femaleStaffCount + (res.girlsCount > 0 && res.femaleStaffCount === 0 ? (gu ? ' (ફરજિયાત!)' : ' (Required!)') : '') + '</span>' +
            '<span class="badge ' + (allConsentOk ? 'badge-success' : 'badge-warn') + '">📝 ' + (gu ? 'સંમતિ: ' : 'Consent: ') + sStats.consentDone + '/' + res.students.length + '</span>' +
            '<span class="badge ' + (sStats.verifiedDone === res.students.length && res.students.length > 0 ? 'badge-success' : 'badge-muted') + '">📞 ' + (gu ? 'ચકાસાયેલ સંપર્ક: ' : 'Verified Contacts: ') + sStats.verifiedDone + '/' + res.students.length + '</span>' +
            (sStats.medicalCnt > 0 ? ('<span class="badge badge-danger">🩺 ' + (gu ? 'આરોગ્ય નોંધ: ' : 'Medical Notes: ') + sStats.medicalCnt + '</span>') : '') +
          '</div>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="pdf-emergency-sheet">🆘 ' + (gu ? 'કટોકટી સંપર્ક શીટ PDF' : 'Emergency Contact Sheet PDF') + '</button>' +
        '</div>' +
      '</div>';

    const stuRows = res.students.map(function (s, idx) {
      return '<tr>' +
        '<td class="text-center"><strong>' + (idx + 1) + '</strong></td>' +
        '<td><strong>' + esc(s.name) + '</strong><div class="field-hint">' +
          (s.source === 'gr' ? ('GR ' + esc(s.grNo || '—')) : (gu ? 'મેન્યુઅલ' : 'Manual')) +
          ' • ' + (gu ? 'ધો. ' : 'Std ') + esc(s.std + (s.div ? ('-' + s.div) : '')) +
          ' • ' + (s.gender === 'Girl' ? (gu ? 'કન્યા' : 'Girl') : (gu ? 'કુમાર' : 'Boy')) +
          (s.parentMobile ? (' • 📞 ' + esc(s.parentMobile) + (s.emergencyVerified ? ' ✓' : '')) : '') +
          (s.altEmergencyPhone ? (' • Alt: ' + esc(s.altEmergencyPhone)) : '') +
          (s.medicalNote ? ('<div style="color:#B91C1C;font-weight:700;margin-top:2px;">🩺 ' + esc(s.medicalNote) + '</div>') : '') +
        '</div></td>' +
        '<td class="text-center">' + (s.age != null ? ('<span class="badge badge-teal">' + s.age + ' ' + (gu ? 'વ.' : 'y') + '</span>') : '—') + '</td>' +
        '<td class="text-center"><button type="button" class="badge ' + (s.consent ? 'badge-success' : 'badge-muted') + '" style="cursor:pointer;border:none;" data-tr-act="toggle-consent" data-id="' + esc(s.id) + '">' + (s.consent ? (gu ? '✓ સંમતિ' : '✓ Yes') : (gu ? '○ બાકી' : '○ Pending')) + '</button></td>' +
        '<td class="text-center"><button type="button" class="badge ' + (s.feePaid ? 'badge-success' : 'badge-warn') + '" style="cursor:pointer;border:none;" data-tr-act="toggle-fee" data-id="' + esc(s.id) + '">' + (s.feePaid ? '₹ ✓' : '₹ ○') + '</button></td>' +
        '<td class="text-right" style="white-space:nowrap;"><button type="button" class="btn ' + (s.medicalNote ? 'btn-teal' : 'btn-outline') + ' btn-sm" data-tr-act="edit-med" data-id="' + esc(s.id) + '" title="' + esc(s.medicalNote || (gu ? 'આરોગ્ય / એલર્જી નોંધ' : 'Medical / Allergy Note')) + '">🩺</button> <button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="remove-stu" data-id="' + esc(s.id) + '" data-val="' + s.source + '">🗑️</button></td>' +
      '</tr>';
    }).join('');

    const stfRows = res.staff.map(function (t, idx) {
      return '<tr>' +
        '<td class="text-center"><strong>' + (idx + 1) + '</strong></td>' +
        '<td><strong>' + esc(t.name) + '</strong><div class="field-hint">' + esc(t.designation) + ' • ' + (t.gender === 'Female' ? (gu ? 'મહિલા' : 'Female') : (gu ? 'પુરુષ' : 'Male')) + (t.mobile ? (' • 📞 ' + esc(t.mobile)) : '') + '</div></td>' +
        '<td><span class="badge badge-teal">' + esc(t.role) + '</span>' + (t.busId && busMap[t.busId] ? (' <span class="badge badge-navy">' + esc(busMap[t.busId]) + '</span>') : '') + '</td>' +
        '<td class="text-right"><button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="del-duty" data-id="' + esc(t.id) + '">🗑️</button></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        complianceBar +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>👨‍🎓</span><span>' + (gu ? 'પ્રવાસમાં ભાગ લેનાર વિદ્યાર્થીઓ (' + res.students.length + ')' : 'Participating Students (' + res.students.length + ')') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="pick-gr-students">🏫 ' + (gu ? 'GR માંથી ઉમેરો' : 'Pick from GR') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="add-manual-stu">➕ ' + (gu ? 'મેન્યુઅલ ઉમેરો' : 'Add Manual') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (res.students.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">#</th><th>' + (gu ? 'વિદ્યાર્થી / ધોરણ / મોબાઈલ' : 'Student / Class / Mobile') + '</th><th class="text-center">' + (gu ? 'ઉંમર' : 'Age') + '</th><th class="text-center">' + (gu ? 'વાલી સંમતિ' : 'Consent') + '</th><th class="text-center">' + (gu ? 'ફાળો' : 'Fee') + '</th><th class="text-right">' + (gu ? 'દૂર' : 'Del') + '</th></tr></thead><tbody>' + stuRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:26px;">👨‍🎓</div><strong>' + (gu ? 'GR માંથી વિદ્યાર્થીઓ પસંદ કરો અથવા મેન્યુઅલ ઉમેરો' : 'Pick students from GR or add manually') + '</strong></div>') +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>👨‍🏫</span><span>' + (gu ? 'સાથે જોડાનાર શૈક્ષણિક સ્ટાફ અને ફરજ (' + res.staff.length + ')' : 'Escort Staff & Duties (' + res.staff.length + ')') + '</span></h3></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-tr-act="add-duty">➕ ' + (gu ? 'શિક્ષક ફરજ ઉમેરો' : 'Add Escort Duty') + '</button>' +
          '</div>' +
          '<div class="card-pad">' +
            (res.staff.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">#</th><th>' + (gu ? 'શિક્ષક / હોદ્દો / મોબાઈલ' : 'Staff / Designation / Mobile') + '</th><th>' + (gu ? 'ફરજ અને બસ' : 'Duty & Bus') + '</th><th class="text-right">' + (gu ? 'દૂર' : 'Del') + '</th></tr></thead><tbody>' + stfRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:24px;">👨‍🏫</div><strong>' + (gu ? 'હજુ કોઈ એસ્કોર્ટ શિક્ષક ઉમેરેલ નથી' : 'No escort staff assigned yet') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SECTION 3: BUSES & INTERACTIVE SEAT MAP ---------- */
  function buildSeatingHtml(tour, res, gu) {
    const td = tour.tour_data;
    const buses = td.buses || [];
    const stuById = {}; res.students.forEach(function (s) { stuById[s.id] = s; });
    const stfById = {}; res.staff.forEach(function (t) { stfById[t.id] = t; });

    if (!activeBusId || !buses.some(function (b) { return b.id === activeBusId; })) {
      activeBusId = buses[0] ? buses[0].id : '';
    }
    const activeBus = buses.find(function (b) { return b.id === activeBusId; }) || null;
    const locked = Boolean(td.seatingLocked);

    const busCards = buses.map(function (b) {
      const isAct = activeBus && b.id === activeBus.id;
      return '<div class="ops-alert-card" style="border-color:' + (isAct ? 'var(--navy-700)' : '#E2E8F0') + ';background:' + (isAct ? '#F8FAFC' : '#FFFFFF') + ';">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<div>' +
            '<strong>🚌 ' + esc(b.regNo || b.label || 'Bus') + '</strong> ' +
            '<span class="badge badge-navy">' + esc(b.capacity || 52) + ' ' + (gu ? 'સીટ' : 'Seats') + '</span> ' +
            (b.hasFireSafety !== false ? '<span class="badge badge-success">🧯 Fire</span> ' : '<span class="badge badge-danger">No Fire</span> ') +
            (b.hasGps !== false ? '<span class="badge badge-teal">📡 GPS</span> ' : '') +
            (function () {
              const exps = getBusExpiryAlerts(b, tour.to_date || tour.from_date || todayIso(), gu);
              if (!exps.length) return '';
              return '<span class="badge badge-danger">⚠️ ' + esc(exps.map(function (x) { return x.label + ' (' + x.expiry + ')'; }).join(', ')) + (gu ? ' મુદત પૂર્ણ!' : ' Expired!') + '</span>';
            })() +
            '<div class="field-hint">' + esc([b.operator, b.driverName ? ('ડ્રાઇવર: ' + b.driverName) : '', b.driverMobile ? ('📞 ' + b.driverMobile) : ''].filter(Boolean).join(' • ')) + '</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn ' + (isAct ? 'btn-teal' : 'btn-outline') + ' btn-sm" data-tr-act="sel-bus" data-id="' + esc(b.id) + '">' + (gu ? 'સીટ મેપ' : 'Seat Map') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-tr-act="edit-bus" data-id="' + esc(b.id) + '">✏️</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="del-bus" data-id="' + esc(b.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    let seatMapHtml = '';
    if (activeBus) {
      const layout = buildBusLayout(activeBus);
      const busMap = (td.seatAssignments && td.seatAssignments[activeBus.id]) || {};
      const seatedStuIds = new Set();
      Object.keys(td.seatAssignments || {}).forEach(function (bid) {
        const bm = td.seatAssignments[bid] || {};
        Object.keys(bm).forEach(function (k) {
          if (bm[k] && bm[k].type === 'student') seatedStuIds.add(bm[k].id);
        });
      });
      const unseated = res.students.filter(function (s) { return !seatedStuIds.has(s.id); });

      const renderSeatBtn = function (sObj) {
        const k = String(sObj.seatNo);
        const occ = busMap[k];
        let cls = '';
        let nm = gu ? 'ખાલી' : 'Empty';
        let sub = '';
        if (occ && occ.type === 'teacher') {
          const tr = stfById[occ.id];
          cls = 'is-teacher';
          nm = tr ? tr.name.split(/\s+/).slice(0, 2).join(' ') : 'Staff';
          sub = gu ? 'સ્ટાફ' : 'Staff';
        } else if (occ) {
          const stObj = stuById[occ.id];
          if (stObj) {
            cls = stObj.gender === 'Girl' ? 'is-girl' : 'is-boy';
            nm = stObj.name.split(/\s+/).slice(0, 2).join(' ');
            sub = 'ધો.' + stObj.std;
          }
        }
        const selCls = selectedSeatKey === k ? ' is-selected' : '';
        return '<button type="button" class="tr-seat-btn ' + cls + selCls + '" data-tr-act="tap-seat" data-id="' + k + '">' +
          '<span style="font-size:10px;font-weight:700;">#' + sObj.seatNo + (sub ? (' · ' + esc(sub)) : '') + '</span>' +
          '<span style="font-size:10.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">' + esc(nm) + '</span>' +
        '</button>';
      };

      const rowsHtml = layout.rows.map(function (row) {
        return '<div style="display:grid;grid-template-columns:' + layout.leftCols + 'fr 24px ' + layout.rightCols + 'fr;gap:6px;margin-bottom:6px;align-items:center;">' +
          '<div style="display:grid;grid-template-columns:repeat(' + layout.leftCols + ',1fr);gap:5px;">' + row.left.map(renderSeatBtn).join('') + '</div>' +
          '<div style="text-align:center;font-size:10px;color:#94A3B8;font-weight:700;">R' + (row.row + 1) + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(' + layout.rightCols + ',1fr);gap:5px;">' + row.right.map(renderSeatBtn).join('') + '</div>' +
        '</div>';
      }).join('') +
      (layout.rearBench.length
        ? ('<div style="margin-top:8px;padding-top:8px;border-top:1.5px dashed #94A3B8;display:grid;grid-template-columns:repeat(' + layout.rearBench.length + ',1fr);gap:5px;">' + layout.rearBench.map(renderSeatBtn).join('') + '</div>')
        : '');

      seatMapHtml =
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>💺</span><span>' + esc(activeBus.regNo || activeBus.label || 'બસ') + ' — ' + (gu ? 'ઇન્ટરેક્ટિવ બેઠક નકશો' : 'Interactive Seat Map') + '</span></h3>' +
            '<p class="card-subtitle">' + (selectedSeatKey ? (gu ? ('સીટ #' + selectedSeatKey + ' પસંદ છે — અદલાબદલી કરવા બીજી કોઈપણ સીટ પર ક્લિક કરો.') : ('Seat #' + selectedSeatKey + ' selected — tap another seat to swap.')) : (gu ? 'કોઈપણ 2 સીટ અદલાબદલી કરવા એક પછી એક ક્લિક કરો.' : 'Tap any 2 seats to swap positions.')) + '</p></div>' +
            '<div class="btn-row">' +
              '<select id="tr-split-mode" class="select-control" style="height:34px;width:auto;font-size:12px;">' +
                '<option value="left_right"' + (seatSplitMode === 'left_right' ? ' selected' : '') + '>' + (gu ? 'કન્યા ડાબી / કુમાર જમણી' : 'Girls Left / Boys Right') + '</option>' +
                '<option value="front_back"' + (seatSplitMode === 'front_back' ? ' selected' : '') + '>' + (gu ? 'કન્યા આગળ / કુમાર પાછળ' : 'Girls Front / Boys Back') + '</option>' +
              '</select>' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="auto-seat"' + (locked ? ' disabled' : '') + '>⚡ ' + (gu ? 'ઓટો-સીટ' : 'Auto-Seat') + '</button>' +
              '<button type="button" class="btn ' + (locked ? 'btn-teal' : 'btn-outline') + ' btn-sm" data-tr-act="toggle-seat-lock">' + (locked ? '🔓' : '🔒') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-tr-act="pdf-seating">📄 ' + (gu ? 'બેઠક PDF' : 'Seating PDF') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-tr-act="pdf-stickers">🏷️ ' + (gu ? 'સીટ સ્ટીકર્સ PDF' : 'Seat Stickers') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            (unseated.length ? ('<div class="sub-box" style="font-size:12px;color:#B45309;font-weight:600;">⚠️ ' + (gu ? ('હજુ સીટ બાકી વિદ્યાર્થીઓ: ' + unseated.length + ' — ઓટો-સીટ દબાવો અથવા ખાલી સીટ પર ક્લિક કરો.') : (unseated.length + ' student(s) unseated — click Auto-Seat or tap an empty seat.')) + '</div>') : '') +
            '<div class="tr-bus-shell">' +
              '<div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;color:#1E3A5F;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #CBD5E1;"><span>🚪 ' + (gu ? 'પ્રવેશ દ્વાર (આગળ)' : 'Entry Door (Front)') + '</span><span>🛞 ' + (gu ? 'ડ્રાઇવર કેબિન' : 'Driver Cabin') + '</span></div>' +
              rowsHtml +
            '</div>' +
          '</div>' +
        '</div>';
    }

    const seatSafety = getTourSafetyStats(tour, res, gu);
    const safetyBannersHtml =
      (buses.length > 0
        ? (seatSafety.capacityShort
            ? '<div class="tt-banner tt-banner-err" style="font-size:12.5px;">❌ ' +
                (gu ? ('બસ સીટ ક્ષમતા ઓછી છે! કુલ મુસાફરો (' + res.students.length + ' વિદ્યાર્થી + ' + res.staff.length + ' સ્ટાફ = ' + seatSafety.totalPeople + ') માટે બધી બસની કુલ સીટ માત્ર ' + seatSafety.totalSeats + ' છે — વધુ ' + (seatSafety.totalPeople - seatSafety.totalSeats) + ' સીટ ઉમેરો.')
                    : ('Bus Capacity Exceeded! Total passengers (' + res.students.length + ' students + ' + res.staff.length + ' staff = ' + seatSafety.totalPeople + ') exceed total seats (' + seatSafety.totalSeats + ') by ' + (seatSafety.totalPeople - seatSafety.totalSeats) + '.')) +
              '</div>'
            : '<div class="tt-banner tt-banner-ok" style="font-size:12.5px;">✅ ' +
                (gu ? ('બસ સીટ ક્ષમતા ચકાસાયેલ (' + seatSafety.totalPeople + ' મુસાફરો / ' + seatSafety.totalSeats + ' કુલ સીટ • ' + (seatSafety.totalSeats - seatSafety.totalPeople) + ' ખાલી સીટ).')
                    : ('Bus Capacity Validated (' + seatSafety.totalPeople + ' passengers / ' + seatSafety.totalSeats + ' total seats • ' + (seatSafety.totalSeats - seatSafety.totalPeople) + ' spare).')) +
              '</div>')
        : '') +
      (seatSafety.expiredDocs.length > 0
        ? '<div class="tt-banner tt-banner-err" style="font-size:12.5px;">⚠️ ' +
            (gu ? ('વાહન / ડ્રાઇવર કાગળ મુદત ચેતવણી (પ્રવાસ તારીખ પહેલાં મુદત પૂર્ણ): ' + seatSafety.expiredDocs.map(function (d) { return d.busLabel + ' — ' + d.label + ' (' + d.expiry + ')'; }).join(' • '))
                : ('Vehicle / Driver Document Expiry Alert (Expires on/before tour): ' + seatSafety.expiredDocs.map(function (d) { return d.busLabel + ' — ' + d.label + ' (' + d.expiry + ')'; }).join(' • '))) +
          '</div>'
        : '');

    return (
      '<div class="stack-lg">' +
        safetyBannersHtml +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🚌</span><span>' + (gu ? 'પ્રવાસ બસ અને ડ્રાઇવર વિગત (' + buses.length + ')' : 'Tour Buses & Drivers (' + buses.length + ')') + '</span></h3></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-tr-act="add-bus">➕ ' + (gu ? 'બસ ઉમેરો' : 'Add Bus') + '</button>' +
          '</div>' +
          '<div class="card-pad">' +
            (buses.length ? ('<div class="stack-sm">' + busCards + '</div>') : '<div class="empty-inline-box"><div style="font-size:28px;">🚌</div><strong>' + (gu ? 'પહેલા બસ અને ડ્રાઇવરની વિગત ઉમેરો' : 'Add a bus & driver first') + '</strong></div>') +
          '</div>' +
        '</div>' +
        seatMapHtml +
      '</div>'
    );
  }

  /* ---------- SECTION 4: 19-POINT DEO APPROVAL PACK PDF ---------- */
  function buildApprovalHtml(tour, res, st, gu) {
    const td = tour.tour_data;
    const pm = td.packetMeta || {};
    const catalog = global.SS_TOUR_PDF ? global.SS_TOUR_PDF.DOC_CATALOG : [];
    if (!selectedDocIds) {
      selectedDocIds = catalog.filter(function (d) { return d.defaultOn; }).map(function (d) { return d.id; });
    }
    const selSet = new Set(selectedDocIds);

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🏛️</span><span>' + (gu ? 'DEO / કચેરી પત્રવ્યવહાર વિગતો' : 'DEO & Office Letterhead Metadata') + '</span></h3></div>' +
            '<button type="button" class="btn btn-teal btn-sm" data-tr-act="save-pmeta">💾 ' + (gu ? 'વિગત સેવ કરો' : 'Save Meta') + '</button>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'જાવક નંબર (Auto)' : 'Outward No. (Auto)') + '</label>' +
                '<div style="display:flex;gap:4px;"><input type="text" id="pm-outno" class="input-control fin-num" value="' + esc(pm.outwardNo || '') + '" placeholder="2026-27/01" /><button type="button" class="btn btn-soft btn-sm" data-tr-act="auto-outward" title="' + (gu ? 'ઓટો જાવક નં. લાવો' : 'Auto Outward No.') + '">⚡</button></div></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'જાવક તારીખ' : 'Outward Date') + '</label><input type="date" id="pm-outdt" class="input-control" value="' + esc(pm.outwardDate || todayIso()) + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'શાળાનો પ્રકાર' : 'School Type') + '</label><select id="pm-stype" class="select-control">' +
                '<option value="સરકારી"' + (!pm.schoolType || pm.schoolType === 'સરકારી' ? ' selected' : '') + '>સરકારી</option>' +
                '<option value="ગ્રાન્ટેડ"' + (pm.schoolType === 'ગ્રાન્ટેડ' ? ' selected' : '') + '>ગ્રાન્ટેડ</option>' +
                '<option value="સ્વનિર્ભર"' + (pm.schoolType === 'સ્વનિર્ભર' ? ' selected' : '') + '>સ્વનિર્ભર</option>' +
              '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'આચાર્ય મોબાઈલ નં.' : 'Principal Mobile') + '</label><input type="tel" id="pm-pmob" maxlength="10" class="input-control fin-num" value="' + esc(pm.principalMobile || '') + '" placeholder="10-digit mobile" /></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'સમિતિ પ્રકાર' : 'Governing Body') + '</label><select id="pm-gov" class="select-control">' +
                '<option value="smc"' + (pm.govBodyType === 'smc' ? ' selected' : '') + '>SMC (શાળા વ્યવસ્થાપન સમિતિ)</option>' +
                '<option value="smdc"' + (pm.govBodyType === 'smdc' ? ' selected' : '') + '>SMDC (માધ્યમિક/ઉ.મા.)</option>' +
                '<option value="trust"' + (pm.govBodyType === 'trust' ? ' selected' : '') + '>શાળા સંચાલક મંડળ</option>' +
              '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'ઠરાવ નં. / તારીખ' : 'Res. No. & Date') + '</label>' +
                '<div style="display:grid;grid-template-columns:70px 1fr;gap:5px;">' +
                  '<input type="text" id="pm-resno" class="input-control text-center" value="' + esc(pm.smcResNo || '૦૧') + '" />' +
                  '<input type="date" id="pm-resdt" class="input-control" value="' + esc(pm.smcResDate || todayIso()) + '" />' +
                '</div></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'DEO સંદર્ભ પત્રક્રમાંક' : 'DEO Circular Ref No.') + '</label><input type="text" id="pm-deoref" class="input-control" value="' + esc(pm.deoRefNo || (global.SS_TOUR_PDF && global.SS_TOUR_PDF.DEFAULT_DEO_REF) || '') + '" /></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'મંજૂરી કચેરી સરનામું (DEO / કમિશ્નર)' : 'DEO / Approving Office') + '</label><textarea id="pm-deo" rows="3" class="textarea-control">' + esc(pm.deoAddressee || '') + '</textarea></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થાનિક પોલીસ સ્ટેશન સરનામું' : 'Local Police Station') + '</label><textarea id="pm-pol" rows="3" class="textarea-control">' + esc(pm.policeStation || '') + '</textarea></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'RTO કચેરી સરનામું' : 'RTO Office Address') + '</label><textarea id="pm-rto" rows="3" class="textarea-control">' + esc(pm.rtoOffice || '') + '</textarea></div>' +
            '</div>' +
            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">💰 ' + (gu ? 'અંદાજિત બજેટ વિગતો (વૈકલ્પિક — બજેટ પત્રક PDF માટે ₹)' : 'Estimated Budget Heads (Optional — for Budget Estimate PDF)') + '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'શાળા ગ્રાન્ટ / દાન' : 'Grant / Donation') + '</label><input type="number" min="0" id="pm-bgrant" class="input-control fin-num" value="' + esc(pm.budgetGrant || '') + '" placeholder="0" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'બસ ભાડું / ટોલ' : 'Bus & Toll') + '</label><input type="number" min="0" id="pm-bbus" class="input-control fin-num" value="' + esc(pm.budgetBus || '') + '" placeholder="0" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'ભોજન / નાસ્તો' : 'Food & Water') + '</label><input type="number" min="0" id="pm-bfood" class="input-control fin-num" value="' + esc(pm.budgetFood || '') + '" placeholder="0" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રવેશ ટિકિટ' : 'Entry Tickets') + '</label><input type="number" min="0" id="pm-bentry" class="input-control fin-num" value="' + esc(pm.budgetEntry || '') + '" placeholder="0" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'રાત્રિરોકાણ' : 'Stay / Hall') + '</label><input type="number" min="0" id="pm-bstay" class="input-control fin-num" value="' + esc(pm.budgetStay || '') + '" placeholder="0" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'પરચુરણ / અન્ય' : 'Other / First-Aid') + '</label><input type="number" min="0" id="pm-bother" class="input-control fin-num" value="' + esc(pm.budgetOther || '') + '" placeholder="0" /></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📄</span><span>' + (gu ? 'સત્તાવાર 8-પેજ DEO પ્રવાસ દરખાસ્ત ફાઈલ + વધારાના પત્રકો PDF' : 'Official 8-Page DEO Tour Approval Pack + Extras PDF') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'દરખાસ્ત, ૧૪-મુદ્દા પરિશિષ્ટ-૧, વિદ્યાર્થી-સ્ટાફ યાદી અને ૪ અલગ પ્રમાણપત્રો — ઉપરાંત SMC ઠરાવ, રૂટ, પોલીસ/RTO અને 2-Up સંમતિ પત્રકો.' : 'Official 8-page DEO file with 14-point proposal, Parishisht-1, student/staff lists & 4 separate certificates, plus all extra forms.') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary btn-sm" data-tr-act="dl-deo-8page">📄 ' + (gu ? 'સત્તાવાર 8-પેજ DEO ફાઈલ PDF' : '8-Page DEO Pack PDF') + '</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="dl-approval-pack">📦 ' + (gu ? 'પસંદ કરેલ સંપૂર્ણ ફાઈલ PDF' : 'Selected Full Pack PDF') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="dl-single-doc" data-val="parent_consent">📋 ' + (gu ? '2-Up વાલી સંમતિ' : '2-Up Consents') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="dl-single-doc" data-val="ticket_age_list">🎟️ ' + (gu ? 'ઉંમર યાદી' : 'Age List') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-sm">' +
            catalog.map(function (d) {
              return '<label class="check-pill" style="justify-content:flex-start;width:100%;padding:8px 12px;">' +
                '<input type="checkbox" class="tr-doc-chk" value="' + esc(d.id) + '"' + (selSet.has(d.id) ? ' checked' : '') + ' /> ' +
                '<span style="font-weight:' + (d.official ? '700' : '500') + ';color:' + (d.official ? 'var(--navy-800)' : 'var(--text-muted)') + ';">' + esc(gu ? d.titleGu : d.titleEn) + '</span>' +
              '</label>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SECTION 5: SAFETY ID CARDS (WITH PARENT TOGGLE) & OFFLINE HEADCOUNT ---------- */
  function buildIdQrHtml(tour, res, gu) {
    const td = tour.tour_data;
    const buses = td.buses || [];
    const seatLookup = computeSeatLookup(tour);
    const cps = td.headcountCheckpoints || [];
    if (!activeCpId || !cps.some(function (c) { return c.id === activeCpId; })) {
      activeCpId = cps[0] ? cps[0].id : '';
    }
    const curCp = cps.find(function (c) { return c.id === activeCpId; }) || cps[0];
    const presMap = (curCp && curCp.present) || {};

    const targetStudents = res.students.filter(function (s) {
      if (hcBusFilter === 'all') return true;
      const sl = seatLookup[s.id];
      return sl && sl.busId === hcBusFilter;
    });
    const presentCnt = targetStudents.filter(function (s) { return Boolean(presMap[s.id]); }).length;
    const missingCnt = Math.max(0, targetStudents.length - presentCnt);

    const cpTabs = cps.map(function (c) {
      const pCnt = targetStudents.filter(function (s) { return Boolean(c.present && c.present[s.id]); }).length;
      return '<button type="button" class="filter-chip ' + (c.id === activeCpId ? 'active' : '') + '" data-tr-act="sel-cp" data-id="' + esc(c.id) + '">' +
        esc(c.label) + ' (' + pCnt + '/' + targetStudents.length + ')' +
      '</button>';
    }).join('');

    const stuRows = targetStudents.map(function (s, idx) {
      const isP = Boolean(presMap[s.id]);
      const sl = seatLookup[s.id] || {};
      const waPh = cleanWaPhone(s.parentMobile);
      return '<tr style="background:' + (isP ? '#F0FDF4' : '#FFF1F2') + ';">' +
        '<td class="text-center"><strong>' + (idx + 1) + '</strong></td>' +
        '<td><strong>' + esc(s.name) + '</strong><div class="field-hint">' + (gu ? 'ધો.' : 'Std ') + esc(s.std + (s.div ? ('-' + s.div) : '')) + (sl.seatNo ? (' • ' + (gu ? 'સીટ #' : 'Seat #') + sl.seatNo) : '') + (sl.busReg ? (' • ' + esc(sl.busReg)) : '') + '</div></td>' +
        '<td class="text-center"><button type="button" class="btn btn-sm ' + (isP ? 'btn-teal' : 'btn-danger-soft') + '" data-tr-act="toggle-hc" data-id="' + esc(s.id) + '">' +
          (isP ? (gu ? '✅ હાજર' : '✅ Present') : (gu ? '⏳ બાકી' : '⏳ Missing')) +
        '</button></td>' +
        '<td class="text-right" style="white-space:nowrap;">' +
          (!isP && s.parentMobile
            ? ('<a href="tel:' + esc(s.parentMobile) + '" class="btn btn-outline btn-sm">📞</a> ' +
               (waPh ? '<a href="https://wa.me/' + waPh + '" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">💬</a>' : ''))
            : '<span style="font-size:11px;color:var(--text-faint);">—</span>') +
        '</td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        // Safety ID Cards Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🪪</span><span>' + (gu ? 'સુરક્ષા ઓળખપત્રો — Safety ID Cards (GR ૨૪/૧૦/૨૦૨૪)' : 'Tour Safety ID Cards (A4 Front + Back)') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'GR ફોટો, બ્લડ ગ્રુપ, બસ-સીટ નંબર, ઓફલાઇન QR કોડ અને કટોકટી સંપર્ક સાથે A4 ફોલ્ડ-રેડી ID કાર્ડ.' : 'A4 fold-ready front & back ID cards with GR photo, seat number, offline QR code & emergency numbers.') + '</p></div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<label class="check-pill" style="width:fit-content;">' +
              '<input type="checkbox" id="tr-hide-parent-id"' + (td.hideParentOnId ? ' checked' : '') + ' /> ' +
              '🔒 ' + (gu ? 'વાલીનો મોબાઈલ નંબર વિદ્યાર્થી ID કાર્ડ પાછળ છુપાવો (માત્ર શાળા/શિક્ષક નંબર છાપો)' : 'Hide parent mobile on back of student ID card (Privacy Toggle)') +
            '</label>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="pdf-stu-ids">🪪 ' + (gu ? 'વિદ્યાર્થી ID કાર્ડ PDF (' + res.students.length + ')' : 'Student ID Cards PDF (' + res.students.length + ')') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-tr-act="pdf-staff-ids">👨‍🏫 ' + (gu ? 'સ્ટાફ & ડ્રાઇવર ID કાર્ડ PDF' : 'Staff & Driver ID Cards PDF') + '</button>' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="pdf-emergency-sheet">🆘 ' + (gu ? 'કટોકટી સંપર્ક શીટ PDF' : 'Emergency Sheet PDF') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="add-incident">🚑 ' + (gu ? 'બનાવ / ફર્સ્ટ-એઇડ નોંધ' : 'Log Incident') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Offline Headcount & QR Scanner Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>✅</span><span>' + (gu ? 'ઓફલાઇન હેડકાઉન્ટ & QR સ્કેન (Headcount)' : 'Offline Headcount & QR Checkpoints') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="open-qr-scan">📷 ' + (gu ? 'QR સ્કેન કરો' : 'Scan QR') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="add-cp">➕ ' + (gu ? 'ચેકપોઇન્ટ' : 'Checkpoint') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="sub-box" style="background:#FFFBEB;border:1px solid #F59E0B;color:#92400E;font-size:12px;font-weight:600;">🛡️ ' +
              (gu ? 'સુરક્ષા નિયમ: QR સ્કેન અને એપ હેડકાઉન્ટ માત્ર ઝડપી સહાયક સાધન છે — દરેક સ્ટોપ પર એસ્કોર્ટ શિક્ષક દ્વારા પ્રત્યક્ષ (Eye-to-Eye) ભૌતિક ગણતરી અંતિમ અને ફરજિયાત છે.'
                  : 'Safety Notice: QR headcount is an operational aid only — physical eye-to-eye verification by escort teachers at every stop remains mandatory.') +
            '</div>' +
            '<div class="btn-row">' + cpTabs + '</div>' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">' +
              '<div class="btn-row">' +
                '<span class="badge badge-success">✅ ' + (gu ? 'હાજર: ' : 'Present: ') + presentCnt + '</span>' +
                '<span class="badge ' + (missingCnt > 0 ? 'badge-danger' : 'badge-navy') + '">⏳ ' + (gu ? 'બાકી: ' : 'Missing: ') + missingCnt + '</span>' +
                (buses.length > 1
                  ? ('<select id="tr-hc-bus-flt" class="select-control" style="height:34px;width:auto;font-size:12px;">' +
                      '<option value="all">' + (gu ? 'બધી બસ' : 'All Buses') + '</option>' +
                      buses.map(function (b) { return '<option value="' + esc(b.id) + '"' + (hcBusFilter === b.id ? ' selected' : '') + '>' + esc(b.regNo || b.label) + '</option>'; }).join('') +
                    '</select>')
                  : '') +
              '</div>' +
              '<div class="btn-row">' +
                '<button type="button" class="chip-preset" data-tr-act="hc-all-present">✅ ' + (gu ? 'બધા હાજર' : 'Mark All Present') + '</button>' +
                '<button type="button" class="chip-preset" data-tr-act="hc-clear">○ ' + (gu ? 'રીસેટ' : 'Reset') + '</button>' +
              '</div>' +
            '</div>' +
            (targetStudents.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">#</th><th>' + (gu ? 'વિદ્યાર્થી / સીટ' : 'Student / Seat') + '</th><th class="text-center">' + (gu ? 'સ્થિતિ (1-ટેપ)' : 'Status (1-Tap)') + '</th><th class="text-right">' + (gu ? 'સંપર્ક' : 'Call') + '</th></tr></thead><tbody>' + stuRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:24px;">✅</div><strong>' + (gu ? 'પહેલા વિભાગ 2 માં વિદ્યાર્થીઓ ઉમેરો' : 'Add students in Section 2 first') + '</strong></div>') +
          '</div>' +
        '</div>' +

        (function () {
          const bMap = td.boardingSignOff || {};
          const dMap = td.dropoffSignOff || {};
          const bCnt = res.students.filter(function (s) { return Boolean(bMap[s.id]); }).length;
          const dCnt = res.students.filter(function (s) { return Boolean(dMap[s.id]); }).length;
          const signRows = res.students.map(function (s, idx) {
            const bInfo = bMap[s.id];
            const dInfo = dMap[s.id];
            return '<tr>' +
              '<td class="text-center"><strong>' + (idx + 1) + '</strong></td>' +
              '<td><strong>' + esc(s.name) + '</strong><div class="field-hint">' + (gu ? 'ધો.' : 'Std ') + esc(s.std + (s.div ? ('-' + s.div) : '')) +
                (!s.consent ? (' • <span style="color:#B91C1C;font-weight:700;">' + (gu ? '⚠️ સંમતિ બાકી!' : '⚠️ Consent Pending!') + '</span>') : '') +
              '</div></td>' +
              '<td class="text-center"><button type="button" class="btn btn-sm ' + (bInfo ? 'btn-teal' : 'btn-outline') + '" data-tr-act="toggle-boarding" data-id="' + esc(s.id) + '">' +
                (bInfo ? ('🚌 ✓ ' + esc(bInfo.time || '')) : (gu ? '○ બોર્ડિંગ' : '○ Board')) +
              '</button></td>' +
              '<td class="text-center"><button type="button" class="btn btn-sm ' + (dInfo ? 'btn-primary' : 'btn-outline') + '" data-tr-act="toggle-dropoff" data-id="' + esc(s.id) + '">' +
                (dInfo ? ('🏠 ✓ ' + esc(dInfo.time || '')) : (gu ? '○ વાલીને સુપરત' : '○ Drop-Off')) +
              '</button></td>' +
            '</tr>';
          }).join('');
          return '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🚌</span><span>' + (gu ? 'બસ બોર્ડિંગ અને વાલીને સુપરત (Boarding & Parent Drop-Off Sign-Off)' : 'School Boarding & Parent Return Drop-Off Sign-Off') + '</span></h3>' +
              '<p class="card-subtitle">' + (gu ? ('શાળાએથી ચઢેલ: ' + bCnt + '/' + res.students.length + ' • પરત વાલીને સુપરત: ' + dCnt + '/' + res.students.length) : ('Boarded: ' + bCnt + '/' + res.students.length + ' • Handed to Parent: ' + dCnt + '/' + res.students.length)) + '</p></div>' +
            '</div>' +
            '<div class="card-pad">' +
              (res.students.length
                ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">#</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th class="text-center">' + (gu ? 'શાળા બોર્ડિંગ' : 'School Boarding') + '</th><th class="text-center">' + (gu ? 'વાલીને સુપરત (પરત)' : 'Parent Drop-Off') + '</th></tr></thead><tbody>' + signRows + '</tbody></table></div>')
                : '<div class="field-hint">' + (gu ? 'વિદ્યાર્થી ઉમેર્યા પછી અહીં બોર્ડિંગ અને પરત સુપરત નોંધી શકાશે.' : 'Add students to track boarding & return handover.') + '</div>') +
            '</div>' +
          '</div>';
        })() +
      '</div>'
    );
  }

  /* ---------- SECTION 6: WHATSAPP PARENT ALERTS & STUDENT TRIP CARDS ---------- */
  function buildWhatsappHtml(tour, res, st, gu) {
    const seatLookup = computeSeatLookup(tour);
    const stuById = {}; res.students.forEach(function (s) { stuById[s.id] = s; });

    const broadcasts = [
      { id: 'departed',       icon: '🚌', title: gu ? '૧. શાળાએથી પ્રસ્થાન' : '1. Bus Departed School' },
      { id: 'halt',           icon: '☕', title: gu ? '૨. નાસ્તો / વિરામ સ્ટોપ' : '2. Breakfast / Halt Stop' },
      { id: 'reached',        icon: '📍', title: gu ? '૩. સ્થળે સુરક્ષિત પહોંચ્યા' : '3. Reached Destination' },
      { id: 'delayed',        icon: '⏱️', title: gu ? '૪. વિલંબ સૂચના (Delay)' : '4. Arrival Delay Notice' },
      { id: 'returning',      icon: '🔄', title: gu ? '૫. શાળા તરફ પરત પ્રસ્થાન' : '5. Departed for Return' },
      { id: 'arrived_school', icon: '🏫', title: gu ? '૬. શાળાએ સુરક્ષિત પરત' : '6. Reached School Safely' }
    ];

    const bcCards = broadcasts.map(function (b) {
      const txt = buildBroadcastText(b.id, tour, res, st, waDelayMins);
      return '<div class="ops-alert-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">' +
        '<div>' +
          '<div style="font-weight:700;color:var(--navy-800);font-size:13.5px;">' + b.icon + ' ' + esc(b.title) + '</div>' +
          '<div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;white-space:pre-line;max-height:84px;overflow:hidden;">' + esc(txt) + '</div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="wa-bc-copy" data-val="' + b.id + '">📋 ' + (gu ? 'કોપી' : 'Copy') + '</button>' +
          '<a href="https://wa.me/?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">💬 WhatsApp</a>' +
        '</div>' +
      '</div>';
    }).join('');

    const q = waSearch.trim().toLowerCase();
    const filteredStus = res.students.filter(function (s) {
      if (!q) return true;
      return [s.name, s.std, s.grNo, s.parentMobile].join(' ').toLowerCase().indexOf(q) !== -1;
    });

    const stuRows = filteredStus.map(function (s) {
      const sl = seatLookup[s.id] || {};
      const buddy = sl.buddyId ? stuById[sl.buddyId] : null;
      const waPh = cleanWaPhone(s.parentMobile);
      const cardTxt = buildStudentCardWaText(s, sl, buddy, tour, res, st);
      return '<tr>' +
        '<td><strong>' + esc(s.name) + '</strong><div class="field-hint">' + (gu ? 'ધો.' : 'Std ') + esc(s.std + (s.div ? ('-' + s.div) : '')) + (s.parentMobile ? (' • 📞 ' + esc(s.parentMobile)) : '') + '</div></td>' +
        '<td>' + (sl.busReg ? ('<span class="badge badge-navy">' + esc(sl.busReg) + '</span>') : '—') + (sl.seatNo ? (' <span class="badge badge-teal">' + (gu ? 'સીટ #' : 'Seat #') + sl.seatNo + '</span>') : '') + (buddy ? ('<div class="field-hint">🤝 ' + esc(buddy.name) + '</div>') : '') + '</td>' +
        '<td class="text-right" style="white-space:nowrap;">' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="wa-stu-png" data-id="' + esc(s.id) + '" title="' + (gu ? 'કાર્ડ PNG ડાઉનલોડ' : 'Download Trip Card PNG') + '">🖼️</button> ' +
          '<button type="button" class="btn btn-outline btn-sm" data-tr-act="wa-stu-copy" data-id="' + esc(s.id) + '">📋</button> ' +
          (waPh
            ? '<a href="https://wa.me/' + waPh + '?text=' + encodeURIComponent(cardTxt) + '" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">💬 ' + (gu ? 'વાલીને મોકલો' : 'Send') + '</a>'
            : '<a href="https://wa.me/?text=' + encodeURIComponent(cardTxt) + '" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">💬 ' + (gu ? 'શેર' : 'Share') + '</a>') +
        '</td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📢</span><span>' + (gu ? 'વાલી ગ્રુપ માટે 1-ટેપ WhatsApp બ્રોડકાસ્ટ સંદેશા' : '1-Tap WhatsApp Parent Broadcast Alerts') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<label class="field-label" style="margin:0;font-size:12px;">' + (gu ? 'વિલંબ (મિનિટ):' : 'Delay (min):') + '</label>' +
              '<input type="number" id="tr-wa-delay" min="5" max="240" step="5" class="input-control text-center fin-num" style="height:34px;width:72px;" value="' + waDelayMins + '" />' +
            '</div>' +
          '</div>' +
          '<div class="card-pad"><div class="grid-2">' + bcCards + '</div></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🎟️</span><span>' + (gu ? 'વ્યક્તિગત વિદ્યાર્થી પ્રવાસ માહિતી કાર્ડ (બસ, સીટ & જોડીદાર)' : 'Individual Student Trip Info Cards') + '</span></h3></div>' +
            '<input type="search" id="tr-wa-search" class="input-control" style="height:36px;max-width:240px;" value="' + esc(waSearch) + '" placeholder="' + (gu ? 'વિદ્યાર્થી શોધો...' : 'Search student...') + '" />' +
          '</div>' +
          '<div class="card-pad">' +
            (filteredStus.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'વિદ્યાર્થી / વાલી મો.' : 'Student / Mobile') + '</th><th>' + (gu ? 'બસ / સીટ / જોડીદાર' : 'Bus / Seat / Buddy') + '</th><th class="text-right">WhatsApp</th></tr></thead><tbody>' + stuRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><strong>' + (gu ? 'કોઈ વિદ્યાર્થી મળ્યો નથી' : 'No students found') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SECTION 7: POST-TRIP ACCOUNTS, COMPLETION REPORT & COMPRESSED PHOTOS ---------- */
  function buildAccountsHtml(tour, res, gu) {
    const td = tour.tour_data;
    const fin = computeTripFinancials(tour, res);
    const fmtRs = function (n) { return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN'); };
    const ledger = (td.ledger || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
    const photos = td.photos || [];

    const ledRows = ledger.map(function (x) {
      const isInc = x.kind === 'income';
      return '<tr>' +
        '<td>' + esc(global.SS_TOUR_PDF ? global.SS_TOUR_PDF.fmtDateIN(x.date) : (x.date || '—')) + '</td>' +
        '<td><span class="badge ' + (isInc ? 'badge-success' : 'badge-danger') + '">' + (isInc ? (gu ? 'આવક' : 'Income') : (gu ? 'ખર્ચ' : 'Expense')) + '</span></td>' +
        '<td><strong>' + esc(x.head) + '</strong>' + (x.billNo || x.note ? ('<div class="field-hint">' + esc([x.billNo ? ('Bill #' + x.billNo) : '', x.note].filter(Boolean).join(' • ')) + '</div>') : '') + '</td>' +
        '<td class="text-center"><span class="badge badge-muted">' + esc(x.mode || 'રોકડ') + '</span></td>' +
        '<td class="text-right fin-num" style="font-weight:700;color:' + (isInc ? 'var(--success-700)' : 'var(--danger-700)') + ';">' + (isInc ? '+' : '-') + fmtRs(x.amount) + '</td>' +
        '<td class="text-right"><button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="del-ledger" data-id="' + esc(x.id) + '">🗑️</button></td>' +
      '</tr>';
    }).join('');

    const photoCards = photos.map(function (ph) {
      return '<div style="border:1.5px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#FFFFFF;">' +
        '<div id="tr-photo-img-' + esc(ph.id) + '" style="height:140px;background:#F1F5F9;display:flex;align-items:center;justify-content:center;color:#64748B;font-size:12px;">📷 Loading...</div>' +
        '<div style="padding:8px;display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
          '<span style="font-size:12px;font-weight:600;color:var(--navy-800);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(ph.caption || (gu ? 'પ્રવાસ ફોટો' : 'Tour Photo')) + '</span>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" style="padding:3px 7px;" data-tr-act="del-photo" data-id="' + esc(ph.id) + '">🗑️</button>' +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-teal"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'જમા ફાળો (વિદ્યાર્થી)' : 'Fees Collected') + '</span><span class="kpi-emoji-badge kpi-bg-teal">💵</span></div><div class="kpi-value fin-num">' + fmtRs(fin.collectedFees) + '</div><div class="kpi-sub">' + fin.paidCount + '/' + res.students.length + ' ' + (gu ? 'ભરેલ (અંદાજ ' : 'paid (Est ') + fmtRs(fin.expectedFees) + ')</div></div>' +
          '<div class="kpi-card accent-navy"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ આવક (ફાળો+ગ્રાન્ટ)' : 'Total Income') + '</span><span class="kpi-emoji-badge kpi-bg-navy">📥</span></div><div class="kpi-value fin-num">' + fmtRs(fin.totalIncome) + '</div><div class="kpi-sub">' + (gu ? 'અન્ય આવક: ' : 'Extra: ') + fmtRs(fin.extraIncSum) + '</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ ખર્ચ' : 'Total Expense') + '</span><span class="kpi-emoji-badge kpi-bg-amber">📤</span></div><div class="kpi-value fin-num">' + fmtRs(fin.totalExpense) + '</div><div class="kpi-sub">' + (gu ? 'પ્રતિ વિદ્યાર્થી: ' : 'Per Student: ') + fmtRs(fin.perHead) + '</div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'ચોખ્ખી સિલક' : 'Net Balance') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🏦</span></div><div class="kpi-value fin-num" style="color:' + (fin.balance >= 0 ? 'var(--success-700)' : 'var(--danger-700)') + ';">' + fmtRs(fin.balance) + '</div><div class="kpi-sub">' + (fin.balance >= 0 ? (gu ? 'બચત / સિલક' : 'Surplus') : (gu ? 'ખાધ' : 'Deficit')) + '</div></div>' +
        '</div>' +

        // Income & Expense Ledger Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>💰</span><span>' + (gu ? 'પ્રવાસ આવક–જાવક હિસાબ નોંધ (' + ledger.length + ')' : 'Tour Income & Expense Ledger (' + ledger.length + ')') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="add-ledger" data-val="expense">➖ ' + (gu ? 'ખર્ચ ઉમેરો' : 'Add Expense') + '</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="add-ledger" data-val="income">➕ ' + (gu ? 'આવક ઉમેરો' : 'Add Income') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tr-act="xl-accounts">📊 Excel</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (ledger.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'પ્રકાર' : 'Type') + '</th><th>' + (gu ? 'વિગત / બિલ' : 'Head / Bill') + '</th><th class="text-center">' + (gu ? 'માધ્યમ' : 'Mode') + '</th><th class="text-right">' + (gu ? 'રકમ' : 'Amount') + '</th><th class="text-right">' + (gu ? 'દૂર' : 'Del') + '</th></tr></thead><tbody>' + ledRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:24px;">💰</div><strong>' + (gu ? 'હજુ કોઈ આવક કે ખર્ચની નોંધ નથી' : 'No ledger entries yet') + '</strong></div>') +
          '</div>' +
        '</div>' +

        // Emergency & First-Aid Incident Log Card
        (function () {
          const incs = (td.incidents || []).slice().sort(function (a, b) {
            return String(b.dateTime || '').localeCompare(String(a.dateTime || ''));
          });
          const incRows = incs.map(function (inc) {
            const sevCls = inc.severity === 'MEDICAL' ? 'badge-danger' : inc.severity === 'BUS_DELAY' ? 'badge-warn' : 'badge-navy';
            return '<tr>' +
              '<td style="white-space:nowrap;"><strong>' + esc(inc.dateTime || '—') + '</strong></td>' +
              '<td><span class="badge ' + sevCls + '">' + esc(inc.severityLabel || inc.severity) + '</span></td>' +
              '<td><strong>' + esc(inc.summary) + '</strong>' + (inc.who ? ('<div class="field-hint">' + esc(inc.who) + '</div>') : '') + '</td>' +
              '<td>' + esc(inc.actionTaken || '—') + (inc.parentInformed ? (' <span class="badge badge-success">' + (gu ? 'વાલીને જાણ ✓' : 'Parent Informed ✓') + '</span>') : '') + '</td>' +
              '<td class="text-right"><button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="del-incident" data-id="' + esc(inc.id) + '">🗑️</button></td>' +
            '</tr>';
          }).join('');
          return '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🚑</span><span>' + (gu ? 'કટોકટી / ફર્સ્ટ-એઇડ / બનાવ નોંધવહી (' + incs.length + ')' : 'Emergency & First-Aid Incident Log (' + incs.length + ')') + '</span></h3>' +
              '<p class="card-subtitle">' + (gu ? 'પ્રવાસ દરમિયાન પ્રાથમિક સારવાર, ઉલટી/તાવ, બસ વિલંબ કે અન્ય બનાવ અને લીધેલ પગલાંનો સત્તાવાર રેકોર્ડ.' : 'Official log of first-aid, mild illness, bus breakdown/delay, action taken & parent notification.') + '</p></div>' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-tr-act="add-incident">➕ ' + (gu ? 'બનાવ નોંધો' : 'Log Incident') + '</button>' +
            '</div>' +
            '<div class="card-pad">' +
              (incs.length
                ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ / સમય' : 'Date / Time') + '</th><th>' + (gu ? 'પ્રકાર' : 'Type') + '</th><th>' + (gu ? 'વિગત / વ્યક્તિ' : 'Description / Who') + '</th><th>' + (gu ? 'લીધેલ પગલાં' : 'Action Taken') + '</th><th class="text-right">' + (gu ? 'દૂર' : 'Del') + '</th></tr></thead><tbody>' + incRows + '</tbody></table></div>')
                : '<div class="field-hint">✅ ' + (gu ? 'કોઈ બનાવ નોંધાયેલ નથી — સમગ્ર પ્રવાસ શાંતિપૂર્ણ.' : 'No incidents logged — smooth and safe tour.') + '</div>') +
            '</div>' +
          '</div>';
        })() +

        // Compressed Tour Photos & Completion Pack PDF Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📸</span><span>' + (gu ? 'પ્રવાસ ફોટા (' + photos.length + '/6) અને પૂર્ણતા અહેવાલ PDF' : 'Tour Photos (' + photos.length + '/6) & Completion Pack PDF') + '</span></h3></div>' +
            '<div class="btn-row">' +
              (photos.length < 6 ? '<button type="button" class="btn btn-outline btn-sm" data-tr-act="pick-photo">📷 ' + (gu ? 'ફોટો ઉમેરો' : 'Add Photo') + '</button>' : '') +
              '<button type="button" class="btn btn-primary btn-sm" data-tr-act="pdf-completion">📄 ' + (gu ? 'પૂર્ણતા પેક PDF' : 'Completion Pack PDF') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<input type="file" id="inp-tr-photo" accept="image/*" class="hidden" />' +
            (photos.length ? ('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;">' + photoCards + '</div>') : '<div class="field-hint">' + (gu ? 'પ્રવાસ અહેવાલ માટે ૪ થી ૬ સંકોચિત (compressed) ફોટા અહીં ઉમેરી શકો છો.' : 'Add up to 6 lightweight compressed photos for the A4 Tour Photo Sheet.') + '</div>') +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'સુરક્ષિત પરત વિદ્યાર્થી સંખ્યા' : 'Students Returned Safely') + '</label><input type="number" id="tr-comp-ret" min="0" class="input-control text-center fin-num" value="' + esc(td.completionReturned !== '' ? td.completionReturned : res.students.length) + '" /></div>' +
              '<div class="field-group" style="grid-column:span 2;"><label class="field-label">' + (gu ? 'પ્રવાસ પૂર્ણતા નોંધ / ફલશ્રુતિ' : 'Completion Report Summary') + '</label><input type="text" id="tr-comp-notes" class="input-control" value="' + esc(td.completionNotes || '') + '" placeholder="' + (gu ? 'તમામ વિદ્યાર્થીઓએ શૈક્ષણિક પ્રવાસ સુરક્ષિત અને સફળતાપૂર્વક પૂર્ણ કર્યો.' : 'All students completed the tour safely.') + '" /></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:flex-end;">' +
              '<button type="button" class="btn btn-teal btn-sm" data-tr-act="save-completion">💾 ' + (gu ? 'પૂર્ણતા વિગત સેવ કરો' : 'Save Completion Info') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openLedgerModal(tour, kind) {
    const gu = isGu();
    const isInc = kind === 'income';
    const presets = isInc ? INCOME_PRESETS : EXPENSE_PRESETS;
    const body = '<form class="stack-md">' +
      '<div class="btn-row">' + presets.map(function (p) { return '<button type="button" class="chip-preset tr-led-chip" data-head="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') + '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="tl-date" class="input-control" value="' + todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રકમ (₹)*' : 'Amount (₹)*') + '</label><input type="number" id="tl-amt" min="1" class="input-control fin-num" placeholder="0" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (isInc ? (gu ? 'આવક વિગત*' : 'Income Head*') : (gu ? 'ખર્ચ વિગત*' : 'Expense Head*')) + '</label><input type="text" id="tl-head" class="input-control" /></div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ચૂકવણી માધ્યમ' : 'Mode') + '</label><select id="tl-mode" class="select-control"><option value="રોકડ">રોકડ (Cash)</option><option value="UPI">UPI</option><option value="બેંક/ચેક">બેંક / ચેક</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બિલ / વાઉચર નં.' : 'Bill No.') + '</label><input type="text" id="tl-bill" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Note') + '</label><input type="text" id="tl-note" class="input-control" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="tl-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'નોંધ સેવ કરો' : 'Save Entry') + '</button>';
    global.SS_UI.openModal(isInc ? (gu ? '➕ પ્રવાસ આવક ઉમેરો' : '➕ Add Tour Income') : (gu ? '➖ પ્રવાસ ખર્ચ ઉમેરો' : '➖ Add Tour Expense'), body, foot);

    document.querySelectorAll('.tr-led-chip').forEach(function (c) {
      c.addEventListener('click', function () { document.getElementById('tl-head').value = c.getAttribute('data-head'); });
    });
    document.getElementById('tl-save').addEventListener('click', function () {
      const head = (document.getElementById('tl-head').value || '').trim();
      const amt = Math.max(0, Number(document.getElementById('tl-amt').value) || 0);
      if (!head || amt <= 0) { global.SS_UI.showToast(gu ? 'વિગત અને યોગ્ય રકમ દાખલ કરો.' : 'Enter description & valid amount.', 'error'); return; }
      tour.tour_data.ledger.push({
        id: uid('led'),
        kind: isInc ? 'income' : 'expense',
        date: document.getElementById('tl-date').value || todayIso(),
        head: head,
        amount: amt,
        mode: document.getElementById('tl-mode').value || 'રોકડ',
        billNo: (document.getElementById('tl-bill').value || '').trim(),
        note: (document.getElementById('tl-note').value || '').trim()
      });
      saveTour(tour);
      global.SS_UI.closeModal();
      refresh();
    });
  }

  function openStudentSafetyModal(tour, stuId) {
    const gu = isGu();
    const cur = (tour.tour_data.studentMeta && tour.tour_data.studentMeta[stuId]) || {};
    const body = '<form class="stack-md">' +
      '<div class="field-group"><label class="field-label">🩺 ' + (gu ? 'આરોગ્ય / એલર્જી / બસ મુસાફરી નોંધ (દવા, અસ્થમા, ચક્કર વગેરે)' : 'Medical / Allergy / Motion Sickness Note') + '</label>' +
        '<input type="text" id="tsm-med" class="input-control" value="' + esc(cur.medicalNote || '') + '" placeholder="' + (gu ? 'દા.ત. બસમાં ઉલટીની તકલીફ / કોઈ એલર્જી નથી' : 'e.g., Motion sickness / Asthma inhaler') + '" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">📞 ' + (gu ? 'વૈકલ્પિક કટોકટી મોબાઈલ નં.' : 'Alternate Emergency Mobile') + '</label>' +
          '<input type="tel" id="tsm-alt-mob" maxlength="10" class="input-control fin-num" value="' + esc(cur.altEmergencyPhone || '') + '" placeholder="10-digit mobile" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સંબંધ (માતા / કાકા / મોટાભાઈ)' : 'Relation (Mother / Uncle)') + '</label>' +
          '<input type="text" id="tsm-alt-rel" class="input-control" value="' + esc(cur.altEmergencyRel || '') + '" placeholder="' + (gu ? 'દા.ત. માતા / કાકા' : 'e.g., Mother / Uncle') + '" /></div>' +
      '</div>' +
      '<label class="check-pill" style="width:fit-content;"><input type="checkbox" id="tsm-ver"' + (cur.emergencyVerified ? ' checked' : '') + ' /> ✅ ' + (gu ? 'વાલી અને કટોકટી સંપર્ક નંબર ચકાસાયેલ (Verified)' : 'Parent & Emergency Contact Verified') + '</label>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="tsm-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સુરક્ષા વિગત સેવ કરો' : 'Save Safety Info') + '</button>';
    global.SS_UI.openModal(gu ? '🩺 વિદ્યાર્થી આરોગ્ય અને કટોકટી સંપર્ક' : '🩺 Student Medical & Emergency Contact', body, foot);
    document.getElementById('tsm-save').addEventListener('click', function () {
      tour.tour_data.studentMeta[stuId] = Object.assign({}, cur, {
        medicalNote: (document.getElementById('tsm-med').value || '').trim(),
        altEmergencyPhone: (document.getElementById('tsm-alt-mob').value || '').replace(/\D/g, '').slice(0, 10),
        altEmergencyRel: (document.getElementById('tsm-alt-rel').value || '').trim(),
        emergencyVerified: Boolean(document.getElementById('tsm-ver').checked)
      });
      saveTour(tour);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'સુરક્ષા અને આરોગ્ય વિગત સેવ થઈ!' : 'Medical & emergency contact saved!', 'success');
      refresh();
    });
  }

  function openIncidentModal(tour) {
    const gu = isGu();
    const nowStr = todayIso() + ' ' + currentTimeShort();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ અને સમય*' : 'Date & Time*') + '</label><input type="text" id="tinc-dt" class="input-control" value="' + esc(nowStr) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બનાવનો પ્રકાર' : 'Incident Type') + '</label><select id="tinc-sev" class="select-control">' +
          '<option value="FIRST_AID">' + (gu ? '🩹 પ્રાથમિક સારવાર / ઉલટી-ચક્કર' : '🩹 First-Aid / Mild Illness') + '</option>' +
          '<option value="BUS_DELAY">' + (gu ? '🚌 બસ ખામી / રૂટ વિલંબ' : '🚌 Bus Breakdown / Delay') + '</option>' +
          '<option value="MEDICAL">' + (gu ? '🚑 તબીબી કટોકટી / દવાખાનું' : '🚑 Medical Emergency') + '</option>' +
          '<option value="OTHER">' + (gu ? '📌 અન્ય વહીવટી નોંધ' : '📌 Other Note') + '</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'સંબંધિત વિદ્યાર્થી / બસ (વૈકલ્પિક)' : 'Student / Bus Involved (Optional)') + '</label><input type="text" id="tinc-who" class="input-control" placeholder="' + (gu ? 'દા.ત. વિદ્યાર્થીનું નામ અથવા બસ નં.' : 'Student name or Bus No.') + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'બનાવની વિગત*' : 'Incident Description*') + '</label><input type="text" id="tinc-sum" class="input-control" placeholder="' + (gu ? 'દા.ત. મુસાફરીમાં ચક્કર આવતા ORS આપેલ' : 'e.g., Motion sickness during travel') + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'લીધેલ પગલાં / સારવાર*' : 'Action Taken / First-Aid*') + '</label><input type="text" id="tinc-act" class="input-control" placeholder="' + (gu ? 'દા.ત. ફર્સ્ટ-એઇડ આપી, આરામ કરાવ્યો, હાલ તબિયત સારી છે' : 'e.g., Gave ORS & rest, student feeling well') + '" /></div>' +
      '<label class="check-pill" style="width:fit-content;"><input type="checkbox" id="tinc-pinf" checked /> 📞 ' + (gu ? 'વાલી / આચાર્યશ્રીને ફોન દ્વારા જાણ કરેલ છે' : 'Parent / Principal Informed') + '</label>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="tinc-save" class="btn btn-danger-soft btn-sm">💾 ' + (gu ? 'બનાવ નોંધો' : 'Save Incident') + '</button>';
    global.SS_UI.openModal(gu ? '🚑 કટોકટી / ફર્સ્ટ-એઇડ બનાવ નોંધ' : '🚑 Log Emergency / First-Aid Incident', body, foot);
    document.getElementById('tinc-save').addEventListener('click', function () {
      const sum = (document.getElementById('tinc-sum').value || '').trim();
      if (!sum) { global.SS_UI.showToast(gu ? 'બનાવની વિગત દાખલ કરો.' : 'Enter incident description.', 'error'); return; }
      const sevSel = document.getElementById('tinc-sev');
      tour.tour_data.incidents = Array.isArray(tour.tour_data.incidents) ? tour.tour_data.incidents : [];
      tour.tour_data.incidents.push({
        id: uid('inc'),
        dateTime: (document.getElementById('tinc-dt').value || nowStr).trim(),
        severity: sevSel.value,
        severityLabel: sevSel.options[sevSel.selectedIndex] ? sevSel.options[sevSel.selectedIndex].textContent : sevSel.value,
        who: (document.getElementById('tinc-who').value || '').trim(),
        summary: sum,
        actionTaken: (document.getElementById('tinc-act').value || '').trim(),
        parentInformed: Boolean(document.getElementById('tinc-pinf').checked)
      });
      saveTour(tour);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'બનાવ નોંધવહીમાં સેવ થયો.' : 'Incident recorded.', 'success');
      refresh();
    });
  }

  function openAddCheckpointModal(tour) {
    const gu = isGu();
    const body = '<div class="field-group"><label class="field-label">' + (gu ? 'નવા ચેકપોઇન્ટનું નામ*' : 'Checkpoint Name*') + '</label><input type="text" id="ncp-lbl" class="input-control" placeholder="દા.ત. બપોર ભોજન પછી ગણતરી" /></div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="ncp-save" class="btn btn-teal btn-sm">➕ ' + (gu ? 'ઉમેરો' : 'Add') + '</button>';
    global.SS_UI.openModal(gu ? '➕ નવો હેડકાઉન્ટ ચેકપોઇન્ટ' : '➕ Add Headcount Checkpoint', body, foot);
    document.getElementById('ncp-save').addEventListener('click', function () {
      const lbl = (document.getElementById('ncp-lbl').value || '').trim();
      if (!lbl) return;
      const cp = { id: uid('cp'), label: lbl, present: {} };
      tour.tour_data.headcountCheckpoints.push(cp);
      activeCpId = cp.id;
      saveTour(tour);
      global.SS_UI.closeModal();
      refresh();
    });
  }

  function openQrScannerModal(tour, res) {
    const gu = isGu();
    const tPdf = global.SS_TOUR_PDF;
    const cps = tour.tour_data.headcountCheckpoints || [];
    const curCp = cps.find(function (c) { return c.id === activeCpId; }) || cps[0];
    if (!curCp) return;

    const stuByShort = {};
    const stuByGr = {};
    res.students.forEach(function (s) {
      if (tPdf) stuByShort[tPdf.qrShortCode(s.id)] = s;
      if (s.grNo) stuByGr[String(s.grNo).trim().toLowerCase()] = s;
    });

    const hasNativeQr = typeof window.BarcodeDetector === 'function';
    const body =
      '<div class="stack-md">' +
        '<div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">📍 ' + esc(curCp.label) + '</div>' +
        '<div style="position:relative;border-radius:12px;overflow:hidden;background:#0F172A;min-height:210px;display:flex;align-items:center;justify-content:center;">' +
          '<video id="tr-qr-video" playsinline muted style="width:100%;max-height:260px;object-fit:cover;display:block;"></video>' +
          '<div id="tr-qr-status" style="position:absolute;bottom:8px;left:8px;right:8px;background:rgba(15,23,42,0.82);color:#FFF;padding:6px 10px;border-radius:8px;font-size:12px;text-align:center;">' +
            (hasNativeQr ? (gu ? '📷 કેમેરા શરૂ થઈ રહ્યો છે... વિદ્યાર્થી ID કાર્ડનો QR બતાવો' : '📷 Starting camera... Point at student ID QR') : (gu ? 'આ બ્રાઉઝરમાં ઓટો QR સ્કેન ઉપલબ્ધ નથી — નીચે GR નં. લખી તરત હાજરી નોંધો.' : 'Camera QR not supported on this browser — use quick GR entry below.')) +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<input type="text" id="tr-qr-manual" class="input-control" placeholder="' + (gu ? 'ઝડપી GR નં. અથવા QR કોડ લખો...' : 'Quick GR No. or QR code...') + '" />' +
          '<button type="button" id="tr-qr-manual-go" class="btn btn-teal btn-sm">✅</button>' +
        '</div>' +
      '</div>';
    const foot = '<button type="button" id="tr-qr-close" class="btn btn-primary btn-sm">' + (gu ? 'પૂર્ણ / બંધ કરો' : 'Done / Close') + '</button>';
    global.SS_UI.openModal(gu ? '📷 ઓફલાઇન QR હેડકાઉન્ટ સ્કેનર' : '📷 Offline QR Headcount Scanner', body, foot);

    const statusEl = document.getElementById('tr-qr-status');
    let lastCode = '';
    let lastTs = 0;

    const handleCode = function (raw) {
      const now = Date.now();
      if (raw === lastCode && now - lastTs < 2000) return;
      lastCode = raw; lastTs = now;

      let stu = null;
      const dec = tPdf ? tPdf.decodeStudentQrPayload(raw) : null;
      if (dec && stuByShort[dec.stuShort]) stu = stuByShort[dec.stuShort];
      if (!stu) stu = stuByGr[String(raw || '').trim().toLowerCase()] || null;
      if (!stu) {
        playScanBeep(false);
        if (statusEl) statusEl.textContent = gu ? '⚠️ વિદ્યાર્થી ઓળખાયો નહીં!' : '⚠️ Student not found in this tour!';
        return;
      }
      curCp.present = curCp.present || {};
      const already = Boolean(curCp.present[stu.id]);
      curCp.present[stu.id] = true;
      saveTour(tour);
      playScanBeep(true);
      if (statusEl) {
        statusEl.style.background = 'rgba(21,128,61,0.92)';
        statusEl.textContent = (already ? '✓ ' : '✅ ') + stu.name + (already ? (gu ? ' (પહેલેથી હાજર)' : ' (Already present)') : (gu ? ' — હાજર નોંધાયા!' : ' — Marked Present!'));
      }
    };

    document.getElementById('tr-qr-manual-go').addEventListener('click', function () {
      const inp = document.getElementById('tr-qr-manual');
      if (inp && inp.value.trim()) { handleCode(inp.value.trim()); inp.value = ''; }
    });
    document.getElementById('tr-qr-close').addEventListener('click', function () {
      stopQrCamera();
      global.SS_UI.closeModal();
      refresh();
    });

    if (hasNativeQr && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (stream) {
        qrCameraStream = stream;
        const vid = document.getElementById('tr-qr-video');
        if (!vid) { stopQrCamera(); return; }
        vid.srcObject = stream;
        vid.play();
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const tick = async function () {
          if (!qrCameraStream || !document.getElementById('tr-qr-video')) { stopQrCamera(); return; }
          try {
            if (vid.readyState >= 2) {
              const codes = await detector.detect(vid);
              if (codes && codes.length && codes[0].rawValue) handleCode(codes[0].rawValue);
            }
          } catch (e) { /* ignore frame error */ }
          qrScanRaf = requestAnimationFrame(tick);
        };
        qrScanRaf = requestAnimationFrame(tick);
      }).catch(function () {
        if (statusEl) statusEl.textContent = gu ? 'કેમેરા પરવાનગી નથી મળી — નીચે GR નં. થી હાજરી નોંધો.' : 'Camera permission denied — use quick GR input below.';
      });
    }
  }

  function exportAccountsExcel(tour, res, fin) {
    if (!global.XLSX) {
      global.SS_UI.showToast(isGu() ? 'Excel લાઇબ્રેરી લોડ થઈ નથી.' : 'Excel library not loaded.', 'error');
      return;
    }
    const wb = global.XLSX.utils.book_new();
    const sumRows = [
      { Metric: 'Tour Title', Value: tour.tour_title || '' },
      { Metric: 'Dates', Value: (tour.from_date || '') + ' to ' + (tour.to_date || '') },
      { Metric: 'Students (Boys / Girls)', Value: res.students.length + ' (' + res.boysCount + ' / ' + res.girlsCount + ')' },
      { Metric: 'Fee Collected (Paid / Total)', Value: fin.collectedFees + ' (' + fin.paidCount + '/' + res.students.length + ')' },
      { Metric: 'Extra Income (Grants/Donations)', Value: fin.extraIncSum },
      { Metric: 'Total Income (INR)', Value: fin.totalIncome },
      { Metric: 'Total Expenses (INR)', Value: fin.totalExpense },
      { Metric: 'Net Balance (INR)', Value: fin.balance },
      { Metric: 'Cost Per Student (INR)', Value: fin.perHead }
    ];
    const ledRows = (tour.tour_data.ledger || []).map(function (x, i) {
      return {
        Sr: i + 1,
        Date: x.date || '',
        Type: x.kind === 'income' ? 'Income' : 'Expense',
        Description: x.head || '',
        Mode: x.mode || '',
        Bill_No: x.billNo || '',
        Amount_INR: Number(x.amount) || 0,
        Note: x.note || ''
      };
    });
    global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(sumRows), 'Summary');
    global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.json_to_sheet(ledRows.length ? ledRows : [{ Info: 'No entries' }]), 'Ledger');
    const fname = 'Shala_Pravas_Accounts_' + (global.SS_PDF ? global.SS_PDF.cleanFilename(tour.tour_title || 'Tour') : 'Tour') + '.xlsx';
    global.XLSX.writeFile(wb, fname);
  }

  /* ==========================================================================
     MODALS: NEW TOUR, ROUTE STOP, GR STUDENT PICKER, MANUAL STUDENT, DUTY, BUS
     ========================================================================== */
  function openNewTourModal(st) {
    const gu = isGu();
    const today = todayIso();
    const body = '<form class="stack-md">' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રવાસનું નામ*' : 'Tour Title*') + '</label><input type="text" id="nt-title" class="input-control" placeholder="દા.ત. સોમનાથ – દ્વારકા શૈક્ષણિક પ્રવાસ" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રસ્થાન તારીખ*' : 'Start Date*') + '</label><input type="date" id="nt-from" class="input-control" value="' + today + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પરત તારીખ' : 'End Date') + '</label><input type="date" id="nt-to" class="input-control" value="' + today + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જિલ્લો (ગુજરાત)' : 'District') + '</label><select id="nt-dist" class="select-control"><option value="">— પસંદ કરો —</option>' +
          GUJARAT_DISTRICTS.map(function (d) { return '<option value="' + esc(d) + '">' + esc(d) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અંદાજિત ફાળો / વિદ્યાર્થી (₹)' : 'Fee / Student (₹)') + '</label><input type="number" id="nt-fee" min="0" class="input-control fin-num" value="0" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="nt-save" class="btn btn-teal btn-sm">➕ ' + (gu ? 'પ્રવાસ બનાવો' : 'Create Tour') + '</button>';
    global.SS_UI.openModal(gu ? '🚌 નવો શાળા પ્રવાસ બનાવો' : '🚌 Create New School Tour', body, foot);

    document.getElementById('nt-save').addEventListener('click', function () {
      const title = (document.getElementById('nt-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'પ્રવાસનું નામ દાખલ કરો.' : 'Enter tour title.', 'error'); return; }
      const fromD = document.getElementById('nt-from').value || today;
      const toD = document.getElementById('nt-to').value || fromD;
      const dist = document.getElementById('nt-dist').value || '';
      const td = defaultTourData(dist);
      td.defaultFee = Math.max(0, Number(document.getElementById('nt-fee').value) || 0);
      const saved = saveTour({
        id: global.SS_STORE.genUuid(),
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        tour_title: title,
        from_date: fromD,
        to_date: toD < fromD ? fromD : toD,
        district: dist,
        status: 'PLANNING',
        tour_data: td
      });
      global.SS_UI.closeModal();
      if (saved) {
        activeTourId = saved.id;
        viewMode = 'workspace';
        activeSection = '';
        global.SS_UI.showToast(gu ? 'નવો પ્રવાસ બની ગયો!' : 'Tour created!', 'success');
        refresh();
      }
    });
  }


  function openDuplicateTourModal(sourceTour, st) {
    const gu = isGu();
    const today = todayIso();
    const body = '<form class="stack-md">' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નવા પ્રવાસનું નામ*' : 'New Tour Title*') + '</label><input type="text" id="dup-title" class="input-control" value="' + esc((sourceTour.tour_title || '') + ' (Copy)') + '" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નવી પ્રસ્થાન તારીખ*' : 'New Start Date*') + '</label><input type="date" id="dup-from" class="input-control" value="' + today + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નવી પરત તારીખ' : 'New End Date') + '</label><input type="date" id="dup-to" class="input-control" value="' + today + '" /></div>' +
      '</div>' +
      '<div class="btn-row">' +
        '<label class="check-pill"><input type="checkbox" id="dup-keep-stu" /> ' + (gu ? 'વિદ્યાર્થી યાદી પણ કોપી કરો' : 'Also copy students') + '</label>' +
        '<label class="check-pill"><input type="checkbox" id="dup-keep-stf" checked /> ' + (gu ? 'સ્ટાફ ફરજો કોપી કરો' : 'Also copy staff duties') + '</label>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="dup-save" class="btn btn-teal btn-sm">📋 ' + (gu ? 'કોપી બનાવો' : 'Duplicate Tour') + '</button>';
    global.SS_UI.openModal(gu ? '📋 પ્રવાસની નવી કોપી બનાવો' : '📋 Duplicate School Tour', body, foot);

    document.getElementById('dup-save').addEventListener('click', function () {
      const title = (document.getElementById('dup-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'પ્રવાસનું નામ લખો.' : 'Enter tour title.', 'error'); return; }
      const fromD = document.getElementById('dup-from').value || today;
      const toD = document.getElementById('dup-to').value || fromD;
      const keepStu = document.getElementById('dup-keep-stu').checked;
      const keepStf = document.getElementById('dup-keep-stf').checked;
      const clonedTd = JSON.parse(JSON.stringify(sourceTour.tour_data || {}));
      clonedTd.grStudentIds = keepStu ? (clonedTd.grStudentIds || []) : [];
      clonedTd.manualStudents = keepStu ? (clonedTd.manualStudents || []) : [];
      clonedTd.studentMeta = {};
      clonedTd.duties = keepStf ? (clonedTd.duties || []) : [];
      clonedTd.seatAssignments = {};
      clonedTd.seatingLocked = false;
      clonedTd.headcountCheckpoints = DEFAULT_CHECKPOINTS.map(function (c) { return { id: c.id, label: c.label, present: {} }; });
      clonedTd.ledger = [];
      clonedTd.photos = [];
      clonedTd.completionReturned = '';
      clonedTd.completionNotes = '';
      if (clonedTd.packetMeta) {
        clonedTd.packetMeta.outwardNo = '';
        clonedTd.packetMeta.outwardDate = today;
      }
      const saved = saveTour({
        id: global.SS_STORE.genUuid(),
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        tour_title: title,
        from_date: fromD,
        to_date: toD < fromD ? fromD : toD,
        district: sourceTour.district || '',
        status: 'PLANNING',
        tour_data: clonedTd
      });
      global.SS_UI.closeModal();
      if (saved) {
        activeTourId = saved.id;
        viewMode = 'workspace';
        activeSection = '';
        global.SS_UI.showToast(gu ? '📋 પ્રવાસની નવી કોપી બની ગઈ!' : '📋 Tour duplicated!', 'success');
        refresh();
      }
    });
  }

  function openStopModal(tour, editId) {
    const gu = isGu();
    const stops = tour.tour_data.routeStops || [];
    const ex = editId ? stops.find(function (s) { return s.id === editId; }) : null;
    const lastDay = stops.length ? (stops[stops.length - 1].day || 1) : 1;

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'દિવસ નં.' : 'Day No.') + '</label><input type="number" id="stp-day" min="1" max="30" class="input-control text-center" value="' + esc(ex ? ex.day : lastDay) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થળ / સ્ટોપનું નામ*' : 'Place / Stop*') + '</label><input type="text" id="stp-place" class="input-control" value="' + esc(ex ? ex.place : '') + '" placeholder="દા.ત. સોમનાથ મંદિર" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'આગમન સમય' : 'Arrival') + '</label><input type="time" id="stp-arr" class="input-control" value="' + esc(ex ? ex.arrival : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રસ્થાન સમય' : 'Departure') + '</label><input type="time" id="stp-dep" class="input-control" value="' + esc(ex ? ex.departure : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રોકાણ (ઓટો)' : 'Halt') + '</label><input type="text" id="stp-halt" class="input-control" value="' + esc(ex ? ex.halt : '') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત (ભોજન / રાત્રિ રોકાણ / પ્રવૃત્તિ)' : 'Notes (Meals / Stay)') + '</label><input type="text" id="stp-notes" class="input-control" value="' + esc(ex ? ex.notes : '') + '" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="stp-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ રૂટ સ્ટોપ સુધારો' : '✏️ Edit Route Stop') : (gu ? '📍 નવો રૂટ સ્ટોપ ઉમેરો' : '📍 Add Route Stop'), body, foot);

    const autoHalt = function () {
      const h = computeHalt(document.getElementById('stp-arr').value, document.getElementById('stp-dep').value);
      if (h) document.getElementById('stp-halt').value = h;
    };
    document.getElementById('stp-arr').addEventListener('change', autoHalt);
    document.getElementById('stp-dep').addEventListener('change', autoHalt);

    document.getElementById('stp-save').addEventListener('click', function () {
      const place = (document.getElementById('stp-place').value || '').trim();
      if (!place) { global.SS_UI.showToast(gu ? 'સ્થળનું નામ દાખલ કરો.' : 'Enter place name.', 'error'); return; }
      const rec = {
        id: ex ? ex.id : uid('stp'),
        day: Math.max(1, parseInt(document.getElementById('stp-day').value, 10) || 1),
        place: place,
        arrival: document.getElementById('stp-arr').value || '',
        departure: document.getElementById('stp-dep').value || '',
        halt: (document.getElementById('stp-halt').value || '').trim(),
        notes: (document.getElementById('stp-notes').value || '').trim()
      };
      const next = stops.slice();
      const idx = next.findIndex(function (x) { return x.id === rec.id; });
      if (idx >= 0) next[idx] = rec; else next.push(rec);
      tour.tour_data.routeStops = next;
      saveTour(tour);
      global.SS_UI.closeModal();
      refresh();
    });
  }

  function openGrStudentPickerModal(tour, st) {
    const gu = isGu();
    const classes = st.classes || [];
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; }).slice().sort(function (a, b) {
      if (String(a.standard) !== String(b.standard)) return (parseInt(a.standard, 10) || 0) - (parseInt(b.standard, 10) || 0);
      return (parseInt(a.roll_no, 10) || 999) - (parseInt(b.roll_no, 10) || 999);
    });
    const picked = new Set(tour.tour_data.grStudentIds || []);
    let fltStd = 'all';
    let fltQ = '';

    const stdOpts = '<option value="all">' + (gu ? 'બધા ધોરણો' : 'All Standards') + '</option>' +
      Array.from(new Set(activeStudents.map(function (s) { return String(s.standard || ''); }).filter(Boolean)))
        .sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); })
        .map(function (sd) { return '<option value="' + esc(sd) + '">' + (gu ? 'ધોરણ ' : 'Std ') + esc(sd) + '</option>'; }).join('');

    const body =
      '<div class="stack-md">' +
        '<div class="form-grid-2">' +
          '<select id="grp-std" class="select-control" style="height:38px;">' + stdOpts + '</select>' +
          '<input type="search" id="grp-q" class="input-control" style="height:38px;" placeholder="' + (gu ? 'નામ કે GR નં. શોધો...' : 'Search Name or GR...') + '" />' +
        '</div>' +
        '<div class="btn-row" style="justify-content:space-between;">' +
          '<span id="grp-cnt" class="badge badge-teal"></span>' +
          '<div class="btn-row">' +
            '<button type="button" id="grp-sel-vis" class="chip-preset">✅ ' + (gu ? 'દેખાતા બધા પસંદ' : 'Select Visible') + '</button>' +
            '<button type="button" id="grp-clr-vis" class="chip-preset">○ ' + (gu ? 'દેખાતા કાઢો' : 'Clear Visible') + '</button>' +
          '</div>' +
        '</div>' +
        '<div id="grp-list" class="btn-row" style="max-height:260px;overflow-y:auto;padding:4px 0;"></div>' +
      '</div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="grp-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'પસંદગી સેવ કરો' : 'Save Selection') + '</button>';
    global.SS_UI.openModal(gu ? '🏫 GR રજિસ્ટરમાંથી પ્રવાસ વિદ્યાર્થી પસંદ કરો' : '🏫 Pick Tour Students from GR', body, foot);

    const getVisible = function () {
      const q = fltQ.trim().toLowerCase();
      return activeStudents.filter(function (s) {
        if (fltStd !== 'all' && String(s.standard) !== fltStd) return false;
        if (q && [s.full_name_gu, s.full_name_en, s.gr_no].join(' ').toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
    };

    const drawList = function () {
      const vis = getVisible();
      document.getElementById('grp-cnt').textContent = (gu ? 'પસંદ કરેલ: ' : 'Selected: ') + picked.size + ' / ' + activeStudents.length;
      const box = document.getElementById('grp-list');
      box.innerHTML = vis.length ? vis.map(function (s) {
        const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        return '<label class="check-pill" style="cursor:pointer;"><input type="checkbox" class="grp-chk" value="' + esc(s.id) + '"' + (picked.has(s.id) ? ' checked' : '') + ' /> ' +
          esc(nm + ' (Std ' + s.standard + (s.division ? ('-' + s.division) : '') + ', GR ' + s.gr_no + ')') +
        '</label>';
      }).join('') : '<span class="field-hint">' + (gu ? 'કોઈ ચાલુ GR વિદ્યાર્થી મળ્યો નથી.' : 'No matching active GR students.') + '</span>';

      box.querySelectorAll('.grp-chk').forEach(function (chk) {
        chk.addEventListener('change', function () {
          if (chk.checked) picked.add(chk.value);
          else picked.delete(chk.value);
          document.getElementById('grp-cnt').textContent = (gu ? 'પસંદ કરેલ: ' : 'Selected: ') + picked.size + ' / ' + activeStudents.length;
        });
      });
    };
    drawList();

    document.getElementById('grp-std').addEventListener('change', function () { fltStd = this.value; drawList(); });
    document.getElementById('grp-q').addEventListener('input', function () { fltQ = this.value; drawList(); });
    document.getElementById('grp-sel-vis').addEventListener('click', function () { getVisible().forEach(function (s) { picked.add(s.id); }); drawList(); });
    document.getElementById('grp-clr-vis').addEventListener('click', function () { getVisible().forEach(function (s) { picked.delete(s.id); }); drawList(); });

    document.getElementById('grp-save').addEventListener('click', function () {
      tour.tour_data.grStudentIds = Array.from(picked);
      saveTour(tour);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (picked.size + ' GR વિદ્યાર્થીઓ પ્રવાસમાં ઉમેરાયા!') : (picked.size + ' GR students linked!'), 'success');
      refresh();
    });
  }

  function openManualStudentModal(tour) {
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થીનું પૂરું નામ*' : 'Student Full Name*') + '</label><input type="text" id="ms-name" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'GR નં. (વૈકલ્પિક)' : 'GR No. (Optional)') + '</label><input type="text" id="ms-gr" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ*' : 'Std*') + '</label><input type="text" id="ms-std" class="input-control" value="9" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વર્ગ' : 'Div') + '</label><input type="text" id="ms-div" class="input-control" value="A" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જાતિ' : 'Gender') + '</label><select id="ms-gen" class="select-control"><option value="Boy">' + (gu ? 'કુમાર (Boy)' : 'Boy') + '</option><option value="Girl">' + (gu ? 'કન્યા (Girl)' : 'Girl') + '</option></select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જન્મ તારીખ (DOB)' : 'DOB') + '</label><input type="date" id="ms-dob" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વાલી મોબાઈલ' : 'Parent Mobile') + '</label><input type="tel" id="ms-mob" maxlength="10" class="input-control fin-num" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બ્લડ ગ્રુપ' : 'Blood Group') + '</label><input type="text" id="ms-bg" class="input-control" placeholder="O+" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="ms-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'ઉમેરો' : 'Add') + '</button>';
    global.SS_UI.openModal(gu ? '➕ મેન્યુઅલ વિદ્યાર્થી ઉમેરો' : '➕ Add Manual Student', body, foot);

    document.getElementById('ms-save').addEventListener('click', function () {
      const nm = (document.getElementById('ms-name').value || '').trim();
      if (!nm) { global.SS_UI.showToast(gu ? 'વિદ્યાર્થીનું નામ લખો.' : 'Enter student name.', 'error'); return; }
      tour.tour_data.manualStudents.push({
        id: uid('mstu'),
        name: nm,
        grNo: (document.getElementById('ms-gr').value || '').trim(),
        std: (document.getElementById('ms-std').value || '9').trim(),
        div: (document.getElementById('ms-div').value || '').trim().toUpperCase(),
        gender: document.getElementById('ms-gen').value,
        dob: document.getElementById('ms-dob').value || '',
        parentMobile: (document.getElementById('ms-mob').value || '').replace(/\D/g, '').slice(0, 10),
        bloodGroup: (document.getElementById('ms-bg').value || '').trim().toUpperCase()
      });
      saveTour(tour);
      global.SS_UI.closeModal();
      refresh();
    });
  }

  function openDutyModal(tour, st) {
    const gu = isGu();
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const buses = tour.tour_data.buses || [];

    const staffOpts = '<option value="">' + (gu ? '— શાળા સ્ટાફમાંથી પસંદ કરો (અથવા નીચે મેન્યુઅલ લખો) —' : '— Pick School Staff (or enter manually below) —') + '</option>' +
      staff.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(pickBi(t.name_en, t.name_gu) + ' (' + pickBi(t.designation_en, t.designation_gu) + ')') + '</option>'; }).join('');
    const busOpts = '<option value="">' + (gu ? 'તમામ / સામાન્ય' : 'All / General') + '</option>' +
      buses.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.regNo || b.label || 'બસ') + '</option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="field-group"><label class="field-label">🔗 ' + (gu ? 'શાળા સ્ટાફ પસંદ કરો' : 'Select School Staff') + '</label><select id="dm-staff" class="select-control">' + staffOpts + '</select></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નામ*' : 'Name*') + '</label><input type="text" id="dm-name" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'હોદ્દો' : 'Designation') + '</label><input type="text" id="dm-desig" class="input-control" value="શિક્ષણ સહાયક" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જાતિ' : 'Gender') + '</label><select id="dm-gen" class="select-control"><option value="Male">' + (gu ? 'પુરુષ (Male)' : 'Male') + '</option><option value="Female">' + (gu ? 'મહિલા (Female)' : 'Female') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મોબાઈલ' : 'Mobile') + '</label><input type="tel" id="dm-mob" maxlength="10" class="input-control fin-num" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રવાસ ફરજ' : 'Tour Duty Role') + '</label><select id="dm-role" class="select-control">' +
          DUTY_ROLES.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બસ ફાળવણી' : 'Assigned Bus') + '</label><select id="dm-bus" class="select-control">' + busOpts + '</select></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="dm-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'ફરજ ઉમેરો' : 'Add Duty') + '</button>';
    global.SS_UI.openModal(gu ? '👨‍🏫 પ્રવાસ એસ્કોર્ટ સ્ટાફ ઉમેરો' : '👨‍🏫 Add Escort Staff Duty', body, foot);

    document.getElementById('dm-staff').addEventListener('change', function () {
      const tr = staff.find(function (t) { return t.id === this.value; }, this);
      if (!tr) return;
      document.getElementById('dm-name').value = pickBi(tr.name_en, tr.name_gu);
      document.getElementById('dm-desig').value = pickBi(tr.designation_en, tr.designation_gu);
      if (tr.gender === 'Female' || tr.gender === 'Male') document.getElementById('dm-gen').value = tr.gender;
      if (tr.mobile) document.getElementById('dm-mob').value = String(tr.mobile).replace(/\D/g, '').slice(0, 10);
    });

    document.getElementById('dm-save').addEventListener('click', function () {
      const nm = (document.getElementById('dm-name').value || '').trim();
      if (!nm) { global.SS_UI.showToast(gu ? 'શિક્ષકનું નામ દાખલ કરો.' : 'Enter staff name.', 'error'); return; }
      tour.tour_data.duties.push({
        id: uid('dty'),
        staffId: document.getElementById('dm-staff').value || '',
        name: nm,
        designation: (document.getElementById('dm-desig').value || '').trim(),
        gender: document.getElementById('dm-gen').value,
        mobile: (document.getElementById('dm-mob').value || '').replace(/\D/g, '').slice(0, 10),
        role: document.getElementById('dm-role').value,
        busId: document.getElementById('dm-bus').value || ''
      });
      saveTour(tour);
      global.SS_UI.closeModal();
      refresh();
    });
  }

  function openBusModal(tour, editId) {
    const gu = isGu();
    const buses = tour.tour_data.buses || [];
    const ex = editId ? buses.find(function (b) { return b.id === editId; }) : null;

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વાહન નંબર*' : 'Reg. No.*') + '</label><input type="text" id="bm-reg" class="input-control" value="' + esc(ex ? ex.regNo : '') + '" placeholder="GJ-08-Z-1234" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વાહન પ્રકાર' : 'Mode') + '</label><select id="bm-mode" class="select-control">' +
          '<option value="private-bus"' + (!ex || ex.mode === 'private-bus' ? ' selected' : '') + '>ખાનગી બસ (ટ્રાવેલ્સ)</option>' +
          '<option value="govt-bus"' + (ex && ex.mode === 'govt-bus' ? ' selected' : '') + '>સરકારી બસ (ST)</option>' +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ટ્રાવેલ્સ / ડેપો નામ' : 'Operator / Depot') + '</label><input type="text" id="bm-op" class="input-control" value="' + esc(ex ? ex.operator : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સીટ લેઆઉટ' : 'Seat Layout') + '</label><select id="bm-lay" class="select-control">' +
          '<option value="bus_2x3_52"' + (!ex || ex.layoutPreset === 'bus_2x3_52' ? ' selected' : '') + '>2×3 સ્ટાન્ડર્ડ બસ (52 સીટ)</option>' +
          '<option value="bus_2x2_40"' + (ex && ex.layoutPreset === 'bus_2x2_40' ? ' selected' : '') + '>2×2 લક્ઝરી બસ (40 સીટ)</option>' +
          '<option value="mini_2x2_32"' + (ex && ex.layoutPreset === 'mini_2x2_32' ? ' selected' : '') + '>2×2 મિની બસ (32 સીટ)</option>' +
          '<option value="tempo_1x2_26"' + (ex && ex.layoutPreset === 'tempo_1x2_26' ? ' selected' : '') + '>1×2 ટેમ્પો ટ્રાવેલર (26 સીટ)</option>' +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કુલ સીટ ક્ષમતા' : 'Seat Capacity') + '</label><input type="number" id="bm-cap" min="8" max="70" class="input-control text-center fin-num" value="' + esc(ex ? ex.capacity : 52) + '" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ડ્રાઇવરનું નામ' : 'Driver Name') + '</label><input type="text" id="bm-drv" class="input-control" value="' + esc(ex ? ex.driverName : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ડ્રાઇવર મોબાઈલ' : 'Driver Mobile') + '</label><input type="tel" id="bm-dmob" maxlength="10" class="input-control fin-num" value="' + esc(ex ? ex.driverMobile : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'લાયસન્સ નં.' : 'Licence No.') + '</label><input type="text" id="bm-lic" class="input-control" value="' + esc(ex ? ex.licenceNo : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સહાયક / કંડક્ટર' : 'Conductor Name') + '</label><input type="text" id="bm-cond" class="input-control" value="' + esc(ex ? ex.conductorName : '') + '" /></div>' +
        '<div class="btn-row" style="align-items:flex-end;">' +
          '<label class="check-pill"><input type="checkbox" id="bm-fire"' + (!ex || ex.hasFireSafety !== false ? ' checked' : '') + ' /> 🧯 ફાયર સેફ્ટી</label>' +
          '<label class="check-pill"><input type="checkbox" id="bm-gps"' + (!ex || ex.hasGps !== false ? ' checked' : '') + ' /> 📡 GPS</label>' +
        '</div>' +
      '</div>' +
      '<div class="sub-box stack-sm">' +
        '<div class="sub-box-title" style="margin:0;">📄 ' + (gu ? 'વાહન કાગળોની મુદત (RTO પત્ર માટે — વૈકલ્પિક)' : 'Vehicle Doc Expiry Dates (Optional)') + '</div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">RC</label><input type="date" id="bm-rc" class="input-control" value="' + esc(ex ? ex.rcExpiry : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'વીમો' : 'Insurance') + '</label><input type="date" id="bm-ins" class="input-control" value="' + esc(ex ? ex.insExpiry : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ફિટનેસ' : 'Fitness') + '</label><input type="date" id="bm-fit" class="input-control" value="' + esc(ex ? ex.fitnessExpiry : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પરમીટ' : 'Permit') + '</label><input type="date" id="bm-per" class="input-control" value="' + esc(ex ? ex.permitExpiry : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">PUC</label><input type="date" id="bm-puc" class="input-control" value="' + esc(ex ? ex.pucExpiry : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ડ્રાઇવર લાયસન્સ મુદત' : 'Licence Expiry') + '</label><input type="date" id="bm-licexp" class="input-control" value="' + esc(ex ? (ex.licenceExpiry || '') : '') + '" /></div>' +
        '</div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="bm-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'બસ સેવ કરો' : 'Save Bus') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ બસ વિગત સુધારો' : '✏️ Edit Bus') : (gu ? '🚌 પ્રવાસ બસ ઉમેરો' : '🚌 Add Tour Bus'), body, foot);

    document.getElementById('bm-lay').addEventListener('change', function () {
      const defaults = { bus_2x3_52: 52, bus_2x2_40: 40, mini_2x2_32: 32, tempo_1x2_26: 26 };
      if (defaults[this.value]) document.getElementById('bm-cap').value = defaults[this.value];
    });

    document.getElementById('bm-save').addEventListener('click', function () {
      const reg = (document.getElementById('bm-reg').value || '').trim().toUpperCase();
      if (!reg) { global.SS_UI.showToast(gu ? 'વાહન નંબર દાખલ કરો.' : 'Enter vehicle registration number.', 'error'); return; }
      const rec = {
        id: ex ? ex.id : uid('bus'),
        label: 'બસ ' + (buses.length + 1),
        regNo: reg,
        mode: document.getElementById('bm-mode').value,
        operator: (document.getElementById('bm-op').value || '').trim(),
        layoutPreset: document.getElementById('bm-lay').value,
        capacity: Math.max(8, Math.min(70, parseInt(document.getElementById('bm-cap').value, 10) || 52)),
        driverName: (document.getElementById('bm-drv').value || '').trim(),
        driverMobile: (document.getElementById('bm-dmob').value || '').replace(/\D/g, '').slice(0, 10),
        licenceNo: (document.getElementById('bm-lic').value || '').trim().toUpperCase(),
        conductorName: (document.getElementById('bm-cond').value || '').trim(),
        conductorMobile: '',
        hasFireSafety: document.getElementById('bm-fire').checked,
        hasGps: document.getElementById('bm-gps').checked,
        rcExpiry: document.getElementById('bm-rc').value || '',
        insExpiry: document.getElementById('bm-ins').value || '',
        fitnessExpiry: document.getElementById('bm-fit').value || '',
        permitExpiry: document.getElementById('bm-per').value || '',
        pucExpiry: document.getElementById('bm-puc').value || '',
        licenceExpiry: (document.getElementById('bm-licexp') && document.getElementById('bm-licexp').value) || ''
      };
      const next = buses.slice();
      const idx = next.findIndex(function (x) { return x.id === rec.id; });
      if (idx >= 0) next[idx] = rec; else next.push(rec);
      tour.tour_data.buses = next;
      activeBusId = rec.id;
      saveTour(tour);
      global.SS_UI.closeModal();
      refresh();
    });
  }

  function syncPacketMetaFromDom(tour) {
    const pm = tour.tour_data.packetMeta || {};
    const v = function (id, fb) { const el = document.getElementById(id); return el ? el.value : fb; };
    tour.tour_data.packetMeta = Object.assign({}, pm, {
      outwardNo: v('pm-outno', pm.outwardNo || '').trim(),
      outwardDate: v('pm-outdt', pm.outwardDate || todayIso()),
      schoolType: v('pm-stype', pm.schoolType || 'સરકારી'),
      principalMobile: v('pm-pmob', pm.principalMobile || '').replace(/\D/g, '').slice(0, 10),
      deoRefNo: v('pm-deoref', pm.deoRefNo || '').trim(),
      govBodyType: v('pm-gov', pm.govBodyType || 'smc'),
      smcResNo: v('pm-resno', pm.smcResNo || '૦૧').trim(),
      smcResDate: v('pm-resdt', pm.smcResDate || todayIso()),
      deoAddressee: v('pm-deo', pm.deoAddressee || '').trim(),
      policeStation: v('pm-pol', pm.policeStation || '').trim(),
      rtoOffice: v('pm-rto', pm.rtoOffice || '').trim(),
      budgetGrant: v('pm-bgrant', pm.budgetGrant || ''),
      budgetBus: v('pm-bbus', pm.budgetBus || ''),
      budgetFood: v('pm-bfood', pm.budgetFood || ''),
      budgetEntry: v('pm-bentry', pm.budgetEntry || ''),
      budgetStay: v('pm-bstay', pm.budgetStay || ''),
      budgetOther: v('pm-bother', pm.budgetOther || '')
    });
  }

  /* ==========================================================================
     DELEGATED EVENT HANDLERS
     ========================================================================== */
  function bindEvents(container) {
    if (container.dataset.trBound === '1') return;
    container.dataset.trBound = '1';

    const getTour = function () {
      const st = global.SS_STORE.getState();
      const raw = (st && st.school_tours || []).find(function (t) { return t.id === activeTourId; });
      return raw ? normalizeTour(raw) : null;
    };

    container.addEventListener('change', function (e) {
      if (e.target.id === 'tr-tour-switch') {
        activeTourId = e.target.value;
        activeBusId = '';
        activeCpId = '';
        selectedSeatKey = '';
        selectedDocIds = null;
        refresh();
      } else if (e.target.id === 'tr-sec-switch') {
        activeSection = e.target.value;
        selectedSeatKey = '';
        refresh();
      } else if (e.target.id === 'tr-split-mode') {
        seatSplitMode = e.target.value;
      } else if (e.target.classList && e.target.classList.contains('tr-doc-chk')) {
        selectedDocIds = Array.from(container.querySelectorAll('.tr-doc-chk:checked')).map(function (c) { return c.value; });
      } else if (e.target.id === 'tr-hide-parent-id') {
        const t = getTour();
        if (t) {
          t.tour_data.hideParentOnId = Boolean(e.target.checked);
          saveTour(t);
          global.SS_UI.showToast(e.target.checked ? (isGu() ? '🔒 ID કાર્ડ પાછળ વાલી નંબર છુપાવાયો' : '🔒 Parent phone hidden on ID cards') : (isGu() ? '📞 ID કાર્ડ પાછળ વાલી નંબર ચાલુ' : '📞 Parent phone visible on ID cards'), 'info');
        }
      } else if (e.target.id === 'tr-hc-bus-flt') {
        hcBusFilter = e.target.value;
        refresh();
      } else if (e.target.id === 'tr-wa-delay') {
        waDelayMins = Math.max(5, Math.min(240, parseInt(e.target.value, 10) || 30));
        refresh();
      } else if (e.target.id === 'inp-tr-photo') {
        const f = e.target.files && e.target.files[0];
        const t = getTour();
        if (!f || !t) return;
        const gu = isGu();
        const cap = window.prompt(gu ? 'આ ફોટોનું શીર્ષક (Caption) લખો (વૈકલ્પિક):' : 'Enter photo caption (optional):', '') || '';
        global.SS_PHOTOS.compressImageFile(f, { maxW: 900, maxH: 700, quality: 0.78 }).then(function (dataUrl) {
          const pid = uid('ph');
          return global.SS_PHOTOS.saveAsset('tours/' + t.id + '/' + pid + '.jpg', dataUrl).then(function (path) {
            t.tour_data.photos.push({ id: pid, path: path, caption: cap.trim() });
            saveTour(t);
            global.SS_UI.showToast(gu ? '📷 ફોટો સેવ થયો!' : '📷 Photo saved!', 'success');
            refresh();
          });
        }).catch(function () {
          global.SS_UI.showToast(gu ? 'ફોટો અપલોડમાં ભૂલ આવી.' : 'Photo upload failed.', 'error');
        });
        e.target.value = '';
      }
    });

    container.addEventListener('input', function (e) {
      if (e.target.id === 'tr-wa-search') {
        waSearch = e.target.value;
        refresh();
      }
    });

    container.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'form-tr-details') {
        e.preventDefault();
        const gu = isGu();
        const tour = getTour();
        if (!tour) return;
        const title = (document.getElementById('td-title').value || '').trim();
        if (!title) { global.SS_UI.showToast(gu ? 'પ્રવાસનું નામ દાખલ કરો.' : 'Enter tour title.', 'error'); return; }
        const fromD = document.getElementById('td-from').value || null;
        const toD = document.getElementById('td-to').value || fromD;
        const dist = document.getElementById('td-dist').value || '';
        const scope = document.getElementById('td-scope').value || 'state';
        const oldDist = tour.district || '';
        const oldScope = tour.tour_data.tourScope || 'state';

        tour.tour_title = title;
        tour.from_date = fromD;
        tour.to_date = (toD && fromD && toD < fromD) ? fromD : toD;
        tour.district = dist;
        tour.status = document.getElementById('td-status').value || 'PLANNING';
        tour.tour_data.tourScope = scope;
        tour.tour_data.district = dist;
        tour.tour_data.taluka = (document.getElementById('td-tal').value || '').trim();
        tour.tour_data.departTime = document.getElementById('td-dep').value || '06:00';
        tour.tour_data.returnTime = document.getElementById('td-ret').value || '20:00';
        tour.tour_data.parentMeetingDate = document.getElementById('td-pmeet').value || '';
        tour.tour_data.defaultFee = Math.max(0, Number(document.getElementById('td-fee').value) || 0);
        tour.tour_data.venues = (document.getElementById('td-venues').value || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        const itemsEl = document.getElementById('td-items');
        if (itemsEl) tour.tour_data.itemsToCarry = (itemsEl.value || '').split(/[\n,]/).map(function (s) { return s.trim(); }).filter(Boolean);
        tour.tour_data.riskyVenue = document.getElementById('td-risky').value;
        tour.tour_data.riskyVenueNote = (document.getElementById('td-risky-note').value || '').trim();

        // Refresh default DEO addressee when District or Scope changes
        if ((dist !== oldDist || scope !== oldScope) && global.SS_TOUR_PDF) {
          tour.tour_data.packetMeta.deoAddressee = 'પ્રતિ,\n' + global.SS_TOUR_PDF.getDefaultAddressee(scope, dist);
        }
        saveTour(tour);
        global.SS_UI.showToast(gu ? 'પ્રવાસ વિગતો સેવ થઈ!' : 'Tour details saved!', 'success');
        refresh();
      }
    });

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-tr-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-tr-act');
      const id = btn.getAttribute('data-id') || '';
      const val = btn.getAttribute('data-val') || '';
      const st = global.SS_STORE.getState();
      const gu = isGu();

      if (act === 'new-tour') { openNewTourModal(st); return; }
      if (act === 'open-tour') {
        activeTourId = id;
        viewMode = 'workspace';
        activeSection = '';
        selectedSeatKey = '';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (act === 'back-hub') {
        viewMode = 'hub';
        activeTourId = '';
        selectedSeatKey = '';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (act === 'open-sec') {
        activeSection = val || 'details';
        selectedSeatKey = '';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (act === 'back-tour-menu') {
        activeSection = '';
        selectedSeatKey = '';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const tour = getTour();
      if (!tour) return;

      if (act === 'dup-tour') { openDuplicateTourModal(tour, st); }
      else if (act === 'del-tour') {
        global.SS_UI.openConfirm(gu ? 'આ પ્રવાસ દૂર કરવો છે?' : 'Delete School Tour?', gu ? 'આ પ્રવાસની તમામ વિગતો કાયમ માટે દૂર થશે.' : 'Permanently delete this school tour?', function () {
          global.SS_STORE.deleteRow('school_tours', tour.id);
          viewMode = 'hub';
          activeTourId = '';
          global.SS_UI.showToast(gu ? 'પ્રવાસ દૂર થયો.' : 'Tour deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'add-stop') { openStopModal(tour, null); }
      else if (act === 'edit-stop') { openStopModal(tour, id); }
      else if (act === 'del-stop') {
        tour.tour_data.routeStops = (tour.tour_data.routeStops || []).filter(function (s) { return s.id !== id; });
        saveTour(tour); refresh();
      }
      else if (act === 'move-stop') {
        const idx = parseInt(id, 10);
        const dir = parseInt(val, 10);
        const arr = (tour.tour_data.routeStops || []).slice();
        const tgt = idx + dir;
        if (tgt >= 0 && tgt < arr.length) {
          const tmp = arr[idx]; arr[idx] = arr[tgt]; arr[tgt] = tmp;
          tour.tour_data.routeStops = arr;
          saveTour(tour); refresh();
        }
      }
      else if (act === 'pick-gr-students') { openGrStudentPickerModal(tour, st); }
      else if (act === 'add-manual-stu') { openManualStudentModal(tour); }
      else if (act === 'toggle-consent') {
        const cur = tour.tour_data.studentMeta[id] || {};
        tour.tour_data.studentMeta[id] = Object.assign({}, cur, { consent: !cur.consent });
        saveTour(tour); refresh();
      }
      else if (act === 'toggle-fee') {
        const cur = tour.tour_data.studentMeta[id] || {};
        tour.tour_data.studentMeta[id] = Object.assign({}, cur, { feePaid: !cur.feePaid });
        saveTour(tour); refresh();
      }
      else if (act === 'edit-med') { openStudentSafetyModal(tour, id); }
      else if (act === 'pdf-emergency-sheet') {
        const res = resolveTourRoster(tour, st);
        await exportEmergencyContactSheetPdf(tour, res, st);
      }
      else if (act === 'toggle-boarding') {
        tour.tour_data.boardingSignOff = tour.tour_data.boardingSignOff || {};
        if (tour.tour_data.boardingSignOff[id]) delete tour.tour_data.boardingSignOff[id];
        else tour.tour_data.boardingSignOff[id] = { time: currentTimeShort(), ts: new Date().toISOString() };
        saveTour(tour); refresh();
      }
      else if (act === 'toggle-dropoff') {
        tour.tour_data.dropoffSignOff = tour.tour_data.dropoffSignOff || {};
        if (tour.tour_data.dropoffSignOff[id]) delete tour.tour_data.dropoffSignOff[id];
        else tour.tour_data.dropoffSignOff[id] = { time: currentTimeShort(), ts: new Date().toISOString() };
        saveTour(tour); refresh();
      }
      else if (act === 'add-incident') { openIncidentModal(tour); }
      else if (act === 'del-incident') {
        tour.tour_data.incidents = (tour.tour_data.incidents || []).filter(function (x) { return x.id !== id; });
        saveTour(tour); refresh();
      }
      else if (act === 'remove-stu') {
        if (val === 'gr') tour.tour_data.grStudentIds = (tour.tour_data.grStudentIds || []).filter(function (x) { return x !== id; });
        else tour.tour_data.manualStudents = (tour.tour_data.manualStudents || []).filter(function (x) { return x.id !== id; });
        saveTour(tour); refresh();
      }
      else if (act === 'add-duty') { openDutyModal(tour, st); }
      else if (act === 'del-duty') {
        tour.tour_data.duties = (tour.tour_data.duties || []).filter(function (d) { return d.id !== id; });
        saveTour(tour); refresh();
      }
      else if (act === 'add-bus') { openBusModal(tour, null); }
      else if (act === 'edit-bus') { openBusModal(tour, id); }
      else if (act === 'sel-bus') { activeBusId = id; selectedSeatKey = ''; refresh(); }
      else if (act === 'del-bus') {
        global.SS_UI.openConfirm(gu ? 'બસ દૂર કરવી છે?' : 'Delete Bus?', gu ? 'આ બસ અને તેની સીટ ગોઠવણી દૂર થશે.' : 'Remove this bus and its seating?', function () {
          tour.tour_data.buses = (tour.tour_data.buses || []).filter(function (b) { return b.id !== id; });
          if (tour.tour_data.seatAssignments) delete tour.tour_data.seatAssignments[id];
          if (activeBusId === id) activeBusId = '';
          saveTour(tour); refresh();
        });
      }
      else if (act === 'toggle-seat-lock') {
        tour.tour_data.seatingLocked = !tour.tour_data.seatingLocked;
        selectedSeatKey = '';
        saveTour(tour);
        global.SS_UI.showToast(tour.tour_data.seatingLocked ? (gu ? '🔒 સીટ વ્યવસ્થા લોક થઈ!' : '🔒 Seating locked!') : (gu ? '🔓 સીટ વ્યવસ્થા અનલોક થઈ.' : '🔓 Seating unlocked.'), 'info');
        refresh();
      }
      else if (act === 'auto-seat') {
        if (tour.tour_data.seatingLocked) return;
        const res = resolveTourRoster(tour, st);
        tour.tour_data.seatAssignments = runAutoSeating(tour, res, seatSplitMode);
        selectedSeatKey = '';
        saveTour(tour);
        global.SS_UI.showToast(gu ? '⚡ ઓટો-સીટ ગોઠવાઈ ગઈ!' : '⚡ Auto-seating complete!', 'success');
        refresh();
      }
      else if (act === 'tap-seat') {
        if (tour.tour_data.seatingLocked) {
          global.SS_UI.showToast(gu ? '🔒 સીટ લોક છે — ફેરફાર કરવા પહેલા Unlock કરો.' : '🔒 Seating is locked.', 'info');
          return;
        }
        if (!activeBusId) return;
        if (!selectedSeatKey) {
          selectedSeatKey = id;
          refresh();
        } else if (selectedSeatKey === id) {
          selectedSeatKey = '';
          refresh();
        } else {
          const all = tour.tour_data.seatAssignments || {};
          const bm = Object.assign({}, all[activeBusId] || {});
          const tmp = bm[selectedSeatKey] || null;
          if (bm[id]) bm[selectedSeatKey] = bm[id]; else delete bm[selectedSeatKey];
          if (tmp) bm[id] = tmp; else delete bm[id];
          all[activeBusId] = bm;
          tour.tour_data.seatAssignments = all;
          selectedSeatKey = '';
          saveTour(tour);
          global.SS_UI.showToast(gu ? 'સીટ અદલાબદલી થઈ!' : 'Seats swapped!', 'success');
          refresh();
        }
      }
      else if (act === 'pdf-seating') {
        const bus = (tour.tour_data.buses || []).find(function (b) { return b.id === activeBusId; });
        if (!bus || !global.SS_TOUR_PDF) return;
        const res = resolveTourRoster(tour, st);
        const layout = buildBusLayout(bus);
        const busMap = (tour.tour_data.seatAssignments && tour.tour_data.seatAssignments[bus.id]) || {};
        await global.SS_TOUR_PDF.exportBusSeatingPdf(tour, bus, layout, busMap, res, st);
      }
      else if (act === 'save-pmeta') {
        syncPacketMetaFromDom(tour);
        saveTour(tour);
        global.SS_UI.showToast(gu ? 'DEO પત્રવ્યવહાર વિગતો સેવ થઈ!' : 'Office metadata saved!', 'success');
      }
      else if (act === 'auto-outward') {
        const nextRef = (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.nextOutwardNo === 'function')
          ? global.SS_OPS_CALC.nextOutwardNo(st)
          : (((st.school && st.school.academic_year) || '2026-27') + '/01');
        const inp = document.getElementById('pm-outno');
        if (inp) inp.value = nextRef;
        syncPacketMetaFromDom(tour);
        saveTour(tour);
        global.SS_UI.showToast((gu ? 'જાવક નં. સેટ થયો: ' : 'Outward No. set: ') + nextRef, 'info');
      }
      else if (act === 'dl-deo-8page') {
        syncPacketMetaFromDom(tour);
        saveTour(tour);
        const pmOut = tour.tour_data.packetMeta && tour.tour_data.packetMeta.outwardNo;
        if (pmOut) {
          const existsOut = (st.prn_circulars || []).some(function (c) { return c && c.direction === 'OUTWARD' && String(c.ref_no || '').trim() === pmOut; });
          if (!existsOut) {
            global.SS_STORE.upsertRow('prn_circulars', {
              academic_year: (st.school && st.school.academic_year) || '2026-27',
              direction: 'OUTWARD',
              ref_no: pmOut,
              letter_date: (tour.tour_data.packetMeta && tour.tour_data.packetMeta.outwardDate) || todayIso(),
              party_office: 'DEO કચેરી' + (tour.district ? (', ' + tour.district) : ''),
              subject: 'શૈક્ષણિક પ્રવાસ મંજુરી દરખાસ્ત — ' + (tour.tour_title || ''),
              action_summary: 'શાળા પ્રવાસ 8-પેજ DEO દરખાસ્ત PDF જારી',
              due_date: null,
              status: 'FILED',
              drive_url: ''
            });
          }
        }
        const res = resolveTourRoster(tour, st);
        const ids8 = (global.SS_TOUR_PDF && global.SS_TOUR_PDF.DEO_8PAGE_IDS) || ['forwarding_letter', 'parishisht_1', 'student_list', 'teacher_duties', 'cert_parent_consent', 'cert_gr_compliance', 'cert_fire_safety', 'cert_id_cards'];
        await global.SS_TOUR_PDF.exportApprovalPackPdf(tour, res, ids8, st);
      }
      else if (act === 'dl-approval-pack') {
        syncPacketMetaFromDom(tour);
        saveTour(tour);
        const docIds = Array.from(container.querySelectorAll('.tr-doc-chk:checked')).map(function (c) { return c.value; });
        if (!docIds.length) { global.SS_UI.showToast(gu ? 'ઓછામાં ઓછું 1 પત્રક પસંદ કરો.' : 'Select at least 1 document.', 'error'); return; }
        selectedDocIds = docIds;
        const pmOut = tour.tour_data.packetMeta && tour.tour_data.packetMeta.outwardNo;
        if (pmOut) {
          const existsOut = (st.prn_circulars || []).some(function (c) { return c && c.direction === 'OUTWARD' && String(c.ref_no || '').trim() === pmOut; });
          if (!existsOut) {
            global.SS_STORE.upsertRow('prn_circulars', {
              academic_year: (st.school && st.school.academic_year) || '2026-27',
              direction: 'OUTWARD',
              ref_no: pmOut,
              letter_date: (tour.tour_data.packetMeta && tour.tour_data.packetMeta.outwardDate) || todayIso(),
              party_office: 'DEO કચેરી' + (tour.district ? (', ' + tour.district) : ''),
              subject: 'શૈક્ષણિક પ્રવાસ મંજુરી દરખાસ્ત — ' + (tour.tour_title || ''),
              action_summary: 'શાળા પ્રવાસ મંજૂરી દરખાસ્ત PDF જારી',
              due_date: null,
              status: 'FILED',
              drive_url: ''
            });
          }
        }
        const res = resolveTourRoster(tour, st);
        await global.SS_TOUR_PDF.exportApprovalPackPdf(tour, res, docIds, st);
      }
      else if (act === 'dl-single-doc') {
        syncPacketMetaFromDom(tour);
        saveTour(tour);
        const res = resolveTourRoster(tour, st);
        await global.SS_TOUR_PDF.exportApprovalPackPdf(tour, res, [val], st);
      }
 
      else if (act === 'pdf-stickers') {
        const bus = (tour.tour_data.buses || []).find(function (b) { return b.id === activeBusId; });
        if (!bus || !global.SS_TOUR_PDF) return;
        const res = resolveTourRoster(tour, st);
        const layout = buildBusLayout(bus);
        const busMap = (tour.tour_data.seatAssignments && tour.tour_data.seatAssignments[bus.id]) || {};
        await global.SS_TOUR_PDF.exportSeatStickersPdf(tour, bus, layout, busMap, res, st);
      }
      else if (act === 'pdf-stu-ids') {
        const res = resolveTourRoster(tour, st);
        if (!res.students.length) { global.SS_UI.showToast(gu ? 'પહેલા વિદ્યાર્થીઓ ઉમેરો.' : 'Add students first.', 'error'); return; }
        const sl = computeSeatLookup(tour);
        await global.SS_TOUR_PDF.exportStudentIdCardsPdf(tour, res, sl, st, { hideParentPhone: Boolean(tour.tour_data.hideParentOnId) });
      }
      else if (act === 'pdf-staff-ids') {
        const res = resolveTourRoster(tour, st);
        await global.SS_TOUR_PDF.exportStaffDriverIdCardsPdf(tour, res, st);
      }
      else if (act === 'sel-cp') { activeCpId = id; refresh(); }
      else if (act === 'add-cp') { openAddCheckpointModal(tour); }
      else if (act === 'toggle-hc') {
        const cp = (tour.tour_data.headcountCheckpoints || []).find(function (c) { return c.id === activeCpId; });
        if (!cp) return;
        cp.present = cp.present || {};
        cp.present[id] = !cp.present[id];
        saveTour(tour); refresh();
      }
      else if (act === 'hc-all-present') {
        const cp = (tour.tour_data.headcountCheckpoints || []).find(function (c) { return c.id === activeCpId; });
        if (!cp) return;
        const res = resolveTourRoster(tour, st);
        const sl = computeSeatLookup(tour);
        cp.present = cp.present || {};
        res.students.forEach(function (s) {
          if (hcBusFilter === 'all' || (sl[s.id] && sl[s.id].busId === hcBusFilter)) cp.present[s.id] = true;
        });
        saveTour(tour); refresh();
      }
      else if (act === 'hc-clear') {
        const cp = (tour.tour_data.headcountCheckpoints || []).find(function (c) { return c.id === activeCpId; });
        if (!cp) return;
        cp.present = {};
        saveTour(tour); refresh();
      }
      else if (act === 'open-qr-scan') {
        const res = resolveTourRoster(tour, st);
        openQrScannerModal(tour, res);
      }
      else if (act === 'wa-bc-copy') {
        const res = resolveTourRoster(tour, st);
        const txt = buildBroadcastText(val, tour, res, st, waDelayMins);
        await copyTourText(txt, gu ? '📋 WhatsApp સંદેશ કોપી થયો!' : '📋 Broadcast message copied!');
      }
      else if (act === 'wa-stu-png') {
        const res = resolveTourRoster(tour, st);
        const stu = res.students.find(function (s) { return s.id === id; });
        if (!stu || !global.SS_TOUR_PDF) return;
        const sl = computeSeatLookup(tour);
        const buddy = (sl[stu.id] && sl[stu.id].buddyId) ? res.students.find(function (x) { return x.id === sl[stu.id].buddyId; }) : null;
        await global.SS_TOUR_PDF.downloadStudentTripCardPng(stu, sl[stu.id], buddy, tour, res, st);
      }
      else if (act === 'wa-stu-copy') {
        const res = resolveTourRoster(tour, st);
        const stu = res.students.find(function (s) { return s.id === id; });
        if (!stu) return;
        const sl = computeSeatLookup(tour);
        const buddy = (sl[stu.id] && sl[stu.id].buddyId) ? res.students.find(function (x) { return x.id === sl[stu.id].buddyId; }) : null;
        const txt = buildStudentCardWaText(stu, sl[stu.id], buddy, tour, res, st);
        await copyTourText(txt, gu ? '📋 વિદ્યાર્થી પ્રવાસ કાર્ડ કોપી થયું!' : '📋 Student trip card copied!');
      }
      else if (act === 'add-ledger') { openLedgerModal(tour, val || 'expense'); }
      else if (act === 'del-ledger') {
        tour.tour_data.ledger = (tour.tour_data.ledger || []).filter(function (x) { return x.id !== id; });
        saveTour(tour); refresh();
      }
      else if (act === 'xl-accounts') {
        const res = resolveTourRoster(tour, st);
        const fin = computeTripFinancials(tour, res);
        exportAccountsExcel(tour, res, fin);
      }
      else if (act === 'pick-photo') {
        const inp = document.getElementById('inp-tr-photo');
        if (inp) inp.click();
      }
      else if (act === 'del-photo') {
        const ph = (tour.tour_data.photos || []).find(function (x) { return x.id === id; });
        if (ph && ph.path && global.SS_PHOTOS) {
          try { await global.SS_PHOTOS.deleteAsset(ph.path); } catch (err) { /* ignore */ }
        }
        tour.tour_data.photos = (tour.tour_data.photos || []).filter(function (x) { return x.id !== id; });
        saveTour(tour); refresh();
      }
      else if (act === 'save-completion') {
        const rEl = document.getElementById('tr-comp-ret');
        const nEl = document.getElementById('tr-comp-notes');
        tour.tour_data.completionReturned = rEl ? rEl.value : '';
        tour.tour_data.completionNotes = nEl ? nEl.value.trim() : '';
        saveTour(tour);
        global.SS_UI.showToast(gu ? 'પૂર્ણતા અહેવાલ વિગત સેવ થઈ!' : 'Completion info saved!', 'success');
      }
      else if (act === 'pdf-completion') {
        const rEl = document.getElementById('tr-comp-ret');
        const nEl = document.getElementById('tr-comp-notes');
        if (rEl) tour.tour_data.completionReturned = rEl.value;
        if (nEl) tour.tour_data.completionNotes = nEl.value.trim();
        saveTour(tour);
        const res = resolveTourRoster(tour, st);
        const fin = computeTripFinancials(tour, res);
        await global.SS_TOUR_PDF.exportCompletionPackPdf(tour, res, fin, st);
      }
    });
  }

  global.SS_MOD_TOUR = {
    render: render,
    normalizeTour: normalizeTour,
    resolveTourRoster: resolveTourRoster,
    buildBusLayout: buildBusLayout,
    computeSeatLookup: computeSeatLookup,
    computeTripFinancials: computeTripFinancials,
    exportAccountsExcel: exportAccountsExcel
  };
})(window);

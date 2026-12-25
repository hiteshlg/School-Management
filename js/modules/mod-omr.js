/* ==========================================================================
   MODULE 16: OMR SNAPGRADE (v2.3 — ઓફલાઇન એકમ કસોટી / MCQ OMR સ્કેનર)
   Standalone MCQ / Unit Test Suite (independent of exam sections).
   4 Focused Sub-Tabs:
     1. Tests & Answer Key (ટેસ્ટ & આન્સર કી + A4 OMR Sheet PDFs)
     2. Camera / Photo Scanner & Fast Tap Grader (સ્કેન & ગ્રેડર)
     3. Ranked Unit Test Scoreboard (સ્કોરબોર્ડ & WhatsApp / PDF / Excel)
     4. Question-wise Item Analysis (પ્રશ્નવાર મુશ્કેલી વિશ્લેષણ)
   100% Offline Pure-JS Canvas 4-Corner Fiducial OMR Engine.
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'tests'; // 'tests' | 'scan' | 'scores' | 'analysis'
  let selectedTestId = '';
  let selectedStudentId = '';
  let manualStudentName = '';
  let manualRollNo = '';
  let draftResponses = [];
  let scanModeUsed = 'MANUAL'; // 'CAMERA' | 'UPLOAD' | 'MANUAL'
  let sensitivityVal = 24;
  let loadedImg = null;
  let detectedCorners = null;
  let activeCornerDrag = null;
  let camStream = null;
  let hostEl = null;

  const TEST_TYPES_GU = {
    UNIT_TEST: 'એકમ કસોટી (Unit Test)',
    WEEKLY_MCQ: 'સાપ્તાહિક MCQ કસોટી',
    PRACTICE: 'પ્રેક્ટિસ / પુનરાવર્તન ટેસ્ટ',
    SCHOLARSHIP: 'NMMS / શિષ્યવૃત્તિ ટેસ્ટ',
    PRELIM: 'પૂર્વ પરીક્ષા MCQ',
    OTHER: 'અન્ય MCQ ટેસ્ટ'
  };
  const TEST_TYPES_EN = {
    UNIT_TEST: 'Unit Test',
    WEEKLY_MCQ: 'Weekly MCQ',
    PRACTICE: 'Practice Test',
    SCHOLARSHIP: 'Scholarship / NMMS',
    PRELIM: 'Prelim MCQ',
    OTHER: 'Other MCQ Test'
  };

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }
  function todayIso() { return global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10); }
  function fmtDate(iso) { return global.SS_OPS_CALC ? global.SS_OPS_CALC.fmtDate(iso) : (iso || '—'); }

  function stopCamera() {
    if (camStream) {
      try { camStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) { /* ignore */ }
      camStream = null;
    }
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function clsLabel(classes, cid, gu) {
    const c = (classes || []).find(function (x) { return x.id === cid; });
    if (!c) return gu ? 'બધા વર્ગ' : 'All Classes';
    return (gu ? 'ધો. ' : 'Std ') + c.standard + (c.division ? '-' + c.division : '');
  }

  function subLabel(subjects, sid) {
    const s = (subjects || []).find(function (x) { return x.id === sid; });
    return s ? pickBi(s.name_en, s.name_gu) : '';
  }

  function getTestStudents(st, test) {
    const active = (st.students || []).filter(function (s) { return s.status === 'active'; });
    let list = active;
    if (test && test.class_id) {
      const cls = (st.classes || []).find(function (c) { return c.id === test.class_id; });
      if (cls) {
        list = active.filter(function (s) {
          return s.class_id === cls.id || (String(s.standard) === String(cls.standard) && String(s.division || 'A') === String(cls.division || 'A'));
        });
      }
    }
    return list.sort(function (a, b) {
      const ra = parseInt(a.roll_no, 10) || parseInt(a.gr_no, 10) || 9999;
      const rb = parseInt(b.roll_no, 10) || parseInt(b.gr_no, 10) || 9999;
      return ra - rb;
    });
  }

  function computeScore(test, responses) {
    const qCnt = Number(test.question_count) || 25;
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];
    const mpq = Number(test.marks_per_q) || 1;
    const neg = Number(test.negative_mark) || 0;
    let c = 0, w = 0, bl = 0;
    for (let i = 0; i < qCnt; i++) {
      const r = (responses[i] || '').toUpperCase();
      const k = (key[i] || '').toUpperCase();
      if (!r) bl++;
      else if (k && r === k) c++;
      else w++;
    }
    const maxScore = Math.round(qCnt * mpq * 100) / 100;
    const rawScore = Math.max(0, Math.round((c * mpq - w * neg) * 100) / 100);
    const pct = maxScore > 0 ? Math.round((rawScore / maxScore) * 1000) / 10 : 0;
    return { correct: c, wrong: w, blank: bl, score: rawScore, maxScore: maxScore, pct: pct };
  }

  function ensureSelectedTest(st) {
    const tests = (st.omr_tests || []).slice().sort(function (a, b) {
      return String(b.test_date || '').localeCompare(String(a.test_date || ''));
    });
    if (!selectedTestId || !tests.some(function (t) { return t.id === selectedTestId; })) {
      selectedTestId = tests[0] ? tests[0].id : '';
      draftResponses = [];
      loadedImg = null;
      detectedCorners = null;
    }
    return tests.find(function (t) { return t.id === selectedTestId; }) || null;
  }

  function syncDraftLength(test) {
    const qCnt = Number(test.question_count) || 25;
    if (draftResponses.length !== qCnt) {
      const next = new Array(qCnt).fill('');
      for (let i = 0; i < Math.min(qCnt, draftResponses.length); i++) next[i] = draftResponses[i] || '';
      draftResponses = next;
    }
  }

  function loadStudentExistingOrEmpty(st, test, stuId) {
    const qCnt = Number(test.question_count) || 25;
    const ex = (st.omr_results || []).find(function (r) { return r.test_id === test.id && stuId && r.student_id === stuId; });
    if (ex && Array.isArray(ex.responses)) {
      draftResponses = new Array(qCnt).fill('');
      for (let i = 0; i < Math.min(qCnt, ex.responses.length); i++) draftResponses[i] = ex.responses[i] || '';
      scanModeUsed = ex.scan_mode || 'MANUAL';
    } else {
      draftResponses = new Array(qCnt).fill('');
    }
  }

  async function copyText(txt, okMsg) {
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

  /* ==========================================================================
     OPTICAL 4-CORNER FIDUCIAL & BUBBLE SCANNER ENGINE (100% OFFLINE CANVAS)
     ========================================================================== */
  function evaluateCornerGeometry(c) {
    if (!c || !c.tl || !c.tr || !c.bl || !c.br) return { foundCount: 0, geometryOk: false, confidence: 'LOW' };
    const corners = [c.tl, c.tr, c.bl, c.br];
    const foundCount = corners.filter(function (pt) { return Boolean(pt.found); }).length;

    const topW = c.tr.x - c.tl.x;
    const botW = c.br.x - c.bl.x;
    const leftH = c.bl.y - c.tl.y;
    const rightH = c.br.y - c.tr.y;
    const avgW = (topW + botW) / 2;
    const avgH = (leftH + rightH) / 2;

    const validOrder = topW > 0.30 && botW > 0.30 && leftH > 0.25 && rightH > 0.25;
    const skewOk = Math.abs(topW - botW) < 0.28 && Math.abs(leftH - rightH) < 0.28 &&
                   Math.abs(c.tl.y - c.tr.y) < 0.22 && Math.abs(c.bl.y - c.br.y) < 0.22;
    const areaOk = (avgW * avgH) >= 0.15;
    const geometryOk = Boolean(validOrder && skewOk && areaOk);

    const minScore = Math.min.apply(null, corners.map(function (pt) { return typeof pt.score === 'number' ? pt.score : 0; }));
    let confidence = 'LOW';
    if (c.userAdjusted && geometryOk) confidence = 'MANUAL';
    else if (foundCount === 4 && geometryOk && minScore >= 0.72) confidence = 'HIGH';
    else if (foundCount === 4 && geometryOk) confidence = 'MEDIUM';

    return { foundCount: foundCount, geometryOk: geometryOk, confidence: confidence, minScore: Math.round(minScore * 100) };
  }

  function detectFourCorners(imgCanvas) {
    const w = imgCanvas.width;
    const h = imgCanvas.height;
    const ctx = imgCanvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, w, h).data;

    function findCornerInZone(x0f, y0f, x1f, y1f, defX, defY) {
      const x0 = Math.max(0, Math.floor(w * x0f));
      const y0 = Math.max(0, Math.floor(h * y0f));
      const x1 = Math.min(w - 1, Math.floor(w * x1f));
      const y1 = Math.min(h - 1, Math.floor(h * y1f));

      let minL = 255, maxL = 0;
      const step = Math.max(1, Math.floor(Math.min(x1 - x0, y1 - y0) / 90));
      for (let y = y0; y <= y1; y += step) {
        for (let x = x0; x <= x1; x += step) {
          const idx = (y * w + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (lum < minL) minL = lum;
          if (lum > maxL) maxL = lum;
        }
      }
      const contrast = maxL - minL;
      const thr = minL + contrast * 0.28;
      const win = Math.max(6, Math.round(Math.min(w, h) * 0.022));
      let bestScore = -1, bestX = defX * w, bestY = defY * h;
      const stride = Math.max(2, Math.floor(win / 3));

      if (contrast >= 35) {
        for (let y = y0 + win; y <= y1 - win; y += stride) {
          for (let x = x0 + win; x <= x1 - win; x += stride) {
            let darkCnt = 0, tot = 0;
            for (let dy = -Math.floor(win / 2); dy <= Math.floor(win / 2); dy += 2) {
              for (let dx = -Math.floor(win / 2); dx <= Math.floor(win / 2); dx += 2) {
                const idx = ((y + dy) * w + (x + dx)) * 4;
                const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
                if (lum <= thr) darkCnt++;
                tot++;
              }
            }
            const ratio = tot ? (darkCnt / tot) : 0;
            if (ratio > 0.62 && ratio > bestScore) {
              bestScore = ratio;
              bestX = x;
              bestY = y;
            }
          }
        }
      }
      return { x: bestX / w, y: bestY / h, found: bestScore > 0.62, score: bestScore > 0 ? bestScore : 0 };
    }

    const res = {
      tl: findCornerInZone(0.02, 0.14, 0.30, 0.44, 0.08, 0.27),
      tr: findCornerInZone(0.70, 0.14, 0.98, 0.44, 0.92, 0.27),
      bl: findCornerInZone(0.02, 0.68, 0.30, 0.98, 0.08, 0.93),
      br: findCornerInZone(0.70, 0.68, 0.98, 0.98, 0.92, 0.93),
      userAdjusted: false
    };
    return Object.assign(res, evaluateCornerGeometry(res));
  }

  function bilinearPt(c, u, v) {
    const topX = c.tl.x * (1 - u) + c.tr.x * u;
    const topY = c.tl.y * (1 - u) + c.tr.y * u;
    const botX = c.bl.x * (1 - u) + c.br.x * u;
    const botY = c.bl.y * (1 - u) + c.br.y * u;
    return { x: topX * (1 - v) + botX * v, y: topY * (1 - v) + botY * v };
  }

  function runOpticalBubbleRead(test, imgCanvas, corners, sensitivity) {
    const geom = global.SS_P11_PDF.getOmrGridGeometry(test.question_count, test.options_count);
    const w = imgCanvas.width;
    const h = imgCanvas.height;
    const ctx = imgCanvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, w, h).data;

    const spanPxW = Math.hypot((corners.tr.x - corners.tl.x) * w, (corners.tr.y - corners.tl.y) * h);
    const spanPxH = Math.hypot((corners.bl.x - corners.tl.x) * w, (corners.bl.y - corners.tl.y) * h);

    function meanLumCircle(cx, cy, rMin, rMax) {
      let sum = 0, cnt = 0;
      const r0 = Math.max(0, Math.floor(rMin));
      const r1 = Math.max(2, Math.ceil(rMax));
      for (let dy = -r1; dy <= r1; dy++) {
        const py = Math.round(cy + dy);
        if (py < 0 || py >= h) continue;
        for (let dx = -r1; dx <= r1; dx++) {
          const dist2 = dx * dx + dy * dy;
          if (dist2 < r0 * r0 || dist2 > r1 * r1) continue;
          const px = Math.round(cx + dx);
          if (px < 0 || px >= w) continue;
          const idx = (py * w + px) * 4;
          sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          cnt++;
        }
      }
      return cnt ? (sum / cnt) : 255;
    }

    const qCount = geom.qCnt;
    const oCount = geom.oCnt;
    const responses = new Array(qCount).fill('');

    for (let q = 0; q < qCount; q++) {
      const qBubs = geom.bubbles.slice(q * oCount, (q + 1) * oCount);
      const scores = qBubs.map(function (b) {
        const pt = bilinearPt(corners, b.u, b.v);
        const cx = pt.x * w;
        const cy = pt.y * h;
        const rad = Math.max(4, Math.min(b.rU * spanPxW, b.rV * spanPxH));
        const innerLum = meanLumCircle(cx, cy, 0, rad * 0.72);
        const outerLum = meanLumCircle(cx, cy, rad * 1.15, rad * 1.55);
        return { opt: b.optChar, darkness: outerLum - innerLum };
      });
      const sorted = scores.slice().sort(function (a, b) { return b.darkness - a.darkness; });
      if (sorted[0] && sorted[0].darkness >= sensitivity) {
        if (sorted[1] && sorted[1].darkness >= sensitivity && (sorted[0].darkness - sorted[1].darkness) < 10) {
          responses[q] = 'MULTI';
        } else {
          responses[q] = sorted[0].opt;
        }
      } else {
        responses[q] = '';
      }
    }
    return responses;
  }

  function renderScanCanvas(test) {
    const cvs = document.getElementById('omr-scan-canvas');
    if (!cvs || !loadedImg || !detectedCorners || !test) return;
    const maxW = 560;
    const scale = Math.min(1, maxW / loadedImg.width);
    cvs.width = Math.round(loadedImg.width * scale);
    cvs.height = Math.round(loadedImg.height * scale);
    const ctx = cvs.getContext('2d');
    ctx.drawImage(loadedImg, 0, 0, cvs.width, cvs.height);

    const w = cvs.width, h = cvs.height;
    const c = detectedCorners;
    const isReliable = c.confidence === 'HIGH' || c.confidence === 'MEDIUM' || c.confidence === 'MANUAL';
    ctx.strokeStyle = isReliable ? '#0F766E' : '#E11D48';
    ctx.lineWidth = 2.2;
    if (!isReliable) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(c.tl.x * w, c.tl.y * h);
    ctx.lineTo(c.tr.x * w, c.tr.y * h);
    ctx.lineTo(c.br.x * w, c.br.y * h);
    ctx.lineTo(c.bl.x * w, c.bl.y * h);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    ['tl', 'tr', 'bl', 'br'].forEach(function (k) {
      const pt = c[k];
      ctx.fillStyle = (pt.found || c.userAdjusted) ? '#14B8A6' : '#E11D48';
      ctx.beginPath();
      ctx.arc(pt.x * w, pt.y * h, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    const geom = global.SS_P11_PDF.getOmrGridGeometry(test.question_count, test.options_count);
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];
    const spanPxW = Math.hypot((c.tr.x - c.tl.x) * w, (c.tr.y - c.tl.y) * h);
    const spanPxH = Math.hypot((c.bl.x - c.tl.x) * w, (c.bl.y - c.tl.y) * h);

    geom.bubbles.forEach(function (b) {
      const pt = bilinearPt(c, b.u, b.v);
      const cx = pt.x * w;
      const cy = pt.y * h;
      const rad = Math.max(4, Math.min(b.rU * spanPxW, b.rV * spanPxH));
      const resp = draftResponses[b.qIdx] || '';
      const k = key[b.qIdx] || '';

      if (resp === b.optChar) {
        const isRight = k && resp === k;
        ctx.strokeStyle = isRight ? '#16A34A' : '#E11D48';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, rad + 1, 0, Math.PI * 2);
        ctx.stroke();
      } else if (k === b.optChar && resp !== k) {
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.arc(cx, cy, rad + 1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  }

  function processCapturedSource(imgOrVideo, test, modeTag) {
    const off = document.createElement('canvas');
    const srcW = imgOrVideo.videoWidth || imgOrVideo.naturalWidth || imgOrVideo.width;
    const srcH = imgOrVideo.videoHeight || imgOrVideo.naturalHeight || imgOrVideo.height;
    const maxDim = 1100;
    const ratio = Math.min(1, maxDim / Math.max(srcW, srcH));
    off.width = Math.round(srcW * ratio);
    off.height = Math.round(srcH * ratio);
    const ctx = off.getContext('2d');
    ctx.drawImage(imgOrVideo, 0, 0, off.width, off.height);

    loadedImg = off;
    detectedCorners = detectFourCorners(off);
    scanModeUsed = modeTag;
    const qCnt = Number(test.question_count) || 25;

    if (detectedCorners.confidence === 'LOW') {
      // Do NOT silently grade misaligned fallback coordinates — warn teacher clearly
      draftResponses = new Array(qCnt).fill('');
      refresh();
      setTimeout(function () { renderScanCanvas(test); }, 30);
      global.SS_UI.showToast(
        isGu()
          ? ('⚠️ માત્ર ' + detectedCorners.foundCount + '/4 કાળા ખૂણા મળ્યા! સીધું ગ્રેડિંગ રોક્યું છે — ફરી ફોટો લો અથવા 4 લાલ ખૂણા ગોઠવી "ફરી સ્કેન" દબાવો.')
          : ('⚠️ Only ' + detectedCorners.foundCount + '/4 corner markers locked! Auto-grading paused — retake a clearer photo or drag red corners & tap Re-Scan.'),
        'error'
      );
      return;
    }

    draftResponses = runOpticalBubbleRead(test, off, detectedCorners, sensitivityVal);
    refresh();
    setTimeout(function () { renderScanCanvas(test); }, 30);
    global.SS_UI.showToast(
      isGu()
        ? '✅ 4/4 ખૂણા ચોક્કસ ઓળખાયા — OMR સ્કેન પૂર્ણ! કોઈ બબલ બદલવું હોય તો નીચે ટેપ કરો.'
        : '✅ 4/4 corners locked — OMR Scanned! Verify or tap any bubble below.',
      'success'
    );
  }

  /* ==========================================================================
     MAIN RENDER
     ========================================================================== */
  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const gu = isGu();
    const activeTest = ensureSelectedTest(st);
    const allTests = st.omr_tests || [];
    const allResults = st.omr_results || [];
    const testResults = activeTest ? allResults.filter(function (r) { return r.test_id === activeTest.id; }) : [];

    const tabs = [
      { id: 'tests',    icon: '📝', label: gu ? 'ટેસ્ટ & આન્સર કી' : 'Tests & Key', count: allTests.length },
      { id: 'scan',     icon: '📷', label: gu ? 'સ્કેન & ગ્રેડર' : 'Scan & Grade', count: testResults.length },
      { id: 'scores',   icon: '🏆', label: gu ? 'સ્કોરબોર્ડ' : 'Scoreboard', count: testResults.length },
      { id: 'analysis', icon: '📊', label: gu ? 'પ્રશ્નવાર વિશ્લેષણ' : 'Item Analysis', count: activeTest ? activeTest.question_count : 0 }
    ];

    let body = '';
    if (activeTab === 'tests') body = buildTestsTab(st, activeTest, gu);
    else if (activeTab === 'scan') body = buildScanTab(st, activeTest, testResults, gu);
    else if (activeTab === 'scores') body = buildScoresTab(st, activeTest, testResults, gu);
    else body = buildAnalysisTab(st, activeTest, testResults, gu);

    const avgPct = testResults.length
      ? Math.round((testResults.reduce(function (s, r) { return s + (Number(r.percentage) || 0); }, 0) / testResults.length) * 10) / 10
      : 0;

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>📷</span><span>' + (gu ? 'OMR SnapGrade — એકમ કસોટી અને MCQ સ્કેનર' : 'OMR SnapGrade — Unit Test & MCQ Scanner') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'પરીક્ષા સિવાયની એકમ કસોટી / MCQ ટેસ્ટ માટે કોરી અને પ્રી-ફિલ્ડ A4 OMR શીટ PDF, કેમેરા સ્કેનર, સ્કોરબોર્ડ અને પ્રશ્નવાર વિશ્લેષણ.' : 'Standalone Unit Test & MCQ OMR sheets (Blank / 2-in-1 / GR Class Pack), offline camera/photo bubble scanner, scoreboard & item analysis.') + '</p>' +
              '</div>' +
              (activeTest ? '<button type="button" class="btn btn-white-hero" data-omr-cmd="xl-omr">📊 ' + (gu ? 'Excel એક્સપોર્ટ' : 'Export Excel') + '</button>' : '') +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<button type="button" class="hero-chip" data-omr-cmd="open-test" style="cursor:pointer;">➕ ' + (gu ? 'નવી OMR ટેસ્ટ' : 'New OMR Test') + '</button>' +
              (activeTest ? '<button type="button" class="hero-chip" data-omr-cmd="tab" data-val="scan" style="cursor:pointer;background:rgba(20,145,135,0.42);">📷 ' + (gu ? 'પેપર સ્કેન કરો' : 'Scan Sheets') + '</button>' : '') +
              (activeTest ? '<button type="button" class="hero-chip" data-omr-cmd="pdf-omr-blank" style="cursor:pointer;">📄 ' + (gu ? 'કોરી OMR PDF' : 'Blank OMR PDF') + '</button>' : '') +
              (activeTest ? '<button type="button" class="hero-chip" data-omr-cmd="pdf-omr-pack" style="cursor:pointer;">🖨️ ' + (gu ? 'ક્લાસ OMR પેક' : 'Class OMR Pack') + '</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-omr-cmd="tab" data-val="tests"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ OMR ટેસ્ટ' : 'Total OMR Tests') + '</span><span class="kpi-emoji-badge kpi-bg-navy">📝</span></div><div class="kpi-value fin-num">' + allTests.length + '</div><div class="kpi-sub">' + (gu ? 'એકમ કસોટી / MCQ' : 'Unit & MCQ Tests') + '</div></button>' +
          '<button type="button" class="kpi-card accent-teal" data-omr-cmd="tab" data-val="scan"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'તપાસેલ શીટ્સ' : 'Sheets Graded') + '</span><span class="kpi-emoji-badge kpi-bg-teal">📷</span></div><div class="kpi-value fin-num">' + testResults.length + '</div><div class="kpi-sub">' + (activeTest ? esc(activeTest.title) : (gu ? 'ટેસ્ટ પસંદ કરો' : 'Select test')) + '</div></button>' +
          '<button type="button" class="kpi-card accent-blue" data-omr-cmd="tab" data-val="scores"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'વર્ગ સરેરાશ' : 'Class Average') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🏆</span></div><div class="kpi-value fin-num">' + avgPct + '%</div><div class="kpi-sub">' + (gu ? 'પસંદ કરેલ ટેસ્ટ' : 'Selected test avg') + '</div></button>' +
          '<button type="button" class="kpi-card accent-amber" data-omr-cmd="tab" data-val="analysis"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ પ્રશ્નો' : 'Questions') + '</span><span class="kpi-emoji-badge kpi-bg-amber">📊</span></div><div class="kpi-value fin-num">' + (activeTest ? activeTest.question_count : 0) + '</div><div class="kpi-sub">' + (activeTest ? ((gu ? 'કી સેટ: ' : 'Key Set: ') + (activeTest.answer_key || []).filter(Boolean).length + '/' + activeTest.question_count) : '—') + '</div></button>' +
        '</div>' +

        (allTests.length ? (
          '<div class="card"><div class="card-pad" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex:1;min-width:220px;">' +
              '<strong style="font-size:13px;white-space:nowrap;">🎯 ' + (gu ? 'સક્રિય ટેસ્ટ:' : 'Active Test:') + '</strong>' +
              '<select id="omr-test-sel" class="select-control" style="max-width:440px;height:38px;font-size:13px;">' +
                allTests.slice().sort(function (a, b) { return String(b.test_date || '').localeCompare(String(a.test_date || '')); }).map(function (t) {
                  return '<option value="' + esc(t.id) + '"' + (t.id === selectedTestId ? ' selected' : '') + '>' + esc(t.title + ' — ' + clsLabel(st.classes, t.class_id, gu) + ' (' + fmtDate(t.test_date) + ')') + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-omr-cmd="edit-test">✏️ ' + (gu ? 'ટેસ્ટ સુધારો' : 'Edit Test') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-omr-cmd="open-test">➕ ' + (gu ? 'નવી ટેસ્ટ' : 'New Test') + '</button>' +
            '</div>' +
          '</div></div>'
        ) : '') +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-omr-cmd="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              '<span class="subtab-count">' + tb.count + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +

        body +
      '</div>';

    bindEvents(container, st, activeTest);
    if (activeTab === 'scan' && loadedImg && detectedCorners && activeTest) {
      renderScanCanvas(activeTest);
    }
  }

  /* ---------- TAB 1: TESTS & ANSWER KEY BUILDER ---------- */
  function buildTestsTab(st, test, gu) {
    if (!test) {
      return '<div class="card"><div class="card-pad"><div class="empty-inline-box">' +
        '<div style="font-size:32px;">📷</div>' +
        '<strong>' + (gu ? 'હજુ કોઈ OMR એકમ કસોટી બનાવેલ નથી' : 'No OMR MCQ Tests Created Yet') + '</strong>' +
        '<span class="field-hint">' + (gu ? 'નવી ટેસ્ટ બનાવો → આન્સર કી સેટ કરો → કોરી અથવા પ્રી-ફિલ્ડ ક્લાસ OMR PDF પ્રિન્ટ કરો → કેમેરાથી સેકન્ડોમાં તપાસો.' : 'Create a test → set Answer Key → print Blank or Pre-Filled GR Class Pack OMR PDFs → scan offline with camera.') + '</span>' +
        '<button type="button" class="btn btn-teal btn-sm" data-omr-cmd="open-test">➕ ' + (gu ? 'પ્રથમ OMR ટેસ્ટ બનાવો' : 'Create First OMR Test') + '</button>' +
      '</div></div></div>';
    }

    const qCnt = Number(test.question_count) || 25;
    const oCnt = test.options_count === 5 ? 5 : 4;
    const opts = ['A', 'B', 'C', 'D', 'E'].slice(0, oCnt);
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];
    const keyFilled = key.filter(Boolean).length;
    const typeLbl = (gu ? TEST_TYPES_GU[test.test_type] : TEST_TYPES_EN[test.test_type]) || test.test_type;

    let keyGrid = '';
    for (let q = 0; q < qCnt; q++) {
      const cur = (key[q] || '').toUpperCase();
      keyGrid += '<div style="display:flex;align-items:center;gap:6px;padding:5px 8px;border:1px solid var(--slate-200);border-radius:10px;background:#FFFFFF;">' +
        '<span style="font-size:12px;font-weight:700;color:var(--navy-800);min-width:26px;">Q' + (q + 1) + '</span>' +
        opts.map(function (ch) {
          const isSel = cur === ch;
          return '<button type="button" data-omr-keyq="' + q + '" data-omr-keyo="' + ch + '" style="width:28px;height:28px;border-radius:999px;border:1.5px solid ' + (isSel ? '#0F766E' : '#CBD5E1') + ';background:' + (isSel ? '#0F766E' : '#F8FAFC') + ';color:' + (isSel ? '#FFFFFF' : '#334155') + ';font-size:11.5px;font-weight:700;cursor:pointer;">' + ch + '</button>';
        }).join('') +
      '</div>';
    }

    return '<div class="stack-md">' +
      '<div class="card">' +
        '<div class="card-head">' +
          '<div>' +
            '<h3 class="card-title"><span>📄</span><span>' + esc(test.title) + '</span></h3>' +
            '<p class="card-subtitle">' + esc(typeLbl) + ' • ' + esc(clsLabel(st.classes, test.class_id, gu)) + (subLabel(st.subjects, test.subject_id) ? (' • ' + esc(subLabel(st.subjects, test.subject_id))) : '') + ' • ' + esc(fmtDate(test.test_date)) + ' • ' + (gu ? ('દરેક પ્રશ્ન: ' + test.marks_per_q + ' ગુણ' + (Number(test.negative_mark) > 0 ? (' | નેગેટિવ: -' + test.negative_mark) : '')) : (test.marks_per_q + ' mark/Q')) + '</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-omr-cmd="pdf-omr-blank">📄 ' + (gu ? 'કોરી OMR (Full A4)' : 'Blank Full A4') + '</button>' +
            (qCnt <= 30 ? '<button type="button" class="btn btn-soft btn-sm" data-omr-cmd="pdf-omr-blank2">📄 ' + (gu ? '2-in-1 કોરી OMR' : 'Blank 2-in-1') + '</button>' : '') +
            '<button type="button" class="btn btn-teal btn-sm" data-omr-cmd="pdf-omr-pack">🖨️ ' + (gu ? 'ક્લાસ પ્રી-ફિલ્ડ OMR પેક' : 'GR Class Pack PDF') + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-omr-cmd="del-test">🗑️</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
            '<div><strong>🔑 ' + (gu ? 'આન્સર કી સેટ કરો' : 'Set Answer Key') + '</strong> <span class="badge ' + (keyFilled === qCnt ? 'badge-success' : 'badge-warn') + '">' + keyFilled + ' / ' + qCnt + '</span></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-omr-cmd="paste-key">⚡ ' + (gu ? 'ઝડપી કી પેસ્ટ (ABCD...)' : 'Quick Paste Key') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-omr-cmd="tab" data-val="scan">📷 ' + (gu ? 'સ્કેન શરૂ કરો →' : 'Start Scanning →') + '</button>' +
            '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px;">' + keyGrid + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- TAB 2: CAMERA / PHOTO SCANNER & FAST TAP GRADER ---------- */
  function buildScanTab(st, test, testResults, gu) {
    if (!test) return buildTestsTab(st, null, gu);
    syncDraftLength(test);

    const students = getTestStudents(st, test);
    const gradedSet = new Set(testResults.map(function (r) { return r.student_id; }).filter(Boolean));
    if (!selectedStudentId && students.length) {
      const nextUngraded = students.find(function (s) { return !gradedSet.has(s.id); });
      selectedStudentId = nextUngraded ? nextUngraded.id : students[0].id;
      loadStudentExistingOrEmpty(st, test, selectedStudentId);
    }

    const stuOpts = '<option value="__MANUAL__">' + (gu ? '— મેન્યુઅલ નામ દાખલ કરો —' : '— Enter Name Manually —') + '</option>' +
      students.map(function (s) {
        const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        const done = gradedSet.has(s.id) ? ' ✅' : '';
        return '<option value="' + esc(s.id) + '"' + (selectedStudentId === s.id ? ' selected' : '') + '>' + esc((s.roll_no ? ('R-' + s.roll_no + ' • ') : '') + nm + ' (GR ' + (s.gr_no || '—') + ')' + done) + '</option>';
      }).join('');

    const sc = computeScore(test, draftResponses);
    const qCnt = Number(test.question_count) || 25;
    const oCnt = test.options_count === 5 ? 5 : 4;
    const opts = ['A', 'B', 'C', 'D', 'E'].slice(0, oCnt);
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];

    let respGrid = '';
    for (let q = 0; q < qCnt; q++) {
      const r = (draftResponses[q] || '').toUpperCase();
      const k = (key[q] || '').toUpperCase();
      const stateBg = !r ? '#FFFFFF' : (r === 'MULTI' ? '#FFFBEB' : (k && r === k ? '#F0FDF4' : '#FFF1F2'));
      respGrid += '<div style="display:flex;align-items:center;gap:5px;padding:5px 7px;border:1px solid var(--slate-200);border-radius:10px;background:' + stateBg + ';">' +
        '<span style="font-size:11.5px;font-weight:700;color:var(--navy-800);min-width:24px;">Q' + (q + 1) + '</span>' +
        opts.map(function (ch) {
          const isSel = r === ch;
          let bg = '#F8FAFC', fg = '#334155', bd = '#CBD5E1';
          if (isSel) {
            const ok = k && r === k;
            bg = ok ? '#15803D' : '#BE123C'; fg = '#FFFFFF'; bd = bg;
          } else if (k === ch) {
            bd = '#0F766E'; fg = '#0F766E';
          }
          return '<button type="button" data-omr-rq="' + q + '" data-omr-ro="' + ch + '" style="width:27px;height:27px;border-radius:999px;border:1.5px solid ' + bd + ';background:' + bg + ';color:' + fg + ';font-size:11px;font-weight:700;cursor:pointer;">' + ch + '</button>';
        }).join('') +
        (r === 'MULTI' ? '<span class="badge badge-warn" style="font-size:9px;padding:1px 4px;">2x</span>' : '') +
      '</div>';
    }

    return '<div class="stack-md">' +
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📷</span><span>' + (gu ? 'OMR કેમેરા / ફોટો સ્કેનર અને ઝડપી ટેપ ગ્રેડર' : 'OMR Camera / Photo Scanner & Fast Tap Grader') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<span class="badge badge-success">' + (gu ? 'સાચા: ' : 'Right: ') + sc.correct + '</span>' +
            '<span class="badge badge-danger">' + (gu ? 'ખોટા: ' : 'Wrong: ') + sc.wrong + '</span>' +
            '<span class="badge badge-muted">' + (gu ? 'ખાલી: ' : 'Blank: ') + sc.blank + '</span>' +
            '<span class="badge badge-navy">' + (gu ? 'ગુણ: ' : 'Score: ') + sc.score + ' / ' + sc.maxScore + ' (' + sc.pct + '%)</span>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="form-grid-2">' +
            '<div class="field-group">' +
              '<label class="field-label">' + (gu ? 'વિદ્યાર્થી પસંદ કરો (GR — બાકી વિદ્યાર્થી આપમેળે આગળ વધશે)' : 'Select Student (Auto-advances to next ungraded)') + '</label>' +
              '<select id="omr-stu-sel" class="select-control">' + stuOpts + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label class="field-label">' + (gu ? 'કેમેરા / ફોટો અપલોડ વિકલ્પ' : 'Scan Options') + '</label>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-teal btn-sm" data-omr-cmd="start-cam">📸 ' + (gu ? 'લાઇવ કેમેરા' : 'Live Camera') + '</button>' +
                '<label class="btn btn-primary btn-sm" style="cursor:pointer;">🖼️ ' + (gu ? 'ફોટો લો / અપલોડ' : 'Snap / Upload Photo') + '<input type="file" id="omr-photo-input" accept="image/*" capture="environment" style="display:none;" /></label>' +
                '<button type="button" class="btn btn-outline btn-sm" data-omr-cmd="clear-resp">🧹 ' + (gu ? 'સાફ કરો' : 'Clear') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          (selectedStudentId === '__MANUAL__'
            ? ('<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થીનું નામ*' : 'Student Name*') + '</label><input type="text" id="omr-man-name" class="input-control" value="' + esc(manualStudentName) + '" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'રોલ નં.' : 'Roll No.') + '</label><input type="text" id="omr-man-roll" class="input-control" value="' + esc(manualRollNo) + '" /></div>' +
              '</div>')
            : '') +

          '<div id="omr-cam-box" class="sub-box stack-sm" style="display:none;text-align:center;">' +
            '<video id="omr-video" autoplay playsinline style="width:100%;max-width:480px;border-radius:12px;border:2px solid #0F766E;"></video>' +
            '<div class="btn-row" style="justify-content:center;">' +
              '<button type="button" class="btn btn-teal btn-sm" data-omr-cmd="capture-cam">📸 ' + (gu ? 'ફોટો કેપ્ચર & સ્કેન કરો' : 'Capture & Scan') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-omr-cmd="stop-cam">' + (gu ? 'કેમેરા બંધ કરો' : 'Close Camera') + '</button>' +
            '</div>' +
          '</div>' +

          (loadedImg ? (
            '<div class="sub-box stack-sm">' +
              (function () {
                if (!detectedCorners) return '';
                const fc = detectedCorners.foundCount || 0;
                const conf = detectedCorners.confidence || 'LOW';
                if (conf === 'LOW') {
                  return '<div class="tt-banner tt-banner-err" style="font-size:12.5px;"><span>⚠️ ' +
                    (gu
                      ? ('ઓછી ચોકસાઈ (' + fc + '/4 ખૂણા મળ્યા): લાલ ખૂણા કાળા ચોરસ પર ડ્રેગ કરો અને "🔄 ફરી સ્કેન" દબાવો, અથવા સારા પ્રકાશમાં ફરી ફોટો લો.')
                      : ('Low Confidence (' + fc + '/4 corners locked): Drag the red corner dots onto the 4 black squares and tap Re-Scan, or retake in brighter flat light.')) +
                    '</span></div>';
                }
                if (conf === 'MANUAL') {
                  return '<div class="tt-banner tt-banner-ok" style="font-size:12.5px;background:#FFFBEB;border-color:#F59E0B;color:#92400E;"><span>✋ ' +
                    (gu ? 'મેન્યુઅલ ખૂણા સેટ કરેલ છે — કૃપા કરીને નીચેના જવાબો ચકાસીને સેવ કરો.' : 'Corners manually aligned — please verify detected bubbles below before saving.') +
                    '</span></div>';
                }
                return '<div class="tt-banner tt-banner-ok" style="font-size:12.5px;"><span>✅ ' +
                  (gu ? ('4/4 કાળા ખૂણા ચોક્કસ લોક થયા (' + conf + ' Confidence) — સ્કેન વિશ્વસનીય છે.') : ('4/4 fiducial corners locked (' + conf + ' Confidence) — scan verified.')) +
                  '</span></div>';
              })() +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
                '<div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">🎯 ' + (gu ? 'સ્કેન પ્રિવ્યુ (4 ખૂણા ડ્રેગ કરીને એડજસ્ટ કરી શકાશે)' : 'Scan Overlay (Drag 4 teal corners if needed)') + '</div>' +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                  '<label style="font-size:11.5px;font-weight:600;">' + (gu ? 'ડાર્કનેસ સેન્સિટિવિટી: ' : 'Sensitivity: ') + '<strong id="omr-sens-val">' + sensitivityVal + '</strong></label>' +
                  '<input type="range" id="omr-sens-rng" min="10" max="48" value="' + sensitivityVal + '" style="width:110px;" />' +
                  '<button type="button" class="btn btn-soft btn-sm" data-omr-cmd="rescan-img">🔄 ' + (gu ? 'ફરી સ્કેન' : 'Re-Scan') + '</button>' +
                '</div>' +
              '</div>' +
              '<div style="text-align:center;overflow-x:auto;">' +
                '<canvas id="omr-scan-canvas" style="max-width:100%;border-radius:10px;border:1px solid var(--slate-300);touch-action:none;cursor:crosshair;"></canvas>' +
              '</div>' +
            '</div>'
          ) : '') +

          '<div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">✍️ ' + (gu ? 'જવાબ ચકાસણી / મેન્યુઅલ ટેપ (લીલો = સાચો, લાલ = ખોટો, લીલી બોર્ડર = આન્સર કી):' : 'Verify / Fast Tap Responses (Green = Right, Red = Wrong, Teal ring = Answer Key):') + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:7px;">' + respGrid + '</div>' +

          '<div class="btn-row" style="justify-content:flex-end;padding-top:6px;border-top:1px solid var(--slate-200);">' +
            '<button type="button" class="btn btn-outline btn-sm" data-omr-cmd="save-stay">💾 ' + (gu ? 'માત્ર સેવ કરો' : 'Save Only') + '</button>' +
            '<button type="button" class="btn btn-teal btn-sm" data-omr-cmd="save-next">✅ ' + (gu ? 'સેવ કરો & આગળનો વિદ્યાર્થી →' : 'Save & Next Student →') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- TAB 3: RANKED UNIT TEST SCOREBOARD ---------- */
  function buildScoresTab(st, test, testResults, gu) {
    if (!test) return buildTestsTab(st, null, gu);
    const sorted = testResults.slice().sort(function (a, b) {
      return (Number(b.score) || 0) - (Number(a.score) || 0);
    });
    const maxScore = Math.round((Number(test.question_count) || 25) * (Number(test.marks_per_q) || 1) * 10) / 10;
    const passCnt = sorted.filter(function (r) { return Number(r.percentage) >= 35; }).length;
    const high = sorted[0] ? sorted[0].score : 0;
    const low = sorted.length ? sorted[sorted.length - 1].score : 0;

    const rows = sorted.map(function (r, idx) {
      const medal = idx === 0 ? '🥇 ' : idx === 1 ? '🥈 ' : idx === 2 ? '🥉 ' : '';
      return '<tr>' +
        '<td class="text-center"><strong>' + medal + (idx + 1) + '</strong></td>' +
        '<td>' + esc(r.roll_no || '—') + '</td>' +
        '<td><strong>' + esc(r.student_name || '—') + '</strong> <span class="badge badge-muted" style="font-size:10px;">' + esc(r.scan_mode || 'MANUAL') + '</span></td>' +
        '<td class="text-center" style="color:var(--success-700);font-weight:700;">' + (r.correct_count || 0) + '</td>' +
        '<td class="text-center" style="color:var(--danger-700);">' + (r.wrong_count || 0) + '</td>' +
        '<td class="text-center">' + (r.blank_count || 0) + '</td>' +
        '<td class="text-center"><strong>' + r.score + ' / ' + maxScore + '</strong></td>' +
        '<td class="text-center"><span class="badge ' + (Number(r.percentage) >= 35 ? 'badge-success' : 'badge-danger') + '">' + r.percentage + '%</span></td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-outline btn-sm" data-omr-cmd="regrade-res" data-id="' + esc(r.id) + '">✏️</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-omr-cmd="del-res" data-id="' + esc(r.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div>' +
          '<h3 class="card-title"><span>🏆</span><span>' + esc(test.title) + ' — ' + (gu ? 'સ્કોરબોર્ડ' : 'Scoreboard') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? ('તપાસેલ: ' + sorted.length + ' • મહત્તમ: ' + high + ' • લઘુતમ: ' + low + ' • પાસ (≥35%): ' + passCnt) : ('Graded: ' + sorted.length + ' • High: ' + high + ' • Low: ' + low + ' • Pass: ' + passCnt)) + '</p>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-teal btn-sm" data-omr-cmd="wa-scores">📋 WhatsApp</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-omr-cmd="pdf-omr-scores">📄 ' + (gu ? 'સ્કોરબોર્ડ PDF' : 'Scoreboard PDF') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-omr-cmd="xl-omr">📊 Excel</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-pad">' +
        (rows
          ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">' + (gu ? 'ક્રમ' : 'Rank') + '</th><th>' + (gu ? 'રોલ' : 'Roll') + '</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th class="text-center">' + (gu ? 'સાચા' : 'Right') + '</th><th class="text-center">' + (gu ? 'ખોટા' : 'Wrong') + '</th><th class="text-center">' + (gu ? 'ખાલી' : 'Blank') + '</th><th class="text-center">' + (gu ? 'ગુણ' : 'Score') + '</th><th class="text-center">%</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
          : '<div class="empty-inline-box"><div style="font-size:28px;">🏆</div><strong>' + (gu ? 'હજુ કોઈ શીટ તપાસેલ નથી — "સ્કેન & ગ્રેડર" ટેબમાં જાઓ' : 'No sheets graded yet — open Scan & Grade') + '</strong></div>') +
      '</div>' +
    '</div>';
  }

  /* ---------- TAB 4: QUESTION-WISE ITEM ANALYSIS ---------- */
  function buildAnalysisTab(st, test, testResults, gu) {
    if (!test) return buildTestsTab(st, null, gu);
    const qCnt = Number(test.question_count) || 25;
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];
    const totalRes = testResults.length;
    const items = [];
    for (let q = 0; q < qCnt; q++) {
      let c = 0, w = 0, bl = 0;
      const dist = { A: 0, B: 0, C: 0, D: 0, E: 0 };
      const k = (key[q] || '').toUpperCase();
      testResults.forEach(function (r) {
        const resp = (Array.isArray(r.responses) ? (r.responses[q] || '') : '').toUpperCase();
        if (dist[resp] !== undefined) dist[resp]++;
        if (!resp) bl++;
        else if (k && resp === k) c++;
        else w++;
      });
      const pct = totalRes ? Math.round((c / totalRes) * 100) : 0;
      items.push({ q: q + 1, key: k || '—', c: c, w: w, bl: bl, pct: pct, dist: dist });
    }

    const hardQs = totalRes ? items.filter(function (x) { return x.pct < 40; }) : [];
    const hardBanner = hardQs.length
      ? '<div class="tt-banner tt-banner-err" style="margin-bottom:10px;">⚠️ ' + (gu ? 'વર્ગમાં પુનરાવર્તન જરૂરી (40% થી ઓછી ચોકસાઈ): ' : 'Questions needing classroom revision (<40% accuracy): ') + '<strong>' + hardQs.map(function (x) { return 'Q' + x.q + ' (' + x.pct + '%)'; }).join(', ') + '</strong></div>'
      : '';

    const rows = items.map(function (it) {
      const cls = it.pct >= 75 ? 'badge-success' : (it.pct >= 40 ? 'badge-warn' : 'badge-danger');
      const lbl = it.pct >= 75 ? (gu ? 'સરળ' : 'Easy') : (it.pct >= 40 ? (gu ? 'મધ્યમ' : 'Medium') : (gu ? 'કઠિન' : 'Hard'));
      return '<tr>' +
        '<td class="text-center"><strong>Q' + it.q + '</strong></td>' +
        '<td class="text-center"><span class="badge badge-navy">' + esc(it.key) + '</span></td>' +
        '<td class="text-center" style="color:var(--success-700);font-weight:700;">' + it.c + '</td>' +
        '<td class="text-center" style="color:var(--danger-700);">' + it.w + '</td>' +
        '<td class="text-center">' + it.bl + '</td>' +
        '<td style="font-size:12px;">A:' + it.dist.A + ' &bull; B:' + it.dist.B + ' &bull; C:' + it.dist.C + ' &bull; D:' + it.dist.D + (test.options_count === 5 ? (' &bull; E:' + it.dist.E) : '') + '</td>' +
        '<td class="text-center"><strong>' + it.pct + '%</strong></td>' +
        '<td class="text-center"><span class="badge ' + cls + '">' + lbl + '</span></td>' +
      '</tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><h3 class="card-title"><span>📊</span><span>' + (gu ? 'પ્રશ્નવાર મુશ્કેલી અને વિકલ્પ વિશ્લેષણ' : 'Question-wise Item Analysis') + '</span></h3></div>' +
        '<button type="button" class="btn btn-soft btn-sm" data-omr-cmd="pdf-omr-analysis">📄 ' + (gu ? 'વિશ્લેષણ PDF' : 'Analysis PDF') + '</button>' +
      '</div>' +
      '<div class="card-pad">' +
        hardBanner +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">Q#</th><th class="text-center">' + (gu ? 'કી' : 'Key') + '</th><th class="text-center">' + (gu ? 'સાચા' : 'Right') + '</th><th class="text-center">' + (gu ? 'ખોટા' : 'Wrong') + '</th><th class="text-center">' + (gu ? 'ખાલી' : 'Blank') + '</th><th>' + (gu ? 'વિકલ્પ વિતરણ' : 'Option Distribution') + '</th><th class="text-center">' + (gu ? 'ચોકસાઈ %' : 'Acc %') + '</th><th class="text-center">' + (gu ? 'સ્તર' : 'Level') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- MODALS ---------- */
  function openTestModal(editTest) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const classes = (st.classes || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    const subjects = (st.subjects || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    const tMap = gu ? TEST_TYPES_GU : TEST_TYPES_EN;

    const clsOpts = '<option value="">' + (gu ? '— બધા વર્ગ / સામાન્ય —' : '— All Classes / General —') + '</option>' +
      classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (editTest && editTest.class_id === c.id ? ' selected' : '') + '>' + esc(clsLabel(classes, c.id, gu)) + '</option>'; }).join('');
    const subOpts = '<option value="">' + (gu ? '— વિષય પસંદ કરો —' : '— Select Subject —') + '</option>' +
      subjects.map(function (s) { return '<option value="' + esc(s.id) + '"' + (editTest && editTest.subject_id === s.id ? ' selected' : '') + '>' + esc(pickBi(s.name_en, s.name_gu)) + '</option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ટેસ્ટનું નામ*' : 'Test Title*') + '</label><input type="text" id="fom-title" class="input-control" value="' + esc(editTest ? editTest.title : '') + '" placeholder="દા.ત. એકમ કસોટી-૧ (વિજ્ઞાન)" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ટેસ્ટ પ્રકાર' : 'Test Type') + '</label><select id="fom-type" class="select-control">' + Object.keys(tMap).map(function (k) { return '<option value="' + k + '"' + (editTest && editTest.test_type === k ? ' selected' : '') + '>' + esc(tMap[k]) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fom-date" class="input-control" value="' + esc(editTest ? editTest.test_date : todayIso()) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ-વર્ગ' : 'Class') + '</label><select id="fom-cls" class="select-control">' + clsOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિષય' : 'Subject') + '</label><select id="fom-sub" class="select-control">' + subOpts + '</select></div>' +
      '</div>' +
      '<div class="form-grid-4">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રશ્નો (5-100)*' : 'Questions*') + '</label><input type="number" min="5" max="100" id="fom-qcnt" class="input-control fin-num" value="' + (editTest ? editTest.question_count : 25) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિકલ્પો' : 'Options') + '</label><select id="fom-ocnt" class="select-control"><option value="4"' + (!editTest || editTest.options_count === 4 ? ' selected' : '') + '>4 (A-D)</option><option value="5"' + (editTest && editTest.options_count === 5 ? ' selected' : '') + '>5 (A-E)</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ગુણ / પ્રશ્ન' : 'Marks / Q') + '</label><input type="number" min="0.5" step="0.5" id="fom-mpq" class="input-control fin-num" value="' + (editTest ? editTest.marks_per_q : 1) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નેગેટિવ માર્ક' : 'Negative') + '</label><input type="number" min="0" step="0.25" id="fom-neg" class="input-control fin-num" value="' + (editTest ? editTest.negative_mark : 0) + '" /></div>' +
      '</div>' +
      '<div class="btn-row">' +
        [10, 20, 25, 30, 50].map(function (n) { return '<button type="button" class="chip-preset fom-qchip" data-q="' + n + '">' + n + ' Q</button>'; }).join('') +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ (વૈકલ્પિક)' : 'Remarks') + '</label><input type="text" id="fom-rem" class="input-control" value="' + esc(editTest ? editTest.remarks : '') + '" /></div>' +
    '</form>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fom-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'ટેસ્ટ સેવ કરો' : 'Save Test') + '</button>';
    global.SS_UI.openModal(editTest ? (gu ? '✏️ OMR ટેસ્ટ સુધારો' : '✏️ Edit OMR Test') : (gu ? '📝 નવી OMR એકમ કસોટી' : '📝 New OMR MCQ Test'), body, foot);

    document.querySelectorAll('.fom-qchip').forEach(function (btn) {
      btn.addEventListener('click', function () { document.getElementById('fom-qcnt').value = btn.getAttribute('data-q'); });
    });

    document.getElementById('fom-save').addEventListener('click', function () {
      const title = (document.getElementById('fom-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'ટેસ્ટનું નામ દાખલ કરો.' : 'Enter test title.', 'error'); return; }
      const qCnt = Math.max(5, Math.min(100, parseInt(document.getElementById('fom-qcnt').value, 10) || 25));
      const oldKey = editTest && Array.isArray(editTest.answer_key) ? editTest.answer_key : [];
      const nextKey = new Array(qCnt).fill('');
      for (let i = 0; i < Math.min(qCnt, oldKey.length); i++) nextKey[i] = oldKey[i] || '';

      const saved = global.SS_STORE.upsertRow('omr_tests', {
        id: editTest ? editTest.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        test_date: document.getElementById('fom-date').value || todayIso(),
        title: title,
        test_type: document.getElementById('fom-type').value,
        class_id: document.getElementById('fom-cls').value || null,
        subject_id: document.getElementById('fom-sub').value || null,
        question_count: qCnt,
        options_count: parseInt(document.getElementById('fom-ocnt').value, 10) === 5 ? 5 : 4,
        marks_per_q: Math.max(0.5, Number(document.getElementById('fom-mpq').value) || 1),
        negative_mark: Math.max(0, Number(document.getElementById('fom-neg').value) || 0),
        answer_key: nextKey,
        remarks: (document.getElementById('fom-rem').value || '').trim()
      });
      if (saved) selectedTestId = saved.id;
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'OMR ટેસ્ટ સેવ થઈ!' : 'OMR test saved!', 'success');
      refresh();
    });
  }

  function openPasteKeyModal(test) {
    const gu = isGu();
    const oCnt = test.options_count === 5 ? 5 : 4;
    const validRe = oCnt === 5 ? /[A-E]/g : /[A-D]/g;
    const body = '<div class="stack-md">' +
      '<p class="field-hint">' + (gu ? 'તમામ સાચા જવાબો સીધા લખો કે પેસ્ટ કરો (દા.ત. ABCDABCD... અથવા 1-A, 2-B, 3-C...). આપમેળે ક્રમવાર સેટ થઈ જશે.' : 'Paste answers as ABCDABCD... or 1:A 2:B... — letters will be extracted automatically.') + '</p>' +
      '<textarea id="fom-pkey" class="textarea-control" rows="4" placeholder="ABCDABCDABCD...">' + esc((test.answer_key || []).join('')) + '</textarea>' +
    '</div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fom-pkey-save" class="btn btn-teal btn-sm">⚡ ' + (gu ? 'કી લાગુ કરો' : 'Apply Key') + '</button>';
    global.SS_UI.openModal(gu ? '⚡ ઝડપી આન્સર કી પેસ્ટ' : '⚡ Quick Paste Answer Key', body, foot);
    document.getElementById('fom-pkey-save').addEventListener('click', function () {
      const raw = (document.getElementById('fom-pkey').value || '').toUpperCase();
      const letters = raw.match(validRe) || [];
      const qCnt = Number(test.question_count) || 25;
      const nextKey = new Array(qCnt).fill('');
      for (let i = 0; i < Math.min(qCnt, letters.length); i++) nextKey[i] = letters[i];
      global.SS_STORE.upsertRow('omr_tests', Object.assign({}, test, { answer_key: nextKey }));
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (Math.min(qCnt, letters.length) + ' પ્રશ્નોની આન્સર કી સેટ થઈ!') : ('Applied key for ' + Math.min(qCnt, letters.length) + ' questions!'), 'success');
      refresh();
    });
  }

  function saveCurrentGrading(st, test, moveNext, skipLowConfGuard) {
    const gu = isGu();
    if (!skipLowConfGuard && loadedImg && detectedCorners && detectedCorners.confidence === 'LOW') {
      const answered = draftResponses.filter(Boolean).length;
      if (answered === 0) {
        global.SS_UI.openConfirm(
          gu ? '⚠️ અચોક્કસ સ્કેન — ખાલી શીટ સેવ કરવી છે?' : '⚠️ Low-Confidence Scan — Save Blank Sheet?',
          gu ? 'આ ફોટોમાં 4 ખૂણા ઓળખાયા નહોતા એટલે બધા જવાબ ખાલી છે. પહેલા ખૂણા ગોઠવી "ફરી સ્કેન" કરો અથવા ખરેખર ખાલી સેવ કરવું હોય તો આગળ વધો.'
             : 'Corner detection failed so all responses are currently blank. Align corners & Re-Scan first, or confirm to save as-is.',
          function () { saveCurrentGrading(st, test, moveNext, true); }
        );
        return;
      }
    }
    const students = getTestStudents(st, test);
    let stuObj = null;
    let stuName = '';
    let rollNo = '';
    let stuId = null;

    if (selectedStudentId === '__MANUAL__') {
      const nEl = document.getElementById('omr-man-name');
      const rEl = document.getElementById('omr-man-roll');
      stuName = nEl ? nEl.value.trim() : manualStudentName;
      rollNo = rEl ? rEl.value.trim() : manualRollNo;
      if (!stuName) { global.SS_UI.showToast(gu ? 'વિદ્યાર્થીનું નામ લખો.' : 'Enter student name.', 'error'); return; }
    } else {
      stuObj = students.find(function (s) { return s.id === selectedStudentId; });
      if (!stuObj) { global.SS_UI.showToast(gu ? 'વિદ્યાર્થી પસંદ કરો.' : 'Select a student.', 'error'); return; }
      stuId = stuObj.id;
      stuName = gu ? (stuObj.full_name_gu || stuObj.full_name_en) : (stuObj.full_name_en || stuObj.full_name_gu);
      rollNo = stuObj.roll_no || stuObj.gr_no || '';
    }

    const sc = computeScore(test, draftResponses);
    const ex = stuId ? (st.omr_results || []).find(function (r) { return r.test_id === test.id && r.student_id === stuId; }) : null;
    global.SS_STORE.upsertRow('omr_results', {
      id: ex ? ex.id : undefined,
      academic_year: (st.school && st.school.academic_year) || '2026-27',
      test_id: test.id,
      student_id: stuId,
      student_name: stuName,
      roll_no: String(rollNo),
      responses: draftResponses.slice(),
      correct_count: sc.correct,
      wrong_count: sc.wrong,
      blank_count: sc.blank,
      score: sc.score,
      max_score: sc.maxScore,
      percentage: sc.pct,
      scan_mode: scanModeUsed,
      evaluated_at: new Date().toISOString()
    });

    global.SS_UI.showToast(gu ? (stuName + ': ' + sc.score + '/' + sc.maxScore + ' (' + sc.pct + '%) સેવ થયું!') : (stuName + ': ' + sc.score + '/' + sc.maxScore + ' saved!'), 'success');

    if (moveNext && stuId && students.length) {
      const fresh = global.SS_STORE.getState();
      const graded = new Set((fresh.omr_results || []).filter(function (r) { return r.test_id === test.id; }).map(function (r) { return r.student_id; }));
      const curIdx = students.findIndex(function (s) { return s.id === stuId; });
      let nextStu = null;
      for (let i = 1; i <= students.length; i++) {
        const cand = students[(curIdx + i) % students.length];
        if (!graded.has(cand.id)) { nextStu = cand; break; }
      }
      if (nextStu) {
        selectedStudentId = nextStu.id;
        loadedImg = null;
        detectedCorners = null;
        scanModeUsed = 'MANUAL';
        loadStudentExistingOrEmpty(fresh, test, nextStu.id);
      } else {
        global.SS_UI.showToast(gu ? '🎉 આ વર્ગના તમામ વિદ્યાર્થીઓની OMR તપાસાઈ ગઈ!' : '🎉 All students in this class are graded!', 'success');
      }
    }
    refresh();
  }

  /* ---------- EVENTS ---------- */
  function bindEvents(container, st, activeTest) {
    const tSel = document.getElementById('omr-test-sel');
    if (tSel) tSel.addEventListener('change', function () {
      selectedTestId = tSel.value;
      selectedStudentId = '';
      loadedImg = null;
      detectedCorners = null;
      draftResponses = [];
      stopCamera();
      refresh();
    });

    const sSel = document.getElementById('omr-stu-sel');
    if (sSel && activeTest) sSel.addEventListener('change', function () {
      selectedStudentId = sSel.value;
      loadedImg = null;
      detectedCorners = null;
      if (selectedStudentId === '__MANUAL__') {
        draftResponses = new Array(Number(activeTest.question_count) || 25).fill('');
      } else {
        loadStudentExistingOrEmpty(st, activeTest, selectedStudentId);
      }
      refresh();
    });

    const manN = document.getElementById('omr-man-name');
    if (manN) manN.addEventListener('input', function () { manualStudentName = manN.value; });
    const manR = document.getElementById('omr-man-roll');
    if (manR) manR.addEventListener('input', function () { manualRollNo = manR.value; });

    const photoInp = document.getElementById('omr-photo-input');
    if (photoInp && activeTest) {
      photoInp.addEventListener('change', function () {
        const file = photoInp.files && photoInp.files[0];
        if (!file) return;
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = function () {
          URL.revokeObjectURL(url);
          processCapturedSource(img, activeTest, 'UPLOAD');
        };
        img.src = url;
      });
    }

    const sensRng = document.getElementById('omr-sens-rng');
    if (sensRng) {
      sensRng.addEventListener('input', function () {
        sensitivityVal = parseInt(sensRng.value, 10) || 24;
        const lbl = document.getElementById('omr-sens-val');
        if (lbl) lbl.textContent = String(sensitivityVal);
      });
    }

    const cvs = document.getElementById('omr-scan-canvas');
    if (cvs && loadedImg && detectedCorners && activeTest) {
      const getNormPos = function (ev) {
        const rect = cvs.getBoundingClientRect();
        const touch = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
        return {
          x: Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width)),
          y: Math.max(0, Math.min(1, (touch.clientY - rect.top) / rect.height))
        };
      };
      const onStart = function (ev) {
        const p = getNormPos(ev);
        let bestK = null, bestD = 0.08;
        ['tl', 'tr', 'bl', 'br'].forEach(function (k) {
          const d = Math.hypot(detectedCorners[k].x - p.x, detectedCorners[k].y - p.y);
          if (d < bestD) { bestD = d; bestK = k; }
        });
        if (bestK) { activeCornerDrag = bestK; ev.preventDefault(); }
      };
      const onMove = function (ev) {
        if (!activeCornerDrag) return;
        const p = getNormPos(ev);
        detectedCorners[activeCornerDrag].x = p.x;
        detectedCorners[activeCornerDrag].y = p.y;
        renderScanCanvas(activeTest);
        ev.preventDefault();
      };
      const onEnd = function () {
        if (!activeCornerDrag) return;
        detectedCorners[activeCornerDrag].found = true;
        detectedCorners.userAdjusted = true;
        Object.assign(detectedCorners, evaluateCornerGeometry(detectedCorners));
        activeCornerDrag = null;
        if (detectedCorners.geometryOk) {
          draftResponses = runOpticalBubbleRead(activeTest, loadedImg, detectedCorners, sensitivityVal);
        }
        refresh();
      };
      cvs.addEventListener('mousedown', onStart);
      cvs.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onEnd, { once: true });
      cvs.addEventListener('touchstart', onStart, { passive: false });
      cvs.addEventListener('touchmove', onMove, { passive: false });
      cvs.addEventListener('touchend', onEnd);
    }

    if (container.dataset.omrBound === '1') return;
    container.dataset.omrBound = '1';

    container.addEventListener('click', async function (e) {
      const curSt = global.SS_STORE.getState();
      const curTest = ensureSelectedTest(curSt);
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      const kBtn = e.target.closest('[data-omr-keyq]');
      if (kBtn && curTest) {
        const qi = parseInt(kBtn.getAttribute('data-omr-keyq'), 10);
        const opt = kBtn.getAttribute('data-omr-keyo');
        const nextKey = new Array(Number(curTest.question_count) || 25).fill('');
        (curTest.answer_key || []).forEach(function (v, idx) { if (idx < nextKey.length) nextKey[idx] = v; });
        nextKey[qi] = nextKey[qi] === opt ? '' : opt;
        global.SS_STORE.upsertRow('omr_tests', Object.assign({}, curTest, { answer_key: nextKey }));
        refresh();
        return;
      }

      const rBtn = e.target.closest('[data-omr-rq]');
      if (rBtn && curTest) {
        const qi = parseInt(rBtn.getAttribute('data-omr-rq'), 10);
        const opt = rBtn.getAttribute('data-omr-ro');
        syncDraftLength(curTest);
        draftResponses[qi] = draftResponses[qi] === opt ? '' : opt;
        refresh();
        return;
      }

      const btn = e.target.closest('[data-omr-cmd]');
      if (!btn) return;
      const cmd = btn.getAttribute('data-omr-cmd');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';

      if (cmd === 'tab') {
        if (val !== 'scan') stopCamera();
        activeTab = val;
        refresh();
      }
      else if (cmd === 'open-test') { openTestModal(null); }
      else if (cmd === 'edit-test' && curTest) { openTestModal(curTest); }
      else if (cmd === 'paste-key' && curTest) { openPasteKeyModal(curTest); }
      else if (cmd === 'del-test' && curTest) {
        global.SS_UI.openConfirm(gu ? 'OMR ટેસ્ટ દૂર કરવી છે?' : 'Delete OMR Test?', gu ? 'આ ટેસ્ટ અને તેના તમામ પરિણામો દૂર થશે.' : 'Delete this test and all its graded sheets?', function () {
          (curSt.omr_results || []).filter(function (r) { return r.test_id === curTest.id; }).forEach(function (r) {
            global.SS_STORE.deleteRow('omr_results', r.id);
          });
          global.SS_STORE.deleteRow('omr_tests', curTest.id);
          selectedTestId = '';
          refresh();
        });
      }
      else if (cmd === 'start-cam') {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          global.SS_UI.showToast(gu ? 'આ બ્રાઉઝરમાં લાઇવ કેમેરા સપોર્ટ નથી — "ફોટો લો / અપલોડ" વાપરો.' : 'Live camera unavailable — use Snap / Upload Photo.', 'error');
          return;
        }
        try {
          stopCamera();
          camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
          const box = document.getElementById('omr-cam-box');
          const vid = document.getElementById('omr-video');
          if (box && vid) { box.style.display = 'block'; vid.srcObject = camStream; }
        } catch (err) {
          global.SS_UI.showToast(gu ? 'કેમેરા પરવાનગી નકારાઈ — "ફોટો લો / અપલોડ" બટન વાપરો.' : 'Camera permission denied — use Upload Photo.', 'error');
        }
      }
      else if (cmd === 'stop-cam') {
        stopCamera();
        const box = document.getElementById('omr-cam-box');
        if (box) box.style.display = 'none';
      }
      else if (cmd === 'capture-cam' && curTest) {
        const vid = document.getElementById('omr-video');
        if (vid && vid.videoWidth > 0) {
          processCapturedSource(vid, curTest, 'CAMERA');
          stopCamera();
        }
      }
      else if (cmd === 'rescan-img' && curTest && loadedImg && detectedCorners) {
        detectedCorners.userAdjusted = true;
        Object.assign(detectedCorners, evaluateCornerGeometry(detectedCorners));
        if (!detectedCorners.geometryOk) {
          global.SS_UI.showToast(gu ? '⚠️ 4 ખૂણા યોગ્ય લંબચોરસ આકારમાં ગોઠવો (TL ઉપર-ડાબે, BR નીચે-જમણે).' : '⚠️ Align all 4 corners into a proper rectangle first.', 'error');
          return;
        }
        draftResponses = runOpticalBubbleRead(curTest, loadedImg, detectedCorners, sensitivityVal);
        global.SS_UI.showToast(gu ? '🔄 ફરી સ્કેન પૂર્ણ!' : '🔄 Re-scan complete!', 'success');
        refresh();
      }
      else if (cmd === 'clear-resp' && curTest) {
        draftResponses = new Array(Number(curTest.question_count) || 25).fill('');
        loadedImg = null;
        detectedCorners = null;
        scanModeUsed = 'MANUAL';
        refresh();
      }
      else if (cmd === 'save-stay' && curTest) { saveCurrentGrading(curSt, curTest, false); }
      else if (cmd === 'save-next' && curTest) { saveCurrentGrading(curSt, curTest, true); }
      else if (cmd === 'regrade-res' && curTest) {
        const rec = (curSt.omr_results || []).find(function (r) { return r.id === id; });
        if (rec) {
          selectedStudentId = rec.student_id || '__MANUAL__';
          manualStudentName = rec.student_name || '';
          manualRollNo = rec.roll_no || '';
          draftResponses = Array.isArray(rec.responses) ? rec.responses.slice() : [];
          scanModeUsed = rec.scan_mode || 'MANUAL';
          activeTab = 'scan';
          refresh();
        }
      }
      else if (cmd === 'del-res') {
        global.SS_UI.openConfirm(gu ? 'આ પરિણામ દૂર કરવું છે?' : 'Delete Score?', gu ? 'આ વિદ્યાર્થીની OMR નોંધ દૂર થશે.' : 'Remove this graded sheet?', function () {
          global.SS_STORE.deleteRow('omr_results', id);
          refresh();
        });
      }
      else if (cmd === 'wa-scores' && curTest) {
        const res = (curSt.omr_results || []).filter(function (r) { return r.test_id === curTest.id; })
          .sort(function (a, b) { return (Number(b.score) || 0) - (Number(a.score) || 0); });
        if (!res.length) { global.SS_UI.showToast(gu ? 'કોઈ પરિણામ નથી.' : 'No results to copy.', 'error'); return; }
        const sNm = pickBi(curSt.school.school_name_en, curSt.school.school_name_gu, '');
        const avg = Math.round((res.reduce(function (s, r) { return s + (Number(r.percentage) || 0); }, 0) / res.length) * 10) / 10;
        const lines = ['*' + sNm + '*', '🏆 *' + curTest.title + '* (' + clsLabel(curSt.classes, curTest.class_id, gu) + ')', '📅 ' + fmtDate(curTest.test_date) + ' | ' + (gu ? 'સરેરાશ: ' : 'Avg: ') + avg + '%', ''];
        res.slice(0, 5).forEach(function (r, i) {
          lines.push((i + 1) + '. *' + r.student_name + '* — ' + r.score + '/' + r.max_score + ' (' + r.percentage + '%)');
        });
        await copyText(lines.join('\n'), gu ? '📋 OMR પરિણામ WhatsApp માટે કોપી થયું!' : '📋 OMR summary copied!');
      }
      else if (cmd === 'pdf-omr-blank' && curTest) {
        await global.SS_P11_PDF.exportOmrBlankSheetPdf(curTest, clsLabel(curSt.classes, curTest.class_id, gu), subLabel(curSt.subjects, curTest.subject_id), curSt.school, lang, false);
      }
      else if (cmd === 'pdf-omr-blank2' && curTest) {
        await global.SS_P11_PDF.exportOmrBlankSheetPdf(curTest, clsLabel(curSt.classes, curTest.class_id, gu), subLabel(curSt.subjects, curTest.subject_id), curSt.school, lang, true);
      }
      else if (cmd === 'pdf-omr-pack' && curTest) {
        const stus = getTestStudents(curSt, curTest);
        await global.SS_P11_PDF.exportOmrClassPackPdf(curTest, stus, clsLabel(curSt.classes, curTest.class_id, gu), subLabel(curSt.subjects, curTest.subject_id), curSt.school, lang);
      }
      else if (cmd === 'pdf-omr-scores' && curTest) {
        const res = (curSt.omr_results || []).filter(function (r) { return r.test_id === curTest.id; });
        await global.SS_P11_PDF.exportOmrScoreboardPdf(curTest, res, clsLabel(curSt.classes, curTest.class_id, gu), subLabel(curSt.subjects, curTest.subject_id), curSt.school, lang);
      }
      else if (cmd === 'pdf-omr-analysis' && curTest) {
        const res = (curSt.omr_results || []).filter(function (r) { return r.test_id === curTest.id; });
        await global.SS_P11_PDF.exportOmrItemAnalysisPdf(curTest, res, clsLabel(curSt.classes, curTest.class_id, gu), subLabel(curSt.subjects, curTest.subject_id), curSt.school, lang);
      }
      else if (cmd === 'xl-omr' && curTest) {
        if (global.SS_EXCEL && global.SS_EXCEL.exportOmrWorkbook) {
          global.SS_EXCEL.exportOmrWorkbook(curSt, curTest, lang);
        }
      }
    });
  }

  global.SS_MOD_OMR = { render: render };
})(window);

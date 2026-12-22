/* ==========================================================================
   UNIFIED DIRECT-DOWNLOAD A4 PDF ENGINE (html2canvas + jsPDF)
   Zero print dialog. Fixed 794x1123 Portrait / 1122x794 Landscape stage.
   UI Footer Credits are strictly NEVER rendered inside any PDF.
   ========================================================================== */
(function (global) {
  'use strict';

  let isBusy = false;

  function showProgress(title, sub, pct) {
    const modal = document.getElementById('pdf-progress-modal');
    if (!modal) return;
    document.getElementById('pdf-progress-title').textContent = title || 'PDF તૈયાર થઈ રહી છે...';
    document.getElementById('pdf-progress-sub').textContent = sub || '';
    document.getElementById('pdf-progress-bar').style.width = Math.max(5, Math.min(100, pct || 10)) + '%';
    modal.classList.remove('hidden');
  }

  function hideProgress() {
    const modal = document.getElementById('pdf-progress-modal');
    if (modal) modal.classList.add('hidden');
  }

  async function renderPagesToPdf(pageSpecs, filename, opts) {
    const options = opts || {};
    const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
    const isLand = orientation === 'landscape';
    const stageW = isLand ? 1122 : 794;
    const stageH = isLand ? 794 : 1123;
    const pdfW = isLand ? 297 : 210;
    const pdfH = isLand ? 210 : 297;

    if (isBusy) {
      global.SS_UI.showToast('PDF પહેલેથી બની રહી છે, કૃપા કરી રાહ જુઓ.', 'info');
      return;
    }

    if (typeof global.html2canvas !== 'function' || !(global.jspdf && global.jspdf.jsPDF)) {
      global.SS_UI.showToast('PDF લાઇબ્રેરી લોડ થઈ નથી (ઇન્ટરનેટ તપાસો).', 'error');
      return;
    }

    isBusy = true;
    const stage = document.getElementById('pdf-render-stage');
    stage.classList.toggle('pdf-landscape', isLand);

    try {
      showProgress('PDF તૈયાર થઈ રહી છે...', 'Fonts લોડ થઈ રહ્યા છે...', 8);
      if (document.fonts && document.fonts.ready) await document.fonts.ready;

      const jsPDFCtor = global.jspdf.jsPDF;
      const pdf = new jsPDFCtor({ orientation: orientation, unit: 'mm', format: 'a4', compress: true });

      for (let i = 0; i < pageSpecs.length; i++) {
        const spec = pageSpecs[i];
        const pct = Math.round(((i + 0.6) / pageSpecs.length) * 88) + 8;
        showProgress('પેજ ' + (i + 1) + ' / ' + pageSpecs.length, spec.label || '', pct);

        stage.innerHTML = spec.html;
        const imgs = Array.from(stage.querySelectorAll('img'));
        await Promise.all(imgs.map(function (img) {
          return img.complete ? Promise.resolve() : new Promise(function (res) {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
          });
        }));
        await new Promise(function (res) { requestAnimationFrame(function () { setTimeout(res, 45); }); });

        const canvas = await global.html2canvas(stage, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#FFFFFF',
          width: stageW,
          height: stageH,
          windowWidth: stageW,
          windowHeight: stageH,
          scrollX: 0,
          scrollY: 0,
          logging: false
        });

        if (i > 0) pdf.addPage('a4', orientation);
        const ratio = Math.min(pdfW / canvas.width, pdfH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (pdfW - drawW) / 2, (pdfH - drawH) / 2, drawW, drawH, undefined, 'FAST');
      }

      showProgress('PDF સેવ થઈ રહી છે...', filename, 100);
      pdf.save(filename);
      global.SS_UI.showToast(filename + ' ડાઉનલોડ થયું!', 'success');
    } catch (err) {
      console.error('PDF export error:', err);
      global.SS_UI.showToast('PDF બનાવવામાં ખામી આવી. ફરી પ્રયાસ કરો.', 'error');
    } finally {
      stage.innerHTML = '';
      stage.classList.remove('pdf-landscape');
      isBusy = false;
      setTimeout(hideProgress, 180);
    }
  }

  function cleanFilename(str) {
    return String(str || 'Document').trim().replace(/[^\w\u0A80-\u0AFF\-]+/g, '_').replace(/^_+|_+$/g, '') || 'Document';
  }

  global.SS_PDF = { renderPagesToPdf, cleanFilename };
})(window);

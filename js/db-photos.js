/* ==========================================================================
   PRIVATE SUPABASE STORAGE + INDEXEDDB OFFLINE IMAGE CACHE + COMPRESSOR
   Handles School Logo, Principal Signature, Staff Signatures & Student Photos
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  const STORE_NAME = 'assets';
  let openDbName = '';
  let dbPromise = null;

  function getUdiseScope() {
    const st = global.SS_STORE && global.SS_STORE.getState();
    return (st && st.udiseCode) || (global.SS_AUTH && global.SS_AUTH.getCurrentUdise()) || 'LOCAL_OFFLINE';
  }

  function openPhotoDB() {
    const targetName = CFG.PHOTO_DB_PREFIX + getUdiseScope();
    if (dbPromise && openDbName === targetName) return dbPromise;
    openDbName = targetName;
    dbPromise = new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(targetName, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'path' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { dbPromise = null; reject(req.error); };
    });
    return dbPromise;
  }

  async function idbGet(path) {
    if (!path) return '';
    try {
      const db = await openPhotoDB();
      return await new Promise(function (resolve) {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(path);
        req.onsuccess = function () { resolve(req.result ? req.result.dataUrl : ''); };
        req.onerror = function () { resolve(''); };
      });
    } catch (e) {
      return '';
    }
  }

  async function idbPut(path, dataUrl) {
    if (!path) return;
    try {
      const db = await openPhotoDB();
      await new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ path: path, dataUrl: dataUrl, updatedAt: Date.now() });
        tx.oncomplete = resolve;
        tx.onerror = function () { reject(tx.error); };
      });
    } catch (e) {
      console.warn('IndexedDB image cache put failed:', e);
    }
  }

  async function idbDelete(path) {
    if (!path) return;
    try {
      const db = await openPhotoDB();
      await new Promise(function (resolve) {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(path);
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (e) { /* ignore */ }
  }

  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bstr = atob(parts[1] || '');
    let n = bstr.length;
    const u8 = new Uint8Array(n);
    while (n--) u8[n] = bstr.charCodeAt(n);
    return new Blob([u8], { type: mime });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Compress an uploaded image File into a crisp data URL.
   * For logos & signatures: preserves transparency (PNG) and scales within maxW x maxH.
   * For student photos: outputs JPEG at 0.84 quality.
   */
  function compressImageFile(file, opts) {
    const options = opts || {};
    const maxW = options.maxW || 420;
    const maxH = options.maxH || 420;
    const preservePng = options.preservePng !== false;
    const quality = options.quality || 0.85;

    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read image file')); };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () { reject(new Error('Invalid image file')); };
        img.onload = function () {
          let w = img.naturalWidth || maxW;
          let h = img.naturalHeight || maxH;
          const ratio = Math.min(1, maxW / w, maxH / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!preservePng) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          const mime = preservePng ? 'image/png' : 'image/jpeg';
          resolve(canvas.toDataURL(mime, quality));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Save asset dataUrl to IndexedDB immediately AND upload to private Supabase Storage
   * Path convention: {school_id}/{category}/{filename}
   */
  async function saveAsset(relativeSubPath, dataUrl) {
    const st = global.SS_STORE.getState();
    const schoolId = (st && st.schoolId) || 'offline-local';
    const fullPath = schoolId + '/' + relativeSubPath;

    // 1. Always save locally in IndexedDB first for instant offline availability
    await idbPut(fullPath, dataUrl);

    // 2. Upload to Supabase Storage if logged in & online
    const isOffline = global.SS_AUTH && global.SS_AUTH.isOfflineLocal();
    const client = global.SS_AUTH && global.SS_AUTH.getClient();
    if (!isOffline && client && schoolId !== 'offline-local') {
      try {
        const blob = dataUrlToBlob(dataUrl);
        const upRes = await client.storage.from(CFG.STORAGE_BUCKET).upload(fullPath, blob, {
          upsert: true,
          contentType: blob.type || 'image/png'
        });
        if (upRes.error) console.warn('Supabase storage upload warning:', upRes.error.message);
      } catch (err) {
        console.warn('Supabase storage upload deferred (offline):', err);
      }
    }
    return fullPath;
  }

  /**
   * Load asset dataUrl: checks IndexedDB cache first; if missing, downloads from private Supabase Storage
   */
  async function getAssetDataUrl(fullPath) {
    if (!fullPath) return '';
    if (fullPath.startsWith('data:')) return fullPath;

    const cached = await idbGet(fullPath);
    if (cached) return cached;

    const isOffline = global.SS_AUTH && global.SS_AUTH.isOfflineLocal();
    const client = global.SS_AUTH && global.SS_AUTH.getClient();
    if (!isOffline && client) {
      try {
        const dl = await client.storage.from(CFG.STORAGE_BUCKET).download(fullPath);
        if (!dl.error && dl.data) {
          const dataUrl = await blobToDataUrl(dl.data);
          await idbPut(fullPath, dataUrl);
          return dataUrl;
        }
      } catch (err) {
        console.warn('Storage fetch warning:', err);
      }
    }
    return '';
  }

  async function deleteAsset(fullPath) {
    if (!fullPath) return;
    await idbDelete(fullPath);
    const isOffline = global.SS_AUTH && global.SS_AUTH.isOfflineLocal();
    const client = global.SS_AUTH && global.SS_AUTH.getClient();
    if (!isOffline && client && !fullPath.startsWith('offline-local/')) {
      try {
        await client.storage.from(CFG.STORAGE_BUCKET).remove([fullPath]);
      } catch (err) { /* ignore */ }
    }
  }


  /* ---------- INTERACTIVE 300x300 PASSPORT PHOTO CROPPER MODAL ---------- */
  function openPhotoCropper(imageSrc, onCropped) {
    const isGu = global.SS_I18N.getLang() === 'gu';
    const FRAME = 240;
    let zoom = 1.15;
    let offsetX = 0, offsetY = 0;
    let imgW = 240, imgH = 240;
    let dragging = false, startX = 0, startY = 0, baseOX = 0, baseOY = 0;
    let loadedImg = null;

    const bodyHtml =
      '<div style="display:flex;flex-direction:column;align-items:center;gap:14px;">' +
        '<p style="margin:0;font-size:12.5px;color:var(--text-muted);">' + (isGu ? 'ચહેરો બરાબર ગોઠવવા ફોટો ખેંચો અને ઝૂમ સેટ કરો' : 'Drag photo to frame face cleanly & adjust zoom') + '</p>' +
        '<div id="crop-stage" style="width:240px;height:240px;position:relative;overflow:hidden;border-radius:16px;border:2px solid #1E3A5F;background:#F1F5F9;cursor:grab;touch-action:none;user-select:none;">' +
          '<img id="crop-img" src="' + imageSrc + '" draggable="false" style="position:absolute;left:50%;top:50%;max-width:none;pointer-events:none;" />' +
          '<div style="pointer-events:none;position:absolute;inset:0;border:1px solid rgba(255,255,255,0.65);">' +
            '<div style="position:absolute;left:0;right:0;top:33.3%;border-top:1px dashed rgba(255,255,255,0.55);"></div>' +
            '<div style="position:absolute;left:0;right:0;top:66.6%;border-top:1px dashed rgba(255,255,255,0.55);"></div>' +
            '<div style="position:absolute;top:0;bottom:0;left:33.3%;border-left:1px dashed rgba(255,255,255,0.55);"></div>' +
            '<div style="position:absolute;top:0;bottom:0;left:66.6%;border-left:1px dashed rgba(255,255,255,0.55);"></div>' +
          '</div>' +
        '</div>' +
        '<div style="width:240px;display:flex;align-items:center;gap:10px;">' +
          '<span style="font-size:12px;font-weight:700;color:var(--text-body);">' + (isGu ? 'ઝૂમ' : 'Zoom') + '</span>' +
          '<input type="range" id="crop-zoom" min="1" max="3" step="0.05" value="1.15" style="flex:1;accent-color:#0F766E;" />' +
        '</div>' +
      '</div>';

    const footerHtml =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="btn-apply-crop" class="btn btn-teal btn-sm">✅ ' + (isGu ? 'ક્રોપ સેવ કરો' : 'Apply Crop') + '</button>';

    global.SS_UI.openModal(isGu ? 'પાસપોર્ટ ફોટો ક્રોપ કરો (300×300)' : 'Crop Passport Photo (300×300)', bodyHtml, footerHtml);

    const stage = document.getElementById('crop-stage');
    const imgEl = document.getElementById('crop-img');
    const zoomEl = document.getElementById('crop-zoom');

    function updateTransform() {
      const baseScale = Math.max(FRAME / Math.max(1, imgW), FRAME / Math.max(1, imgH));
      const sc = baseScale * zoom;
      imgEl.style.width = (imgW * sc) + 'px';
      imgEl.style.height = (imgH * sc) + 'px';
      imgEl.style.transform = 'translate(calc(-50% + ' + offsetX + 'px), calc(-50% + ' + offsetY + 'px))';
    }

    const tmp = new Image();
    tmp.onload = function () {
      loadedImg = tmp;
      imgW = tmp.naturalWidth || 240;
      imgH = tmp.naturalHeight || 240;
      updateTransform();
    };
    tmp.src = imageSrc;

    stage.addEventListener('pointerdown', function (e) {
      stage.setPointerCapture(e.pointerId);
      dragging = true;
      startX = e.clientX; startY = e.clientY;
      baseOX = offsetX; baseOY = offsetY;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const maxShift = Math.max(50, Math.max(imgW, imgH));
      offsetX = Math.max(-maxShift, Math.min(maxShift, baseOX + (e.clientX - startX)));
      offsetY = Math.max(-maxShift, Math.min(maxShift, baseOY + (e.clientY - startY)));
      updateTransform();
    });
    stage.addEventListener('pointerup', function () { dragging = false; });
    stage.addEventListener('pointercancel', function () { dragging = false; });

    zoomEl.addEventListener('input', function () {
      zoom = parseFloat(zoomEl.value) || 1.15;
      updateTransform();
    });

    document.getElementById('btn-apply-crop').addEventListener('click', function () {
      if (!loadedImg) return;
      const OUT = 300;
      const canvas = document.createElement('canvas');
      canvas.width = OUT; canvas.height = OUT;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, OUT, OUT);
      const baseScale = Math.max(FRAME / Math.max(1, imgW), FRAME / Math.max(1, imgH));
      const sc = baseScale * zoom;
      const ratio = OUT / FRAME;
      const dw = imgW * sc * ratio;
      const dh = imgH * sc * ratio;
      const dx = (OUT - dw) / 2 + offsetX * ratio;
      const dy = (OUT - dh) / 2 + offsetY * ratio;
      ctx.drawImage(loadedImg, dx, dy, dw, dh);
      const croppedUrl = canvas.toDataURL('image/jpeg', 0.84);
      global.SS_UI.closeModal();
      if (typeof onCropped === 'function') onCropped(croppedUrl);
    });
  }

  global.SS_PHOTOS = {
    compressImageFile,
    saveAsset,
    getAssetDataUrl,
    deleteAsset,
    openPhotoCropper
  };
})(window);

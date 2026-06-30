/* ══════════════════════════════════════════
   PRESMA — kamera.js
   Fungsi: Kamera Scan QR Code (Siswa)
   ══════════════════════════════════════════ */

let siswaCamStream = null;
let siswaCamActive = false;
let siswaCamLoop   = null;

/* ══════════════════════════════════════════
   TOGGLE KAMERA ON/OFF
   ══════════════════════════════════════════ */
function toggleSiswaCam() {
  siswaCamActive ? stopSiswaCam() : startSiswaCam();
}

/* ══════════════════════════════════════════
   AKTIFKAN KAMERA
   ══════════════════════════════════════════ */
function startSiswaCam() {
  if (!navigator.mediaDevices) {
    showNotif('⚠️ Kamera tidak didukung di browser ini');
    return;
  }

  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    .then(stream => {
      siswaCamStream = stream;
      siswaCamActive = true;

      const vid = document.getElementById('s-cam-video');
      if (vid) {
        vid.srcObject = stream;
        vid.onloadedmetadata = () => { vid.play(); startSiswaQRLoop(); };
      }

      _setCamUI(true);
      showNotif('📷 Kamera aktif! Arahkan ke QR Code guru.');
    })
    .catch(() => showNotif('⚠️ Tidak bisa mengakses kamera. Pastikan izin kamera diaktifkan.'));
}

/* ══════════════════════════════════════════
   MATIKAN KAMERA
   ══════════════════════════════════════════ */
function stopSiswaCam() {
  if (siswaCamLoop)   { cancelAnimationFrame(siswaCamLoop); siswaCamLoop = null; }
  if (siswaCamStream) { siswaCamStream.getTracks().forEach(t => t.stop()); }

  siswaCamStream = null;
  siswaCamActive = false;

  _setCamUI(false);
}

/* ══════════════════════════════════════════
   UPDATE UI KAMERA (Aktif / Mati)
   ══════════════════════════════════════════ */
function _setCamUI(aktif) {
  const camOff   = document.getElementById('s-cam-off');
  const sline    = document.getElementById('s-sline');
  const camBadge = document.getElementById('s-cam-badge');
  const camBtn   = document.getElementById('s-cam-btn');

  if (aktif) {
    if (camOff)   camOff.style.display   = 'none';
    if (sline)    sline.style.display    = 'block';
    if (camBadge) { camBadge.textContent = 'Kamera Aktif'; camBadge.className = 'badge bgn'; }
    if (camBtn)   { camBtn.textContent   = '⏹ Matikan Kamera'; camBtn.className = 'btn bo'; }
  } else {
    if (camOff)   camOff.style.display   = 'flex';
    if (sline)    sline.style.display    = 'none';
    if (camBadge) { camBadge.textContent = 'Kamera Mati'; camBadge.className = 'badge bgr'; }
    if (camBtn)   { camBtn.textContent   = '📷 Aktifkan Kamera'; camBtn.className = 'btn bg2'; }
  }
}

/* ══════════════════════════════════════════
   LOOP SCAN QR (requestAnimationFrame)
   ══════════════════════════════════════════ */
function startSiswaQRLoop() {
  const video  = document.getElementById('s-cam-video');
  const canvas = document.getElementById('s-cam-canvas');
  if (!video || !canvas) return;

  const ctx      = canvas.getContext('2d');
  let lastToken  = '';
  let cooldown   = false;

  function tick() {
    if (!siswaCamActive) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width  = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      if (typeof jsQR === 'function') {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code      = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts:'dontInvert' });

        if (code?.data && !cooldown && code.data !== lastToken) {
          lastToken  = code.data;
          cooldown   = true;
          prosesQRSiswa(code.data);
          setTimeout(() => { cooldown = false; lastToken = ''; }, 4000);
        }
      }
    }

    siswaCamLoop = requestAnimationFrame(tick);
  }

  siswaCamLoop = requestAnimationFrame(tick);
}

/* ══════════════════════════════════════════
   PROSES DATA QR YANG DISCAN
   ══════════════════════════════════════════ */
function prosesQRSiswa(rawData) {
  let parsed = null;
  try { parsed = JSON.parse(rawData); }
  catch (e) { showNotif('❌ QR tidak valid / tidak bisa dibaca'); return; }

  if (!parsed || parsed.app !== 'PRESMA') {
    showNotif('❌ QR tidak dikenali — bukan QR PRESMA');
    return;
  }

  const siswaId = currentUser?.siswa_id || currentUser?.id;
  if (!siswaId) { showNotif('❌ Data siswa tidak ditemukan. Login ulang.'); return; }

  /* Cari mapel dari data lokal dulu */
  const mapelObj = (typeof dataMapel !== 'undefined' ? dataMapel : []).find(m => m.kode === parsed.sesi);
  const mapel_id = mapelObj?.id || 0;

  if (!mapel_id) {
    /* Kalau tidak ada di lokal, ambil dari API */
    fetch(`${API_BASE}/mapel.php`)
      .then(r => r.json())
      .then(res => {
        if (res.success) {
          const m = res.data.find(x => x.kode === parsed.sesi);
          if (m) kirimPresensi(siswaId, m.id, parsed.token || '', m);
          else   showNotif('❌ Mata pelajaran tidak ditemukan!');
        }
      })
      .catch(() => showNotif('❌ Gagal menghubungi server'));
    return;
  }

  kirimPresensi(siswaId, mapel_id, parsed.token || '', mapelObj);
}

/* ══════════════════════════════════════════
   KIRIM PRESENSI KE SERVER
   ══════════════════════════════════════════ */
function kirimPresensi(siswaId, mapelId, sesiToken, mapelObj) {
  showNotif('⏳ Mencatat presensi...');

  fetch(`${API_BASE}/presensi.php`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ siswa_id:siswaId, mapel_id:mapelId, sesi_token:sesiToken, status:'Hadir' }),
  })
  .then(r => r.json())
  .then(res => {
    if (res.success) {
      const nama  = currentUser?.siswa?.nama || currentUser?.nama || '-';
      const mapel = mapelObj?.nama || 'Mata Pelajaran';
      const waktu = new Date().toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' });

      /* Isi overlay sukses */
      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      set('overlay-nama',  nama);
      set('overlay-mapel', mapel);
      set('overlay-waktu', `Presensi tercatat pukul ${waktu} WIB`);

      const overlay = document.getElementById('scan-success-overlay');
      if (overlay) overlay.classList.add('show');

      /* Tampilkan hasil scan */
      const scanEl = document.getElementById('s-scan-result');
      if (scanEl) scanEl.innerHTML = `
        <div style="background:#dcfce7;border:1.5px solid #6ee7b7;border-radius:9px;
                    padding:14px;display:flex;align-items:center;gap:12px">
          <div style="font-size:28px">✅</div>
          <div>
            <div style="font-size:13px;font-weight:700;color:#065f46">${mapel}</div>
            <div style="font-size:11px;color:#059669;margin-top:2px">Presensi Hadir — ${waktu}</div>
          </div>
        </div>`;

      loadSiswaTodayPresensi();

    } else {
      showNotif('⚠️ ' + (res.message || 'Gagal mencatat presensi'));
    }
  })
  .catch(() => showNotif('❌ Gagal menghubungi server'));
}

/* ══════════════════════════════════════════
   TUTUP OVERLAY SUKSES SCAN
   ══════════════════════════════════════════ */
function tutupSuksesScan() {
  const overlay = document.getElementById('scan-success-overlay');
  if (overlay) overlay.classList.remove('show');
  stopSiswaCam();
  showSiswaPage('s-dashboard', null);
}
/* ══════════════════════════════════════════
   PRESMA — qr.js
   Semua fungsi QR Code & Sesi Presensi
   ══════════════════════════════════════════ */

let selectedQRColor  = '#0c1a36';
let qrCountdownTimer = null;
let qrSecondsLeft    = 300;
let activeSessions   = [];

/* ══════════════════════════════════════════
   PILIH WARNA QR
   ══════════════════════════════════════════ */
function pickColor(el) {
  document.querySelectorAll('.cc').forEach(c => c.classList.remove('sel'));
  el.classList.add('sel');
  selectedQRColor = el.dataset.c;
}

/* ══════════════════════════════════════════
   UPDATE DROPDOWN MAPEL SESUAI HARI
   ══════════════════════════════════════════ */
function updateSesiMapel() {
  const sesiHari = document.getElementById('sesi-hari');
  if (!sesiHari) return;

  const hari = sesiHari.value;
  const sel  = document.getElementById('sesi-mapel');
  if (!sel) return;

  // ✅ Langsung fetch dari API, tidak bergantung JADWAL global
  sel.innerHTML = '<option value="">Memuat...</option>';

  fetch(`api/jadwal.php?action=list&hari=${encodeURIComponent(hari)}&kelas_id=1`)
    .then(r => r.json())
    .then(json => {
      if (!json.success || !json.data.length) {
        sel.innerHTML = '<option value="">Tidak ada jadwal</option>';
        return;
      }

      // Gabungkan JP berurutan (mapel sama)
      const grouped = [];
      json.data.forEach(j => {
        const last = grouped[grouped.length - 1];
        if (last && last.nama_mapel === j.nama_mapel && last.jam_selesai === j.jam_mulai) {
          last.jam_selesai = j.jam_selesai;
        } else {
          grouped.push({ ...j });
        }
      });

      sel.innerHTML = grouped.map(j => {
        const mulai   = j.jam_mulai.substring(0, 5);
        const selesai = j.jam_selesai.substring(0, 5);
        return `<option value="${j.kode}">${j.nama_mapel} — ${mulai}–${selesai}</option>`;
      }).join('');
    })
    .catch(() => {
      sel.innerHTML = '<option value="">Gagal memuat</option>';
    });
}

/* ══════════════════════════════════════════
   GENERATE QR CODE
   ══════════════════════════════════════════ */
function bukaQR() {
  const sesiHari   = document.getElementById('sesi-hari');
  const mapelSel   = document.getElementById('sesi-mapel');
  const sesiDurasi = document.getElementById('sesi-durasi');
  const qrSizeEl   = document.getElementById('qr-size');

  if (!sesiHari || !mapelSel)      { showNotif('⚠️ Pilih hari dan mata pelajaran'); return; }
  if (!mapelSel.options.length)    { showNotif('⚠️ Tidak ada mapel tersedia'); return; }

  const hari      = sesiHari.value;
  const durasi    = parseInt(sesiDurasi?.value || 5);
  const kode      = mapelSel.value;
  const mapelText = mapelSel.options[mapelSel.selectedIndex].text;
  const size      = parseInt(qrSizeEl?.value || 240);

  /* Buat token unik */
  const ts    = Date.now();
  const token = btoa(`PRESMA:${kode}:${hari}:${ts}`).substring(0, 16).toUpperCase();
  const qrData = JSON.stringify({ app:'PRESMA', sesi:kode, hari, ts, token });

  /* Tampilkan panel QR */
  const qrEmpty  = document.getElementById('qr-empty');
  const qrResult = document.getElementById('qr-result');
  if (qrEmpty)  qrEmpty.style.display  = 'none';
  if (qrResult) qrResult.style.display = 'block';

  /* Isi label */
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const [mapelNama, mapelWaktu] = mapelText.split(' — ');
  set('qr-mapel-lbl', mapelNama);
  set('qr-sesi-lbl',  `${hari} · ${mapelWaktu || ''}`);

  const hariKey = hari.toLowerCase().replace("'","").replace('jum','jumat');
  const jItem   = (typeof JADWAL !== 'undefined' && JADWAL[hariKey])
    ? JADWAL[hariKey].find(j => j.kode === kode)
    : null;
  set('qr-guru-lbl',  jItem ? `👩‍🏫 ${jItem.guru}` : '');
  set('qr-valid-lbl', `Token: ${token}`);
  set('qr-data-lbl',  token);

  /* Status badge */
  const qrStatus = document.getElementById('qr-status');
  if (qrStatus) { qrStatus.textContent = 'Aktif'; qrStatus.className = 'badge bgn'; }

  /* Render QR canvas */
  const canvas = document.getElementById('qr-canvas');
  if (canvas && typeof QRious !== 'undefined') {
    new QRious({
      element:    canvas,
      value:      qrData,
      size:       size,
      foreground: selectedQRColor,
      background: '#ffffff',
      level:      'H',
    });
  }

  /* Simpan sesi ke backend */
  const mapelObj = (typeof dataMapel !== 'undefined' ? dataMapel : []).find(m => m.kode === kode);
  const mapel_id = mapelObj?.id || 1;
  fetch(`${API_BASE}/sesi_qr.php`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ mapel_id, hari, durasi, kelas_id: 1 }),
  }).then(r => r.json()).catch(() => {});

  /* Tambah ke daftar sesi aktif */
  if (!activeSessions.find(s => s.kode === kode)) {
    activeSessions.push({ kode, mapel: mapelNama, hari, waktu: mapelWaktu || '', token });
  }
  renderSesiAktif();

  /* Mulai countdown */
  if (qrCountdownTimer) clearInterval(qrCountdownTimer);
  qrSecondsLeft = durasi * 60;
  updateCountdown();
  qrCountdownTimer = setInterval(() => {
    qrSecondsLeft--;
    updateCountdown();
    if (qrSecondsLeft <= 0) {
      clearInterval(qrCountdownTimer);
      showNotif('⏰ QR Code expired! Generate ulang.');
      if (qrStatus) { qrStatus.textContent = 'Expired'; qrStatus.className = 'badge bgr'; }
    }
  }, 1000);

  showNotif(`🔲 QR Code ${mapelNama} aktif — ${durasi} menit`);
}

/* ══════════════════════════════════════════
   COUNTDOWN TIMER
   ══════════════════════════════════════════ */
function updateCountdown() {
  const m  = String(Math.floor(qrSecondsLeft / 60)).padStart(2, '0');
  const s  = String(qrSecondsLeft % 60).padStart(2, '0');
  const el = document.getElementById('qr-countdown');
  if (el) {
    el.textContent = `${m}:${s}`;
    el.style.color = qrSecondsLeft < 60 ? 'var(--danger)' : 'var(--gray-800)';
  }
}

/* ══════════════════════════════════════════
   DAFTAR SESI AKTIF
   ══════════════════════════════════════════ */
function renderSesiAktif() {
  const el    = document.getElementById('sesi-aktif');
  const count = document.getElementById('sesi-count');
  if (!el || !count) return;

  count.textContent = `${activeSessions.length} sesi`;

  if (!activeSessions.length) {
    el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--gray-400);font-size:13px">Belum ada sesi aktif</div>';
    return;
  }

  el.innerHTML = activeSessions.map((s, i) => `
    <div class="si-item">
      <div class="si-dot" style="background:var(--green)"></div>
      <div class="si-info">
        <div class="si-name">${s.mapel}</div>
        <div class="si-sub">${s.hari} · ${s.waktu}</div>
      </div>
      <button class="btn bd2 bxs" onclick="hapusSesi(${i})">✕</button>
    </div>`).join('');
}

function hapusSesi(i) {
  activeSessions.splice(i, 1);
  renderSesiAktif();
  showNotif('✅ Sesi dihapus');
}

/* ══════════════════════════════════════════
   TUTUP / DOWNLOAD / PRINT QR
   ══════════════════════════════════════════ */
function tutupQR() {
  const qrEmpty  = document.getElementById('qr-empty');
  const qrResult = document.getElementById('qr-result');
  if (qrEmpty)  qrEmpty.style.display  = '';
  if (qrResult) qrResult.style.display = 'none';
  if (qrCountdownTimer) clearInterval(qrCountdownTimer);
  const qrStatus = document.getElementById('qr-status');
  if (qrStatus) { qrStatus.textContent = 'Belum aktif'; qrStatus.className = 'badge bgr'; }
  showNotif('⏹ Sesi QR ditutup');
}

function downloadQR() {
  const canvas = document.getElementById('qr-canvas');
  if (!canvas) return;
  const a    = document.createElement('a');
  a.download = 'QR-PRESMA.png';
  a.href     = canvas.toDataURL();
  a.click();
  showNotif('📥 QR berhasil diunduh!');
}

function printQR() { window.print(); }

/* ══════════════════════════════════════════
   BUKA QR DARI KLIK JADWAL
   ══════════════════════════════════════════ */
function bukaQRDariJadwal(kode, hari, waktu) {
  showPage('sesi', null);

  const HARI_MAP = { senin:'Senin', selasa:'Selasa', rabu:'Rabu', kamis:'Kamis', jumat:"Jum'at", sabtu:'Sabtu' };
  const selHari  = document.getElementById('sesi-hari');
  if (selHari) selHari.value = HARI_MAP[hari] || 'Senin';

  updateSesiMapel();

  setTimeout(() => {
    const sel = document.getElementById('sesi-mapel');
    if (sel) {
      for (let o of sel.options) {
        if (o.value === kode) { sel.value = kode; break; }
      }
    }
    showNotif(`📅 Jadwal ${HARI_MAP[hari]} – ${waktu} dipilih`);
  }, 800);
}

// ✅ TAMBAHKAN DI SINI — paling bawah file
document.addEventListener('DOMContentLoaded', function () {
  if (document.getElementById('sesi-hari')) {
    updateSesiMapel();
  }
});
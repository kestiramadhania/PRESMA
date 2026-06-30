/* ══════════════════════════════════════════
   PRESMA — script.js  (v2 FIXED)
   File utama: variabel global, login, logout,
               clock, routing halaman
   ══════════════════════════════════════════ */

/* ── VARIABEL GLOBAL ── */
const API_BASE        = 'api';
let currentUser       = null;
let currentJadwalHari = 'Senin';
let notifTimer        = null;
let loginTab          = 'siswa';

/* ══════════════════════════════════════════
   KONFIGURASI PER ROLE
   ══════════════════════════════════════════ */
const LOGIN_CONFIG = {
  siswa: {
    label:      'NAMA LENGKAP',
    placeholder:'Masukkan nama lengkap kamu...',
    icon:       '🧑‍🎓',
    pwdHint:    'Password bebas, minimal 8 karakter',
    minUser:    3,
    minPwd:     8,
  },
  guru: {
    label:      'NIP',
    placeholder:'Masukkan NIP anda...',
    icon:       '👩‍🏫',
    pwdHint:    'Password bebas, minimal 8 karakter',
    minUser:    8,
    minPwd:     8,
  },
  admin: {
    label:      'USERNAME',
    placeholder:'Masukkan username admin...',
    icon:       '🛡️',
    pwdHint:    'Password bebas, minimal 12 karakter',
    minUser:    3,
    minPwd:     12,
  },
};

/* ── Warna aktif tab ── */
const TAB_ACTIVE = {
  background:   '#1a56db',
  color:        '#fff',
  borderColor:  '#1a56db',
};
const TAB_INACTIVE = {
  background:   '#f9fafb',
  color:        '#6b7280',
  borderColor:  '#e5e7eb',
};

/* ══════════════════════════════════════════
   TOGGLE SHOW / HIDE PASSWORD
   ══════════════════════════════════════════ */
function togglePwd() {
  const inp = document.getElementById('login-password');
  const btn = document.getElementById('btn-toggle-pwd');
  if (!inp) return;

  const ikonMata = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const ikonMataTutup = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

  if (inp.type === 'password') {
    inp.type = 'text';
    if (btn) btn.innerHTML = ikonMata;
  } else {
    inp.type = 'password';
    if (btn) btn.innerHTML = ikonMataTutup;
  }
}

/* ══════════════════════════════════════════
   LOGIN TAB SWITCH
   ══════════════════════════════════════════ */
function switchLoginTab(tab) {
  loginTab = tab;
  const cfg = LOGIN_CONFIG[tab];
  if (!cfg) return;

  const roleIconMap = { siswa: '🧑‍🎓', guru: '👩‍🏫', admin: '🛡️' };
  const roleIconEl  = document.getElementById('login-role-icon');
  if (roleIconEl) roleIconEl.textContent = roleIconMap[tab] || '';

  ['siswa', 'guru', 'admin'].forEach(t => {
    const btn = document.getElementById('tab-' + t);
    if (!btn) return;
    const s = t === tab ? TAB_ACTIVE : TAB_INACTIVE;
    btn.style.background  = s.background;
    btn.style.color       = s.color;
    btn.style.borderColor = s.borderColor;
  });

  const lbl   = document.getElementById('label-username');
  const inp   = document.getElementById('login-username');
  const icon  = document.getElementById('login-icon');
  const hint  = document.getElementById('hint-pwd-text');

  if (lbl)  lbl.textContent        = cfg.label;
  if (inp)  { inp.placeholder = cfg.placeholder; inp.value = ''; }
  if (icon) icon.textContent       = cfg.icon;
  if (hint) hint.textContent       = cfg.pwdHint;

  const pw = document.getElementById('login-password');
  if (pw) { pw.value = ''; pw.type = 'password'; }
  const btnPwd = document.getElementById('btn-toggle-pwd');
  if (btnPwd) btnPwd.textContent = '👁️';

  const errEl = document.getElementById('lerr');
  if (errEl) errEl.style.display = 'none';
}

/* ══════════════════════════════════════════
   VALIDASI MINIMUM PER ROLE
   ══════════════════════════════════════════ */
function validateLoginInput(username, password) {
  const cfg   = LOGIN_CONFIG[loginTab];
  const errEl = document.getElementById('lerr');

  const setErr = msg => {
    if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
    return false;
  };

  if (!username)                         return setErr(`${cfg.label} wajib diisi!`);
  if (username.length < cfg.minUser)     return setErr(`${cfg.label} minimal ${cfg.minUser} karakter!`);
  if (!password)                         return setErr('Password wajib diisi!');
  if (password.length < cfg.minPwd)      return setErr(`Password minimal ${cfg.minPwd} karakter!`);

  return true;
}

/* ══════════════════════════════════════════
   LOGIN — memanggil api/auth.php
   ══════════════════════════════════════════ */
function doLogin() {
  const username = (document.getElementById('login-username')?.value || '').trim();
  const password =  document.getElementById('login-password')?.value || '';
  const errEl    =  document.getElementById('lerr');

  if (errEl) errEl.style.display = 'none';
  if (!validateLoginInput(username, password)) return;

  const btnIcon = document.getElementById('btn-login-icon');
  const btnText = document.getElementById('btn-login-text');
  const btnEl   = document.querySelector('.lbtn');

  if (btnEl)   { btnEl.disabled = true; btnEl.style.opacity = '.65'; }
  if (btnText) btnText.textContent = 'Memproses...';
  if (btnIcon) btnIcon.textContent = '⏳';

  const resetBtn = () => {
    if (btnEl)   { btnEl.disabled = false; btnEl.style.opacity = '1'; }
    if (btnText) btnText.textContent = 'Login';
    if (btnIcon) btnIcon.textContent = '🔑';
  };

  fetch(`${API_BASE}/auth.php?action=login`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ username, password, role: loginTab }),
  })
  .then(r => r.json())
  .then(res => {
    resetBtn();
    if (res.success) {
      currentUser = res.data;
      masukAplikasi(res.data);
    } else {
      if (errEl) {
        errEl.textContent = res.message || 'Username atau password salah!';
        errEl.style.display = 'block';
      }
    }
  })
  .catch(() => {
    resetBtn();
    if (errEl) {
      errEl.textContent = '❌ Gagal menghubungi server. Pastikan XAMPP aktif!';
      errEl.style.display = 'block';
    }
  });
}

/* ══════════════════════════════════════════
   ROUTING SETELAH LOGIN
   ══════════════════════════════════════════ */
function masukAplikasi(user) {
  document.getElementById('login-screen').style.display = 'none';
  if (user.role === 'siswa') {
    _masukSiswa(user);
  } else {
    _masukGuruAdmin(user);
  }
}

function _masukSiswa(user) {
  const appSiswa = document.getElementById('app-siswa');
  appSiswa.style.display    = 'block';
  appSiswa.style.width      = '100%';
  appSiswa.style.minHeight  = '100vh';

  const nama    = user.siswa?.nama  || user.nama     || '—';
  const nis     = user.siswa?.nis   || user.username  || '—';
  const kelas   = user.siswa?.kelas || 'X Farmasi A';
  const initial = nama.charAt(0).toUpperCase();

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('s-sb-av',        initial);
  set('s-sb-name',      nama);
  set('s-sb-nis',       'NIS: ' + nis);
  set('s-avatar',       initial);
  set('s-nama-display', nama);
  set('s-nis-display',  nis);
  set('s-kelas-display', kelas);

  const now    = new Date();
  const DAYS   = ['Minggu','Senin','Selasa','Rabu','Kamis',"Jum'at",'Sabtu'];
  const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const todayEl = document.getElementById('s-today-date');
  if (todayEl) todayEl.textContent =
    `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;

  showSiswaPage('s-dashboard', null);
}

function _masukGuruAdmin(user) {
  document.getElementById('app').style.display = 'flex';

  const nama    = user.nama || user.username || 'Admin';
  const initial = nama.charAt(0).toUpperCase();
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('sb-av',   initial);
  set('sb-name', nama);
  set('sb-role', user.role === 'admin' ? 'Administrator' : 'Guru');

  showPage('dashboard', null);
  renderDashboardAdmin();
  renderWeeklyChart();
  loadGuru();   // ← GANTI dari renderGuru()
  loadMapel();  // ← GANTI dari renderMapel()
}

/* ══════════════════════════════════════════
   DASHBOARD ADMIN / GURU
   ══════════════════════════════════════════ */
function renderDashboardAdmin() {
  const now   = new Date();
  const today = now.toISOString().split('T')[0];

  fetch(`${API_BASE}/siswa.php`)
    .then(r => r.json())
    .then(res => {
      const total = res.success && Array.isArray(res.data) ? res.data.length : 0;
      const el = document.getElementById('dash-total-siswa');
      if (el) el.textContent = total;
    })
    .catch(() => {});

  fetch(`${API_BASE}/presensi.php?action=rekap_harian&tanggal=${today}`)
    .then(r => r.json())
    .then(res => {
      if (!res.success) return;
      const d     = res.data || { hadir:0, izin:0, sakit:0, alpa:0, total:0 };
      const hadir = d.hadir || 0;
      const izin  = d.izin  || 0;
      const sakit = d.sakit || 0;
      const alpa  = d.alpa  || 0;
      const total = d.total || 0;
      const pct   = total ? Math.round(hadir / total * 100) : 0;

      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      set('dash-hadir',     hadir);
      set('dash-hadir-pct', pct + '%');
      set('dash-izin',      izin + sakit);
      set('dash-alpa',      alpa);

      const bar   = document.getElementById('dash-progress-bar');
      const label = document.getElementById('dash-progress-label');
      if (bar)   setTimeout(() => bar.style.width = pct + '%', 300);
      if (label) label.textContent = `${hadir} / ${total} (${pct}%)`;

      const tidakHadir = izin + sakit + alpa;
      const sesiEl  = document.getElementById('dash-shortcut-sesi');
      const rekapEl = document.getElementById('dash-shortcut-rekap');
      const alphaEl = document.getElementById('dash-shortcut-alpa');
      if (sesiEl)  sesiEl.textContent  = hadir + ' hadir hari ini';
      if (rekapEl) rekapEl.textContent = hadir + ' hadir hari ini';
      if (alphaEl) alphaEl.textContent = tidakHadir + ' siswa alpa/izin';
    })
    .catch(() => {});
}

/* ══════════════════════════════════════════
   LUPA PASSWORD
   ══════════════════════════════════════════ */
function bukaLupaPassword() { showModal('m-lupa-password'); }
function tutupNotifReset()  { document.getElementById('notif-reset').style.display = 'none'; }

function kirimResetPassword() {
  const nama     = document.getElementById('lupa-nama')?.value.trim()  || '';
  const username = document.getElementById('lupa-nis')?.value.trim()   || '';
  const email    = document.getElementById('lupa-email')?.value.trim() || '';

  if (!nama || !username || !email) { showNotif('⚠️ Semua field wajib diisi!'); return; }

  const btn = document.getElementById('btn-kirim-reset');
  if (btn) { btn.innerHTML = '⏳ Memproses...'; btn.disabled = true; }

  fetch(`${API_BASE}/lupa_password.php`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ nama, username, email }),
  })
  .then(r => r.json())
  .then(res => {
    if (!res.success) {
      showNotif('❌ ' + res.message);
      if (btn) { btn.innerHTML = '📧 Kirim Permintaan'; btn.disabled = false; }
      return;
    }
    const { to_email, to_name, password_baru, username: uname } = res.data;
    if (typeof emailjs !== 'undefined') {
      emailjs.send('service_jv73xmv', 'template_hkqyhcc', {
        to_email, to_name, nis_nip: uname, password_baru,
        waktu_kirim:  new Date().toLocaleString('id-ID'),
        nama_sekolah: 'SMK Farmasi Majenang',
        app_name:     'PRESMA',
      })
      .then(() => {
        const lbl = document.getElementById('reset-email-lbl');
        if (lbl) lbl.textContent = to_email;
        closeMov(null, 'm-lupa-password');
        ['lupa-nama','lupa-nis','lupa-email'].forEach(id => {
          const el = document.getElementById(id); if (el) el.value = '';
        });
        document.getElementById('notif-reset').style.display = 'flex';
      })
      .catch(() => showNotif('⚠️ Password direset tapi email gagal. Hubungi admin.'))
      .finally(() => { if (btn) { btn.innerHTML = '📧 Kirim Permintaan'; btn.disabled = false; } });
    } else {
      showNotif('⚠️ Layanan email tidak tersedia. Hubungi admin.');
      if (btn) { btn.innerHTML = '📧 Kirim Permintaan'; btn.disabled = false; }
    }
  })
  .catch(() => {
    showNotif('❌ Gagal menghubungi server!');
    if (btn) { btn.innerHTML = '📧 Kirim Permintaan'; btn.disabled = false; }
  });
}

/* ══════════════════════════════════════════
   LOGOUT
   ══════════════════════════════════════════ */
function doLogout()    { showModal('modal-logout'); }
function closeLogout() { const el = document.getElementById('modal-logout'); if (el) el.classList.remove('show'); }

function confirmLogout() {
  fetch(`${API_BASE}/login.php?action=logout`, { method: 'POST' }).catch(() => {});
  closeLogout();
  currentUser = null;

  document.getElementById('app').style.display         = 'none';
  document.getElementById('app-siswa').style.display   = 'none';
  document.getElementById('login-screen').style.display = '';

  const uEl = document.getElementById('login-username');
  const pEl = document.getElementById('login-password');
  if (uEl) uEl.value = '';
  if (pEl) pEl.value = '';

  const errEl = document.getElementById('lerr');
  if (errEl) errEl.style.display = 'none';

  switchLoginTab('siswa');

  if (typeof siswaCamActive !== 'undefined' && siswaCamActive) stopSiswaCam();
  if (typeof camActive !== 'undefined' && camActive) {
    if (typeof camStream !== 'undefined' && camStream)
      camStream.getTracks().forEach(t => t.stop());
    camActive = false;
  }
}

/* ══════════════════════════════════════════
   JAM REALTIME
   ══════════════════════════════════════════ */
const DAYS   = ['Minggu','Senin','Selasa','Rabu','Kamis',"Jum'at",'Sabtu'];
const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function _formatTanggal(now) {
  return `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

function updateClock() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const jamEl = document.getElementById('jam-realtime');
  if (jamEl) jamEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const tglEl = document.getElementById('tb-date');
  if (tglEl) tglEl.textContent = _formatTanggal(now);
}

function updateClockSiswa() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const jamEl = document.getElementById('s-jam-realtime');
  if (jamEl) jamEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const tglEl = document.getElementById('s-tb-date');
  if (tglEl) tglEl.textContent = _formatTanggal(now);
}

/* ══════════════════════════════════════════
   NAVIGASI ADMIN / GURU
   ══════════════════════════════════════════ */
const PAGE_TITLES = {
  dashboard: 'Dashboard',           jadwal:  'Jadwal Pelajaran',
  sesi:      'Buka Sesi & QR Code', rekap:   'Rekap Kehadiran',
  laporan:   'Laporan',             siswa:   'Data Siswa',
  kelas:     'Data Kelas',          guru:    'Data Guru',
  mapel:     'Mata Pelajaran',      setting: 'Pengaturan',
};
const PAGE_GREETS = {
  dashboard: 'Selamat datang 👋',       jadwal:  'X Farmasi A',
  sesi:      'Generate QR per mapel',   rekap:   'Analisis kehadiran',
  laporan:   'Ekspor & cetak laporan',  siswa:   'Manajemen data siswa',
  kelas:     'Manajemen kelas',         guru:    'Manajemen data guru',
  mapel:     'Manajemen mata pelajaran',setting: 'Konfigurasi sistem',
};

function showPage(id, el) {
  document.querySelectorAll('#app .page').forEach(p => p.classList.remove('active'));
  const pg = document.getElementById('page-' + id);
  if (pg) pg.classList.add('active');

  document.querySelectorAll('#app .nb').forEach(n => n.classList.remove('active'));
  if (el) {
    el.classList.add('active');
  } else {
    document.querySelectorAll('#app .nb').forEach(n => {
      if (n.getAttribute('onclick')?.includes("'" + id + "'")) n.classList.add('active');
    });
  }

  const tbTitle = document.getElementById('tb-title');
  if (tbTitle)
    tbTitle.innerHTML = `${PAGE_TITLES[id]||id} <span id="tb-greeting">${PAGE_GREETS[id]||''}</span>`;

  if (id === 'siswa')  loadSiswa();
  if (id === 'jadwal') loadJadwal();
  if (id === 'guru')   loadGuru();
  if (id === 'mapel')  loadMapel();
  if (id === 'rekap') {
  // Load mapel ke dropdown rekap
  if (id === 'rekap') {
    // ✅ Tambah ?action=list agar ambil SEMUA 45 mapel
    fetch('api/mapel.php?action=list')
      .then(r => r.json())
      .then(json => {
        const sel = document.getElementById('rekap-mapel');
        if (!sel || !json.success) return;

        // Reset dropdown
        sel.innerHTML = '<option value="">Semua Mapel</option>';

        // Isi semua 45 mapel
        json.data.forEach(m => {
          const o       = document.createElement('option');
          o.value       = m.id;
          o.textContent = m.nama;
          sel.appendChild(o);
        });
      })
      .catch(err => console.error('Gagal load mapel rekap:', err));
} 
}
}

/* ══════════════════════════════════════════
   NAVIGASI SISWA
   ✅ FIX: blok 's-rekap' dipindah ke DALAM
      fungsi showSiswaPage agar tidak error
      di scope global → jam berjalan normal
   ══════════════════════════════════════════ */
const SISWA_TITLES = {
  's-dashboard': 'Dashboard',
  's-scan':      'Scan Presensi',
  's-rekap':     'Riwayat Presensi',
};

function showSiswaPage(id, el) {
  document.querySelectorAll('#app-siswa .page').forEach(p => {
  p.classList.remove('active');
});
const pg = document.getElementById('page-' + id);
if (pg) {
  pg.classList.add('active');
}

  document.querySelectorAll('#app-siswa .nb').forEach(n => n.classList.remove('active'));
  if (el) {
    el.classList.add('active');
  } else {
    document.querySelectorAll('#app-siswa .nb').forEach(n => {
      if (n.getAttribute('onclick')?.includes("'" + id + "'")) n.classList.add('active');
    });
  }

  const namaDepan = (currentUser?.siswa?.nama || currentUser?.nama || '').split(' ')[0];
  const SISWA_GREETS = {
    's-dashboard': `Halo, ${namaDepan}! 👋`,
    's-scan':      'Scan QR Code guru untuk presensi',
    's-rekap':     'Riwayat kehadiranmu',
  };

  const tbTitle = document.getElementById('s-tb-title');
  if (tbTitle)
    tbTitle.innerHTML = `${SISWA_TITLES[id]||id} <span id="s-tb-greeting">${SISWA_GREETS[id]||''}</span>`;

  if (id !== 's-scan' && typeof siswaCamActive !== 'undefined' && siswaCamActive) stopSiswaCam();
  if (id === 's-dashboard') loadSiswaDashboard();
  if (id === 's-scan')      loadSiswaTodayPresensi();

  // ✅ KODE BARU — PAKAI INI
if (id === 's-rekap') {
  // Set bulan default ke bulan sekarang
  const inputBulan = document.getElementById('s-rekap-bulan');
  if (inputBulan && !inputBulan.value) {
    const now      = new Date();
    const bulanStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    inputBulan.value = bulanStr;
  }

  // Sembunyikan hasil lama — JANGAN innerHTML='' karena menghapus struktur tabel!
  const hasilEl = document.getElementById('s-rekap-hasil');
  if (hasilEl) hasilEl.style.display = 'none';

  // Kosongkan isi tabel saja, bukan hapus strukturnya
  const tbody = document.getElementById('s-rekap-tbody');
  if (tbody) tbody.innerHTML = '';

  // Tampilkan empty state
  const emptyEl = document.getElementById('s-rekap-empty');
  if (emptyEl) emptyEl.style.display = 'block';
}
}

/* ══════════════════════════════════════════
   UTILITIES
   ══════════════════════════════════════════ */
function showModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('show');
}

function showMov(id) {
  showModal(id);
  if (id === 'm-lupa-password') {
    const lupa_nama  = document.getElementById('lupa-nama');
    const lupa_nis   = document.getElementById('lupa-nis');
    const lupa_email = document.getElementById('lupa-email');
    if (lupa_nama)  lupa_nama.value  = '';
    if (lupa_nis)   lupa_nis.value   = '';
    if (lupa_email) lupa_email.value = '';
  }
}

function closeMov(e, id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!e || e.target === el) el.classList.remove('show');
}

function showNotif(msg) {
  const el = document.getElementById('notif');
  const tx = document.getElementById('notif-txt');
  if (!el || !tx) return;
  tx.textContent = msg;
  el.classList.add('show');
  if (notifTimer) clearTimeout(notifTimer);
  notifTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ══════════════════════════════════════════
   INIT — DOMContentLoaded
   ══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  const uEl = document.getElementById('login-username');
  const pEl = document.getElementById('login-password');
  if (uEl) uEl.value = '';
  if (pEl) pEl.value = '';

  ['login-username', 'login-password'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  });

  switchLoginTab('siswa');

  const now      = new Date();
  const bulanStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const sRekap   = document.getElementById('s-rekap-bulan'); if (sRekap) sRekap.value = bulanStr;
  const aRekap   = document.getElementById('rekap-bulan');   if (aRekap) aRekap.value = bulanStr;

  setInterval(updateClock,      1000); updateClock();
  setInterval(updateClockSiswa, 1000); updateClockSiswa();

  if (document.getElementById('sesi-hari')) updateSesiMapel();
});
/* ══════════════════════════════════════════
   PRESMA — siswa.js
   ══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   DATA SISWA (Admin)
   ══════════════════════════════════════════ */
function loadSiswa() {
  fetch(`${API_BASE}/siswa.php`)
    .then(r => r.json())
    .then(res => {
      window.dataSiswa = res.success && Array.isArray(res.data) ? res.data : [];
      renderSiswa();
      const sub = document.getElementById('siswa-sub-title');
      if (sub) sub.textContent = `${window.dataSiswa.length} siswa terdaftar`;
    })
    .catch(() => { window.dataSiswa = []; renderSiswa(); });
}

function renderSiswa() {
  const tbody = document.getElementById('siswa-tbody');
  if (!tbody) return;
  const data = window.dataSiswa || [];
  if (!data.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:32px;color:var(--gray-400)">
          <div style="font-size:32px;margin-bottom:8px">👥</div>
          <div>Belum ada data siswa</div>
        </td>
      </tr>`;
    return;
  }
  tbody.innerHTML = data.map((s, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${s.nama}</strong></td>
      <td><code style="font-size:11px;background:var(--gray-100);padding:2px 6px;border-radius:4px">${s.nis}</code></td>
      <td><span class="badge ${s.jk === 'P' ? 'bgo' : 'bbl'}">${s.jk || '-'}</span></td>
      <td><span class="badge bgn">${s.status || 'Aktif'}</span></td>
      <td>
        <button class="btn bo bxs" onclick="editSiswa(${i})">✏️</button>
        <button class="btn bo bxs" onclick="hapusSiswa(${i})">🗑️</button>
      </td>
    </tr>`).join('');
}

function tambahSiswa() {
  const nama          = document.getElementById('add-siswa-nama')?.value.trim() || '';
  const nis           = document.getElementById('add-siswa-nis')?.value.trim()  || '';
  const jk            = document.getElementById('add-siswa-jk')?.value          || 'P';
  const email_pribadi = document.getElementById('add-siswa-email')?.value.trim()|| '';

  if (!nama || !nis) { showNotif('⚠️ Nama dan NIS wajib diisi!'); return; }
  if (email_pribadi && !email_pribadi.endsWith('@gmail.com')) {
    showNotif('⚠️ Email pribadi harus menggunakan @gmail.com!'); return;
  }

  fetch(`${API_BASE}/siswa.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama, nis, nisn:'', jk, kelas_id:1, email_pribadi }),
  })
  .then(r => r.json())
  .then(res => {
    if (res.success) {
      closeMov(null, 'm-siswa');
      document.getElementById('add-siswa-nama').value = '';
      document.getElementById('add-siswa-nis').value  = '';
      showNotif('✅ Siswa ditambahkan!');
      loadSiswa();
    } else {
      showNotif('❌ ' + res.message);
    }
  })
  .catch(() => showNotif('❌ Gagal menghubungi server'));
}

function editSiswa(i) {
  const s = (window.dataSiswa || [])[i];
  if (!s) return;
  document.getElementById('edit-siswa-index').value            = i;
  document.getElementById('edit-siswa-nama').value             = s.nama;
  document.getElementById('edit-siswa-nis').value              = s.nis;
  document.getElementById('edit-siswa-jk').value               = s.jk || 'P';
  document.getElementById('edit-siswa-status').value           = s.status || 'Aktif';
  document.getElementById('edit-siswa-email-pribadi').value    = s.email_pribadi || '';
  document.getElementById('edit-siswa-av').textContent         = s.nama.charAt(0).toUpperCase();
  document.getElementById('edit-siswa-nama-display').textContent = s.nama;
  document.getElementById('edit-siswa-nis-display').textContent  = 'NIS: ' + s.nis;
  showModal('m-siswa-edit');
}

function simpanEditSiswa() {
  const i = parseInt(document.getElementById('edit-siswa-index').value);
  const s = (window.dataSiswa || [])[i];
  if (!s) return;
  fetch(`${API_BASE}/siswa.php?id=${s.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nama:          document.getElementById('edit-siswa-nama').value,
      nis:           document.getElementById('edit-siswa-nis').value,
      jk:            document.getElementById('edit-siswa-jk').value,
      status:        document.getElementById('edit-siswa-status').value,
      kelas_id:      s.kelas_id || 1,
      email_pribadi: document.getElementById('edit-siswa-email-pribadi')?.value.trim() || '',
    }),
  })
  .then(r => r.json())
  .then(res => {
    if (res.success) {
      closeMov(null, 'm-siswa-edit');
      showNotif('✅ Data siswa diperbarui!');
      loadSiswa();
    } else {
      showNotif('❌ ' + res.message);
    }
  })
  .catch(() => showNotif('❌ Gagal menghubungi server'));
}

function hapusSiswa(i) {
  const s = (window.dataSiswa || [])[i];
  if (!s || !confirm(`Hapus ${s.nama}?`)) return;
  fetch(`${API_BASE}/siswa.php?id=${s.id}`, { method:'DELETE' })
    .then(r => r.json())
    .then(res => {
      if (res.success) { showNotif('🗑️ Siswa dihapus!'); loadSiswa(); }
      else showNotif('❌ ' + res.message);
    })
    .catch(() => showNotif('❌ Gagal'));
}

function filterSiswa(q) {
  document.querySelectorAll('#siswa-tbody tr').forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
  });
}

/* ══════════════════════════════════════════
   DASHBOARD SISWA
   ══════════════════════════════════════════ */
function loadSiswaDashboard() {
  const siswaId = currentUser?.siswa_id || currentUser?.id;
  if (!siswaId) return;

  loadJadwalHariIni();

  const now   = new Date();
  const bulan = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  fetch(`${API_BASE}/presensi.php?action=rekap_siswa&siswa_id=${siswaId}&bulan=${bulan}`)
    .then(r => r.json())
    .then(res => {
      const d   = (res.success && res.data) ? res.data : { hadir:0, izin:0, sakit:0, alpa:0 };
      const tot = (d.hadir||0) + (d.izin||0) + (d.sakit||0) + (d.alpa||0);
      const pct = tot ? Math.round((d.hadir||0) / tot * 100) : 0;

      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      set('s-pct-hadir',  pct + '%');
      set('s-stat-hadir', d.hadir  || 0);
      set('s-stat-izin',  d.izin   || 0);
      set('s-stat-sakit', d.sakit  || 0);
      set('s-stat-alpa',  d.alpa   || 0);

      const alpaCard = document.getElementById('s-stat-alpa')?.closest('.sc');
      if (alpaCard) {
        const ss = alpaCard.querySelector('.ss');
        if (ss) ss.style.color = (d.alpa || 0) > 0 ? 'var(--danger)' : 'var(--gray-400)';
      }
    })
    .catch(() => {});

  fetch(`${API_BASE}/presensi.php?action=riwayat_siswa&siswa_id=${siswaId}&limit=7`)
    .then(r => r.json())
    .then(res => {
      const el = document.getElementById('s-riwayat-list');
      if (!el) return;
      if (res.success && res.data?.length > 0) {
        el.innerHTML = res.data.map(p => {
          const badge = _badgeStatus(p.status);
          const tgl   = new Date(p.waktu_scan.replace(' ','T'))
            .toLocaleDateString('id-ID', { weekday:'short', day:'numeric', month:'short' });
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--gray-100)">
              <div style="width:36px;height:36px;background:var(--gray-50);border-radius:8px;
                          display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">📅</div>
              <div style="flex:1">
                <div style="font-size:12px;font-weight:700">${p.nama_mapel || '-'}</div>
                <div style="font-size:11px;color:var(--gray-400)">${tgl}</div>
              </div>
              <span class="badge ${badge}">${p.status}</span>
            </div>`;
        }).join('');
      } else {
        el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--gray-400);font-size:12px">Belum ada riwayat presensi</div>';
      }
    })
    .catch(() => {});
}

/* ══════════════════════════════════════════
   PRESENSI HARI INI (Siswa)
   ══════════════════════════════════════════ */
function loadSiswaTodayPresensi() {
  const siswaId = currentUser?.siswa_id || currentUser?.id;
  if (!siswaId) return;

  const today = new Date().toISOString().split('T')[0];

  fetch(`${API_BASE}/presensi.php?action=harian_siswa&siswa_id=${siswaId}&tanggal=${today}`)
    .then(r => r.json())
    .then(res => {
      const el = document.getElementById('s-today-list');
      if (!el) return;
      if (res.success && res.data?.length > 0) {
        el.innerHTML = res.data.map(p => {
          const badge = _badgeStatus(p.status);
          const waktu = p.waktu_scan
            ? new Date(p.waktu_scan.replace(' ','T')).toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' })
            : '-';
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--gray-100)">
              <div style="flex:1">
                <div style="font-size:12px;font-weight:700">${p.nama_mapel || '-'}</div>
                <div style="font-size:11px;color:var(--gray-400)">Scan: ${waktu}</div>
              </div>
              <span class="badge ${badge}">${p.status}</span>
            </div>`;
        }).join('');
      } else {
        el.innerHTML = '<div style="text-align:center;padding:14px;color:var(--gray-400);font-size:12px">Belum ada presensi hari ini</div>';
      }
    })
    .catch(() => {});
}

/* ══════════════════════════════════════════
   RIWAYAT BULANAN (Siswa)
   FIX: Tampilkan/sembunyikan panel hasil + deduplikasi data
   ══════════════════════════════════════════ */
function loadSiswaRekap() {
  const siswaId = currentUser?.siswa_id || currentUser?.id;
  const bulan   = document.getElementById('s-rekap-bulan')?.value || '';

  // Validasi bulan wajib dipilih
  if (!bulan) {
    showNotif('⚠️ Pilih bulan terlebih dahulu!');
    return;
  }

  // Sembunyikan empty state, tampilkan panel hasil
  const elHasil = document.getElementById('s-rekap-hasil');
  const elEmpty = document.getElementById('s-rekap-empty');
  if (elHasil) elHasil.style.display = 'block';
  if (elEmpty) elEmpty.style.display = 'none';

  // Tampilkan loading
  const el = document.getElementById('s-rekap-tbody');
  if (el) el.innerHTML = `
    <tr>
      <td colspan="4" style="text-align:center;padding:28px;color:var(--gray-400)">
        <div style="font-size:20px;margin-bottom:6px">⏳</div>
        <div>Memuat data...</div>
      </td>
    </tr>`;

  // Update label bulan
  const [yr, mn]  = bulan.split('-');
  const BULAN_ID  = ['','Januari','Februari','Maret','April','Mei','Juni',
                     'Juli','Agustus','September','Oktober','November','Desember'];
  const namaBulan = BULAN_ID[parseInt(mn)];
  const lbl = document.getElementById('s-rekap-label');
  if (lbl) lbl.textContent = `${namaBulan} ${yr}`;

  // Fetch dengan action riwayat_bulanan (sudah GROUP BY di PHP)
  fetch(`${API_BASE}/presensi.php?action=riwayat_bulanan&siswa_id=${siswaId}&bulan=${bulan}`)
    .then(r => r.json())
    .then(res => {
      if (!el) return;

      if (res.success && res.data?.length > 0) {

        // Deduplikasi sisi JS sebagai safety net
        const seen = new Set();
        const unik = res.data.filter(p => {
          const tglKey = p.waktu_scan ? p.waktu_scan.split(' ')[0] : '';
          const key    = `${tglKey}_${p.nama_mapel}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        el.innerHTML = unik.map(p => {
          const badge = _badgeStatus(p.status);
          const tgl   = p.waktu_scan
            ? new Date(p.waktu_scan.replace(' ','T'))
                .toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long' })
            : '-';
          const waktu = p.waktu_scan
            ? new Date(p.waktu_scan.replace(' ','T'))
                .toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' })
            : '-';
          return `
            <tr>
              <td style="font-size:12px">${tgl}</td>
              <td><strong style="font-size:12px">${p.nama_mapel || '-'}</strong></td>
              <td><span class="badge ${badge}">${p.status}</span></td>
              <td style="font-size:12px;color:var(--gray-400)">${waktu}</td>
            </tr>`;
        }).join('');

      } else {
        el.innerHTML = `
          <tr>
            <td colspan="4" style="text-align:center;padding:32px;color:var(--gray-400)">
              <div style="font-size:32px;margin-bottom:8px">📭</div>
              <div>Tidak ada data presensi di ${namaBulan} ${yr}</div>
            </td>
          </tr>`;
      }
    })
    .catch(() => {
      if (el) el.innerHTML = `
        <tr>
          <td colspan="4" style="text-align:center;padding:24px;color:var(--danger)">
            ❌ Gagal memuat data. Periksa koneksi dan coba lagi.
          </td>
        </tr>`;
    });
}

/* ══════════════════════════════════════════
   JADWAL HARI INI (Siswa Dashboard)
   ══════════════════════════════════════════ */
function loadJadwalHariIni() {
  const HARI    = ['Minggu','Senin','Selasa','Rabu','Kamis','Jum\'at','Sabtu'];
  const hariIni = HARI[new Date().getDay()];
  const listEl  = document.getElementById('s-jadwal-list');
  const countEl = document.getElementById('s-jadwal-count');

  fetch(`${API_BASE}/mapel.php?action=jadwal_hari&hari=${encodeURIComponent(hariIni)}`)
    .then(r => r.json())
    .then(res => {
      if (res.success && res.data?.length > 0) {
        const total = res.data.length;
        if (countEl) countEl.textContent = `${total} mata pelajaran hari ini · ${hariIni}`;
        if (listEl) {
          listEl.innerHTML = res.data.map(j => `
            <div style="display:flex;align-items:center;gap:10px;padding:7px 0;
                        border-bottom:1px solid var(--gray-100)">
              <div style="width:3px;height:32px;background:var(--primary);border-radius:3px;flex-shrink:0"></div>
              <div style="flex:1">
                <div style="font-size:12px;font-weight:700">${j.nama_mapel || '-'}</div>
                <div style="font-size:11px;color:var(--gray-400)">${j.jam_mulai || ''} – ${j.jam_selesai || ''}</div>
              </div>
              <div style="font-size:10px;color:var(--gray-400)">${j.nama_guru || ''}</div>
            </div>`).join('');
        }
        const siswaId = currentUser?.siswa_id || currentUser?.id;
        const today   = new Date().toISOString().split('T')[0];
        fetch(`${API_BASE}/presensi.php?action=harian_siswa&siswa_id=${siswaId}&tanggal=${today}`)
          .then(r => r.json())
          .then(pres => {
            const notifEl = document.getElementById('s-notif-belum-scan');
            if (notifEl) notifEl.style.display =
              (pres.success && pres.data?.length > 0) ? 'none' : 'block';
          }).catch(() => {});
      } else {
        if (countEl) countEl.textContent = `${hariIni} — tidak ada jadwal`;
        if (listEl) listEl.innerHTML =
          `<div style="text-align:center;padding:10px;color:var(--gray-400);font-size:12px">
            Tidak ada jadwal untuk hari ini
          </div>`;
      }
    })
    .catch(() => {
      if (countEl) countEl.textContent = 'Gagal memuat jadwal';
      if (listEl) listEl.innerHTML =
        `<div style="text-align:center;padding:10px;color:var(--gray-400);font-size:12px">
          Gagal memuat data jadwal
        </div>`;
    });
}

/* ══════════════════════════════════════════
   HELPER — Badge status kehadiran
   ══════════════════════════════════════════ */
function _badgeStatus(status) {
  const MAP = { Hadir:'bgn', Izin:'bgo', Sakit:'bbl', Alpa:'bgr' };
  return MAP[status] || 'bgr';
}
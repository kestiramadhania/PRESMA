/* ══════════════════════════════════════════
   PRESMA — jadwal-guru-mapel.js
   Fungsi: Jadwal Pelajaran, Data Guru,
           Mata Pelajaran, Dashboard Admin
   ══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   GRAFIK MINGGUAN
   ══════════════════════════════════════════ */
function renderWeeklyChart() {
  const data = [
    { hari:'Sen', hadir:28, izin:4, alpa:2 },
    { hari:'Sel', hadir:30, izin:3, alpa:1 },
    { hari:'Rab', hadir:29, izin:5, alpa:2 },
    { hari:'Kam', hadir:31, izin:2, alpa:1 },
    { hari:'Jum', hadir:27, izin:4, alpa:3 },
    { hari:'Sab', hadir:32, izin:2, alpa:0 },
  ];
  const maxV = 36;
  const bars = document.getElementById('chart-bars');
  if (!bars) return;

  bars.innerHTML = data.map(d => `
    <div class="cbar-g">
      <div class="cbar-w">
        <div class="cbar" style="background:var(--green);height:${Math.round(d.hadir/maxV*80)}px"></div>
        <div class="cbar" style="background:var(--warning);height:${Math.round(d.izin/maxV*80)}px"></div>
        <div class="cbar" style="background:var(--danger);height:${Math.round(d.alpa/maxV*80)}px"></div>
      </div>
      <div class="cbar-l">${d.hari}</div>
    </div>`).join('');
}

/* ══════════════════════════════════════════
   JADWAL PELAJARAN
   ══════════════════════════════════════════ */

// Variabel global jadwal
let JADWAL = {};
const COLORS = ['#1a56db','#0d9f6e','#7c3aed','#dc2626','#d97706','#0891b2'];

// Load jadwal dari API
function loadJadwal() {
  const list = document.getElementById('jadwal-list');
  if (!list) return;

  list.innerHTML = '<div style="text-align:center;padding:24px;color:var(--gray-400)">Memuat jadwal...</div>';

  fetch(`api/jadwal.php?action=list&hari=${encodeURIComponent(currentJadwalHari)}&kelas_id=1`)
    .then(res => res.json())
    .then(json => {
      if (!json.success || !Array.isArray(json.data)) {
        list.innerHTML = '<div style="text-align:center;padding:24px;color:var(--gray-400)">Gagal memuat jadwal</div>';
        return;
      }
      
      // ✅ Gabungkan JP yang mapelnya sama & jamnya berurutan
  const grouped = [];
  json.data.forEach(j => {
    const last = grouped[grouped.length - 1];
    if (last && last.nama_mapel === j.nama_mapel && last.jam_selesai === j.jam_mulai) {
      // Perpanjang jam selesai
      last.jam_selesai = j.jam_selesai;
      last.jp_count = (last.jp_count || 1) + 1;
    } else {
      grouped.push({ ...j, jp_count: 1 });
    }
  });

  if (!JADWAL[currentJadwalHari]) JADWAL[currentJadwalHari] = [];
  JADWAL[currentJadwalHari] = grouped.map((j, i) => ({
    mapel:   j.nama_mapel  || '-',
    kode:    j.kode        || '-',
    guru:    j.nama_guru   || '-',
    mulai:   j.jam_mulai   ? j.jam_mulai.substring(0,5)   : '00:00',
    selesai: j.jam_selesai ? j.jam_selesai.substring(0,5) : '00:00',
    jp:      j.jp_count    || 1,
    warna:   COLORS[i % COLORS.length],
  }));

      renderJadwal(currentJadwalHari);
    })
    .catch(err => {
      console.error('Error loadJadwal:', err);
      list.innerHTML = `<div style="text-align:center;padding:24px;color:red">Error: ${err.message}</div>`;
    });
}

function showJadwal(hari, btn) {
  currentJadwalHari = hari;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  // Reset cache hari ini supaya selalu fresh dari API
  if (JADWAL[hari]) delete JADWAL[hari];
  loadJadwal();
}

function renderJadwal(hari) {
  const list  = document.getElementById('jadwal-list');
  const title = document.getElementById('jadwal-title');
  if (!list) return;

  if (title) title.textContent = `${hari.charAt(0).toUpperCase() + hari.slice(1)} — X Farmasi A`;

  const items = JADWAL[hari] || [];
  if (!items.length) {
    list.innerHTML = '<div style="text-align:center;padding:24px;color:var(--gray-400)">Tidak ada jadwal</div>';
    return;
  }

  const now    = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  list.innerHTML = items.map(j => {
    const [mH, mM] = j.mulai.split(':').map(Number);
    const [sH, sM] = j.selesai.split(':').map(Number);
    const mulaiMin   = mH * 60 + mM;
    const selesaiMin = sH * 60 + sM;
    const dur        = selesaiMin - mulaiMin;
    const isBerlangsung = nowMin >= mulaiMin && nowMin < selesaiMin;
    const isSelesai     = nowMin >= selesaiMin;

    const cardStyle = isBerlangsung
      ? 'border:2px solid #0d9f6e;background:linear-gradient(135deg,#f0fdf9,#ecfdf5);'
      : isSelesai
        ? 'border:1.5px solid var(--gray-200);background:var(--gray-50);opacity:.75;'
        : 'border:1.5px solid var(--gray-100);background:#fff;';

    const badge = isBerlangsung
      ? `<span style="background:#059669;color:#fff;font-size:9px;font-weight:700;padding:3px 8px;border-radius:20px">● Berlangsung</span>`
      : isSelesai
        ? `<span style="background:var(--gray-200);color:var(--gray-500);font-size:9px;font-weight:700;padding:3px 8px;border-radius:20px">Selesai</span>`
        : '';

    const onClickBtn = isSelesai
      ? `showNotif('⚠️ Sesi sudah selesai')`
      : `bukaQRDariJadwal('${j.kode}','${hari}','${j.mulai}-${j.selesai}')`;

    return `
      <div class="ji" style="${cardStyle}transition:.2s"
           onclick="bukaQRDariJadwal('${j.kode}','${hari}','${j.mulai}-${j.selesai}')">
        <div class="jt" style="background:${j.warna}"></div>
        <div style="min-width:72px">
          <div class="jtime">${j.mulai}–${j.selesai}</div>
          <div class="jdur">⏱ ${dur} mnt</div>
        </div>
        <div style="flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px">
            <span class="jname">${j.mapel}</span>${badge}
          </div>
          <div class="jguru">
            <div class="jgav" style="background:${j.warna}">${j.guru.charAt(0)}</div>
            <span class="jgname">${j.guru}</span>
          </div>
        </div>
        <button class="btn bsm" onclick="event.stopPropagation();${onClickBtn}">
          ${isSelesai ? 'Selesai' : 'Buka'}
        </button>
      </div>`;
  }).join('');
}

function tambahJadwal() {
  const hariRaw   = document.getElementById('add-jadwal-hari')?.value || 'Senin';
  const hari      = hariRaw.toLowerCase().replace("'","").replace('jum','jumat');
  const mapelNama = document.getElementById('add-jadwal-mapel')?.value || '';
  const mulai     = document.getElementById('add-jadwal-mulai')?.value  || '07:00';
  const selesai   = document.getElementById('add-jadwal-selesai')?.value || '08:30';
  const mapelData = dataMapel.find(m => m.nama === mapelNama) || { kode:'XX', guru:'—' };

  if (JADWAL[hari]) {
    JADWAL[hari].push({
      mapel:   mapelNama,
      kode:    mapelData.kode,
      guru:    mapelData.guru,
      warna:   COLORS[JADWAL[hari].length % COLORS.length],
      mulai,
      selesai,
    });
  }

  renderJadwal(currentJadwalHari);
  closeMov(null, 'modal-jadwal');
  showNotif('✅ Jadwal ditambahkan!');
}

/* ══════════════════════════════════════════
   DATA GURU — FETCH DARI API
   ══════════════════════════════════════════ */

// Variabel global untuk menyimpan data guru
let dataGuru = [];

// Load data guru dari API saat halaman dibuka
function loadGuru() {
  const tbody = document.getElementById('guru-tbody');
  if (!tbody) return;

  // Tampilkan loading
  tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--gray-400)">Memuat data...</td></tr>`;

  fetch('api/guru.php')
    .then(res => res.json())
    .then(json => {
      if (json.success && Array.isArray(json.data)) {
        dataGuru = json.data;
        renderGuru();
      } else {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--gray-400)">Gagal memuat data guru</td></tr>`;
      }
    })
    .catch(err => {
      console.error('Error loadGuru:', err);
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:red">Error: ${err.message}</td></tr>`;
    });
}

function renderGuru() {
  const tbody = document.getElementById('guru-tbody');
  if (!tbody) return;

  if (!dataGuru.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--gray-400)">Belum ada data guru</td></tr>`;
    return;
  }

  tbody.innerHTML = dataGuru.map((g, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${g.nama}</strong></td>
      <td style="font-size:11px;color:var(--gray-500)">${g.nip || '-'}</td>
      <td><span class="badge ${g.jabatan === 'Wali Kelas' ? 'bbl' : 'bgo'}">${g.jabatan}</span></td>
      <td>
        <button class="btn bo bxs" onclick="editGuru(${g.id},'${g.nama.replace(/'/g,"\\'")}','${g.nip||''}','${g.email||''}','${g.jabatan}')">✏️</button>
        <button class="btn bo bxs" onclick="hapusGuru(${g.id},'${g.nama.replace(/'/g,"\\'")}')">🗑️</button>
      </td>
    </tr>`).join('');
}

function tambahGuru() {
  const nama    = document.getElementById('add-guru-nama')?.value.trim()  || '';
  const nip     = document.getElementById('add-guru-nip')?.value.trim()   || '';
  const email   = document.getElementById('add-guru-email')?.value.trim() || '';
  const jabatan = document.getElementById('add-guru-jabatan')?.value      || 'Guru Mapel';
  const kelas   = document.getElementById('add-guru-kelas')?.value        || '-';

  if (!nama) { showNotif('⚠️ Nama wajib diisi!'); return; }

  fetch('api/guru.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama, nip, email, jabatan, kelas })
  })
  .then(res => res.json())
  .then(json => {
    if (json.success) {
      showNotif('✅ Guru berhasil ditambahkan!');
      closeMov(null, 'm-guru');
      // Reset form
      ['add-guru-nama','add-guru-nip','add-guru-email'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      loadGuru(); // Reload data dari API
    } else {
      showNotif('❌ ' + (json.message || 'Gagal menambahkan guru'));
    }
  })
  .catch(err => {
    console.error('Error tambahGuru:', err);
    showNotif('❌ Error: ' + err.message);
  });
}

function editGuru(id, nama, nip, email, jabatan) {
  // Isi form edit jika ada
  const elNama    = document.getElementById('edit-guru-nama');
  const elNip     = document.getElementById('edit-guru-nip');
  const elEmail   = document.getElementById('edit-guru-email');
  const elJabatan = document.getElementById('edit-guru-jabatan');
  const elId      = document.getElementById('edit-guru-id');

  if (elNama)    elNama.value    = nama;
  if (elNip)     elNip.value     = nip;
  if (elEmail)   elEmail.value   = email;
  if (elJabatan) elJabatan.value = jabatan;
  if (elId)      elId.value      = id;

  // Buka modal edit jika ada
  const modal = document.getElementById('m-guru-edit');
  if (modal) modal.classList.add('open');
}

function simpanEditGuru() {
  const id      = document.getElementById('edit-guru-id')?.value;
  const nama    = document.getElementById('edit-guru-nama')?.value.trim()  || '';
  const nip     = document.getElementById('edit-guru-nip')?.value.trim()   || '';
  const email   = document.getElementById('edit-guru-email')?.value.trim() || '';
  const jabatan = document.getElementById('edit-guru-jabatan')?.value      || 'Guru Mapel';
  const kelas   = document.getElementById('edit-guru-kelas')?.value        || '-';

  if (!nama || !id) { showNotif('⚠️ Data tidak lengkap!'); return; }

  fetch(`api/guru.php?id=${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama, nip, email, jabatan, kelas })
  })
  .then(res => res.json())
  .then(json => {
    if (json.success) {
      showNotif('✅ Data guru diperbarui!');
      closeMov(null, 'm-guru-edit');
      loadGuru();
    } else {
      showNotif('❌ ' + (json.message || 'Gagal update'));
    }
  })
  .catch(err => showNotif('❌ Error: ' + err.message));
}

function hapusGuru(id, nama) {
  if (!confirm(`Hapus guru "${nama}"?`)) return;

  fetch(`api/guru.php?id=${id}`, { method: 'DELETE' })
    .then(res => res.json())
    .then(json => {
      if (json.success) {
        showNotif('🗑️ Guru dihapus!');
        loadGuru();
      } else {
        showNotif('❌ ' + (json.message || 'Gagal menghapus'));
      }
    })
    .catch(err => showNotif('❌ Error: ' + err.message));
}

/* ══════════════════════════════════════════
   MATA PELAJARAN — FETCH DARI API
   ══════════════════════════════════════════ */

// Variabel global untuk menyimpan data mapel
let dataMapel = [];

// Load data mapel dari API
function loadMapel() {
  const tbody = document.getElementById('mapel-tbody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--gray-400)">Memuat data...</td></tr>`;

  fetch('api/mapel.php')
    .then(res => res.json())
    .then(json => {
      if (json.success && Array.isArray(json.data)) {
        dataMapel = json.data;
        renderMapel();
      } else {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--gray-400)">Gagal memuat data mapel</td></tr>`;
      }
    })
    .catch(err => {
      console.error('Error loadMapel:', err);
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:red">Error: ${err.message}</td></tr>`;
    });
}

// Load mapel ke dropdown rekap kehadiran
function loadMapelRekap() {
  const select = document.getElementById('rekap-mapel');
  if (!select) return;

  fetch('api/mapel.php')
    .then(res => res.json())
    .then(json => {
      if (!json.success || !Array.isArray(json.data)) return;
      select.innerHTML = '<option value="">Semua Mapel</option>';
      json.data.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.id;        // pakai id bukan kode
        opt.textContent = m.nama;
        select.appendChild(opt);
      });
    })
    .catch(err => console.error('Error loadMapelRekap:', err));
}

function renderMapel() {
  const tbody = document.getElementById('mapel-tbody');
  if (!tbody) return;

  if (!dataMapel.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--gray-400)">Belum ada mata pelajaran</td></tr>`;
    return;
  }

  tbody.innerHTML = dataMapel.map((m, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${m.nama}</strong></td>
      <td><code style="font-size:11px;background:var(--primary-light);padding:2px 7px;
                border-radius:4px;color:var(--primary);font-weight:700">${m.kode}</code></td>
      <td>${m.guru || '-'}</td>
      <td><span class="badge bbl">${m.sks || '-'} SKS</span></td>
      <td><button class="btn bo bxs" onclick="hapusMapel(${m.id},'${m.nama.replace(/'/g,"\\'")}')">🗑️</button></td>
    </tr>`).join('');
}

function tambahMapel() {
  const nama = document.getElementById('add-mapel-nama')?.value.trim() || '';
  const kode = (document.getElementById('add-mapel-kode')?.value.trim() || '').toUpperCase();
  const guru = document.getElementById('add-mapel-guru')?.value || '';
  const sks  = parseInt(document.getElementById('add-mapel-sks')?.value || 2);

  if (!nama || !kode) { showNotif('⚠️ Nama dan kode wajib!'); return; }

  fetch('api/mapel.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama, kode, guru, sks })
  })
  .then(res => res.json())
  .then(json => {
    if (json.success) {
      showNotif('✅ Mapel berhasil ditambahkan!');
      closeMov(null, 'm-mapel');
      ['add-mapel-nama','add-mapel-kode'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      loadMapel();
    } else {
      showNotif('❌ ' + (json.message || 'Gagal menambahkan mapel'));
    }
  })
  .catch(err => showNotif('❌ Error: ' + err.message));
}

function hapusMapel(id, nama) {
  if (!confirm(`Hapus mapel "${nama}"?`)) return;

  fetch(`api/mapel.php?id=${id}`, { method: 'DELETE' })
    .then(res => res.json())
    .then(json => {
      if (json.success) {
        showNotif('🗑️ Mapel dihapus!');
        loadMapel();
      } else {
        showNotif('❌ ' + (json.message || 'Gagal menghapus'));
      }
    })
    .catch(err => showNotif('❌ Error: ' + err.message));
}

/* ══════════════════════════════════════════
   INIT — Jalankan saat halaman load
   ══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function () {
  // Load data guru jika tabel guru ada di halaman
  if (document.getElementById('guru-tbody')) {
    loadGuru();
  }

  // Load data mapel jika tabel mapel ada di halaman
  if (document.getElementById('mapel-tbody')) {
    loadMapel();
  }

  // Render chart jika ada
  if (document.getElementById('chart-bars')) {
    renderWeeklyChart();
  }
  if (document.getElementById('rekap-mapel')) {
    loadMapelRekap();
  }

});
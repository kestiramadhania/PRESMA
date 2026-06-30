/* ══════════════════════════════════════════
   PRESMA — rekap-laporan.js
   Fungsi: Rekap Kehadiran & Laporan
   ══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   LOAD MAPEL KE DROPDOWN REKAP KEHADIRAN
   ══════════════════════════════════════════ */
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
        opt.value       = m.id;
        opt.textContent = m.nama;
        select.appendChild(opt);
      });
    })
    .catch(err => console.error('Error loadMapelRekap:', err));
}
   
/* ══════════════════════════════════════════
   REKAP KEHADIRAN (Admin/Guru)
   ══════════════════════════════════════════ */
function tampilkanRekap() {
  const kelas  = document.getElementById('rekap-kelas')?.value || '';
  const mapel  = document.getElementById('rekap-mapel')?.value || '';
  const bulan  = document.getElementById('rekap-bulan')?.value || '';

  if (!bulan) { showNotif('⚠️ Pilih bulan terlebih dahulu!'); return; }

  const kelasId  = kelas.includes('XI') ? 2 : 1;
  const mapelId = mapel ? parseInt(mapel) : 0;

  showNotif('⏳ Memuat rekap...');

  let url = `${API_BASE}/presensi.php?action=rekap&kelas_id=${kelasId}&bulan=${bulan}`;
  if (mapelId) url += `&mapel_id=${mapelId}`;

  fetch(url)
    .then(r => r.json())
    .then(res => {
      const data = res.success && Array.isArray(res.data) ? res.data : [];

      /* Tampilkan panel hasil */
      const rekapEmpty = document.getElementById('rekap-empty');
      const rekapHasil = document.getElementById('rekap-hasil');
      if (rekapEmpty) rekapEmpty.style.display = 'none';
      if (rekapHasil) rekapHasil.style.display = 'block';

      showNotif(`✅ Rekap dimuat — ${data.length} siswa`);

      const tblLbl = document.getElementById('rekap-tabel-label');
      if (tblLbl) tblLbl.textContent = `${kelas} · ${bulan} · ${data.length} siswa`;

      const tbody = document.getElementById('rekap-tbody');
      if (!tbody) return;

      if (!data.length) {
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:32px;color:var(--gray-400)">
          Belum ada data presensi</td></tr>`;
        return;
      }

      tbody.innerHTML = data.map((s, i) => {
        const h   = parseInt(s.hadir) || 0;
        const iz  = parseInt(s.izin)  || 0;
        const sk  = parseInt(s.sakit) || 0;
        const al  = parseInt(s.alpa)  || 0;
        const tot = h + iz + sk + al;
        const pct = tot ? Math.round(h / tot * 100) : 0;

        const status = pct >= 90 ? 'Baik' : pct >= 75 ? 'Cukup' : 'Kurang';
        const sCls   = pct >= 90 ? 'bgn'  : pct >= 75 ? 'bgo'   : 'bgr';
        const barClr = pct >= 90 ? 'var(--green)' : pct >= 75 ? 'var(--warning)' : 'var(--danger)';

        const bar = `
          <div style="background:var(--gray-100);border-radius:99px;height:6px;width:70px;overflow:hidden">
            <div style="width:${pct}%;height:100%;background:${barClr};border-radius:99px"></div>
          </div>`;

        return `
          <tr>
            <td>${i + 1}</td>
            <td><strong>${s.nama || '-'}</strong></td>
            <td style="font-size:11px;color:var(--gray-500)">${s.nis || '-'}</td>
            <td style="color:var(--green);font-weight:700">${h}</td>
            <td>${iz}</td>
            <td>${sk}</td>
            <td style="color:var(--danger)">${al}</td>
            <td><strong>${pct}%</strong></td>
            <td>${bar}</td>
            <td><span class="badge ${sCls}">${status}</span></td>
          </tr>`;
      }).join('');
    })
    .catch(() => showNotif('❌ Gagal memuat rekap'));
}

function exportRekap() {
  /* 1. Ambil nilai filter yang sedang aktif */
  const kelas = document.getElementById('rekap-kelas')?.value || '';
  const mapel = document.getElementById('rekap-mapel')?.value || '';
  const bulan = document.getElementById('rekap-bulan')?.value || '';

  /* 2. Validasi — bulan wajib dipilih sebelum export */
  if (!bulan) {
    showNotif('⚠️ Pilih bulan terlebih dahulu sebelum export!');
    return;
  }

  /* 3. Tentukan kelas_id & mapel_id (sama seperti tampilkanRekap) */
  const kelasId  = kelas.includes('XI') ? 2 : 1;
  const mapelId = mapel ? parseInt(mapel) : 0;

  /* 4. Bangun URL download ke API PHP */
  let url = `${API_BASE}/presensi.php?action=export_excel`
          + `&kelas_id=${kelasId}`
          + `&bulan=${encodeURIComponent(bulan)}`;
  if (mapelId) url += `&mapel_id=${mapelId}`;

  showNotif('⏳ Menyiapkan file Excel...');

  /* 5. Fetch dengan responseType blob agar bisa di-download */
  fetch(url)
    .then(res => {
      /* Cek apakah server mengembalikan file (bukan JSON error) */
      const contentType = res.headers.get('Content-Type') || '';
      if (!res.ok || contentType.includes('application/json')) {
        /* Server mengembalikan JSON error — baca pesannya */
        return res.json().then(err => {
          throw new Error(err.message || 'Gagal mengunduh file');
        });
      }
      return res.blob();
    })
    .then(blob => {
      /* 6. Buat link download sementara lalu klik otomatis */
      const namaFile = `Rekap_Presensi_${kelas || 'Semua'}_${bulan}.xlsx`
                        .replace(/\s+/g, '_');

      const objUrl = URL.createObjectURL(blob);
      const a      = document.createElement('a');
      a.href        = objUrl;
      a.download    = namaFile;
      a.style.display = 'none';

      document.body.appendChild(a);
      a.click();                        // ← trigger download
      document.body.removeChild(a);
      URL.revokeObjectURL(objUrl);      // ← bebaskan memori

      showNotif(`✅ Export Excel berhasil! File: ${namaFile}`);
    })
    .catch(err => {
      console.error('exportRekap error:', err);
      showNotif(`❌ Gagal export: ${err.message || 'Terjadi kesalahan'}`);
    });
}

function filterRekap(q) {
  document.querySelectorAll('#rekap-tbody tr').forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
  });
}

/* ══════════════════════════════════════════
   LAPORAN (Harian / Mingguan / Bulanan)
   ══════════════════════════════════════════ */
function bukaLaporan(tipe) {
  const LAPORAN_TITLES = {
    harian:   '📅 Laporan Harian',
    mingguan: '📊 Laporan Mingguan',
    bulanan:  '📈 Laporan Bulanan',
  };

  const titleEl = document.getElementById('laporan-detail-title');
  const subEl   = document.getElementById('laporan-detail-sub');
  if (titleEl) titleEl.textContent = LAPORAN_TITLES[tipe] || 'Laporan';
  if (subEl)   subEl.textContent   = 'X Farmasi A';

  const thead = document.getElementById('laporan-detail-thead');
  const tbody = document.getElementById('laporan-detail-tbody');
  if (thead) thead.innerHTML = '';

  // Tanggal hari ini sebagai default
  const today = new Date().toISOString().split('T')[0];

  // Tampilkan form filter di dalam modal
  if (tbody) tbody.innerHTML = `
    <tr>
      <td colspan="8" style="padding:16px 0">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;
          background:var(--gray-50);border-radius:10px;padding:14px 16px;
          border:1.5px solid var(--gray-200)">

          <div style="display:flex;flex-direction:column;gap:5px">
            <label style="font-size:11px;font-weight:700;color:var(--gray-500);
              text-transform:uppercase;letter-spacing:.4px">Tanggal</label>
            <input type="date" id="lap-tanggal" value="${today}"
              style="border:1.5px solid var(--gray-200);border-radius:8px;
                padding:8px 11px;font-family:'DM Sans',sans-serif;font-size:13px;
                outline:none;color:var(--gray-800);background:#fff;cursor:pointer">
          </div>

          <div style="display:flex;flex-direction:column;gap:5px">
            <label style="font-size:11px;font-weight:700;color:var(--gray-500);
              text-transform:uppercase;letter-spacing:.4px">Mata Pelajaran</label>
            <select id="lap-mapel"
              style="border:1.5px solid var(--gray-200);border-radius:8px;
                padding:8px 11px;font-family:'DM Sans',sans-serif;font-size:13px;
                outline:none;color:var(--gray-800);background:#fff;min-width:180px">
              <option value="">Semua Mapel</option>
            </select>
          </div>

          <button onclick="muatDataLaporan('${tipe}')"
            style="background:var(--primary);color:#fff;border:none;border-radius:8px;
              padding:9px 18px;font-family:'DM Sans',sans-serif;font-size:13px;
              font-weight:700;cursor:pointer;white-space:nowrap">
            🔍 Tampilkan
          </button>
        </div>
      </td>
    </tr>
    <tr><td colspan="8" id="lap-hasil-row" style="padding:0"></td></tr>`;

  // Isi dropdown mapel dari dataMapel global
  // Isi dropdown mapel dari API
const selMapel = document.getElementById('lap-mapel');
if (selMapel) {
  fetch('api/mapel.php')
    .then(res => res.json())
    .then(json => {
      if (!json.success || !Array.isArray(json.data)) return;
      selMapel.innerHTML = '<option value="">Semua Mapel</option>';
      json.data.forEach(m => {
        const opt = document.createElement('option');
        opt.value       = m.id;
        opt.textContent = m.nama;
        selMapel.appendChild(opt);
      });
    })
    .catch(err => console.error('Error load mapel laporan:', err));
}

  showModal('m-laporan-detail');
}

function muatDataLaporan(tipe) {
  const tanggal = document.getElementById('lap-tanggal')?.value || '';
  const mapelId = document.getElementById('lap-mapel')?.value  || '';

  if (!tanggal) { showNotif('⚠️ Pilih tanggal terlebih dahulu!'); return; }

  const hasilRow = document.getElementById('lap-hasil-row');
  if (hasilRow) hasilRow.innerHTML = `
    <div style="text-align:center;padding:24px;color:var(--gray-400)">⏳ Memuat data...</div>`;

  let url = `${API_BASE}/presensi.php?action=laporan_harian&tanggal=${tanggal}&kelas_id=1`;
  if (mapelId) url += `&mapel_id=${mapelId}`;

  fetch(url)
    .then(r => r.json())
    .then(res => {
      const data = res.success && Array.isArray(res.data) ? res.data : [];

      if (!data.length) {
        if (hasilRow) hasilRow.innerHTML = `
          <div style="text-align:center;padding:32px;color:var(--gray-400)">
            📭 Belum ada data presensi untuk tanggal ini
          </div>`;
        return;
      }

      // Kelompokkan per mapel
      const perMapel = {};
      data.forEach(s => {
        const key = s.mapel || s.nama_mapel || s.mata_pelajaran || 'Umum';
        if (!perMapel[key]) perMapel[key] = [];
        perMapel[key].push(s);
      });

      let html = `<table style="width:100%;border-collapse:collapse;margin-top:8px">`;

      Object.keys(perMapel).forEach(mapel => {
        html += `
          <tr>
            <td colspan="8" style="background:linear-gradient(135deg,#0c1a36,#1a3a6e);
              color:#fff;font-weight:700;font-size:13px;padding:10px 14px;
              border-radius:8px 8px 0 0;border:none">
              📚 ${mapel}
            </td>
          </tr>
          <tr style="background:var(--gray-50)">
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200)">No</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:left">Nama Siswa</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:center">Sesi/Jam</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:center">Hadir</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:center">Izin</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:center">Sakit</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:center">Alpa</th>
            <th style="padding:8px 10px;font-size:11px;color:var(--gray-500);
              border-bottom:1px solid var(--gray-200);text-align:center">%</th>
          </tr>`;

        perMapel[mapel].forEach((s, i) => {
          const h   = parseInt(s.hadir)  || 0;
          const iz  = parseInt(s.izin)   || 0;
          const sk  = parseInt(s.sakit)  || 0;
          const al  = parseInt(s.alpa)   || 0;
          const tot = h + iz + sk + al;
          const pct = tot ? Math.round(h / tot * 100) : 0;
          const barClr = pct >= 90 ? 'var(--green)' : pct >= 75 ? 'var(--warning)' : 'var(--danger)';
          const sesi = s.sesi || s.jam || s.waktu || '-';

          html += `
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px 10px;font-size:12px">${i + 1}</td>
              <td style="padding:8px 10px;font-size:12px;font-weight:600">${s.nama || '-'}</td>
              <td style="padding:8px 10px;font-size:12px;text-align:center;
                color:var(--gray-500)">${sesi}</td>
              <td style="padding:8px 10px;color:var(--green);font-weight:700;
                text-align:center">${h > 0 ? '✅' : '0'}</td>
              <td style="padding:8px 10px;text-align:center">${iz}</td>
              <td style="padding:8px 10px;text-align:center">${sk}</td>
              <td style="padding:8px 10px;color:var(--danger);text-align:center">${al}</td>
              <td style="padding:8px 10px;text-align:center">
                <div style="display:flex;flex-direction:column;align-items:center;gap:3px">
                  <strong>${pct}%</strong>
                  <div style="background:var(--gray-100);border-radius:99px;
                    height:5px;width:50px;overflow:hidden">
                    <div style="width:${pct}%;height:100%;
                      background:${barClr};border-radius:99px"></div>
                  </div>
                </div>
              </td>
            </tr>`;
        });

        html += `<tr><td colspan="8" style="height:14px;border:none"></td></tr>`;
      });

      html += `</table>`;
      if (hasilRow) hasilRow.innerHTML = html;
    })
    .catch(() => {
      if (hasilRow) hasilRow.innerHTML = `
        <div style="text-align:center;padding:32px;color:var(--danger)">
          ❌ Gagal memuat data laporan
        </div>`;
    });
}

/* ══════════════════════════════════════════
   RIWAYAT PRESENSI SISWA
   ══════════════════════════════════════════ */
function loadSiswaRekap() {
  const bulan = document.getElementById('s-rekap-bulan')?.value || '';
  if (!bulan) { showNotif('⚠️ Pilih bulan terlebih dahulu!'); return; }

  const siswaId = currentUser?.siswa?.id || currentUser?.id || 0;
  const nis     = currentUser?.siswa?.nis || currentUser?.username || '';

  showNotif('⏳ Memuat riwayat presensi...');

  fetch(`${API_BASE}/presensi.php?action=riwayat_siswa&siswa_id=${siswaId}&nis=${nis}&bulan=${bulan}`)
    .then(r => r.json())
    .then(res => {
      const data = res.success && Array.isArray(res.data) ? res.data : [];

      // Tampilkan hasil, sembunyikan empty state
      const emptyEl = document.getElementById('s-rekap-empty');
      const hasilEl = document.getElementById('s-rekap-hasil');
      if (emptyEl) emptyEl.style.display = 'none';
      if (hasilEl) hasilEl.style.display = 'block';

      // Update label
      const labelEl = document.getElementById('s-rekap-label');
      if (labelEl) {
        const [tahun, bln] = bulan.split('-');
        const namaBulan = ['','Januari','Februari','Maret','April','Mei','Juni',
                           'Juli','Agustus','September','Oktober','November','Desember'];
        labelEl.textContent = `${namaBulan[parseInt(bln)]} ${tahun} · ${data.length} catatan`;
      }

      // Isi tabel
      const tbody = document.getElementById('s-rekap-tbody');
      if (!tbody) return;

      if (!data.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align:center;padding:32px;color:var(--gray-400)">
              📭 Tidak ada data presensi pada bulan ini
            </td>
          </tr>`;
        showNotif('ℹ️ Tidak ada data presensi bulan ini');
        return;
      }

      tbody.innerHTML = data.map(item => {
        const st = item.status || '-';
        const statusClass = st === 'Hadir'  ? 'bgn' :
                            st === 'Izin'   ? 'bgo' :
                            st === 'Sakit'  ? 'bbl' : 'bgr';
        const waktu = item.waktu_scan || item.created_at || '-';
        const mapel = item.mapel || item.nama_mapel || item.mata_pelajaran || '-';

        return `
          <tr>
            <td style="font-size:12px">${item.tanggal || '-'}</td>
            <td style="font-weight:600">${mapel}</td>
            <td><span class="badge ${statusClass}">${st}</span></td>
            <td style="font-size:12px;color:var(--gray-500)">${waktu}</td>
          </tr>`;
      }).join('');

      showNotif(`✅ ${data.length} catatan ditemukan`);
    })
    .catch(err => {
      console.error('Error loadSiswaRekap:', err);
      showNotif('❌ Gagal memuat riwayat presensi');
    });
}
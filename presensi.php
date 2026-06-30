<?php
// ════════════════════════════════════════════
//  PRESMA — API Presensi
//  api/presensi.php
// ════════════════════════════════════════════
require_once __DIR__ . '/config.php';

// ✅ TIDAK PERLU require vendor/autoload.php lagi
// ✅ TIDAK PERLU use PhpOffice\...

$method  = $_SERVER['REQUEST_METHOD'];
$db      = getDB();

// ── GET ──────────────────────────────────────
if ($method === 'GET') {
    $action  = $_GET['action']   ?? 'list';
    $kelasId = intval($_GET['kelas_id'] ?? 1);
    $bulan   = $_GET['bulan']    ?? date('Y-m');
    $mapelId = intval($_GET['mapel_id'] ?? 0);
    $tanggal = $_GET['tanggal']  ?? date('Y-m-d');

    // ── REKAP ────────────────────────────────
    if ($action === 'rekap') {
        $sql = "SELECT
                    s.id, s.nama, s.nis,

                    -- ✅ DISTINCT DATE: hitung jumlah HARI hadir, bukan jumlah scan
                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Hadir'
                        THEN DATE(p.waktu_scan) END) AS hadir,

                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Izin'
                        THEN DATE(p.waktu_scan) END) AS izin,

                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Sakit'
                        THEN DATE(p.waktu_scan) END) AS sakit,

                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Alpa'
                        THEN DATE(p.waktu_scan) END) AS alpa

                FROM siswa s
                LEFT JOIN presensi p
                    ON p.siswa_id = s.id
                    AND DATE_FORMAT(p.waktu_scan, '%Y-%m') = ?
                    " . ($mapelId ? "AND p.mapel_id = ?" : "") . "
                WHERE s.kelas_id = ?
                GROUP BY s.id, s.nama, s.nis
                ORDER BY s.nama";

        $stmt = $db->prepare($sql);
        $mapelId
            ? $stmt->execute([$bulan, $mapelId, $kelasId])
            : $stmt->execute([$bulan, $kelasId]);

        jsonOk($stmt->fetchAll());

    // ══════════════════════════════════════════
    // ✅ EXPORT EXCEL — Pakai HTML Table
    //    Tidak perlu Composer / PhpSpreadsheet
    //    Dibuka Excel langsung rapi per kolom
    // ══════════════════════════════════════════
    } elseif ($action === 'export_excel') {

        // 1. Query rekap
        $sql = "SELECT
                    s.nama, s.nis,

                    -- ✅ DISTINCT DATE: hitung jumlah HARI, bukan jumlah scan
                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Hadir'
                        THEN DATE(p.waktu_scan) END) AS hadir,

                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Izin'
                        THEN DATE(p.waktu_scan) END) AS izin,

                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Sakit'
                        THEN DATE(p.waktu_scan) END) AS sakit,

                    COUNT(DISTINCT CASE
                        WHEN p.status = 'Alpa'
                        THEN DATE(p.waktu_scan) END) AS alpa,

                    -- Total = jumlah HARI masuk sekolah di bulan ini
                    COUNT(DISTINCT DATE(p.waktu_scan)) AS total

                FROM siswa s
                LEFT JOIN presensi p
                    ON p.siswa_id = s.id
                    AND DATE_FORMAT(p.waktu_scan, '%Y-%m') = ?
                    " . ($mapelId ? "AND p.mapel_id = ?" : "") . "
                WHERE s.kelas_id = ?
                GROUP BY s.id, s.nama, s.nis
                ORDER BY s.nama";

        $params = $mapelId
                    ? [$bulan, $mapelId, $kelasId]
                    : [$bulan, $kelasId];

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // 2. Format nama bulan
        [$thn, $bln] = explode('-', $bulan);
        $namaBulan   = ['','Januari','Februari','Maret','April','Mei','Juni',
                        'Juli','Agustus','September','Oktober','November','Desember'];
        $labelBulan  = ($namaBulan[(int)$bln] ?? $bln) . ' ' . $thn;
        $namaFile    = 'Rekap_Presensi_X_Farmasi_A_' . $bulan . '.xls';

        // 3. Bersihkan output buffer
        while (ob_get_level()) ob_end_clean();

        // 4. Set header — pakai .xls agar Excel langsung buka
        header('Content-Type: application/vnd.ms-excel; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $namaFile . '"');
        header('Cache-Control: max-age=0');
        header('Pragma: no-cache');
        header('Expires: 0');

        // 5. Output HTML Table (Excel bisa baca format ini)
        echo '
        <html xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:x="urn:schemas-microsoft-com:office:excel"
              xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="UTF-8">
          <!--[if gte mso 9]>
          <xml>
            <x:ExcelWorkbook>
              <x:ExcelWorksheets>
                <x:ExcelWorksheet>
                  <x:Name>Rekap Presensi</x:Name>
                </x:ExcelWorksheet>
              </x:ExcelWorksheets>
            </x:ExcelWorkbook>
          </xml>
          <![endif]-->
          <style>
            body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
            table { border-collapse: collapse; width: 100%; }
            .judul {
              background-color: #2E7D32;
              color: white;
              font-size: 13pt;
              font-weight: bold;
              text-align: center;
              padding: 10px;
            }
            .header {
              background-color: #1565C0;
              color: white;
              font-weight: bold;
              text-align: center;
              padding: 8px;
              border: 1px solid #BBBBBB;
            }
            .row-ganjil {
              background-color: #FAFAFA;
            }
            .row-genap {
              background-color: #E3F2FD;
            }
            td {
              padding: 7px 10px;
              border: 1px solid #DDDDDD;
            }
            .center { text-align: center; }
            .status-baik   { color: #2E7D32; font-weight: bold; text-align: center; }
            .status-cukup  { color: #E65100; font-weight: bold; text-align: center; }
            .status-kurang { color: #C62828; font-weight: bold; text-align: center; }
          </style>
        </head>
        <body>
          <table>
            <tr>
              <td colspan="10" class="judul">
                REKAP PRESENSI KELAS X FARMASI A &mdash; ' . strtoupper($labelBulan) . '
              </td>
            </tr>
            <tr>
              <td class="header" width="40">No</td>
              <td class="header" width="200">Nama Siswa</td>
              <td class="header" width="100">NIS</td>
              <td class="header" width="60">Hadir</td>
              <td class="header" width="60">Izin</td>
              <td class="header" width="60">Sakit</td>
              <td class="header" width="60">Alpa</td>
              <td class="header" width="60">Total</td>
              <td class="header" width="80">% Hadir</td>
              <td class="header" width="80">Status</td>
            </tr>';

        foreach ($rows as $i => $r) {
            $h      = intval($r['hadir']);
            $iz     = intval($r['izin']);
            $sk     = intval($r['sakit']);
            $al     = intval($r['alpa']);
            $tot    = intval($r['total']);
            $pct    = $tot ? round($h / $tot * 100) : 0;

            $status   = $pct >= 90 ? 'Baik'   : ($pct >= 75 ? 'Cukup' : 'Kurang');
            $stClass  = $pct >= 90 ? 'status-baik'
                      : ($pct >= 75 ? 'status-cukup' : 'status-kurang');
            $rowClass = ($i % 2 === 0) ? 'row-ganjil' : 'row-genap';

            echo "
            <tr class='{$rowClass}'>
              <td class='center'>" . ($i + 1) . "</td>
              <td>" . htmlspecialchars($r['nama']) . "</td>
              <td class='center'>" . htmlspecialchars($r['nis']) . "</td>
              <td class='center'>{$h}</td>
              <td class='center'>{$iz}</td>
              <td class='center'>{$sk}</td>
              <td class='center'>{$al}</td>
              <td class='center'>{$tot}</td>
              <td class='center'>{$pct}%</td>
              <td class='{$stClass}'>{$status}</td>
            </tr>";
        }

        echo '
          </table>
        </body>
        </html>';

        exit; // ← WAJIB

    // ── REKAP SISWA ──────────────────────────
    } elseif ($action === 'rekap_siswa') {
        $siswaId = intval($_GET['siswa_id'] ?? 0);
        if (!$siswaId) jsonError('siswa_id wajib diisi!');

        $stmt = $db->prepare(
            "SELECT
                COUNT(CASE WHEN status = 'Hadir' THEN 1 END) AS hadir,
                COUNT(CASE WHEN status = 'Izin'  THEN 1 END) AS izin,
                COUNT(CASE WHEN status = 'Sakit' THEN 1 END) AS sakit,
                COUNT(CASE WHEN status = 'Alpa'  THEN 1 END) AS alpa
             FROM presensi
             WHERE siswa_id = ?
               AND DATE_FORMAT(waktu_scan, '%Y-%m') = ?"
        );
        $stmt->execute([$siswaId, $bulan]);
        $data = $stmt->fetch();
        jsonOk($data ?: ['hadir'=>0,'izin'=>0,'sakit'=>0,'alpa'=>0]);

    // ── RIWAYAT BULANAN ──────────────────────
    } elseif ($action === 'riwayat_bulanan') {
        $siswaId     = intval($_GET['siswa_id'] ?? 0);
        $filterBulan = $_GET['bulan'] ?? '';
        if (!$siswaId)     jsonError('siswa_id wajib diisi!');
        if (!$filterBulan) jsonError('bulan wajib diisi! Format: YYYY-MM');

        $stmt = $db->prepare(
            "SELECT
                MIN(p.waktu_scan)         AS waktu_scan,
                COALESCE(mp.nama,'Umum')  AS nama_mapel,
                COALESCE(mp.kode,'-')     AS kode_mapel,
                p.status
             FROM presensi p
             LEFT JOIN mata_pelajaran mp ON mp.id = p.mapel_id
             WHERE p.siswa_id = ?
               AND DATE_FORMAT(p.waktu_scan,'%Y-%m') = ?
             GROUP BY DATE(p.waktu_scan), p.mapel_id, p.status
             ORDER BY waktu_scan DESC"
        );
        $stmt->execute([$siswaId, $filterBulan]);
        jsonOk($stmt->fetchAll());

    // ── RIWAYAT SISWA ────────────────────────
    } elseif ($action === 'riwayat_siswa') {
        $siswaId     = intval($_GET['siswa_id'] ?? 0);
        $limit       = intval($_GET['limit']    ?? 0);
        $filterBulan = $_GET['bulan'] ?? '';
        if (!$siswaId) jsonError('siswa_id wajib diisi!');

        $params = [$siswaId];
        $sql    = "SELECT p.id, p.status, p.waktu_scan, p.sesi_token,
                          COALESCE(mp.nama,'-') AS nama_mapel,
                          COALESCE(mp.kode,'-') AS kode_mapel
                   FROM presensi p
                   LEFT JOIN mata_pelajaran mp ON mp.id = p.mapel_id
                   WHERE p.siswa_id = ?";
        if ($filterBulan) {
            $sql     .= " AND DATE_FORMAT(p.waktu_scan,'%Y-%m') = ?";
            $params[] = $filterBulan;
        }
        $sql .= " ORDER BY p.waktu_scan DESC";
        if ($limit > 0) $sql .= " LIMIT " . intval($limit);

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        jsonOk($stmt->fetchAll());

    // ── HARIAN SISWA ─────────────────────────
    } elseif ($action === 'harian_siswa') {
        $siswaId = intval($_GET['siswa_id'] ?? 0);
        if (!$siswaId) jsonError('siswa_id wajib diisi!');

        $stmt = $db->prepare(
            "SELECT MIN(p.id) AS id, p.status,
                    MIN(p.waktu_scan) AS waktu_scan, p.sesi_token,
                    COALESCE(mp.nama,'Umum') AS nama_mapel,
                    COALESCE(mp.kode,'-')    AS kode_mapel
             FROM presensi p
             LEFT JOIN mata_pelajaran mp ON mp.id = p.mapel_id
             WHERE p.siswa_id = ? AND DATE(p.waktu_scan) = ?
             GROUP BY p.mapel_id, p.status, p.sesi_token
             ORDER BY waktu_scan ASC"
        );
        $stmt->execute([$siswaId, $tanggal]);
        jsonOk($stmt->fetchAll());

    // ── REKAP HARIAN ADMIN ───────────────────
    } elseif ($action === 'rekap_harian') {
        $stmt = $db->prepare(
            "SELECT
                COUNT(CASE WHEN p.status='Hadir' THEN 1 END) AS hadir,
                COUNT(CASE WHEN p.status='Izin'  THEN 1 END) AS izin,
                COUNT(CASE WHEN p.status='Sakit' THEN 1 END) AS sakit,
                COUNT(CASE WHEN p.status='Alpa'  THEN 1 END) AS alpa,
                COUNT(DISTINCT p.siswa_id)                    AS total
             FROM presensi p WHERE DATE(p.waktu_scan) = ?"
        );
        $stmt->execute([$tanggal]);
        $data = $stmt->fetch();
        jsonOk($data ?: ['hadir'=>0,'izin'=>0,'sakit'=>0,'alpa'=>0,'total'=>0]);

    // ── HARIAN ADMIN ─────────────────────────
    } elseif ($action === 'harian') {
        $stmt = $db->prepare(
            "SELECT s.nama, s.nis, mp.nama AS mapel, mp.kode AS kode_mapel,
                    p.status, p.waktu_scan
             FROM presensi p
             JOIN siswa s ON s.id = p.siswa_id
             LEFT JOIN mata_pelajaran mp ON mp.id = p.mapel_id
             WHERE DATE(p.waktu_scan) = ? AND s.kelas_id = ?
             ORDER BY s.nama, p.waktu_scan"
        );
        $stmt->execute([$tanggal, $kelasId]);
        jsonOk($stmt->fetchAll());

    // ── LIST DEFAULT ─────────────────────────
    } else {
        $stmt = $db->prepare(
            "SELECT p.*, s.nama, s.nis,
                    COALESCE(mp.nama,'Umum') AS mapel
             FROM presensi p
             JOIN siswa s ON s.id = p.siswa_id
             LEFT JOIN mata_pelajaran mp ON mp.id = p.mapel_id
             WHERE DATE(p.waktu_scan) = ?
             ORDER BY p.waktu_scan DESC"
        );
        $stmt->execute([$tanggal]);
        jsonOk($stmt->fetchAll());
    }

// ── POST ─────────────────────────────────────
} elseif ($method === 'POST') {
    $body      = getBody();
    $siswaId   = intval($body['siswa_id']  ?? 0);
    $mapelId   = intval($body['mapel_id']  ?? 0);
    $sesiToken = trim($body['sesi_token']  ?? '');
    $status    = $body['status']           ?? 'Hadir';

    if (!$siswaId || !$mapelId) jsonError('siswa_id dan mapel_id wajib diisi!');

    $valid = ['Hadir','Izin','Sakit','Alpa'];
    if (!in_array($status, $valid)) jsonError('Status tidak valid!');

    $cek = $db->prepare(
        "SELECT id FROM presensi
         WHERE siswa_id=? AND mapel_id=? AND DATE(waktu_scan)=CURDATE()"
    );
    $cek->execute([$siswaId, $mapelId]);
    if ($cek->fetch()) jsonError('Siswa sudah presensi untuk mapel ini hari ini!');

    if ($sesiToken) {
        $cekSesi = $db->prepare(
            "SELECT id FROM sesi_qr
             WHERE token=? AND status='aktif' AND expired_at > NOW()"
        );
        $cekSesi->execute([$sesiToken]);
        if (!$cekSesi->fetch()) jsonError('QR Code sudah expired atau tidak valid!');
    }

    $db->prepare(
        "INSERT INTO presensi (siswa_id,mapel_id,sesi_token,status,waktu_scan)
         VALUES (?,?,?,?,NOW())"
    )->execute([$siswaId, $mapelId, $sesiToken ?: null, $status]);

    $s = $db->prepare('SELECT nama, nis FROM siswa WHERE id = ?');
    $s->execute([$siswaId]);
    $ds = $s->fetch();

    jsonOk([
        'id'         => $db->lastInsertId(),
        'nama'       => $ds['nama'] ?? '',
        'nis'        => $ds['nis']  ?? '',
        'status'     => $status,
        'waktu_scan' => date('H:i'),
    ], 'Presensi berhasil dicatat!');

// ── PUT ──────────────────────────────────────
} elseif ($method === 'PUT') {
    $id     = intval($_GET['id'] ?? 0);
    $body   = getBody();
    $status = $body['status'] ?? 'Hadir';
    if (!$id) jsonError('ID presensi diperlukan');

    $valid = ['Hadir','Izin','Sakit','Alpa'];
    if (!in_array($status, $valid)) jsonError('Status tidak valid!');

    $db->prepare('UPDATE presensi SET status=? WHERE id=?')
       ->execute([$status, $id]);
    jsonOk(null, 'Status presensi diperbarui!');

// ── DELETE ───────────────────────────────────
} elseif ($method === 'DELETE') {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonError('ID diperlukan');
    $db->prepare('DELETE FROM presensi WHERE id=?')->execute([$id]);
    jsonOk(null, 'Presensi dihapus!');

} else {
    jsonError('Method tidak diizinkan', 405);
}
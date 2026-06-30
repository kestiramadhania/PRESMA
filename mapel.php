<?php
// ════════════════════════════════════════════
//  PRESMA — API Mata Pelajaran
//  api/mapel.php
// ════════════════════════════════════════════
require_once __DIR__ . '/config.php';

$method  = $_SERVER['REQUEST_METHOD'];
$db      = getDB();

if ($method === 'GET') {
    $action  = $_GET['action'] ?? 'list';
    $kelasId = intval($_GET['kelas_id'] ?? 1);

    // ── LIST semua mapel ──────────────────────
    if ($action === 'list') {

        // ✅ Ambil SEMUA 45 mapel tanpa filter jadwal
        $sql = "SELECT
                    mp.id,
                    mp.nama,
                    mp.kode,
                    mp.sks,
                    COALESCE(g.nama, '-') AS nama_guru
                FROM mata_pelajaran mp
                LEFT JOIN guru g ON g.id = mp.guru_id
                ORDER BY mp.id ASC";

        $stmt = $db->prepare($sql);
        $stmt->execute();
        jsonOk($stmt->fetchAll());

    // ── Detail satu mapel ─────────────────────
    } elseif ($action === 'detail') {
        $id = intval($_GET['id'] ?? 0);
        if (!$id) jsonError('ID mapel diperlukan');

        $stmt = $db->prepare(
            "SELECT mp.*, g.nama AS nama_guru
             FROM mata_pelajaran mp
             LEFT JOIN guru g ON g.id = mp.guru_id
             WHERE mp.id = ?"
        );
        $stmt->execute([$id]);
        $data = $stmt->fetch();
        $data ? jsonOk($data) : jsonError('Mapel tidak ditemukan', 404);

    } else {
        jsonError('Action tidak dikenali');
    }

// ── POST — tambah mapel baru ──────────────────
} elseif ($method === 'POST') {
    $body   = getBody();
    $nama   = trim($body['nama']      ?? '');
    $kode   = trim($body['kode']      ?? '');
    $guruId = intval($body['guru_id'] ?? 0);
    $sks    = intval($body['sks']     ?? 2);

    if (!$nama) jsonError('Nama mapel wajib diisi!');
    if (!$kode) jsonError('Kode mapel wajib diisi!');

    $cek = $db->prepare("SELECT id FROM mata_pelajaran WHERE kode = ?");
    $cek->execute([$kode]);
    if ($cek->fetch()) jsonError('Kode mapel sudah digunakan!');

    $db->prepare(
        "INSERT INTO mata_pelajaran (nama, kode, guru_id, sks)
         VALUES (?, ?, ?, ?)"
    )->execute([$nama, $kode, $guruId ?: null, $sks]);

    jsonOk(['id' => $db->lastInsertId()], 'Mata pelajaran berhasil ditambahkan!');

// ── PUT — edit mapel ──────────────────────────
} elseif ($method === 'PUT') {
    $id     = intval($_GET['id']      ?? 0);
    $body   = getBody();
    $nama   = trim($body['nama']      ?? '');
    $kode   = trim($body['kode']      ?? '');
    $guruId = intval($body['guru_id'] ?? 0);
    $sks    = intval($body['sks']     ?? 2);

    if (!$id)   jsonError('ID mapel diperlukan');
    if (!$nama) jsonError('Nama mapel wajib diisi!');

    $db->prepare(
        "UPDATE mata_pelajaran
         SET nama=?, kode=?, guru_id=?, sks=?
         WHERE id=?"
    )->execute([$nama, $kode, $guruId ?: null, $sks, $id]);

    jsonOk(null, 'Mata pelajaran berhasil diperbarui!');

// ── DELETE ────────────────────────────────────
} elseif ($method === 'DELETE') {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonError('ID diperlukan');

    $db->prepare("DELETE FROM mata_pelajaran WHERE id=?")
       ->execute([$id]);
    jsonOk(null, 'Mata pelajaran berhasil dihapus!');

} else {
    jsonError('Method tidak diizinkan', 405);
}
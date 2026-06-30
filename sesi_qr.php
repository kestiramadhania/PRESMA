<?php
// ══════════════════════════════════════════
//   PRESMA — API Sesi QR
//   api/sesi_qr.php
// ══════════════════════════════════════════
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$db     = getDB();

// ── GET — ambil sesi aktif ──
if ($method === 'GET') {
    $token = $_GET['token'] ?? '';
    if ($token) {
        $stmt = $db->prepare(
            "SELECT sq.*, mp.nama AS mapel_nama, mp.kode,
                    g.nama AS guru_nama
             FROM sesi_qr sq
             JOIN mata_pelajaran mp ON mp.id = sq.mapel_id
             LEFT JOIN guru g ON g.id = sq.guru_id
             WHERE sq.token = ? AND sq.status = 'aktif'
             AND sq.expired_at > NOW()"
        );
        $stmt->execute([$token]);
        $row = $stmt->fetch();
        $row ? jsonOk($row) : jsonError('Sesi tidak valid atau sudah expired', 404);
    } else {
        $stmt = $db->query(
            "SELECT sq.*, mp.nama AS mapel_nama, mp.kode
             FROM sesi_qr sq
             JOIN mata_pelajaran mp ON mp.id = sq.mapel_id
             WHERE sq.status = 'aktif' AND sq.expired_at > NOW()
             ORDER BY sq.dibuat_pada DESC"
        );
        jsonOk($stmt->fetchAll());
    }
}

// ── POST — buat sesi QR baru ──
elseif ($method === 'POST') {
    $body    = getBody();
    $mapelId = intval($body['mapel_id'] ?? 0);
    $guruId  = intval($body['guru_id']  ?? 0);
    $kelasId = intval($body['kelas_id'] ?? 1);
    $durasi  = intval($body['durasi']   ?? 5); // menit
    $hari    = trim($body['hari']       ?? date('l'));

    if (!$mapelId) jsonError('mapel_id wajib diisi!');

    // Nonaktifkan sesi lama untuk mapel yang sama
    $db->prepare(
        "UPDATE sesi_qr SET status = 'nonaktif'
         WHERE mapel_id = ? AND kelas_id = ? AND status = 'aktif'"
    )->execute([$mapelId, $kelasId]);

    // Generate token unik
    $token = strtoupper(bin2hex(random_bytes(8)));

    $stmt = $db->prepare(
        "INSERT INTO sesi_qr (mapel_id, guru_id, kelas_id, token, hari, status, expired_at, dibuat_pada)
         VALUES (?, ?, ?, ?, ?, 'aktif', DATE_ADD(NOW(), INTERVAL ? MINUTE), NOW())"
    );
    $stmt->execute([$mapelId, $guruId ?: null, $kelasId, $token, $hari, $durasi]);

    jsonOk([
        'id'         => $db->lastInsertId(),
        'token'      => $token,
        'expired_at' => date('Y-m-d H:i:s', strtotime("+{$durasi} minutes")),
    ], 'Sesi QR berhasil dibuat!');
}

// ── PUT — tutup sesi ──
elseif ($method === 'PUT') {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonError('ID sesi diperlukan');
    $db->prepare("UPDATE sesi_qr SET status = 'nonaktif' WHERE id = ?")->execute([$id]);
    jsonOk(null, 'Sesi ditutup!');
}

else {
    jsonError('Method tidak diizinkan', 405);
}
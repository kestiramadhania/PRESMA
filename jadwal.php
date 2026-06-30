<?php
require_once __DIR__ . '/config.php';

$method  = $_SERVER['REQUEST_METHOD'];
$db      = getDB();

if ($method === 'GET') {
    $action  = $_GET['action'] ?? 'list';
    $kelasId = intval($_GET['kelas_id'] ?? 1);
    $hari    = $_GET['hari'] ?? 'Senin';

    if ($action === 'list') {
        $stmt = $db->prepare("
            SELECT
                j.id,
                j.hari,
                j.jp,
                j.jam_mulai,
                j.jam_selesai,
                mp.nama  AS nama_mapel,
                mp.kode,
                COALESCE(g.nama, '-') AS nama_guru
            FROM jadwal j
            JOIN mata_pelajaran mp ON mp.id = j.mapel_id
            LEFT JOIN guru g ON g.id = j.guru_id
            WHERE j.kelas_id = ? AND j.hari = ?
            ORDER BY j.jam_mulai ASC
        ");
        $stmt->execute([$kelasId, $hari]);
        jsonOk($stmt->fetchAll());
    } else {
        jsonError('Action tidak dikenali');
    }

} elseif ($method === 'POST') {
    $body    = getBody();
    $kelasId = intval($body['kelas_id']  ?? 1);
    $mapelId = intval($body['mapel_id']  ?? 0);
    $guruId  = intval($body['guru_id']   ?? 0);
    $hari    = trim($body['hari']        ?? '');
    $jp      = intval($body['jp']        ?? 1);
    $mulai   = trim($body['jam_mulai']   ?? '');
    $selesai = trim($body['jam_selesai'] ?? '');

    if (!$mapelId) jsonError('Mapel wajib dipilih!');
    if (!$hari)    jsonError('Hari wajib diisi!');
    if (!$mulai)   jsonError('Jam mulai wajib diisi!');
    if (!$selesai) jsonError('Jam selesai wajib diisi!');

    $db->prepare("
        INSERT INTO jadwal (kelas_id, mapel_id, guru_id, hari, jp, jam_mulai, jam_selesai)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ")->execute([$kelasId, $mapelId, $guruId ?: null, $hari, $jp, $mulai, $selesai]);

    jsonOk(['id' => $db->lastInsertId()], 'Jadwal berhasil ditambahkan!');

} elseif ($method === 'DELETE') {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonError('ID diperlukan');
    $db->prepare("DELETE FROM jadwal WHERE id = ?")->execute([$id]);
    jsonOk(null, 'Jadwal berhasil dihapus!');

} else {
    jsonError('Method tidak diizinkan', 405);
}
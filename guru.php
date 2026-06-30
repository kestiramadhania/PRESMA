<?php
// ══════════════════════════════════════════
//  PRESMA — API Guru (CRUD)
//  api/guru.php
// ══════════════════════════════════════════
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = intval($_GET['id'] ?? 0);
$db     = getDB();

if ($method === 'GET') {
    if ($id) {
        $stmt = $db->prepare('SELECT * FROM guru WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        $row ? jsonOk($row) : jsonError('Guru tidak ditemukan', 404);
    } else {
        jsonOk($db->query('SELECT * FROM guru ORDER BY nama')->fetchAll());
    }
}
elseif ($method === 'POST') {
    $body = getBody();
    $nama = trim($body['nama'] ?? '');
    $nip  = trim($body['nip']  ?? '');
    $email   = trim($body['email']   ?? '');
    $jabatan = $body['jabatan'] ?? 'Guru Mapel';
    $kelas   = $body['kelas']   ?? '-';

    if (!$nama) jsonError('Nama guru wajib diisi!');

    $stmt = $db->prepare('INSERT INTO guru (nama, nip, jabatan, kelas, email) VALUES (?,?,?,?,?)');
    $stmt->execute([$nama, $nip, $jabatan, $kelas, $email]);
    jsonOk(['id' => $db->lastInsertId()], 'Guru berhasil ditambahkan!');
}
elseif ($method === 'PUT') {
    if (!$id) jsonError('ID guru diperlukan');
    $body    = getBody();
    $nama    = trim($body['nama']    ?? '');
    $nip     = trim($body['nip']     ?? '');
    $email   = trim($body['email']   ?? '');
    $jabatan = $body['jabatan'] ?? 'Guru Mapel';
    $kelas   = $body['kelas']   ?? '-';

    if (!$nama) jsonError('Nama wajib diisi!');
    $stmt = $db->prepare('UPDATE guru SET nama=?,nip=?,jabatan=?,kelas=?,email=? WHERE id=?');
    $stmt->execute([$nama, $nip, $jabatan, $kelas, $email, $id]);
    jsonOk(null, 'Data guru diperbarui!');
}
elseif ($method === 'DELETE') {
    if (!$id) jsonError('ID diperlukan');
    $db->prepare('DELETE FROM guru WHERE id=?')->execute([$id]);
    jsonOk(null, 'Guru dihapus!');
}
else { jsonError('Method tidak diizinkan', 405); }
<?php
// ════════════════════════════════════════════
//  PRESMA — API Users
//  api/users.php
// ════════════════════════════════════════════
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = intval($_GET['id'] ?? 0);
$db     = getDB();

// ── GET — ambil semua user / satu user ──
if ($method === 'GET') {
    if ($id) {
        $stmt = $db->prepare('SELECT id, username, nama, role, siswa_id FROM users WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        $row ? jsonOk($row) : jsonError('User tidak ditemukan', 404);
    } else {
        jsonOk($db->query('SELECT id, username, nama, role, siswa_id FROM users ORDER BY nama')->fetchAll());
    }

// ── POST — buat user baru (otomatis saat tambah siswa) ──
} elseif ($method === 'POST') {
    $body     = getBody();
    $username = trim($body['username'] ?? '');
    $password = $body['password']      ?? '';
    $role     = $body['role']          ?? 'siswa';
    $siswaId  = intval($body['siswa_id'] ?? 0);
    $nama     = trim($body['nama']     ?? '');

    if (!$username || !$password) jsonError('Username dan password wajib diisi!');

    // Validasi role
    $validRoles = ['admin', 'guru', 'siswa'];
    if (!in_array($role, $validRoles)) jsonError('Role tidak valid!');

    // Cek duplikat username
    $cek = $db->prepare('SELECT id FROM users WHERE username = ?');
    $cek->execute([$username]);
    if ($cek->fetch()) jsonError('Username sudah terdaftar!');

    // Hash password
    $hashed = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $db->prepare(
        'INSERT INTO users (username, password, role, siswa_id, nama)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$username, $hashed, $role, $siswaId ?: null, $nama]);

    jsonOk(['id' => $db->lastInsertId()], 'Akun berhasil dibuat!');

// ── PUT — update password / data user ──
} elseif ($method === 'PUT') {
    if (!$id) jsonError('ID user diperlukan');

    $body    = getBody();
    $nama    = trim($body['nama']     ?? '');
    $password= $body['password']      ?? '';

    $params = [];
    $sets   = [];

    if ($nama)     { $sets[] = 'nama = ?';     $params[] = $nama; }
    if ($password) { $sets[] = 'password = ?'; $params[] = password_hash($password, PASSWORD_DEFAULT); }

    if (!$sets) jsonError('Tidak ada data yang diperbarui');

    $params[] = $id;
    $db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($params);
    jsonOk(null, 'User diperbarui!');

// ── DELETE ──
} elseif ($method === 'DELETE') {
    if (!$id) jsonError('ID diperlukan');
    $db->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
    jsonOk(null, 'User dihapus!');

} else {
    jsonError('Method tidak diizinkan', 405);
}
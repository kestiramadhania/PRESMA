<?php
// ══════════════════════════════════════════
//  PRESMA — API Login Multi Role
//  api/login.php
// ══════════════════════════════════════════
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$body   = getBody();

if ($method === 'POST') {
    $role     = trim($body['role']     ?? '');
    $username = trim($body['username'] ?? '');
    $password = trim($body['password'] ?? '');

    // Validasi input dasar
    if (!$role)     jsonError('Role wajib diisi!');
    if (!$username) jsonError('Username wajib diisi!');
    if (!$password) jsonError('Password wajib diisi!');

    $db = getDB();

    // ────────────────────────────────────────────
    //  LOGIN SISWA
    //  - username : NIS siswa
    //  - password : bebas, minimal 8 karakter
    // ────────────────────────────────────────────
    if ($role === 'siswa') {
        if (strlen($password) < 8) {
            jsonError('Password minimal 8 karakter!');
        }

        $stmt = $db->prepare(
    'SELECT u.*, s.nama, s.nis, s.nisn, s.kelas_id,
            k.nama AS kelas
     FROM users u
     LEFT JOIN siswa s ON u.siswa_id = s.id
     LEFT JOIN kelas k ON s.kelas_id = k.id
     WHERE u.username = ? AND u.role = "siswa"'
);
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user) jsonError('NIS tidak ditemukan!', 404);

        if (!password_verify($password, $user['password'])) {
            jsonError('Password salah!', 401);
        }

        $_SESSION['user_id'] = $user['id'];
        $_SESSION['role']    = 'siswa';
        $_SESSION['nama']    = $user['nama'];
        $_SESSION['nis']     = $user['nis'];
        $_SESSION['kelas']   = $user['kelas'];

        jsonOk([
            'id'    => $user['id'],
            'role'  => 'siswa',
            'nama'  => $user['nama'],
            'nis'   => $user['nis'],
            'kelas' => $user['kelas']
        ], 'Login siswa berhasil!');
    }

    // ────────────────────────────────────────────
    //  LOGIN GURU
    //  - username : NIP guru
    //  - password : bebas, minimal 8 karakter
    // ────────────────────────────────────────────
    elseif ($role === 'guru') {
        if (strlen($password) < 8) {
            jsonError('Password minimal 8 karakter!');
        }

        $stmt = $db->prepare('SELECT * FROM guru WHERE nip = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user) jsonError('NIP tidak ditemukan!', 404);

        if (!password_verify($password, $user['password'])) {
            jsonError('Password salah!', 401);
        }

        $_SESSION['user_id'] = $user['id'];
        $_SESSION['role']    = 'guru';
        $_SESSION['nama']    = $user['nama'];
        $_SESSION['nip']     = $user['nip'];
        $_SESSION['jabatan'] = $user['jabatan'];
        $_SESSION['kelas']   = $user['kelas'];

        jsonOk([
            'id'      => $user['id'],
            'role'    => 'guru',
            'nama'    => $user['nama'],
            'nip'     => $user['nip'],
            'jabatan' => $user['jabatan'],
            'kelas'   => $user['kelas']
        ], 'Login guru berhasil!');
    }

    // ────────────────────────────────────────────
    //  LOGIN ADMIN
    //  - username : username admin
    //  - password : bebas, minimal 12 karakter
    // ────────────────────────────────────────────
    elseif ($role === 'admin') {
        if (strlen($password) < 12) {
            jsonError('Password admin minimal 12 karakter!');
        }

        $stmt = $db->prepare('SELECT * FROM admin WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user) jsonError('Username admin tidak ditemukan!', 404);

        if (!password_verify($password, $user['password'])) {
            jsonError('Password salah!', 401);
        }

        $_SESSION['user_id']  = $user['id'];
        $_SESSION['role']     = 'admin';
        $_SESSION['nama']     = $user['nama'];
        $_SESSION['username'] = $user['username'];

        jsonOk([
            'id'       => $user['id'],
            'role'     => 'admin',
            'nama'     => $user['nama'],
            'username' => $user['username']
        ], 'Login admin berhasil!');
    }

    else {
        jsonError('Role tidak valid! Gunakan: siswa, guru, atau admin');
    }
}

// ── LOGOUT ──────────────────────────────────
elseif ($method === 'DELETE') {
    session_destroy();
    jsonOK(null, 'Logout berhasil!');
}

// ── CEK SESSION ─────────────────────────────
elseif ($method === 'GET') {
    if (!isset($_SESSION['user_id'])) {
        jsonError('Belum login!', 401);
    }

    jsonOk([
        'id'   => $_SESSION['user_id'],
        'role' => $_SESSION['role'],
        'nama' => $_SESSION['nama']
    ], 'Session aktif');
}

else {
    jsonError('Method tidak diizinkan', 405);
}
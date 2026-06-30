<?php
// ════════════════════════════════════════════
//  PRESMA — API Auth
//  api/auth.php
//  ✅ Update: lupa password pakai email_pribadi (Gmail)
// ════════════════════════════════════════════

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

// ══════════════════════════════════════
//  LOGIN
// ══════════════════════════════════════
if ($method === 'POST' && $action === 'login') {

    $body     = getBody();
    $username = trim($body['username'] ?? '');
    $password = $body['password']      ?? '';
    $role     = $body['role']          ?? 'siswa';

    if (!$username || !$password) jsonError('Username dan password wajib diisi!');

    $db = getDB();

    // ────────────────────────────────────────────
    //  LOGIN SISWA
    // ────────────────────────────────────────────
    if ($role === 'siswa') {

        if (strlen($password) < 8) {
            jsonError('Password minimal 8 karakter!');
        }

        $stmt = $db->prepare('
            SELECT u.*, s.nama AS siswa_nama, s.nis,
                   s.kelas_id, k.nama AS kelas_nama,
                   s.email_pribadi AS siswa_email_pribadi
            FROM users u
            LEFT JOIN siswa s ON u.siswa_id = s.id
            LEFT JOIN kelas k ON s.kelas_id = k.id
            WHERE LOWER(TRIM(u.nama)) = LOWER(TRIM(?))
              AND u.role = "siswa"
            LIMIT 1
        ');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user) {
            // Belum punya akun → cek nama di tabel siswa
            $stmtS = $db->prepare(
                'SELECT * FROM siswa WHERE LOWER(TRIM(nama)) = LOWER(TRIM(?)) LIMIT 1'
            );
            $stmtS->execute([$username]);
            $siswaRow = $stmtS->fetch();

            if (!$siswaRow) {
                jsonError('Nama tidak ditemukan! Masukkan nama lengkap sesuai data sekolah.', 404);
            }

            // ✅ Nama ada → buat akun baru
            $hashed = password_hash($password, PASSWORD_DEFAULT);
            $ins = $db->prepare(
                'INSERT INTO users (username, password, role, siswa_id, nama, email)
                 VALUES (?, ?, "siswa", ?, ?, ?)'
            );
            $ins->execute([
                $siswaRow['nis'],
                $hashed,
                $siswaRow['id'],
                $siswaRow['nama'],
                $siswaRow['email_pribadi'] ?? null,  // ← sudah benar
            ]);
            $newId = $db->lastInsertId();

            $stmt2 = $db->prepare('
                SELECT u.*, s.nama AS siswa_nama, s.nis,
                       s.kelas_id, k.nama AS kelas_nama
                FROM users u
                LEFT JOIN siswa s ON u.siswa_id = s.id
                LEFT JOIN kelas k ON s.kelas_id = k.id
                WHERE u.id = ? LIMIT 1
            ');
            $stmt2->execute([$newId]);
            $user = $stmt2->fetch();

        } else {
            // ✅ Sudah punya akun → verifikasi password
            if (!password_verify($password, $user['password'])) {
                jsonError('Password salah!', 401);
            }
        }

        $_SESSION['user_id']  = $user['id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['nama']     = $user['nama'];
        $_SESSION['role']     = 'siswa';
        $_SESSION['siswa_id'] = $user['siswa_id'];

        jsonOk([
            'id'       => $user['id'],
            'username' => $user['username'],
            'nama'     => $user['nama'],
            'role'     => 'siswa',
            'siswa_id' => $user['siswa_id'],
            'siswa'    => [
                'nama'     => $user['siswa_nama'] ?? $user['nama'],
                'nis'      => $user['nis'],
                'kelas'    => $user['kelas_nama'] ?? 'X Farmasi A',
                'kelas_id' => $user['kelas_id']   ?? 1,
            ],
        ], 'Login berhasil');

    // ────────────────────────────────────────────
    //  LOGIN GURU
    // ────────────────────────────────────────────
    } elseif ($role === 'guru') {

        if (strlen($password) < 8) {
            jsonError('Password minimal 8 karakter!');
        }

        $stmt = $db->prepare('SELECT * FROM guru WHERE TRIM(nip) = TRIM(?) LIMIT 1');
        $stmt->execute([$username]);
        $guruRow = $stmt->fetch();

        if (!$guruRow) jsonError('NIP tidak ditemukan!', 404);

        if (empty($guruRow['password'])) {
            $hashed = password_hash($password, PASSWORD_DEFAULT);
            $db->prepare('UPDATE guru SET password = ? WHERE nip = ?')
               ->execute([$hashed, $username]);
        } else {
            if (!password_verify($password, $guruRow['password'])) {
                jsonError('Password salah!', 401);
            }
        }

        $_SESSION['user_id']  = $guruRow['id'];
        $_SESSION['username'] = $guruRow['nip'];
        $_SESSION['nama']     = $guruRow['nama'];
        $_SESSION['role']     = 'guru';

        jsonOk([
            'id'       => $guruRow['id'],
            'username' => $guruRow['nip'],
            'nama'     => $guruRow['nama'],
            'role'     => 'guru',
            'jabatan'  => $guruRow['jabatan'],
            'kelas'    => $guruRow['kelas'],
        ], 'Login guru berhasil');

    // ────────────────────────────────────────────
    //  LOGIN ADMIN
    // ────────────────────────────────────────────
    } elseif ($role === 'admin') {

        if (strlen($password) < 12) {
            jsonError('Password admin minimal 12 karakter!');
        }

        $stmt = $db->prepare(
            'SELECT * FROM users WHERE username = ? AND role = "admin" LIMIT 1'
        );
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user) jsonError('Username admin tidak ditemukan!', 404);

        if (!password_verify($password, $user['password'])) {
            jsonError('Password admin salah!', 401);
        }

        $_SESSION['user_id']  = $user['id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['nama']     = $user['nama'];
        $_SESSION['role']     = 'admin';

        jsonOk([
            'id'       => $user['id'],
            'username' => $user['username'],
            'nama'     => $user['nama'],
            'role'     => 'admin',
        ], 'Login admin berhasil');

    } else {
        jsonError('Role tidak valid!');
    }

// ══════════════════════════════════════
//  LUPA PASSWORD
//  ✅ Sekarang verifikasi pakai email_pribadi (Gmail)
// ══════════════════════════════════════
} elseif ($method === 'POST' && $action === 'lupa_password') {

    $body     = getBody();
    $nama     = trim($body['nama']     ?? '');
    $username = trim($body['username'] ?? '');
    $email    = strtolower(trim($body['email'] ?? ''));

    if (!$nama || !$username || !$email) {
        jsonError('Nama, NIS/username, dan email wajib diisi!');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonError('Format email tidak valid!');
    }
    // ✅ Wajib Gmail
    if (!str_ends_with($email, '@gmail.com')) {
        jsonError('Email harus menggunakan @gmail.com!');
    }

    $db = getDB();

    // ✅ Cari siswa berdasarkan NIS + nama + email_pribadi sekaligus
    // Ini lebih aman karena verifikasi 3 data sekaligus
    $stmt = $db->prepare('
        SELECT s.*, u.id AS user_id, u.password AS user_password
        FROM siswa s
        LEFT JOIN users u ON u.siswa_id = s.id
        WHERE s.nis = ?
          AND LOWER(TRIM(s.nama)) LIKE ?
          AND LOWER(TRIM(s.email_pribadi)) = ?
        LIMIT 1
    ');
    $namaSearch = '%' . strtolower(trim($nama)) . '%';
    $stmt->execute([$username, $namaSearch, $email]);
    $siswaRow = $stmt->fetch();

    // Jika tidak ketemu via siswa, coba cari guru (guru pakai email biasa)
    $guruRow = null;
    if (!$siswaRow) {
        $stmtG = $db->prepare('
            SELECT * FROM guru
            WHERE TRIM(nip) = TRIM(?)
              AND LOWER(TRIM(nama)) LIKE ?
              AND LOWER(TRIM(email)) = ?
            LIMIT 1
        ');
        $stmtG->execute([$username, $namaSearch, $email]);
        $guruRow = $stmtG->fetch();
    }

    // ✅ Tidak ditemukan → pesan error yang jelas
    if (!$siswaRow && !$guruRow) {
        jsonError('Data tidak ditemukan! Pastikan Nama, NIS, dan Gmail sudah benar dan terdaftar ke admin.');
    }

    // ✅ Generate password baru 8 karakter acak
    $chars        = 'abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    $passwordBaru = '';
    for ($i = 0; $i < 8; $i++) {
        $passwordBaru .= $chars[random_int(0, strlen($chars) - 1)];
    }
    $hashed = password_hash($passwordBaru, PASSWORD_DEFAULT);

    if ($siswaRow) {
        // ✅ Update password di tabel users
        if ($siswaRow['user_id']) {
            $db->prepare('UPDATE users SET password = ? WHERE id = ?')
               ->execute([$hashed, $siswaRow['user_id']]);
        } else {
            // Belum punya akun di users → buat baru
            $db->prepare('
                INSERT INTO users (username, password, role, siswa_id, nama, email)
                VALUES (?, ?, "siswa", ?, ?, ?)
            ')->execute([
                $siswaRow['nis'],
                $hashed,
                $siswaRow['id'],
                $siswaRow['nama'],
                $siswaRow['email_pribadi'] ?? null,
            ]);
        }

        jsonOk([
            'to_email'      => $email,               // ✅ Gmail pribadi siswa
            'to_name'       => $siswaRow['nama'],
            'password_baru' => $passwordBaru,
            'username'      => $siswaRow['nis'],
        ], 'Password baru berhasil dibuat');

    } elseif ($guruRow) {
        // Update password guru
        $db->prepare('UPDATE guru SET password = ? WHERE nip = ?')
           ->execute([$hashed, $username]);

        jsonOk([
            'to_email'      => $email,
            'to_name'       => $guruRow['nama'],
            'password_baru' => $passwordBaru,
            'username'      => $guruRow['nip'],
        ], 'Password baru berhasil dibuat');
    }

// ══════════════════════════════════════
//  LOGOUT
// ══════════════════════════════════════
} elseif ($method === 'POST' && $action === 'logout') {
    session_destroy();
    jsonOk(null, 'Logout berhasil');

// ══════════════════════════════════════
//  CEK SESSION
// ══════════════════════════════════════
} elseif ($method === 'GET' && $action === 'me') {
    if (empty($_SESSION['user_id'])) jsonError('Belum login', 401);
    jsonOk([
        'id'       => $_SESSION['user_id'],
        'username' => $_SESSION['username'],
        'nama'     => $_SESSION['nama'],
        'role'     => $_SESSION['role'],
        'siswa_id' => $_SESSION['siswa_id'] ?? null,
    ]);

} else {
    jsonError('Endpoint tidak ditemukan', 404);
}
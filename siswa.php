<?php
// ══════════════════════════════════════════
//   PRESMA — API Siswa (CRUD)
//   api/siswa.php
//   ✅ Update: tambah kolom email_pribadi
// ══════════════════════════════════════════
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = intval($_GET['id'] ?? 0);
$db     = getDB();

// ── GET — ambil semua / satu siswa ──
if ($method === 'GET') {
    if ($id) {
        $stmt = $db->prepare('SELECT * FROM siswa WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        $row ? jsonOk($row) : jsonError('Siswa tidak ditemukan', 404);
    } else {
        $kelas_id = intval($_GET['kelas_id'] ?? 0);
        if ($kelas_id) {
            $stmt = $db->prepare('SELECT * FROM siswa WHERE kelas_id = ? ORDER BY nama');
            $stmt->execute([$kelas_id]);
        } else {
            $stmt = $db->query('SELECT * FROM siswa ORDER BY nama');
        }
        jsonOk($stmt->fetchAll());
    }
}

// ── POST — tambah siswa ──
elseif ($method === 'POST') {
    $body          = getBody();
    $nama          = trim($body['nama']          ?? '');
    $nis           = trim($body['nis']           ?? '');
    $nisn          = trim($body['nisn']          ?? '');
    $jk            = $body['jk']                 ?? 'P';
    $status        = $body['status']             ?? 'Aktif';
    $email         = trim($body['email']         ?? '');
    $email_pribadi = trim($body['email_pribadi'] ?? ''); // ✅ email pribadi siswa (Gmail)
    $kelasId       = intval($body['kelas_id']    ?? 1);

    if (!$nama || !$nis) jsonError('Nama dan NIS wajib diisi!');

    // Validasi format email pribadi jika diisi
    if ($email_pribadi && !filter_var($email_pribadi, FILTER_VALIDATE_EMAIL)) {
        jsonError('Format email pribadi tidak valid!');
    }

    // Validasi harus Gmail
    if ($email_pribadi && !str_ends_with(strtolower($email_pribadi), '@gmail.com')) {
        jsonError('Email pribadi harus menggunakan @gmail.com!');
    }

    // Cek NIS duplikat
    $cek = $db->prepare('SELECT id FROM siswa WHERE nis = ?');
    $cek->execute([$nis]);
    if ($cek->fetch()) jsonError('NIS sudah terdaftar!');

    // ✅ Simpan email_pribadi ke database
    $stmt = $db->prepare(
        'INSERT INTO siswa (nama, nis, nisn, jk, kelas_id, status, email, email_pribadi)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $nama,
        $nis,
        $nisn       ?: null,
        $jk,
        $kelasId,
        $status,
        $email      ?: null,
        $email_pribadi ?: null, // ✅
    ]);
    jsonOk(['id' => $db->lastInsertId()], 'Siswa berhasil ditambahkan!');
}

// ── PUT — edit siswa ──
elseif ($method === 'PUT') {
    if (!$id) jsonError('ID siswa diperlukan');

    $body          = getBody();
    $nama          = trim($body['nama']          ?? '');
    $nis           = trim($body['nis']           ?? '');
    $nisn          = trim($body['nisn']          ?? '');
    $jk            = $body['jk']                 ?? 'P';
    $status        = $body['status']             ?? 'Aktif';
    $email         = trim($body['email']         ?? '');
    $email_pribadi = trim($body['email_pribadi'] ?? ''); // ✅
    $kelasId       = intval($body['kelas_id']    ?? 1);

    if (!$nama || !$nis) jsonError('Nama dan NIS wajib diisi!');

    // Validasi format email pribadi jika diisi
    if ($email_pribadi && !filter_var($email_pribadi, FILTER_VALIDATE_EMAIL)) {
        jsonError('Format email pribadi tidak valid!');
    }

    // Validasi harus Gmail
    if ($email_pribadi && !str_ends_with(strtolower($email_pribadi), '@gmail.com')) {
        jsonError('Email pribadi harus menggunakan @gmail.com!');
    }

    // ✅ Update termasuk email_pribadi
    $stmt = $db->prepare(
        'UPDATE siswa
         SET nama=?, nis=?, nisn=?, jk=?, status=?, kelas_id=?, email=?, email_pribadi=?
         WHERE id=?'
    );
    $stmt->execute([
        $nama,
        $nis,
        $nisn          ?: null,
        $jk,
        $status,
        $kelasId,
        $email         ?: null,
        $email_pribadi ?: null, // ✅
        $id,
    ]);
    jsonOk(null, 'Profil siswa diperbarui!');
}

// ── DELETE — hapus siswa ──
elseif ($method === 'DELETE') {
    if (!$id) jsonError('ID diperlukan');
    $db->prepare('DELETE FROM siswa WHERE id=?')->execute([$id]);
    jsonOk(null, 'Siswa berhasil dihapus!');
}

else {
    jsonError('Method tidak diizinkan', 405);
}
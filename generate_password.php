<?php
// ══════════════════════════════════════════
//  PRESMA — Generate Password Hash
//  generate_password.php
// ══════════════════════════════════════════
echo "<h2>Generate Password Hash untuk Database</h2>";

// ────────────────────────────────────────────
//  Password SISWA — bebas, minimal 8 karakter
// ────────────────────────────────────────────
$password_siswa = "presma123"; // password default awal semua siswa
echo "<h3>👩‍🎓 Siswa</h3>";
echo "<p><strong>Aturan:</strong> Bebas, minimal 8 karakter</p>";
echo "<p><strong>Password default:</strong> $password_siswa</p>";
$hash_siswa = password_hash($password_siswa, PASSWORD_DEFAULT);
echo "<p><strong>Hash:</strong> $hash_siswa</p>";

echo "<h4>📋 SQL Reset Password Semua Siswa</h4>";
echo "<p>Jalankan query ini di phpMyAdmin untuk reset password semua siswa ke <strong>$password_siswa</strong>:</p>";
echo "<pre style='background:#f4f4f4; padding:15px; border-radius:8px;'>";
$hash_siswa2 = password_hash($password_siswa, PASSWORD_DEFAULT);
echo "-- Reset password semua siswa ke: $password_siswa\n";
echo "UPDATE users SET password = '$hash_siswa2' WHERE role = 'siswa';\n";
echo "</pre>";
echo "<p style='color:#e65c00;'>⚠️ Setelah ini semua siswa login pakai password: <strong>$password_siswa</strong></p>";
echo "<hr>";

// ────────────────────────────────────────────
//  Password GURU — bebas, minimal 8 karakter
// ────────────────────────────────────────────
$password_guru = "guru12345";
echo "<h3>👨‍🏫 Guru</h3>";
echo "<p><strong>Aturan:</strong> Bebas, minimal 8 karakter</p>";
echo "<p><strong>Password default:</strong> $password_guru</p>";
$hash_guru = password_hash($password_guru, PASSWORD_DEFAULT);
echo "<p><strong>Hash:</strong> $hash_guru</p>";
echo "<p><em>💡 Salin hash ini ke kolom <code>password</code> di tabel <code>guru</code></em></p>";

echo "<h4>📋 SQL Update Password Guru</h4>";
echo "<p>Jalankan query ini di phpMyAdmin:</p>";

$guru_list = [
    ['nip' => '197505151998032001', 'nama' => 'Dra. Siti Rahayu'],
    ['nip' => '198003202005011001', 'nama' => 'Budi Santoso, S.Farm.'],
    ['nip' => '198510102010012003', 'nama' => 'Rina Kusumawati, S.Pd.'],
    ['nip' => '197812082003011002', 'nama' => 'Ahmad Fauzi, S.Pd.'],
    ['nip' => '198907152015032001', 'nama' => 'Dewi Lestari, S.Pd.'],
];

echo "<pre style='background:#f4f4f4; padding:15px; border-radius:8px;'>";
echo "-- Langkah 1: Tambah kolom password di tabel guru (jika belum ada)\n";
echo "ALTER TABLE guru ADD COLUMN IF NOT EXISTS password VARCHAR(255) NULL AFTER nip;\n\n";
echo "-- Langkah 2: Isi password awal tiap guru (password: $password_guru)\n";
foreach ($guru_list as $guru) {
    $hash = password_hash($password_guru, PASSWORD_DEFAULT);
    echo "-- {$guru['nama']}\n";
    echo "UPDATE guru SET password = '$hash' WHERE nip = '{$guru['nip']}';\n\n";
}
echo "</pre>";
echo "<hr>";

// ────────────────────────────────────────────
//  Password ADMIN — bebas, minimal 12 karakter
// ────────────────────────────────────────────
$password_admin = "AdminPresma2024!";
echo "<h3>🔐 Admin</h3>";
echo "<p><strong>Aturan:</strong> Bebas, minimal 12 karakter</p>";
echo "<p><strong>Password default:</strong> $password_admin</p>";
$hash_admin = password_hash($password_admin, PASSWORD_DEFAULT);
echo "<p><strong>Hash:</strong> $hash_admin</p>";
echo "<hr>";

echo "<p style='color:red;font-weight:bold;'>⚠️ Penting: Minta semua pengguna mengganti password setelah login pertama kali!</p>";
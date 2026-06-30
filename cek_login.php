<?php
$host = 'localhost';
$db   = 'presma';
$user = 'root';
$pass = '';

$pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);

$username  = 'admin';
$password  = 'Pr3sm@Adm1n12';

// Ambil data dari tabel users
$stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
$stmt->execute([$username]);
$data = $stmt->fetch(PDO::FETCH_ASSOC);

echo "<pre>";
echo "Data ditemukan: " . ($data ? 'YA' : 'TIDAK') . "\n";

if ($data) {
    echo "Username: " . $data['username'] . "\n";
    echo "Role: " . $data['role'] . "\n";
    echo "Hash di DB: " . $data['password'] . "\n";
    echo "Verifikasi password '$password': ";
    echo password_verify($password, $data['password']) ? '✅ COCOK' : '❌ TIDAK COCOK';
}
echo "</pre>";
?>
<?php
$host = 'localhost';
$db   = 'presma';
$user = 'root';
$pass = '';

$pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);

$newPassword = 'Pr3sm@Adm1n12';
$hash = password_hash($newPassword, PASSWORD_BCRYPT);

$stmt = $pdo->prepare("UPDATE users SET password = ? WHERE username = 'admin'");
$stmt->execute([$hash]);

echo "Hash baru: " . $hash . "<br><br>";

// Verifikasi langsung
$cek = $pdo->query("SELECT password FROM users WHERE username = 'admin'")->fetch();
echo "Verifikasi: " . (password_verify($newPassword, $cek['password']) ? '✅ COCOK' : '❌ TIDAK COCOK');
?>
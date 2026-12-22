<?php
session_start();
ini_set("display_errors", 0);
header("Content-Type: application/json; charset=UTF-8");

if (empty($_SESSION["is_admin"]) || $_SESSION["is_admin"] !== true) {
    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Silakan login admin terlebih dahulu.", "data" => []]);
    exit;
}

$host = "localhost";
$db   = "rekap_ramadhan";
$user = "root";
$pass = "";

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Koneksi database gagal.", "data" => []]);
    exit;
}

$sql = "SELECT id, nama, kelas, tanggal, sholat_wajib, tarawih, tadarus, catatan FROM ibadah ORDER BY tanggal DESC, id DESC";
$result = $conn->query($sql);

if (!$result) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Tabel ibadah belum tersedia di database.", "data" => []]);
    $conn->close();
    exit;
}

$rows = [];
while ($row = $result->fetch_assoc()) {
    $rows[] = $row;
}

echo json_encode(["success" => true, "data" => $rows]);
$conn->close();
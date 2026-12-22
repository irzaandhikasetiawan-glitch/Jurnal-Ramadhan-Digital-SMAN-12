<?php
ini_set("display_errors", 0);
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Metode tidak diizinkan."]);
    exit;
}

$raw = file_get_contents("php://input");
$input = json_decode($raw, true);

if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Data tidak valid."]);
    exit;
}

$nama = trim($input["nama"] ?? "");
$kelas = trim($input["kelas"] ?? "");
$tanggal = trim($input["tanggal"] ?? "");
$sholat_wajib = trim($input["sholat_wajib"] ?? "");
$tarawih = trim($input["tarawih"] ?? "");
$tadarus = trim($input["tadarus"] ?? "");
$catatan = trim($input["catatan"] ?? "");

if ($nama === "" || $kelas === "" || $tanggal === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Nama, kelas, dan tanggal wajib diisi."]);
    exit;
}

$host = "localhost";
$db   = "rekap_ramadhan";
$user = "root";
$pass = "";

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Koneksi database gagal."]);
    exit;
}

$cekStmt = $conn->prepare(
    "SELECT id FROM ibadah WHERE LOWER(TRIM(nama)) = LOWER(TRIM(?)) AND tanggal = ? LIMIT 1"
);
if (!$cekStmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Tabel ibadah belum siap."]);
    $conn->close();
    exit;
}

$cekStmt->bind_param("ss", $nama, $tanggal);
$cekStmt->execute();
$cekRes = $cekStmt->get_result();
$sudahAda = $cekRes->fetch_assoc();
$cekStmt->close();

if ($sudahAda) {
    http_response_code(409);
    echo json_encode([
        "success" => false,
        "message" => "Kamu sudah mengirim laporan untuk tanggal $tanggal. Maksimal 1 laporan per hari."
    ]);
    $conn->close();
    exit;
}

$stmt = $conn->prepare(
    "INSERT INTO ibadah (nama, kelas, tanggal, sholat_wajib, tarawih, tadarus, catatan) VALUES (?, ?, ?, ?, ?, ?, ?)"
);
if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Gagal menyiapkan penyimpanan data."]);
    $conn->close();
    exit;
}

$stmt->bind_param("sssssss", $nama, $kelas, $tanggal, $sholat_wajib, $tarawih, $tadarus, $catatan);

if ($stmt->execute()) {
    echo json_encode(["success" => true, "message" => "Laporan ibadah berhasil disimpan."]);
} else {
    if ($conn->errno === 1062) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "message" => "Kamu sudah mengirim laporan untuk tanggal $tanggal. Maksimal 1 laporan per hari."
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Gagal menyimpan data ke database."]);
    }
}

$stmt->close();
$conn->close();
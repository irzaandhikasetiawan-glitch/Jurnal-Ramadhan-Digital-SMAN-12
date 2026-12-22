<?php
session_start();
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
    echo json_encode(["success" => false, "message" => "Format permintaan tidak valid."]);
    exit;
}

$role = trim($input["role"] ?? "siswa");

$host = "localhost";
$db   = "rekap_ramadhan";
$user = "root";
$pass = "";

if ($role === "admin") {
    $adminUsernameInput = trim($input["username"] ?? "");
    $adminPasswordInput = (string)($input["password"] ?? "");

    $adminUsername = "admin";
    $adminPasswordAsli = "Ramadhan2026!";

    if ($adminUsernameInput === "" || $adminPasswordInput === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Nickname/username dan password admin wajib diisi."]);
        exit;
    }

    if (strtolower($adminUsernameInput) === strtolower($adminUsername) && hash_equals($adminPasswordAsli, $adminPasswordInput)) {
        session_regenerate_id(true);
        $_SESSION["is_admin"] = true;
        $_SESSION["admin_user"] = $adminUsername;
        echo json_encode([
            "success" => true,
            "role" => "admin",
            "redirect" => "rekap.html",
            "message" => "Login admin berhasil."
        ]);
        exit;
    }

    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Nickname/username atau password admin salah."]);
    exit;
}

$nickname = trim($input["nickname"] ?? "");
$nisn = trim($input["nisn"] ?? "");

if ($nickname === "" || $nisn === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Nickname dan NISN wajib diisi."]);
    exit;
}

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Koneksi database gagal. Pastikan MySQL aktif."]);
    exit;
}

$stmt = $conn->prepare(
    "SELECT id, nickname, nisn, kelas FROM siswa WHERE LOWER(TRIM(nickname)) = LOWER(TRIM(?)) AND TRIM(nisn) = TRIM(?) LIMIT 1"
);
if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Tabel siswa belum ditemukan di database rekap_ramadhan."]);
    $conn->close();
    exit;
}

$stmt->bind_param("ss", $nickname, $nisn);
$stmt->execute();
$result = $stmt->get_result();
$dataSiswa = $result->fetch_assoc();

$stmt->close();
$conn->close();

if (!$dataSiswa) {
    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Nickname atau NISN tidak cocok dengan data siswa."]);
    exit;
}

session_regenerate_id(true);
$_SESSION["is_admin"] = false;
$_SESSION["siswa_id"] = $dataSiswa["id"];
$_SESSION["siswa_nickname"] = $dataSiswa["nickname"];
$_SESSION["siswa_kelas"] = $dataSiswa["kelas"];

echo json_encode([
    "success" => true,
    "role" => "siswa",
    "nickname" => $dataSiswa["nickname"],
    "kelas" => $dataSiswa["kelas"],
    "redirect" => "index.html",
    "message" => "Login siswa berhasil."
]);
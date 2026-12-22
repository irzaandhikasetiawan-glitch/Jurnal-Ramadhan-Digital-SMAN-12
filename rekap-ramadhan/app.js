document.addEventListener("DOMContentLoaded", () => {
  const formLoginSiswa = document.getElementById("formLoginSiswa");
  const formKunciAdmin = document.getElementById("formKunciAdmin");
  const areaKunciAdmin = document.getElementById("areaKunciAdmin");
  const areaKontenAdmin = document.getElementById("areaKontenAdmin");
  const formIbadah = document.getElementById("formIbadah");
  const pesan = document.getElementById("pesan");
  const btnLogoutSiswa = document.getElementById("btnLogoutSiswa");
  const skorSholat = document.getElementById("skorSholat");

  const filterKelasSelect = document.getElementById("filterKelasSelect");
  const filterSiswaSelect = document.getElementById("filterSiswaSelect");
  const filterHariRamadhan = document.getElementById("filterHariRamadhan");
  const tglAwalRamadhan = document.getElementById("tglAwalRamadhan");
  const ringkasanKelasBox = document.getElementById("ringkasanKelasBox");
  const detailSiswaBox = document.getElementById("detailSiswaBox");

  let dataRekapCache = [];

  function perbaruiSkorSholat() {
    if (!skorSholat) return;
    const jumlah = document.querySelectorAll('input[name="wajib"]:checked').length;
    skorSholat.textContent = `${jumlah} / 5 Sholat`;
  }

  document.querySelectorAll('input[name="wajib"]').forEach((cb) => {
    cb.addEventListener("change", perbaruiSkorSholat);
  });

  if (btnLogoutSiswa) {
    btnLogoutSiswa.addEventListener("click", () => {
      localStorage.removeItem("userRole");
      localStorage.removeItem("siswaNickname");
      localStorage.removeItem("siswaKelas");
      window.location.href = "login.html";
    });
  }

  if (filterHariRamadhan) {
    for (let h = 1; h <= 30; h++) {
      const opt = document.createElement("option");
      opt.value = String(h);
      opt.textContent = `Hari ke-${h}`;
      filterHariRamadhan.appendChild(opt);
    }
  }

  function getTanggalHariIni() {
    const now = new Date();
    const tahun = now.getFullYear();
    const bulan = String(now.getMonth() + 1).padStart(2, "0");
    const hari = String(now.getDate()).padStart(2, "0");
    return `${tahun}-${bulan}-${hari}`;
  }

  function hitungHariRamadhan(tanggalStr, awalStr) {
    if (!tanggalStr || !awalStr) return "-";
    const [y1, m1, d1] = awalStr.split("-").map(Number);
    const [y2, m2, d2] = tanggalStr.split("-").map(Number);
    if (!y1 || !y2) return "-";

    const utcAwal = Date.UTC(y1, m1 - 1, d1);
    const utcTgl = Date.UTC(y2, m2 - 1, d2);
    const selisihHari = Math.floor((utcTgl - utcAwal) / (1000 * 60 * 60 * 24)) + 1;
    if (selisihHari < 1 || selisihHari > 30) return "-";
    return selisihHari;
  }

  function tampilkanPesan(teks, isSukses = false) {
    if (!pesan) return;
    pesan.textContent = teks;
    if (isSukses) {
      pesan.classList.add("sukses");
    } else {
      pesan.classList.remove("sukses");
    }
  }

  function escapeHtml(teks) {
    return String(teks ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isiOpsiFilter(rows) {
    if (!filterKelasSelect || !filterSiswaSelect) return;

    const kelasDipilih = filterKelasSelect.value;
    const siswaDipilih = filterSiswaSelect.value;

    const daftarKelas = Array.from(
      new Set(rows.map((r) => (r.kelas || "").trim()).filter(Boolean))
    ).sort();

    filterKelasSelect.innerHTML = '<option value="">Semua Kelas</option>';
    daftarKelas.forEach((kls) => {
      const opt = document.createElement("option");
      opt.value = kls;
      opt.textContent = kls;
      if (kls === kelasDipilih) opt.selected = true;
      filterKelasSelect.appendChild(opt);
    });

    const kandidatSiswa = kelasDipilih
      ? rows.filter((r) => (r.kelas || "").trim() === kelasDipilih)
      : rows;

    const daftarSiswa = Array.from(
      new Set(kandidatSiswa.map((r) => (r.nama || "").trim()).filter(Boolean))
    ).sort();

    filterSiswaSelect.innerHTML = '<option value="">Semua Siswa</option>';
    daftarSiswa.forEach((nm) => {
      const opt = document.createElement("option");
      opt.value = nm;
      opt.textContent = nm;
      if (nm === siswaDipilih) opt.selected = true;
      filterSiswaSelect.appendChild(opt);
    });
  }

  function perbaruiRingkasanKelas(rows) {
    if (!ringkasanKelasBox) return;
    if (!rows.length) {
      ringkasanKelasBox.innerHTML = "";
      return;
    }

    const petaKelas = new Map();
    rows.forEach((r) => {
      const kls = (r.kelas || "-").trim();
      const nm = (r.nama || "").trim().toLowerCase();
      if (!petaKelas.has(kls)) {
        petaKelas.set(kls, { laporan: 0, siswaSet: new Set() });
      }
      const info = petaKelas.get(kls);
      info.laporan += 1;
      if (nm) info.siswaSet.add(nm);
    });

    const items = Array.from(petaKelas.entries())
      .map(
        ([kls, info]) =>
          `<span class="check-pill">` +
          `<strong>${escapeHtml(kls)}</strong>: ${info.laporan} laporan (${info.siswaSet.size} siswa)` +
          `</span>`
      )
      .join("");

    ringkasanKelasBox.innerHTML = `<label>Ringkasan Per Kelas</label><div class="chip-list">${items}</div>`;
  }

  function perbaruiDetailSiswa(namaSiswa, rowsSiswa) {
    if (!detailSiswaBox) return;
    if (!namaSiswa) {
      detailSiswaBox.innerHTML = "";
      return;
    }

    const totalTarawihYa = rowsSiswa.filter((r) => (r.tarawih || "") === "Ya").length;
    const totalTadarus = rowsSiswa.filter((r) => (r.tadarus || "").trim() !== "").length;
    const kelasSiswa = rowsSiswa[0]?.kelas || "-";

    detailSiswaBox.innerHTML = `
      <div class="bento-card" style="padding:16px 18px;">
        <div style="font-weight:700;color:#34d399;margin-bottom:6px;font-size:14px;">
          Detail Spesifik Siswa: ${escapeHtml(namaSiswa)} (${escapeHtml(kelasSiswa)})
        </div>
        <div style="font-size:13px;color:#cbd5e1;">
          Total Laporan: <strong>${rowsSiswa.length}</strong> hari &bull;
          Tarawih "Ya": <strong>${totalTarawihYa}</strong> hari &bull;
          Tercatat Tadarus: <strong>${totalTadarus}</strong> hari
        </div>
      </div>
    `;
  }

  function perbaruiStatistik(rows) {
    const elLaporan = document.getElementById("statTotalLaporan");
    const elSiswa = document.getElementById("statTotalSiswa");
    const elKelas = document.getElementById("statTotalKelas");
    if (!elLaporan || !elSiswa || !elKelas) return;

    const unikSiswa = new Set(rows.map((r) => (r.nama || "").trim().toLowerCase()).filter(Boolean));
    const unikKelas = new Set(rows.map((r) => (r.kelas || "").trim().toLowerCase()).filter(Boolean));

    elLaporan.textContent = String(rows.length);
    elSiswa.textContent = String(unikSiswa.size);
    elKelas.textContent = String(unikKelas.size);
  }

  function renderTabelRekap(rows) {
    const tbody = document.getElementById("tabelRekap");
    if (!tbody) return;

    if (!Array.isArray(rows) || rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">Tidak ada data yang cocok atau belum ada laporan masuk.</td></tr>';
      return;
    }

    const awalStr = tglAwalRamadhan ? tglAwalRamadhan.value : "";

    tbody.innerHTML = "";
    rows.forEach((item) => {
      const hariKe = hitungHariRamadhan(item.tanggal, awalStr);
      const labelHari = hariKe === "-" ? "-" : `Hari ke-${hariKe}`;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapeHtml(labelHari)}</td>
        <td>${escapeHtml(item.nama)}</td>
        <td>${escapeHtml(item.kelas)}</td>
        <td>${escapeHtml(item.tanggal)}</td>
        <td>${escapeHtml(item.sholat_wajib || "-")}</td>
        <td>${escapeHtml(item.tarawih || "-")}</td>
        <td>${escapeHtml(item.tadarus || "-")}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function terapkanFilterRekap() {
    const kelasPilih = filterKelasSelect ? filterKelasSelect.value : "";
    const siswaPilih = filterSiswaSelect ? filterSiswaSelect.value : "";
    const hariPilih = filterHariRamadhan ? filterHariRamadhan.value : "";
    const awalStr = tglAwalRamadhan ? tglAwalRamadhan.value : "";

    const hasilFilter = dataRekapCache.filter((item) => {
      const cocokKelas = !kelasPilih || (item.kelas || "").trim() === kelasPilih;
      const cocokSiswa = !siswaPilih || (item.nama || "").trim() === siswaPilih;
      const hariItem = String(hitungHariRamadhan(item.tanggal, awalStr));
      const cocokHari = !hariPilih || hariItem === hariPilih;
      return cocokKelas && cocokSiswa && cocokHari;
    });

    perbaruiStatistik(hasilFilter);
    perbaruiRingkasanKelas(hasilFilter);
    if (siswaPilih) {
      const semuaDataSiswa = dataRekapCache.filter((r) => (r.nama || "").trim() === siswaPilih);
      perbaruiDetailSiswa(siswaPilih, semuaDataSiswa);
    } else {
      perbaruiDetailSiswa("", []);
    }
    renderTabelRekap(hasilFilter);
  }

  async function muatRekapAdmin() {
    const tbody = document.getElementById("tabelRekap");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">Memuat data...</td></tr>';

    try {
      const res = await fetch("ambil.php", { credentials: "same-origin" });
      const rawText = await res.text();

      let hasil;
      try {
        hasil = JSON.parse(rawText);
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#fb7185;">Respons server tidak valid saat mengambil data.</td></tr>';
        return;
      }

      if (res.status === 401 || !hasil.success) {
        sessionStorage.removeItem("adminVerified");
        if (areaKontenAdmin) areaKontenAdmin.style.display = "none";
        if (areaKunciAdmin) areaKunciAdmin.style.display = "block";
        tampilkanPesan(hasil.message || "Silakan masukkan nickname dan password admin.");
        tbody.innerHTML = `<tr><td colspan="7">${escapeHtml(hasil.message || "Belum login admin.")}</td></tr>`;
        return;
      }

      dataRekapCache = Array.isArray(hasil.data) ? hasil.data : [];
      isiOpsiFilter(dataRekapCache);
      terapkanFilterRekap();
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#fb7185;">Gagal menghubungi server untuk mengambil data.</td></tr>';
    }
  }

  if (formLoginSiswa) {
    formLoginSiswa.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nickname = document.getElementById("nickname").value.trim();
      const nisn = document.getElementById("nisn").value.trim();
      tampilkanPesan("Memeriksa akun siswa...", true);

      try {
        const res = await fetch("login.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ role: "siswa", nickname, nisn }),
        });

        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch (parseErr) {
          tampilkanPesan("Respons server tidak valid. Pastikan file dibuka lewat http://localhost/...");
          return;
        }

        if (!data.success) {
          tampilkanPesan(data.message || "Login gagal.");
          return;
        }

        localStorage.setItem("userRole", "siswa");
        localStorage.setItem("siswaNickname", data.nickname || nickname);
        localStorage.setItem("siswaKelas", data.kelas || "");
        window.location.href = data.redirect || "index.html";
      } catch (err) {
        tampilkanPesan("Gagal menghubungi server login. Pastikan Apache dan MySQL menyala.");
      }
    });
  }

  if (areaKunciAdmin && areaKontenAdmin) {
    areaKunciAdmin.style.display = "block";
    areaKontenAdmin.style.display = "none";

    if (sessionStorage.getItem("adminVerified") === "true") {
      areaKunciAdmin.style.display = "none";
      areaKontenAdmin.style.display = "block";
      muatRekapAdmin();
    }
  }

  if (formKunciAdmin) {
    formKunciAdmin.addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("adminUser").value.trim();
      const password = document.getElementById("adminPass").value;
      tampilkanPesan("Memverifikasi nickname dan password admin...", true);

      try {
        const res = await fetch("login.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ role: "admin", username, password }),
        });

        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch (parseErr) {
          tampilkanPesan("Respons server tidak valid saat verifikasi admin.");
          return;
        }

        if (data.success) {
          sessionStorage.setItem("adminVerified", "true");
          if (areaKunciAdmin) areaKunciAdmin.style.display = "none";
          if (areaKontenAdmin) areaKontenAdmin.style.display = "block";
          tampilkanPesan("", false);
          muatRekapAdmin();
        } else {
          tampilkanPesan(data.message || "Nickname atau password admin salah.");
        }
      } catch (err) {
        tampilkanPesan("Gagal memverifikasi password.");
      }
    });
  }

  const namaInput = document.getElementById("nama");
  const kelasInput = document.getElementById("kelas");
  const tanggalInput = document.getElementById("tanggal");
  const savedNickname = localStorage.getItem("siswaNickname");
  const savedKelas = localStorage.getItem("siswaKelas");

  if (namaInput && savedNickname && !namaInput.value) {
    namaInput.value = savedNickname;
  }
  if (kelasInput && savedKelas && !kelasInput.value) {
    kelasInput.value = savedKelas;
  }
  if (tanggalInput && !tanggalInput.value) {
    tanggalInput.value = getTanggalHariIni();
  }

  if (formIbadah) {
    formIbadah.addEventListener("submit", async (e) => {
      e.preventDefault();

      const wajibTerpilih = Array.from(
        document.querySelectorAll('input[name="wajib"]:checked')
      ).map((el) => el.value);

      const payload = {
        nama: document.getElementById("nama").value.trim(),
        kelas: document.getElementById("kelas").value.trim(),
        tanggal: document.getElementById("tanggal").value,
        sholat_wajib: wajibTerpilih.join(", "),
        tarawih: document.getElementById("tarawih").value,
        tadarus: document.getElementById("tadarus").value.trim(),
        catatan: document.getElementById("catatan").value.trim(),
      };

      try {
        const res = await fetch("simpan.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });

        const rawText = await res.text();
        const data = JSON.parse(rawText);

        tampilkanPesan(data.message || "Data berhasil diproses.", Boolean(data.success));
        if (data.success) {
          formIbadah.reset();
          if (namaInput && savedNickname) namaInput.value = savedNickname;
          if (kelasInput && savedKelas) kelasInput.value = savedKelas;
          if (tanggalInput) tanggalInput.value = getTanggalHariIni();
          perbaruiSkorSholat();
        }
      } catch (err) {
        tampilkanPesan("Gagal mengirim data. Pastikan server PHP dan database aktif.");
      }
    });
  }

  if (filterKelasSelect) {
    filterKelasSelect.addEventListener("change", () => {
      if (filterSiswaSelect) filterSiswaSelect.value = "";
      isiOpsiFilter(dataRekapCache);
      terapkanFilterRekap();
    });
  }

  if (filterSiswaSelect) {
    filterSiswaSelect.addEventListener("change", terapkanFilterRekap);
  }

  if (filterHariRamadhan) {
    filterHariRamadhan.addEventListener("change", terapkanFilterRekap);
  }

  if (tglAwalRamadhan) {
    tglAwalRamadhan.addEventListener("change", terapkanFilterRekap);
  }
});
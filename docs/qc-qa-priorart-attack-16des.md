# QC+QA — Tabel prior-art + video serangan (16 Des 2026 malam)

Ruang lingkup: commit `6ac8827` (tabel prior-art + tabel tx di README dan
`docs/paket-submit.md`), commit `6b046a5` (video serangan
`docs/demo-family-attack.mp4`), dan penyisipan link video serangan ke
halaman pertama README (bullet demo + judge path langkah 2) dan paket
submit (Proof, tabel tautan, judge path, batas klaim). Tanpa kirim pihak
luar, tanpa belanja, tanpa mainnet, JejakPanen tidak diganggu.

## Vonis

**QC GO, QA PASS.** Tidak ada temuan Critical/High/Medium. Satu catatan
Low: panel eksternal malam ini memberi satu NO baru (Groq) — itu vonis
pasar/ambang, bukan cacat QC/QA; lihat
`docs/panel-judgement-priorart-attack-16des.md`.

## QC

- **Prior-art bersumber, tanpa klaim pertama/unik.** Lima tautan sumber
  (Lifeboat, Family Haven, Perch, Nido, Volta Circuit) identik di README
  dan paket, semuanya HTTP 200 saat diprobe. Frasa "does not claim to be
  the first or only family/guardian wallet" ada di kedua file; pemindaian
  kata first/only/unique/pertama/unik di konteks family/guardian/deepfake
  tidak menemukan klaim kebaruan — sisanya pemakaian teknis biasa
  ("plain-account-only", "safeword only opens a request").
- **Tabel tx cocok bukti.** Semua hash 64-hex di tabel tx README/paket ada
  di `docs/family-e2e-v3.md` atau `docs/family-prod-delay-e2e.md`; hash
  README lain (7fff9843, 42a3401a, 592fc0aa, 80ad8ad1, d9e27600) adalah
  tabel kill-gate v1 dan cocok `docs/family-e2e.md`. Penolakan simulasi
  (#6/#8/#9/#10/#16/#17) dinyatakan tanpa tx, tidak diklaim sebagai tx.
- **Video frame (OCR 14 frame, 2–79 dtk).** Kartu pembuka berlabel
  "SIMULATED CALL … Everything after this card is the real testnet screen
  recording"; label persisten "STELLAR TESTNET - DEMO DELAY 60s
  (PRODUCTION ≥1H) - REAL RECORDING, WAITS CUT" terlihat; popup Freighter
  Confirm Transaction (Test Net) saat veto guardian 3; status Pending
  execute-disabled → Vetoed dengan subtitle jujur "execute after veto is
  rejected by the contract (#9, simulation-verified)"; delay terlihat
  berjalan "(Wait cut.)"; Executed tepat 1 XLM; timeline menampilkan tx
  veto 35d23c02… dan execute b879e233…; kartu akhir jujur ("Testnet demo
  — no real users yet… Two guardians fooled at once still win. The
  safeword is a shared secret, not identity proof."). ffprobe: H.264
  1280×720, 80,56 dtk — cocok klaim 80,6 dtk. Alamat yang terlihat hanya
  alamat publik G…; field safeword termask; tidak ada secret di frame.
- **Secret scan.** Pola secret Stellar (S + 55 base32), `sk-`, `ghp_`,
  AKIA, dan private-key header: nol hasil di seluruh file ter-track dan
  di dokumen yang diedit malam ini.

## QA

- Probe HTTP 200: Pages `family.html`, `demo-family-attack.mp4`
  (3.731.630 byte), `demo-family-v3.mp4`, repo GitHub, dan kelima tautan
  prior-art.
- Video Pages **byte-identik** repo: sha256
  `b41f3578f07f08ea61ef97b3d7efb01964f539b9deb06f14a9ad5004ad1bb1c9`,
  `cmp` bersih.
- Fresh clone publik (HEAD `6b046a5`): `cargo test` family-vault
  **28/28 hijau** (target dir bersama dipakai ulang karena /tmp tmpfs
  512 MB penuh pada percobaan pertama — kegagalan ruang disk, bukan kode;
  clone dibersihkan sesudahnya).
- README publik sebelum push malam ini belum memuat link video serangan
  (selisih byte persis edit lokal) — ditutup commit malam ini; verifikasi
  ulang Pages/raw sesudah push ada di laporan PM.

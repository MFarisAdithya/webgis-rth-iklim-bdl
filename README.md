# WebGIS Dinamis — Pulau Panas Kota (LST) & Prioritas RTH Kota Bandar Lampung (Kelompok IK-04)

**Judul Proyek:** *Analisis Dinamika Pulau Panas Kota (Suhu Permukaan & Defisit Vegetasi) serta Penentuan Prioritas Penambahan Ruang Terbuka Hijau (RTH) per Kecamatan di Kota Bandar Lampung*

**Anggota Kelompok IK-04 (S1 Ilmu Komputer — Universitas Lampung):**
- M. Faris Adithya (`2417051046`)
- Keisha Aurel Ratu Assyifa (`2417051015`)
- Feny Adria Marshela (`2417051010`)

## Arsitektur Tech Stack (5 Komponen)
1. **Development Workbench (`QGIS`):** Pengolahan citra Landsat 9 (`ST_B10` cloud-masked `>=27°C`, `NDVI`, `NDBI`), *Zonal Statistics* 20 kecamatan, *Weighted Overlay* (`0.25*LST + 0.30*Defisit_NDVI + 0.25*NDBI + 0.20*Kepadatan`), dan 5 Print Layout P1–P6.
2. **Spatial Database (`server/database/iklim_db.json` & skema `server/schema_postgis.sql`):** Penyimpanan data geospasial & runtun waktu iklim bulanan.
3. **Backend API Server (`server/server.js` — Node.js):** Menyediakan endpoint RESTful GeoJSON & JSON (`/api/geojson/:nama`, `/api/iklim/periodes`, `POST /api/iklim/periode`, `DELETE /api/iklim/periode/:periode`, `POST /api/rth`).
4. **Web Input (`index.html`):** Form input periode iklim baru (`2026-11`) & klik peta untuk menambah titik RTH eksisting.
5. **Web Display (`Leaflet.js`):** Peta interaktif P1–P6 dengan klasifikasi *Natural Breaks (Jenks)*, *Equal Interval*, Time-Slider 10+ periode, dan Grafik Tren.

## Cara Menjalankan (Mode Demo Lengkap dengan Backend API)
```bash
node server/server.js
```
Lalu buka **http://localhost:3000** di browser (indikator kanan atas bertuliskan **API Backend: Aktif**).
*(Jika dibuka langsung via GitHub Pages tanpa server Node.js, aplikasi otomatis berjalan dalam **Mode Statis** dan tetap mendukung demo input periode baru via `localStorage`.)*

## Skenario Demo Presentasi UAS (1 Menit)
1. Tunjukkan layer **P5 - Iklim Dinamis** dan geser **Time-Slider** (`2026-01` s/d `2026-10`) untuk memperlihatkan perubahan suhu/hujan per kecamatan serta **Grafik Tren**.
2. Klik tombol **+ Input Periode Baru (Demo UAS)** di kanan atas $\rightarrow$ klik **Isi Cepat Contoh Nov 2026** $\rightarrow$ klik **Simpan & Perbarui Peta**.
3. Tunjukkan periode **`2026-11`** otomatis masuk ke Time-Slider, peta koroplet langsung berubah warna, dan titik baru muncul pada Grafik Tren.

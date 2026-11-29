-- Skema Database Spasial PostgreSQL + PostGIS (Referensi Arsitektur WebGIS Dinamis)
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS kecamatan_bdl (
    kode_kec VARCHAR(16) PRIMARY KEY,
    nama_kecamatan VARCHAR(80) NOT NULL,
    tipologi VARCHAR(60),
    luas_km2 NUMERIC(10, 4),
    jumlah_penduduk INTEGER,
    kepadatan_km2 NUMERIC(10, 2),
    ndvi_mean NUMERIC(8, 5),
    ndbi_mean NUMERIC(8, 5),
    lst_mean NUMERIC(8, 4),
    skor_rth NUMERIC(8, 5),
    kelas_prioritas VARCHAR(30),
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL
);

CREATE TABLE IF NOT EXISTS iklim_bulanan (
    id SERIAL PRIMARY KEY,
    periode CHAR(7) NOT NULL, -- format YYYY-MM
    nama_kecamatan VARCHAR(80) NOT NULL,
    suhu_permukaan_c NUMERIC(6, 2) NOT NULL,
    suhu_udara_era5_c NUMERIC(6, 2),
    curah_hujan_mm NUMERIC(8, 2) NOT NULL,
    sumber VARCHAR(160) DEFAULT 'Input WebGIS / ERA5-Land',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (periode, nama_kecamatan)
);

CREATE TABLE IF NOT EXISTS titik_rth_eksisting (
    id_rth VARCHAR(20) PRIMARY KEY,
    nama_rth VARCHAR(120) NOT NULL,
    jenis_rth VARCHAR(60) NOT NULL,
    kecamatan VARCHAR(80) NOT NULL,
    estimasi_luas_ha NUMERIC(8, 2),
    sumber VARCHAR(120) DEFAULT 'Web Input / Digitasi 2026',
    geom GEOMETRY(Point, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_kecamatan_geom ON kecamatan_bdl USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_rth_geom ON titik_rth_eksisting USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_iklim_periode ON iklim_bulanan (periode);

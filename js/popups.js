import { ekstrakNilai, FIELD_NAMA_JALAN, labelKelasJalan, labelKelasPrioritas } from "./symbology.js";

function formatKoordinat(val) {
    if (val === null || val === undefined || val === "") return "-";
    const num = Number(val);
    return Number.isNaN(num) ? val : num.toFixed(6);
}

function formatNilaiRTH(val, decimals = 4) {
    if (val === null || val === undefined || val === "") return "-";
    const num = Number(val);
    if (Number.isNaN(num)) return val;
    if (Number.isInteger(num)) return num.toLocaleString("id-ID");
    return Number(num.toFixed(decimals)).toString();
}

export function pasangPopup(feature, layer) {
    const props = feature.properties || {};
    const baris = Object.entries(props)
        .filter(([, v]) => v !== null && v !== undefined && v !== "")
        .map(([k, v]) => `<tr><td style="padding-right:8px;"><strong>${k}</strong></td><td>${v}</td></tr>`)
        .join("");

    if (baris) {
        layer.bindPopup(`<table style="font-size:12px;border-collapse:collapse;">${baris}</table>`);
    }
}

export function pasangPopupJalan(feature, layer) {
    const p = feature.properties || {};
    const namaJalan = ekstrakNilai(p, FIELD_NAMA_JALAN) || "Jalan Pendukung";
    const kelasHierarki = labelKelasJalan(p);
    const panjang = p.panjang_m ? `${Number(p.panjang_m).toLocaleString("id-ID")} m` : "-";

    layer.bindPopup(`
        <table style="font-size:12px;border-collapse:collapse;line-height:1.5;">
          <tr><td style="padding-right:8px;"><strong>Nama Jalan</strong></td><td>${namaJalan}</td></tr>
          <tr><td style="padding-right:8px;"><strong>Kelas Hierarki</strong></td><td>${kelasHierarki}</td></tr>
          <tr><td style="padding-right:8px;"><strong>Panjang Segmen</strong></td><td>${panjang}</td></tr>
        </table>
    `);
}

export function pasangPopupTipologi(feature, layer) {
    const p = feature.properties || {};
    const kecamatan = p.NAMOBJ || p.WADMKC || "-";
    const kode = p.KDCPUM || "-";
    const kota = p.WADMKK || "Kota Bandar Lampung";
    const provinsi = p.WADMPR || "Lampung";
    const luasKm2 = p.LUASWH !== undefined && p.LUASWH !== null
        ? `${Number(p.LUASWH).toFixed(2)} km&sup2;`
        : "-";
    const tipologi = p.Tipologi || "-";

    layer.bindPopup(`
        <table style="font-size:12px;border-collapse:collapse;line-height:1.5;">
            <tr><td style="padding-right:10px;"><strong>Kecamatan</strong></td><td>${kecamatan}</td></tr>
            <tr><td style="padding-right:10px;"><strong>Kode Wilayah</strong></td><td>${kode}</td></tr>
            <tr><td style="padding-right:10px;"><strong>Kota / Provinsi</strong></td><td>${kota}, ${provinsi}</td></tr>
            <tr><td style="padding-right:10px;"><strong>Luas Wilayah</strong></td><td>${luasKm2}</td></tr>
            <tr><td style="padding-right:10px;"><strong>Tipologi (P2)</strong></td><td>${tipologi}</td></tr>
        </table>
    `);
}

export function pasangPopupP3(feature, layer, fokus = "NDVI") {
    const p = feature.properties || {};
    const kecamatan = p.NAMOBJ || p.WADMKC || "-";
    const luasKm2 = p.LUASWH !== undefined && p.LUASWH !== null
        ? `${Number(p.LUASWH).toFixed(2)} km&sup2;`
        : "-";

    layer.bindPopup(`
        <div style="font-size:12px;line-height:1.5;min-width:220px;">
            <div style="font-weight:700;color:#1e3a8a;margin-bottom:4px;">Kec. ${kecamatan} (${fokus})</div>
            <table style="width:100%;font-size:12px;border-collapse:collapse;">
                <tr><td style="padding-right:10px;"><strong>Luas Wilayah</strong></td><td>${luasKm2}</td></tr>
                <tr><td style="padding-right:10px;"><strong>Indeks Vegetasi (NDVI)</strong></td><td>${formatNilaiRTH(p.ndvi_mean, 4)}</td></tr>
                <tr><td style="padding-right:10px;"><strong>Lahan Terbangun (NDBI)</strong></td><td>${formatNilaiRTH(p.ndbi_mean, 4)}</td></tr>
                <tr><td style="padding-right:10px;"><strong>Jumlah Penduduk</strong></td><td>${formatNilaiRTH(p.jumlah_penduduk, 0)} jiwa</td></tr>
                <tr><td style="padding-right:10px;"><strong>Kepadatan Penduduk</strong></td><td>${formatNilaiRTH(p.kepadatan_km2, 0)} jiwa/km&sup2;</td></tr>
            </table>
        </div>
    `);
}

export function pasangPopupPrioritasRTH(feature, layer, breaksPrioritas = []) {
    const p = feature.properties || {};
    const kecamatan = p.NAMOBJ || p.WADMKC || "-";
    const kelas = p.kelas_prioritas || labelKelasPrioritas(p.skor_rth, breaksPrioritas);

    const baris = [
        ["Kecamatan", kecamatan],
        ["Tipologi", p.Tipologi || "-"],
        ["Suhu Permukaan (LST)", `${formatNilaiRTH(p.lst_mean, 2)} &deg;C`],
        ["Indeks Vegetasi (NDVI)", formatNilaiRTH(p.ndvi_mean, 4)],
        ["Lahan Terbangun (NDBI)", formatNilaiRTH(p.ndbi_mean, 4)],
        ["Kepadatan Penduduk", `${formatNilaiRTH(p.kepadatan_km2, 0)} jiwa/km&sup2;`],
        ["Skor Prioritas RTH", `<strong>${formatNilaiRTH(p.skor_rth, 4)}</strong>`],
        ["Kelas Prioritas (Jenks)", `<strong>${kelas}</strong>`]
    ]
        .map(
            ([label, nilai]) =>
                `<tr><td style="padding-right:10px;"><strong>${label}</strong></td><td>${nilai}</td></tr>`
        )
        .join("");

    layer.bindPopup(`
        <div style="font-size:12px;min-width:240px;">
            <div style="font-weight:700;color:#991b1b;margin-bottom:4px;">P4 &mdash; Prioritas Pengembangan RTH</div>
            <table style="width:100%;font-size:12px;border-collapse:collapse;line-height:1.45;">${baris}</table>
            <div style="margin-top:6px;padding-top:4px;border-top:1px solid #e2e8f0;font-size:10.5px;color:#475569;">
                Bobot: 25% LST + 30% Defisit NDVI + 25% NDBI + 20% Kepadatan
            </div>
        </div>
    `);
}

export function pasangPopupTitikRTH(feature, layer) {
    const p = feature.properties || {};
    const lat = p.lat !== undefined ? Number(p.lat).toFixed(5) : "-";
    const lng = p.lng !== undefined ? Number(p.lng).toFixed(5) : "-";
    const luas = p.estimasi_luas_ha !== undefined ? `${Number(p.estimasi_luas_ha).toFixed(2)} Ha` : "-";

    layer.bindPopup(`
        <div style="font-size:12px;min-width:225px;line-height:1.45;">
            <div style="font-weight:700;color:#15803d;margin-bottom:4px;">${p.id_rth || "RTH"} &mdash; ${p.nama_rth || "Ruang Terbuka Hijau"}</div>
            <table style="width:100%;font-size:12px;border-collapse:collapse;">
                <tr><td style="padding-right:8px;"><strong>Jenis RTH</strong></td><td>${p.jenis_rth || "-"}</td></tr>
                <tr><td style="padding-right:8px;"><strong>Kecamatan</strong></td><td>${p.kecamatan || "-"}</td></tr>
                <tr><td style="padding-right:8px;"><strong>Estimasi Luas</strong></td><td>${luas}</td></tr>
                <tr><td style="padding-right:8px;"><strong>Koordinat</strong></td><td>${lat}, ${lng}</td></tr>
                <tr><td style="padding-right:8px;"><strong>Sumber</strong></td><td>${p.sumber || "Digitasi Citra & OSM"}</td></tr>
            </table>
        </div>
    `);
}

export function pasangPopupIklimP5(feature, layer, onSelectKecamatan) {
    const p = feature.properties || {};
    const kecamatan = p.NAMOBJ || p.WADMKC || "-";
    const lst = p.suhu_permukaan_c !== null && p.suhu_permukaan_c !== undefined
        ? `${Number(p.suhu_permukaan_c).toFixed(2)} &deg;C`
        : "-";
    const era = p.suhu_udara_era5_c !== null && p.suhu_udara_era5_c !== undefined
        ? `${Number(p.suhu_udara_era5_c).toFixed(2)} &deg;C`
        : "-";
    const hujan = p.curah_hujan_mm !== null && p.curah_hujan_mm !== undefined
        ? `${Number(p.curah_hujan_mm).toFixed(1)} mm`
        : "-";

    layer.bindPopup(`
        <div style="font-size:12px;min-width:230px;line-height:1.45;">
            <div style="font-weight:700;color:#991b1b;margin-bottom:4px;">P5 Iklim Dinamis &mdash; Kec. ${kecamatan}</div>
            <table style="width:100%;font-size:12px;border-collapse:collapse;">
                <tr><td style="padding-right:8px;"><strong>Periode</strong></td><td>${p.periode || "-"}</td></tr>
                <tr><td style="padding-right:8px;"><strong>Suhu Permukaan</strong></td><td><strong>${lst}</strong></td></tr>
                <tr><td style="padding-right:8px;"><strong>Suhu Udara (ERA5)</strong></td><td>${era}</td></tr>
                <tr><td style="padding-right:8px;"><strong>Curah Hujan</strong></td><td>${hujan}</td></tr>
            </table>
        </div>
    `);

    if (typeof onSelectKecamatan === "function") {
        layer.on("click", () => onSelectKecamatan(kecamatan));
    }
}

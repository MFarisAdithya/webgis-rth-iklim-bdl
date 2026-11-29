import { ekstrakNilai, FIELD_NAMA_JALAN, labelKelasJalan } from "./symbology.js";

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

    layer.bindPopup(`
        <table style="font-size:12px;border-collapse:collapse;line-height:1.5;">
          <tr><td style="padding-right:8px;"><strong>Nama Jalan</strong></td><td>${namaJalan}</td></tr>
          <tr><td style="padding-right:8px;"><strong>Kelas Hierarki</strong></td><td>${kelasHierarki}</td></tr>
        </table>
    `);
}

export function pasangPopupTipologi(feature, layer) {
    const p = feature.properties || {};
    const kecamatan = p.NAMOBJ || p.WADMKC || "-";
    const kota = p.WADMKK || "-";
    const provinsi = p.WADMPR || "-";
    const panjangArea = formatKoordinat(p.SHAPE_Area);
    const panjangLength = formatKoordinat(p.SHAPE_Length);
    const tipologi = p.Tipologi || "-";

    layer.bindPopup(`
        <table style="font-size:12px;border-collapse:collapse;line-height:1.5;">
            <tr><td style="padding-right:8px;"><strong>Kecamatan</strong></td><td>${kecamatan}</td></tr>
            <tr><td style="padding-right:8px;"><strong>Kota</strong></td><td>${kota}</td></tr>
            <tr><td style="padding-right:8px;"><strong>Provinsi</strong></td><td>${provinsi}</td></tr>
            <tr><td style="padding-right:8px;"><strong>Panjang Area</strong></td><td>${panjangArea}</td></tr>
            <tr><td style="padding-right:8px;"><strong>Panjang Length</strong></td><td>${panjangLength}</td></tr>
            <tr><td style="padding-right:8px;"><strong>Tipologi</strong></td><td>${tipologi}</td></tr>
        </table>
    `);
}

export function pasangPopupPrioritasRTH(feature, layer) {
    const p = feature.properties || {};
    const kecamatan = p.NAMOBJ || p.WADMKC || "-";

    const baris = [
        ["Kecamatan", kecamatan],
        ["ndvi_mean", formatNilaiRTH(p.ndvi_mean, 4)],
        ["ndbi_mean", formatNilaiRTH(p.ndbi_mean, 4)],
        ["jumlah_penduduk", formatNilaiRTH(p.jumlah_penduduk, 0)],
        ["kepadatan_km2", formatNilaiRTH(p.kepadatan_km2, 0)],
        ["lst_mean", formatNilaiRTH(p.lst_mean, 4)],
        ["lst_min", formatNilaiRTH(p.lst_min, 4)],
        ["lst_max", formatNilaiRTH(p.lst_max, 4)],
        ["norm_lst", formatNilaiRTH(p.norm_lst, 4)],
        ["norm_ndbi", formatNilaiRTH(p.norm_ndbi, 4)],
        ["norm_padat", formatNilaiRTH(p.norm_padat, 4)],
        ["norm_ndvi", formatNilaiRTH(p.norm_ndvi, 4)],
        ["skor_rth", formatNilaiRTH(p.skor_rth, 4)]
    ]
        .map(
            ([label, nilai]) =>
                `<tr><td style="padding-right:10px;"><strong>${label}</strong></td><td>${nilai}</td></tr>`
        )
        .join("");

    layer.bindPopup(
        `<table style="font-size:12px;border-collapse:collapse;line-height:1.45;">${baris}</table>`
    );
}
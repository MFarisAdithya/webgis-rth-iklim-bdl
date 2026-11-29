export function ekstrakNilai(props = {}, kandidatField = []) {
    for (const field of kandidatField) {
        const val = props[field];
        if (val !== null && val !== undefined && String(val).trim() !== "") {
            return String(val).trim();
        }
    }
    return "";
}

export function catatNilaiUnik(geojson, namaLayer, kandidatField) {
    const setNilai = new Set();
    (geojson.features || []).forEach((f) => {
        const v = ekstrakNilai(f.properties || {}, kandidatField);
        if (v) setNilai.add(v);
    });
    console.log(`[${namaLayer}] Nilai unik terdeteksi:`, Array.from(setNilai));
}

export function getColorTipologi(tipologi) {
    switch (tipologi) {
        case "T2 - Perkotaan Padat":
            return "#e31a1c";
        case "T3 - Perkotaan Berkembang":
            return "#ff7f00";
        case "T4 - Peri-Urban":
            return "#a855f7";
        case "T5 - Perbukitan dan Vegetasi":
            return "#33a02c";
        case "T6 - Pesisir dan Industri":
            return "#1f78b4";
        default:
            return "#cccccc";
    }
}

export const FIELD_TUTUPAN = ["tl", "TL", "Kelas", "kelas", "Tutupan", "tutupan", "keterangan", "REMARK", "nama_kelas"];

export function warnaTutupanLahan(props = {}) {
    const label = ekstrakNilai(props, FIELD_TUTUPAN).toLowerCase();

    if (label.includes("hutan")) return "#14532d";
    if (label.includes("vegetasi") || label.includes("belukar") || label.includes("semak")) return "#15803d";
    if (label.includes("rumput") || label.includes("padang")) return "#84cc16";
    if (label.includes("rawa")) return "#0d9488";
    if (label.includes("pertanian") || label.includes("sawah") || label.includes("kebun") || label.includes("ladang")) return "#eab308";
    if (label.includes("terbuka") || label.includes("kosong")) return "#d97706";
    if (label.includes("terbangun") || label.includes("permukiman") || label.includes("bangunan")) return "#dc2626";
    if (label.includes("air") || label.includes("sungai") || label.includes("waduk") || label.includes("laut")) return "#0284c7";

    return "#9ca3af";
}

export const FIELD_PRIORITAS = [
    "skor_rth", "kelas_prioritas", "Kelas_Prioritas",
    "prioritas_rth", "Prioritas_RTH", "Prioritas", "prioritas",
    "Kelas", "kelas", "Kategori", "kategori", "gridcode"
];

export function warnaPrioritas(props = {}) {
    if (props.skor_rth !== undefined && props.skor_rth !== null && props.skor_rth !== "") {
        const skor = Number(props.skor_rth);
        if (!Number.isNaN(skor)) {
            if (skor >= 0.8) return "#7f1d1d";
            if (skor >= 0.6) return "#dc2626";
            if (skor >= 0.4) return "#f87171";
            if (skor >= 0.2) return "#fecaca";
            return "#fff5f5";
        }
    }

    const label = ekstrakNilai(props, FIELD_PRIORITAS).toLowerCase();
    if (label.includes("sangat tinggi") || label === "5" || label.includes("prioritas 1")) return "#7f1d1d";
    if (label.includes("tinggi") || label === "4" || label.includes("prioritas 2")) return "#dc2626";
    if (label.includes("sedang") || label === "3" || label.includes("prioritas 3")) return "#f87171";
    if (label.includes("sangat rendah") || label === "1" || label.includes("prioritas 5")) return "#fff5f5";
    if (label.includes("rendah") || label === "2" || label.includes("prioritas 4")) return "#fecaca";

    return "#fff5f5";
}

export const FIELD_JALAN = [
    "highway", "HIGHWAY", "fclass", "FCLASS",
    "Fungsi", "fungsi", "Kelas", "kelas", "REMARK", "kategori"
];

export const FIELD_NAMA_JALAN = ["name", "NAME", "NAMOBJ", "Nama_Jalan", "nama_jalan", "street", "REMARK"];

export function labelKelasJalan(props = {}) {
    const kelas = ekstrakNilai(props, FIELD_JALAN).toLowerCase();

    if (kelas === "trunk" || kelas === "trunk_link" || kelas.includes("utama") || kelas.includes("strategis")) {
        return "Jalan Utama / Koridor Strategis";
    }
    if (kelas === "primary" || kelas === "primary_link" || kelas.includes("arteri") || kelas.includes("primer")) {
        return "Jalan Arteri (Primer)";
    }
    if (kelas === "secondary" || kelas === "secondary_link" || kelas.includes("kolektor") || kelas.includes("sekunder")) {
        return "Jalan Kolektor (Sekunder)";
    }
    if (kelas === "tertiary" || kelas === "tertiary_link" || kelas.includes("tersier") || kelas.includes("penghubung")) {
        return "Jalan Penghubung (Tersier)";
    }
    if (kelas === "unclassified" || kelas.includes("lokal")) {
        return "Jalan Lokal / Penghubung Kecil";
    }
    if (kelas === "residential" || kelas.includes("lingkungan") || kelas.includes("permukiman")) {
        return "Jalan Lingkungan / Permukiman";
    }

    return ekstrakNilai(props, FIELD_JALAN) || "-";
}

export function gayaJalanPendukung(props = {}) {
    const kelas = ekstrakNilai(props, FIELD_JALAN).toLowerCase();

    if (kelas === "trunk" || kelas === "trunk_link" || kelas.includes("utama") || kelas.includes("strategis")) {
        return { color: "#7f1d1d", weight: 4.5, opacity: 0.95 };
    }
    if (kelas === "primary" || kelas === "primary_link" || kelas.includes("arteri") || kelas.includes("primer")) {
        return { color: "#ea580c", weight: 3.5, opacity: 0.92 };
    }
    if (kelas === "secondary" || kelas === "secondary_link" || kelas.includes("kolektor") || kelas.includes("sekunder")) {
        return { color: "#eab308", weight: 2.6, opacity: 0.9 };
    }
    if (kelas === "tertiary" || kelas === "tertiary_link" || kelas.includes("tersier") || kelas.includes("penghubung")) {
        return { color: "#fde047", weight: 2.0, opacity: 0.88 };
    }
    if (kelas === "unclassified" || kelas.includes("lokal")) {
        return { color: "#64748b", weight: 1.4, opacity: 0.82 };
    }
    if (kelas === "residential" || kelas.includes("lingkungan") || kelas.includes("permukiman")) {
        return { color: "#cbd5e1", weight: 1.0, opacity: 0.78 };
    }

    return { color: "#94a3b8", weight: 1.2, opacity: 0.75 };
}
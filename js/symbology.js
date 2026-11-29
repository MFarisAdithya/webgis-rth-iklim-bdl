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
    const t = String(tipologi || "").trim().toUpperCase();
    if (t.startsWith("T1")) return "#b91c1c";
    if (t.startsWith("T2")) return "#f97316";
    if (t.startsWith("T3")) return "#eab308";
    if (t.startsWith("T4")) return "#9333ea";
    if (t.startsWith("T5")) return "#16a34a";
    if (t.startsWith("T6")) return "#0284c7";
    return "#cccccc";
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

export const PALET_NDVI_5 = ["#f7fcf5", "#c7e9c0", "#74c476", "#238b45", "#00441b"];
export const PALET_NDBI_5 = ["#fff7ed", "#fed7aa", "#fb923c", "#ea580c", "#9a3412"];
export const PALET_KEPADATAN_5 = ["#f5f3ff", "#ddd6fe", "#a78bfa", "#7c3aed", "#4c1d95"];
export const PALET_PRIORITAS_5 = ["#fff5f5", "#fecaca", "#f87171", "#dc2626", "#7f1d1d"];

export const LABEL_PRIORITAS_5 = [
    "Sangat Rendah",
    "Rendah",
    "Sedang",
    "Tinggi",
    "Sangat Tinggi"
];

/**
 * Menghitung Natural Breaks (Fisher-Jenks) dengan jumlah kelas k (default 5).
 */
export function hitungJenks5(values = [], numClasses = 5) {
    const data = values
        .map((v) => Number(v))
        .filter((v) => Number.isFinite(v))
        .sort((a, b) => a - b);

    if (!data.length) return [];
    const n = data.length;
    const k = Math.min(numClasses, n);

    const lowerClassLimits = Array.from({ length: n + 1 }, () => Array(k + 1).fill(0));
    const varianceCombinations = Array.from({ length: n + 1 }, () => Array(k + 1).fill(Infinity));

    for (let i = 1; i <= k; i += 1) {
        lowerClassLimits[1][i] = 1;
        varianceCombinations[1][i] = 0;
    }

    for (let l = 2; l <= n; l += 1) {
        let sum = 0;
        let sumSq = 0;
        let w = 0;

        for (let m = 1; m <= l; m += 1) {
            const lowerIdx = l - m + 1;
            const val = data[lowerIdx - 1];
            w += 1;
            sum += val;
            sumSq += val * val;
            const variance = sumSq - (sum * sum) / w;
            const i4 = lowerIdx - 1;

            if (i4 !== 0) {
                for (let j = 2; j <= k; j += 1) {
                    if (varianceCombinations[l][j] >= variance + varianceCombinations[i4][j - 1]) {
                        lowerClassLimits[l][j] = lowerIdx;
                        varianceCombinations[l][j] = variance + varianceCombinations[i4][j - 1];
                    }
                }
            }
        }
        lowerClassLimits[l][1] = 1;
        varianceCombinations[l][1] = sumSq - (sum * sum) / w;
    }

    const classBounds = Array(k + 1).fill(0);
    classBounds[k] = data[n - 1];
    let countNum = k;
    let kIdx = n;
    while (countNum >= 2) {
        const id = lowerClassLimits[kIdx][countNum] - 2;
        classBounds[countNum - 1] = data[Math.max(0, id)];
        kIdx = lowerClassLimits[kIdx][countNum] - 1;
        countNum -= 1;
    }
    classBounds[0] = data[0];

    const breaks = [];
    for (let i = 0; i < k; i += 1) {
        breaks.push({
            index: i,
            bawah: classBounds[i],
            atas: classBounds[i + 1]
        });
    }
    return breaks;
}

export function indeksKelasJenks(val, breaks = []) {
    const num = Number(val);
    if (!Number.isFinite(num) || !breaks.length) return -1;
    for (let i = 0; i < breaks.length; i += 1) {
        const b = breaks[i];
        const isLast = i === breaks.length - 1;
        if (num <= b.atas || isLast) {
            return i;
        }
    }
    return breaks.length - 1;
}

export function warnaKoropletJenks(val, breaks = [], palette = PALET_PRIORITAS_5) {
    const idx = indeksKelasJenks(val, breaks);
    if (idx < 0) return "#cbd5e1";
    return palette[idx] || palette[palette.length - 1];
}

export function labelKelasPrioritas(val, breaks = []) {
    const idx = indeksKelasJenks(val, breaks);
    if (idx < 0) return "-";
    return LABEL_PRIORITAS_5[idx] || "-";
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
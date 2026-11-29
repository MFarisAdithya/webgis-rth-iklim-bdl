export const WARNA_SUHU_5 = [
    "#fef9c3",
    "#fde047",
    "#fb923c",
    "#ea580c",
    "#991b1b"
];

export const WARNA_HUJAN_5 = [
    "#eff6ff",
    "#bfdbfe",
    "#60a5fa",
    "#2563eb",
    "#1e3a8a"
];

export async function muatDatasetP5(url = "data/iklim_p5_2026.json") {
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Gagal memuat dataset P5 ${url} (HTTP ${res.status})`);
    }
    return res.json();
}

export function bangunFiturP5(geojsonKecamatan, periode, dataset) {
    const entri = (dataset?.periodes || []).find((p) => p.periode === periode);
    const petaData = entri?.data || {};

    return (geojsonKecamatan?.features || []).map((fitur) => {
        const nama = fitur.properties?.NAMOBJ || fitur.properties?.WADMKC || "";
        const val = petaData[nama] || {};
        return {
            ...fitur,
            properties: {
                ...fitur.properties,
                periode,
                sumber_p5: entri?.sumber || dataset?.meta?.metode || "ERA5-Land + UHI Landsat 9",
                suhu_permukaan_c: val.suhu_permukaan_c !== undefined ? Number(val.suhu_permukaan_c) : null,
                suhu_udara_era5_c: val.suhu_udara_era5_c !== undefined ? Number(val.suhu_udara_era5_c) : null,
                curah_hujan_mm: val.curah_hujan_mm !== undefined ? Number(val.curah_hujan_mm) : null
            }
        };
    });
}

export function ambilFieldVariabelP5(variabel = "suhu") {
    return variabel === "hujan" ? "curah_hujan_mm" : "suhu_permukaan_c";
}

export function ambilPaletVariabelP5(variabel = "suhu") {
    return variabel === "hujan" ? WARNA_HUJAN_5 : WARNA_SUHU_5;
}

export function hitungEqualInterval5(fiturArr = [], variabel = "suhu") {
    const field = ambilFieldVariabelP5(variabel);
    const palet = ambilPaletVariabelP5(variabel);
    const nilaiValid = fiturArr
        .map((f) => Number(f.properties?.[field]))
        .filter((n) => Number.isFinite(n));

    if (!nilaiValid.length) {
        return { min: null, max: null, breaks: [] };
    }

    const min = Math.min(...nilaiValid);
    const max = Math.max(...nilaiValid);

    if (min === max) {
        return {
            min,
            max,
            breaks: palet.map((warna, idx) => ({
                index: idx,
                bawah: min,
                atas: max,
                warna
            }))
        };
    }

    const step = (max - min) / 5;
    const breaks = [];
    for (let i = 0; i < 5; i += 1) {
        const bawah = min + i * step;
        const atas = i === 4 ? max : min + (i + 1) * step;
        breaks.push({
            index: i,
            bawah,
            atas,
            warna: palet[i]
        });
    }

    return { min, max, breaks };
}

export function warnaIklimEqualInterval(props = {}, breaks = [], variabel = "suhu") {
    const field = ambilFieldVariabelP5(variabel);
    const palet = ambilPaletVariabelP5(variabel);
    const val = Number(props[field]);
    if (!Number.isFinite(val)) return "#cbd5e1";
    if (!breaks.length) return palet[2];

    for (let i = 0; i < breaks.length; i += 1) {
        const b = breaks[i];
        const isLast = i === breaks.length - 1;
        if (val >= b.bawah && (isLast ? val <= b.atas : val < b.atas)) {
            return b.warna;
        }
    }
    return palet[breaks.length - 1];
}

export function ringkasanStatistikP5(fiturArr = [], variabel = "suhu") {
    const field = ambilFieldVariabelP5(variabel);
    const valid = fiturArr
        .map((f) => ({
            nama: f.properties?.NAMOBJ || f.properties?.WADMKC || "-",
            nilai: Number(f.properties?.[field])
        }))
        .filter((x) => Number.isFinite(x.nilai));

    if (!valid.length) return null;
    const rata = valid.reduce((a, b) => a + b.nilai, 0) / valid.length;
    const urut = [...valid].sort((a, b) => a.nilai - b.nilai);
    return {
        rata,
        terendah: urut[0],
        tertinggi: urut[urut.length - 1]
    };
}

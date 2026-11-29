const cacheIklimP5 = {};

export const WARNA_SEQUENTIAL_5 = [
    "#eff6ff",
    "#bfdbfe",
    "#60a5fa",
    "#2563eb",
    "#1e3a8a"
];

export function rentangBulan(yyyyMm) {
    const [tahun, bulan] = yyyyMm.split("-").map(Number);
    const startDate = `${tahun}-${String(bulan).padStart(2, "0")}-01`;
    const hariTerakhir = new Date(tahun, bulan, 0).getDate();
    const endDate = `${tahun}-${String(bulan).padStart(2, "0")}-${String(hariTerakhir).padStart(2, "0")}`;
    return { startDate, endDate };
}

export async function ambilIklimTitik(lat, lng, startDate, endDate) {
    const url =
        `https://archive-api.open-meteo.com/v1/archive` +
        `?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
        `&start_date=${startDate}&end_date=${endDate}` +
        `&daily=temperature_2m_mean,precipitation_sum&timezone=Asia%2FJakarta`;

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Gagal mengambil data iklim ERA5-Land (HTTP ${res.status})`);
    }
    const json = await res.json();

    const suhuArr = (json.daily?.temperature_2m_mean || []).filter((v) => v !== null);
    const hujanArr = (json.daily?.precipitation_sum || []).filter((v) => v !== null);

    const rataSuhu = suhuArr.length
        ? suhuArr.reduce((a, b) => a + b, 0) / suhuArr.length
        : null;
    const totalHujan = hujanArr.length
        ? hujanArr.reduce((a, b) => a + b, 0)
        : null;

    return { rataSuhu, totalHujan };
}

export async function ambilFiturP5(geojsonKecamatan, yyyyMm) {
    if (cacheIklimP5[yyyyMm]) {
        return cacheIklimP5[yyyyMm];
    }

    const { startDate, endDate } = rentangBulan(yyyyMm);

    const features = await Promise.all(
        geojsonKecamatan.features.map(async (fitur) => {
            const center = L.geoJSON(fitur).getBounds().getCenter();
            const iklim = await ambilIklimTitik(center.lat, center.lng, startDate, endDate);

            return {
                ...fitur,
                properties: {
                    ...fitur.properties,
                    periode: yyyyMm,
                    satuan_suhu: "C",
                    suhu_rata2_c: iklim.rataSuhu !== null ? Number(iklim.rataSuhu.toFixed(2)) : null,
                    curah_hujan_mm: iklim.totalHujan !== null ? Number(iklim.totalHujan.toFixed(1)) : null
                }
            };
        })
    );

    cacheIklimP5[yyyyMm] = features;
    return features;
}

export function hitungEqualInterval5(fiturArr = []) {
    const nilaiValid = fiturArr
        .map((f) => Number(f.properties?.suhu_rata2_c))
        .filter((n) => !Number.isNaN(n));

    if (!nilaiValid.length) {
        return { min: null, max: null, breaks: [] };
    }

    const min = Math.min(...nilaiValid);
    const max = Math.max(...nilaiValid);

    if (min === max) {
        return {
            min,
            max,
            breaks: WARNA_SEQUENTIAL_5.map((_, idx) => ({
                index: idx,
                bawah: min,
                atas: max,
                warna: WARNA_SEQUENTIAL_5[idx]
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
            warna: WARNA_SEQUENTIAL_5[i]
        });
    }

    return { min, max, breaks };
}

export function warnaIklimEqualInterval(props = {}, breaks = []) {
    const suhu = Number(props.suhu_rata2_c);
    if (Number.isNaN(suhu)) return "#cbd5e1";
    if (!breaks.length) return WARNA_SEQUENTIAL_5[2];

    for (let i = 0; i < breaks.length; i += 1) {
        const b = breaks[i];
        const isLast = i === breaks.length - 1;
        if (suhu >= b.bawah && (isLast ? suhu <= b.atas : suhu < b.atas)) {
            return b.warna;
        }
    }
    return WARNA_SEQUENTIAL_5[breaks.length - 1];
}
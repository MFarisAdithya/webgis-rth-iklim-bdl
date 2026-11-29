const LS_KEY_IKLIM = "webgis_bdl_iklim_extra_v1";
const LS_KEY_RTH = "webgis_bdl_rth_extra_v1";

export async function deteksiBackendAktif() {
    try {
        const res = await fetch("/api/health", { cache: "no-store" });
        return res.ok;
    } catch {
        return false;
    }
}

export async function ambilGeoJSON(namaLayer, backendAktif = false) {
    const url = backendAktif ? `/api/geojson/${namaLayer}` : `data/${namaLayer}.geojson`;
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Gagal memuat ${url} (HTTP ${res.status})`);
    }
    const gj = await res.json();

    if (!backendAktif && namaLayer === "p6_titik_rth") {
        try {
            const extra = JSON.parse(localStorage.getItem(LS_KEY_RTH) || "[]");
            if (extra.length) {
                gj.features = [...(gj.features || []), ...extra];
            }
        } catch {
            // abaikan jika localStorage tidak valid
        }
    }
    return gj;
}

export async function ambilDatasetIklim(backendAktif = false) {
    const url = backendAktif ? "/api/iklim/periodes" : "data/iklim_p5_2026.json";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
        throw new Error(`Gagal memuat dataset iklim (HTTP ${res.status})`);
    }
    const dataset = await res.json();

    if (!backendAktif) {
        try {
            const extraList = JSON.parse(localStorage.getItem(LS_KEY_IKLIM) || "[]");
            for (const entry of extraList) {
                const idx = dataset.periodes.findIndex((p) => p.periode === entry.periode);
                if (idx >= 0) dataset.periodes[idx] = entry;
                else dataset.periodes.push(entry);
            }
            dataset.periodes.sort((a, b) => a.periode.localeCompare(b.periode));
        } catch {
            // abaikan
        }
    }
    return dataset;
}

export async function simpanPeriodeIklim(payload, backendAktif = false) {
    if (backendAktif) {
        const res = await fetch("/api/iklim/periode", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        return json.dataset;
    }

    // Mode statis (GitHub Pages): simpan ke localStorage agar demo tetap berjalan
    const dataMap = {};
    for (const row of payload.items) {
        const suhu = Number(row.suhu_permukaan_c);
        dataMap[row.kecamatan] = {
            suhu_permukaan_c: Number(suhu.toFixed(2)),
            suhu_udara_era5_c: Number((suhu - 5.5).toFixed(2)),
            curah_hujan_mm: Number(Number(row.curah_hujan_mm).toFixed(1))
        };
    }
    const entry = {
        periode: payload.periode,
        sumber: "Web Input (Mode Statis / LocalStorage)",
        data: dataMap
    };
    const extraList = JSON.parse(localStorage.getItem(LS_KEY_IKLIM) || "[]");
    const idx = extraList.findIndex((p) => p.periode === entry.periode);
    if (idx >= 0) extraList[idx] = entry;
    else extraList.push(entry);
    localStorage.setItem(LS_KEY_IKLIM, JSON.stringify(extraList));
    return ambilDatasetIklim(false);
}

export async function hapusPeriodeDemo(periode, backendAktif = false) {
    if (backendAktif) {
        const res = await fetch(`/api/iklim/periode/${encodeURIComponent(periode)}`, { method: "DELETE" });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        return json.dataset;
    }

    const extraList = JSON.parse(localStorage.getItem(LS_KEY_IKLIM) || "[]")
        .filter((p) => p.periode !== periode);
    localStorage.setItem(LS_KEY_IKLIM, JSON.stringify(extraList));
    return ambilDatasetIklim(false);
}

export async function simpanTitikRTH(payload, backendAktif = false) {
    if (backendAktif) {
        const res = await fetch("/api/rth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        return json.feature;
    }

    const extra = JSON.parse(localStorage.getItem(LS_KEY_RTH) || "[]");
    const feat = {
        type: "Feature",
        properties: {
            id_rth: `RTH-NEW-${extra.length + 1}`,
            nama_rth: payload.nama_rth,
            jenis_rth: payload.jenis_rth,
            kecamatan: payload.kecamatan,
            estimasi_luas_ha: Number(payload.estimasi_luas_ha) || 0.5,
            lat: Number(payload.lat),
            lng: Number(payload.lng),
            sumber: "Web Input (Mode Statis / LocalStorage)"
        },
        geometry: {
            type: "Point",
            coordinates: [Number(payload.lng), Number(payload.lat)]
        }
    };
    extra.push(feat);
    localStorage.setItem(LS_KEY_RTH, JSON.stringify(extra));
    return feat;
}

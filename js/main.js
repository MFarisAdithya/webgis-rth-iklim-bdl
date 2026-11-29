import {
    catatNilaiUnik,
    FIELD_JALAN,
    FIELD_PRIORITAS,
    FIELD_TUTUPAN,
    gayaJalanPendukung,
    getColorTipologi,
    hitungJenks5,
    LABEL_PRIORITAS_5,
    PALET_KEPADATAN_5,
    PALET_NDBI_5,
    PALET_NDVI_5,
    PALET_PRIORITAS_5,
    warnaKoropletJenks,
    warnaTutupanLahan
} from "./symbology.js";
import {
    pasangPopup,
    pasangPopupIklimP5,
    pasangPopupJalan,
    pasangPopupP3,
    pasangPopupPrioritasRTH,
    pasangPopupTipologi,
    pasangPopupTitikRTH
} from "./popups.js";
import {
    ambilFieldVariabelP5,
    bangunFiturP5,
    hitungEqualInterval5,
    muatDatasetP5,
    ringkasanStatistikP5,
    warnaIklimEqualInterval
} from "./climateP5.js";
import {
    BLOK_LEGENDA,
    buatHtmlLegendaIklimP5,
    buatHtmlLegendaJenks,
    pasangLegendaDinamis
} from "./legend.js";

const map = L.map("map", { preferCanvas: true }).setView([-5.429, 105.262], 12);

map.createPane("paneTutupan");
map.getPane("paneTutupan").style.zIndex = 410;

map.createPane("paneP3");
map.getPane("paneP3").style.zIndex = 415;

map.createPane("panePrioritas");
map.getPane("panePrioritas").style.zIndex = 420;

map.createPane("paneTipologi");
map.getPane("paneTipologi").style.zIndex = 430;

map.createPane("paneP5");
map.getPane("paneP5").style.zIndex = 435;

map.createPane("paneJalan");
map.getPane("paneJalan").style.zIndex = 440;

map.createPane("paneBatas");
map.getPane("paneBatas").style.zIndex = 450;

map.createPane("paneTitik");
map.getPane("paneTitik").style.zIndex = 460;

const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

let datasetP5 = null;
let kecamatanAktifGrafik = null;
let timerPlay = null;
let statusIklimP5 = {
    periode: "2026-07",
    variabel: "suhu",
    min: null,
    max: null,
    breaks: []
};

async function muatGeoJSON(path, options = {}) {
    const res = await fetch(path);
    if (!res.ok) {
        throw new Error(`Gagal memuat ${path} (HTTP ${res.status})`);
    }
    const data = await res.json();
    return L.geoJSON(data, {
        onEachFeature: pasangPopup,
        ...options
    });
}

function renderGrafikTrenP5(dataset, variabel, kecamatanFokus) {
    const svg = document.getElementById("p5-chart");
    const lblKec = document.getElementById("p5-chart-kec");
    if (!svg || !dataset?.periodes?.length) return;

    const field = ambilFieldVariabelP5(variabel);
    const isHujan = variabel === "hujan";
    const strokeCol = isHujan ? "#2563eb" : "#ea580c";
    const series = dataset.periodes.map((p) => {
        const vals = Object.values(p.data || {})
            .map((v) => Number(v[field]))
            .filter((n) => Number.isFinite(n));
        const rataKota = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        const valKec = kecamatanFokus && p.data?.[kecamatanFokus]
            ? Number(p.data[kecamatanFokus][field])
            : rataKota;
        return { periode: p.periode, nilai: valKec };
    });

    if (lblKec) {
        lblKec.textContent = kecamatanFokus ? `Kec. ${kecamatanFokus}` : "Rata-rata Kota";
    }

    const nums = series.map((s) => s.nilai);
    const minV = Math.min(...nums);
    const maxV = Math.max(...nums);
    const span = maxV - minV || 1;
    const w = 300;
    const h = 108;
    const padX = 14;
    const padY = 16;

    const pts = series.map((s, idx) => {
        const x = series.length === 1 ? w / 2 : padX + (idx / (series.length - 1)) * (w - 2 * padX);
        const y = h - padY - ((s.nilai - minV) / span) * (h - 2 * padY);
        return { x, y, ...s };
    });

    const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const dots = pts.map((p) => {
        const active = p.periode === statusIklimP5.periode;
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${active ? 4 : 2.3}" fill="${active ? "#0f172a" : strokeCol}" stroke="#ffffff" stroke-width="1"><title>${p.periode}: ${p.nilai.toFixed(isHujan ? 1 : 2)}</title></circle>`;
    }).join("");

    svg.innerHTML = `
        <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="#cbd5e1" stroke-width="1" />
        <text x="${padX}" y="11" font-size="9" fill="#64748b">${maxV.toFixed(isHujan ? 0 : 1)} ${isHujan ? "mm" : "°C"}</text>
        <text x="${padX}" y="${h - 3}" font-size="9" fill="#64748b">${series[0].periode}</text>
        <text x="${w - padX}" y="${h - 3}" font-size="9" fill="#64748b" text-anchor="end">${series[series.length - 1].periode}</text>
        <path d="${pathD}" fill="none" stroke="${strokeCol}" stroke-width="2.2" stroke-linejoin="round" />
        ${dots}
    `;
}

(async function initWebGIS() {
    try {
        const resKec = await fetch("data/batas_kecamatan_20.geojson");
        if (!resKec.ok) {
            throw new Error(`Gagal memuat data/batas_kecamatan_20.geojson (HTTP ${resKec.status})`);
        }
        const rawKecamatan = await resKec.json();

        const batasKec = L.geoJSON(rawKecamatan, {
            pane: "paneBatas",
            interactive: false,
            style: {
                color: "#334155",
                weight: 2,
                fillOpacity: 0
            }
        });

        const layerTipologi = await muatGeoJSON("data/tipologi.geojson", {
            pane: "paneTipologi",
            onEachFeature: pasangPopupTipologi,
            style: (feature) => ({
                color: "#ffffff",
                weight: 1,
                fillColor: getColorTipologi((feature.properties || {}).Tipologi),
                fillOpacity: 0.72
            })
        });

        const p5Iklim = L.geoJSON(null, {
            pane: "paneP5",
            style: (feature) => ({
                color: "#ffffff",
                weight: 1,
                fillColor: warnaIklimEqualInterval(feature.properties || {}, statusIklimP5.breaks, statusIklimP5.variabel),
                fillOpacity: 0.78
            }),
            onEachFeature: (f, l) => pasangPopupIklimP5(f, l, (namaKec) => {
                kecamatanAktifGrafik = namaKec;
                renderGrafikTrenP5(datasetP5, statusIklimP5.variabel, kecamatanAktifGrafik);
            })
        });

        const resPrioritas = await fetch("data/p2_p4_prioritas_rth.geojson");
        if (!resPrioritas.ok) {
            throw new Error(`Gagal memuat data/p2_p4_prioritas_rth.geojson (HTTP ${resPrioritas.status})`);
        }
        const dataPrioritas = await resPrioritas.json();
        catatNilaiUnik(dataPrioritas, "P4 Prioritas RTH", FIELD_PRIORITAS);

        const featsP = dataPrioritas.features || [];
        const breaksNdvi = hitungJenks5(featsP.map((f) => f.properties?.ndvi_mean));
        const breaksNdbi = hitungJenks5(featsP.map((f) => f.properties?.ndbi_mean));
        const breaksPadat = hitungJenks5(featsP.map((f) => f.properties?.kepadatan_km2));
        const breaksPrioritas = hitungJenks5(featsP.map((f) => f.properties?.skor_rth));

        BLOK_LEGENDA["P3a - Indeks Vegetasi (NDVI)"] = buatHtmlLegendaJenks("P3a - Indeks Vegetasi (NDVI, Jenks)", breaksNdvi, PALET_NDVI_5, { decimals: 3 });
        BLOK_LEGENDA["P3b - Lahan Terbangun (NDBI)"] = buatHtmlLegendaJenks("P3b - Lahan Terbangun (NDBI, Jenks)", breaksNdbi, PALET_NDBI_5, { decimals: 3 });
        BLOK_LEGENDA["P3c - Kepadatan Penduduk"] = buatHtmlLegendaJenks("P3c - Kepadatan Penduduk (Jenks)", breaksPadat, PALET_KEPADATAN_5, { decimals: 0, suffix: " jiwa/km&sup2;" });
        BLOK_LEGENDA["P4 - Prioritas Pengembangan RTH"] = buatHtmlLegendaJenks("P4 - Prioritas RTH (Natural Breaks / Jenks)", breaksPrioritas, PALET_PRIORITAS_5, { decimals: 3, labels: LABEL_PRIORITAS_5 });

        const p3Ndvi = L.geoJSON(dataPrioritas, {
            pane: "paneP3",
            onEachFeature: (f, l) => pasangPopupP3(f, l, "NDVI"),
            style: (feature) => ({ color: "#475569", weight: 0.9, fillColor: warnaKoropletJenks(feature.properties?.ndvi_mean, breaksNdvi, PALET_NDVI_5), fillOpacity: 0.78 })
        });
        const p3Ndbi = L.geoJSON(dataPrioritas, {
            pane: "paneP3",
            onEachFeature: (f, l) => pasangPopupP3(f, l, "NDBI"),
            style: (feature) => ({ color: "#475569", weight: 0.9, fillColor: warnaKoropletJenks(feature.properties?.ndbi_mean, breaksNdbi, PALET_NDBI_5), fillOpacity: 0.78 })
        });
        const p3Kepadatan = L.geoJSON(dataPrioritas, {
            pane: "paneP3",
            onEachFeature: (f, l) => pasangPopupP3(f, l, "Kepadatan Penduduk"),
            style: (feature) => ({ color: "#475569", weight: 0.9, fillColor: warnaKoropletJenks(feature.properties?.kepadatan_km2, breaksPadat, PALET_KEPADATAN_5), fillOpacity: 0.78 })
        });
        const p4Prioritas = L.geoJSON(dataPrioritas, {
            pane: "panePrioritas",
            onEachFeature: (f, l) => pasangPopupPrioritasRTH(f, l, breaksPrioritas),
            style: (feature) => ({ color: "#64748b", weight: 0.9, fillColor: warnaKoropletJenks(feature.properties?.skor_rth, breaksPrioritas, PALET_PRIORITAS_5), fillOpacity: 0.78 })
        });

        const resTutupan = await fetch("data/p1_tutupan_lahan.geojson");
        if (!resTutupan.ok) throw new Error(`Gagal memuat data/p1_tutupan_lahan.geojson (HTTP ${resTutupan.status})`);
        const dataTutupan = await resTutupan.json();
        catatNilaiUnik(dataTutupan, "P1 Tutupan Lahan", FIELD_TUTUPAN);

        const p1Tutupan = L.geoJSON(dataTutupan, {
            pane: "paneTutupan",
            onEachFeature: pasangPopup,
            style: (feature) => ({ stroke: true, color: "rgba(0,0,0,0.15)", weight: 0.4, fillColor: warnaTutupanLahan(feature.properties || {}), fillOpacity: 0.75 })
        });

        const resJalan = await fetch("data/p6_jalan_pendukung.geojson");
        if (!resJalan.ok) throw new Error(`Gagal memuat data/p6_jalan_pendukung.geojson (HTTP ${resJalan.status})`);
        const dataJalan = await resJalan.json();
        catatNilaiUnik(dataJalan, "P6 Jalan Pendukung", FIELD_JALAN);

        const p6Jalan = L.geoJSON(dataJalan, {
            pane: "paneJalan",
            onEachFeature: pasangPopupJalan,
            style: (feature) => ({ pane: "paneJalan", ...gayaJalanPendukung(feature.properties || {}) })
        });

        const p6TitikRTH = await muatGeoJSON("data/p6_titik_rth.geojson", {
            pane: "paneTitik",
            onEachFeature: pasangPopupTitikRTH,
            pointToLayer: (feature, latlng) => L.circleMarker(latlng, { pane: "paneTitik", radius: 6, fillColor: "#15803d", color: "#ffffff", weight: 1.5, opacity: 1, fillOpacity: 0.95 })
        });

        const overlays = {
            "Batas 20 Kecamatan": batasKec,
            "P1 - Tutupan Lahan": p1Tutupan,
            "P2 - Tipologi Kecamatan": layerTipologi,
            "P3a - Indeks Vegetasi (NDVI)": p3Ndvi,
            "P3b - Lahan Terbangun (NDBI)": p3Ndbi,
            "P3c - Kepadatan Penduduk": p3Kepadatan,
            "P4 - Prioritas Pengembangan RTH": p4Prioritas,
            "P5 - Iklim Dinamis (Suhu/Hujan)": p5Iklim,
            "P6 - Jaringan Jalan Pendukung": p6Jalan,
            "P6 - Titik RTH Eksisting": p6TitikRTH
        };

        const legendaCtrl = pasangLegendaDinamis(map, overlays);
        datasetP5 = await muatDatasetP5();

        function perbaruiSliderUI() {
            const slider = document.getElementById("p5-slider");
            const ticks = document.getElementById("p5-ticks");
            const periodes = datasetP5.periodes || [];
            if (!slider || !periodes.length) return;
            slider.min = "0";
            slider.max = String(periodes.length - 1);
            const idx = Math.max(0, periodes.findIndex((p) => p.periode === statusIklimP5.periode));
            slider.value = String(idx);
            if (ticks) {
                ticks.innerHTML = `<span>${periodes[0].periode}</span><span>${periodes.length} periode</span><span>${periodes[periodes.length - 1].periode}</span>`;
            }
        }

        function terapkanPeriodeP5(yyyyMm, variabel = statusIklimP5.variabel) {
            const fiturBaru = bangunFiturP5(rawKecamatan, yyyyMm, datasetP5);
            const intervalInfo = hitungEqualInterval5(fiturBaru, variabel);
            statusIklimP5 = { periode: yyyyMm, variabel, ...intervalInfo };
            BLOK_LEGENDA["P5 - Iklim Dinamis (Suhu/Hujan)"] = buatHtmlLegendaIklimP5(statusIklimP5);

            p5Iklim.clearLayers();
            p5Iklim.addData(fiturBaru);
            legendaCtrl.renderLegenda();

            const lbl = document.getElementById("p5-periode-label");
            if (lbl) lbl.textContent = yyyyMm;

            const stats = ringkasanStatistikP5(fiturBaru, variabel);
            const isHujan = variabel === "hujan";
            const unit = isHujan ? "mm" : "°C";
            const dec = isHujan ? 1 : 2;
            if (stats) {
                document.getElementById("kpi-rata").textContent = `${stats.rata.toFixed(dec)} ${unit}`;
                document.getElementById("kpi-max").textContent = `${stats.tertinggi.nama.split(" ")[0]} (${stats.tertinggi.nilai.toFixed(dec)})`;
                document.getElementById("kpi-min").textContent = `${stats.terendah.nama.split(" ")[0]} (${stats.terendah.nilai.toFixed(dec)})`;
            }

            perbaruiSliderUI();
            renderGrafikTrenP5(datasetP5, variabel, kecamatanAktifGrafik);
        }

        [batasKec, p5Iklim, p6TitikRTH].forEach((lyr) => lyr.addTo(map));
        legendaCtrl.sinkronLayerAktif();

        const periodeAwal = datasetP5.periodes[datasetP5.periodes.length - 1]?.periode || "2026-10";
        terapkanPeriodeP5(periodeAwal, "suhu");

        const bounds = batasKec.getBounds();
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [16, 16] });
        }

        L.control.layers({ "OpenStreetMap": osm }, overlays, { collapsed: true }).addTo(map);

        const sliderEl = document.getElementById("p5-slider");
        const varEl = document.getElementById("p5-variabel");
        const playBtn = document.getElementById("p5-play-btn");

        sliderEl?.addEventListener("input", (e) => {
            const idx = Number(e.target.value);
            const target = datasetP5.periodes[idx];
            if (target) terapkanPeriodeP5(target.periode, statusIklimP5.variabel);
        });

        varEl?.addEventListener("change", (e) => {
            terapkanPeriodeP5(statusIklimP5.periode, e.target.value);
        });

        playBtn?.addEventListener("click", () => {
            if (timerPlay) {
                clearInterval(timerPlay);
                timerPlay = null;
                playBtn.textContent = "Putar";
                return;
            }
            if (!map.hasLayer(p5Iklim)) {
                p5Iklim.addTo(map);
                legendaCtrl.sinkronLayerAktif();
            }
            playBtn.textContent = "Jeda";
            timerPlay = setInterval(() => {
                const periodes = datasetP5.periodes || [];
                const curIdx = periodes.findIndex((p) => p.periode === statusIklimP5.periode);
                const nextIdx = (curIdx + 1) % periodes.length;
                terapkanPeriodeP5(periodes[nextIdx].periode, statusIklimP5.variabel);
            }, 900);
        });
    } catch (err) {
        console.error(err);
        alert("Terjadi kendala saat memuat WebGIS. Cek Console browser (F12) dan pastikan berjalan lewat local server.");
    }
})();

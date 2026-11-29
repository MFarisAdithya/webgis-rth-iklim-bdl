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
    pasangPopupJalan,
    pasangPopupP3,
    pasangPopupPrioritasRTH,
    pasangPopupTipologi,
    pasangPopupTitikRTH
} from "./popups.js";
import {
    ambilFiturP5,
    hitungEqualInterval5,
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

let statusIklimP5 = {
    periode: "2026-09",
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
                fillOpacity: 0.65
            })
        });

        const p5Iklim = L.geoJSON(null, {
            style: (feature) => ({
                color: "#ffffff",
                weight: 1,
                fillColor: warnaIklimEqualInterval(feature.properties || {}, statusIklimP5.breaks),
                fillOpacity: 0.75
            }),
            onEachFeature: pasangPopup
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

        BLOK_LEGENDA["P3a - Indeks Vegetasi (NDVI)"] = buatHtmlLegendaJenks(
            "P3a - Indeks Vegetasi (NDVI, Jenks)",
            breaksNdvi,
            PALET_NDVI_5,
            { decimals: 3 }
        );
        BLOK_LEGENDA["P3b - Lahan Terbangun (NDBI)"] = buatHtmlLegendaJenks(
            "P3b - Lahan Terbangun (NDBI, Jenks)",
            breaksNdbi,
            PALET_NDBI_5,
            { decimals: 3 }
        );
        BLOK_LEGENDA["P3c - Kepadatan Penduduk"] = buatHtmlLegendaJenks(
            "P3c - Kepadatan Penduduk (Jenks)",
            breaksPadat,
            PALET_KEPADATAN_5,
            { decimals: 0, suffix: " jiwa/km&sup2;" }
        );
        BLOK_LEGENDA["P4 - Prioritas Pengembangan RTH"] = buatHtmlLegendaJenks(
            "P4 - Prioritas RTH (Natural Breaks / Jenks)",
            breaksPrioritas,
            PALET_PRIORITAS_5,
            { decimals: 3, labels: LABEL_PRIORITAS_5 }
        );

        const p3Ndvi = L.geoJSON(dataPrioritas, {
            pane: "paneP3",
            onEachFeature: (f, l) => pasangPopupP3(f, l, "NDVI"),
            style: (feature) => ({
                color: "#475569",
                weight: 0.9,
                fillColor: warnaKoropletJenks(feature.properties?.ndvi_mean, breaksNdvi, PALET_NDVI_5),
                fillOpacity: 0.78
            })
        });

        const p3Ndbi = L.geoJSON(dataPrioritas, {
            pane: "paneP3",
            onEachFeature: (f, l) => pasangPopupP3(f, l, "NDBI"),
            style: (feature) => ({
                color: "#475569",
                weight: 0.9,
                fillColor: warnaKoropletJenks(feature.properties?.ndbi_mean, breaksNdbi, PALET_NDBI_5),
                fillOpacity: 0.78
            })
        });

        const p3Kepadatan = L.geoJSON(dataPrioritas, {
            pane: "paneP3",
            onEachFeature: (f, l) => pasangPopupP3(f, l, "Kepadatan Penduduk"),
            style: (feature) => ({
                color: "#475569",
                weight: 0.9,
                fillColor: warnaKoropletJenks(feature.properties?.kepadatan_km2, breaksPadat, PALET_KEPADATAN_5),
                fillOpacity: 0.78
            })
        });

        const p4Prioritas = L.geoJSON(dataPrioritas, {
            pane: "panePrioritas",
            onEachFeature: (f, l) => pasangPopupPrioritasRTH(f, l, breaksPrioritas),
            style: (feature) => ({
                color: "#64748b",
                weight: 0.9,
                fillColor: warnaKoropletJenks(feature.properties?.skor_rth, breaksPrioritas, PALET_PRIORITAS_5),
                fillOpacity: 0.78
            })
        });

        const resTutupan = await fetch("data/p1_tutupan_lahan.geojson");
        if (!resTutupan.ok) {
            throw new Error(`Gagal memuat data/p1_tutupan_lahan.geojson (HTTP ${resTutupan.status})`);
        }
        const dataTutupan = await resTutupan.json();
        catatNilaiUnik(dataTutupan, "P1 Tutupan Lahan", FIELD_TUTUPAN);

        const p1Tutupan = L.geoJSON(dataTutupan, {
            pane: "paneTutupan",
            onEachFeature: pasangPopup,
            style: (feature) => ({
                stroke: true,
                color: "rgba(0,0,0,0.15)",
                weight: 0.4,
                fillColor: warnaTutupanLahan(feature.properties || {}),
                fillOpacity: 0.75
            })
        });

        const resJalan = await fetch("data/p6_jalan_pendukung.geojson");
        if (!resJalan.ok) {
            throw new Error(`Gagal memuat data/p6_jalan_pendukung.geojson (HTTP ${resJalan.status})`);
        }
        const dataJalan = await resJalan.json();
        catatNilaiUnik(dataJalan, "P6 Jalan Pendukung", FIELD_JALAN);

        const p6Jalan = L.geoJSON(dataJalan, {
            pane: "paneJalan",
            onEachFeature: pasangPopupJalan,
            style: (feature) => ({
                pane: "paneJalan",
                ...gayaJalanPendukung(feature.properties || {})
            })
        });

        const p6TitikRTH = await muatGeoJSON("data/p6_titik_rth.geojson", {
            pane: "paneTitik",
            onEachFeature: pasangPopupTitikRTH,
            pointToLayer: (feature, latlng) =>
                L.circleMarker(latlng, {
                    pane: "paneTitik",
                    radius: 6,
                    fillColor: "#15803d",
                    color: "#ffffff",
                    weight: 1.5,
                    opacity: 1,
                    fillOpacity: 0.95
                })
        });

        const overlays = {
            "Batas 20 Kecamatan": batasKec,
            "P1 - Tutupan Lahan": p1Tutupan,
            "P2 - Tipologi Kecamatan": layerTipologi,
            "P3a - Indeks Vegetasi (NDVI)": p3Ndvi,
            "P3b - Lahan Terbangun (NDBI)": p3Ndbi,
            "P3c - Kepadatan Penduduk": p3Kepadatan,
            "P4 - Prioritas Pengembangan RTH": p4Prioritas,
            "P5 - Iklim Dinamis (ERA5-Land)": p5Iklim,
            "P6 - Jaringan Jalan Pendukung": p6Jalan,
            "P6 - Titik RTH Eksisting": p6TitikRTH
        };

        const legendaCtrl = pasangLegendaDinamis(map, overlays);

        async function terapkanPeriodeP5(yyyyMm) {
            const fiturBaru = await ambilFiturP5(rawKecamatan, yyyyMm);
            const intervalInfo = hitungEqualInterval5(fiturBaru);
            statusIklimP5 = {
                periode: yyyyMm,
                ...intervalInfo
            };
            BLOK_LEGENDA["P5 - Iklim Dinamis (ERA5-Land)"] = buatHtmlLegendaIklimP5(statusIklimP5);

            p5Iklim.clearLayers();
            p5Iklim.addData(fiturBaru);
            legendaCtrl.renderLegenda();
        }

        [batasKec, p4Prioritas, p6TitikRTH].forEach((lyr) => lyr.addTo(map));
        legendaCtrl.sinkronLayerAktif();

        const bulanAwal = "2026-09";
        await terapkanPeriodeP5(bulanAwal);

        const bounds = batasKec.getBounds();
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [16, 16] });
        }

        L.control.layers({ "OpenStreetMap": osm }, overlays, { collapsed: false }).addTo(map);

        const kontrolPeriode = L.control({ position: "topright" });
        kontrolPeriode.onAdd = function () {
            const box = L.DomUtil.create("div", "legend-box");
            box.style.marginTop = "8px";
            box.innerHTML = `
        <strong>Periode Iklim P5 (ERA5-Land, &deg;C)</strong>
        <input id="p5-bulan" type="month" value="${bulanAwal}"
          style="width:100%;padding:4px 6px;margin-top:4px;border:1px solid #cbd5e1;border-radius:4px;" />
        <small id="p5-status" style="display:block;margin-top:4px;color:#475569;">Equal Interval (5 kelas) &bull; Siap</small>
      `;
            L.DomEvent.disableClickPropagation(box);
            return box;
        };
        kontrolPeriode.addTo(map);

        document.addEventListener("change", async (e) => {
            if (e.target && e.target.id === "p5-bulan" && e.target.value) {
                const statusEl = document.getElementById("p5-status");
                const valBulan = e.target.value;
                try {
                    if (statusEl) statusEl.textContent = "Memuat data iklim...";
                    await terapkanPeriodeP5(valBulan);
                    if (statusEl) statusEl.textContent = `Periode aktif: ${valBulan} (5 kelas)`;
                } catch (err) {
                    console.error(err);
                    if (statusEl) statusEl.textContent = "Gagal memuat periode";
                }
            }
        });
    } catch (err) {
        console.error(err);
        alert("Terjadi kendala saat memuat WebGIS. Cek Console browser (F12) dan pastikan berjalan lewat local server.");
    }
})();
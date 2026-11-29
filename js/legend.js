export function buatHtmlLegendaJenks(judul, breaks = [], palette = [], options = {}) {
    const { decimals = 2, suffix = "", labels = null } = options;
    if (!breaks || !breaks.length) {
        return `<div style="margin-top:6px;font-weight:600;color:#334155;">${judul}</div><div class="legend-item"><span>Memuat...</span></div>`;
    }
    const items = [...breaks]
        .map((b, idx) => ({ b, idx, warna: palette[idx] || palette[palette.length - 1] }))
        .reverse()
        .map(({ b, idx, warna }) => {
            const fmt = (n) => (decimals === 0 ? Math.round(n).toLocaleString("id-ID") : Number(n).toFixed(decimals));
            const rentang = `${fmt(b.bawah)} &ndash; ${fmt(b.atas)}${suffix}`;
            const teks = labels && labels[idx] ? `${labels[idx]} (${rentang})` : rentang;
            return `
        <div class="legend-item">
          <span class="swatch" style="background:${warna};border:1px solid #94a3b8;"></span>
          <span>${teks}</span>
        </div>
      `;
        })
        .join("");
    return `
    <div style="margin-top:6px;font-weight:600;color:#334155;">${judul}</div>
    ${items}
  `;
}

export function buatHtmlLegendaIklimP5(info) {
    const isHujan = info.variabel === "hujan";
    const judul = isHujan ? "Curah Hujan" : "Suhu Permukaan";
    const satuan = isHujan ? "mm/bln" : "&deg;C";
    const dec = isHujan ? 1 : 2;

    if (!info.breaks || !info.breaks.length) {
        return `
      <div style="margin-top:6px;font-weight:600;color:#334155;">P5 - ${judul} (${satuan})</div>
      <div class="legend-item">
        <span class="swatch" style="background:#cbd5e1;"></span>
        <span>Data belum tersedia (${info.periode || "-"})</span>
      </div>
    `;
    }

    const items = [...info.breaks]
        .reverse()
        .map((b) => {
            const label = `${b.bawah.toFixed(dec)} &ndash; ${b.atas.toFixed(dec)} ${satuan}`;
            return `
        <div class="legend-item">
          <span class="swatch" style="background:${b.warna};border:1px solid #94a3b8;"></span>
          <span>${label}</span>
        </div>
      `;
        })
        .join("");

    return `
    <div style="margin-top:6px;font-weight:600;color:#334155;">
      P5 - ${judul} ${info.periode} (Equal Interval)
    </div>
    ${items}
  `;
}

export const BLOK_LEGENDA = {
    "Batas 20 Kecamatan": `
    <div style="margin-top:6px;font-weight:600;color:#334155;">Batas Administrasi</div>
    <div class="legend-item">
      <span class="swatch swatch-line" style="background:#334155;height:3px;"></span>
      <span>Batas 20 Kecamatan</span>
    </div>
  `,
    "P2 - Tipologi Kecamatan": `
    <div style="margin-top:6px;font-weight:600;color:#334155;">P2 - Tipologi Kecamatan</div>
    <div class="legend-item"><span class="swatch" style="background:#b91c1c;"></span><span>T1 - Pusat Perkotaan</span></div>
    <div class="legend-item"><span class="swatch" style="background:#f97316;"></span><span>T2 - Perkotaan Padat</span></div>
    <div class="legend-item"><span class="swatch" style="background:#eab308;"></span><span>T3 - Perkotaan Berkembang</span></div>
    <div class="legend-item"><span class="swatch" style="background:#9333ea;"></span><span>T4 - Peri-Urban</span></div>
    <div class="legend-item"><span class="swatch" style="background:#16a34a;"></span><span>T5 - Perbukitan &amp; Vegetasi</span></div>
    <div class="legend-item"><span class="swatch" style="background:#0284c7;"></span><span>T6 - Pesisir &amp; Industri</span></div>
  `,
    "P1 - Tutupan Lahan": `
    <div style="margin-top:6px;font-weight:600;color:#334155;">P1 - Tutupan Lahan</div>
    <div class="legend-item"><span class="swatch" style="background:#14532d;"></span><span>Hutan</span></div>
    <div class="legend-item"><span class="swatch" style="background:#15803d;"></span><span>Vegetasi / Belukar</span></div>
    <div class="legend-item"><span class="swatch" style="background:#84cc16;"></span><span>Padang Rumput</span></div>
    <div class="legend-item"><span class="swatch" style="background:#0d9488;"></span><span>Rawa</span></div>
    <div class="legend-item"><span class="swatch" style="background:#eab308;"></span><span>Lahan Pertanian / Sawah</span></div>
    <div class="legend-item"><span class="swatch" style="background:#d97706;"></span><span>Lahan Terbuka</span></div>
    <div class="legend-item"><span class="swatch" style="background:#dc2626;"></span><span>Lahan Terbangun / Permukiman</span></div>
    <div class="legend-item"><span class="swatch" style="background:#0284c7;"></span><span>Tubuh Air</span></div>
  `,
    "P3a - Indeks Vegetasi (NDVI)": "",
    "P3b - Lahan Terbangun (NDBI)": "",
    "P3c - Kepadatan Penduduk": "",
    "P4 - Prioritas Pengembangan RTH": "",
    "P5 - Iklim Dinamis (ERA5-Land)": buatHtmlLegendaIklimP5({ periode: "2026-09", breaks: [] }),
    "P6 - Jaringan Jalan Pendukung": `
    <div style="margin-top:6px;font-weight:600;color:#334155;">P6 - Jaringan Jalan Pendukung</div>
    <div class="legend-item"><span class="swatch swatch-line" style="background:#7f1d1d;height:5px;"></span><span>Jalan Utama / Koridor Strategis</span></div>
    <div class="legend-item"><span class="swatch swatch-line" style="background:#ea580c;height:4px;"></span><span>Jalan Arteri (Primer)</span></div>
    <div class="legend-item"><span class="swatch swatch-line" style="background:#eab308;height:3px;"></span><span>Jalan Kolektor (Sekunder)</span></div>
    <div class="legend-item"><span class="swatch swatch-line" style="background:#fde047;height:2.5px;border:1px solid #cbd5e1;"></span><span>Jalan Penghubung (Tersier)</span></div>
    <div class="legend-item"><span class="swatch swatch-line" style="background:#64748b;height:2px;"></span><span>Jalan Lokal / Penghubung Kecil</span></div>
    <div class="legend-item"><span class="swatch swatch-line" style="background:#cbd5e1;height:1.5px;"></span><span>Jalan Lingkungan / Permukiman</span></div>
  `,
    "P6 - Titik RTH Eksisting": `
    <div style="margin-top:6px;font-weight:600;color:#334155;">P6 - Titik RTH Eksisting (30 Lokasi)</div>
    <div class="legend-item"><span class="swatch swatch-circle" style="background:#15803d;border:1px solid #ffffff;"></span><span>Taman / Hutan Kota / RTH (Digitasi)</span></div>
  `
};

export function pasangLegendaDinamis(map, overlays) {
    const layerAktif = new Set();
    const legend = L.control({ position: "bottomleft" });
    const legendContainer = L.DomUtil.create("div", "legend-box");
    legendContainer.style.maxHeight = "52vh";
    legendContainer.style.overflowY = "auto";
    L.DomEvent.disableClickPropagation(legendContainer);
    L.DomEvent.disableScrollPropagation(legendContainer);

    function renderLegenda() {
        const urutan = Object.keys(overlays);
        const isi = urutan
            .filter((nama) => layerAktif.has(nama) && BLOK_LEGENDA[nama])
            .map((nama) => BLOK_LEGENDA[nama])
            .join("");

        legendContainer.innerHTML = `
      <strong>Keterangan Layer</strong>
      ${isi || `<div style="margin-top:6px;color:#64748b;">Belum ada layer aktif. Centang layer di kanan atas.</div>`}
    `;
    }

    legend.onAdd = function () {
        renderLegenda();
        return legendContainer;
    };
    legend.addTo(map);

    map.on("overlayadd", (e) => {
        layerAktif.add(e.name);
        renderLegenda();
    });

    map.on("overlayremove", (e) => {
        layerAktif.delete(e.name);
        renderLegenda();
    });

    return {
        sinkronLayerAktif() {
            Object.entries(overlays).forEach(([nama, lyr]) => {
                if (map.hasLayer(lyr)) {
                    layerAktif.add(nama);
                }
            });
            renderLegenda();
        },
        renderLegenda
    };
}
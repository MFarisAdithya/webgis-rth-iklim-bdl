const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_DIR = path.join(__dirname, "database");
const IKLIM_SEED_PATH = path.join(DATA_DIR, "iklim_p5_2026.json");
const IKLIM_DB_PATH = path.join(DB_DIR, "iklim_db.json");
const RTH_GEOJSON_PATH = path.join(DATA_DIR, "p6_titik_rth.geojson");

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".geojson": "application/geo+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg"
};

function ensureDbSeeded() {
    if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(IKLIM_DB_PATH)) {
        fs.copyFileSync(IKLIM_SEED_PATH, IKLIM_DB_PATH);
    }
}

function readIklimDb() {
    ensureDbSeeded();
    return JSON.parse(fs.readFileSync(IKLIM_DB_PATH, "utf8"));
}

function writeIklimDb(obj) {
    ensureDbSeeded();
    fs.writeFileSync(IKLIM_DB_PATH, JSON.stringify(obj, null, 2), "utf8");
}

function sendJson(res, statusCode, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end(body);
}

function readRequestBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on("data", (c) => {
            total += c.length;
            if (total > 2 * 1024 * 1024) {
                reject(new Error("Payload terlalu besar"));
                req.destroy();
                return;
            }
            chunks.push(c);
        });
        req.on("end", () => {
            try {
                const raw = Buffer.concat(chunks).toString("utf8");
                resolve(raw ? JSON.parse(raw) : {});
            } catch {
                reject(new Error("Body JSON tidak valid"));
            }
        });
        req.on("error", reject);
    });
}

function serveStatic(reqPath, res) {
    let relPath = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    relPath = decodeURIComponent(relPath);
    const fullPath = path.resolve(ROOT_DIR, relPath);
    if (!fullPath.startsWith(ROOT_DIR) || fullPath.includes(`${path.sep}server${path.sep}database`)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }
    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(fullPath).pipe(res);
}

const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = reqUrl.pathname;

    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type"
        });
        res.end();
        return;
    }

    try {
        if (req.method === "GET" && pathname === "/api/health") {
            return sendJson(res, 200, { ok: true, service: "webgis-rth-iklim-bdl-api", timestamp: new Date().toISOString() });
        }

        if (req.method === "GET" && pathname.startsWith("/api/geojson/")) {
            const name = pathname.replace("/api/geojson/", "").replace(/[^a-zA-Z0-9_-]/g, "");
            const filePath = path.join(DATA_DIR, `${name}.geojson`);
            if (!fs.existsSync(filePath)) {
                return sendJson(res, 404, { error: `Layer ${name} tidak ditemukan` });
            }
            res.writeHead(200, { "Content-Type": "application/geo+json; charset=utf-8", "Access-Control-Allow-Origin": "*" });
            fs.createReadStream(filePath).pipe(res);
            return;
        }

        if (req.method === "GET" && pathname === "/api/iklim/periodes") {
            return sendJson(res, 200, readIklimDb());
        }

        if (req.method === "POST" && pathname === "/api/iklim/periode") {
            const body = await readRequestBody(req);
            const periode = String(body.periode || "").trim();
            if (!/^\d{4}-\d{2}$/.test(periode)) {
                return sendJson(res, 400, { error: "Format periode wajib YYYY-MM (contoh: 2026-11)" });
            }
            const items = Array.isArray(body.items) ? body.items : [];
            if (!items.length) {
                return sendJson(res, 400, { error: "Data kecamatan (items) tidak boleh kosong" });
            }

            const dataMap = {};
            for (const row of items) {
                const kec = String(row.kecamatan || "").trim();
                const suhu = Number(row.suhu_permukaan_c);
                const hujan = Number(row.curah_hujan_mm);
                const suhuEra = row.suhu_udara_era5_c !== undefined ? Number(row.suhu_udara_era5_c) : Number((suhu - 5.5).toFixed(2));
                if (!kec || !Number.isFinite(suhu) || !Number.isFinite(hujan)) {
                    return sendJson(res, 400, { error: `Nilai tidak valid pada kecamatan ${kec || "?"}` });
                }
                dataMap[kec] = {
                    suhu_permukaan_c: Number(suhu.toFixed(2)),
                    suhu_udara_era5_c: Number.isFinite(suhuEra) ? Number(suhuEra.toFixed(2)) : null,
                    curah_hujan_mm: Number(hujan.toFixed(1))
                };
            }

            const db = readIklimDb();
            const existingIdx = db.periodes.findIndex((p) => p.periode === periode);
            const entry = {
                periode,
                sumber: body.sumber || "Input WebGIS Dinamis (Demo Presentasi)",
                data: dataMap
            };
            if (existingIdx >= 0) {
                db.periodes[existingIdx] = entry;
            } else {
                db.periodes.push(entry);
                db.periodes.sort((a, b) => a.periode.localeCompare(b.periode));
            }
            writeIklimDb(db);
            return sendJson(res, 201, { ok: true, periode, dataset: db });
        }

        if (req.method === "DELETE" && pathname.startsWith("/api/iklim/periode/")) {
            const periode = pathname.replace("/api/iklim/periode/", "").trim();
            const db = readIklimDb();
            const baseList = db.meta?.periode_dasar || [];
            if (baseList.includes(periode)) {
                return sendJson(res, 400, { error: `Periode dasar ${periode} tidak dapat dihapus` });
            }
            const before = db.periodes.length;
            db.periodes = db.periodes.filter((p) => p.periode !== periode);
            if (db.periodes.length === before) {
                return sendJson(res, 404, { error: `Periode ${periode} tidak ditemukan` });
            }
            writeIklimDb(db);
            return sendJson(res, 200, { ok: true, dataset: db });
        }

        if (req.method === "POST" && pathname === "/api/rth") {
            const body = await readRequestBody(req);
            const nama = String(body.nama_rth || "").trim();
            const jenis = String(body.jenis_rth || "Taman Kota").trim();
            const kec = String(body.kecamatan || "-").trim();
            const luas = Number(body.estimasi_luas_ha) || 0.5;
            const lat = Number(body.lat);
            const lng = Number(body.lng);

            if (!nama || !Number.isFinite(lat) || !Number.isFinite(lng)) {
                return sendJson(res, 400, { error: "Nama RTH, lat, dan lng wajib diisi" });
            }

            const gj = JSON.parse(fs.readFileSync(RTH_GEOJSON_PATH, "utf8"));
            const nextNum = gj.features.length + 1;
            const newFeat = {
                type: "Feature",
                properties: {
                    id_rth: `RTH-${String(nextNum).padStart(2, "0")}`,
                    nama_rth: nama,
                    jenis_rth: jenis,
                    kecamatan: kec,
                    estimasi_luas_ha: Number(luas.toFixed(2)),
                    lat: Number(lat.toFixed(5)),
                    lng: Number(lng.toFixed(5)),
                    sumber: "Web Input Admin/User 2026"
                },
                geometry: {
                    type: "Point",
                    coordinates: [Number(lng.toFixed(5)), Number(lat.toFixed(5))]
                }
            };
            gj.features.push(newFeat);
            fs.writeFileSync(RTH_GEOJSON_PATH, JSON.stringify(gj, null, 2), "utf8");
            return sendJson(res, 201, { ok: true, feature: newFeat, total: gj.features.length });
        }

        return serveStatic(pathname, res);
    } catch (err) {
        return sendJson(res, 500, { error: err.message || "Internal Server Error" });
    }
});

if (require.main === module) {
    ensureDbSeeded();
    server.listen(PORT, () => {
        console.log(`WebGIS API Server berjalan di http://localhost:${PORT}`);
    });
}

module.exports = { server, ensureDbSeeded };

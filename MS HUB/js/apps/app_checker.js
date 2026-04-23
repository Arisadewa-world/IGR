/* =========================================
   CHECKER REPORT ENGINE (ETL Pipeline)
   ========================================= */

// RESTORED TO ORIGINAL WORKING PATH
const checkerDBRef = typeof db !== 'undefined' ? db.ref('ms_superapps/checkerDB') : null;

let checkerData = [];
let chkPipelineFiles = { luar: null, kurang: null, lebih: null, kasir: null };

if (checkerDBRef) {
    checkerDBRef.on('value', snap => {
        let rawData = snap.val() || [];
        checkerData = Array.isArray(rawData) ? rawData : Object.values(rawData);
        if (window.loadedViews && window.loadedViews['checkerView'] && typeof renderCheckerDashboard === 'function') {
            renderCheckerDashboard();
        }
    });
}

function csvToJSON(csvStr) {
    let lines = csvStr.split(/\r?\n/); if (lines.length < 2) return [];
    let delim = lines[0].includes(';') ? ';' : ',';

    let parser = window.parseCSVLine || function (text, delimiter) {
        let ret = []; let state = 0; let val = "";
        for (let i = 0; i < text.length; i++) {
            let c = text[i];
            if (state === 0 && c === '"') state = 1; else if (state === 1 && c === '"') state = 0; else if (state === 0 && c === delimiter) { ret.push(val); val = ""; } else val += c;
        }
        ret.push(val); return ret;
    };

    let headers = parser(lines[0], delim).map(h => h.trim().toLowerCase());
    let result = [];
    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        let obj = {}; let currline = parser(lines[i], delim);
        for (let j = 0; j < headers.length; j++) { obj[headers[j]] = currline[j] ? currline[j].trim() : ""; }
        result.push(obj);
    }
    return result;
}

window.chkHandleFile = function (type, input) {
    let file = input.files[0];
    if (file) {
        let reader = new FileReader();
        reader.onload = function (e) {
            chkPipelineFiles[type] = csvToJSON(e.target.result);
            document.getElementById(`lblChk${type.charAt(0).toUpperCase() + type.slice(1)}`).innerText = `${chkPipelineFiles[type].length} Rows Loaded`;
            document.getElementById(`lblChk${type.charAt(0).toUpperCase() + type.slice(1)}`).style.color = "var(--accent-green)";
        };
        reader.readAsText(file);
    }
};

window.chkRunPipeline = function () {
    if (window.currentUserRole !== 'Admin' && window.currentUserRole !== 'Checker') {
        return alert("Access Denied: You do not have clearance to run the ETL pipeline.");
    }
    if (!chkPipelineFiles.luar || !chkPipelineFiles.kurang || !chkPipelineFiles.lebih || !chkPipelineFiles.kasir) {
        return alert("ETL Error: All 4 data sources must be loaded before initializing merge.");
    }

    let btn = document.getElementById('btnChkRun'); if (btn) btn.innerText = "Processing...";
    setTimeout(() => {
        let merged = [];
        let kasirMap = {};
        chkPipelineFiles.kasir.forEach(k => {
            let id = k["kasir/pramuniaga id"] || k["kasir id"] || k["id"];
            let nama = k["nama kasir/pramuniaga"] || k["nama kasir"] || k["nama"];
            if (id && nama) kasirMap[id.trim()] = nama.trim();
        });

        let processFile = (fileData, jenis) => {
            fileData.forEach(row => {
                let kasirID = row["kasir/pramuniaga id"] || row["kasir id"] || row["id kasir"];
                let plu = row["plu"] || row["plu/brc"];
                let desc = row["deskripsi"] || row["nama barang"];
                let selisih = row["selisih"] || row["qty"];
                let harga = row["harga"] || row["harga satuan"];

                if (kasirID && plu && selisih) {
                    kasirID = kasirID.trim();
                    let s = Math.abs(parseInt(selisih.replace(/[^0-9-]/g, '')) || 0);
                    let h = parseInt((harga || "").replace(/[^0-9]/g, '')) || 0;
                    let rp = s * h;
                    let name = kasirMap[kasirID] || "UNKNOWN KASIR";

                    merged.push({
                        kasirID: kasirID, kasirName: name, plu: plu.trim(), desc: desc ? desc.trim() : "NO DESC",
                        selisih: s, harga: h, rp: rp, checker: jenis
                    });
                }
            });
        };

        processFile(chkPipelineFiles.luar, "BARANG LUAR");
        processFile(chkPipelineFiles.kurang, "BARANG KURANG");
        processFile(chkPipelineFiles.lebih, "BARANG LEBIH");

        if (checkerDBRef) {
            checkerDBRef.set(merged).then(() => {
                if (typeof sysLog === 'function') sysLog("Checker ETL", `Pipeline executed. Processed ${merged.length} anomalies.`);
                closeModal('chkPipelineModal');
                if (btn) btn.innerText = "Initialize Data Merge";
            });
        }
    }, 500);
};

window.renderCheckerDashboard = function () {
    let chartContainer = document.getElementById('chkChartKasirRp');
    if (!chartContainer) return; 

    if (checkerData.length === 0) {
        let elRp = document.getElementById('chkTotalRp'); if (elRp) elRp.innerText = "Rp 0";
        let elKsr = document.getElementById('chkTotalKasir'); if (elKsr) elKsr.innerText = "0";
        let elItm = document.getElementById('chkTotalItem'); if (elItm) elItm.innerText = "0";
        chartContainer.innerHTML = `<div style="font-size:13px; color:var(--text-muted); font-weight:600;">No data available. Run Pipeline.</div>`;
        return;
    }

    let totalRp = 0; let kasirRp = {}; let kasirCount = {}; let itemRp = {}; let checkerCount = {};

    checkerData.forEach(d => {
        totalRp += d.rp || 0;
        let kName = d.kasirName || "Unknown";
        let item = (d.desc || "Unknown") + " (" + (d.plu || "") + ")";
        let chk = d.checker || "Unknown";

        kasirRp[kName] = (kasirRp[kName] || 0) + (d.rp || 0);
        kasirCount[kName] = (kasirCount[kName] || 0) + 1;
        itemRp[item] = (itemRp[item] || 0) + (d.rp || 0);
        checkerCount[chk] = (checkerCount[chk] || 0) + 1;
    });

    let elRp = document.getElementById('chkTotalRp'); if (elRp) elRp.innerText = `Rp ${totalRp.toLocaleString('id-ID')}`;
    let elKsr = document.getElementById('chkTotalKasir'); if (elKsr) elKsr.innerText = Object.keys(kasirRp).length;
    let elItm = document.getElementById('chkTotalItem'); if (elItm) elItm.innerText = Object.keys(itemRp).length;

    const buildChart = (dataMap, isRp, hueStart, hueEnd) => {
        let arr = Object.keys(dataMap).map(k => ({ key: k, val: dataMap[k] })).sort((a, b) => b.val - a.val).slice(0, 5);
        if (arr.length === 0) return `<div style="font-size:13px; color:var(--text-muted); font-weight:600;">No data.</div>`;
        let maxVal = Math.max(...arr.map(d => d.val), 1);
        return arr.map((d, idx) => {
            let pct = Math.max(2, (d.val / maxVal) * 100);
            let hue = Math.floor(hueStart + (idx / Math.max(1, arr.length - 1)) * (hueEnd - hueStart));
            let bgGradient = `linear-gradient(90deg, hsl(${hue}, 85%, 55%), hsl(${hue + 15}, 85%, 45%))`;
            let displayVal = isRp ? `Rp ${d.val.toLocaleString('id-ID')}` : d.val;
            
            let safeKey = String(d.key || "Unknown").replace(/</g, "&lt;").replace(/>/g, "&gt;");

            return `<div style="position: relative; height: 34px; background: rgba(128, 128, 128, 0.1); border-radius: 8px; margin-bottom: 12px; display: flex; align-items: center; overflow: hidden; border: 1px solid var(--separator);"><div style="position: absolute; top: 0; left: 0; height: 100%; width: ${pct}%; background: ${bgGradient}; border-radius: 8px; border-top-right-radius: ${pct > 98 ? '8px' : '0'}; border-bottom-right-radius: ${pct > 98 ? '8px' : '0'};"></div><div style="position: relative; z-index: 2; width: 100%; display: flex; justify-content: space-between; padding: 0 12px; align-items: center; pointer-events: none;"><span style="font-family: inherit; font-size: 12px; font-weight: 800; color: #ffffff; background: rgba(0,0,0,0.3); padding: 3px 8px; border-radius: 6px; text-shadow: 0 1px 2px rgba(0,0,0,0.5); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 60%;">${safeKey}</span><span style="font-size: 13px; font-weight: 800; color: ${pct > 85 ? '#ffffff' : 'var(--text-main)'}; text-shadow: ${pct > 85 ? '0 1px 3px rgba(0,0,0,0.6)' : 'none'};">${displayVal}</span></div></div>`;
        }).join('');
    };

    chartContainer.innerHTML = buildChart(kasirRp, true, 340, 360);
    let chartC2 = document.getElementById('chkChartKasirCount'); if (chartC2) chartC2.innerHTML = buildChart(kasirCount, false, 200, 220);
    let chartC3 = document.getElementById('chkChartItemRp'); if (chartC3) chartC3.innerHTML = buildChart(itemRp, true, 20, 40);
    let chartC4 = document.getElementById('chkChartCheckers'); if (chartC4) chartC4.innerHTML = buildChart(checkerCount, false, 260, 280);
};

window.openCheckerTable = function () {
    if (checkerData.length === 0) return alert("No data available. Run Pipeline first.");
    let html = `<table class="styled-table" style="width: 100%; text-align: left; font-size: 12px;"><thead><tr style="border-bottom: 2px solid var(--separator);"><th style="padding: 12px;">KASIR ID</th><th style="padding: 12px;">NAMA KASIR</th><th style="padding: 12px;">PLU</th><th style="padding: 12px;">ITEM DESC</th><th style="padding: 12px;">SLSH</th><th style="padding: 12px;">HARGA</th><th style="padding: 12px;">TOTAL RP</th><th style="padding: 12px;">CHECKER</th></tr></thead><tbody>`;
    let sorted = [...checkerData].sort((a, b) => b.rp - a.rp);
    sorted.forEach(d => {
        let safeName = String(d.kasirName || "Unknown").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        let safeDesc = String(d.desc || "Unknown").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        html += `<tr style="border-bottom: 1px solid var(--separator);"><td style="padding: 10px;">${d.kasirID}</td><td style="padding: 10px; font-weight: 700;">${safeName}</td><td style="padding: 10px;">${d.plu}</td><td style="padding: 10px;">${safeDesc}</td><td style="padding: 10px; color: var(--accent-red); font-weight: 700;">${d.selisih}</td><td style="padding: 10px;">Rp ${d.harga.toLocaleString('id-ID')}</td><td style="padding: 10px; font-weight: 800;">Rp ${d.rp.toLocaleString('id-ID')}</td><td style="padding: 10px;"><span style="background: var(--separator); padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 700;">${d.checker}</span></td></tr>`;
    });
    html += `</tbody></table>`;
    let resArea = document.getElementById('checkerTableResult'); if (resArea) resArea.innerHTML = html;
    openModal('checkerTableModal');
};

window.exportCheckerCSV = function () {
    if (checkerData.length === 0) return alert("No data to export. Run Pipeline first.");
    let csv = "Kasir ID,Nama Kasir,PLU,Item Desc,Selisih,Harga,Total Rp,Checker\n";
    checkerData.forEach(d => { csv += `"${d.kasirID}","${d.kasirName}","${d.plu}","${d.desc}",${d.selisih},${d.harga},${d.rp},"${d.checker}"\n`; });
    let a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); a.download = `Checker_Report_Raw_${new Date().getTime()}.csv`; a.click();
};

window.exportCheckerImage = function () {
    let area = document.getElementById('checkerCaptureArea'); if (!area || checkerData.length === 0) return alert("No data to capture. Run Pipeline first.");
    let oldBg = area.style.background; let oldPad = area.style.padding; let oldRad = area.style.borderRadius;
    area.style.background = 'var(--bg-main)'; area.style.padding = '32px'; area.style.borderRadius = '16px';
    let btnText = document.getElementById('btnChkExport').innerText; document.getElementById('btnChkExport').innerText = "Capturing...";

    if (typeof html2canvas !== 'undefined') {
        html2canvas(area, { scale: 2, backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg-main') }).then(canvas => {
            area.style.background = oldBg; area.style.padding = oldPad; area.style.borderRadius = oldRad;
            document.getElementById('btnChkExport').innerHTML = `Export ▾`;
            let a = document.createElement('a'); a.href = canvas.toDataURL("image/jpeg", 0.9); a.download = `Checker_Dashboard_${new Date().getTime()}.jpg`; a.click();
        });
    } else {
        alert("Export tool not loaded yet.");
        document.getElementById('btnChkExport').innerHTML = `Export ▾`;
    }
};
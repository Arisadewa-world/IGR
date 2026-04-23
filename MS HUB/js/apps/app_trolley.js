/* =========================================
   SO TROLLEY ENGINE & ANALYTICS VAULT
   ========================================= */

let tChecked = new Set();
let tUser = '';
let tCurrentRef = null;

function updateTrolleyLabels() {
    let r = document.getElementById('lblMaxRed'); if (r) r.innerText = typeof maxRed !== 'undefined' ? maxRed : 450;
    let b = document.getElementById('lblMaxBlue'); if (b) b.innerText = typeof maxBlue !== 'undefined' ? maxBlue : 250;
}

function rapidCheckTrolley() {
    if (!tUser) { alert('Please Switch Profile first.'); return; }
    let inp = document.getElementById('trolleyRapidInput');
    let num = parseInt(inp.value);
    inp.value = "";
    let mRed = typeof maxRed !== 'undefined' ? maxRed : 450;
    let mBlue = typeof maxBlue !== 'undefined' ? maxBlue : 250;
    let total = mRed + mBlue;

    if (isNaN(num) || num < 1 || num > total) { return; }
    tChecked.add(num);
    tRender();
    tStats();
    db.ref('trolley/' + tUser).set([...tChecked]);
}

window.buildTrolleyGrid = function () {
    let tGrid = document.getElementById('trolleyGrid'); if (!tGrid) return;
    tGrid.innerHTML = "";
    let mRed = typeof maxRed !== 'undefined' ? maxRed : 450;
    let mBlue = typeof maxBlue !== 'undefined' ? maxBlue : 250;
    let total = mRed + mBlue;

    for (let i = 1; i <= total; i++) {
        let d = document.createElement('div'); d.className = 'trolley-box'; d.innerText = i; d.dataset.num = i;
        d.onclick = () => {
            if (!tUser) return alert('Please Switch Profile first.');
            if (tChecked.has(i)) { if (!confirm(`Uncheck Trolley ${i}?`)) return; tChecked.delete(i); } else { tChecked.add(i); }
            tRender(); tStats(); db.ref('trolley/' + tUser).set([...tChecked]);
        };
        tGrid.appendChild(d);
    }
    tRender();
};

function tListen() {
    if (!tUser) return;
    if (tCurrentRef) tCurrentRef.off();
    tCurrentRef = db.ref('trolley/' + tUser);
    tCurrentRef.on('value', snap => {
        tChecked = new Set(snap.val() || []);
        tRender();
        tStats();
    });
}

window.tRender = function () {
    document.querySelectorAll('.trolley-box').forEach(b => b.className = 'trolley-box');
    let mRed = typeof maxRed !== 'undefined' ? maxRed : 450;
    tChecked.forEach(n => {
        let el = document.querySelector(`.trolley-box[data-num='${n}']`);
        if (el) el.classList.add(n <= mRed ? 'checked-red' : 'checked-blue');
    });
}

window.tStats = function () {
    let mRed = typeof maxRed !== 'undefined' ? maxRed : 450;
    let mBlue = typeof maxBlue !== 'undefined' ? maxBlue : 250;

    let r = [...tChecked].filter(n => n <= mRed).length;
    let b = [...tChecked].filter(n => n > mRed).length;

    let rc = document.getElementById('rCount'); if (rc) rc.innerText = r;
    let bc = document.getElementById('bCount'); if (bc) bc.innerText = b;
    let rb = document.getElementById('rBar'); if (rb) rb.style.width = (r / mRed * 100) + '%';
    let bb = document.getElementById('bBar'); if (bb) bb.style.width = (b / mBlue * 100) + '%';
};

function trolleySwitchUser() {
    let val = document.getElementById('trolleyUser').value.trim().toUpperCase();
    if (!val) return alert('Please enter a Team/User name first!');
    tUser = val; tChecked.clear(); tRender(); tStats(); tListen();
    if (typeof sysLog === 'function') sysLog("SO Trolley Active", `Tracking started for ${tUser}`);
}

function trolleyConfirmReset() {
    if (!tUser) return;
    tChecked.clear(); db.ref('trolley/' + tUser).set([]); tRender(); tStats();
    if (typeof sysLog === 'function') sysLog("Trolley Reset", `User ${tUser} cleared their data.`);
    closeModal('trolleyResetModal');
}

function trolleyDownload() {
    if (!tUser) return alert('Please enter a User and click "Switch" first.');
    if (!confirm(`Download report for Team/User: ${tUser}?\n\nWARNING: After the download is complete, all checked data on the screen will be automatically reset.`)) return;

    let mRed = typeof maxRed !== 'undefined' ? maxRed : 450;
    let mBlue = typeof maxBlue !== 'undefined' ? maxBlue : 250;

    let now = new Date();
    let merah = [...tChecked].filter(n => n <= mRed);
    let biru = [...tChecked].filter(n => n > mRed);
    let bMerah = Array.from({ length: mRed }, (_, i) => i + 1).filter(n => !tChecked.has(n));
    let bBiru = Array.from({ length: mBlue }, (_, i) => i + mRed + 1).filter(n => !tChecked.has(n));

    if (tChecked.size > 0) {
        db.ref('ms_superapps/trolley_history').push({ user: tUser, timestamp: now.getTime(), checked: [...tChecked] });
    }

    let content = `USER: ${tUser}\nDATE: ${now.toLocaleDateString()}\nTIME: ${now.toLocaleTimeString()}\n\n[RED] TROLLEY (CHECKED):\n${merah.length ? merah.join(', ') : '-'}\n\n[RED] TROLLEY (UNCHECKED):\n${bMerah.length ? bMerah.join(', ') : '-'}\n\n[BLUE] TROLLEY (CHECKED):\n${biru.length ? biru.join(', ') : '-'}\n\n[BLUE] TROLLEY (UNCHECKED):\n${bBiru.length ? bBiru.join(', ') : '-'}`;
    let a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content])); a.download = 'trolley_' + tUser + '.txt'; a.click();

    tChecked.clear(); db.ref('trolley/' + tUser).set([]); tRender(); tStats();
    if (typeof sysLog === 'function') sysLog("Trolley Report", `Generated txt for ${tUser}.`);
}

// =========================================
// ANALYTICS HUB (Memory Vault Edition)
// =========================================
window.trolleyAuditVault = {};

function openAnalyticsHub() {
    let grid = document.getElementById('trolleyGrid');
    // THE FIX: Added robust safety checks so it doesn't crash if an element is missing
    if (grid) {
        grid.style.display = 'none';
        if (grid.previousElementSibling) grid.previousElementSibling.style.display = 'none';
    }

    let hub = document.getElementById('analyticsHubView');
    if (hub) {
        hub.style.display = 'flex';
        hub.style.height = '100%'; // Forces it to take up the screen
        setTimeout(() => hub.style.opacity = '1', 50);
    }

    let listEl = document.getElementById('analyticsMasterList');
    if (listEl) listEl.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted); font-weight: 600;">Fetching secure vault data...</div>';

    db.ref('ms_superapps/trolley_history').orderByChild('timestamp').once('value', snap => {
        if (snap.exists()) {
            let html = ''; let allData = [];
            snap.forEach(child => { let d = child.val(); d.key = child.key; allData.push(d); });
            allData.reverse();

            let countEl = document.getElementById('hubTotalCount'); if (countEl) countEl.innerText = allData.length;
            window.trolleyAuditVault = {};

            let mRed = typeof maxRed !== 'undefined' ? maxRed : 450;
            let mBlue = typeof maxBlue !== 'undefined' ? maxBlue : 250;

            allData.forEach((data) => {
                window.trolleyAuditVault[data.key] = data;
                let dDate = new Date(data.timestamp);
                let timeStr = dDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ", " + dDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                let total = data.checked ? data.checked.length : 0;
                let pct = Math.round((total / (mRed + mBlue)) * 100);

                // THE FIX: Sanitize Trolley Usernames
                let safeUser = (data.user || "Unknown").replace(/</g, "&lt;").replace(/>/g, "&gt;");

                html += `<div class="analytics-list-item" id="audit-item-${data.key}" onclick="renderAnalyticsDetail('${data.key}')" style="padding: 16px; border-radius: 12px; margin-bottom: 8px; cursor: pointer; border: 1px solid transparent; transition: all 0.2s;"><div style="display: flex; justify-content: space-between; align-items: center;"><div><div style="font-weight: 800; font-size: 14px; color: var(--text-main); margin-bottom: 4px;">${safeUser}</div><div style="font-size: 11px; font-weight: 600; color: var(--text-muted);">${timeStr}</div></div><div style="font-size: 20px; font-weight: 800; color: ${pct === 100 ? 'var(--accent-green)' : 'var(--text-main)'};">${pct}%</div></div></div>`;
            });
            if (listEl) listEl.innerHTML = html;
            if (allData.length > 0 && typeof renderAnalyticsDetail === 'function') { renderAnalyticsDetail(allData[0].key); }
        } else {
            if (listEl) listEl.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted);">Vault is empty.</div>';
        }
    });
}

function closeAnalyticsHub() {
    let hub = document.getElementById('analyticsHubView');
    if (hub) hub.style.opacity = '0';
    setTimeout(() => {
        if (hub) hub.style.display = 'none';
        let grid = document.getElementById('trolleyGrid');
        if (grid) { grid.style.display = 'grid'; if (grid.previousElementSibling) grid.previousElementSibling.style.display = 'flex'; }
    }, 300);
}

window.renderAnalyticsDetail = function (key) {
    document.querySelectorAll('.analytics-list-item').forEach(el => { el.style.background = 'transparent'; el.style.borderColor = 'transparent'; el.style.boxShadow = 'none'; });
    let activeItem = document.getElementById('audit-item-' + key);
    if (activeItem) { activeItem.style.background = 'var(--bg-main)'; activeItem.style.borderColor = 'var(--separator)'; activeItem.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; }

    let data = window.trolleyAuditVault[key]; if (!data) return;

    let mRed = typeof maxRed !== 'undefined' ? parseInt(maxRed) : 450;
    let mBlue = typeof maxBlue !== 'undefined' ? parseInt(maxBlue) : 250;

    let rChecked = data.checked ? data.checked.filter(n => n <= mRed).sort((a, b) => a - b) : [];
    let bChecked = data.checked ? data.checked.filter(n => n > mRed).sort((a, b) => a - b) : [];
    let rMissing = []; for (let i = 1; i <= mRed; i++) if (!rChecked.includes(i)) rMissing.push(i);
    let bMissing = []; for (let i = mRed + 1; i <= mRed + mBlue; i++) if (!bChecked.includes(i)) bMissing.push(i);

    let rPct = mRed > 0 ? Math.round((rChecked.length / mRed) * 100) : 0;
    let bPct = mBlue > 0 ? Math.round((bChecked.length / mBlue) * 100) : 0;
    let oPct = (mRed + mBlue) > 0 ? Math.round(((rChecked.length + bChecked.length) / (mRed + mBlue)) * 100) : 0;

    const pillGrid = (arr, color, bg) => arr.length > 0
        ? `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(42px, 1fr)); gap: 8px;">` + arr.map(n => `<div style="display:flex; justify-content:center; align-items:center; height:34px; border-radius:6px; font-size:13px; font-weight:800; color:${color}; background:${bg};">${n}</div>`).join('') + `</div>`
        : `<div style="font-size:13px; color:var(--text-muted); font-style:italic;">None</div>`;

    let panel = document.getElementById('analyticsDetailPanel');
    if (!panel) return;

    panel.innerHTML = `
    <div style="display: flex; justify-content: flex-end; gap: 12px; margin-bottom: 24px;" id="actionBar-${data.key}">
        <button class="btn btn-gray" style="padding: 10px 16px;" onclick="let el = document.getElementById('fullDetailsArea-${data.key}'); el.style.display = (el.style.display==='none'?'block':'none');"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" style="margin-right: 6px; vertical-align:-3px;"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg> Toggle Full Details</button>
        <div style="position: relative;">
            <button class="btn btn-primary" style="padding: 10px 16px;" onclick="let m = document.getElementById('exportMenu-${data.key}'); m.style.display = (m.style.display==='none'?'block':'none');">Export Report ▾</button>
            <div id="exportMenu-${data.key}" class="glass-panel" style="display: none; position: absolute; top: 100%; right: 0; margin-top: 8px; width: 220px; z-index: 1000; padding: 6px; box-shadow: 0 10px 40px rgba(0,0,0,0.2);">
                <div style="padding: 12px 14px; cursor: pointer; border-radius: 8px; font-size: 13px; font-weight: 700; color: var(--text-main); transition: 0.2s;" onmouseover="this.style.background='var(--separator)'" onmouseout="this.style.background='transparent'" onclick="exportAnalyticsImage('${data.key}', '${data.user}')"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" style="margin-right:8px; vertical-align:-3px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> Download as Image</div>
                <div style="height: 1px; background: var(--separator); margin: 4px 6px;"></div>
                <div style="padding: 12px 14px; cursor: pointer; border-radius: 8px; font-size: 13px; font-weight: 700; color: var(--text-main); transition: 0.2s;" onmouseover="this.style.background='var(--separator)'" onmouseout="this.style.background='transparent'" onclick="exportAnalyticsCSV('${data.key}', '${data.user}')"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" style="margin-right:8px; vertical-align:-3px;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="16" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg> Export Raw CSV</div>
            </div>
        </div>
    </div>
    <div id="analyticsCaptureArea" style="background: transparent; padding: 0; border-radius: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; border-bottom: 1px solid var(--separator); padding-bottom: 24px;">
            <div>
                <h3 style="margin: 0; font-size: 28px; font-weight: 800; color: var(--text-main); letter-spacing: -1px;">${data.user}</h3>
                <div style="font-size: 14px; font-weight: 600; color: var(--text-muted); margin-top: 4px;">Operator Audit Report</div>
                <div style="font-size: 12px; font-weight: 700; color: var(--accent-blue); margin-top: 6px; display: flex; align-items: center; gap: 4px;"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2.5" fill="none"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> ${new Date(data.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${new Date(data.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
            <div style="text-align: right;">
                <div style="font-size: 48px; font-weight: 800; color: ${oPct === 100 ? 'var(--accent-green)' : 'var(--text-main)'}; line-height: 1; letter-spacing: -2px;">${oPct}%</div>
                <div style="font-size: 11px; font-weight: 800; color: var(--text-muted); letter-spacing: 2px; margin-top: 8px;">COMPLETION</div>
            </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px;">
            <div style="padding: 24px; border-radius: 16px; border: 1px solid rgba(239, 68, 68, 0.2); background: rgba(239, 68, 68, 0.02);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;"><span style="font-weight: 800; font-size: 16px; color: var(--accent-red); display: flex; align-items: center; gap: 8px;"><span style="width: 10px; height: 10px; border-radius: 50%; background: var(--accent-red);"></span> RED TROLLEY</span><span style="font-weight: 800; font-size: 20px; color: var(--accent-red);">${rPct}%</span></div>
                <div style="height: 8px; border-radius: 8px; background: var(--card-bg); overflow: hidden; margin-bottom: 16px;"><div style="width: ${rPct}%; height: 100%; background: var(--accent-red);"></div></div>
                <div style="display: flex; justify-content: space-between; font-size: 14px; font-weight: 700;"><span style="color: var(--text-muted);">Checked: <span style="color: var(--text-main);">${rChecked.length}</span> / ${mRed}</span><span style="color: var(--accent-red);">Missing: ${rMissing.length}</span></div>
            </div>
            <div style="padding: 24px; border-radius: 16px; border: 1px solid rgba(37, 99, 235, 0.2); background: rgba(37, 99, 235, 0.02);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;"><span style="font-weight: 800; font-size: 16px; color: var(--accent-blue); display: flex; align-items: center; gap: 8px;"><span style="width: 10px; height: 10px; border-radius: 50%; background: var(--accent-blue);"></span> BLUE TROLLEY</span><span style="font-weight: 800; font-size: 20px; color: var(--accent-blue);">${bPct}%</span></div>
                <div style="height: 8px; border-radius: 8px; background: var(--card-bg); overflow: hidden; margin-bottom: 16px;"><div style="width: ${bPct}%; height: 100%; background: var(--accent-blue);"></div></div>
                <div style="display: flex; justify-content: space-between; font-size: 14px; font-weight: 700;"><span style="color: var(--text-muted);">Checked: <span style="color: var(--text-main);">${bChecked.length}</span> / ${mBlue}</span><span style="color: var(--accent-blue);">Missing: ${bMissing.length}</span></div>
            </div>
        </div>
        <div id="fullDetailsArea-${data.key}" style="display: none; margin-top: 32px; border-top: 1px solid var(--separator); padding-top: 32px;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px;">
                <div style="border-right: 1px solid var(--separator); padding-right: 32px;">
                    <div style="font-size: 13px; font-weight: 800; color: var(--accent-red); margin-bottom: 12px; letter-spacing: 1px;">MISSING RED (${rMissing.length})</div><div style="margin-bottom: 32px;">${pillGrid(rMissing, 'white', 'var(--accent-red)')}</div>
                    <div class="export-hide-checked" style="display: block;"><div style="font-size: 13px; font-weight: 800; color: var(--text-main); margin-bottom: 12px; letter-spacing: 1px;">CHECKED RED (${rChecked.length})</div><div>${pillGrid(rChecked, 'var(--accent-red)', 'rgba(239, 68, 68, 0.1)')}</div></div>
                </div>
                <div>
                    <div style="font-size: 13px; font-weight: 800; color: var(--accent-blue); margin-bottom: 12px; letter-spacing: 1px;">MISSING BLUE (${bMissing.length})</div><div style="margin-bottom: 32px;">${pillGrid(bMissing, 'white', 'var(--accent-blue)')}</div>
                    <div class="export-hide-checked" style="display: block;"><div style="font-size: 13px; font-weight: 800; color: var(--text-main); margin-bottom: 12px; letter-spacing: 1px;">CHECKED BLUE (${bChecked.length})</div><div>${pillGrid(bChecked, 'var(--accent-blue)', 'rgba(37, 99, 235, 0.1)')}</div></div>
                </div>
            </div>
        </div>
    </div>`;

    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            let m = document.getElementById('exportMenu-' + key);
            let btn = m ? m.previousElementSibling : null;
            if (m && m.style.display === 'block' && !m.contains(e.target) && !btn.contains(e.target)) { m.style.display = 'none'; document.removeEventListener('click', closeMenu); }
        });
    }, 100);
};

window.exportAnalyticsImage = function (key, user) {
    let menu = document.getElementById('exportMenu-' + key); if (menu) menu.style.display = 'none';
    let details = document.getElementById('fullDetailsArea-' + key); if (details) details.style.display = 'block';
    let captureArea = document.getElementById('analyticsCaptureArea');
    let checkedSections = captureArea.querySelectorAll('.export-hide-checked'); checkedSections.forEach(el => el.style.display = 'none');
    let oldPad = captureArea.style.padding; let oldBg = captureArea.style.background;
    captureArea.style.padding = '40px'; captureArea.style.background = 'var(--card-bg)';

    html2canvas(captureArea, { scale: 2, backgroundColor: getComputedStyle(document.body).backgroundColor }).then(canvas => {
        captureArea.style.padding = oldPad; captureArea.style.background = oldBg;
        checkedSections.forEach(el => el.style.display = 'block');
        let link = document.createElement('a'); link.download = `Audit_Report_${user.replace(/\s+/g, '_')}.png`; link.href = canvas.toDataURL('image/png'); link.click();
    });
};

window.exportAnalyticsCSV = function (key, user) {
    let menu = document.getElementById('exportMenu-' + key); if (menu) menu.style.display = 'none';
    let data = window.trolleyAuditVault[key]; let checked = data.checked || [];
    let mRed = typeof maxRed !== 'undefined' ? parseInt(maxRed) : 450;
    let mBlue = typeof maxBlue !== 'undefined' ? parseInt(maxBlue) : 250;

    let csv = "Status,Trolley Type,Trolley Number\n";
    for (let i = 1; i <= mRed; i++) csv += `${checked.includes(i) ? 'Checked' : 'Missing'},Red,${i}\n`;
    for (let i = mRed + 1; i <= mRed + mBlue; i++) csv += `${checked.includes(i) ? 'Checked' : 'Missing'},Blue,${i}\n`;

    let blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); let link = document.createElement("a");
    link.href = URL.createObjectURL(blob); link.download = `Audit_Raw_${user.replace(/\s+/g, '_')}.csv`; link.click();
};

window.openUncheckedReportModal = function () { openModal('trolleyUncheckedModal'); generateUncheckedReport(); };

window.generateUncheckedReport = function () {
    let periodDays = parseInt(document.getElementById('trolleyReportPeriod').value) || 7;
    let cutoffTime = Date.now() - (periodDays * 24 * 60 * 60 * 1000);
    let container = document.getElementById('uncheckedReportContent');
    container.innerHTML = '<div style="display: flex; flex-direction: column; align-items: center; gap: 16px; margin-top: 40px;"><div class="enterprise-spinner"></div><div style="color: var(--accent-blue); font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">Scanning Vault Telemetry...</div></div>';

    db.ref('ms_superapps/trolley_history').orderByChild('timestamp').startAt(cutoffTime).once('value', snap => {
        let allChecked = new Set(); let totalSessions = 0;
        if (snap.exists()) {
            snap.forEach(child => { let d = child.val(); if (d.checked && Array.isArray(d.checked)) { d.checked.forEach(num => allChecked.add(num)); } totalSessions++; });
        }

        let mRed = typeof maxRed !== 'undefined' ? parseInt(maxRed) : 450;
        let mBlue = typeof maxBlue !== 'undefined' ? parseInt(maxBlue) : 250;
        let missingRed = []; for (let i = 1; i <= mRed; i++) { if (!allChecked.has(i)) missingRed.push(i); }
        let missingBlue = []; for (let i = mRed + 1; i <= mRed + mBlue; i++) { if (!allChecked.has(i)) missingBlue.push(i); }

        const pillGrid = (arr, color, bg) => arr.length > 0 ? `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(42px, 1fr)); gap: 8px;">` + arr.map(n => `<div style="display:flex; justify-content:center; align-items:center; height:34px; border-radius:6px; font-size:13px; font-weight:800; color:${color}; background:${bg};">${n}</div>`).join('') + `</div>` : `<div style="font-size:14px; font-weight: 700; color:var(--accent-green); padding: 16px; border: 1px solid rgba(16,185,129,0.2); background: rgba(16,185,129,0.05); border-radius: 10px;">Perfect Audit! 100% of trolleys in this category were checked.</div>`;

        container.innerHTML = `<div style="margin-bottom: 24px; padding: 16px 20px; border-radius: 12px; background: rgba(37,99,235,0.05); border: 1px solid rgba(37,99,235,0.2); font-size: 14px; color: var(--text-main); font-weight: 600;">Analyzed <span style="color: var(--accent-blue); font-size: 18px; font-weight: 800;">${totalSessions}</span> auditing sessions recorded in the last ${periodDays} days.</div><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px;"><div><div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;"><div style="font-size: 13px; font-weight: 800; color: var(--accent-red); letter-spacing: 1px;">NEVER CHECKED (RED)</div><div style="font-size: 18px; font-weight: 900; color: white; background: var(--accent-red); padding: 4px 12px; border-radius: 6px;">${missingRed.length}</div></div>${pillGrid(missingRed, 'white', 'var(--accent-red)')}</div><div><div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;"><div style="font-size: 13px; font-weight: 800; color: var(--accent-blue); letter-spacing: 1px;">NEVER CHECKED (BLUE)</div><div style="font-size: 18px; font-weight: 900; color: white; background: var(--accent-blue); padding: 4px 12px; border-radius: 6px;">${missingBlue.length}</div></div>${pillGrid(missingBlue, 'white', 'var(--accent-blue)')}</div></div>`;
        window.currentUncheckedReport = { period: periodDays, sessions: totalSessions, missingRed: missingRed, missingBlue: missingBlue };
    });
};

window.downloadUncheckedReportCSV = function () {
    let rep = window.currentUncheckedReport; if (!rep) return alert("No report generated yet. Please wait for the analysis to finish.");
    let csv = `UNCHECKED TROLLEY REPORT - LAST ${rep.period} DAYS\nTotal Auditing Sessions Analyzed: ${rep.sessions}\n\nMISSING RED TROLLEYS (Total: ${rep.missingRed.length})\n`;
    for (let i = 0; i < rep.missingRed.length; i += 10) { csv += rep.missingRed.slice(i, i + 10).join(",") + "\n"; }
    csv += `\nMISSING BLUE TROLLEYS (Total: ${rep.missingBlue.length})\n`;
    for (let i = 0; i < rep.missingBlue.length; i += 10) { csv += rep.missingBlue.slice(i, i + 10).join(",") + "\n"; }
    let blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); let link = document.createElement("a");
    link.href = URL.createObjectURL(blob); link.download = `Unchecked_Trolleys_${rep.period}Days.csv`; link.click();
};
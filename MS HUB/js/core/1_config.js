/* =========================================
   1. CORE CONFIGURATION & GLOBAL VAULT
   ========================================= */

// 1. Firebase Connection
const firebaseConfig = {
    apiKey: "AIzaSyCKg8MnIAMI3v4Q2pfRWGkH695cvU2uCXI",
    databaseURL: "https://stock-opname-trolley-default-rtdb.asia-southeast1.firebasedatabase.app",
};
if (!firebase.apps.length) { firebase.initializeApp(firebaseConfig); }
const db = firebase.database();

// 2. Global Database References (RESTORED TO ORIGINAL PATHS)
const sysHistRef = db.ref('ms_superapps/history');
const configRef = db.ref('ms_superapps/config');
const barcodeDBRef = db.ref('ms_superapps/barcodeDB');
const promoDBRef = db.ref('ms_superapps/promoDB');
const scheduleDBRef = db.ref('ms_superapps/scheduleDB');
const usersDBRef = db.ref('ms_superapps/users');
const requestsDBRef = db.ref('ms_superapps/access_requests');

// 3. Global Variables
var sysHist = [];
var maxRed = 450; 
var maxBlue = 250;
var usersDB = {}; 
var requestsDB = {};
var barcodeDB = {}; 
var promoDB = []; 
var scheduleDB = []; 
var currentScheduleMonth = "MAR"; 
var currentScheduleYear = "2026";
var currentUserSession = "";
var currentUserRole = "";
var targetAdminApp = "";
var tempAdminOverride = false;

// 4. Global Utilities
window.formatK = (num) => num >= 1000 ? (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : num;

window.parseCSVLine = function (text, delimiter) {
    let ret = []; let state = 0; let val = "";
    for (let i = 0; i < text.length; i++) {
        let c = text[i];
        if (state === 0 && c === '"') state = 1; else if (state === 1 && c === '"') state = 0; else if (state === 0 && c === delimiter) { ret.push(val); val = ""; } else val += c;
    }
    ret.push(val); return ret;
};

// =========================================
// ADVANCED 30-DAY LOGGING ENGINE
// =========================================
window.sysLog = function (title, desc) {
    if (typeof db === 'undefined') return;
    let user = window.currentUserSession || "SYSTEM";
    sysHistRef.push({
        title: title,
        desc: desc,
        user: user,
        time: Date.now()
    });
};

window.filterSystemLogs = function () {
    let q = document.getElementById('logSearchInput').value.toLowerCase();
    document.querySelectorAll('.log-entry-row').forEach(row => {
        let txt = row.innerText.toLowerCase();
        row.style.display = txt.includes(q) ? 'flex' : 'none';
    });
};

function renderGroupedLogs() {
    let container = document.getElementById('sysHistoryContainer');
    if (!container) return;
    if (sysHist.length === 0) { container.innerHTML = `<div style="padding: 16px; color: var(--text-muted); font-weight: 500;">No system logs found.</div>`; return; }

    let grouped = {};
    sysHist.forEach(log => {
        if (!log.time || isNaN(new Date(log.time).getTime())) return;

        let d = new Date(log.time);
        let dateKey = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

        // THE FIX: We now store the exact millisecond timestamp to guarantee a perfect sort
        if (!grouped[dateKey]) grouped[dateKey] = { items: [], latest: 0 };
        grouped[dateKey].items.push(log);
        if (log.time > grouped[dateKey].latest) grouped[dateKey].latest = log.time;
    });

    let html = '';
    let isFirst = true;

    // THE FIX: Sort the days by actual mathematical time, NOT by text
    let sortedDates = Object.keys(grouped).sort((a, b) => grouped[b].latest - grouped[a].latest);

    sortedDates.forEach(dateKey => {
        grouped[dateKey].items.sort((a, b) => b.time - a.time);

        let isOpen = isFirst ? 'block' : 'none';
        let arrow = isFirst ? '▾' : '▸';
        isFirst = false;

        html += `
        <div style="border: 1px solid var(--separator); border-radius: 12px; margin-bottom: 8px; overflow: hidden;">
            <div style="padding: 12px 16px; background: rgba(0,0,0,0.2); font-size: 13px; font-weight: 800; color: var(--text-main); cursor: pointer; display: flex; justify-content: space-between;" onclick="let b = this.nextElementSibling; if(b.style.display === 'none'){b.style.display='block'; this.querySelector('span').innerText='▾';}else{b.style.display='none'; this.querySelector('span').innerText='▸';}">
                ${dateKey} <span>${arrow}</span>
            </div>
            <div style="display: ${isOpen}; background: var(--bg-main);">
        `;

        grouped[dateKey].items.forEach(log => {
            let t = new Date(log.time).toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'});
            
            // THE FIX: String() guarantees null/missing logs won't crash the Settings page
            let safeUser = String(log.user || "System").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            let safeTitle = String(log.title || "Unknown Action").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            let safeDesc = String(log.desc || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");

            // ... (keep your html += block the exact same) ...

            html += `
                <div class="log-entry-row" style="padding: 12px 16px; border-bottom: 1px solid var(--separator); display: flex; gap: 16px; align-items: center;">
                    <div style="width: 70px; flex-shrink: 0; font-size: 11px; font-weight: 700; color: var(--text-muted);">${t}</div>
                    <div style="width: 50px; flex-shrink: 0; font-size: 11px; font-weight: 800; color: var(--accent-blue); background: rgba(37,99,235,0.1); text-align: center; padding: 4px; border-radius: 6px;">${safeUser}</div>
                    <div style="flex: 1;">
                        <div style="font-size: 13px; font-weight: 700; color: var(--text-main);">${safeTitle}</div>
                        <div style="font-size: 12px; color: var(--text-muted);">${safeDesc}</div>
                    </div>
                </div>
            `;
        });
        html += `</div></div>`;
    });

    container.innerHTML = html;
}

// =========================================
// RBAC USER MANAGEMENT ENGINE (FULL DATA)
// =========================================

window.renderAccessRequests = function () {
    let container = document.getElementById('accessRequestsContainer');
    let badge = document.getElementById('pendingRequestCount');
    if (!container) return;

    let reqKeys = Object.keys(requestsDB);
    if (badge) badge.innerText = reqKeys.length;

    if (reqKeys.length === 0) {
        container.innerHTML = `<div style="color: var(--text-muted); font-size: 13px; font-weight: 500;">No pending requests.</div>`;
        return;
    }

    let html = '';
    reqKeys.forEach(k => {
        let r = requestsDB[k];
        // Ensure name and NIK safely pass into the HTML string safely to prevent quotation breaks
        let safeName = r.name ? r.name.replace(/'/g, "\\'") : "UNKNOWN";
        let safeNik = r.nik ? r.nik.toString() : "N/A";

        html += `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px; background: var(--bg-main); border: 1px solid var(--separator); border-radius: 12px;">
            <div>
                <div style="font-size: 14px; font-weight: 800; color: var(--text-main); margin-bottom: 4px;">${r.name} <span style="font-weight:600; color:var(--text-muted); font-size:12px;">(NIK: ${r.nik})</span></div>
                <div style="font-size: 12px; font-weight: 700; color: var(--accent-blue);">Requested ID: ${r.id}</div>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-green" style="padding: 6px 12px; font-size: 11px;" onclick="approveAccess('${k}', '${r.id}', '${r.pass}', '${safeName}', '${safeNik}')">Approve</button>
                <button class="btn btn-red" style="padding: 6px 12px; font-size: 11px;" onclick="rejectAccess('${k}')">Reject</button>
            </div>
        </div>`;
    });
    container.innerHTML = html;
};

window.approveAccess = function (reqKey, requestedId, requestedPass, reqName, reqNik) {
    if (!requestedId || !requestedPass) return;
    document.getElementById('approveReqKey').value = reqKey;
    document.getElementById('approveReqId').value = requestedId;
    document.getElementById('approveReqPass').value = requestedPass;
    document.getElementById('approveReqName').value = reqName || "Manual Entry";
    document.getElementById('approveReqNik').value = reqNik || "N/A";
    document.getElementById('approveReqRole').value = 'MS';
    openModal('approveAccessModal');
};

window.confirmApproveAccess = function () {
    let reqKey = document.getElementById('approveReqKey').value;
    let requestedId = document.getElementById('approveReqId').value;
    let requestedPass = document.getElementById('approveReqPass').value;
    let reqName = document.getElementById('approveReqName').value;
    let reqNik = document.getElementById('approveReqNik').value;
    let role = document.getElementById('approveReqRole').value;

    // Convert their 3-letter ID into the background email
    let email = requestedId.toLowerCase() + "@mshub.com";

    // Create an invisible secondary Firebase instance so the Admin doesn't get logged out
    const secondaryApp = firebase.initializeApp(firebaseConfig, "SecondaryApp");

    // Tell the secondary app to create the auth credential
    secondaryApp.auth().createUserWithEmailAndPassword(email, requestedPass)
        .then(() => {
            // Success! Clean up the invisible app
            secondaryApp.auth().signOut();
            secondaryApp.delete();

            // Now, save their profile data to your Realtime Database just like before
            usersDBRef.child(requestedId).set({
                pass: requestedPass,
                role: role,
                name: reqName,
                nik: reqNik
            }).then(() => {
                requestsDBRef.child(reqKey).remove();
                sysLog("Access Granted", `Approved and created user: ${requestedId} [${role}]`);
                closeModal('approveAccessModal');
                alert("Success! User authenticated and added to the roster.");
            });
        })
        .catch((error) => {
            secondaryApp.delete();
            alert("Error creating user: " + error.message);
        });
};

window.rejectAccess = function (reqKey) {
    if (confirm("Are you sure you want to reject and delete this access request?")) {
        requestsDBRef.child(reqKey).remove();
        sysLog("Access Rejected", `Deleted an access request.`);
    }
};

window.renderUserRoster = function () {
    let container = document.getElementById('userRosterContainer');
    let countEl = document.getElementById('totalUserCount');
    if (!container) return;

    let userKeys = Object.keys(usersDB);
    if (countEl) countEl.innerText = userKeys.length;

    let html = '';
    userKeys.forEach(u => {
        let uData = usersDB[u];
        let role = uData.role || "MS";
        let uName = uData.name || "System User";
        let uNik = uData.nik || "N/A";
        let badgeColor = role.includes('Admin') ? 'var(--accent-red)' : role === 'Checker' ? 'var(--accent-green)' : 'var(--accent-blue)';

        html += `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px; background: var(--bg-main); border: 1px solid var(--separator); border-radius: 12px;">
            <div style="display: flex; align-items: center; gap: 12px;">
                <div style="width: 40px; height: 40px; border-radius: 10px; background: rgba(255,255,255,0.05); border: 1px solid var(--separator); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; color: var(--text-main);">${u.substring(0, 2).toUpperCase()}</div>
                <div>
                    <div style="font-size: 14px; font-weight: 800; color: var(--text-main); margin-bottom: 2px;">${uName} <span style="color:var(--accent-blue); font-size:11px; margin-left:4px;">[${u}]</span></div>
                    <div style="font-size: 11px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">NIK: ${uNik}</div>
                    <div style="font-size: 10px; font-weight: 800; color: ${badgeColor}; letter-spacing: 0.5px; text-transform: uppercase;">${role}</div>
                </div>
            </div>
            <button class="btn btn-gray" style="padding: 6px 12px; font-size: 11px;" onclick="openEditUser('${u}')">Manage</button>
        </div>`;
    });
    container.innerHTML = html;
};

window.openEditUser = function (userId) {
    let uData = usersDB[userId];
    if (!uData) return;
    document.getElementById('editUserKey').value = userId;
    document.getElementById('editUserId').value = userId;
    document.getElementById('editUserName').value = uData.name || "";
    document.getElementById('editUserNik').value = uData.nik || "";
    document.getElementById('editUserPass').value = uData.pass || "";
    document.getElementById('editUserRole').value = uData.role || "MS";
    openModal('editUserModal');
};

window.saveUserEdit = function () {
    let id = document.getElementById('editUserKey').value;
    let name = document.getElementById('editUserName').value.trim() || "System User";
    let nik = document.getElementById('editUserNik').value.trim() || "N/A";
    let pass = document.getElementById('editUserPass').value.trim();
    let role = document.getElementById('editUserRole').value;

    if (!pass) return alert("Passcode cannot be empty.");

    usersDBRef.child(id).update({
        pass: pass,
        role: role,
        name: name,
        nik: nik
    }).then(() => {
        sysLog("User Updated", `Modified profile and clearance for ${id}.`);
        closeModal('editUserModal');
    });
};

window.deleteUserRecord = function () {
    let id = document.getElementById('editUserKey').value;
    if (confirm(`CRITICAL: Are you sure you want to permanently delete user ${id}? They will lose all access.`)) {
        usersDBRef.child(id).remove().then(() => {
            sysLog("User Deleted", `Revoked all access and deleted ${id}.`);
            closeModal('editUserModal');
        });
    }
};

window.addNewUserManual = function () {
    let u = document.getElementById('newUserId').value.trim().toUpperCase();
    let name = document.getElementById('newUserName').value.trim() || "Manual Entry";
    let nik = document.getElementById('newUserNik').value.trim() || "N/A";
    let p = document.getElementById('newUserPass').value.trim();
    let r = document.getElementById('newUserRole').value;

    if (!u || !p) return alert("Please enter both User ID and Passcode.");
    if (usersDB[u] || u === 'GOD') return alert("This User ID is already taken.");

    usersDBRef.child(u).set({
        pass: p,
        role: r,
        name: name,
        nik: nik
    }).then(() => {
        document.getElementById('newUserId').value = "";
        document.getElementById('newUserName').value = "";
        document.getElementById('newUserNik').value = "";
        document.getElementById('newUserPass').value = "";
        sysLog("User Added", `Manual profile creation for: ${u} [${r}]`);
        closeModal('newUserModal');
    });
};

// =========================================
// 5. GLOBAL DATA SYNC (Firebase Listeners)
// =========================================

window.renderDatabaseStatuses = function () {
    // ... (Keep your existing renderDatabaseStatuses code inside here exactly the same) ...
    let sBc = document.getElementById('settingsDbStatusBc');
    if (sBc) { let c = Object.keys(barcodeDB).length; sBc.innerText = c > 0 ? `${Math.floor(c / 2).toLocaleString()} Items` : "No DB"; }
    let sPr = document.getElementById('settingsDbStatusPr');
    if (sPr) { sPr.innerText = promoDB.length > 0 ? `${promoDB.length} Promos` : "No Promos"; }
    let sSch = document.getElementById('settingsDbStatusSch');
    if (sSch) { sSch.innerText = scheduleDB.length > 0 ? `${scheduleDB.length} Personnel (${currentScheduleMonth} ${currentScheduleYear})` : "No Roster"; }

    let rInput = document.getElementById('cfgMaxRed'); if (rInput) rInput.value = maxRed;
    let bInput = document.getElementById('cfgMaxBlue'); if (bInput) bInput.value = maxBlue;

    if (typeof window.updateGeoStatusUI === 'function') { window.updateGeoStatusUI(); } 
    else {
        let rMap = document.getElementById('geoStatusRegency'); let dMap = document.getElementById('geoStatusDistrict'); let vMap = document.getElementById('geoStatusVillage');
        if (rMap) rMap.innerText = (window.geoData && window.geoData.regency) ? 'ONLINE' : 'MISSING DB';
        if (dMap) dMap.innerText = (window.geoData && window.geoData.district) ? 'ONLINE' : 'MISSING DB';
        if (vMap) vMap.innerText = (window.geoData && window.geoData.village) ? 'ONLINE' : 'MISSING DB';
    }
};

// 🛡️ THE FIX: Removed the DOMContentLoaded wrapper so these fire instantly!
configRef.on('value', snap => {
    let data = snap.val() || { maxRed: 450, maxBlue: 250 };
    maxRed = parseInt(data.maxRed) || 450; maxBlue = parseInt(data.maxBlue) || 250;
    if (window.loadedViews && window.loadedViews['configView']) {
        let rInput = document.getElementById('cfgMaxRed'); if (rInput) rInput.value = maxRed;
        let bInput = document.getElementById('cfgMaxBlue'); if (bInput) bInput.value = maxBlue;
    }
    if (window.loadedViews && window.loadedViews['trolleyView'] && typeof updateTrolleyLabels === 'function') updateTrolleyLabels();
});

usersDBRef.on('value', snap => {
    usersDB = snap.val() || {};
    if (window.loadedViews && window.loadedViews['configView'] && typeof renderUserRoster === 'function') renderUserRoster();
});

requestsDBRef.on('value', snap => {
    requestsDB = snap.val() || {};
    if (window.loadedViews && window.loadedViews['configView'] && typeof renderAccessRequests === 'function') renderAccessRequests();
});

barcodeDBRef.on('value', snap => {
    barcodeDB = snap.val() || {};
    if (window.loadedViews && window.loadedViews['configView'] && typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
});

promoDBRef.on('value', snap => {
    promoDB = snap.val() || [];
    if (window.loadedViews && window.loadedViews['configView'] && typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
    if (window.loadedViews && window.loadedViews['hubView'] && typeof updateFintechDashboard === 'function') updateFintechDashboard();
});

scheduleDBRef.on('value', snap => {
    let data = snap.val();
    if (data && data.month) { currentScheduleMonth = data.month; currentScheduleYear = data.year; scheduleDB = data.personnel || []; } else { scheduleDB = []; }
    if (window.loadedViews && window.loadedViews['configView'] && typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
    if (window.loadedViews && window.loadedViews['scheduleView'] && typeof renderScheduleCalendar === 'function') renderScheduleCalendar();
    if (window.loadedViews && window.loadedViews['hubView'] && typeof updateFintechDashboard === 'function') updateFintechDashboard();
});

sysHistRef.on('value', snap => {
    let rawData = snap.val() || {}; let logsArray = []; let now = Date.now(); let thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    for (let key in rawData) { let log = rawData[key]; if (now - log.time > thirtyDaysMs) { sysHistRef.child(key).remove(); } else { logsArray.push(log); } }
    sysHist = logsArray;
    if (window.loadedViews && window.loadedViews['configView']) renderGroupedLogs();
});

// We keep the UI dropdown injection safely inside DOMContentLoaded
document.addEventListener("DOMContentLoaded", () => {
    const advancedRoles = `
        <option value="MS">MS (Standard + Reg)</option>
        <option value="MR">MR (Registration Only)</option>
        <option value="Checker">Checker (Trolley + Checker)</option>
        <option value="Admin_MS">Admin MS (Manage MS Apps)</option>
        <option value="Admin_MR">Admin MR (Manage Reg Only)</option>
        <option value="Admin">Global Admin (Full Control)</option>
    `;
    let sel1 = document.getElementById('newUserRole'); if (sel1) sel1.innerHTML = advancedRoles;
    let sel2 = document.getElementById('editUserRole'); if (sel2) sel2.innerHTML = advancedRoles;
    let sel3 = document.getElementById('approveReqRole'); if (sel3) sel3.innerHTML = advancedRoles;
});

document.addEventListener("DOMContentLoaded", () => {
    configRef.on('value', snap => {
        let data = snap.val() || { maxRed: 450, maxBlue: 250 };
        maxRed = parseInt(data.maxRed) || 450; maxBlue = parseInt(data.maxBlue) || 250;
        // Only update DOM inputs if config view HTML has been loaded
        if (window.loadedViews && window.loadedViews['configView']) {
            let rInput = document.getElementById('cfgMaxRed'); if (rInput) rInput.value = maxRed;
            let bInput = document.getElementById('cfgMaxBlue'); if (bInput) bInput.value = maxBlue;
        }
        // Also update trolley labels if trolley view is loaded
        if (window.loadedViews && window.loadedViews['trolleyView'] && typeof updateTrolleyLabels === 'function') {
            updateTrolleyLabels();
        }
    });

    usersDBRef.on('value', snap => {
        usersDB = snap.val() || {};
        if (window.loadedViews && window.loadedViews['configView'] && typeof renderUserRoster === 'function') renderUserRoster();
    });
    requestsDBRef.on('value', snap => {
        requestsDB = snap.val() || {};
        if (window.loadedViews && window.loadedViews['configView'] && typeof renderAccessRequests === 'function') renderAccessRequests();
    });

    barcodeDBRef.on('value', snap => {
        barcodeDB = snap.val() || {};
        if (window.loadedViews && window.loadedViews['configView'] && typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
    });

    promoDBRef.on('value', snap => {
        promoDB = snap.val() || [];
        if (window.loadedViews && window.loadedViews['configView'] && typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
        if (window.loadedViews && window.loadedViews['hubView'] && typeof updateFintechDashboard === 'function') updateFintechDashboard();
    });

    scheduleDBRef.on('value', snap => {
        let data = snap.val();
        if (data && data.month) {
            currentScheduleMonth = data.month; currentScheduleYear = data.year; scheduleDB = data.personnel || [];
        } else { scheduleDB = []; }
        if (window.loadedViews && window.loadedViews['configView'] && typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
        if (window.loadedViews && window.loadedViews['scheduleView'] && typeof renderScheduleCalendar === 'function') renderScheduleCalendar();
        if (window.loadedViews && window.loadedViews['hubView'] && typeof updateFintechDashboard === 'function') updateFintechDashboard();
    });

    sysHistRef.on('value', snap => {
        let rawData = snap.val() || {}; let logsArray = []; let now = Date.now(); let thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        for (let key in rawData) { let log = rawData[key]; if (now - log.time > thirtyDaysMs) { sysHistRef.child(key).remove(); } else { logsArray.push(log); } }
        sysHist = logsArray;
        if (window.loadedViews && window.loadedViews['configView']) renderGroupedLogs();
    });

    // buildTrolleyGrid is now called from openApp() when the trolley view HTML is loaded

    // DYNAMIC INJECTION: Add Departmental Admin Roles to UI Dropdowns
    const advancedRoles = `
        <option value="MS">MS (Standard + Reg)</option>
        <option value="MR">MR (Registration Only)</option>
        <option value="Checker">Checker (Trolley + Checker)</option>
        <option value="Admin_MS">Admin MS (Manage MS Apps)</option>
        <option value="Admin_MR">Admin MR (Manage Reg Only)</option>
        <option value="Admin">Global Admin (Full Control)</option>
    `;
    let sel1 = document.getElementById('newUserRole'); if (sel1) sel1.innerHTML = advancedRoles;
    let sel2 = document.getElementById('editUserRole'); if (sel2) sel2.innerHTML = advancedRoles;
    let sel3 = document.getElementById('approveReqRole'); if (sel3) sel3.innerHTML = advancedRoles;
});

// CONFIG UI FUNCTIONS
window.updateLimits = function () {
    maxRed = parseInt(document.getElementById('cfgMaxRed').value) || 450; maxBlue = parseInt(document.getElementById('cfgMaxBlue').value) || 250;
    configRef.update({ maxRed: maxRed, maxBlue: maxBlue }); sysLog("Limits Changed", `Red: ${maxRed}, Blue: ${maxBlue}`);
};

window.loadBarcodeDB = function (e) {
    let file = e.target.files[0]; if (!file) return; let reader = new FileReader();
    reader.onload = ev => {
        let lines = ev.target.result.split(/\r?\n/); let tempDB = {};
        for (let i = 1; i < lines.length; i++) {
            let cols = parseCSVLine(lines[i], ',');
            if (cols.length >= 6) {
                let plu = String(cols[3]).replace(/^0+/, '').trim(); let desc = cols[4] ? cols[4].trim() : ""; let bc = cols[5] ? cols[5].trim() : "";
                if (plu) tempDB[plu] = { d: desc, b: bc }; if (bc) tempDB[bc] = { d: desc, p: plu };
            }
        }
        barcodeDBRef.set(tempDB).then(() => { sysLog("Database Upload", `Barcode DB synced.`); });
    }; reader.readAsText(file);
};
window.clearBarcodeDB = function () { if (confirm("Wipe Global Barcode DB?")) { barcodeDBRef.set({}); sysLog("Database Cleared", "Global Barcode DB wiped."); } };

window.loadPromoDB = function (e) {
    let file = e.target.files[0]; if (!file) return; let reader = new FileReader();
    reader.onload = ev => {
        let lines = ev.target.result.split(/\r?\n/); let tempPromo = [];
        for (let i = 1; i < lines.length; i++) {
            let cols = parseCSVLine(lines[i], ';');
            if (cols.length >= 8) {
                let code = cols[0] ? cols[0].trim() : ""; let plu = String(cols[1]).replace(/^0+/, '').trim();
                let name = cols[2] ? cols[2].trim() : ""; let mech = cols[3] ? cols[3].trim() : ""; let qtyOut = cols[5] ? cols[5].trim() : "0";
                let start = cols[6] ? cols[6].trim() : ""; let end = cols[7] ? cols[7].trim() : "";
                if (code && plu) tempPromo.push({ code, plu, name, mech, qtyOut, start, end });
            }
        }
        promoDBRef.set(tempPromo).then(() => { sysLog("Database Upload", `Promo DB synced.`); });
    }; reader.readAsText(file);
};
window.clearPromoDB = function () { if (confirm("Wipe Global Promo DB?")) { promoDBRef.set([]); sysLog("Database Cleared", "Global Promo DB wiped."); } };

window.triggerScheduleUpload = function () { closeModal('scheduleSetupModal'); document.getElementById('scheduleUpload').click(); };

window.loadScheduleDB = function (e) {
    let file = e.target.files[0]; if (!file) return; let m = document.getElementById('schSetupMonth').value; let y = document.getElementById('schSetupYear').value;
    let reader = new FileReader();
    reader.onload = ev => {
        let lines = ev.target.result.split(/\r?\n/); let tempSch = [];
        for (let i = 1; i < lines.length; i++) {
            let cols = parseCSVLine(lines[i], ',');
            if (cols.length >= 30) {
                let p = { dept: cols[0], name: cols[1], nik: cols[2], shifts: {} };
                for (let d = 3; d < cols.length; d++) { if (cols[d]) p.shifts[(d - 2).toString()] = cols[d].trim().toUpperCase(); }
                tempSch.push(p);
            }
        }
        scheduleDBRef.set({ month: m, year: y, personnel: tempSch }).then(() => { sysLog("Database Upload", `Schedule DB synced for ${m} ${y}.`); });
    }; reader.readAsText(file);
};
window.clearScheduleDB = function () { if (confirm("Wipe Global Roster DB?")) { scheduleDBRef.set({}); sysLog("Database Cleared", "Global Roster DB wiped."); } };

// UPGRADED ADMIN ROUTING OVERRIDE
window.verifyAdmin = function () {
    let u = document.getElementById('adminUser').value.trim().toUpperCase();
    let p = document.getElementById('adminPass').value;

    let isValid = false;
    if (u === 'GOD' && p === "Greedisland6!") isValid = true;
    else if (usersDB[u] && usersDB[u].pass === p && usersDB[u].role === 'Admin') isValid = true;

    if (isValid) {
        sysLog("Admin Unlocked", `Admin override accessed by ${u}.`);
        document.getElementById('adminUser').value = ""; document.getElementById('adminPass').value = "";
        closeModal('adminAuthModal');

        if (window.targetAdminApp && window.targetAdminApp.startsWith('processMember:')) {
            window.tempAdminOverride = true;
            let memId = window.targetAdminApp.split(':')[1];
            openProcessMember(memId);
        } else {
            openApp(window.targetAdminApp);
        }
    } else {
        alert("Access Denied: Incorrect Admin Credentials.");
    }
};
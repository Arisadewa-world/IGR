/* =========================================
   FINTECH DASHBOARD ENGINE (Command Center)
   ========================================= */

// Number formatter for thousands (e.g., 1500 -> 1.5K)
const formatK = (num) => num >= 1000 ? (num/1000).toFixed(1).replace(/\.0$/, '') + 'K' : num;

// Check if a promo falls within a specific month and year
function isPromoInMonthYear(startStr, endStr, targetMonthName, targetYear) {
    if(!startStr || !endStr) return true;
    const months = {"JAN":0,"FEB":1,"MAR":2,"APR":3,"MAY":4,"JUN":5,"JUL":6,"AUG":7,"SEP":8,"OCT":9,"NOV":10,"DEC":11};
    let p1 = startStr.split('-'); let p2 = endStr.split('-');
    if(p1.length !== 3 || p2.length !== 3) return true;
    
    let sDate = new Date(p1[2], months[p1[1].toUpperCase()], p1[0]);
    let eDate = new Date(p2[2], months[p2[1].toUpperCase()], p2[0]); 
    eDate.setHours(23, 59, 59);
    
    let targetMonthIdx = months[targetMonthName.toUpperCase()];
    let targetStart = new Date(targetYear, targetMonthIdx, 1);
    let targetEnd = new Date(targetYear, targetMonthIdx + 1, 0, 23, 59, 59);
    
    return sDate <= targetEnd && eDate >= targetStart;
}

// Master function to refresh all Command Center widgets
window.updateFintechDashboard = function() {
    let today = new Date().getDate().toString(); 
    let now = new Date();
    let currentMonthName = now.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    
    // --- 1. Roster & Shift Widget ---
    let p = 0, t = 0, s = 0, spv = "-"; 
    // Ensure scheduleDB is available from global scope (1_config.js)
    if (typeof scheduleDB !== 'undefined' && currentScheduleMonth === currentMonthName && currentScheduleYear === now.getFullYear().toString()) {
        scheduleDB.forEach(person => {
            let shift = person.shifts ? person.shifts[today] : null;
            if(shift === 'P' || shift === 'P9') p++; 
            if(shift === 'T') t++; 
            if(shift === 'S') s++;
            if(person.dept === 'SPV' && ['P','T','S'].includes(shift)) { 
                spv = spv === "-" ? person.name.split(' ')[0] : spv + ", " + person.name.split(' ')[0]; 
            }
        });
    }
    let elShiftP = document.getElementById('ftShiftP'); if(elShiftP) elShiftP.innerText = p; 
    let elShiftT = document.getElementById('ftShiftT'); if(elShiftT) elShiftT.innerText = t;
    let elShiftS = document.getElementById('ftShiftS'); if(elShiftS) elShiftS.innerText = s; 
    let elShiftSPV = document.getElementById('ftShiftSPV'); if(elShiftSPV) elShiftSPV.innerText = spv;

    // --- 2. Promo & PLU Widget ---
    if(typeof promoDB !== 'undefined' && promoDB.length > 0) {
        let elPromoMonth = document.getElementById('ftPromoMonth');
        if(elPromoMonth) elPromoMonth.innerText = currentMonthName + " " + now.getFullYear();
        
        let currentMonthPromos = promoDB.filter(p => isPromoInMonthYear(p.start, p.end, currentMonthName, now.getFullYear().toString()));
        let displayPromos = currentMonthPromos.length > 0 ? currentMonthPromos : promoDB;
        
        // Bar Chart (Top 4 Promos)
        let promos = [...displayPromos].sort((a,b) => (parseInt(b.qtyOut)||0) - (parseInt(a.qtyOut)||0)).slice(0, 4);
        let maxQty = Math.max(...promos.map(p => parseInt(p.qtyOut)||0), 1);
        let barHtml = '';
        let opacities = ['1', '0.7', '0.4', '0.2']; 
        
        promos.forEach((p, idx) => {
            let q = parseInt(p.qtyOut)||0; 
            let pct = Math.max(2, (q / maxQty) * 100);
            let op = opacities[idx % opacities.length];
            barHtml += `<div class="ft-bar-row"><div class="ft-bar-header"><span>${p.code}</span><span>${formatK(q)}</span></div><div class="ft-bar-track"><div class="ft-bar-fill" style="width:${pct}%; opacity: ${op};"></div></div></div>`;
        });
        let elPromoBar = document.getElementById('ftPromoBar');
        if(elPromoBar) elPromoBar.innerHTML = barHtml;

        // Donut Chart (Top 4 PLUs)
        let pluMap = {};
        displayPromos.forEach(p => { 
            let plu = p.plu; 
            let q = parseInt(p.qtyOut)||0; 
            pluMap[plu] = (pluMap[plu] || 0) + q; 
        });
        let pluArr = Object.keys(pluMap).map(k => ({plu: k, qty: pluMap[k]})).sort((a,b)=>b.qty - a.qty).slice(0, 4);
        let totalQty = pluArr.reduce((sum, p) => sum + p.qty, 0);
        
        let conicStr = []; let currentPct = 0; let legendHtml = '';
        if (totalQty > 0) {
            let isDark = document.body.classList.contains('dark');
            let baseRgb = isDark ? '255, 255, 255' : '15, 23, 42';
            
            pluArr.forEach((p, i) => {
                let pct = (p.qty / totalQty) * 100; 
                let op = opacities[i % opacities.length];
                let color = `rgba(${baseRgb}, ${op})`;
                
                conicStr.push(`${color} ${currentPct}% ${currentPct + pct}%`); 
                currentPct += pct;
                
                legendHtml += `<div style="display:flex; justify-content:space-between; align-items:center;"><div style="font-size:12px; font-family:monospace; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;"><span style="width:10px; height:10px; border-radius:3px; background:${color}; display:inline-block;"></span>${p.plu}</div><div style="font-size:12px; font-weight:700; color:var(--text-muted);">${formatK(p.qty)}</div></div>`;
            });
            
            let donutEl = document.getElementById('ftPluDonut');
            if (donutEl) { 
                donutEl.style.background = `radial-gradient(circle, var(--card-bg) 45%, transparent 46%), conic-gradient(${conicStr.join(', ')})`; 
                donutEl.style.borderRadius = '50%'; 
            }
            let legendEl = document.getElementById('ftPluLegend'); 
            if (legendEl) legendEl.innerHTML = legendHtml;
        }
    }

    // --- 3. Upcoming Event (Holidays) Widget ---
    let eventBox = document.getElementById('ftNextEvent');
    function renderHoliday() {
        if (typeof idHolidays !== 'undefined' && Object.keys(idHolidays).length > 0) {
            let upcomingDates = Object.keys(idHolidays).filter(mmdd => {
                let parts = mmdd.split('-'); 
                let eDate = new Date(now.getFullYear(), parseInt(parts[0])-1, parseInt(parts[1]));
                return eDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
            }).sort();

            if (upcomingDates.length > 0 && eventBox) {
                let nextKey = upcomingDates[0]; 
                let nParts = nextKey.split('-');
                let nextDate = new Date(now.getFullYear(), parseInt(nParts[0])-1, parseInt(nParts[1]));
                let diffDays = Math.ceil((nextDate - now) / (1000 * 60 * 60 * 24));
                
                let timeStr = diffDays === 0 ? "Today" : diffDays === 1 ? "Tomorrow" : `In ${diffDays} days`;
                let dateStrFormat = nextDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
                
                eventBox.innerHTML = `<div style="font-size: 20px; font-weight: 800; color: var(--text-main); line-height: 1.2; letter-spacing: -0.5px;">${idHolidays[nextKey]}</div><div style="display:flex; align-items:center; gap: 8px; margin-top: 6px;"><span style="background: var(--text-main); color: var(--bg-main); padding: 4px 8px; border-radius: 6px; font-size: 11px; font-weight: 700;">${timeStr}</span><span style="font-size: 12px; font-weight: 600; color: var(--text-muted);">${dateStrFormat}</span></div>`;
                return;
            }
        }
        if(eventBox) eventBox.innerHTML = `<div style="font-size: 16px; font-weight: 700; color: var(--text-muted); margin-top: 8px;">No upcoming holidays</div>`;
    }

    // Poll for holidays if they haven't loaded yet
    if (!window.holidayApiLoaded && typeof loadHolidays === 'function') {
        loadHolidays(now.getFullYear().toString());
        let attempts = 0;
        let checkHoliday = setInterval(() => {
            if ((typeof idHolidays !== 'undefined' && Object.keys(idHolidays).length > 0) || window.holidayApiLoaded || attempts > 40) {
                clearInterval(checkHoliday); 
                renderHoliday();
            }
            attempts++;
        }, 100);
    } else { 
        renderHoliday(); 
    }

    // --- 4. Latest SO Trolley Audit Widget ---
    if(typeof db !== 'undefined') {
        db.ref('ms_superapps/trolley_history').orderByChild('timestamp').limitToLast(1).once('value', snap => {
            let tBox = document.getElementById('ftTrolleyResult');
            if(!tBox) return;

            if(snap.exists()) {
                snap.forEach(child => {
                    let data = child.val();
                    let d = new Date(data.timestamp);
                    let timeStr = d.toLocaleDateString('en-US', {day:'numeric', month:'short'}) + " " + d.toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit', hour12:false});
                    let total = data.checked ? data.checked.length : 0;
                    
                    let rCount = data.checked ? data.checked.filter(n => n <= maxRed).length : 0;
                    let bCount = data.checked ? data.checked.filter(n => n > maxRed).length : 0;
                    
                    let pct = Math.round((total / (maxRed + maxBlue)) * 100);
                    let rPct = Math.min(100, Math.round((rCount / maxRed) * 100)) || 0;
                    let bPct = Math.min(100, Math.round((bCount / maxBlue) * 100)) || 0;

                    tBox.innerHTML = `
                    <div style="display: flex; flex-direction: column; justify-content: center; gap: 16px; flex: 1; padding-right: 24px;">
                        <div style="display: flex; align-items: baseline; gap: 10px;"><span style="font-size: 16px; font-weight: 800; color: var(--text-main); letter-spacing: -0.2px;">${data.user}</span><span style="font-size: 11px; font-weight: 600; color: var(--text-muted);">${timeStr}</span></div>
                        <div style="display: flex; flex-direction: column; gap: 12px; width: 100%;">
                            <div style="width: 100%;"><div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;"><span style="display: flex; align-items: center; gap: 6px;"><span style="width: 8px; height: 8px; border-radius: 50%; background: var(--accent-red);"></span> ${rCount} Red</span><span style="color: var(--text-muted);">${rPct}%</span></div><div style="height: 6px; border-radius: 6px; background: var(--separator); overflow: hidden;"><div style="width: ${rPct}%; height: 100%; background: var(--accent-red); border-radius: 6px; transition: width 1s ease-out;"></div></div></div>
                            <div style="width: 100%;"><div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;"><span style="display: flex; align-items: center; gap: 6px;"><span style="width: 8px; height: 8px; border-radius: 50%; background: var(--accent-blue);"></span> ${bCount} Blue</span><span style="color: var(--text-muted);">${bPct}%</span></div><div style="height: 6px; border-radius: 6px; background: var(--separator); overflow: hidden;"><div style="width: ${bPct}%; height: 100%; background: var(--accent-blue); border-radius: 6px; transition: width 1s ease-out;"></div></div></div>
                        </div>
                    </div>
                    <div style="text-align: right; display: flex; flex-direction: column; justify-content: center; border-left: 1px solid var(--separator); padding-left: 24px;"><div style="font-size: 36px; font-weight: 800; color: var(--text-main); line-height: 1; letter-spacing: -1.5px;">${pct}%</div><div style="font-size: 9px; font-weight: 800; color: var(--text-muted); letter-spacing: 1.5px; margin-top: 4px;">COMPLETED</div></div>`;
                });
            } else {
                tBox.innerHTML = `<div style="font-size: 14px; font-weight: 600; color: var(--text-muted);">No trolley data in vault.</div>`;
            }
        });
    }

    // --- 5. Critical Expiry Widget (Reads from Inventory if loaded) ---
    if (typeof invData !== 'undefined' && invData.length > 0 && typeof invGetExpSort === 'function') {
        let futureDate = new Date(); 
        futureDate.setDate(new Date().getDate() + 60);
        let criticalSort = futureDate.getFullYear() * 100 + (futureDate.getMonth() + 1); 
        
        let criticalCount = 0;
        invData.forEach(d => { 
            if(d.status === "DEPOSIT" && d.exp && d.exp !== "Select") {
                if(invGetExpSort(d.exp) <= criticalSort) criticalCount++;
            }
        });
        
        let ftCritEl = document.getElementById('ftInvCrit'); 
        if(ftCritEl) ftCritEl.innerText = criticalCount;
    }
};

// Global Theme Sync Engine for the Dashboard charts
const themeObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
        if (mutation.attributeName === 'class' && typeof updateFintechDashboard === 'function') {
            updateFintechDashboard();
        }
    });
});
themeObserver.observe(document.body, { attributes: true });
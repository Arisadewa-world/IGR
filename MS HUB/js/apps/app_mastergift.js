/* =========================================
   MASTER GIFT ENGINE (Barcode & Promos)
   ========================================= */

let mgSearchResults = []; 
let mgCurrentPage = 1;

window.mgHandleSearchInput = function(val) {
    let q = val.trim().toLowerCase(); 
    let dropdown = document.getElementById('mgDropdown');
    if(q.length < 2) { dropdown.style.display = 'none'; return; }
    
    let results = [];
    
    // Search PromoDB
    if (typeof promoDB !== 'undefined') {
        promoDB.forEach(p => { 
            if(p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.plu.includes(q)) {
                if(!results.find(r => r.key === p.plu)) { 
                    results.push({ type: 'PROMO ITEM', title: p.name, sub: `PLU: ${p.plu}`, key: p.plu }); 
                }
            } 
        });
    }
    
    // Search BarcodeDB
    if (typeof barcodeDB !== 'undefined') {
        for(let k in barcodeDB) {
            let item = barcodeDB[k];
            if(k.includes(q) || (item.d && item.d.toLowerCase().includes(q))) {
                let truePlu = item.p || k;
                if(!results.find(r => r.key === truePlu)) { 
                    let bc = item.b || k; 
                    results.push({ type: 'PRODUCT', title: item.d, sub: `PLU: ${truePlu} | BRC: ${bc}`, key: truePlu }); 
                }
            }
        }
    }
    
    mgSearchResults = results; 
    mgCurrentPage = 1;
    
    if(mgSearchResults.length > 0) { 
        dropdown.style.display = 'flex'; 
        mgRenderDropdown(); 
    } else { 
        document.getElementById('mgDropList').innerHTML = `<div style="padding:16px; text-align:center; font-weight:500; color:var(--accent-red);">No exact matches.</div>`; 
        document.getElementById('mgPagination').style.display = 'none'; 
        dropdown.style.display = 'flex'; 
    }
};

window.mgRenderDropdown = function() {
    let list = document.getElementById('mgDropList'); 
    let start = (mgCurrentPage - 1) * 10; 
    let currentItems = mgSearchResults.slice(start, start + 10);
    
    let html = '';
    currentItems.forEach(item => {
        let badgeColor = item.type === 'PROMO ITEM' ? 'var(--accent-green)' : 'var(--accent-blue)';
        html += `<div class="mg-drop-item" onclick="executeScan('${item.key}')"><div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-weight: 600; color: var(--text-main); font-size: 14px;">${item.title}</span><span style="font-size:9px; font-weight:700; background:var(--separator); padding:2px 6px; border-radius:4px; color:${badgeColor};">${item.type}</span></div><span style="font-size:11px; font-family:monospace; color:var(--text-muted);">${item.sub}</span></div>`;
    });
    list.innerHTML = html;
    
    let totalPages = Math.ceil(mgSearchResults.length / 10); 
    let pagContainer = document.getElementById('mgPagination');
    if(totalPages > 1) { 
        pagContainer.style.display = 'flex'; 
        document.getElementById('mgPageInfo').innerText = `Page ${mgCurrentPage} of ${totalPages}`; 
    } else { 
        pagContainer.style.display = 'none'; 
    }
};

window.mgChangePage = function(dir) { 
    let totalPages = Math.ceil(mgSearchResults.length / 10); 
    mgCurrentPage += dir; 
    if(mgCurrentPage < 1) mgCurrentPage = 1; 
    if(mgCurrentPage > totalPages) mgCurrentPage = totalPages; 
    mgRenderDropdown(); 
    document.getElementById('giftSearchInput').focus(); 
};

// Close dropdown when clicking outside
document.addEventListener('click', (e) => { 
    let dropdown = document.getElementById('mgDropdown'); 
    let searchInput = document.getElementById('giftSearchInput'); 
    if(dropdown && dropdown.style.display === 'flex' && e.target !== searchInput && !dropdown.contains(e.target)) { 
        dropdown.style.display = 'none'; 
    } 
});

window.executeScan = function(forceKey = null) {
    let input = forceKey || document.getElementById('giftSearchInput').value.trim(); 
    if(!input) return;
    let searchKey = input.replace(/^0+/, '');
    
    let prod = (typeof barcodeDB !== 'undefined') ? (barcodeDB[searchKey] || barcodeDB[input]) : null;
    let matchingPromos = (typeof promoDB !== 'undefined') ? promoDB.filter(p => p.plu === searchKey || p.plu === input || p.code.toLowerCase() === input.toLowerCase()) : [];
    let dropdown = document.getElementById('mgDropdown');
    
    if(!prod && matchingPromos.length === 0) { dropdown.style.display = 'flex'; return; }
    dropdown.style.display = 'none';
    
    let truePlu = prod ? (prod.p ? prod.p : searchKey) : (matchingPromos.length > 0 ? matchingPromos[0].plu : searchKey); 
    let trueBc = prod ? (prod.b ? prod.b : searchKey) : input; 
    let desc = prod ? prod.d : (matchingPromos.length > 0 ? matchingPromos[0].name : "Unknown Product Name");
    
    document.getElementById('giftSearchInput').value = truePlu; 
    
    const months = {"JAN":0,"FEB":1,"MAR":2,"APR":3,"MAY":4,"JUN":5,"JUL":6,"AUG":7,"SEP":8,"OCT":9,"NOV":10,"DEC":11};
    let now = new Date(); let activePromos = []; let inactivePromos = []; let activeQtyOut = 0; 
    
    matchingPromos.forEach(p => {
        let qty = parseInt(p.qtyOut) || 0; let isActive = false;
        if(p.start && p.end) {
            let p1 = p.start.split('-'); let p2 = p.end.split('-');
            if(p1.length===3 && p2.length===3) {
                let sDate = new Date(p1[2], months[p1[1].toUpperCase()], p1[0]);
                let eDate = new Date(p2[2], months[p2[1].toUpperCase()], p2[0]); eDate.setHours(23,59,59);
                if(now >= sDate && now <= eDate) isActive = true;
            }
        }
        if(isActive) { activePromos.push(p); activeQtyOut += qty; } else { inactivePromos.push(p); }
    });
    
    let activeHtml = "";
    if(activePromos.length === 0) {
        activeHtml = `<div style="padding: 20px; text-align:center; color:var(--text-muted); font-weight:600; border:1px dashed var(--separator); border-radius:12px;">No active promotions for the current month.</div>`;
    } else {
        activeHtml += `<div style="font-size:11px; font-weight:800; color:var(--accent-green); margin-bottom:12px; letter-spacing:0.5px;">ACTIVE PROMOTIONS</div>`;
        activePromos.forEach(p => { 
            activeHtml += `<div style="background:var(--bg-main); border: 1px solid rgba(16,185,129,0.3); border-left: 4px solid var(--accent-green); padding:16px; border-radius:12px; margin-bottom:12px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;"><span style="font-weight: 800; font-family: monospace; font-size: 15px; color: var(--text-main);">${p.code}</span><span style="background:rgba(16,185,129,0.1); color:var(--accent-green); padding:4px 10px; border-radius:6px; font-size:10px; font-weight:800; letter-spacing:0.5px;">ACTIVE</span></div><div style="font-size: 14px; font-weight: 700; color: var(--text-main); margin-bottom: 4px; line-height: 1.3;">${p.name}</div><div style="font-size: 12px; color: var(--text-muted); font-weight: 500; margin-bottom: 12px;">${p.mech}</div><div style="display:flex; justify-content:space-between; font-size:11px; font-weight:600; color:var(--text-muted); border-top:1px solid var(--separator); padding-top:12px;"><span>Valid: ${p.start} - ${p.end}</span><span style="color:var(--accent-blue); font-weight:800;">QTY Out: ${typeof formatK === 'function' ? formatK(parseInt(p.qtyOut)||0) : parseInt(p.qtyOut)||0}</span></div></div>`; 
        });
    }
    
    let inactiveHtml = "";
    if(inactivePromos.length > 0) {
        inactivePromos.sort((a,b) => (parseInt(b.qtyOut)||0) - (parseInt(a.qtyOut)||0));
        inactiveHtml = `<button class="btn btn-gray" style="width:100%; justify-content:space-between; padding:14px 16px; margin-top: 16px; font-weight: 700; border: 1px solid var(--separator);" onclick="let el=this.nextElementSibling; let opening = (el.style.display==='none' || el.style.display==='') ? 'block' : 'none'; el.style.display = opening ? 'block' : 'none'; if(opening) { setTimeout(() => this.scrollIntoView({behavior: 'smooth', block: 'start'}), 100); }"><span>View History (${inactivePromos.length} Inactive Promos)</span> <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><polyline points="6 9 12 15 18 9"></polyline></svg></button><div style="display:none; margin-top:8px; background:var(--card-bg); border:1px solid var(--separator); border-radius:12px; overflow: hidden;">${inactivePromos.map((p, i) => `<div style="display:flex; justify-content:space-between; align-items: center; padding:12px 16px; border-bottom: ${i === inactivePromos.length-1 ? 'none' : '1px solid var(--separator)'};"><div><div style="font-size:13px; font-weight:800; color:var(--text-main); margin-bottom: 2px;">${p.code}</div><div style="font-size:11px; font-weight: 600; color:var(--text-muted);">${p.start} - ${p.end}</div></div><div style="font-size:12px; font-weight:800; color:var(--text-muted); background: var(--bg-main); padding: 4px 8px; border-radius: 6px;">${typeof formatK === 'function' ? formatK(parseInt(p.qtyOut)||0) : parseInt(p.qtyOut)||0} Qty</div></div>`).join('')}</div>`;
    }

    let sortedPromos = [...activePromos].sort((a,b) => (parseInt(b.qtyOut)||0) - (parseInt(a.qtyOut)||0));
    let maxChartQty = Math.max(...sortedPromos.map(p => parseInt(p.qtyOut)||0), 1);
    let chartData = sortedPromos.slice(0, 5); 
    
    let chartHtml = chartData.map((p, idx) => { 
        let q = parseInt(p.qtyOut)||0; let pct = Math.max(2, (q/maxChartQty)*100);
        let hue = Math.floor((idx / Math.max(1, chartData.length - 1)) * 50);
        let bgGradient = `linear-gradient(90deg, hsl(${hue}, 85%, 55%), hsl(${hue + 15}, 85%, 45%))`;
        let displayQ = typeof formatK === 'function' ? formatK(q) : q;
        return `<div style="position: relative; height: 24px; background: rgba(128, 128, 128, 0.1); border-radius: 6px; margin-bottom: 8px; display: flex; align-items: center; overflow: hidden; border: 1px solid var(--separator);"><div style="position: absolute; top: 0; left: 0; height: 100%; width: ${pct}%; background: ${bgGradient}; border-radius: 6px; border-top-right-radius: ${pct > 98 ? '6px' : '0'}; border-bottom-right-radius: ${pct > 98 ? '6px' : '0'};"></div><div style="position: relative; z-index: 2; width: 100%; display: flex; justify-content: space-between; padding: 0 8px; align-items: center; pointer-events: none;"><span style="font-family: monospace; font-size: 11px; font-weight: 800; color: #ffffff; background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 4px; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">${p.code}</span><span style="font-size: 11px; font-weight: 800; color: ${pct > 85 ? '#ffffff' : 'var(--text-main)'}; text-shadow: ${pct > 85 ? '0 1px 2px rgba(0,0,0,0.6)' : 'none'};">${displayQ}</span></div></div>`;
    }).join('');

    let resultArea = document.getElementById('giftResultArea');
    resultArea.style.maxWidth = '100%'; resultArea.style.display = 'block';
    
    let displayActiveQty = typeof formatK === 'function' ? formatK(activeQtyOut) : activeQtyOut;
    
    resultArea.innerHTML = `<div style="display: grid; grid-template-columns: 1fr 1fr 1.5fr; gap: 24px; margin-bottom: 32px;"><div class="glass-panel" style="padding: 20px; display: flex; flex-direction: column; justify-content: center;"><div style="font-size: 11px; font-weight: 800; color: var(--accent-green); margin-bottom: 4px; letter-spacing: 0.5px;">PLU: ${truePlu} | BRC: ${trueBc}</div><div style="font-size: 16px; font-weight: 800; color: var(--text-main); margin-bottom: 16px; line-height: 1.2; letter-spacing: -0.5px;">${desc}</div><div style="background: white; padding: 12px; border-radius: 8px; display: inline-block; border: 1px solid #E5E7EB; align-self: flex-start; box-shadow: 0 2px 4px rgba(0,0,0,0.05);"><svg id="mgBarcode"></svg></div></div><div class="glass-panel" style="padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 16px;"><div style="padding: 12px 16px; border-radius: 10px; background: rgba(37, 99, 235, 0.05); border: 1px solid rgba(37, 99, 235, 0.2);"><div style="font-size: 10px; font-weight: 800; color: var(--accent-blue); margin-bottom: 4px; letter-spacing: 0.5px;">ACTIVE PROMOS</div><div style="font-size: 24px; font-weight: 800; color: var(--text-main); line-height: 1; letter-spacing: -1px;">${activePromos.length}</div></div><div style="padding: 12px 16px; border-radius: 10px; background: rgba(16, 185, 129, 0.05); border: 1px solid rgba(16, 185, 129, 0.2);"><div style="font-size: 10px; font-weight: 800; color: var(--accent-green); margin-bottom: 4px; letter-spacing: 0.5px;">ACTIVE QTY OUT</div><div style="font-size: 24px; font-weight: 800; color: var(--text-main); line-height: 1; letter-spacing: -1px;">${displayActiveQty}</div></div></div><div class="glass-panel" style="padding: 20px; display: flex; flex-direction: column;"><div style="font-size: 11px; font-weight: 800; color: var(--text-muted); margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.5px;">Top Performing Codes</div><div style="display: flex; flex-direction: column; justify-content: center; flex: 1;">${chartHtml || '<div style="font-size:12px; font-weight:600; color:var(--text-muted);">No distribution data found.</div>'}</div></div></div><div style="display: flex; flex-direction: column; max-width: 800px; margin: 0 auto;">${activeHtml}${inactiveHtml}</div>`;
    
    if(typeof JsBarcode !== 'undefined') {
        try { JsBarcode("#mgBarcode", trueBc, { format: "CODE128", lineColor: "#000", width: 1.5, height: 40, displayValue: true, fontOptions: "bold", fontSize: 13, background: "transparent", margin: 0 }); } catch(e) { console.warn("Barcode render error", e); }
    }
};
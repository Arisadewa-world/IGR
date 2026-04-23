/* =========================================
   INVENTORY SYSTEM ENGINE
   ========================================= */

const invRef = typeof db !== 'undefined' ? db.ref('ms_inventory/data') : null; 
let invData = [];
let invCurrIdx = null;
let invEditing = false; 

// Prevent auto-refreshing while a user is actively typing in a cell
document.addEventListener('focusin', e => { if(e.target.closest('#invDataTable')) invEditing = true; }); 
document.addEventListener('focusout', () => invEditing = false);

if(invRef) {
    invRef.on('value', snap => { 
        let val = snap.val() || []; 
        if (!Array.isArray(val) && typeof val === 'object') { val = Object.values(val); }
        invData = val.filter(item => item !== null); 
        
        if(typeof invUpdateDash === 'function') invUpdateDash(); 
        if(!invEditing) invRender(); 
    });
}

function invHandleBulkUpload(e) {
    if(window.currentUserRole !== 'Admin') return alert("Access Denied: Only Administrators can upload master databases.");
    let file = e.target.files[0]; if(!file) return; let reader = new FileReader();
    reader.onload = ev => {
        let lines = ev.target.result.split(/\r?\n/); let addedCount = 0;
        for(let i=1; i<lines.length; i++) {
            let cols = parseCSVLine(lines[i], ',');
            if(cols.length >= 7 && cols[0].trim() !== "") {
                invData.push({ 
                    plu: cols[0].trim(), desc: cols[1]?cols[1].trim():"", ket: cols[2]?cols[2].trim():"", 
                    qty: cols[3]?cols[3].trim():"", unit: cols[4]?cols[4].trim().toUpperCase():"", 
                    status: cols[5]?cols[5].trim().toUpperCase():"", exp: cols[6]?cols[6].trim():"Select", 
                    locked: false 
                }); 
                addedCount++;
            }
        }
        if(addedCount > 0) { 
            invRef.set(invData); 
            if(typeof sysLog === 'function') sysLog("Bulk Upload", `Added ${addedCount} inventory rows.`); 
            invEditing = false; invRender(); 
        }
        e.target.value = ""; 
    }; reader.readAsText(file);
}

function invAddRow() { 
    if(window.currentUserRole !== 'Admin') return alert("Access Denied: Only Administrators can edit inventory data.");
    invData.push({plu:"",desc:"",ket:"",qty:"",unit:"",status:"",exp:"",locked:false}); 
    if(typeof sysLog === 'function') sysLog("Inv Row Added", "New entry row generated."); 
    invRef.set(invData); invRender(); 
}

function invSaveRow(i) { 
    if(window.currentUserRole !== 'Admin') return alert("Access Denied: Only Administrators can edit inventory data.");
    invEditing = false; invData[i].locked = true; 
    if(typeof sysLog === 'function') sysLog("Inv Edit Saved", `Saved changes for row ${i+1}`); 
    invRef.set(invData); invRender(); 
}

function invLimitPLU(e, el) { if(e.key==='Enter'||e.key==='Tab')return; if(!/^[a-zA-Z0-9]$/.test(e.key) && e.key.length===1 && !e.ctrlKey) e.preventDefault(); if (el.innerText.length>=13 && window.getSelection().toString()==="" && e.key.length===1 && !e.ctrlKey) e.preventDefault(); }
function invLimitQty(e) { if(e.key==='Enter'||e.key==='Tab')return; if(!/^[0-9.,]$/.test(e.key) && e.key.length===1 && !e.ctrlKey) e.preventDefault(); }

function invInputPLU(e, i, el) {
    let v = el.innerText.trim();
    if (v.length > 13) { 
        v = v.substring(0, 13); el.innerText = v; 
        let r=document.createRange(), s=window.getSelection(); r.selectNodeContents(el); r.collapse(false); s.removeAllRanges(); s.addRange(r); 
    }
    let searchKey = v.replace(/^0+/, '');
    if (typeof barcodeDB !== 'undefined' && (barcodeDB[searchKey] || barcodeDB[v])) {
        let prod = barcodeDB[searchKey] || barcodeDB[v]; 
        if(!invData[i]) invData[i] = {};
        if (invData[i].desc !== prod.d) {
            invData[i].plu = prod.p ? prod.p : searchKey; invData[i].desc = prod.d;
            let row = el.closest('tr');
            if (row && row.cells[2]) {
                row.cells[2].innerText = prod.d; row.cells[2].setAttribute("contenteditable", true); row.cells[2].classList.remove('disabled-cell');
                row.cells[3].setAttribute("contenteditable", true); row.cells[3].classList.remove('disabled-cell'); 
                row.cells[4].setAttribute("contenteditable", true); row.cells[4].classList.remove('disabled-cell');
            } invRef.set(invData); 
        }
    }
}

function invBlur(i, k, el) { 
    if(!invData[i]) invData[i] = {}; let v = el.innerText.trim(); if(k==='plu' && v.length>13) v=v.substring(0,13); 
    let changed = false; if(invData[i][k] !== v) { invData[i][k] = v; changed = true; }
    let row = el.closest('tr');
    if (row && !invData[i].locked) {
        let plu = invData[i].plu || "", desc = invData[i].desc || "", qty = invData[i].qty || "", unit = invData[i].unit || "";
        let eDesc = plu.length > 0, eKet = desc.length > 0, eQty = desc.length > 0, eUnit = qty.toString().length > 0, sExp = unit.length > 0;
        
        row.cells[2].setAttribute("contenteditable", eDesc); eDesc ? row.cells[2].classList.remove('disabled-cell') : row.cells[2].classList.add('disabled-cell');
        row.cells[3].setAttribute("contenteditable", eKet); eKet ? row.cells[3].classList.remove('disabled-cell') : row.cells[3].classList.add('disabled-cell');
        row.cells[4].setAttribute("contenteditable", eQty); eQty ? row.cells[4].classList.remove('disabled-cell') : row.cells[4].classList.add('disabled-cell');
        
        let selUnit = row.cells[5].querySelector('select'); if(selUnit) selUnit.disabled = !eUnit;
        let selStatus = row.cells[6].querySelector('select'); if(selStatus) selStatus.disabled = !eUnit;
        
        sExp ? row.cells[7].classList.remove('disabled-cell') : row.cells[7].classList.add('disabled-cell');
        sExp ? row.cells[7].classList.add('exp-cell') : row.cells[7].classList.remove('exp-cell');
        row.cells[7].onclick = sExp ? () => invOpenExp(i) : null;
    }
    if(changed) invRef.set(invData);
}

function invSelect(i, k, v) { if(!invData[i]) invData[i] = {}; invData[i][k] = v; invRef.set(invData); }

window.invRender = function() {
    let tb = document.querySelector("#invDataTable tbody"); if(!tb) return; 
    tb.innerHTML="";
    
    invData.forEach((d,i)=>{
        if(!d) return; 
        let row = tb.insertRow(); row.className = d.locked ? "locked" : "edit-highlight";
        let plu = d.plu || "", desc = d.desc || "", ket = d.ket || "", qty = d.qty || "", unit = d.unit || "", status = d.status || "", exp = d.exp || "Select";
        let eDesc = plu.length>0, eKet = desc.length>0, eQty = desc.length>0, eUnit = qty.toString().length>0, sExp = unit.length>0;

        let statusHtml = "";
        if(!d.locked) {
            statusHtml = `<select onchange="invSelect(${i},'status',this.value)" style="padding:6px; border-radius:6px; border:1px solid var(--card-border); background:var(--bg-main); color:var(--text-main); font-weight:500; outline:none; font-family:inherit; width: 100%;">
                <option value="">NONE</option><option value="DEPOSIT" ${status=="DEPOSIT"?"selected":""}>DEPOSIT</option><option value="RETURN" ${status=="RETURN"?"selected":""}>RETURN</option><option value="TEMP RET" ${status=="TEMPORARY RETURN"||status=="TEMP RET"?"selected":""}>TEMP RET</option></select>`;
        } else {
            let badgeClass = "badge-none"; let badgeText = "-";
            if(status === "DEPOSIT") { badgeClass = "badge-deposit"; badgeText = "DEPOSIT"; } else if(status === "RETURN") { badgeClass = "badge-return"; badgeText = "RETURN"; } else if(status === "TEMPORARY RETURN" || status === "TEMP RET") { badgeClass = "badge-temp"; badgeText = "TEMP RET"; }
            statusHtml = `<span class="status-badge ${badgeClass}">${badgeText}</span>`;
        }

        let actionHtml = d.locked 
            ? `<div style="display:flex; gap:6px;"><button class="btn btn-gray" style="padding:6px 12px; font-size:12px;" onclick="invOpenEdit(${i})">Edit</button><button class="btn btn-red" style="padding:6px 12px; font-size:12px;" onclick="invOpenDel(${i})">Del</button></div>`
            : `<div style="display:flex; gap:6px;"><button class="btn btn-green" style="padding:6px 12px; font-size:12px;" onclick="invSaveRow(${i})">Save</button><button class="btn btn-red" style="padding:6px 12px; font-size:12px;" onclick="invOpenDel(${i})">Del</button></div>`;

        row.innerHTML=`<td>${i+1}</td>
            <td contenteditable="${!d.locked}" oninput="invInputPLU(event, ${i}, this)" onkeypress="invLimitPLU(event, this)" onblur="invBlur(${i},'plu',this)" class="${d.locked?'disabled-cell':''}">${plu}</td>
            <td contenteditable="${!d.locked&&eDesc}" onblur="invBlur(${i},'desc',this)" class="${!d.locked&&eDesc?'':'disabled-cell'}">${desc}</td>
            <td contenteditable="${!d.locked&&eKet}" onblur="invBlur(${i},'ket',this)" class="${!d.locked&&eKet?'':'disabled-cell'}">${ket}</td>
            <td contenteditable="${!d.locked&&eQty}" onkeypress="invLimitQty(event)" onblur="invBlur(${i},'qty',this)" class="${!d.locked&&eQty?'':'disabled-cell'}">${qty}</td>
            <td><select onchange="invSelect(${i},'unit',this.value)" style="margin:0;padding:6px; background:transparent; border:none; color:var(--text-main); font-weight:500; outline:none; font-family:inherit;" ${!d.locked&&eUnit?"":"disabled"}><option value="" style="color:inherit;">Sel</option><option style="color:#000;" ${unit=="PCS"?"selected":""}>PCS</option><option style="color:#000;" ${unit=="CTN"?"selected":""}>CTN</option></select></td>
            <td>${statusHtml}</td>
            <td class="${!d.locked&&sExp?'exp-cell':'disabled-cell'}" onclick="${!d.locked&&sExp?`invOpenExp(${i})`:''}">${exp}</td>
            <td>${actionHtml}</td>`;
    });
    if(typeof invUpdateDash === 'function') invUpdateDash();
}

document.addEventListener("keydown", e => {
    if((e.key==="Enter"||e.key==="Tab") && document.activeElement && document.activeElement.closest("#invDataTable")){
        e.preventDefault(); let a = document.activeElement, td = a.closest("td"), tr = a.closest("tr"); let rI = tr.rowIndex, cI = td.cellIndex; a.blur(); 
        setTimeout(()=>{
            let t = document.getElementById('invDataTable'); if(!t.rows[rI]) return;
            const focusNext = (cellIdx) => {
                let n = t.rows[rI].cells[cellIdx]; if(!n) return; 
                let ed = n.querySelector("[contenteditable='true']");
                if(ed && !n.classList.contains('disabled-cell')){ ed.focus(); let r=document.createRange(), s=window.getSelection(); r.selectNodeContents(ed); r.collapse(false); s.removeAllRanges(); s.addRange(r); return; }
                let sel = n.querySelector("select:not([disabled])"); if(sel) { sel.focus(); return; }
                if(cellIdx===7 && !n.classList.contains('disabled-cell')){ invOpenExp(rI-1); return; }
                focusNext(cellIdx + 1);
            }; focusNext(cI + 1);
        }, 50);
    }
});

function invOpenExp(i){ invCurrIdx = i; let currentYear = new Date().getFullYear().toString(); let yearDropdown = document.getElementById('invYear'); if(yearDropdown) yearDropdown.value = currentYear; openModal('invExpModal'); }
function invConfirmEXP(){ let m = document.getElementById('invMonth').value; let y = document.getElementById('invYear').value; invData[invCurrIdx].exp = `${m}/${y}`; if(typeof sysLog === 'function') sysLog("Inv Edit", `EXP updated`); invRef.set(invData); closeModal('invExpModal'); invEditing = false; invRender(); }

// NEW: ADMIN ONLY LOCKS FOR INVENTORY EDIT/DELETE
function invOpenEdit(i){ 
    if(window.currentUserRole !== 'Admin') return alert("Access Denied: Only Administrators can edit inventory records.");
    invEditIdx = i; invData[invEditIdx].locked = false; invRef.set(invData); sysLog("Inv Edit", `Unlocked row ${invEditIdx+1}`);
}
function invOpenDel(i){ 
    if(window.currentUserRole !== 'Admin') return alert("Access Denied: Only Administrators can delete inventory records.");
    if(confirm("Are you sure you want to delete this row?")) {
        invData.splice(i, 1); invRef.set(invData); sysLog("Inv Delete", `Removed row ${i+1}`);
    }
}

window.invGetExpSort = function(s){ if(!s||s==="Select"||!s.includes("/"))return 999999; let p=s.split("/"); return parseInt(p[1])*100+parseInt(p[0]); };

window.invUpdateDash = function(){
    let id = document.getElementById('invTotalData'); if(id) id.innerText = invData.length;
    let dep = 0, ret = 0, temp = 0;
    invData.forEach(d => { if(d.status === "DEPOSIT") dep++; else if(d.status === "RETURN") ret++; else if(d.status === "TEMPORARY RETURN" || d.status === "TEMP RET") temp++; });
    
    let elDep = document.getElementById('dashDepCount'); if(elDep) elDep.innerText = dep;
    let elRet = document.getElementById('dashRetCount'); if(elRet) elRet.innerText = ret;
    let elTemp = document.getElementById('dashTempCount'); if(elTemp) elTemp.innerText = temp;

    let now = new Date(); let futureDate = new Date(); futureDate.setDate(now.getDate() + 60); 
    let criticalSort = futureDate.getFullYear() * 100 + (futureDate.getMonth() + 1); 
    
    let criticalCount = 0;
    let v = invData.filter(d => d.status === "DEPOSIT" && d.exp && d.exp !== "Select").sort((a,b) => invGetExpSort(a.exp) - invGetExpSort(b.exp));
    v.forEach(d => { if(invGetExpSort(d.exp) <= criticalSort) criticalCount++; });
    
    let critEl = document.getElementById('invCriticalCount'); if(critEl) critEl.innerText = criticalCount;
    let ftCritEl = document.getElementById('ftInvCrit'); if(ftCritEl) ftCritEl.innerText = criticalCount;

    let list = document.getElementById('invTop5ExpList');
    if(list) {
        let top5 = v.slice(0, 5);
        if(top5.length > 0) {
            list.innerHTML = top5.map(d => `<div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--separator);"><div><div style="font-weight:600; font-size:14px; color:var(--text-main);">${d.plu||'Unknown'}</div><div style="font-size:12px; color:var(--text-muted);">${d.desc ? (d.desc.substring(0,25)+'..') : 'No desc'}</div></div><span style="background:rgba(239,68,68,0.1); color:var(--accent-red); padding:4px 8px; border-radius:6px; font-size:11px; font-weight:700;">${d.exp}</span></div>`).join('');
        } else { list.innerHTML = `<div style="font-size:13px; color:var(--text-muted); font-weight: 500; text-align: center; padding: 20px 0;">Safe. No expiring items.</div>`; }
    }
};

function invSearchAll(v){ let f = v.toLowerCase(); document.querySelectorAll("#invDataTable tbody tr").forEach(r => { r.style.display = r.innerText.toLowerCase().includes(f) ? "" : "none"; }); }
function invDownloadCSV(){ let csv="No,PLU,Description,Remarks,Qty,Unit,Status,EXP\n"; invData.forEach((d,i)=>{ csv+=`${i+1},${d.plu||""},${d.desc||""},${d.ket||""},${d.qty||""},${d.unit||""},${d.status||""},${d.exp||""}\n`; }); let a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv])); a.download="inventory.csv"; a.click(); sysLog("Inv Export", "Inventory data downloaded."); }
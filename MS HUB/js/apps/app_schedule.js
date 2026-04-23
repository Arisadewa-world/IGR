/* =========================================
   SCHEDULE, ROSTER & HOLIDAYS ENGINE
   ========================================= */

let idHolidays = {};
let holidayApiLoaded = false;

// 1. Fetch National Holidays
async function loadHolidays(year) {
    if (holidayApiLoaded) return; 
    try {
        let res = await fetch(`https://libur.deno.dev/api?year=${year}`);
        let data = await res.json();
        idHolidays = {};
        if (data && data.length > 0) {
            data.forEach(h => {
                if (h.date && h.name) {
                    let parts = h.date.split('-'); 
                    let mmdd = `${parts[1]}-${parts[2]}`; 
                    idHolidays[mmdd] = h.name;
                }
            });
        }
        holidayApiLoaded = true;
        renderScheduleCalendar(); 
    } catch (e) { 
        console.error("Holiday API Error:", e); 
        holidayApiLoaded = true; 
    }
}

// 2. Personal Notes Database Sync
let personalNotesDB = {};
if (typeof db !== 'undefined') {
    db.ref('ms_superapps/schedule_notes').on('value', snap => {
        personalNotesDB = snap.val() || {};
        renderScheduleCalendar(); 
        
        let activeDayEl = document.querySelector('.cal-day.active');
        let detailsPanel = document.getElementById('scheduleDayDetails');
        if(activeDayEl && detailsPanel && detailsPanel.style.opacity === '1') { 
            selectScheduleDay(activeDayEl.dataset.day, activeDayEl); 
        }
    });
}

function getDaysInMonth(m, y) { 
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]; 
    return new Date(y, months.indexOf(m.toUpperCase()) + 1, 0).getDate(); 
}
function getAvatarChars(name) { 
    let parts = name.trim().split(" "); 
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase(); 
}

window.switchScheduleView = function(viewName) {
    document.querySelectorAll('.sch-toggle-btn').forEach(b => b.classList.remove('active'));
    let btnMap = { 'month': 'btnViewMonth', 'year': 'btnViewYear', 'roster': 'btnViewRoster' };
    let btn = document.getElementById(btnMap[viewName]); if(btn) btn.classList.add('active');

    let vMonth = document.getElementById('schMonthLayout'); if(vMonth) vMonth.style.display = viewName === 'month' ? 'flex' : 'none';
    let vYear = document.getElementById('schYearLayout'); if(vYear) vYear.style.display = viewName === 'year' ? 'block' : 'none';
    let vRoster = document.getElementById('schRosterLayout'); if(vRoster) vRoster.style.display = viewName === 'roster' ? 'block' : 'none';

    if(viewName === 'year') renderYearView();
    if(viewName === 'roster') renderFullScheduleTable(); 
};

window.renderScheduleCalendar = function() {
    let grid = document.getElementById('scheduleCalGrid'); if(!grid) return;
    let disp = document.getElementById('calMonthYearDisplay'); if(disp) disp.innerText = `${currentScheduleMonth} ${currentScheduleYear}`;
    let days = getDaysInMonth(currentScheduleMonth, currentScheduleYear);
    
    let html = `<div class="day-label">Sun</div><div class="day-label">Mon</div><div class="day-label">Tue</div><div class="day-label">Wed</div><div class="day-label">Thu</div><div class="day-label">Fri</div><div class="day-label">Sat</div>`;
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    let mIdx = months.indexOf(currentScheduleMonth.toUpperCase()); let monthNum = mIdx + 1; let monthStr = monthNum.toString().padStart(2, '0');
    let firstDayOfWeek = new Date(parseInt(currentScheduleYear), mIdx, 1).getDay();
    
    for(let i = 0; i < firstDayOfWeek; i++) html += `<div></div>`;

    if (!holidayApiLoaded) { loadHolidays(currentScheduleYear); }

    for(let i=1; i<=days; i++) { 
        let dayStr = i.toString().padStart(2, '0'); let dateKeyMMDD = `${monthStr}-${dayStr}`; let fullDateKey = `${currentScheduleYear}-${monthStr}-${dayStr}`;
        let holidayName = idHolidays[dateKeyMMDD]; let notes = personalNotesDB[fullDateKey];
        let eventLabels = '';
        
        if(holidayName) eventLabels += `<div title="Holiday: ${holidayName}" style="font-size: 10px; font-weight: 700; color: var(--accent-red); background: rgba(239,68,68,0.1); padding: 4px 6px; border-radius: 4px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%; text-align: left; cursor: help;">${holidayName}</div>`;
        if(notes) eventLabels += `<div title="Note: ${notes[0].title}\nDetail: ${notes[0].desc}\nTime: ${notes[0].time}" style="font-size: 10px; font-weight: 700; color: var(--accent-blue); background: rgba(37,99,235,0.1); padding: 4px 6px; border-radius: 4px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%; text-align: left; cursor: help;">📝 ${notes[0].title}</div>`;

        html += `<div class="cal-day" data-day="${i}" onclick="selectScheduleDay(${i}, this)" style="padding: 12px; display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-start; min-height: 130px; border-radius: 12px; overflow: hidden;"><span style="font-size: 15px; margin-bottom: 8px; ${holidayName ? 'color: var(--accent-red); font-weight: 800;' : ''}">${i}</span><div style="width: 100%; display:flex; flex-direction:column; gap:4px; margin-top: auto; overflow: hidden;">${eventLabels}</div></div>`; 
    }
    grid.innerHTML = html;
    
    let targetDay = 1; let now = new Date(); let currentMonthName = now.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    if (currentScheduleMonth === currentMonthName && currentScheduleYear === now.getFullYear().toString()) { targetDay = now.getDate(); }
    setTimeout(() => { let targetEl = grid.querySelector(`.cal-day[data-day="${targetDay}"]`); if(targetEl) { selectScheduleDay(targetDay, targetEl); } else if(grid.querySelector('.cal-day')) { selectScheduleDay(1, grid.querySelector('.cal-day')); } }, 50);
};

window.selectScheduleDay = function(day, el) {
    document.querySelectorAll('.cal-day').forEach(d => d.classList.remove('active')); el.classList.add('active');
    let details = document.getElementById('scheduleDayDetails'); let notesArea = document.getElementById('personalNotesArea');
    if(!details) return; 
    details.style.opacity = '0'; if(notesArea) notesArea.style.opacity = '0';
    
    setTimeout(() => {
        let morning = [], middle = [], evening = [], offDuty = [];
        scheduleDB.forEach(p => { 
            let s = p.shifts ? p.shifts[day.toString()] : null; 
            if(s === 'P') morning.push(p); else if(s === 'T') middle.push(p); else if(s === 'S') evening.push(p); else if(s === '-' || s === 'X' || !s) offDuty.push(p);
        });

        let html = ``;
        const generateShiftHTML = (title, time, data, color, bgRgba) => {
            if(data.length === 0) return '';
            let shiftHtml = `<div style="margin-bottom: 24px; min-width: 0;"><div style="margin-bottom: 12px; padding-left: 10px; border-left: 3px solid ${color};"><div style="font-size: 14px; font-weight: 800; color: var(--text-main); line-height: 1;">${title}</div><div style="font-size: 11px; font-weight: 600; color: var(--text-muted); margin-top: 4px;">${time}</div></div><div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px 16px; align-items: start;">`;
            data.forEach(m => {
                shiftHtml += `<div style="display:flex; align-items:center; padding: 8px 12px; border-radius: 8px; border: 1px solid var(--separator); background: var(--bg-main); transition: background 0.2s; cursor: default; width: 100%;" onmouseover="this.style.background='var(--card-bg)'" onmouseout="this.style.background='var(--bg-main)'"><div style="width:28px; height:28px; border-radius:6px; background:${bgRgba}; color:${color}; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:800; margin-right:12px; flex-shrink: 0;">${getAvatarChars(m.name)}</div><div style="display: flex; flex-direction: column; justify-content: center; overflow: hidden;"><div style="font-weight:700; font-size:13px; color:var(--text-main); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${m.name}</div><div style="font-size:10px; color:var(--text-muted); margin-top: 2px; font-weight: 600;">${m.dept}</div></div></div>`;
            });
            shiftHtml += `</div></div>`; return shiftHtml;
        };

        html += generateShiftHTML('Morning', '08:00 - 15:00', morning, 'var(--accent-orange)', 'rgba(245,158,11,0.1)');
        html += generateShiftHTML('Middle', '12:00 - 19:30', middle, 'var(--accent-blue)', 'rgba(37,99,235,0.1)');
        html += generateShiftHTML('Evening', '16:00 - 23:00', evening, '#8B5CF6', 'rgba(139,92,246,0.1)');
        html += generateShiftHTML('Off Duty / Resting', 'Scheduled Day Off', offDuty, 'var(--text-muted)', 'rgba(0,0,0,0.05)');

        if(morning.length === 0 && middle.length === 0 && evening.length === 0 && offDuty.length === 0) { 
            html = `<div style="text-align:center; font-weight:600; color:var(--text-muted); padding: 40px; border: 1px dashed var(--separator); border-radius: 10px;">No roster data for today.</div>`; 
        }
        details.innerHTML = html; details.style.opacity = '1';

        if(notesArea) {
            const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
            let mIdx = months.indexOf(currentScheduleMonth.toUpperCase()) + 1; let monthStr = mIdx.toString().padStart(2, '0'); let dayStr = day.toString().padStart(2, '0');
            let dateKeyMMDD = `${monthStr}-${dayStr}`; let fullDateKey = `${currentScheduleYear}-${monthStr}-${dayStr}`;
            let notesHtml = '';
            
            if (idHolidays[dateKeyMMDD]) {
                notesHtml += `<div style="background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.1); border-left: 4px solid var(--accent-red); padding: 16px; border-radius: 8px; margin-bottom: 16px;"><div style="font-size: 11px; font-weight: 800; color: var(--accent-red); text-transform: uppercase; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;"><div style="width: 6px; height: 6px; border-radius: 50%; background: var(--accent-red);"></div> National Holiday</div><div style="font-weight: 800; color: var(--text-main); font-size: 16px;">${idHolidays[dateKeyMMDD]}</div></div>`;
            }

            let todaysNotes = personalNotesDB[fullDateKey] || [];
            if(todaysNotes.length > 0) {
                // NEW: Admin Delete Button & User Stamp added
                todaysNotes.forEach((note, idx) => {
                    let delBtnHtml = (window.currentUserRole === 'Admin' || window.currentUserRole === 'Admin_MS') ? `<button onclick="deleteScheduleNote('${fullDateKey}', ${idx})" style="background:none; border:none; color:var(--accent-red); cursor:pointer; font-size:16px; padding:0; margin-left:8px;" title="Delete Note">🗑️</button>` : '';
                    notesHtml += `
                    <div style="padding: 16px; border: 1px solid rgba(37, 99, 235, 0.2); border-radius: 10px; margin-bottom: 12px; background: rgba(37, 99, 235, 0.05); transition: 0.2s;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                                <div style="width: 8px; height: 8px; border-radius: 50%; background: var(--accent-blue);"></div>
                                <span style="font-size: 12px; font-weight: 700; color: var(--accent-blue);">${note.time}</span>
                            </div>
                            ${delBtnHtml}
                        </div>
                        <div style="font-size: 15px; font-weight: 800; color: var(--text-main);">${note.title}</div>
                        <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px; font-weight: 600;">${note.desc}</div>
                        <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); margin-top: 12px; padding-top: 8px; border-top: 1px dashed rgba(37, 99, 235, 0.2);">Added by: ${note.author || 'System'}</div>
                    </div>`;
                });
            } else if (!idHolidays[dateKeyMMDD]) {
                notesHtml += `<div style="padding: 16px; border: 1px dashed var(--separator); border-radius: 10px; text-align: center; color: var(--text-muted); font-size: 13px; font-weight: 600; background: var(--bg-main);">No holidays or notes for this day.</div>`;
            }
            notesArea.innerHTML = notesHtml; notesArea.style.opacity = '1';
        }
    }, 150);
};

window.renderYearView = function() {
    let grid = document.getElementById('yearGrid'); if(!grid) return;
    const months = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
    let html = '';
    months.forEach((m, idx) => {
        let daysInM = new Date(currentScheduleYear, idx + 1, 0).getDate(); let monthStr = (idx + 1).toString().padStart(2, '0');
        html += `<div><div style="font-size: 13px; font-weight: 700; margin-bottom: 12px; color: var(--text-main);">${m}</div><div class="mini-cal-grid"><div class="mini-cal-day" style="color:var(--text-muted);">S</div><div class="mini-cal-day" style="color:var(--text-muted);">M</div><div class="mini-cal-day" style="color:var(--text-muted);">T</div><div class="mini-cal-day" style="color:var(--text-muted);">W</div><div class="mini-cal-day" style="color:var(--text-muted);">T</div><div class="mini-cal-day" style="color:var(--text-muted);">F</div><div class="mini-cal-day" style="color:var(--text-muted);">S</div>`;
        let firstDay = new Date(currentScheduleYear, idx, 1).getDay();
        for(let blank=0; blank<firstDay; blank++) { html += `<div></div>`; }
        for(let d=1; d<=daysInM; d++) {
            let dayStr = d.toString().padStart(2, '0'); let dateKeyMMDD = `${monthStr}-${dayStr}`;
            let isEvent = idHolidays[dateKeyMMDD] ? "has-event" : ""; 
            html += `<div class="mini-cal-day ${isEvent}">${d}</div>`;
        }
        html += `</div></div>`;
    });
    grid.innerHTML = html;
};

window.renderFullScheduleTable = function() {
    let container = document.getElementById('fullSchContainer'); if(!container) return;
    if(!scheduleDB || scheduleDB.length === 0) { container.innerHTML = `<div style="padding: 20px; font-weight:600; color:var(--text-muted);">No Roster Data found. Upload in Config.</div>`; return; }
    let days = getDaysInMonth(currentScheduleMonth, currentScheduleYear);
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    let mIdx = months.indexOf(currentScheduleMonth.toUpperCase()); let y = parseInt(currentScheduleYear) || new Date().getFullYear();
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let html = `<div style="overflow:auto; height: 100%; border-radius:12px; border:1px solid var(--card-border); background: var(--card-bg);"><table class="full-sch-table" style="width:100%; text-align:center; border-collapse:collapse;"><thead><tr><th class="sticky-col" style="z-index: 10;">Personnel</th>`;
    for(let d=1; d<=days; d++) {
        let dateObj = new Date(y, mIdx, d); let dayStr = dayNames[dateObj.getDay()];
        html += `<th style="text-align:center; min-width: 44px; background:var(--bg-main); padding: 12px 8px; border-bottom: 1px solid var(--separator); position: sticky; top:0;"><div style="font-size:14px; color:var(--text-main); font-weight:700;">${d}</div><div style="font-size:10px; font-weight:500; color:var(--text-muted); text-transform:uppercase; margin-top:2px;">${dayStr}</div></th>`;
    }
    html += `</tr></thead><tbody>`;
    scheduleDB.forEach(p => {
        let name = p.name; if(name.length > 15) name = name.substring(0, 13) + "..";
        html += `<tr><td class="sticky-col" style="background:var(--card-bg); border-right:1px solid var(--separator); border-bottom:1px solid var(--separator); padding:12px 16px; font-weight:500;">${name}</td>`;
        for(let d=1; d<=days; d++) {
            let shift = p.shifts && p.shifts[d.toString()] ? p.shifts[d.toString()] : "X";
            let colorStr = (shift === 'P' || shift === 'P9') ? 'color:var(--accent-orange);background:rgba(245,158,11,0.1)' : shift === 'T' ? 'color:var(--accent-blue);background:rgba(37,99,235,0.1)' : shift === 'S' ? 'color:#8B5CF6;background:rgba(139,92,246,0.1)' : 'color:var(--text-muted); opacity:0.3;';
            if(shift === "-" || shift === "X") html += `<td style="border-bottom:1px solid var(--separator); color: var(--separator);">-</td>`; 
            else html += `<td style="border-bottom:1px solid var(--separator);"><span style="display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; border-radius:6px; font-weight:600; font-size:11px; ${colorStr}">${shift}</span></td>`;
        }
        html += `</tr>`;
    });
    html += `</tbody></table></div>`; container.innerHTML = html;
};

window.addPersonalNote = function() {
    let activeDayEl = document.querySelector('.cal-day.active');
    if(!activeDayEl) return alert("Please select a day on the calendar first!");
    let day = activeDayEl.dataset.day.padStart(2, '0');
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    let mIdx = months.indexOf(currentScheduleMonth.toUpperCase()) + 1;
    let monthStr = mIdx.toString().padStart(2, '0');
    let fullDateKey = `${currentScheduleYear}-${monthStr}-${day}`;
    
    let title = prompt(`Add a Note for ${day}/${monthStr}/${currentScheduleYear}\n\nTitle (e.g., 'Meeting'):`);
    if(!title) return;
    let time = prompt("Time (e.g., '13:00 - 15:00'):", "All Day");
    let desc = prompt("Short Description:");
    
    let notesRef = db.ref(`ms_superapps/schedule_notes/${fullDateKey}`);
    notesRef.once('value', snap => {
        let currentNotes = snap.val() || [];
        currentNotes.push({ time: time, title: title, desc: desc || "", author: window.currentUserSession || "Admin" });
        notesRef.set(currentNotes);
    });
};

// NEW: Delete Note Logic (Admin Only)
window.deleteScheduleNote = function(dateKey, idx) {
    if(window.currentUserRole !== 'Admin' && window.currentUserRole !== 'Admin_MS') return alert("Access Denied: Only Administrators can delete notes.");
    if(confirm("Are you sure you want to delete this note?")) {
        let notesRef = db.ref(`ms_superapps/schedule_notes/${dateKey}`);
        notesRef.once('value', snap => {
            let notes = snap.val() || [];
            notes.splice(idx, 1);
            notesRef.set(notes);
        });
    }
};
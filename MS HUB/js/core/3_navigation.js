/* =========================================
   DYNAMIC ROUTING & SECURITY GUARDS
   ========================================= */
let isNavigating = false;

const ROLE_PERMISSIONS = {
    'Admin': ['hubView', 'trolleyView', 'inventoryView', 'scheduleView', 'mastergiftView', 'checkerView', 'memberRegView', 'configView', 'logView', 'mapView'],
    'Admin_MS': ['hubView', 'inventoryView', 'scheduleView', 'mastergiftView', 'memberRegView', 'mapView', 'configView'],
    'Admin_MR': ['memberRegView', 'mapView', 'configView'],
    'MS': ['hubView', 'inventoryView', 'scheduleView', 'mastergiftView', 'memberRegView', 'mapView'],
    'MR': ['memberRegView', 'mapView'],
    'Checker': ['trolleyView', 'scheduleView', 'mastergiftView', 'checkerView']
};

window.enforceRoleNavigation = function () {
    let allowedApps = ROLE_PERMISSIONS[window.currentUserRole] || [];

    document.querySelectorAll('.nav-item').forEach(btn => {
        let targetId = btn.id ? btn.id.replace('nav-', '') : '';

        if (targetId === 'configView' || (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes('configView'))) {
            btn.style.display = allowedApps.includes('configView') ? 'flex' : 'none';
            btn.removeAttribute('onclick');

            btn.onclick = function (e) {
                e.preventDefault();
                if (window.currentUserRole === 'Admin') { openApp('configView'); }
                else { window.targetAdminApp = 'configView'; openModal('adminAuthModal'); }
            };

            let adminLabel = btn.previousElementSibling;
            if (adminLabel && adminLabel.classList.contains('nav-label')) {
                adminLabel.style.display = allowedApps.includes('configView') ? 'block' : 'none';
            }
        } else if (targetId) {
            btn.style.display = allowedApps.includes(targetId) ? 'flex' : 'none';
            btn.removeAttribute('onclick');
            btn.onclick = function (e) { e.preventDefault(); openApp(targetId); };
        }
    });
};

window.loadedViews = {};
window.bootedApps = {};

window.dispatchViewRender = function(appId) {
    try {
        if (appId === 'hubView' && typeof updateFintechDashboard === 'function') updateFintechDashboard();
        if (appId === 'trolleyView') {
            if(typeof buildTrolleyGrid === 'function') buildTrolleyGrid();
            if(typeof updateTrolleyLabels === 'function') updateTrolleyLabels();
            if(typeof tStats === 'function') tStats();
        }
        if (appId === 'inventoryView' && typeof invRender === 'function') { invRender(); if(typeof invUpdateDash === 'function') invUpdateDash(); }
        if (appId === 'scheduleView' && typeof renderScheduleCalendar === 'function') renderScheduleCalendar();
        if (appId === 'checkerView' && typeof renderCheckerDashboard === 'function') renderCheckerDashboard();
        if (appId === 'memberRegView') {
            if(typeof initBaliDropdowns === 'function') initBaliDropdowns();
            if(typeof renderMemberRegTable === 'function') renderMemberRegTable();
        }
        if (appId === 'mapView' && typeof renderMapLayer === 'function') renderMapLayer();
        if (appId === 'configView') {
            if(typeof renderDatabaseStatuses === 'function') renderDatabaseStatuses();
            if(typeof renderUserRoster === 'function') renderUserRoster();
            if(typeof renderAccessRequests === 'function') renderAccessRequests();
            if(typeof renderGroupedLogs === 'function') renderGroupedLogs();
        }
    } catch(renderErr) { console.error("View render error:", renderErr); }
};

window.openApp = async function (appId) {
    if (isNavigating) return;

    let allowedApps = ROLE_PERMISSIONS[window.currentUserRole] || [];
    if (appId !== 'loginView' && !allowedApps.includes(appId)) {
        alert("SECURITY ALERT: Your clearance level does not permit access to this module.");
        return;
    }

    let currentView = document.querySelector('.view.active');
    let targetView = document.getElementById(appId);
    if (currentView && currentView.id === appId) return;

    isNavigating = true;

    let appLayout = document.getElementById('desktopAppLayout');
    let loginView = document.getElementById('loginView');

    if (appId === 'loginView') {
        if (appLayout) appLayout.style.display = 'none';
        if (loginView) {
            loginView.style.display = 'flex';
            loginView.style.opacity = '1';
            loginView.style.transform = 'scale(1)';
        }
    } else {
        if (appLayout) appLayout.style.display = 'flex';
        if (loginView) loginView.style.display = 'none';
    }

    const headerMap = {
        'hubView': { t: 'Command Center', d: 'Real-time enterprise telemetry and operational metrics.' },
        'trolleyView': { t: 'SO Trolley', d: 'Real-time checkpoint sync and management.' },
        'inventoryView': { t: 'Inventory System', d: 'Database, expiry tracking, and PLU mapping.' },
        'scheduleView': { t: 'Schedule & Roster', d: 'Shift tracking, national holidays, and personal notes.' },
        'mastergiftView': { t: 'Master Gift', d: 'Promo lookup and barcode DB.' },
        'checkerView': { t: 'Checker Report', d: 'Automated cashier error telemetry and validation.' },
        'memberRegView': { t: 'Member Registration', d: 'Retailer submission pipeline and survey tracking.' },
        'configView': { t: 'Enterprise Settings', d: 'System configuration, access control, and master databases.' },
        'mapView': { t: 'Territory Heatmap', d: 'Live geographical member distribution and coverage gaps.' }
    };

    if (headerMap[appId]) {
        let titleEl = document.getElementById('topBarTitle');
        let descEl = document.getElementById('topBarDesc');
        if (titleEl) titleEl.innerText = headerMap[appId].t;
        if (descEl) descEl.innerText = headerMap[appId].d;
    }

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

    setTimeout(async () => {
        if (!window.loadedViews[appId] && targetView) {
            try {
                let fileName = appId.replace('View', '').toLowerCase() + '.html';
                targetView.innerHTML = `<div class="enterprise-spinner" style="margin: auto; margin-top: 50px;"></div>`;
                requestAnimationFrame(() => targetView.classList.add('active'));

                let response = await fetch(`views/${fileName}`);
                if (!response.ok) throw new Error("View not found");
                let htmlContent = await response.text();

                targetView.classList.remove('active');

                setTimeout(() => {
                    targetView.innerHTML = htmlContent;
                    window.loadedViews[appId] = true;
                    requestAnimationFrame(() => targetView.classList.add('active'));

                    setTimeout(() => {
                        dispatchViewRender(appId);
                        isNavigating = false; // UNLOCKS NAVIGATION
                    }, 50);

                }, 50);

            } catch (error) {
                console.error("Error loading view:", error);
                targetView.innerHTML = `<h3 style="color:var(--accent-red); text-align:center; padding: 40px;">Error loading module.</h3>`;
                targetView.classList.add('active');
                isNavigating = false;
            }
        } else {
            requestAnimationFrame(() => targetView.classList.add('active'));
            setTimeout(() => {
                dispatchViewRender(appId);
                isNavigating = false; // UNLOCKS NAVIGATION
            }, 50);
        }

        document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
        let activeNav = document.getElementById('nav-' + appId);
        if (activeNav) activeNav.classList.add('active');

        if (appId === 'mapView' && typeof renderMapLayer === 'function') { setTimeout(() => renderMapLayer(), 300); }
        if ((appId === 'configView' || appId === 'mapView') && typeof bootMapDB === 'function') { setTimeout(() => bootMapDB(), 500); }
    }, 50); 
};

window.switchSettingsTab = function (tabName) {
    document.querySelectorAll('.settings-nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.settings-panel').forEach(p => p.style.display = 'none');
    let targetBtn = document.getElementById('btnCfg' + tabName); let targetTab = document.getElementById('tabCfg' + tabName);
    if (targetBtn) targetBtn.classList.add('active'); if (targetTab) targetTab.style.display = 'block';
};

window.openModal = function (id) { let el = document.getElementById(id); if (el) { el.style.display = "flex"; setTimeout(() => el.classList.add("active"), 10); } if (id === 'fullScheduleModal' && typeof renderFullScheduleModal === 'function') renderFullScheduleModal(); };
window.closeModal = function (id) { let el = document.getElementById(id); if (el) { el.classList.remove("active"); setTimeout(() => el.style.display = "none", 250); } };

document.addEventListener('keydown', e => { if (e.key === 'Escape') { let activeModal = document.querySelector('.modal-overlay.active'); if (activeModal) { closeModal(activeModal.id); return; } } });

setInterval(() => {
    const now = new Date(); let timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); let dateStr = now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    let elTDesk = document.getElementById('islandTime'); if (elTDesk) elTDesk.innerText = timeStr; let elDDesk = document.getElementById('fullDate'); if (elDDesk) elDDesk.innerText = dateStr;
    const hour = now.getHours(); let greeting = "Good Evening,"; if (hour < 12) greeting = "Good Morning,"; else if (hour < 18) greeting = "Good Afternoon,";
    let gr = document.getElementById('greeting'); if (gr) gr.innerText = greeting;
    let hours12 = hour % 12 || 12; let ampm = hour >= 12 ? 'PM' : 'AM'; let mins = now.getMinutes().toString().padStart(2, '0');
    let ftT = document.getElementById('ftTimeHrMin'); if (ftT) ftT.innerText = `${hours12.toString().padStart(2, '0')}:${mins}`;
    let ftAmPm = document.getElementById('ftAmPm'); if (ftAmPm) ftAmPm.innerText = ampm;
    let ftD = document.getElementById('ftDate'); if (ftD) ftD.innerText = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}, 1000);

window.toggleDark = function (el) { let isDark = el.checked; document.querySelectorAll('.globalDarkToggle').forEach(cb => cb.checked = isDark); if (isDark) { document.body.classList.add("dark"); localStorage.setItem('darkMode', 'enabled'); } else { document.body.classList.remove("dark"); localStorage.setItem('darkMode', 'disabled'); } };
window.toggleInlineMenu = function () { let menu = document.getElementById('inlineProfileMenu'); if (!menu) return; if (menu.style.width === '0px' || menu.style.width === '') { menu.style.width = '360px'; menu.style.opacity = '1'; menu.style.padding = '6px 16px'; menu.style.border = '1px solid var(--separator)'; menu.style.background = 'var(--card-bg)'; menu.style.pointerEvents = 'auto'; } else { menu.style.width = '0px'; menu.style.opacity = '0'; menu.style.padding = '0'; menu.style.border = 'none'; menu.style.background = 'transparent'; menu.style.pointerEvents = 'none'; } };
document.addEventListener('click', (e) => { let menu = document.getElementById('profileDropdown'); let btn = document.querySelector('.user-profile-btn'); if (menu && menu.classList.contains('active') && !menu.contains(e.target) && (!btn || !btn.contains(e.target))) { menu.classList.remove('active'); } });
document.addEventListener("DOMContentLoaded", () => { let isDarkMode = localStorage.getItem('darkMode') === 'enabled' || (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches); if (isDarkMode) { document.body.classList.add("dark"); document.querySelectorAll('.globalDarkToggle').forEach(cb => cb.checked = true); } });

function executeGhostBoot() {
    const idleLoader = window.requestIdleCallback || function (cb) { setTimeout(cb, 1); };
    idleLoader(() => {
        setTimeout(() => {
            if (!window.bootedApps['inventoryView'] && typeof bootInventoryDB === 'function') { bootInventoryDB(); bootedApps['inventoryView'] = true; }
            if (!window.bootedApps['mapView'] && typeof bootMapDB === 'function') { bootMapDB(); bootedApps['mapView'] = true; }
            bootedApps['memberRegView'] = true;
        }, 2000);
    });
}

document.addEventListener('DOMContentLoaded', () => { setTimeout(() => { if (currentUserSession) executeGhostBoot(); }, 3000); });

document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.sidebar');
    const mainWrapper = document.querySelector('.main-wrapper');

    if (sidebar && mainWrapper) {
        sidebar.addEventListener('dblclick', function (e) {
            if (window.innerWidth > 768) { this.classList.add('expanded'); window.getSelection().removeAllRanges(); }
        });
        sidebar.addEventListener('click', function (e) {
            if (window.innerWidth > 768 && this.classList.contains('expanded')) {
                if (!e.target.closest('.nav-item') && !e.target.closest('.btn-logout')) { this.classList.remove('expanded'); }
            }
        });
        mainWrapper.addEventListener('click', function () {
            if (window.innerWidth > 768 && sidebar.classList.contains('expanded')) { sidebar.classList.remove('expanded'); }
        });
    }
});
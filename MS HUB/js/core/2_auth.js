/* =========================================
   CINEMATIC ENTRY, RBAC & REGISTRATION
   ========================================= */

function clearLoginError() { document.querySelectorAll('.auth-input-wrap').forEach(el => el.classList.remove('auth-input-error')); }
function triggerLoginError() {
    document.querySelectorAll('.auth-input-wrap').forEach(el => {
        el.classList.remove('auth-input-error'); void el.offsetWidth; el.classList.add('auth-input-error');
    });
}

function executeCinematicLogin() {
    let rawUser = document.getElementById('username').value.trim();
    let pass = document.getElementById('password').value;
    if (!rawUser || !pass || rawUser === "ERR") { triggerLoginError(); return; }

    document.getElementById('loginView').style.display = 'none';
    let overlay = document.getElementById('welcomeOverlay');
    overlay.style.display = 'flex'; overlay.style.opacity = '1';

    setTimeout(() => {
        document.getElementById('welcomeLoader').style.display = 'none';
        let textWrap = document.getElementById('welcomeTextWrap');
        document.getElementById('welcomeUserName').innerText = rawUser;
        textWrap.style.display = 'flex';
        setTimeout(() => { textWrap.style.opacity = '1'; textWrap.style.transform = 'translateY(0)'; }, 50);
        setTimeout(() => {
            overlay.style.opacity = '0';
            doLogin(rawUser, pass); // Passed directly to Auth Logic
            setTimeout(() => {
                overlay.style.display = 'none';
                document.getElementById('welcomeLoader').style.display = 'flex';
                textWrap.style.display = 'none'; textWrap.style.opacity = '0'; textWrap.style.transform = 'translateY(20px)';
            }, 800);
        }, 1500);
    }, 1500);
}

// -----------------------------------------
// NEW: ROLE-BASED LOGIN ENGINE
// -----------------------------------------
window.currentUserRole = ""; // Will store "Admin", "MS", "MR", or "Checker"

// Append your internal domain so Firebase recognizes the 3-letter IDs as emails
const INTERNAL_DOMAIN = "@mshub.com"; 

function doLogin(u, p) {
    let email = u.toLowerCase() + INTERNAL_DOMAIN;

    // Securely ask Google/Firebase to verify the passcode
    firebase.auth().signInWithEmailAndPassword(email, p)
        .then((userCredential) => {
            // Success! Google says the passcode is right.
            let uid = u.toUpperCase(); // e.g., "GOD" or "MS"
            
            // Check your existing database to find out what Role they have
            if (uid === "GOD") {
                grantAccess("GOD", "Admin");
            } else {
                if (typeof db !== 'undefined') {
                    db.ref('ms_superapps/users/' + uid).once('value').then(snap => {
                        let userData = snap.val();
                        if(userData) {
                            // Pass their existing role right into your app
                            grantAccess(uid, userData.role || "MS"); 
                        } else {
                            loginFailed(); // They authenticated, but have no role assigned
                        }
                    }).catch(() => loginFailed());
                } else {
                    loginFailed();
                }
            }
        })
        .catch((error) => {
            // Firebase handles incorrect passwords securely
            console.error("Auth Error:", error.message);
            loginFailed();
        });
}

function grantAccess(username, role) {
    currentUserSession = username; 
    currentUserRole = role;
    localStorage.setItem('sessionUser', currentUserSession); 
    localStorage.setItem('sessionRole', currentUserRole); 
    localStorage.setItem('sessionTime', Date.now());
    
    let displayU = document.getElementById('loggedUserDisplay'); if(displayU) displayU.innerText = currentUserSession;
    let avatar = document.getElementById('userAvatar'); if(avatar) avatar.innerText = currentUserSession.substring(0,2).toUpperCase();
    
    if(typeof sysLog === 'function') sysLog("System Online", `[${role}] ${currentUserSession} accessed the Hub.`); 
    
    if(typeof enforceRoleNavigation === 'function') enforceRoleNavigation();
    try { if(typeof renderMemberRegTable === 'function') renderMemberRegTable(); } catch(e){}
    try { if(typeof renderScheduleCalendar === 'function') renderScheduleCalendar(); } catch(e){}
    
    // THE FIX: Route Admin_MR to the Member Registration view instead of the Hub
    if(role === 'MR' || role === 'Admin_MR') { 
        openApp('memberRegView'); 
    } 
    else if (role === 'Checker') { 
        openApp('checkerView'); 
    }
    else { 
        openApp('hubView'); 
    }
}

function loginFailed() {
    alert("Authorization Denied: Invalid Credentials.");
    document.getElementById('loginView').style.display = 'flex';
    document.getElementById('loginView').style.opacity = '1';
    document.getElementById('loginView').style.transform = 'scale(1)';
    document.getElementById('password').value = '';
    triggerLoginError();
}

function logout() {
    localStorage.removeItem('sessionUser'); 
    localStorage.removeItem('sessionRole'); 
    localStorage.removeItem('sessionTime');
    currentUserSession = ""; 
    currentUserRole = "";
    try { if(typeof renderMemberRegTable === 'function') renderMemberRegTable(); } catch(e){}
    try { if(typeof renderScheduleCalendar === 'function') renderScheduleCalendar(); } catch(e){}
    openApp('loginView'); 
    document.getElementById('password').value = "";
}

// -----------------------------------------
// GALAXY REGISTRATION (Pushes to Database)
// -----------------------------------------
function openGalaxyRegistration() {
    let login = document.getElementById('loginView');
    let galaxy = document.getElementById('galaxyRegistrationView');
    login.style.transition = 'transform 0.8s cubic-bezier(0.5, 0, 0.2, 1), opacity 0.6s ease-in, filter 0.8s';
    login.style.transform = 'scale(2)'; login.style.filter = 'blur(15px)'; login.style.opacity = '0';
    galaxy.style.display = 'flex'; galaxy.classList.remove('hyperspace-warp'); galaxy.style.opacity = '1';
    let form = document.getElementById('regFormBox'); form.classList.remove('quantum-dissolve');
    galaxy.classList.add('warp-in');
}

function cancelGalaxyRegistration() {
    let login = document.getElementById('loginView');
    let galaxy = document.getElementById('galaxyRegistrationView');
    galaxy.style.opacity = '0'; galaxy.style.transition = 'opacity 0.6s';
    setTimeout(() => {
        galaxy.style.display = 'none'; galaxy.classList.remove('warp-in');
        login.style.transform = 'scale(1)'; login.style.filter = 'blur(0)'; login.style.opacity = '1';
    }, 400);
}

function submitGalaxyRegistration() {
    let fName = document.getElementById('regFullName').value.trim();
    let nNik = document.getElementById('regNik').value.trim();
    let nId = document.getElementById('regId').value.trim().toUpperCase();
    let nPass = document.getElementById('regPass').value;
    
    if(!fName || !nNik || !nId || !nPass) { alert("Complete all telemetry fields."); return; }

    // NEW: Push to Firebase Access Requests
    if(typeof db !== 'undefined') {
        let payload = {
            name: fName,
            nik: nNik,
            id: nId,
            pass: nPass, // In production, this should be hashed. Sending plain for MS demo.
            timestamp: Date.now(),
            status: "PENDING"
        };
        db.ref('ms_superapps/access_requests').push(payload);
    }

    let form = document.getElementById('regFormBox');
    let successTxt = document.getElementById('regSuccessText');
    let galaxy = document.getElementById('galaxyRegistrationView');

    form.classList.add('quantum-dissolve');
    setTimeout(() => {
        successTxt.style.display = 'block';
        setTimeout(() => { successTxt.style.opacity = '1'; successTxt.style.transform = 'scale(1)'; }, 50);
        setTimeout(() => {
            galaxy.classList.add('hyperspace-warp');
            setTimeout(() => {
                galaxy.style.display = 'none'; galaxy.classList.remove('hyperspace-warp', 'warp-in'); galaxy.style.opacity = '0';
                successTxt.style.display = 'none'; successTxt.style.opacity = '0'; successTxt.style.transform = 'scale(0.5)';
                form.classList.remove('quantum-dissolve');
                document.getElementById('regFullName').value = ''; document.getElementById('regNik').value = '';
                document.getElementById('regId').value = ''; document.getElementById('regPass').value = '';
                let login = document.getElementById('loginView');
                login.style.transform = 'scale(1)'; login.style.filter = 'blur(0)'; login.style.opacity = '1';
            }, 1200);
        }, 2500);
    }, 600);
}

// -----------------------------------------
// AUTO-LOGIN ON REFRESH
// -----------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    let sessionUser = localStorage.getItem('sessionUser');
    let sessionRole = localStorage.getItem('sessionRole');
    let sessionTime = localStorage.getItem('sessionTime');
    
    if (sessionUser && sessionRole && sessionTime && (Date.now() - parseInt(sessionTime) < 20 * 60 * 1000)) {
        currentUserSession = sessionUser;
        currentUserRole = sessionRole;
        
        let displayU = document.getElementById('loggedUserDisplay'); if(displayU) displayU.innerText = currentUserSession;
        let avatar = document.getElementById('userAvatar'); if(avatar) avatar.innerText = currentUserSession.substring(0,2).toUpperCase();
        
        document.getElementById('loginView').classList.add('exit'); document.getElementById('loginView').classList.remove('active');
        
        if(typeof enforceRoleNavigation === 'function') enforceRoleNavigation();
        try { if(typeof renderMemberRegTable === 'function') renderMemberRegTable(); } catch(e){}
        try { if(typeof renderScheduleCalendar === 'function') renderScheduleCalendar(); } catch(e){}
        
        if(currentUserRole === 'MR' || currentUserRole === 'Admin_MR') { 
            openApp('memberRegView'); 
        } 
        else if (currentUserRole === 'Checker') { 
            openApp('checkerView'); 
        }
        else { 
            openApp('hubView'); 
        }
    }    
    // Idle Timeout
    function updateSession() { if(currentUserSession) localStorage.setItem('sessionTime', Date.now()); }
    ['mousemove','keypress','click'].forEach(evt => document.addEventListener(evt, updateSession, {passive:true}));
    setInterval(() => { let last = localStorage.getItem("sessionTime"); if(currentUserSession && last && (Date.now() - parseInt(last) >= 20 * 60 * 1000)) logout(); }, 10000);
});
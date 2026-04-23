/* =========================================
   MEMBER REGISTRATION ENGINE
   ========================================= */

let memberRegData = [];

const SURVEYORS_MS = ["AGUS", "BAMBANG", "ALFIAN", "CISTA", "ARI", "RAFAEL", "DELLA", "DINI", "FAHMI", "BAHRIL"];
const SURVEYORS_FORM = ["AGIK", "FELIP", "RISKY", "RIDHO", "AZAM", "REGAL", "FADIL", "ADAM", "JIDAN", "ROBY", "HENDRA"];

// RESTORED TO ORIGINAL WORKING PATH
const memberRegDBRef = typeof db !== 'undefined' ? db.ref('ms_superapps/memberRegDB') : null;

if (memberRegDBRef) {
    memberRegDBRef.on('value', snap => {
        let data = snap.val() || {};
        let rawArray = Object.keys(data).map(k => ({ ...data[k], id: k }));

        rawArray.sort((a, b) => (a.date || 0) - (b.date || 0));
        rawArray.forEach((item, index) => { item.regNumber = index + 1; });

        memberRegData = rawArray;
        window.memberRegData = rawArray; 
        
        if (typeof window.renderMemberRegTable === 'function') {
            window.renderMemberRegTable();
        }
    });
}

const baliLocations = {
    "Jembrana": { "Melaya": ["Gilimanuk", "Melaya", "Candikusuma", "Tuwed", "Tukadaya", "Manistutu", "Warnasari", "Nusa Sari", "Ekasari", "Blimbingsari"], "Negara": ["Cupel", "Tegal Badeng Barat", "Tegal Badeng Timur", "Pengambengan", "Loloan Barat", "Lelateng", "Banjar Tengah", "Baluk", "Banyubiru", "Kaliakah", "Berangbang", "Baler Bale Agung"], "Jembrana": ["Perancak", "Air Kuning", "Yeh Kuning", "Budeng", "Sangkaragung", "Dauhwaru", "Loloan Timur", "Pendem", "Batuagung", "Dangin Tukadaya"], "Mendoyo": ["Mendoyo Dauh Tukad", "Mendoyo Dangin Tukad", "Pohsanten", "Pergung", "Delod Berawah", "Tegal Cangkring", "Penyaringan", "Yeh Embang Kauh", "Yeh Embang", "Yeh Embang Kangin", "Yeh Sumbul"], "Pekutatan": ["Medewi", "Pulukan", "Pekutatan", "Pangyangan", "Gumbrih", "Pengeragoan", "Asahduren", "Manggissari"] },
    "Tabanan": { "Selemadeg": ["Antap", "Bajera", "Berembeng", "Serampingan", "Selemadeg", "Pupuan Sawah", "Wanagiri", "Wanagiri Kauh", "Manikyang", "Bajera Utara", "Tegal Mengkeb", "Lalang Linggah"], "Timur": ["Beraban", "Tangguntiti", "Mambang", "Bantas", "Megati", "Gadungan", "Gunung Salak", "Dalang", "Gadung Sari"], "Barat": ["Antosari", "Tiying Gading", "Lumbung", "Lumbung Kauh", "Mundeh", "Mundeh Kangin", "Angkah", "Mundeh Kauh", "Selabih", "Bengkel Sari"], "Kerambitan": ["Tibubiyu", "Kelating", "Penarukan", "Belumbang", "Tista", "Kerambitan", "Pangkung Karung", "Kukuh", "Baturiti", "Meliling", "Sembung Gede", "Samsam", "Batuaji", "Kesiut", "Timpag"], "Tabanan": ["Sudimara", "Bongan", "Gubug", "Dauh Peken", "Delod Peken", "Dajan Peken", "Subamia", "Denbantas", "Buahan", "Tunjuk", "Wanasari", "Sesandan"], "Kediri": ["Pangkung Tibah", "Belalang", "Beraban", "Buwit", "Cepaka", "Kaba-Kaba", "Pandak Gede", "Bengkel", "Pejaten", "Nyitdah", "Pandak Bandung", "Nyambu", "Kediri", "Abian Tuwung", "Banjar Anyar"], "Marga": ["Tegaljadi", "Kukuh", "Beringkit Belayu", "Peken Belayu", "Batannyuh", "Kuwum", "Caubelayu", "Selanbawak", "Marga", "Petiga", "Tua", "Payangan", "Dauh Puri", "Dajan Puri", "Geluntung", "Baru"], "Baturiti": ["Perean", "Perean Tengah", "Perean Kangin", "Luwus", "Mekarsari", "Apuan", "Angseri", "Bangli", "Baturiti", "Batunya", "Antapan", "Candikuning"], "Penebel": ["Rejasa", "Jegu", "Riang Gede", "Buruan", "Tajen", "Pitra", "Penatahan", "Tengkudak", "Mengeste", "Penebel", "Biaung", "Babahan", "Senganan", "Jatiluwih", "Wongaya Gede", "Pesagi", "Tegalinggah", "Sangketan"], "Pupuan": ["Belatungan", "Kebon Padangan", "Belimbing", "Sanda", "Batungsel", "Pujungan", "Pajahan", "Munduk Temu", "Pupuan", "Bantiran", "Padangan", "Jelijih Punggang", "Karya Sari", "Sai"] },
    "Badung": { "Kuta": ["Pecatu", "Kedonganan", "Tuban", "Kuta", "Legian", "Seminyak", "Kerobokan Kelod"], "Kuta Selatan": ["Ungasan", "Kutuh", "Benoa", "Tanjung Benoa", "Jimbaran"], "Kuta Utara": ["Kerobokan", "Kerobokan Kaja", "Tibubeneng", "Canggu", "Dalung"], "Mengwi": ["Cemagi", "Munggu", "Pererenan", "Tumbak Bayuh", "Buduk", "Abianbase", "Sempidi", "Sading", "Lukluk", "Kapal", "Kekeran", "Mengwitani", "Mengwi", "Gulingan", "Penarungan", "Baha", "Werdi Bhuwana", "Sobangan", "Sembung", "Kuwum"], "Abiansemal": ["Darmasaba", "Sibang Gede", "Jagapati", "Angantaka", "Sedang", "Sibang Kaja", "Mekar Bhuana", "Mambal", "Abiansemal", "Dauh Yeh Cani", "Ayunan", "Blahkiuh", "Punggul", "Bongkasa", "Taman", "Selat", "Sangeh", "Bongkasa Pertiwi"], "Petang": ["Carangsari", "Getasan", "Pangsan", "Petang", "Sulangai", "Pelaga", "Belok/Sidan"] },
    "Gianyar": { "Sukawati": ["Batubulan", "Batubulan Kangin", "Ketewel", "Guwang", "Sukawati", "Celuk", "Singapadu", "Singapadu Tengah", "Singapadu Kaler", "Batuan", "Batuan Kaler", "Kemenuh"], "Blahbatuh": ["Saba", "Pering", "Keramas", "Medahan", "Bona", "Belega", "Blahbatuh", "Buruan", "Bedulu"], "Gianyar": ["Lebih", "Tulikup", "Temesi", "Sidan", "Samplangan", "Serongga", "Abianbase", "Gianyar", "Beng", "Bitera", "Bakbakan", "Siangan", "Suwat", "Petak", "Petak Kaja", "Sumita", "Tegal Tugu"], "Tampaksiring": ["Pejeng Kawan", "Pejeng", "Pejeng Kelod", "Pejeng Kangin", "Pejeng Kaja", "Sanding", "Tampaksiring", "Manukaya"], "Ubud": ["Singekerta", "Lodtunduh", "Mas", "Peliatan", "Petulu", "Ubud", "Sayan", "Kedewatan"], "Tegallalang": ["Keliki", "Tegallalang", "Kenderan", "Kedisan", "Pupuan", "Sebatu", "Taro"], "Payangan": ["Melinggih Kelod", "Melinggih", "Kelusa", "Beresela", "Bukian", "Puhu", "Buahan", "Buahan Kaja", "Kerta"] },
    "Klungkung": { "Nusapenida": ["Sakti", "Bunga Mekar", "Batumadeg", "Klumpu", "Batukandik", "Sekartaji", "Tanglad", "Pejukutan", "Suana", "Batununggul", "Kutampi", "Kutampi Kaler", "Ped", "Kampung Toyapakeh", "Lembongan", "Jungutbatu"], "Banjarangkan": ["Negari", "Takmung", "Banjarangkan", "Tusan", "Bakas", "Getakan", "Tihingan", "Aan", "Nyalian", "Bungbungan", "Timuhun", "Nyanglan", "Tohpati"], "Klungkung": ["Satra", "Tojan", "Gelgel", "Kampung Gelgel", "Jumpai", "Tangkas", "Kamasan", "Semarapura Kelod", "Semarapura Kelod Kangin", "Semarapura Kangin", "Semarapura Tengah", "Semarapura Kauh", "Semarapura Kaja", "Akah", "Manduang", "Selat", "Tegak", "Selisihan"], "Dawan": ["Kusamba", "Kampung Kusamba", "Pesinggahan", "Dawan Klod", "Gunaksa", "Sampalan Klod", "Sampalan Tengah", "Sulang", "Paksebali", "Dawan Kaler", "Pikat", "Besan"] },
    "Bangli": { "Susut": ["Apuan", "Abuan", "Demulih", "Susut", "Sulahan", "Tiga", "Penglumbaran", "Selat", "Pengiangan"], "Bangli": ["Bunutin", "Taman Bali", "Bebalang", "Kawan", "Cempaga", "Kubu", "Kayubihi", "Pengotan", "Landih"], "Tembuku": ["Jehem", "Tembuku", "Yangapi", "Undisan", "Bangbang", "Peninjoan", "Pulasari"], "Kintamani": ["Mengani", "Binyan", "Ulian", "Bunutin", "Langgahan", "Lembean", "Bayungcerik", "Mangguh", "Belancan", "Katung", "Banua", "Abuan", "Bonyoh", "Sekaan", "Bayung Gede", "Sekardadi", "Kedisan", "Buahan", "Suter", "Abang Batu Dinding", "Abang Songan", "Terunyan", "Songan B", "Songan A", "Batur Selatan", "Batur Tengah", "Batur Utara", "Kintamani", "Serahi", "Manikliyu", "Awan", "Belantih", "Gunungbau", "Belanga", "Batukaang", "Catur", "Pengejaran", "Satra", "Selulung", "Dausa", "Daup", "Bantang", "Kutuh", "Sukawana", "Subaya", "Siyakin", "Pinggan", "Belandingan"] },
    "Denpasar": { "Denpasar": ["Pemogan", "Dangin Puri Klod", "Padangsambian Klod", "Pemecutan Kaja"], "Denpasar Selatan": ["Pedungan", "Sesetan", "Serangan", "Sidakarya", "Panjer", "Renon", "Sanur Kauh", "Sanur", "Sanur Kaja"], "Denpasar Timur": ["Sumerta Kelod", "Kesiman", "Kesiman Petilan", "Kesiman Kertalangu", "Sumerta", "Sumerta Kaja", "Sumerta Kauh", "Dangin Puri", "Penatih", "Penatih Dangin Puri"], "Denpasar Barat": ["Pemecutan Klod", "Dauh Puri Kauh", "Dauh Puri Klod", "Dauh Puri", "Dauh Puri Kangin", "Pemecutan", "Tegal Harum", "Tegal Kertha", "Padangsambian", "Padangsambian Kaja"], "Denpasar Utara": ["Dauh Puri Kaja", "Dangin Puri Kauh", "Dangin Puri Kaja", "Dangin Puri Kangin", "Tonja", "Peguyangan", "Ubung", "Ubung  Kaja", "Peguyangan Kaja", "Peguyangan Kangin"] },
    "Karangasem": { "Rendang": ["Pesaban", "Nongan", "Rendang", "Menanga", "Besakih", "Pempatan"], "Sidemen": ["Tangkup", "Talibeng", "Telagatawang", "Sidemen", "Sindu Wati", "Sangkan Gunung", "Loka Sari", "Kertha Buana", "Tri Eka Buana", "Wisma Kerta"], "Manggis": ["Antiga", "Gegelang", "Padangbai", "Ulakan", "Manggis", "Selumbung", "Ngis", "Nyuh Tebel", "Tenganan", "Antiga Kelod", "Sengkidu", "Pesedahan"], "Karangasem": ["Bugbug", "Pertima", "Subagan", "Padang Kerta", "Karangasem", "Tumbu", "Tegallinggah", "Bukit", "Seraya Barat", "Seraya", "Seraya Timur"], "Abang": ["Ababi", "Tiyingtali", "Abang", "Pidpid", "Nawakerti", "Kesimpar", "Tista", "Kerta Mandala", "Culik", "Datah", "Laba Sari", "Purwakerti", "Bunutan", "Tri Buana"], "Bebandem": ["Sibetan", "Bebandem", "Bungaya", "Bungaya Kangin", "Budakeling", "Bhuana Giri", "Jungutan", "Macang"], "Selat": ["Muncan", "Pering Sari", "Selat", "Duda", "Duda Timur", "Duda Utara", "Sebudi", "Amerta Bhuana"], "Kubu": ["Ban", "Dukuh", "Tulamben", "Kubu", "Baturinggit", "Sukadana", "Tianyar", "Tianyar Tengah", "Tianyar Barat"] },
    "Buleleng": { "Gerokgak": ["Sumber Klampok", "Pejarakan", "Sumberkima", "Pemuteran", "Banyupoh", "Penyabangan", "Musi", "Sanggalangit", "Gerokgak", "Patas", "Pengulon", "Tinga Tinga", "Celukan Bawang", "Tukad Sumaga"], "Seririt": ["Unggahan", "Gunungsari", "Munduk Bestala", "Bestala", "Mayong", "Rangdu", "Ularan", "Ringdikit", "Joanyar", "Kalianget", "Tangguwisia", "Sulanyah", "Bubunan", "Seririt", "Pengastulan", "Patemon", "Lokapaksa", "Umeanyar", "Banjar Asem", "Kalisada", "Pangkungparuk"], "Busungbiu": ["Sepang Kelod", "Tista", "Bongancina", "Pucaksari", "Sepang", "Telaga", "Titab", "Kekeran", "Busungbiu", "Pelapuan", "Subuk", "Tinggarsari", "Kedis", "Bengkel", "Umejero"], "Banjar": ["Banyuatis", "Gesing", "Munduk", "Gobleg", "Kayuputih", "Tirtasari", "Banyusri", "Pedawa", "Tigawasa", "Cempaga", "Sidetapa", "Tampekan", "Banjar Tegeha", "Banjar", "Dencarik", "Temukus", "Kaliasem"], "Sukasada": ["Pancasari", "Wanagiri", "Ambengan", "Gitgit", "Pegayaman", "Silangjana", "Pegadungan", "Padangbulia", "Sukasada", "Sambangan", "Panji", "Panji Anom", "Tegal Linggah", "Selat", "Kayuputih"], "Buleleng": ["Kalibukbuk", "Anturan", "Tukadmungga", "Pemaron", "Baktiseraga", "Banyuasri", "Banjar Tegal", "Paket Agung", "Beratan", "Liligundi", "Kampung Singaraja", "Kendran", "Astina", "Banjar Jawa", "Banjar Bali", "Kampung Kajanan", "Kaliuntu", "Kampung Anyar", "Kampung Bugis", "Kampung Baru", "Banyuning", "Penarukan", "Jinengdalem", "Penglatan", "Petandakan", "Sari Mekar", "Nagasepaha", "Alasangker", "Poh Bergong"], "Sawan": ["Lemukih", "Galungan", "Sekumpul", "Bebetin", "Sudaji", "Sawan", "Menyali", "Suwug", "Jagaraga", "Sinabun", "Kerobokan", "Sangsit", "Bungkulan", "Giri Emas"], "Kubutambahan": ["Tambakan", "Pakisan", "Bontihing", "Tajun", "Tunjung", "Depeha", "Bulian", "Tamblang", "Bila", "Bengkala", "Kubutambahan", "Bukti", "Mengening"], "Tejakula": ["Sembiran", "Pacung", "Julah", "Bondalem", "Madenan", "Tejakula", "Les", "Penuktukan", "Sambirenteng", "Tembok"] }
};

window.initBaliDropdowns = function () {
    let regencySel = document.getElementById('regMemRegency'); if (!regencySel) return;
    regencySel.innerHTML = '<option value="">Select Regency...</option>';
    Object.keys(baliLocations).forEach(reg => { regencySel.innerHTML += `<option value="${reg}">${reg}</option>`; });
};

window.updateBaliDropdowns = function (level) {
    let reg = document.getElementById('regMemRegency').value;
    let distSel = document.getElementById('regMemDistrict');
    let villSel = document.getElementById('regMemVillage');

    if (level === 'regency') {
        distSel.innerHTML = '<option value="">Select District...</option>'; villSel.innerHTML = '<option value="">Select Village...</option>';
        villSel.disabled = true;
        if (reg && baliLocations[reg]) {
            distSel.disabled = false; Object.keys(baliLocations[reg]).forEach(d => { distSel.innerHTML += `<option value="${d}">${d}</option>`; });
        } else { distSel.disabled = true; }
    } else if (level === 'district') {
        let dist = distSel.value; villSel.innerHTML = '<option value="">Select Village...</option>';
        if (reg && dist && baliLocations[reg][dist]) {
            villSel.disabled = false; baliLocations[reg][dist].forEach(v => { villSel.innerHTML += `<option value="${v}">${v}</option>`; });
        } else { villSel.disabled = true; }
    }
};

setTimeout(window.initBaliDropdowns, 1000);

window.submitNewMember = function () {
    let name = document.getElementById('regMemName').value.trim();
    let phone = document.getElementById('regMemPhone').value.trim();
    let store = document.getElementById('regMemStore').value.trim();
    let regVia = document.getElementById('regMemVia').value;
    let bizType = document.getElementById('regMemType').value;
    let regency = document.getElementById('regMemRegency').value;
    let district = document.getElementById('regMemDistrict').value;
    let village = document.getElementById('regMemVillage').value;
    let bizLength = document.getElementById('regMemLength').value;

    if (!name || !phone || !store || !regency || !district || !village || !regVia || !bizType || !bizLength) {
        return alert("Registration Failed: Please complete ALL fields before saving.");
    }
    if (memberRegData.some(d => d.phone === phone)) {
        return alert("Registration Failed: This Mobile Number is already registered in the database!");
    }

    let payload = {
        date: new Date().getTime(), name, phone, store, regVia, bizType, regency, district, village, bizLength,
        status: "NOT SURVEYED", surveyorName: "", approveType: "", memberCode: ""
    };

    memberRegDBRef.push(payload).then(() => {
        if (typeof sysLog === 'function') sysLog("New Member Reg", `Submitted: ${store} (${name})`);
        closeModal('newMemberModal');
        document.querySelectorAll('#newMemberModal input').forEach(i => i.value = '');
        document.getElementById('regMemRegency').value = ''; updateBaliDropdowns('regency');
    });
};

window.renderMemberRegTable = function () {
    let tbody = document.getElementById('memTableBody');
    if (!tbody) return; // 🛡️ GHOST SHIELD: Stops HTML crash

    let searchInput = document.getElementById('memSearchInput');
    let filterStatus = document.getElementById('memFilterStatus');
    let filterBiz = document.getElementById('memFilterBiz');
    let filterLoc = document.getElementById('memFilterLoc');
    let sortDate = document.getElementById('memSortDate');

    let search = searchInput ? String(searchInput.value).toLowerCase() : "";
    let fStatus = filterStatus ? filterStatus.value : 'ALL';
    let fBiz = filterBiz ? filterBiz.value : 'ALL';
    let fLoc = filterLoc ? filterLoc.value : 'ALL';
    let sDate = sortDate ? sortDate.value : 'NEW';

    let filtered = memberRegData.filter(d => {
        let safeName = String(d.name || "").toLowerCase();
        let safeStore = String(d.store || "").toLowerCase();
        let safePhone = String(d.phone || "");
        let safeSurv = String(d.surveyorName || "").toLowerCase();

        let matchSearch = safeName.includes(search) || safeStore.includes(search) || safePhone.includes(search) || safeSurv.includes(search);
        let matchStatus = fStatus === 'ALL' || d.status === fStatus;
        let matchBiz = fBiz === 'ALL' || d.bizType === fBiz;
        let matchLoc = fLoc === 'ALL' || d.regency === fLoc;
        return matchSearch && matchStatus && matchBiz && matchLoc;
    });

    filtered.sort((a, b) => sDate === 'NEW' ? (b.date || 0) - (a.date || 0) : (a.date || 0) - (b.date || 0));

    let html = '';
    let isAdmin = (window.currentUserRole === 'Admin' || window.currentUserRole === 'Admin_MS' || window.currentUserRole === 'Admin_MR');

    filtered.forEach((d) => {
        let dateStr = new Date(d.date || 0).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

        let statusBadge = '';
        if (d.status === 'NOT SURVEYED') statusBadge = `<span style="background:var(--separator); color:var(--text-muted); padding:6px 12px; border-radius:8px; font-size:11px; font-weight:800; letter-spacing: 0.5px;">PENDING</span>`;
        else if (d.status === 'APPROVE') statusBadge = `<span style="background:rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.2); color:var(--accent-green); padding:6px 12px; border-radius:8px; font-size:11px; font-weight:800; letter-spacing: 0.5px;">APPROVED</span>`;
        else if (d.status === 'REJECTED') statusBadge = `<span style="background:rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2); color:var(--accent-red); padding:6px 12px; border-radius:8px; font-size:11px; font-weight:800; letter-spacing: 0.5px;">REJECTED</span>`;
        else statusBadge = `<span style="background:rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); color:var(--accent-orange); padding:6px 12px; border-radius:8px; font-size:11px; font-weight:800; letter-spacing: 0.5px;">NO RESP</span>`;

        let storeAvatar = d.regNumber;
        let bizColor = d.bizType === 'HOREKA' ? 'var(--accent-blue)' : 'var(--accent-orange)';
        let bizBg = d.bizType === 'HOREKA' ? 'rgba(37,99,235,0.1)' : 'rgba(245,158,11,0.1)';

        let safeStoreUI = String(d.store || "Unknown").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        let safeNameUI = String(d.name || "Unknown").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        
        let phoneStr = String(d.phone || "");
        let waPhone = phoneStr.startsWith('0') ? '62' + phoneStr.substring(1) : phoneStr;
        let phoneLink = `<a href="https://wa.me/${waPhone}" target="_blank" style="color:var(--accent-green); text-decoration:none; display:flex; align-items:center; gap:4px; font-weight: 800;"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>${phoneStr}</a>`;

        let notesUI = d.details ? `<div style="font-size: 12px; color: var(--text-muted); font-style: italic; background: rgba(0,0,0,0.2); padding: 8px 12px; border-radius: 8px; border: 1px solid var(--separator); margin-top: 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;" title="${d.details}">"Details Available"</div>` : '';
        let codesUI = '';
        if (d.surveyCode || d.memberCode) {
            codesUI = `<div style="display: flex; gap: 8px; margin-top: 8px;">`;
            if (d.surveyCode) codesUI += `<div style="font-family: monospace; font-size: 11px; font-weight: 800; background: rgba(16,185,129,0.1); color: var(--accent-green); border: 1px solid rgba(16,185,129,0.2); padding: 4px 8px; border-radius: 6px;">SC: ${d.surveyCode}</div>`;
            if (d.memberCode) codesUI += `<div style="font-family: monospace; font-size: 11px; font-weight: 800; background: rgba(139,92,246,0.1); color: #a855f7; border: 1px solid rgba(139,92,246,0.2); padding: 4px 8px; border-radius: 6px;">MC: ${d.memberCode}</div>`;
            codesUI += `</div>`;
        }

        let actionBtnHtml = '';
        if (d.status === 'NOT SURVEYED' || d.status === 'NO RESPONSE') {
            actionBtnHtml = `<button class="btn btn-primary" style="padding:10px 16px; font-size:12px; font-weight: 800;" onclick="openProcessMember('${d.id}')">Process</button>`;
        } else {
            if (isAdmin) {
                actionBtnHtml = `<button class="btn" style="background: var(--accent-orange); color: white; padding:10px 16px; font-size:12px; font-weight: 800;" onclick="openProcessMember('${d.id}')">Revise Status</button>`;
            } else {
                actionBtnHtml = `<button class="btn btn-gray" style="padding:10px 16px; font-size:12px; font-weight: 800; opacity: 0.5; pointer-events: none;">Locked</button>`;
            }
        }

        if (isAdmin) {
            actionBtnHtml += `<button class="btn btn-gray" style="padding:10px 16px; font-size:12px; font-weight: 800; margin-left: 8px;" onclick="editMemberSubmission('${d.id}')">Edit Data</button>`;
        }

        html += `
        <tr style="border-bottom: 1px solid var(--separator); transition: background 0.2s; cursor: pointer;" onmouseover="this.style.background='var(--card-bg)'" onmouseout="this.style.background='transparent'" onclick="if(window.innerWidth <= 768 && !event.target.closest('button') && !event.target.closest('a')) this.classList.toggle('expanded')">
            <td style="padding: 24px;">
                <div style="display: flex; align-items: flex-start; gap: 16px;">
                    <div style="width: 56px; height: 56px; border-radius: 14px; background: ${bizBg}; color: ${bizColor}; border: 1px solid ${bizColor}; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 900; flex-shrink: 0;">${storeAvatar}</div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; gap: 8px;">
                            <div style="font-size: 16px; font-weight: 800; color: var(--text-main); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${safeStoreUI}</div>
                            <div>${statusBadge}</div>
                        </div>
                        <div style="font-size: 12px; color: var(--text-muted); display: flex; align-items: center; gap: 8px; margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            <span style="font-weight: 700;">${safeNameUI}</span> • ${phoneLink}
                        </div>
                        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                            <span style="background: ${bizBg}; color: ${bizColor}; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; letter-spacing: 0.5px;">${d.bizType}</span>
                            <span style="font-size: 11px; font-weight: 600; color: var(--text-muted);"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none" style="vertical-align:-2px; margin-right:2px;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg> ${d.regency}, ${d.district}</span>
                        </div>
                    </div>
                </div>
            </td>
            <td style="padding: 24px;">
                <div class="loc-hover-box" style="padding: 8px 12px; border-radius: 8px; border: 1px dashed var(--separator); cursor: pointer; transition: 0.2s;" onclick="event.stopPropagation(); checkMapRedirect('${d.regency}', '${d.district}', '${d.village}')">
                    <div style="font-weight: 800; font-size: 13px; color: var(--accent-blue); margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg> View on Map
                    </div>
                    <div style="font-size: 12px; font-weight: 700; color: var(--text-main);">${d.regency}</div>
                    <div style="font-size: 11px; font-weight: 600; color: var(--text-muted);">${d.district}</div>
                </div>
            </td>
            <td style="padding: 24px; max-width: 320px;">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                    <div style="font-size: 12px; font-weight: 800; color: ${d.surveyorName ? 'var(--text-main)' : 'var(--accent-orange)'};">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none" style="vertical-align: -2px; margin-right: 4px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        ${d.surveyorName ? 'Adv: ' + d.surveyorName : 'Awaiting Advisor'}
                    </div>
                    <div style="width: 4px; height: 4px; border-radius: 50%; background: var(--separator);"></div>
                    <div style="font-size: 11px; font-weight: 700; color: var(--text-muted);">
                        <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none" style="vertical-align: -2px; margin-right: 2px;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        ${dateStr}
                    </div>
                </div>
                ${notesUI}
                ${codesUI}
            </td>
            <td style="padding: 24px;">
                <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); display: inline-flex; align-items: center; gap: 4px; background: rgba(0,0,0,0.2); padding: 4px 8px; border-radius: 6px;">
                    <svg viewBox="0 0 24 24" width="10" height="10" stroke="currentColor" stroke-width="2" fill="none"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg> Source: ${d.regVia}
                </div>
                <div style="font-size: 10px; font-weight: 700; color: var(--text-muted); display: inline-flex; align-items: center; gap: 4px; background: rgba(0,0,0,0.2); padding: 4px 8px; border-radius: 6px; margin-top: 8px;">
                    ⏳ Length: ${d.bizLength}
                </div>
            </td>
            <td style="padding: 24px; text-align: right;">
                <div style="display: flex; justify-content: flex-end; align-items: center;">
                    ${actionBtnHtml}
                </div>
            </td>
        </tr>`;
    });

    if (filtered.length === 0) { html = `<tr><td colspan="5" style="padding:40px; text-align:center; color:var(--text-muted); font-weight:600; font-size: 14px;">Database connected, but no matching registrations found.</td></tr>`; }
    tbody.innerHTML = html;

    if (typeof updateMemberDashStats === 'function') updateMemberDashStats();
};

window.updateMemberDashStats = function () {
    let total = memberRegData.length;
    let hor = memberRegData.filter(d => d.bizType === 'HOREKA').length;
    let ret = memberRegData.filter(d => d.bizType === 'RETAIL').length;
    let app = memberRegData.filter(d => d.status === 'APPROVE').length;
    let rej = memberRegData.filter(d => d.status === 'REJECTED').length;
    let pend = memberRegData.filter(d => d.status === 'NOT SURVEYED').length;
    let noresp = memberRegData.filter(d => d.status === 'NO RESPONSE').length;

    let elTot = document.getElementById('memTotalApps'); if (elTot) elTot.innerText = total;
    let elHor = document.getElementById('memTotalHoreca'); if (elHor) elHor.innerText = hor;
    let elRet = document.getElementById('memTotalRetail'); if (elRet) elRet.innerText = ret;
    let elApp = document.getElementById('memTotalApproved'); if (elApp) elApp.innerText = app;
    let elRej = document.getElementById('memTotalRejected'); if (elRej) elRej.innerText = rej;

    const buildBar = (lbl, val, color, maxChart) => {
        let pct = Math.max(2, (val / maxChart) * 100);
        return `<div style="margin-bottom: 8px;"><div style="display:flex; justify-content:space-between; font-size:11px; font-weight:700; margin-bottom:4px; color:var(--text-main);"><span>${lbl}</span><span>${val}</span></div><div style="height:6px; background:var(--bg-main); border-radius:4px; overflow:hidden;"><div style="height:100%; width:${pct}%; background:${color}; border-radius:4px;"></div></div></div>`;
    };

    let maxStatus = Math.max(total, 1);
    let chartHtml = buildBar('Not Surveyed', pend, 'var(--text-muted)', maxStatus) + buildBar('No Response', noresp, 'var(--accent-orange)', maxStatus) + buildBar('Approved', app, 'var(--accent-green)', maxStatus) + buildBar('Rejected', rej, 'var(--accent-red)', maxStatus);
    let chartEl = document.getElementById('memStatusChart'); if (chartEl) chartEl.innerHTML = chartHtml;

    let locMap = {}; memberRegData.forEach(d => { locMap[d.regency] = (locMap[d.regency] || 0) + 1; });
    let locArr = Object.keys(locMap).map(k => ({ loc: k, count: locMap[k] })).sort((a, b) => b.count - a.count).slice(0, 4);
    let maxLoc = Math.max(...locArr.map(l => l.count), 1);
    let locHtml = locArr.length > 0 ? locArr.map(l => buildBar(l.loc, l.count, 'var(--accent-blue)', maxLoc)).join('') : `<div style="font-size:12px; color:var(--text-muted);">No data.</div>`;
    let locEl = document.getElementById('memLocationChart'); if (locEl) locEl.innerHTML = locHtml;
};

window.openProcessMember = function (id) {
    let d = memberRegData.find(x => x.id === id); if (!d) return;

    let isAdmin = (window.currentUserRole === 'Admin' || window.currentUserRole === 'Admin_MS' || window.currentUserRole === 'Admin_MR' || window.tempAdminOverride);

    if (d.status === 'APPROVE' && !isAdmin) {
        window.targetAdminApp = 'processMember:' + id;
        if (typeof openModal === 'function') openModal('adminAuthModal');
        return;
    }

    document.getElementById('procMemId').value = d.id;

    if (isAdmin) {
        document.getElementById('procStoreName').innerHTML = `<input type="text" id="editMemStore" class="flat-input" value="${d.store}" style="width:100%; padding:10px; font-size:14px; font-weight:800; border-color:var(--separator); color:var(--text-main); background:var(--card-bg); border-radius:4px;">`;
        document.getElementById('procOwnerLoc').innerHTML = `
            <div style="display:flex; gap:8px; margin-top:8px;">
                <input type="text" id="editMemName" class="flat-input" value="${d.name}" style="flex:1; padding:8px; font-size:12px; border-color:var(--separator); color:var(--text-main); background:var(--card-bg); border-radius:4px;">
                <input type="text" id="editMemPhone" class="flat-input" value="${d.phone}" style="flex:1; padding:8px; font-size:12px; border-color:var(--separator); color:var(--text-main); background:var(--card-bg); border-radius:4px;">
            </div>
        `;
    } else {
        document.getElementById('procStoreName').innerText = d.store;
        document.getElementById('procOwnerLoc').innerText = `${d.name} • ${d.regency}, ${d.village}`;
    }

    let surveyNames = d.regVia === 'REGISTERED BY MS' ? SURVEYORS_MS : SURVEYORS_FORM;
    let surveyorHTML = '<option value="">-- Select Advisor --</option>';
    surveyNames.forEach(name => { surveyorHTML += `<option value="${name}">${name}</option>`; });

    let elSurveyor = document.getElementById('procSurveyor');
    if (elSurveyor) { elSurveyor.innerHTML = surveyorHTML; elSurveyor.value = d.surveyorName || ""; }

    document.getElementById('procStatus').value = d.status || "NOT SURVEYED";
    document.getElementById('procApproveType').value = d.approveType || "INPUT SURVEY CODE";
    document.getElementById('procMemberCode').value = d.memberCode || "";
    document.getElementById('procDetails').value = d.details || "";
    document.getElementById('procSurveyCode').value = d.surveyCode || "";

    toggleApproveOptions();
    if (typeof openModal === 'function') openModal('processMemberModal');

    window.tempAdminOverride = false;
};

window.toggleApproveOptions = function () {
    let status = document.getElementById('procStatus').value;
    let box = document.getElementById('approveOptionsBox');
    if (box) box.style.display = status === 'APPROVE' ? 'block' : 'none';
    toggleSurveyCodeInput();
};

window.toggleSurveyCodeInput = function () {
    let type = document.getElementById('procApproveType').value;
    let wrap = document.getElementById('surveyCodeWrap');
    if (wrap) { wrap.style.display = type === 'INPUT SURVEY CODE' ? 'block' : 'none'; }
};

window.submitProcessMember = function () {
    let id = document.getElementById('procMemId').value;
    let surveyorName = document.getElementById('procSurveyor').value.trim();
    let status = document.getElementById('procStatus').value;
    let details = document.getElementById('procDetails').value.trim();

    let approveType = status === 'APPROVE' ? document.getElementById('procApproveType').value : "";
    let memberCode = status === 'APPROVE' ? document.getElementById('procMemberCode').value.trim().toUpperCase() : "";
    let surveyCode = (status === 'APPROVE' && approveType === 'INPUT SURVEY CODE') ? document.getElementById('procSurveyCode').value.trim().toUpperCase() : "";

    if (status !== 'NOT SURVEYED' && !surveyorName) return alert("Please select the Advisor/Surveyor name before saving status.");

    if (status === 'APPROVE') {
        if (!confirm("Are you absolutely sure the data inputted is correct?\n\nOnce Approved, this record will be locked and requires an Administrator Passcode to Edit.")) {
            return;
        }
    }

    let updates = { status, surveyorName, approveType, memberCode, surveyCode, details };

    let isAdmin = (window.currentUserRole === 'Admin' || window.currentUserRole === 'Admin_MS' || window.currentUserRole === 'Admin_MR' || window.tempAdminOverride);

    if (isAdmin) {
        let nStore = document.getElementById('editMemStore');
        let nName = document.getElementById('editMemName');
        let nPhone = document.getElementById('editMemPhone');

        if (nStore && nStore.value.trim()) updates.store = nStore.value.trim();
        if (nName && nName.value.trim()) updates.name = nName.value.trim();
        if (nPhone && nPhone.value.trim()) updates.phone = nPhone.value.trim();
    }

    memberRegDBRef.child(id).update(updates).then(() => {
        if (typeof sysLog === 'function') sysLog("Member Reg Update", `Survey Status updated to ${status}`);
        if (typeof closeModal === 'function') closeModal('processMemberModal');
    });
};

window.exportMemberCSV = function () {
    if (memberRegData.length === 0) return alert("No data to export.");
    let csv = "Date,Full Name,Mobile Number,Store Name,Biz Type,Reg Via,Regency,District,Village,Length of Biz,Status,Surveyor,Approve Type,Survey Code,Member Code,Details\n";
    memberRegData.forEach(d => {
        let dateStr = new Date(d.date).toLocaleDateString('en-GB');
        let safeDetails = (d.details || '').replace(/[\n\r]+/g, ' ').replace(/"/g, '""');
        csv += `"${dateStr}","${d.name}","'${d.phone}","${d.store}","${d.bizType}","${d.regVia}","${d.regency}","${d.district}","${d.village}","${d.bizLength}","${d.status}","${d.surveyorName || ''}","${d.approveType || ''}","${d.surveyCode || ''}","${d.memberCode || ''}","${safeDetails}"\n`;
    });
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `Member_Registrations_${new Date().getTime()}.csv`;
    a.click();
};

/* =========================================
   SUPER ADMIN OVERRIDE ENGINE (MEMBER REG)
   ========================================= */
window.editMemberSubmission = function (id) {
    let d = memberRegData.find(x => x.id === id);
    if (!d) return;

    document.getElementById('regMemStore').value = d.store || '';
    document.getElementById('regMemName').value = d.name || '';
    document.getElementById('regMemPhone').value = d.phone || '';
    document.getElementById('regMemType').value = d.bizType || '';
    document.getElementById('regMemLength').value = d.bizLength || '';

    let regEl = document.getElementById('regMemRegency');
    if (regEl) {
        regEl.value = d.regency || '';
        if (typeof updateBaliDropdowns === 'function') updateBaliDropdowns('regency');
        setTimeout(() => {
            let distEl = document.getElementById('regMemDistrict');
            if (distEl) {
                distEl.value = d.district || '';
                if (typeof updateBaliDropdowns === 'function') updateBaliDropdowns('district');
            }
            setTimeout(() => {
                let vilEl = document.getElementById('regMemVillage');
                if (vilEl) vilEl.value = d.village || '';
            }, 100);
        }, 100);
    }

    window.currentEditingMemberId = id;
    let h3 = document.querySelector('#newMemberModal h3');
    if(h3) h3.innerText = "Edit Member Data";

    let submitBtn = document.querySelector('#newMemberModal .btn-primary');
    submitBtn.innerText = "Force Update Data";
    submitBtn.setAttribute('onclick', 'executeSuperAdminUpdate()');
    submitBtn.style.background = "var(--accent-orange)";

    let footer = submitBtn.parentElement;
    let existingDelBtn = document.getElementById('adminOverrideDeleteBtn');

    if (!existingDelBtn) {
        let delBtn = document.createElement('button');
        delBtn.id = 'adminOverrideDeleteBtn';
        delBtn.className = 'btn btn-red';
        delBtn.style.padding = '14px';
        delBtn.style.fontSize = '14px';
        delBtn.style.fontWeight = '700';
        delBtn.innerText = 'Delete Record';

        delBtn.onclick = function () {
            if (confirm("CRITICAL WARNING: Are you sure you want to permanently delete this registration data?")) {
                db.ref('ms_superapps/memberRegDB/' + window.currentEditingMemberId).remove().then(() => {
                    closeModal('newMemberModal');
                    resetMemberModalUI();
                    if (typeof sysLog === 'function') sysLog("Member Deleted", `Record wiped by Admin.`);
                });
            }
        };

        footer.insertBefore(delBtn, submitBtn);
        footer.style.justifyContent = 'space-between';
        footer.style.gap = '16px';
        submitBtn.style.width = 'auto';
        submitBtn.style.flex = '1';
        delBtn.style.flex = '1';
    }

    openModal('newMemberModal');
};

window.executeSuperAdminUpdate = function () {
    if (!window.currentEditingMemberId) return;

    let updateData = {
        store: document.getElementById('regMemStore').value.trim(),
        name: document.getElementById('regMemName').value.trim(),
        phone: document.getElementById('regMemPhone').value.trim(),
        bizType: document.getElementById('regMemType').value,
        bizLength: document.getElementById('regMemLength').value,
        regency: document.getElementById('regMemRegency').value,
        district: document.getElementById('regMemDistrict').value,
        village: document.getElementById('regMemVillage').value
    };

    if (!updateData.store || !updateData.name) return alert("Store and Owner Name cannot be blank.");

    db.ref('ms_superapps/memberRegDB/' + window.currentEditingMemberId).update(updateData).then(() => {
        closeModal('newMemberModal');
        resetMemberModalUI();
        if (typeof sysLog === 'function') sysLog("Admin Override", `Modified raw data for store: ${updateData.store}`);
    });
};

window.resetMemberModalUI = function () {
    window.currentEditingMemberId = null;
    let h3 = document.querySelector('#newMemberModal h3');
    if(h3) h3.innerText = "New Submission";

    let submitBtn = document.querySelector('#newMemberModal .btn-primary');
    if (submitBtn) {
        submitBtn.innerText = "Submit Application";
        submitBtn.style.background = "";
        submitBtn.setAttribute('onclick', 'submitNewMember()');
        submitBtn.style.width = '100%';
        submitBtn.style.flex = 'none';
    }

    let delBtn = document.getElementById('adminOverrideDeleteBtn');
    if (delBtn) delBtn.remove();

    let footer = submitBtn ? submitBtn.parentElement : null;
    if (footer) footer.style.justifyContent = 'flex-end';

    ['regMemStore', 'regMemName', 'regMemPhone', 'regMemType', 'regMemLength', 'regMemRegency', 'regMemDistrict', 'regMemVillage'].forEach(id => {
        let el = document.getElementById(id);
        if (el) el.value = '';
    });
};

setTimeout(() => {
    let newBtn = document.querySelector('button[onclick="openModal(\'newMemberModal\')"]');
    if (newBtn) {
        newBtn.onclick = function () {
            resetMemberModalUI();
            openModal('newMemberModal');
        };
    }
}, 500);
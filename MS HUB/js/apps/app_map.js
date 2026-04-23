/* =========================================
   GEOSPATIAL BI MAP DASHBOARD (V4 - SHARDING ENGINE)
   ========================================= */

const mapDBRef = typeof db !== 'undefined' ? db.ref('ms_superapps/mapDB') : null;
window.geoData = { regency: null, district: null, village: null };
let map = null;
let currentGeoLayer = null;

// 1. Initialize Map
function initMap() {
    if (map) return;
    map = L.map('baliMap', { zoomControl: false, attributionControl: false }).setView([-8.409518, 115.188919], 10);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
}

// 2. Fetch GeoJSON from DB (ENTERPRISE ASYNC LOAD)
window.bootMapDB = function() {
    if (window.mapDataLoaded) {
        updateGeoStatusUI();
        let overlay = document.getElementById('mapLoaderOverlay');
        if (overlay) overlay.style.display = 'none';
        return; // Prevent double-loading if they click the tab twice
    }
    console.log("🚀 Booting Map Database in background...");
    
    // YIELD TO UI: Wait 800ms so the tab slide animation finishes smoothly FIRST
    setTimeout(() => {
        if (mapDBRef) {
            let bar = document.getElementById('mapLoaderBar');
            let text = document.getElementById('mapLoaderText');
            if(bar) bar.style.width = '30%';
            if(text) text.innerText = 'Fetching Data from Firebase...';
            
            let p = 30;
            let pInterval = setInterval(() => {
                if(p < 85) p += 5;
                if(bar) bar.style.width = p + '%';
            }, 300);

            // CRITICAL: Use .once() instead of .on(). 
            // This closes the heavy websocket and saves massive amounts of RAM.
            mapDBRef.once('value').then(snap => {
                clearInterval(pInterval);
                if(bar) bar.style.width = '95%';
                if(text) text.innerText = 'Parsing GeoJSON...';
                
                setTimeout(() => {
                    let val = snap.val() || {};
                    
                    try { window.geoData.regency = val.regency ? (typeof val.regency === 'string' ? JSON.parse(val.regency) : val.regency) : null; } catch(e){}
                    try { window.geoData.district = val.district ? (typeof val.district === 'string' ? JSON.parse(val.district) : val.district) : null; } catch(e){}
                    
                    // SHARDING MERGER
                    try { 
                        if (val.village) {
                            if (typeof val.village === 'string') {
                                geoData.village = JSON.parse(val.village);
                            } else if (typeof val.village === 'object') {
                                let combinedFeatures = [];
                                for(let key in val.village) {
                                    let shard = typeof val.village[key] === 'string' ? JSON.parse(val.village[key]) : val.village[key];
                                    if (shard && shard.features) combinedFeatures.push(...shard.features);
                                }
                                window.geoData.village = { type: "FeatureCollection", features: combinedFeatures };
                            }
                        } else { window.geoData.village = null; }
                    } catch(e){ console.error("Error merging village shards:", e); }

                    window.mapDataLoaded = true; // Mark as loaded so it never fetches again
                    window.updateGeoStatusUI();
                    
                    if(bar) bar.style.width = '100%';
                    if(text) text.innerText = 'Complete!';
                    
                    setTimeout(() => {
                        let overlay = document.getElementById('mapLoaderOverlay');
                        if (overlay) {
                            overlay.style.opacity = '0';
                            setTimeout(() => overlay.style.display = 'none', 500);
                        }
                        if(document.getElementById('mapView').classList.contains('active')) renderMapLayer();
                    }, 400);

                }, 100);
            }).catch(e => {
                clearInterval(pInterval);
                if(text) text.innerText = 'Error loading map DB';
                if(bar) bar.style.backgroundColor = 'var(--accent-red)';
            });
        }
    }, 800); 
};

window.updateGeoStatusUI = function() {
    const updateStatus = (level, data) => {
        let statusEl = document.getElementById(`geoStatus${level.charAt(0).toUpperCase() + level.slice(1)}`);
        let previewEl = document.getElementById(`geoPreview${level.charAt(0).toUpperCase() + level.slice(1)}`);
        if (!statusEl || !previewEl) return;
        if (data && data.features) {
            statusEl.innerText = 'ONLINE';
            statusEl.style.color = 'var(--accent-green)';
            statusEl.style.background = 'rgba(16, 185, 129, 0.1)';
            previewEl.innerText = `${data.features.length} regions loaded.`;
        } else {
            statusEl.innerText = 'MISSING DB';
            statusEl.style.color = 'var(--accent-red)';
            statusEl.style.background = 'rgba(239, 68, 68, 0.1)';
            previewEl.innerText = 'Please upload GeoJSON.';
        }
    };
    
    updateStatus('regency', window.geoData.regency);
    updateStatus('district', window.geoData.district);
    updateStatus('village', window.geoData.village);
}


// 3. Multi-File Async Upload (Bypasses Limits via Sharding)
window.uploadGeoJSON = async function (event, level) {
    if (window.currentUserRole !== 'Admin' && window.currentUserRole !== 'Admin_MS' && window.currentUserRole !== 'Admin_MR') return alert("Admin only.");
    let files = event.target.files;
    if (!files || files.length === 0) return;

    let btn = event.target.nextElementSibling;
    let oldText = btn.innerHTML;
    btn.innerHTML = `Processing ${files.length} file(s)... ⏳`;
    btn.style.pointerEvents = "none";

    try {
        if (level === 'village' && files.length > 1) {
            // MULTI-FILE SHARD UPLOAD
            await mapDBRef.child(level).remove(); // Clear the old database node first

            for (let i = 0; i < files.length; i++) {
                btn.innerHTML = `Uploading Shard ${i + 1} of ${files.length}... ⏳`;
                let text = await files[i].text();

                // Compress on the fly
                let compStr = text.replace(/,\s*0(\.0+)?\s*\]/g, ']').replace(/(\.\d{5})\d+/g, '$1');
                let validJSON = JSON.parse(compStr);

                // Upload as an individual shard
                await mapDBRef.child(level).child('shard_' + i).set(JSON.stringify(validJSON));
            }
            alert(`Successfully compressed and merged ${files.length} Village datasets!`);

        } else {
            // SINGLE FILE UPLOAD
            await mapDBRef.child(level).remove(); // Clear old data explicitly
            let text = await files[0].text();
            let compStr = text.replace(/,\s*0(\.0+)?\s*\]/g, ']').replace(/(\.\d{5})\d+/g, '$1');
            let validJSON = JSON.parse(compStr);
            await mapDBRef.child(level).set(JSON.stringify(validJSON));
            alert(`${level.toUpperCase()} GeoJSON compressed and uploaded successfully!`);
        }

        if (typeof sysLog === 'function') sysLog("Map DB Sync", `Uploaded ${files.length} boundary file(s) for ${level}.`);
        
        // Force refresh data
        window.mapDataLoaded = false;
        bootMapDB();
        
    } catch (err) {
        console.error(err);
        alert("Upload failed. Please check your files and connection.");
    }

    btn.innerHTML = oldText;
    btn.style.pointerEvents = "auto";
    event.target.value = ""; // Reset the input so you can re-upload if needed
};

function getAreaStats(feature, level) {
    let stats = { total: 0, app: 0, rej: 0, no: 0, pend: 0 };
    if (!window.memberRegData || !feature || !feature.properties) return stats;

    let p = feature.properties;
    let queryName = getFeatureName(feature, level).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!queryName) return stats;

    let parentDistrict = (p.nm_kecamatan || p.WADMKC || p.NAME_3 || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    let parentRegency = (p.nm_dati2 || p.WADMKK || p.NAME_2 || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    window.memberRegData.forEach(d => {
        let matchName = "";
        let dReg = (d.regency || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        let dDist = (d.district || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        let dVill = (d.village || '').toLowerCase().replace(/[^a-z0-9]/g, '');

        if (level === 'regency') {
            matchName = dReg;
        } else if (level === 'district') {
            if (parentRegency && dReg !== parentRegency) return;
            matchName = dDist;
        } else if (level === 'village') {
            if (parentDistrict && dDist !== parentDistrict) return;
            matchName = dVill;
        }

        if (matchName && (matchName === queryName || matchName.includes(queryName) || queryName.includes(matchName))) {
            stats.total++;
            if (d.status === 'APPROVE') stats.app++;
            else if (d.status === 'REJECTED') stats.rej++;
            else if (d.status === 'NO RESPONSE') stats.no++;
            else stats.pend++;
        }
    });
    return stats;
}

// 5. Dynamic Heatmap Styling
function getHeatmapColor(total) {
    let isDark = document.body.classList.contains('dark');
    if (total === 0) return isDark ? '#374151' : '#f3f4f6'; // Subtle Grey
    if (total < 3) return isDark ? '#ef4444' : '#fca5a5';   // Subtle Red
    if (total < 10) return isDark ? '#f59e0b' : '#fde047';  // Subtle Yellow/Amber
    if (total < 25) return isDark ? '#10b981' : '#86efac';  // Subtle Light Green
    return isDark ? '#059669' : '#22c55e';                  // Subtle Vibrant Green
}

function getFeatureName(feature, level) {
    let p = feature.properties;
    if (level === 'regency') return p.nm_dati2 || p.WADMKK || p.NAME_2 || p.name || p.NAME || Object.values(p)[0];
    if (level === 'district') return p.nm_kecamatan || p.WADMKC || p.NAME_3 || p.name || p.NAME || Object.values(p)[0];
    if (level === 'village') return p.nm_kelurahan || p.WADMKD || p.NAME_4 || p.name || p.NAME || Object.values(p)[0];
    return '';
}

function styleFeature(feature) {
    let level = document.getElementById('mapLevelFilter').value;
    let stats = getAreaStats(feature, level);
    let isDark = document.body.classList.contains('dark');

    return {
        fillColor: getHeatmapColor(stats.total),
        weight: 1.5,
        opacity: 1,
        color: isDark ? '#334155' : '#cbd5e1',
        fillOpacity: stats.total === 0 ? 0.3 : 0.8
    };
}

// 6. Highlight Interaction
function onEachFeature(feature, layer) {
    layer.on({
        mouseover: function (e) {
            let l = e.target;
            l.setStyle({ weight: 3, color: '#3b82f6', fillOpacity: 1 });
            if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) { l.bringToFront(); }

            let level = document.getElementById('mapLevelFilter').value;
            let propName = getFeatureName(feature, level);
            let stats = getAreaStats(feature, level);

            let infoPanel = document.getElementById('mapInfoPanel');
            if (infoPanel) {
                infoPanel.style.display = 'flex';
                document.getElementById('mapHoverLevel').innerText = level.toUpperCase();
                document.getElementById('mapHoverName').innerText = propName || 'Unknown Area';
                document.getElementById('mapHoverTotal').innerText = stats.total;
                document.getElementById('mapHoverApp').innerText = stats.app;
                document.getElementById('mapHoverRej').innerText = stats.rej;
                document.getElementById('mapHoverNoResp').innerText = stats.no;
                document.getElementById('mapHoverPend').innerText = stats.pend;
            }
        },
        mouseout: function (e) {
            if (currentGeoLayer) currentGeoLayer.resetStyle(e.target);
            let infoPanel = document.getElementById('mapInfoPanel');
            if (infoPanel) infoPanel.style.display = 'none';
        },
        click: function (e) {
            map.fitBounds(e.target.getBounds(), { padding: [20, 20], maxZoom: 13 });
        }
    });
}

// 7. Render Layer
window.renderMapLayer = function () {
    initMap();
    let level = document.getElementById('mapLevelFilter').value;
    let dataToLoad = window.geoData[level];

    if (currentGeoLayer) map.removeLayer(currentGeoLayer);

    if (!dataToLoad) return;

    currentGeoLayer = L.geoJson(dataToLoad, {
        style: styleFeature,
        onEachFeature: onEachFeature
    }).addTo(map);

    map.flyToBounds(currentGeoLayer.getBounds(), { padding: [20, 20], duration: 1.0 });
    setTimeout(() => map.invalidateSize(), 300);
};

// 8. Table Redirect
window.checkMapRedirect = function (regency, district, village) {
    if (confirm(`View geographical telemetry for ${district}, ${regency}?`)) {
        openApp('mapView');
        document.getElementById('mapLevelFilter').value = 'district';
        setTimeout(() => { renderMapLayer(); }, 500);
    }
};

// 9. Dark Mode Redraw
document.addEventListener('change', (e) => {
    if (e.target.classList.contains('globalDarkToggle')) {
        setTimeout(() => { if (currentGeoLayer) renderMapLayer(); }, 300);
    }
});
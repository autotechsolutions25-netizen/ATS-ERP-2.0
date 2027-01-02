// =========================================================================
// 2. CORE APP LOGIC (AUTH, SIDEBAR & DYNAMIC MODULE ROUTER)
// =========================================================================

function toggleMobileSidebar() {
    document.getElementById('sidebar').classList.toggle('-translate-x-full');
    document.getElementById('sidebar-overlay').classList.toggle('hidden');
}

function handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;

    if (user === 'admin' && pass === 'admin123') {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app-interface').classList.remove('hidden');
        loadModule('DASH01');
    } else {
        alert('Invalid Credentials! Use admin / admin123');
    }
}

function logout() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app-interface').classList.add('hidden');
}

function executeTCode() {
    const tcode = document.getElementById('tcode-input').value.trim().toUpperCase();
    if (tcode) loadModule(tcode);
}

// Dynamic HTML Loader (Fetches from /views/{TCODE}.html)
async function loadModule(tcode, el = null) {
    currentTCode = tcode;
    const container = document.getElementById('module-container');
    const title = document.getElementById('module-title');
    const sub = document.getElementById('module-sub');

    // Close mobile sidebar after clicking a link
    document.getElementById('sidebar').classList.add('-translate-x-full');
    document.getElementById('sidebar-overlay').classList.add('hidden');

    // Highlight active nav item
    if (el) {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('nav-active'));
        el.classList.add('nav-active');
    }

    // Show loading spinner
    container.innerHTML = `
        <div class="text-center py-16">
            <i class="fas fa-circle-notch fa-spin text-3xl text-blue-600"></i>
            <p class="mt-2 text-xs text-slate-500">Loading ${tcode} & Syncing Cloud...</p>
        </div>
    `;
    title.innerText = `Transaction: ${tcode}`;
    sub.innerText = `Cloud Module: ${tcode}`;

    try {
        const response = await fetch(`views/${tcode}.html`);
        if (!response.ok) {
            container.innerHTML = `
                <div class="bg-rose-50 border border-rose-200 text-rose-700 p-5 rounded-xl font-bold">
                    T-Code '${tcode}' Not Found (File missing: views/${tcode}.html)
                </div>
            `;
            return;
        }

        const html = await response.text();
        if (currentTCode !== tcode) return; // Prevent race condition if user clicks fast

        container.innerHTML = html;

        // Run respective module initializer
        if (tcode === 'DASH01' && typeof initDASH01 === 'function') await initDASH01();
        if (tcode === 'CLI01' && typeof renderParties === 'function') await renderParties();
        if (tcode === 'DEAL01' && typeof initDEAL01 === 'function') await initDEAL01();
        if (tcode === 'QUO01' && typeof initQUO01 === 'function') await initQUO01();
        if (tcode === 'PAY01' && typeof initPAY01 === 'function') await initPAY01();
        if (tcode === 'LOG01' && typeof initLOG01 === 'function') await initLOG01();
        if (tcode === 'HIST01' && typeof initHIST01 === 'function') await initHIST01();
        if (tcode === 'INV01') initINV01();

    } catch (err) {
        container.innerHTML = `
            <div class="bg-rose-50 border border-rose-200 text-rose-700 p-5 rounded-xl text-xs">
                <b>Error loading module ${tcode}:</b> ${err.message}
            </div>
        `;
    }
}

// =========================================================================
// MODULE 1: DASH01 (MODERN EXECUTIVE DASHBOARD + SUPPORTING DOC UPLOAD)
// =========================================================================
const pendingDocsMap = {}; // Selected files ko Save hone se pehle hold karne ke liye

async function initDASH01() {
    const { data: deals, error: dErr } = await sb.from('deals').select('*').order('created_at', { ascending: false });
    const { data: payments } = await sb.from('payments').select('*');

    const kpiEl = document.getElementById('kpi-cards');
    const marginEl = document.getElementById('dash-margin-panel');
    const tbody = document.getElementById('dash-deals-body');
    if (!kpiEl || !tbody) return;

    if (dErr) {
        kpiEl.innerHTML = `<div class="col-span-4 bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-xs"><b>Database Error:</b> ${dErr.message} (Check API Key & SQL Grants)</div>`;
        return;
    }

    cachedDeals = deals || [];

    let totalInvest = 0, totalSales = 0, totalProfit = 0;
    cachedDeals.forEach(d => {
        totalInvest += Number(d.total_buy_cost || 0);
        totalSales += Number(d.sell_base_total || 0);
        totalProfit += Number(d.net_profit || 0);
    });
    const vendorPaid = (payments || []).filter(p => p.type === 'VENDOR_PAID').reduce((s, p) => s + Number(p.amount), 0);
    const clientRec = (payments || []).filter(p => p.type === 'CLIENT_RECEIVED').reduce((s, p) => s + Number(p.amount), 0);
    const marginPct = totalSales > 0 ? ((totalProfit / totalSales) * 100) : 0;
    const collectionPct = totalSales > 0 ? Math.min(100, (clientRec / totalSales) * 100) : 0;

    kpiEl.innerHTML = `
        <div class="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md transition relative overflow-hidden">
            <div class="flex justify-between items-start">
                <div>
                    <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Investment</div>
                    <div class="text-xl font-extrabold text-slate-900 mt-1.5 font-mono">${formatINR(totalInvest)}</div>
                </div>
                <div class="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                    <i class="fas fa-wallet"></i>
                </div>
            </div>
            <div class="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100">Paid Vendors: <b class="text-slate-700">${formatINR(vendorPaid)}</b></div>
        </div>

        <div class="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md transition relative overflow-hidden">
            <div class="flex justify-between items-start">
                <div>
                    <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Client Billing (Base)</div>
                    <div class="text-xl font-extrabold text-slate-900 mt-1.5 font-mono">${formatINR(totalSales)}</div>
                </div>
                <div class="w-10 h-10 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
                    <i class="fas fa-file-invoice-dollar"></i>
                </div>
            </div>
            <div class="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100">Received: <b class="text-purple-700">${formatINR(clientRec)}</b></div>
        </div>

        <div class="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-2xl shadow-md hover:shadow-lg transition">
            <div class="flex justify-between items-start">
                <div>
                    <div class="text-[11px] font-bold text-emerald-100 uppercase tracking-wider">Net Realized Profit</div>
                    <div class="text-xl font-extrabold mt-1.5 font-mono">${formatINR(totalProfit)}</div>
                </div>
                <div class="w-10 h-10 bg-white/20 text-white rounded-xl flex items-center justify-center">
                    <i class="fas fa-chart-line"></i>
                </div>
            </div>
            <div class="text-[11px] text-emerald-100 mt-3 pt-2 border-t border-white/20">Overall Margin: <b>${marginPct.toFixed(1)}%</b></div>
        </div>

        <div class="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md transition">
            <div class="flex justify-between items-start">
                <div>
                    <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Cloud Invoices</div>
                    <div class="text-2xl font-extrabold text-slate-900 mt-1.5 font-mono">${cachedDeals.length}</div>
                </div>
                <div class="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
                    <i class="fas fa-cloud"></i>
                </div>
            </div>
            <div class="text-[11px] text-emerald-600 font-bold mt-3 pt-2 border-t border-slate-100"><i class="fas fa-circle text-[7px] mr-1 animate-pulse"></i>Synced Live</div>
        </div>
    `;

    if (marginEl) {
        marginEl.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                    <div class="flex justify-between text-xs font-bold mb-1.5">
                        <span class="text-slate-600">Net Profit Margin</span>
                        <span class="text-emerald-700">${marginPct.toFixed(1)}%</span>
                    </div>
                    <div class="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                        <div class="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-500" style="width:${Math.max(0, Math.min(100, marginPct))}%"></div>
                    </div>
                </div>
                <div>
                    <div class="flex justify-between text-xs font-bold mb-1.5">
                        <span class="text-slate-600">Client Payment Recovery</span>
                        <span class="text-blue-700">${collectionPct.toFixed(1)}%</span>
                    </div>
                    <div class="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                        <div class="bg-gradient-to-r from-blue-500 to-sky-500 h-full rounded-full transition-all duration-500" style="width:${collectionPct}%"></div>
                    </div>
                </div>
            </div>
        `;
    }

    renderDashTableRows();
}

function renderDashTableRows() {
    const tbody = document.getElementById('dash-deals-body');
    if (!tbody) return;

    if (cachedDeals.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-400">No invoices found in cloud. Click <b>"New Invoice / Costing"</b>.</td></tr>`;
        return;
    }

    tbody.innerHTML = cachedDeals.map(d => {
        const hasDoc = !!d.supporting_doc_url;
        const pendingFile = pendingDocsMap[d.id];

        let actionHtml = '';
        if (hasDoc) {
            // File already saved: View, Re-upload, Delete options
            actionHtml = `
                <div class="inline-flex items-center gap-1.5">
                    <a href="${d.supporting_doc_url}" target="_blank" title="${d.supporting_doc_name || 'View Supporting Doc'}"
                        class="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm">
                        <i class="fas fa-eye mr-1"></i>View
                    </a>
                    <label title="Re-upload Document"
                        class="bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm cursor-pointer">
                        <i class="fas fa-rotate mr-1"></i>Re-upload
                        <input type="file" class="hidden" onchange="reuploadSupportingDoc(${d.id}, '${d.deal_code}', this)">
                    </label>
                    <button onclick="deleteSupportingDoc(${d.id}, '${d.supporting_doc_url}')" title="Delete Document"
                        class="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
        } else if (pendingFile) {
            // File selected, waiting to click Save
            actionHtml = `
                <div class="inline-flex items-center gap-1.5">
                    <span class="text-[10px] font-mono text-slate-600 max-w-[110px] truncate" title="${pendingFile.name}">${pendingFile.name}</span>
                    <button id="btn-save-doc-${d.id}" onclick="saveSupportingDoc(${d.id}, '${d.deal_code}')"
                        class="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm">
                        <i class="fas fa-save mr-1"></i>Save
                    </button>
                    <button onclick="cancelPendingDoc(${d.id})" title="Cancel"
                        class="bg-slate-200 hover:bg-slate-300 text-slate-700 px-2 py-1.5 rounded-lg text-[11px] font-bold transition">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        } else {
            // No file uploaded yet: Select option
            actionHtml = `
                <label class="inline-flex items-center bg-slate-900 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-sm cursor-pointer">
                    <i class="fas fa-paperclip mr-1.5"></i>Select Doc
                    <input type="file" class="hidden" onchange="handleDocSelect(${d.id}, this)">
                </label>
            `;
        }

        return `
            <tr class="hover:bg-blue-50/40 transition">
                <td class="p-3.5 font-bold text-blue-600 font-mono">
                    <button onclick="openDealDoc('${d.deal_code}', 'TAX INVOICE')" class="hover:underline">${d.deal_code}</button>
                    <br><span class="text-[11px] text-slate-400 font-sans font-normal">PO: ${d.client_po || 'N/A'}</span>
                </td>
                <td class="p-3.5 font-semibold text-slate-800">${d.client_name}</td>
                <td class="p-3.5">${d.vendor_name} <span class="px-2 py-0.5 text-[10px] rounded-full font-bold ${d.buy_gst_mode === 'WITH_GST' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${d.buy_gst_mode}</span></td>
                <td class="p-3.5 text-right font-mono text-slate-600">${formatINR(d.total_buy_cost)}</td>
                <td class="p-3.5 text-right font-mono text-slate-800">${formatINR(d.sell_base_total)}</td>
                <td class="p-3.5 text-right font-mono font-bold ${d.net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatINR(d.net_profit)}</td>
                <td class="p-3.5 text-center">${actionHtml}</td>
            </tr>
        `;
    }).join('');
}

function handleDocSelect(dealId, input) {
    const file = input.files && input.files[0];
    if (!file) return;
    pendingDocsMap[dealId] = file;
    renderDashTableRows();
}

function cancelPendingDoc(dealId) {
    delete pendingDocsMap[dealId];
    renderDashTableRows();
}

async function uploadToStorage(dealCode, file) {
    const safeCode = (dealCode || 'DOC').replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = file.name.split('.').pop();
    const path = `supporting_docs/${safeCode}_${Date.now()}.${ext}`;

    const { error: upErr } = await sb.storage.from('erp-proofs').upload(path, file, { upsert: true });
    if (upErr) throw upErr;

    const { data: pubData } = sb.storage.from('erp-proofs').getPublicUrl(path);
    return { url: pubData.publicUrl, name: file.name };
}

async function removeFromStorage(fileUrl) {
    if (!fileUrl) return;
    const marker = '/erp-proofs/';
    const idx = fileUrl.indexOf(marker);
    if (idx === -1) return;
    const storagePath = decodeURIComponent(fileUrl.substring(idx + marker.length));
    await sb.storage.from('erp-proofs').remove([storagePath]);
}

async function saveSupportingDoc(dealId, dealCode) {
    const file = pendingDocsMap[dealId];
    if (!file) return;

    const btn = document.getElementById(`btn-save-doc-${dealId}`);
    if (btn) { btn.innerText = 'Saving...'; btn.disabled = true; }

    try {
        const { url, name } = await uploadToStorage(dealCode, file);
        const { error: dbErr } = await sb.from('deals')
            .update({ supporting_doc_url: url, supporting_doc_name: name })
            .eq('id', dealId);

        if (dbErr) throw dbErr;

        delete pendingDocsMap[dealId];
        await initDASH01();
    } catch (err) {
        alert('Upload error: ' + err.message);
        if (btn) { btn.innerHTML = '<i class="fas fa-save mr-1"></i>Save'; btn.disabled = false; }
    }
}

async function reuploadSupportingDoc(dealId, dealCode, input) {
    const file = input.files && input.files[0];
    if (!file) return;

    const existing = cachedDeals.find(d => d.id === dealId);
    try {
        if (existing && existing.supporting_doc_url) {
            await removeFromStorage(existing.supporting_doc_url);
        }
        const { url, name } = await uploadToStorage(dealCode, file);
        const { error: dbErr } = await sb.from('deals')
            .update({ supporting_doc_url: url, supporting_doc_name: name })
            .eq('id', dealId);

        if (dbErr) throw dbErr;
        await initDASH01();
    } catch (err) {
        alert('Re-upload error: ' + err.message);
    }
}

async function deleteSupportingDoc(dealId, fileUrl) {
    if (!confirm('Kya aap is supporting document ko delete karna chahte hain?')) return;

    try {
        await removeFromStorage(fileUrl);
        const { error: dbErr } = await sb.from('deals')
            .update({ supporting_doc_url: null, supporting_doc_name: null })
            .eq('id', dealId);

        if (dbErr) throw dbErr;
        await initDASH01();
    } catch (err) {
        alert('Delete error: ' + err.message);
    }
}

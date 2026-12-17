// =========================================================================
// MODULE 7: HIST01 (CLICKABLE INVOICE NO. + EDIT & DELETE ONLY)
// =========================================================================
let allHistoryDeals = [];

async function initHIST01() {
    const tbody = document.getElementById('hist-table-body');
    if (!tbody) return;
    const { data, error } = await sb.from('deals').select('*').order('created_at', { ascending: false });
    if (error) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-rose-600 font-bold">Error: ${error.message}</td></tr>`;
        return;
    }
    allHistoryDeals = data || [];
    renderDealHistory();
}

function renderDealHistory() {
    const tbody = document.getElementById('hist-table-body');
    if (!tbody) return;
    const q = (document.getElementById('hist-search')?.value || '').toLowerCase();

    const filtered = allHistoryDeals.filter(d =>
        (d.deal_code || '').toLowerCase().includes(q) ||
        (d.client_name || '').toLowerCase().includes(q) ||
        (d.client_po || '').toLowerCase().includes(q) ||
        (d.vendor_name || '').toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">Koi invoice record nahi mila.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(d => {
        const dt = d.created_at ? new Date(d.created_at).toLocaleDateString('en-IN') : '-';
        return `
            <tr class="hover:bg-slate-50">
                <td class="p-3">
                    <button onclick="openDealDoc('${d.deal_code}', 'TAX INVOICE')" class="font-bold font-mono text-blue-600 hover:text-blue-800 hover:underline text-left">
                        ${d.deal_code}
                    </button>
                    <br><span class="text-[11px] text-slate-400 font-normal">${dt}</span>
                </td>
                <td class="p-3 font-medium">${d.client_name}<br><span class="text-[11px] text-slate-400">PO: ${d.client_po || 'N/A'}</span></td>
                <td class="p-3">${d.vendor_name || '-'}<br><span class="px-1.5 py-0.5 text-[10px] rounded font-bold ${d.buy_gst_mode === 'WITH_GST' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${d.buy_gst_mode || ''}</span></td>
                <td class="p-3 text-right font-mono">${formatINR(d.total_buy_cost)}</td>
                <td class="p-3 text-right font-mono">${formatINR(d.sell_base_total)}</td>
                <td class="p-3 text-right font-mono font-bold ${d.net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatINR(d.net_profit)}</td>
                <td class="p-3 text-center space-x-1.5">
                    <button onclick="editDeal('${d.id}')" class="bg-blue-100 hover:bg-blue-200 text-blue-700 px-2.5 py-1 rounded text-xs font-bold">
                        <i class="fas fa-edit mr-1"></i>Edit
                    </button>
                    <button onclick="deleteDeal('${d.id}')" class="bg-rose-100 hover:bg-rose-200 text-rose-600 px-2.5 py-1 rounded text-xs font-bold">
                        <i class="fas fa-trash mr-1"></i>Delete
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function editDeal(id) {
    localStorage.setItem('edit_deal_id', id);
    loadModule('DEAL01');
}

function openDealDoc(dealCode, docType) {
    localStorage.setItem('selected_deal_code', dealCode);
    localStorage.setItem('selected_doc_type', docType);
    loadModule('QUO01');
}

async function deleteDeal(id) {
    if (!confirm('Kya aap is invoice ko history se delete karna chahte hain?')) return;
    const { error } = await sb.from('deals').delete().eq('id', id);
    if (error) { alert('Delete failed: ' + error.message); return; }
    initHIST01();
}
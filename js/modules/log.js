// =========================================================================
// MODULE 6: LOG01 (SUPABASE)
// =========================================================================
async function initLOG01() {
    const dealSel = document.getElementById('log-deal');
    if (!dealSel) return;
    const { data: deals } = await sb.from('deals').select('deal_code, client_name').order('created_at', { ascending: false });
    dealSel.innerHTML = (deals || []).map(d => `<option value="${d.deal_code}">${d.deal_code} - ${d.client_name}</option>`).join('');
    renderLogs();
}

async function saveLogistics(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-save-log');
    btn.innerText = 'Saving...'; btn.disabled = true;

    const { error } = await sb.from('logistics').insert([{
        deal_code: document.getElementById('log-deal').value,
        buy_date: document.getElementById('log-buy-date').value || null,
        vendor_bill: document.getElementById('log-v-bill').value,
        sell_date: document.getElementById('log-sell-date').value || null,
        transporter: document.getElementById('log-transporter').value,
        docket_no: document.getElementById('log-docket').value,
        remarks: document.getElementById('log-remarks').value
    }]);

    btn.innerText = 'Save to Cloud'; btn.disabled = false;
    if (error) { alert('Logistics Save Error: ' + error.message); return; }
    e.target.reset();
    renderLogs();
}

async function renderLogs() {
    const listEl = document.getElementById('log-list');
    if (!listEl) return;
    const { data: list } = await sb.from('logistics').select('*').order('created_at', { ascending: false });
    listEl.innerHTML = (list || []).map(l => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-bold text-blue-600 font-mono">${l.deal_code}</td>
            <td class="p-3">${l.buy_date || '-'} <br><span class="text-slate-400">Bill: ${l.vendor_bill || '-'}</span></td>
            <td class="p-3 font-semibold text-emerald-700">${l.sell_date || '-'}</td>
            <td class="p-3 font-mono">${l.transporter || '-'} <br><span class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">${l.docket_no || '-'}</span></td>
            <td class="p-3 text-slate-600">${l.remarks || '-'}</td>
        </tr>
    `).join('') || `<tr><td colspan="5" class="p-6 text-center text-slate-400">No dispatch or docket entries yet.</td></tr>`;
}
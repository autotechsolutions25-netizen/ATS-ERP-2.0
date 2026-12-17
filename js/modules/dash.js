// =========================================================================
// MODULE 1: DASH01 (SUPABASE)
// =========================================================================
async function initDASH01() {
    const { data: deals, error: dErr } = await sb.from('deals').select('*').order('created_at', { ascending: false });
    const { data: payments } = await sb.from('payments').select('*');

    const kpiEl = document.getElementById('kpi-cards');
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
    let vendorPaid = (payments || []).filter(p => p.type === 'VENDOR_PAID').reduce((s, p) => s + Number(p.amount), 0);
    let clientRec = (payments || []).filter(p => p.type === 'CLIENT_RECEIVED').reduce((s, p) => s + Number(p.amount), 0);

    kpiEl.innerHTML = `
        <div class="bg-blue-50 border border-blue-200 p-4 rounded-xl">
            <div class="text-xs font-bold text-blue-600 uppercase">Total Investment</div>
            <div class="text-xl font-extrabold text-slate-800 mt-1">${formatINR(totalInvest)}</div>
            <div class="text-xs text-slate-500 mt-1">Paid Vendors: ${formatINR(vendorPaid)}</div>
        </div>
        <div class="bg-purple-50 border border-purple-200 p-4 rounded-xl">
            <div class="text-xs font-bold text-purple-600 uppercase">Client Billing (Base)</div>
            <div class="text-xl font-extrabold text-slate-800 mt-1">${formatINR(totalSales)}</div>
            <div class="text-xs text-slate-500 mt-1">Received: ${formatINR(clientRec)}</div>
        </div>
        <div class="bg-emerald-50 border border-emerald-200 p-4 rounded-xl">
            <div class="text-xs font-bold text-emerald-600 uppercase">Net Realized Profit</div>
            <div class="text-xl font-extrabold text-emerald-700 mt-1">${formatINR(totalProfit)}</div>
            <div class="text-xs text-emerald-600 mt-1">Margin: ${totalSales > 0 ? ((totalProfit / totalSales) * 100).toFixed(1) : 0}%</div>
        </div>
        <div class="bg-amber-50 border border-amber-200 p-4 rounded-xl">
            <div class="text-xs font-bold text-amber-600 uppercase">Cloud Invoices</div>
            <div class="text-xl font-extrabold text-slate-800 mt-1">${cachedDeals.length}</div>
            <div class="text-xs text-slate-500 mt-1">Synced Live</div>
        </div>
    `;

    if (cachedDeals.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">No invoices found in cloud. Click "New Invoice / Costing".</td></tr>`;
    } else {
        tbody.innerHTML = cachedDeals.map(d => `
            <tr class="hover:bg-slate-50">
                <td class="p-3 font-bold text-blue-600 font-mono">
                    <button onclick="openDealDoc('${d.deal_code}', 'TAX INVOICE')" class="hover:underline">${d.deal_code}</button>
                    <br><span class="text-xs text-slate-400 font-sans font-normal">PO: ${d.client_po || 'N/A'}</span>
                </td>
                <td class="p-3 font-medium">${d.client_name}</td>
                <td class="p-3">${d.vendor_name} <span class="px-2 py-0.5 text-[10px] rounded-full font-bold ${d.buy_gst_mode === 'WITH_GST' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${d.buy_gst_mode}</span></td>
                <td class="p-3 text-right font-mono">${formatINR(d.total_buy_cost)}</td>
                <td class="p-3 text-right font-mono">${formatINR(d.sell_base_total)}</td>
                <td class="p-3 text-right font-mono font-bold ${d.net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatINR(d.net_profit)}</td>
                <td class="p-3 text-center">
                    <button onclick="openDealDoc('${d.deal_code}', 'TAX INVOICE')" class="bg-slate-800 text-white px-2.5 py-1 rounded text-xs hover:bg-slate-700">Open Doc</button>
                </td>
            </tr>
        `).join('');
    }
}
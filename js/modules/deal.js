// =========================================================================
// MODULE 3: DEAL01 (AUTO INVOICE NO. + DATE + STATE CODE + HSN + UNIT + WORK DESC)
// =========================================================================
let activeDealCode = '';
let editingDealDbId = null;
let dealItemsState = [];
let dealVendorsList = [];

const UNIT_OPTIONS = ["No's", "Mtr", "Ltr", "Set", "Lum", "Pcs", "Kg", "Box", "Job", "Pair"];

async function getNextInvoiceNo() {
    const { data } = await sb.from('deals').select('deal_code');
    let maxNum = 106;
    if (data && data.length > 0) {
        data.forEach(row => {
            const code = row.deal_code || '';
            const match = code.match(/ATS\/2026-27\/(\d+)/i);
            if (match) {
                const n = parseInt(match[1], 10);
                if (n > maxNum) maxNum = n;
            }
        });
    }
    return `ATS/2026-27/${maxNum + 1}`;
}

async function initDEAL01() {
    const badge = document.getElementById('deal-code-badge');
    if (!badge) return;

    const { data: parties } = await sb.from('parties').select('*').order('name', { ascending: true });
    const allParties = parties || [];
    const clients = allParties.filter(p => p.type === 'CLIENT');
    dealVendorsList = allParties.filter(p => p.type === 'VENDOR');

    const clientSel = document.getElementById('d-client');
    if (clientSel) {
        clientSel.innerHTML =
            clients.map(c => `<option value="${c.name}">${c.name}</option>`).join('') ||
            `<option value="IOCL">IOCL (Add in CLI01)</option>`;
    }

    const invDateEl = document.getElementById('d-inv-date');
    const stateCodeEl = document.getElementById('d-state-code');
    const todayStr = new Date().toISOString().split('T')[0];

    const editId = localStorage.getItem('edit_deal_id');
    if (editId) {
        localStorage.removeItem('edit_deal_id');
        const { data: existing } = await sb.from('deals').select('*').eq('id', editId).single();
        if (existing) {
            editingDealDbId = existing.id;
            activeDealCode = existing.deal_code;
            badge.innerText = activeDealCode + ' (Editing)';
            if (clientSel) clientSel.value = existing.client_name;
            document.getElementById('d-po').value = existing.client_po || '';
            if (invDateEl) invDateEl.value = existing.invoice_date || todayStr;
            if (stateCodeEl) stateCodeEl.value = existing.state_code || '';
            const wdEl = document.getElementById('d-work-desc');
            if (wdEl) wdEl.value = existing.work_desc || '';
            document.getElementById('d-buy-mode').value = existing.buy_gst_mode || 'WITH_GST';
            document.getElementById('d-extra-cost').value = existing.extra_cost || 0;
            dealItemsState = (existing.items || []).map(it => ({
                desc: it.desc || '',
                hsn: it.hsn || '',
                unit: it.unit || "No's",
                buyRate: Number(it.buyRate || 0),
                gstPct: Number(it.gstPct || 18),
                vendorName: it.vendorName || (dealVendorsList[0] ? dealVendorsList[0].name : 'Local Vendor'),
                qty: Number(it.qty || 1),
                marginPct: it.buyRate > 0 ? Number((((it.sellRate - it.buyRate) / it.buyRate) * 100).toFixed(2)) : 0,
                sellRate: Number(it.sellRate || 0)
            }));
            renderInvestTab();
            renderDealTab();
            syncDealSummary();
            switchDealTab('invest');
            return;
        }
    }

    editingDealDbId = null;
    activeDealCode = await getNextInvoiceNo();
    badge.innerText = activeDealCode;
    if (invDateEl) invDateEl.value = todayStr;
    if (stateCodeEl) stateCodeEl.value = '';
    const wdEl = document.getElementById('d-work-desc');
    if (wdEl) wdEl.value = '';

    dealItemsState = [{
        desc: '',
        hsn: '',
        unit: "No's",
        buyRate: 1000,
        gstPct: 18,
        vendorName: dealVendorsList[0] ? dealVendorsList[0].name : 'Local Vendor',
        qty: 1,
        marginPct: 20,
        sellRate: 1200
    }];

    renderInvestTab();
    renderDealTab();
    syncDealSummary();
    switchDealTab('invest');
}

function switchDealTab(tab) {
    ['invest', 'deal', 'summary'].forEach(t => {
        const panel = document.getElementById(`deal-tab-${t}`);
        const btn = document.getElementById(`tab-btn-${t}`);
        if (!panel || !btn) return;
        if (t === tab) {
            panel.classList.remove('hidden');
            btn.className = 'deal-tab-btn px-4 py-2.5 text-xs md:text-sm font-bold rounded-t-lg border-b-2 border-blue-600 text-blue-700 bg-blue-50 whitespace-nowrap';
        } else {
            panel.classList.add('hidden');
            btn.className = 'deal-tab-btn px-4 py-2.5 text-xs md:text-sm font-bold rounded-t-lg border-b-2 border-transparent text-slate-500 hover:text-slate-800 whitespace-nowrap';
        }
    });
    if (tab === 'deal') renderDealTab();
    if (tab === 'summary') syncDealSummary();
}

function addDealItem() {
    dealItemsState.push({
        desc: '',
        hsn: '',
        unit: "No's",
        buyRate: 0,
        gstPct: 18,
        vendorName: dealVendorsList[0] ? dealVendorsList[0].name : 'Local Vendor',
        qty: 1,
        marginPct: 15,
        sellRate: 0
    });
    renderInvestTab();
    renderDealTab();
    syncDealSummary();
}

function removeDealItem(idx) {
    if (dealItemsState.length === 1) return;
    dealItemsState.splice(idx, 1);
    renderInvestTab();
    renderDealTab();
    syncDealSummary();
}

function updateInvestItem(idx, field, val) {
    const it = dealItemsState[idx];
    if (!it) return;
    if (field === 'desc') it.desc = val;
    if (field === 'hsn') it.hsn = val;
    if (field === 'unit') it.unit = val;
    if (field === 'buyRate') {
        it.buyRate = Number(val || 0);
        it.sellRate = Number((it.buyRate * (1 + it.marginPct / 100)).toFixed(2));
    }
    if (field === 'gstPct') it.gstPct = Number(val || 0);
    syncDealSummary();
}

function updateDealItem(idx, field, val) {
    const it = dealItemsState[idx];
    if (!it) return;
    if (field === 'vendorName') it.vendorName = val;
    if (field === 'qty') it.qty = Number(val || 0);
    if (field === 'marginPct') {
        it.marginPct = Number(val || 0);
        it.sellRate = Number((it.buyRate * (1 + it.marginPct / 100)).toFixed(2));
        const sellEl = document.getElementById(`deal-sell-${idx}`);
        if (sellEl) sellEl.value = it.sellRate;
    }
    if (field === 'sellRate') {
        it.sellRate = Number(val || 0);
        it.marginPct = it.buyRate > 0 ? Number((((it.sellRate - it.buyRate) / it.buyRate) * 100).toFixed(2)) : 0;
        const marginEl = document.getElementById(`deal-margin-${idx}`);
        if (marginEl) marginEl.value = it.marginPct;
    }

    const unitProfit = it.sellRate - it.buyRate;
    const totalProfit = unitProfit * it.qty;
    const uEl = document.getElementById(`deal-up-${idx}`);
    const tEl = document.getElementById(`deal-tp-${idx}`);
    if (uEl) {
        uEl.innerText = formatINR(unitProfit);
        uEl.className = `p-2.5 text-right font-mono font-bold ${unitProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`;
    }
    if (tEl) {
        tEl.innerText = formatINR(totalProfit);
        tEl.className = `p-2.5 text-right font-mono font-bold ${totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`;
    }
    syncDealSummary();
}

function renderInvestTab() {
    const tbody = document.getElementById('invest-items-body');
    if (!tbody) return;
    tbody.innerHTML = dealItemsState.map((it, idx) => `
        <tr class="hover:bg-slate-50">
            <td class="p-2 text-center font-bold text-slate-400">${idx + 1}</td>
            <td class="p-2">
                <input type="text" value="${(it.desc || '').replace(/"/g, '&quot;')}" oninput="updateInvestItem(${idx}, 'desc', this.value)" placeholder="e.g. Industrial Valve 2-inch" class="w-full p-2 border rounded-lg">
            </td>
            <td class="p-2">
                <input type="text" value="${(it.hsn || '').replace(/"/g, '&quot;')}" oninput="updateInvestItem(${idx}, 'hsn', this.value)" placeholder="e.g. 8481" class="w-full p-2 border rounded-lg text-center font-mono">
            </td>
            <td class="p-2">
                <select onchange="updateInvestItem(${idx}, 'unit', this.value)" class="w-full p-2 border rounded-lg bg-white text-center font-semibold">
                    ${UNIT_OPTIONS.map(u => `<option value="${u}" ${(it.unit || "No's") === u ? 'selected' : ''}>${u}</option>`).join('')}
                </select>
            </td>
            <td class="p-2">
                <input type="number" step="0.01" value="${it.buyRate}" oninput="updateInvestItem(${idx}, 'buyRate', this.value)" class="w-full p-2 border rounded-lg text-right font-mono font-bold">
            </td>
            <td class="p-2">
                <select onchange="updateInvestItem(${idx}, 'gstPct', this.value)" class="w-full p-2 border rounded-lg bg-white">
                    ${[0, 5, 12, 18, 28].map(g => `<option value="${g}" ${Number(it.gstPct) === g ? 'selected' : ''}>${g}%</option>`).join('')}
                </select>
            </td>
            <td class="p-2 text-center">
                <button type="button" onclick="removeDealItem(${idx})" class="text-rose-500 hover:text-rose-700 p-1"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderDealTab() {
    const tbody = document.getElementById('deal-selling-body');
    if (!tbody) return;

    const vendorOptions = (selected) => {
        if (dealVendorsList.length === 0) {
            return `<option value="Local Vendor">No Vendor in CLI01</option>`;
        }
        return dealVendorsList.map(v =>
            `<option value="${v.name}" ${v.name === selected ? 'selected' : ''}>${v.name}</option>`
        ).join('');
    };

    tbody.innerHTML = dealItemsState.map((it, idx) => {
        const unitProfit = it.sellRate - it.buyRate;
        const totalProfit = unitProfit * it.qty;
        return `
            <tr class="hover:bg-emerald-50/40">
                <td class="p-2.5 font-semibold text-slate-800">${it.desc || `<span class="text-slate-400 italic">Item ${idx + 1} (Add name in Investment)</span>`}</td>
                <td class="p-2.5 text-right font-mono text-slate-600">${formatINR(it.buyRate)}</td>
                <td class="p-2">
                    <select onchange="updateDealItem(${idx}, 'vendorName', this.value)" class="w-full p-1.5 border rounded-lg bg-white text-xs font-medium">
                        ${vendorOptions(it.vendorName)}
                    </select>
                </td>
                <td class="p-2">
                    <input type="number" min="1" value="${it.qty}" oninput="updateDealItem(${idx}, 'qty', this.value)" class="w-full p-1.5 border rounded-lg text-right font-mono">
                </td>
                <td class="p-2">
                    <input type="number" step="0.01" id="deal-margin-${idx}" value="${it.marginPct}" oninput="updateDealItem(${idx}, 'marginPct', this.value)" class="w-full p-1.5 border border-emerald-300 rounded-lg text-right font-bold bg-emerald-50">
                </td>
                <td class="p-2">
                    <input type="number" step="0.01" id="deal-sell-${idx}" value="${it.sellRate}" oninput="updateDealItem(${idx}, 'sellRate', this.value)" class="w-full p-1.5 border border-emerald-300 rounded-lg text-right font-bold bg-emerald-50">
                </td>
                <td id="deal-up-${idx}" class="p-2.5 text-right font-mono font-bold ${unitProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${formatINR(unitProfit)}</td>
                <td id="deal-tp-${idx}" class="p-2.5 text-right font-mono font-bold ${totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${formatINR(totalProfit)}</td>
            </tr>
        `;
    }).join('');
}

function syncDealSummary() {
    const buyModeEl = document.getElementById('d-buy-mode');
    if (!buyModeEl) return;

    const buyMode = buyModeEl.value;
    const extraCost = Number(document.getElementById('d-extra-cost').value || 0);
    const clientName = document.getElementById('d-client').value || 'Client';
    const clientPo = document.getElementById('d-po').value || '';
    const invoiceDate = document.getElementById('d-inv-date')?.value || new Date().toISOString().split('T')[0];
    const stateCode = (document.getElementById('d-state-code')?.value || '').trim();
    const workDesc = (document.getElementById('d-work-desc')?.value || '').trim();

    let totalVendorCash = 0, totalItc = 0, totalEffectiveBuy = 0, totalSellBase = 0, totalSellGst = 0;
    const uniqueVendors = [...new Set(dealItemsState.map(i => i.vendorName).filter(Boolean))];

    const sumRows = dealItemsState.map((it, idx) => {
        const rowBuyBase = it.qty * it.buyRate;
        const rowBuyGst = buyMode === 'WITH_GST' ? (rowBuyBase * it.gstPct / 100) : 0;
        const rowSellBase = it.qty * it.sellRate;
        const rowSellGst = rowSellBase * it.gstPct / 100;
        const unitProfit = it.sellRate - it.buyRate;
        const rowProfit = unitProfit * it.qty;

        totalVendorCash += (rowBuyBase + rowBuyGst);
        totalItc += rowBuyGst;
        totalEffectiveBuy += rowBuyBase;
        totalSellBase += rowSellBase;
        totalSellGst += rowSellGst;

        return `
            <tr class="hover:bg-slate-50">
                <td class="p-3 font-bold text-slate-400">${idx + 1}</td>
                <td class="p-3 font-semibold text-slate-800">${it.desc || 'Material Item'}</td>
                <td class="p-3"><span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold">${it.vendorName || '-'}</span></td>
                <td class="p-3 text-center font-mono font-bold">${it.qty} ${it.unit || "No's"}</td>
                <td class="p-3 text-right font-mono">${formatINR(it.buyRate)}</td>
                <td class="p-3 text-right font-mono font-semibold">${formatINR(it.sellRate)}</td>
                <td class="p-3 text-right font-mono font-bold ${unitProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${formatINR(unitProfit)}</td>
                <td class="p-3 text-right font-mono font-bold ${rowProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${formatINR(rowProfit)}</td>
                <td class="p-3 text-right font-mono">${it.gstPct}%</td>
            </tr>
        `;
    }).join('');

    totalEffectiveBuy += extraCost;
    totalVendorCash += extraCost;
    const netProfit = totalSellBase - totalEffectiveBuy;

    document.getElementById('sum-vendor-cash').innerText = formatINR(totalVendorCash);
    document.getElementById('sum-itc-note').innerText = buyMode === 'WITH_GST' ? `Includes ${formatINR(totalItc)} GST ITC` : `No GST Paid (0 ITC)`;
    document.getElementById('sum-effective-cost').innerText = formatINR(totalEffectiveBuy);
    document.getElementById('sum-freight-note').innerText = `Base Cost + ${formatINR(extraCost)} Freight`;
    document.getElementById('sum-client-gross').innerText = formatINR(totalSellBase + totalSellGst);
    document.getElementById('sum-client-base').innerText = `Base: ${formatINR(totalSellBase)} + GST: ${formatINR(totalSellGst)}`;
    document.getElementById('sum-net-profit').innerText = formatINR(netProfit);
    document.getElementById('sum-profit-pct').innerText = `Net Margin: ${totalSellBase > 0 ? ((netProfit / totalSellBase) * 100).toFixed(1) : 0}%`;
    document.getElementById('sum-header-client').innerText = `${clientName} ${clientPo ? '| PO: ' + clientPo : ''} | Date: ${invoiceDate}`;
    document.getElementById('summary-items-body').innerHTML = sumRows;

    window.currentDealSnapshot = {
        deal_code: activeDealCode,
        client_name: clientName,
        client_po: clientPo,
        invoice_date: invoiceDate,
        state_code: stateCode,
        work_desc: workDesc,
        vendor_name: uniqueVendors.length === 1 ? uniqueVendors[0] : (uniqueVendors.length > 1 ? 'Multiple Vendors' : 'N/A'),
        buy_gst_mode: buyMode,
        extra_cost: extraCost,
        vendor_cash_outflow: totalVendorCash,
        total_buy_cost: totalEffectiveBuy,
        sell_base_total: totalSellBase,
        sell_gst_total: totalSellGst,
        sell_gross_total: totalSellBase + totalSellGst,
        net_profit: netProfit,
        items: dealItemsState.map(it => ({
            desc: it.desc || 'Material Item',
            hsn: (it.hsn || '').trim(),
            unit: it.unit || "No's",
            qty: it.qty,
            buyRate: it.buyRate,
            gstPct: it.gstPct,
            sellRate: it.sellRate,
            vendorName: it.vendorName,
            unitProfit: Number((it.sellRate - it.buyRate).toFixed(2)),
            totalProfit: Number(((it.sellRate - it.buyRate) * it.qty).toFixed(2))
        }))
    };
}

async function saveDeal(mode = 'ONLY') {
    syncDealSummary();
    const btns = ['btn-save-only', 'btn-save-pi', 'btn-save-inv'].map(id => document.getElementById(id)).filter(Boolean);
    btns.forEach(b => b.disabled = true);

    let err = null;
    if (editingDealDbId) {
        const { error } = await sb.from('deals').update(window.currentDealSnapshot).eq('id', editingDealDbId);
        err = error;
    } else {
        const { error } = await sb.from('deals').insert([window.currentDealSnapshot]);
        err = error;
    }

    btns.forEach(b => b.disabled = false);

    if (err) {
        alert('Error saving invoice: ' + err.message);
        return;
    }

    const savedCode = window.currentDealSnapshot.deal_code;
    localStorage.setItem('selected_deal_code', savedCode);
    editingDealDbId = null;

    if (mode === 'ONLY') {
        alert(`Invoice ${savedCode} successfully save ho gaya hai!`);
        loadModule('HIST01');
    } else {
        localStorage.setItem('selected_doc_type', mode);
        loadModule('QUO01');
    }
}

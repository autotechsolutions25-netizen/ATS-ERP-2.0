// =========================================================================
// MODULE 4: QUO01 (SUPABASE CLOUD + SEPARATE PRINT & SAVE PDF)
// =========================================================================
async function initQUO01() {
    const sel = document.getElementById('q-deal-select');
    const docEl = document.getElementById('printable-doc');
    if (!sel || !docEl) return;

    const { data: deals, error: dErr } = await sb.from('deals').select('*').order('created_at', { ascending: false });
    const { data: parties } = await sb.from('parties').select('*');

    if (dErr) {
        docEl.innerHTML = `<div class="text-center py-12 text-rose-600 font-bold">Error loading invoices: ${dErr.message}</div>`;
        return;
    }

    cachedDeals = deals || [];
    cachedParties = parties || [];

    if (cachedDeals.length === 0) {
        docEl.innerHTML = `<div class="text-center py-12 text-slate-400">Pehle <b>DEAL01</b> mein jakar ek Invoice / Deal banayein.</div>`;
        return;
    }

    const savedCode = localStorage.getItem('selected_deal_code');
    sel.innerHTML = cachedDeals.map(d =>
        `<option value="${d.deal_code}" ${d.deal_code === savedCode ? 'selected' : ''}>${d.deal_code} - ${d.client_name} (${d.client_po || 'No PO'})</option>`
    ).join('');

    const autoDocType = localStorage.getItem('selected_doc_type');
    if (autoDocType && document.getElementById('q-doc-type')) {
        document.getElementById('q-doc-type').value = autoDocType;
        localStorage.removeItem('selected_doc_type');
    }

    syncDocNoAndRender();
}

function syncDocNoAndRender() {
    const sel = document.getElementById('q-deal-select');
    const docNoEl = document.getElementById('q-doc-no');
    if (sel && docNoEl && sel.value) {
        docNoEl.value = sel.value;
    }
    renderDocument();
}

function renderDocument() {
    const sel = document.getElementById('q-deal-select');
    const docEl = document.getElementById('printable-doc');
    if (!sel || !docEl || cachedDeals.length === 0) return;

    const deal = cachedDeals.find(d => d.deal_code === sel.value) || cachedDeals[0];
    const docType = document.getElementById('q-doc-type')?.value || 'TAX INVOICE';
    const docNo = document.getElementById('q-doc-no')?.value || deal.deal_code;
    const clientObj = cachedParties.find(p => p.name === deal.client_name) || { addr: 'Client Site Address', gst: 'N/A' };

    let rowsHtml = '', subTotal = 0, gstTotal = 0;
    (deal.items || []).forEach((it, i) => {
        const qty = Number(it.qty || 0);
        const rate = Number(it.sellRate || 0);
        const gstPct = Number(it.gstPct || 0);
        const amt = qty * rate;
        const gst = amt * gstPct / 100;
        subTotal += amt;
        gstTotal += gst;
        rowsHtml += `
            <tr class="border-b">
                <td class="p-2.5 text-center">${i + 1}</td>
                <td class="p-2.5 font-medium">${it.desc || 'Material Item'}</td>
                <td class="p-2.5 text-center">${qty}</td>
                <td class="p-2.5 text-right font-mono">${rate.toFixed(2)}</td>
                <td class="p-2.5 text-center">${gstPct}%</td>
                <td class="p-2.5 text-right font-mono font-bold">${(amt + gst).toFixed(2)}</td>
            </tr>
        `;
    });

    docEl.innerHTML = `
        <div class="flex justify-between items-start border-b-2 border-slate-800 pb-4">
            <div>
                <h1 class="text-2xl font-extrabold text-slate-900">AUTOTECH SOLUTION</h1>
                <p class="text-xs text-slate-600 mt-1">Industrial Automation & Material Suppliers</p>
                <p class="text-xs text-slate-600">GSTIN: 06AAACA1234F1Z5 | Email: sales@autotechsolution.in</p>
            </div>
            <div class="text-right">
                <span class="bg-slate-900 text-white px-4 py-1.5 text-sm font-extrabold tracking-wider uppercase rounded">${docType}</span>
                <p class="text-xs font-mono font-bold mt-2">Doc No: ${docNo}</p>
                <p class="text-xs text-slate-600">Date: ${new Date().toLocaleDateString('en-IN')}</p>
                <p class="text-xs text-slate-600">Ref PO: ${deal.client_po || 'As per discussion'}</p>
            </div>
        </div>

        <div class="my-5 bg-slate-50 p-4 rounded border">
            <div class="text-xs font-bold text-slate-500 uppercase">To (Billed & Shipped To):</div>
            <div class="font-bold text-base mt-1">${deal.client_name}</div>
            <div class="text-xs text-slate-600">${clientObj.addr || ''}</div>
            <div class="text-xs font-mono mt-1">GSTIN: ${clientObj.gst || 'N/A'}</div>
        </div>

        <table class="w-full text-xs border border-slate-300">
            <thead class="bg-slate-800 text-white">
                <tr>
                    <th class="p-2.5 w-10">#</th>
                    <th class="p-2.5 text-left">Item Description & HSN</th>
                    <th class="p-2.5 w-16">Qty</th>
                    <th class="p-2.5 text-right w-28">Unit Rate (₹)</th>
                    <th class="p-2.5 w-16">GST</th>
                    <th class="p-2.5 text-right w-32">Total (₹)</th>
                </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
        </table>

        <div class="flex justify-end mt-4">
            <div class="w-72 space-y-1.5 text-xs">
                <div class="flex justify-between"><span>Taxable Amount:</span><span class="font-mono font-bold">${formatINR(subTotal)}</span></div>
                <div class="flex justify-between"><span>Total GST (CGST+SGST / IGST):</span><span class="font-mono">${formatINR(gstTotal)}</span></div>
                <div class="flex justify-between text-sm font-extrabold border-t-2 border-slate-800 pt-2 text-slate-900">
                    <span>Grand Total:</span><span>${formatINR(subTotal + gstTotal)}</span>
                </div>
            </div>
        </div>

        <div class="mt-10 pt-4 border-t flex justify-between items-end text-xs text-slate-600">
            <div>
                <p class="font-bold text-slate-800">Terms & Conditions:</p>
                <p>1. Goods once sold will not be taken back.</p>
                <p>2. Subject to local jurisdiction.</p>
            </div>
            <div class="text-right">
                <p class="font-bold text-slate-800 mb-8">For AutoTech Solution</p>
                <p class="border-t border-slate-400 pt-1">Authorized Signatory</p>
            </div>
        </div>
    `;
}

function printDocumentOnly() {
    window.print();
}

async function downloadDocumentPDF() {
    const element = document.getElementById('printable-doc');
    if (!element) return;
    if (typeof html2pdf === 'undefined') {
        alert('PDF library load nahi hui hai. Please internet check karein ya Print button se "Save as PDF" chunein.');
        return;
    }
    const docType = (document.getElementById('q-doc-type')?.value || 'DOCUMENT').replace(/\s+/g, '_');
    const docNo = (document.getElementById('q-doc-no')?.value || 'ATS').replace(/[\/\\]/g, '-');
    const btn = document.getElementById('btn-save-pdf');
    if (btn) { btn.innerText = 'Saving...'; btn.disabled = true; }

    await html2pdf().set({
        margin: 8,
        filename: `${docType}_${docNo}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(element).save();

    if (btn) { btn.innerHTML = '<i class="fas fa-file-pdf mr-2"></i> Save PDF'; btn.disabled = false; }
}
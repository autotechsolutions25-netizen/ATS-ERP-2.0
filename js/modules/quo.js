// =========================================================================
// MODULE 4: QUO01 (EXTERNAL TEMPLATE: views/format.html)
// =========================================================================
let cachedInvoiceTemplate = null;

async function loadInvoiceTemplate() {
    if (cachedInvoiceTemplate) return cachedInvoiceTemplate;
    const res = await fetch(`views/format.html?v=${Date.now()}`);
    if (!res.ok) {
        throw new Error('views/format.html file nahi mili. Kripya check karein.');
    }
    cachedInvoiceTemplate = await res.text();
    return cachedInvoiceTemplate;
}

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

    await syncDocNoAndRender();
}

async function syncDocNoAndRender() {
    const sel = document.getElementById('q-deal-select');
    const docNoEl = document.getElementById('q-doc-no');
    if (sel && docNoEl && sel.value) {
        docNoEl.value = sel.value;
    }
    await renderDocument();
}

async function renderDocument() {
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

    try {
        let template = await loadInvoiceTemplate();

        const replacements = {
            '{{DOC_TYPE}}': docType,
            '{{DOC_NO}}': docNo,
            '{{DOC_DATE}}': new Date().toLocaleDateString('en-IN'),
            '{{CLIENT_PO}}': deal.client_po || 'As per discussion',
            '{{CLIENT_NAME}}': deal.client_name || '',
            '{{CLIENT_ADDR}}': clientObj.addr || '',
            '{{CLIENT_GST}}': clientObj.gst || 'N/A',
            '{{ITEMS_ROWS}}': rowsHtml,
            '{{SUB_TOTAL}}': formatINR(subTotal),
            '{{GST_TOTAL}}': formatINR(gstTotal),
            '{{GRAND_TOTAL}}': formatINR(subTotal + gstTotal)
        };

        Object.keys(replacements).forEach(key => {
            template = template.split(key).join(replacements[key]);
        });

        docEl.innerHTML = template;
    } catch (err) {
        docEl.innerHTML = `<div class="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-xs font-bold">${err.message}</div>`;
    }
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

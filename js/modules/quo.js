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

// Helper: Number to Indian Words
const _ones = ['', 'ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN','TWELVE','THIRTEEN','FOURTEEN','FIFTEEN','SIXTEEN','SEVENTEEN','EIGHTEEN','NINETEEN'];
const _tens = ['', '', 'TWENTY','THIRTY','FORTY','FIFTY','SIXTY','SEVENTY','EIGHTY','NINETY'];
function _underThousand(n) {
    let s = '';
    if (n >= 100) { s += _ones[Math.floor(n / 100)] + ' HUNDRED '; n %= 100; }
    if (n >= 20) { s += _tens[Math.floor(n / 10)] + ' '; n %= 10; }
    if (n > 0) s += _ones[n] + ' ';
    return s.trim();
}
function numberToWords(n) {
    n = Math.round(Number(n || 0));
    if (!n) return 'ZERO';
    if (n > 999999999) return String(n);
    const parts = [];
    const crore = Math.floor(n / 10000000); n %= 10000000;
    const lakh = Math.floor(n / 100000); n %= 100000;
    const thousand = Math.floor(n / 1000); n %= 1000;
    if (crore) parts.push(_underThousand(crore) + ' CRORE');
    if (lakh) parts.push(_underThousand(lakh) + ' LAKH');
    if (thousand) parts.push(_underThousand(thousand) + ' THOUSAND');
    if (n) parts.push(_underThousand(n));
    return parts.join(' ').trim();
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
    const docType = document.getElementById('q-doc-type')?.value || 'INVOICE';
    const docNo = document.getElementById('q-doc-no')?.value || deal.deal_code;
    const clientObj = cachedParties.find(p => p.name === deal.client_name) || { addr: 'Client Site Address', gst: 'N/A', contact: '' };

    // Invoice Date: DEAL01 se saved invoice_date lein, nahi to aaj ki date
    const docDate = deal.invoice_date
        ? new Date(deal.invoice_date).toLocaleDateString('en-IN')
        : new Date().toLocaleDateString('en-IN');

    // State Code: DEAL01 ka manual state_code pehle, nahi to GSTIN ke pehle 2 digits
    const gstStr = (clientObj.gst || '').trim();
    const stateCode = (deal.state_code || '').trim() || (/^\d{2}/.test(gstStr) ? gstStr.substring(0, 2) : '-');

    let rowsHtml = '', netTotal = 0;
    const items = deal.items || [];
    items.forEach((it, i) => {
        const qty = Number(it.qty || 0);
        const rate = Number(it.sellRate || 0);
        const amt = qty * rate;
        netTotal += amt;

        // Try to extract HSN from description if written like "(HSN 8481)"
        let descText = it.desc || 'Material Item';
        let hsnText = it.hsn || '-';
        const hsnMatch = descText.match(/HSN\s*:?\s*(\d{4,8})/i);
        if (hsnText === '-' && hsnMatch) {
            hsnText = hsnMatch[1];
        }

        rowsHtml += `
            <tr>
                <td class="center">${i + 1}</td>
                <td>${descText}</td>
                <td class="center">${hsnText}</td>
                <td class="center">${qty}</td>
                <td class="center">${it.unit || "No's"}</td>
                <td class="right">${rate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td class="right">${amt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
        `;
    });

    const workDesc = (deal.work_desc || '').trim() || (items.length > 0 ? (items[0].desc || 'Supply of Industrial Automation Spare Parts') : 'Supply of Industrial Spare Parts');

    try {
        let template = await loadInvoiceTemplate();

        const replacements = {
            '{{DOC_TYPE}}': docType,
            '{{DOC_NO}}': docNo,
            '{{DOC_DATE}}': docDate,
            '{{CLIENT_PO}}': deal.client_po || 'As per discussion',
            '{{CLIENT_NAME}}': deal.client_name || '',
            '{{CLIENT_ADDR}}': clientObj.addr || '',
            '{{CLIENT_CONTACT}}': clientObj.contact || '-',
            '{{CLIENT_GST}}': gstStr || 'N/A',
            '{{STATE_CODE}}': stateCode,
            '{{WORK_DESC}}': workDesc,
            '{{ITEMS_ROWS}}': rowsHtml,
            '{{NET_TOTAL}}': netTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            '{{AMOUNT_WORDS}}': numberToWords(netTotal) + ' RUPEES ONLY'
        };

        Object.keys(replacements).forEach(key => {
            template = template.split(key).join(replacements[key]);
        });

        // Remove outer border/padding of wrapper so A4 sheet renders cleanly
        docEl.className = 'bg-white mx-auto shadow-sm';
        docEl.innerHTML = template;
    } catch (err) {
        docEl.innerHTML = `<div class="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-xs font-bold">${err.message}</div>`;
    }
}

function printDocumentOnly() {
    window.print();
}

async function downloadDocumentPDF() {
    const element = document.querySelector('#printable-doc .ats-inv') || document.getElementById('printable-doc');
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
        margin: 0,
        filename: `${docType}_${docNo}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(element).save();

    if (btn) { btn.innerHTML = '<i class="fas fa-file-pdf mr-2"></i> Save PDF'; btn.disabled = false; }
}

// =========================================================================
// MODULE 5: PAY01 (SUPABASE DB + STORAGE BUCKET FOR PDF/IMAGES)
// =========================================================================
async function initPAY01() {
    const dealSel = document.getElementById('pay-deal');
    if (!dealSel) return;
    const { data: deals } = await sb.from('deals').select('deal_code, client_name, vendor_name').order('created_at', { ascending: false });
    dealSel.innerHTML = (deals || []).map(d => `<option value="${d.deal_code}">${d.deal_code} (${d.client_name} / ${d.vendor_name})</option>`).join('') || `<option value="GENERAL">General Account</option>`;
    document.getElementById('pay-date').valueAsDate = new Date();
    renderPayments();
}

async function savePayment(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-save-pay');
    btn.innerText = 'Uploading & Saving...'; btn.disabled = true;

    let proofUrl = null;
    const fileInput = document.getElementById('pay-proof');
    if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
        const { error: uploadError } = await sb.storage.from('erp-proofs').upload(fileName, file);
        if (!uploadError) {
            const { data: urlData } = sb.storage.from('erp-proofs').getPublicUrl(fileName);
            proofUrl = urlData.publicUrl;
        } else {
            alert('File upload warning: ' + uploadError.message);
        }
    }

    const { error } = await sb.from('payments').insert([{
        deal_code: document.getElementById('pay-deal').value,
        type: document.getElementById('pay-type').value,
        stage: document.getElementById('pay-stage').value,
        amount: document.getElementById('pay-amount').value,
        pay_date: document.getElementById('pay-date').value,
        utr: document.getElementById('pay-utr').value,
        proof_url: proofUrl
    }]);

    btn.innerText = 'Upload & Save Record'; btn.disabled = false;
    if (error) { alert('Payment Save Error: ' + error.message); return; }
    e.target.reset();
    renderPayments();
}

async function renderPayments() {
    const listEl = document.getElementById('pay-list');
    if (!listEl) return;
    const { data: list } = await sb.from('payments').select('*').order('created_at', { ascending: false });
    listEl.innerHTML = (list || []).map(p => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-bold">${p.pay_date}<br><span class="text-blue-600 font-mono font-normal">${p.deal_code}</span></td>
            <td class="p-3">
                <span class="px-2 py-0.5 rounded font-bold ${p.type === 'VENDOR_PAID' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}">${p.type === 'VENDOR_PAID' ? 'Vendor Paid' : 'Client Recd'}</span>
                <span class="ml-1 text-slate-500">(${p.stage})</span>
            </td>
            <td class="p-3 font-mono">${p.utr || '-'}</td>
            <td class="p-3 text-right font-mono font-bold text-sm">${formatINR(p.amount)}</td>
            <td class="p-3 text-center">
                ${p.proof_url ? `<a href="${p.proof_url}" target="_blank" class="bg-blue-100 text-blue-700 px-2.5 py-1 rounded font-bold hover:bg-blue-200"><i class="fas fa-external-link-alt mr-1"></i>Open File</a>` : '<span class="text-slate-400">No File</span>'}
            </td>
        </tr>
    `).join('') || `<tr><td colspan="5" class="p-6 text-center text-slate-400">No payment records yet.</td></tr>`;
}
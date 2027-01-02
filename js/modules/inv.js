// =========================================================================
// MODULE: INV01 (INVEST SUMMARY - DATE, ADD, EDIT, DELETE & SEARCH)
// =========================================================================
let cachedInvestments = [];
let editingInvId = null;

function getTodayDateStr() {
    return new Date().toISOString().split('T')[0];
}

async function initINV01() {
    const tbody = document.getElementById('inv-table-body');
    const dateEl = document.getElementById('inv-date');
    if (dateEl && !editingInvId && !dateEl.value) {
        dateEl.value = getTodayDateStr();
    }
    if (!tbody) return;

    const { data, error } = await sb
        .from('investments')
        .select('*')
        .order('invest_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-rose-600 font-bold">Database Error: ${error.message}</td></tr>`;
        if (typeof showSapStatus === 'function') showSapStatus(`DB Error: ${error.message}`, 'E');
        return;
    }

    cachedInvestments = data || [];
    renderInvestmentTable();
}

function renderInvestmentTable() {
    const tbody = document.getElementById('inv-table-body');
    const totalEl = document.getElementById('inv-total-amount');
    const searchVal = (document.getElementById('inv-search')?.value || '').trim().toLowerCase();
    if (!tbody) return;

    const filtered = cachedInvestments.filter(item => {
        if (!searchVal) return true;
        const formattedDate = item.invest_date
            ? new Date(item.invest_date).toLocaleDateString('en-IN')
            : '';
        return (
            formattedDate.toLowerCase().includes(searchVal) ||
            (item.invest_date || '').toLowerCase().includes(searchVal) ||
            (item.description || '').toLowerCase().includes(searchVal) ||
            (item.place || '').toLowerCase().includes(searchVal) ||
            (item.company_name || '').toLowerCase().includes(searchVal) ||
            (item.concern_person || '').toLowerCase().includes(searchVal)
        );
    });

    const totalAmount = filtered.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    if (totalEl) totalEl.innerText = formatINR(totalAmount);

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-slate-400">Koi investment entry nahi mili. Upar form se nayi entry add karein.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map((item, idx) => {
        const displayDate = item.invest_date
            ? new Date(item.invest_date).toLocaleDateString('en-IN')
            : '-';

        return `
            <tr class="hover:bg-blue-50/40 transition">
                <td class="p-3 text-center font-bold text-slate-400">${idx + 1}</td>
                <td class="p-3 font-mono text-slate-600 whitespace-nowrap">${displayDate}</td>
                <td class="p-3 font-semibold text-slate-800">${item.description || '-'}</td>
                <td class="p-3 text-slate-600">${item.place || '-'}</td>
                <td class="p-3 text-right font-mono font-bold text-blue-700">${formatINR(item.amount)}</td>
                <td class="p-3 font-medium text-slate-700">${item.company_name || '-'}</td>
                <td class="p-3 text-slate-600">${item.concern_person || '-'}</td>
                <td class="p-3 text-center">
                    <div class="inline-flex items-center gap-1.5">
                        <button type="button" onclick="editInvestment(${item.id})" title="Edit"
                            class="bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm">
                            <i class="fas fa-pen"></i>
                        </button>
                        <button type="button" onclick="deleteInvestment(${item.id})" title="Delete"
                            class="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-sm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

async function saveInvestment(e) {
    e.preventDefault();

    const payload = {
        invest_date: document.getElementById('inv-date').value || getTodayDateStr(),
        description: (document.getElementById('inv-desc').value || '').trim(),
        place: (document.getElementById('inv-place').value || '').trim(),
        amount: Number(document.getElementById('inv-amount').value || 0),
        company_name: (document.getElementById('inv-company').value || '').trim(),
        concern_person: (document.getElementById('inv-person').value || '').trim()
    };

    const btn = document.getElementById('inv-submit-btn');
    if (btn) { btn.disabled = true; btn.innerText = 'Saving...'; }

    try {
        if (editingInvId) {
            const { error } = await sb.from('investments').update(payload).eq('id', editingInvId);
            if (error) throw error;
            if (typeof showSapStatus === 'function') showSapStatus('Investment updated successfully', 'S');
        } else {
            const { error } = await sb.from('investments').insert([payload]);
            if (error) throw error;
            if (typeof showSapStatus === 'function') showSapStatus('Investment saved successfully', 'S');
        }
        resetInvestmentForm();
        await initINV01();
    } catch (err) {
        if (typeof showSapStatus === 'function') showSapStatus(`Save failed: ${err.message}`, 'E');
        else alert('Error: ' + err.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = editingInvId
                ? '<i class="fas fa-save mr-1.5"></i> Update Investment'
                : '<i class="fas fa-save mr-1.5"></i> Save Investment';
        }
    }
}

function editInvestment(id) {
    const item = cachedInvestments.find(x => x.id === id);
    if (!item) return;

    editingInvId = item.id;
    document.getElementById('inv-date').value = item.invest_date || getTodayDateStr();
    document.getElementById('inv-desc').value = item.description || '';
    document.getElementById('inv-place').value = item.place || '';
    document.getElementById('inv-amount').value = item.amount || 0;
    document.getElementById('inv-company').value = item.company_name || '';
    document.getElementById('inv-person').value = item.concern_person || '';

    document.getElementById('inv-form-title').innerHTML = '<i class="fas fa-pen text-amber-500 mr-1"></i> Edit Investment Entry';
    document.getElementById('inv-submit-btn').innerHTML = '<i class="fas fa-save mr-1.5"></i> Update Investment';
    document.getElementById('inv-cancel-btn').classList.remove('hidden');
    document.getElementById('inv-date').focus();
}

function resetInvestmentForm() {
    editingInvId = null;
    const form = document.getElementById('inv-form');
    if (form) form.reset();
    const dateEl = document.getElementById('inv-date');
    if (dateEl) dateEl.value = getTodayDateStr();
    document.getElementById('inv-form-title').innerHTML = '<i class="fas fa-plus-circle text-blue-600 mr-1"></i> Add New Investment';
    document.getElementById('inv-submit-btn').innerHTML = '<i class="fas fa-save mr-1.5"></i> Save Investment';
    document.getElementById('inv-cancel-btn').classList.add('hidden');
}

async function deleteInvestment(id) {
    if (!confirm('Kya aap is investment entry ko delete karna chahte hain?')) return;

    try {
        const { error } = await sb.from('investments').delete().eq('id', id);
        if (error) throw error;
        if (typeof showSapStatus === 'function') showSapStatus('Investment deleted', 'S');
        if (editingInvId === id) resetInvestmentForm();
        await initINV01();
    } catch (err) {
        if (typeof showSapStatus === 'function') showSapStatus(`Delete failed: ${err.message}`, 'E');
        else alert('Delete error: ' + err.message);
    }
}

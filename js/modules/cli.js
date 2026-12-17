// =========================================================================
// MODULE 2: CLI01 (SUPABASE)
// =========================================================================
async function renderParties() {
    const listEl = document.getElementById('party-list');
    if (!listEl) return;
    const { data, error } = await sb.from('parties').select('*').order('created_at', { ascending: false });
    if (error) {
        listEl.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-rose-600 font-bold">Error loading parties: ${error.message}</td></tr>`;
        return;
    }
    cachedParties = data || [];
    listEl.innerHTML = cachedParties.map(p => `
        <tr class="hover:bg-slate-50">
            <td class="p-3"><span class="px-2 py-0.5 rounded text-xs font-bold ${p.type === 'CLIENT' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}">${p.type}</span></td>
            <td class="p-3 font-bold">${p.name}<br><span class="text-xs text-slate-400 font-normal">${p.contact || ''}</span></td>
            <td class="p-3 font-mono text-xs">${p.gst || 'Unregistered'}</td>
            <td class="p-3 text-xs text-slate-600">${p.addr || ''}</td>
            <td class="p-3"><button onclick="deleteParty('${p.id}')" class="text-rose-500 hover:text-rose-700"><i class="fas fa-trash"></i></button></td>
        </tr>
    `).join('') || `<tr><td colspan="5" class="p-6 text-center text-slate-400">No parties added yet.</td></tr>`;
}

async function saveParty(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-save-party');
    btn.innerText = 'Saving...'; btn.disabled = true;
    const { error } = await sb.from('parties').insert([{
        type: document.getElementById('p-type').value,
        name: document.getElementById('p-name').value,
        gst: document.getElementById('p-gst').value.toUpperCase(),
        addr: document.getElementById('p-addr').value,
        contact: document.getElementById('p-contact').value
    }]);
    btn.innerText = 'Save to Cloud'; btn.disabled = false;
    if (error) {
        alert('Save Failed: ' + error.message);
        return;
    }
    e.target.reset();
    renderParties();
}

async function deleteParty(id) {
    if (confirm('Delete this party?')) {
        const { error } = await sb.from('parties').delete().eq('id', id);
        if (error) alert('Delete Failed: ' + error.message);
        renderParties();
    }
}

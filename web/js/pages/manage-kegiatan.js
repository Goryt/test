async function loadManageKegiatanPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="flex items-center justify-between mb-6">
      <p class="text-sm text-gray-500">Kelola daftar kegiatan yang bisa diabsen</p>
      <button onclick="showAddKegiatanModal()" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition">
        <i class="fas fa-plus mr-1"></i>Tambah Kegiatan
      </button>
    </div>

    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50">
          <tr class="text-left text-gray-500">
            <th class="px-6 py-3 font-medium">Nama Kegiatan</th>
            <th class="px-6 py-3 font-medium">Deskripsi</th>
            <th class="px-6 py-3 font-medium">Status</th>
            <th class="px-6 py-3 font-medium text-center">Aksi</th>
          </tr>
        </thead>
        <tbody id="kegiatan-table"><tr><td colspan="4" class="px-6 py-8 text-center text-gray-400">Memuat...</td></tr></tbody>
      </table>
    </div>

    <div id="kegiatan-modal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 modal-overlay">
      <div class="bg-white rounded-2xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4" id="kegiatan-modal-title">Tambah Kegiatan</h3>
        <form id="kegiatan-modal-form" class="space-y-3">
          <input type="hidden" id="kegiatan-edit-id">
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Nama Kegiatan</label><input type="text" id="kegiatan-name" required class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Contoh: Sholat Jumat"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label><textarea id="kegiatan-desc" rows="2" class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Deskripsi kegiatan (opsional)"></textarea></div>
          <div class="flex gap-2 pt-2">
            <button type="button" onclick="closeModal('kegiatan-modal')" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Batal</button>
            <button type="submit" class="flex-1 px-4 py-2 bg-primary text-white rounded-xl text-sm">Simpan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  await refreshKegiatanTable();
}

async function refreshKegiatanTable() {
  try {
    const list = await api('/kegiatan');
    document.getElementById('kegiatan-table').innerHTML = list.map(k => `
      <tr class="border-b border-gray-50 hover:bg-gray-50">
        <td class="px-6 py-3 font-medium">${k.name}</td>
        <td class="px-6 py-3 text-gray-500">${k.description || '-'}</td>
        <td class="px-6 py-3">
          <button onclick="toggleKegiatan('${k.id}', ${!k.active})" class="px-2 py-1 rounded-lg text-xs font-medium ${k.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}">${k.active ? 'Aktif' : 'Nonaktif'}</button>
        </td>
        <td class="px-6 py-3 text-center">
          <button onclick="editKegiatan('${k.id}')" class="text-blue-500 hover:text-blue-700 mr-2"><i class="fas fa-edit"></i></button>
          <button onclick="deleteKegiatan('${k.id}', '${k.name}')" class="text-red-500 hover:text-red-700"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="4" class="px-6 py-8 text-center text-gray-400">Belum ada kegiatan</td></tr>';
  } catch (err) { toast(err.message, 'error'); }
}

function showAddKegiatanModal() {
  document.getElementById('kegiatan-modal-title').textContent = 'Tambah Kegiatan';
  document.getElementById('kegiatan-edit-id').value = '';
  document.getElementById('kegiatan-name').value = '';
  document.getElementById('kegiatan-desc').value = '';
  document.getElementById('kegiatan-modal').classList.remove('hidden');

  document.getElementById('kegiatan-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/kegiatan', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('kegiatan-name').value,
          description: document.getElementById('kegiatan-desc').value,
        }),
      });
      toast('Kegiatan berhasil ditambahkan');
      closeModal('kegiatan-modal');
      refreshKegiatanTable();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function editKegiatan(id) {
  const list = await api('/kegiatan');
  const k = list.find(x => x.id === id);
  if (!k) return;

  document.getElementById('kegiatan-modal-title').textContent = 'Edit Kegiatan';
  document.getElementById('kegiatan-edit-id').value = id;
  document.getElementById('kegiatan-name').value = k.name;
  document.getElementById('kegiatan-desc').value = k.description || '';
  document.getElementById('kegiatan-modal').classList.remove('hidden');

  document.getElementById('kegiatan-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api(`/kegiatan/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('kegiatan-name').value,
          description: document.getElementById('kegiatan-desc').value,
        }),
      });
      toast('Kegiatan berhasil diperbarui');
      closeModal('kegiatan-modal');
      refreshKegiatanTable();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function toggleKegiatan(id, active) {
  try {
    await api(`/kegiatan/${id}`, { method: 'PUT', body: JSON.stringify({ active }) });
    refreshKegiatanTable();
  } catch (err) { toast(err.message, 'error'); }
}

async function deleteKegiatan(id, name) {
  if (!confirm(`Hapus kegiatan "${name}"?`)) return;
  try {
    await api(`/kegiatan/${id}`, { method: 'DELETE' });
    toast('Kegiatan berhasil dihapus');
    refreshKegiatanTable();
  } catch (err) { toast(err.message, 'error'); }
}

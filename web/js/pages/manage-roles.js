async function loadManageRolesPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="flex items-center justify-between mb-6">
      <p class="text-sm text-gray-500">Atur role dan permission pengguna</p>
      <button onclick="showAddRoleModal()" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition">
        <i class="fas fa-plus mr-1"></i>Tambah Role
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4" id="roles-grid">
      <p class="text-gray-400">Memuat...</p>
    </div>

    <div id="role-modal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 modal-overlay">
      <div class="bg-white rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <h3 class="text-lg font-semibold mb-4" id="role-modal-title">Tambah Role</h3>
        <form id="role-modal-form" class="space-y-3">
          <input type="hidden" id="role-edit-id">
          <div><label class="block text-sm font-medium text-gray-700 mb-1">ID Role</label><input type="text" id="role-id" required class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="contoh: guru"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Nama Role</label><input type="text" id="role-name" required class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="contoh: Guru"></div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
            <div id="role-permissions-list" class="space-y-1 max-h-48 overflow-y-auto"></div>
          </div>
          <div class="flex gap-2 pt-2">
            <button type="button" onclick="closeModal('role-modal')" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Batal</button>
            <button type="submit" class="flex-1 px-4 py-2 bg-primary text-white rounded-xl text-sm">Simpan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  await refreshRolesGrid();
}

async function refreshRolesGrid() {
  try {
    const roles = await api('/roles');
    const grid = document.getElementById('roles-grid');
    grid.innerHTML = roles.map(r => {
      const isDefault = ['dev', 'absensi', 'murid'].includes(r.id);
      return `
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl ${r.id === 'dev' ? 'bg-red-100' : r.id === 'absensi' ? 'bg-blue-100' : 'bg-gray-100'} flex items-center justify-center">
                <i class="fas ${r.id === 'dev' ? 'fa-crown text-red-600' : r.id === 'absensi' ? 'fa-clipboard-check text-blue-600' : 'fa-user text-gray-600'}"></i>
              </div>
              <div>
                <h4 class="font-semibold text-gray-800">${r.name}</h4>
                <p class="text-xs text-gray-400">${r.id}</p>
              </div>
            </div>
            ${!isDefault ? `
              <div class="flex gap-1">
                <button onclick="editRole('${r.id}')" class="p-2 text-gray-400 hover:text-blue-500"><i class="fas fa-edit"></i></button>
                <button onclick="deleteRole('${r.id}', '${r.name}')" class="p-2 text-gray-400 hover:text-red-500"><i class="fas fa-trash"></i></button>
              </div>
            ` : '<span class="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">Bawaan</span>'}
          </div>
          <div class="flex flex-wrap gap-1 mt-3">
            ${r.permissions.includes('*') ? '<span class="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700">Semua Akses</span>' :
              r.permissions.map(p => `<span class="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600">${p}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');
  } catch (err) { toast(err.message, 'error'); }
}

async function showAddRoleModal() {
  document.getElementById('role-modal-title').textContent = 'Tambah Role';
  document.getElementById('role-edit-id').value = '';
  document.getElementById('role-id').value = '';
  document.getElementById('role-id').disabled = false;
  document.getElementById('role-name').value = '';

  try {
    const perms = await api('/roles/permissions');
    document.getElementById('role-permissions-list').innerHTML = perms.map(p => `
      <label class="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
        <input type="checkbox" class="role-perm-check" value="${p.id}" class="rounded text-primary">
        <span class="text-sm">${p.label}</span>
      </label>
    `).join('');
  } catch (_) {}

  document.getElementById('role-modal').classList.remove('hidden');

  document.getElementById('role-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const permissions = [...document.querySelectorAll('.role-perm-check:checked')].map(c => c.value);
    try {
      await api('/roles', {
        method: 'POST',
        body: JSON.stringify({
          id: document.getElementById('role-id').value,
          name: document.getElementById('role-name').value,
          permissions,
          dashboard_features: permissions,
        }),
      });
      toast('Role berhasil ditambahkan');
      closeModal('role-modal');
      refreshRolesGrid();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function editRole(id) {
  const roles = await api('/roles');
  const role = roles.find(r => r.id === id);
  if (!role) return;

  document.getElementById('role-modal-title').textContent = 'Edit Role';
  document.getElementById('role-edit-id').value = id;
  document.getElementById('role-id').value = id;
  document.getElementById('role-id').disabled = true;
  document.getElementById('role-name').value = role.name;

  try {
    const perms = await api('/roles/permissions');
    document.getElementById('role-permissions-list').innerHTML = perms.map(p => `
      <label class="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
        <input type="checkbox" class="role-perm-check" value="${p.id}" ${role.permissions.includes(p.id) ? 'checked' : ''} class="rounded text-primary">
        <span class="text-sm">${p.label}</span>
      </label>
    `).join('');
  } catch (_) {}

  document.getElementById('role-modal').classList.remove('hidden');

  document.getElementById('role-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const permissions = [...document.querySelectorAll('.role-perm-check:checked')].map(c => c.value);
    try {
      await api(`/roles/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: document.getElementById('role-name').value, permissions, dashboard_features: permissions }),
      });
      toast('Role berhasil diperbarui');
      closeModal('role-modal');
      refreshRolesGrid();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteRole(id, name) {
  if (!confirm(`Hapus role "${name}"?`)) return;
  try {
    await api(`/roles/${id}`, { method: 'DELETE' });
    toast('Role berhasil dihapus');
    refreshRolesGrid();
  } catch (err) { toast(err.message, 'error'); }
}

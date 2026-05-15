async function loadManageUsersPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="flex items-center justify-between mb-6">
      <p class="text-sm text-gray-500">Kelola akun pengguna sistem</p>
      <button onclick="showAddUserModal()" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition">
        <i class="fas fa-plus mr-1"></i>Tambah User
      </button>
    </div>
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-gray-50">
            <tr class="text-left text-gray-500">
              <th class="px-6 py-3 font-medium">Nama</th>
              <th class="px-6 py-3 font-medium">Username</th>
              <th class="px-6 py-3 font-medium">Role</th>
              <th class="px-6 py-3 font-medium">Murid</th>
              <th class="px-6 py-3 font-medium text-center">Aksi</th>
            </tr>
          </thead>
          <tbody id="users-table"><tr><td colspan="5" class="px-6 py-8 text-center text-gray-400">Memuat...</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- Add/Edit User Modal -->
    <div id="user-modal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 modal-overlay">
      <div class="bg-white rounded-2xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4" id="user-modal-title">Tambah User</h3>
        <form id="user-modal-form" class="space-y-3">
          <input type="hidden" id="user-edit-id">
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Nama</label><input type="text" id="user-name" required class="w-full px-4 py-2 border rounded-xl text-sm"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Username</label><input type="text" id="user-username" required class="w-full px-4 py-2 border rounded-xl text-sm"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Password <span class="text-gray-400" id="pw-hint"></span></label><input type="password" id="user-password" class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Minimal 6 karakter"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Role</label><select id="user-role" class="w-full px-4 py-2 border rounded-xl text-sm"></select></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Link ke Murid (opsional)</label><select id="user-student" class="w-full px-4 py-2 border rounded-xl text-sm"><option value="">- Tidak ada -</option></select></div>
          <div class="flex gap-2 pt-2">
            <button type="button" onclick="closeModal('user-modal')" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Batal</button>
            <button type="submit" class="flex-1 px-4 py-2 bg-primary text-white rounded-xl text-sm">Simpan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  await refreshUsersTable();
}

async function refreshUsersTable() {
  try {
    const users = await api('/users');
    const roles = await api('/roles');
    const roleMap = {};
    roles.forEach(r => { roleMap[r.id] = r.name; });

    document.getElementById('users-table').innerHTML = users.map(u => `
      <tr class="border-b border-gray-50 hover:bg-gray-50">
        <td class="px-6 py-3 font-medium">${u.name}</td>
        <td class="px-6 py-3 text-gray-600">${u.username}</td>
        <td class="px-6 py-3"><span class="px-2 py-1 rounded-lg text-xs font-medium ${u.role === 'dev' ? 'bg-red-100 text-red-700' : u.role === 'absensi' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}">${roleMap[u.role] || u.role}</span></td>
        <td class="px-6 py-3 text-gray-500 text-xs">${u.student_id ? 'Terhubung' : '-'}</td>
        <td class="px-6 py-3 text-center">
          <button onclick="editUser('${u.id}')" class="text-blue-500 hover:text-blue-700 mr-2"><i class="fas fa-edit"></i></button>
          <button onclick="deleteUser('${u.id}', '${u.name}')" class="text-red-500 hover:text-red-700"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="px-6 py-8 text-center text-gray-400">Belum ada user</td></tr>';
  } catch (err) { toast(err.message, 'error'); }
}

async function showAddUserModal() {
  document.getElementById('user-modal-title').textContent = 'Tambah User';
  document.getElementById('user-edit-id').value = '';
  document.getElementById('user-name').value = '';
  document.getElementById('user-username').value = '';
  document.getElementById('user-password').value = '';
  document.getElementById('user-password').required = true;
  document.getElementById('pw-hint').textContent = '';

  await loadUserModalSelects();
  document.getElementById('user-modal').classList.remove('hidden');

  document.getElementById('user-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const studentSelect = document.getElementById('user-student');
    const studentId = studentSelect.value || null;
    const studentOpt = studentSelect.selectedOptions[0];
    const classId = studentOpt?.dataset?.classId || null;

    try {
      await api('/users', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('user-name').value,
          username: document.getElementById('user-username').value,
          password: document.getElementById('user-password').value,
          role: document.getElementById('user-role').value,
          student_id: studentId,
          class_id: classId,
        }),
      });
      toast('User berhasil ditambahkan');
      closeModal('user-modal');
      refreshUsersTable();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function editUser(id) {
  const users = await api('/users');
  const user = users.find(u => u.id === id);
  if (!user) return;

  document.getElementById('user-modal-title').textContent = 'Edit User';
  document.getElementById('user-edit-id').value = id;
  document.getElementById('user-name').value = user.name;
  document.getElementById('user-username').value = user.username;
  document.getElementById('user-password').value = '';
  document.getElementById('user-password').required = false;
  document.getElementById('pw-hint').textContent = '(kosongkan jika tidak diubah)';

  await loadUserModalSelects();
  document.getElementById('user-role').value = user.role;
  if (user.student_id) document.getElementById('user-student').value = user.student_id;

  document.getElementById('user-modal').classList.remove('hidden');

  document.getElementById('user-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const body = {
      name: document.getElementById('user-name').value,
      role: document.getElementById('user-role').value,
      student_id: document.getElementById('user-student').value || null,
    };
    const pw = document.getElementById('user-password').value;
    if (pw) body.password = pw;

    try {
      await api(`/users/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      toast('User berhasil diperbarui');
      closeModal('user-modal');
      refreshUsersTable();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteUser(id, name) {
  if (!confirm(`Hapus user "${name}"?`)) return;
  try {
    await api(`/users/${id}`, { method: 'DELETE' });
    toast('User berhasil dihapus');
    refreshUsersTable();
  } catch (err) { toast(err.message, 'error'); }
}

async function loadUserModalSelects() {
  const [roles, students] = await Promise.all([api('/roles'), api('/students')]);
  document.getElementById('user-role').innerHTML = roles.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
  document.getElementById('user-student').innerHTML = '<option value="">- Tidak ada -</option>' +
    students.map(s => `<option value="${s.id}" data-class-id="${s.class_id}">${s.name}</option>`).join('');
}

function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

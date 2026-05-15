async function loadManageStudentsPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div class="flex items-center gap-3">
        <select id="student-filter-class" onchange="refreshStudentsTable()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm">
          <option value="">Semua Kelas</option>
        </select>
      </div>
      <div class="flex gap-2">
        <button onclick="showBulkStudentModal()" class="px-4 py-2 bg-blue-100 text-blue-700 rounded-xl text-sm font-medium hover:bg-blue-200 transition">
          <i class="fas fa-file-import mr-1"></i>Import Massal
        </button>
        <button onclick="showAddStudentModal()" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition">
          <i class="fas fa-plus mr-1"></i>Tambah Murid
        </button>
      </div>
    </div>

    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50">
          <tr class="text-left text-gray-500">
            <th class="px-6 py-3 font-medium">No</th>
            <th class="px-6 py-3 font-medium">Nama</th>
            <th class="px-6 py-3 font-medium">Kelas</th>
            <th class="px-6 py-3 font-medium">NIS</th>
            <th class="px-6 py-3 font-medium text-center">Aksi</th>
          </tr>
        </thead>
        <tbody id="students-table"><tr><td colspan="5" class="px-6 py-8 text-center text-gray-400">Memuat...</td></tr></tbody>
      </table>
    </div>

    <!-- Single Student Modal -->
    <div id="student-modal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 modal-overlay">
      <div class="bg-white rounded-2xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4" id="student-modal-title">Tambah Murid</h3>
        <form id="student-modal-form" class="space-y-3">
          <input type="hidden" id="student-edit-id">
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Nama</label><input type="text" id="student-name" required class="w-full px-4 py-2 border rounded-xl text-sm"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label><select id="student-class" required class="w-full px-4 py-2 border rounded-xl text-sm"></select></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">NIS</label><input type="text" id="student-nis" class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Opsional"></div>
          <div class="flex gap-2 pt-2">
            <button type="button" onclick="closeModal('student-modal')" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Batal</button>
            <button type="submit" class="flex-1 px-4 py-2 bg-primary text-white rounded-xl text-sm">Simpan</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Bulk Import Modal -->
    <div id="bulk-student-modal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 modal-overlay">
      <div class="bg-white rounded-2xl max-w-lg w-full p-6">
        <h3 class="text-lg font-semibold mb-4">Import Murid Massal</h3>
        <div class="space-y-3">
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label><select id="bulk-class" required class="w-full px-4 py-2 border rounded-xl text-sm"></select></div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Daftar Murid (satu nama per baris)</label>
            <textarea id="bulk-names" rows="8" class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Ahmad Mudzakkir\nSiti Aisyah\nMuhammad Rizki"></textarea>
          </div>
          <div class="flex gap-2 pt-2">
            <button type="button" onclick="closeModal('bulk-student-modal')" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Batal</button>
            <button type="button" onclick="submitBulkStudents()" class="flex-1 px-4 py-2 bg-primary text-white rounded-xl text-sm">Import</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Load classes for filter
  try {
    const classes = await api('/classes');
    const filterSelect = document.getElementById('student-filter-class');
    classes.forEach(c => { filterSelect.innerHTML += `<option value="${c.id}">${c.name}</option>`; });
  } catch (_) {}

  await refreshStudentsTable();
}

async function refreshStudentsTable() {
  const classFilter = document.getElementById('student-filter-class').value;
  try {
    const students = await api(`/students${classFilter ? `?class_id=${classFilter}` : ''}`);
    const classes = await api('/classes');
    const classMap = {};
    classes.forEach(c => { classMap[c.id] = c.name; });

    document.getElementById('students-table').innerHTML = students.map((s, i) => `
      <tr class="border-b border-gray-50 hover:bg-gray-50">
        <td class="px-6 py-3">${i + 1}</td>
        <td class="px-6 py-3 font-medium">${s.name}</td>
        <td class="px-6 py-3"><span class="px-2 py-1 rounded-lg text-xs bg-blue-50 text-blue-700">${classMap[s.class_id] || s.class_id}</span></td>
        <td class="px-6 py-3 text-gray-500">${s.nis || '-'}</td>
        <td class="px-6 py-3 text-center">
          <button onclick="editStudent('${s.id}')" class="text-blue-500 hover:text-blue-700 mr-2"><i class="fas fa-edit"></i></button>
          <button onclick="deleteStudent('${s.id}', '${s.name}')" class="text-red-500 hover:text-red-700"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="px-6 py-8 text-center text-gray-400">Belum ada murid</td></tr>';
  } catch (err) { toast(err.message, 'error'); }
}

async function showAddStudentModal() {
  document.getElementById('student-modal-title').textContent = 'Tambah Murid';
  document.getElementById('student-edit-id').value = '';
  document.getElementById('student-name').value = '';
  document.getElementById('student-nis').value = '';
  await loadStudentClassSelect('student-class');
  document.getElementById('student-modal').classList.remove('hidden');

  document.getElementById('student-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/students', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('student-name').value,
          class_id: document.getElementById('student-class').value,
          nis: document.getElementById('student-nis').value,
        }),
      });
      toast('Murid berhasil ditambahkan');
      closeModal('student-modal');
      refreshStudentsTable();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function editStudent(id) {
  const student = await api(`/students/${id}`);
  document.getElementById('student-modal-title').textContent = 'Edit Murid';
  document.getElementById('student-edit-id').value = id;
  document.getElementById('student-name').value = student.name;
  document.getElementById('student-nis').value = student.nis || '';
  await loadStudentClassSelect('student-class');
  document.getElementById('student-class').value = student.class_id;
  document.getElementById('student-modal').classList.remove('hidden');

  document.getElementById('student-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api(`/students/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('student-name').value,
          class_id: document.getElementById('student-class').value,
          nis: document.getElementById('student-nis').value,
        }),
      });
      toast('Murid berhasil diperbarui');
      closeModal('student-modal');
      refreshStudentsTable();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteStudent(id, name) {
  if (!confirm(`Hapus murid "${name}"?`)) return;
  try {
    await api(`/students/${id}`, { method: 'DELETE' });
    toast('Murid berhasil dihapus');
    refreshStudentsTable();
  } catch (err) { toast(err.message, 'error'); }
}

async function showBulkStudentModal() {
  await loadStudentClassSelect('bulk-class');
  document.getElementById('bulk-names').value = '';
  document.getElementById('bulk-student-modal').classList.remove('hidden');
}

async function submitBulkStudents() {
  const classId = document.getElementById('bulk-class').value;
  const names = document.getElementById('bulk-names').value.split('\n').map(n => n.trim()).filter(Boolean);

  if (!classId || names.length === 0) { toast('Pilih kelas dan isi nama murid', 'error'); return; }

  try {
    const students = names.map(name => ({ name, class_id: classId }));
    const result = await api('/students/bulk', { method: 'POST', body: JSON.stringify({ students }) });
    toast(`${result.students.length} murid berhasil diimport`);
    closeModal('bulk-student-modal');
    refreshStudentsTable();
  } catch (err) { toast(err.message, 'error'); }
}

async function loadStudentClassSelect(selectId) {
  const classes = await api('/classes');
  document.getElementById(selectId).innerHTML = classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

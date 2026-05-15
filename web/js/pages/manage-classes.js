async function loadManageClassesPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="flex items-center justify-between mb-6">
      <p class="text-sm text-gray-500">Kelola data kelas</p>
      <button onclick="showAddClassModal()" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition">
        <i class="fas fa-plus mr-1"></i>Tambah Kelas
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" id="classes-grid">
      <p class="text-gray-400 text-sm col-span-3">Memuat...</p>
    </div>

    <div id="class-modal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 modal-overlay">
      <div class="bg-white rounded-2xl max-w-sm w-full p-6">
        <h3 class="text-lg font-semibold mb-4" id="class-modal-title">Tambah Kelas</h3>
        <form id="class-modal-form" class="space-y-3">
          <input type="hidden" id="class-edit-id">
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Nama Kelas</label><input type="text" id="class-name" required class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Contoh: 10B"></div>
          <div><label class="block text-sm font-medium text-gray-700 mb-1">Tingkat</label><input type="text" id="class-tingkat" class="w-full px-4 py-2 border rounded-xl text-sm" placeholder="Contoh: Kelas 10"></div>
          <div class="flex gap-2 pt-2">
            <button type="button" onclick="closeModal('class-modal')" class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Batal</button>
            <button type="submit" class="flex-1 px-4 py-2 bg-primary text-white rounded-xl text-sm">Simpan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  await refreshClassesGrid();
}

async function refreshClassesGrid() {
  try {
    const classes = await api('/classes');
    const grid = document.getElementById('classes-grid');
    grid.innerHTML = classes.map(c => `
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 card-hover">
        <div class="flex items-center justify-between mb-3">
          <div class="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <i class="fas fa-school text-primary text-xl"></i>
          </div>
          <div class="flex gap-1">
            <button onclick="editClass('${c.id}')" class="p-2 text-gray-400 hover:text-blue-500"><i class="fas fa-edit"></i></button>
            <button onclick="deleteClass('${c.id}', '${c.name}')" class="p-2 text-gray-400 hover:text-red-500"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        <h4 class="text-lg font-bold text-gray-800">${c.name}</h4>
        <p class="text-sm text-gray-500">${c.tingkat || '-'}</p>
        <p class="text-sm font-medium text-primary mt-2">${c.student_count || 0} murid</p>
      </div>
    `).join('') || '<p class="text-gray-400 text-sm col-span-3">Belum ada kelas. Klik "Tambah Kelas" untuk mulai.</p>';
  } catch (err) { toast(err.message, 'error'); }
}

function showAddClassModal() {
  document.getElementById('class-modal-title').textContent = 'Tambah Kelas';
  document.getElementById('class-edit-id').value = '';
  document.getElementById('class-name').value = '';
  document.getElementById('class-tingkat').value = '';
  document.getElementById('class-modal').classList.remove('hidden');

  document.getElementById('class-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/classes', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('class-name').value,
          tingkat: document.getElementById('class-tingkat').value,
        }),
      });
      toast('Kelas berhasil ditambahkan');
      closeModal('class-modal');
      refreshClassesGrid();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function editClass(id) {
  const classes = await api('/classes');
  const cls = classes.find(c => c.id === id);
  if (!cls) return;

  document.getElementById('class-modal-title').textContent = 'Edit Kelas';
  document.getElementById('class-edit-id').value = id;
  document.getElementById('class-name').value = cls.name;
  document.getElementById('class-tingkat').value = cls.tingkat || '';
  document.getElementById('class-modal').classList.remove('hidden');

  document.getElementById('class-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api(`/classes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('class-name').value,
          tingkat: document.getElementById('class-tingkat').value,
        }),
      });
      toast('Kelas berhasil diperbarui');
      closeModal('class-modal');
      refreshClassesGrid();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteClass(id, name) {
  if (!confirm(`Hapus kelas "${name}"? Murid di kelas ini tidak akan dihapus.`)) return;
  try {
    await api(`/classes/${id}`, { method: 'DELETE' });
    toast('Kelas berhasil dihapus');
    refreshClassesGrid();
  } catch (err) { toast(err.message, 'error'); }
}

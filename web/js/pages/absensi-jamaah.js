async function loadAbsensiJamaahPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div class="flex flex-wrap items-center gap-4 mb-6">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
          <select id="jamaah-class" onchange="loadJamaahStudents()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none">
            <option value="">Pilih Kelas</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
          <input type="date" id="jamaah-date" value="${getToday()}" onchange="loadJamaahStudents()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none">
        </div>
      </div>

      <div id="jamaah-list" class="space-y-2 mb-6">
        <p class="text-gray-400 text-sm">Pilih kelas terlebih dahulu</p>
      </div>

      <div id="jamaah-actions" class="hidden flex flex-wrap gap-3">
        <button onclick="selectAllJamaah(true)" class="px-4 py-2 bg-green-100 text-green-700 rounded-xl text-sm font-medium hover:bg-green-200 transition">
          <i class="fas fa-check-double mr-1"></i>Pilih Semua Hadir
        </button>
        <button onclick="selectAllJamaah(false)" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition">
          <i class="fas fa-times mr-1"></i>Reset
        </button>
        <button onclick="submitJamaah()" class="px-6 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition ml-auto">
          <i class="fas fa-paper-plane mr-1"></i>Submit & Kirim ke WhatsApp
        </button>
      </div>
    </div>
  `;

  // Load classes
  try {
    const classes = await api('/classes');
    const select = document.getElementById('jamaah-class');
    classes.forEach(c => {
      select.innerHTML += `<option value="${c.id}">${c.name} (${c.student_count} murid)</option>`;
    });
  } catch (err) { toast(err.message, 'error'); }
}

async function loadJamaahStudents() {
  const classId = document.getElementById('jamaah-class').value;
  const date = document.getElementById('jamaah-date').value;
  const list = document.getElementById('jamaah-list');
  const actions = document.getElementById('jamaah-actions');

  if (!classId) { list.innerHTML = '<p class="text-gray-400 text-sm">Pilih kelas terlebih dahulu</p>'; actions.classList.add('hidden'); return; }

  try {
    const students = await api(`/students?class_id=${classId}`);
    let existing = [];
    try { existing = await api(`/attendance/jamaah?class_id=${classId}&date=${date}`); } catch (_) {}

    const existingMap = {};
    existing.forEach(e => { existingMap[e.student_id] = e.status; });

    list.innerHTML = students.length ? students.map((s, i) => `
      <label class="flex items-center gap-4 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 cursor-pointer transition">
        <input type="checkbox" class="jamaah-check w-5 h-5 rounded text-primary focus:ring-primary" data-student="${s.id}" ${existingMap[s.id] === 'hadir' ? 'checked' : ''}>
        <span class="text-sm font-medium text-gray-700">${i + 1}. ${s.name}</span>
        ${s.nis ? `<span class="text-xs text-gray-400">(${s.nis})</span>` : ''}
      </label>
    `).join('') : '<p class="text-gray-400 text-sm">Belum ada murid di kelas ini</p>';

    if (students.length) actions.classList.remove('hidden');
    else actions.classList.add('hidden');
  } catch (err) { toast(err.message, 'error'); }
}

function selectAllJamaah(checked) {
  document.querySelectorAll('.jamaah-check').forEach(cb => cb.checked = checked);
}

async function submitJamaah() {
  const classId = document.getElementById('jamaah-class').value;
  const date = document.getElementById('jamaah-date').value;
  const checks = document.querySelectorAll('.jamaah-check');

  const attendance = [];
  checks.forEach(cb => {
    attendance.push({ student_id: cb.dataset.student, status: cb.checked ? 'hadir' : 'ghoib' });
  });

  try {
    await api('/attendance/jamaah', {
      method: 'POST',
      body: JSON.stringify({ class_id: classId, date, attendance }),
    });
    toast('Absensi jamaah berhasil disimpan & dikirim ke WhatsApp!');
  } catch (err) { toast(err.message, 'error'); }
}

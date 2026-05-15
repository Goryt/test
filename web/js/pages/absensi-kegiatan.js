async function loadAbsensiKegiatanPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div class="flex flex-wrap items-center gap-4 mb-6">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Kegiatan</label>
          <select id="kegiatan-select" class="px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none">
            <option value="">Pilih Kegiatan</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
          <select id="kegiatan-class" onchange="loadKegiatanStudents()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none">
            <option value="">Pilih Kelas</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
          <input type="date" id="kegiatan-date" value="${getToday()}" onchange="loadKegiatanStudents()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none">
        </div>
      </div>

      <div id="kegiatan-list" class="space-y-2 mb-6">
        <p class="text-gray-400 text-sm">Pilih kegiatan dan kelas terlebih dahulu</p>
      </div>

      <div id="kegiatan-actions" class="hidden flex flex-wrap gap-3">
        <button onclick="selectAllKegiatan('hadir')" class="px-4 py-2 bg-green-100 text-green-700 rounded-xl text-sm font-medium hover:bg-green-200 transition">Semua Hadir</button>
        <button onclick="selectAllKegiatan('')" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition">Reset</button>
        <button onclick="submitKegiatan()" class="px-6 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition ml-auto">
          <i class="fas fa-paper-plane mr-1"></i>Submit & Kirim ke WhatsApp
        </button>
      </div>
    </div>
  `;

  try {
    const [kegiatan, classes] = await Promise.all([api('/kegiatan'), api('/classes')]);
    const kegSelect = document.getElementById('kegiatan-select');
    kegiatan.filter(k => k.active).forEach(k => { kegSelect.innerHTML += `<option value="${k.id}">${k.name}</option>`; });
    const classSelect = document.getElementById('kegiatan-class');
    classes.forEach(c => { classSelect.innerHTML += `<option value="${c.id}">${c.name}</option>`; });
  } catch (err) { toast(err.message, 'error'); }
}

async function loadKegiatanStudents() {
  const classId = document.getElementById('kegiatan-class').value;
  const kegiatanId = document.getElementById('kegiatan-select').value;
  const date = document.getElementById('kegiatan-date').value;
  const list = document.getElementById('kegiatan-list');
  const actions = document.getElementById('kegiatan-actions');

  if (!classId || !kegiatanId) { list.innerHTML = '<p class="text-gray-400 text-sm">Pilih kegiatan dan kelas</p>'; actions.classList.add('hidden'); return; }

  try {
    const students = await api(`/students?class_id=${classId}`);
    list.innerHTML = students.length ? students.map((s, i) => `
      <div class="flex items-center gap-4 p-3 rounded-xl border border-gray-100">
        <span class="text-sm font-medium text-gray-700 w-48">${i + 1}. ${s.name}</span>
        <select class="kegiatan-status px-3 py-1.5 border rounded-lg text-sm" data-student="${s.id}">
          <option value="hadir">Hadir</option>
          <option value="izin">Izin</option>
          <option value="ghoib">Ghoib</option>
        </select>
        <input type="text" class="kegiatan-alasan px-3 py-1.5 border rounded-lg text-sm flex-1" data-student="${s.id}" placeholder="Alasan (jika izin)" style="display:none">
      </div>
    `).join('') : '<p class="text-gray-400 text-sm">Belum ada murid</p>';

    // Show/hide alasan on status change
    document.querySelectorAll('.kegiatan-status').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const alasan = document.querySelector(`.kegiatan-alasan[data-student="${e.target.dataset.student}"]`);
        alasan.style.display = e.target.value === 'izin' ? 'block' : 'none';
      });
    });

    if (students.length) actions.classList.remove('hidden');
    else actions.classList.add('hidden');
  } catch (err) { toast(err.message, 'error'); }
}

function selectAllKegiatan(status) {
  document.querySelectorAll('.kegiatan-status').forEach(sel => { if (status) sel.value = status; else sel.value = 'hadir'; });
}

async function submitKegiatan() {
  const classId = document.getElementById('kegiatan-class').value;
  const kegiatanId = document.getElementById('kegiatan-select').value;
  const date = document.getElementById('kegiatan-date').value;

  const attendance = [];
  document.querySelectorAll('.kegiatan-status').forEach(sel => {
    const alasan = document.querySelector(`.kegiatan-alasan[data-student="${sel.dataset.student}"]`);
    attendance.push({ student_id: sel.dataset.student, status: sel.value, alasan: alasan?.value || '' });
  });

  try {
    await api('/attendance/kegiatan', {
      method: 'POST',
      body: JSON.stringify({ class_id: classId, kegiatan_id: kegiatanId, date, attendance }),
    });
    toast('Absensi kegiatan berhasil disimpan & dikirim ke WhatsApp!');
  } catch (err) { toast(err.message, 'error'); }
}

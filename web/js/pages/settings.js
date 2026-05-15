async function loadSettingsPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="space-y-6">
      <!-- WhatsApp Group Settings -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-4"><i class="fab fa-whatsapp text-green-500 mr-2"></i>WhatsApp Group Mapping</h3>
        <p class="text-sm text-gray-500 mb-4">Atur grup WhatsApp untuk setiap kelas. Laporan absensi otomatis dikirim ke grup yang dipilih.</p>
        <div id="wa-groups-mapping" class="space-y-3">
          <p class="text-gray-400 text-sm">Memuat...</p>
        </div>
      </div>

      <!-- AI Settings -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-4"><i class="fas fa-robot text-blue-500 mr-2"></i>AI Chatbot</h3>
        <div class="space-y-3">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
            <textarea id="settings-ai-prompt" rows="3" class="w-full px-4 py-2 border rounded-xl text-sm"></textarea>
          </div>
          <button onclick="saveAISettings()" class="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition">
            <i class="fas fa-save mr-1"></i>Simpan
          </button>
        </div>
      </div>

      <!-- API URL -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-4"><i class="fas fa-server text-gray-500 mr-2"></i>API URL</h3>
        <div class="flex gap-2">
          <input type="text" id="settings-api-url" class="flex-1 px-4 py-2 border rounded-xl text-sm" value="${API_URL}">
          <button onclick="setApiUrl(document.getElementById('settings-api-url').value)" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm">Ubah</button>
        </div>
      </div>
    </div>
  `;

  await loadWAGroupsMapping();
  await loadSettingsData();
}

async function loadWAGroupsMapping() {
  const container = document.getElementById('wa-groups-mapping');
  try {
    const [classes, settings, waGroups] = await Promise.all([
      api('/classes'),
      api('/settings'),
      api('/settings/wa-groups').catch(() => []),
    ]);

    const currentMapping = settings.whatsapp_groups || {};

    container.innerHTML = classes.map(c => `
      <div class="flex items-center gap-4 p-3 border border-gray-100 rounded-xl">
        <span class="text-sm font-medium text-gray-700 w-32">${c.name}</span>
        <select onchange="saveWAGroup('${c.id}', this.value)" class="flex-1 px-3 py-2 border rounded-xl text-sm">
          <option value="">- Belum dipilih -</option>
          ${waGroups.map(g => `<option value="${g.jid}" ${currentMapping[c.id] === g.jid ? 'selected' : ''}>${g.name} (${g.participants})</option>`).join('')}
        </select>
        <span class="text-xs ${currentMapping[c.id] ? 'text-green-600' : 'text-gray-400'}">
          ${currentMapping[c.id] ? 'Terhubung' : 'Belum'}
        </span>
      </div>
    `).join('') || '<p class="text-gray-400 text-sm">Belum ada kelas. Buat kelas terlebih dahulu.</p>';

    if (waGroups.length === 0 && classes.length > 0) {
      container.innerHTML += '<p class="text-xs text-amber-600 mt-2"><i class="fas fa-exclamation-triangle mr-1"></i>WhatsApp Bot belum terhubung. Pastikan bot sudah running dan scan QR.</p>';
    }
  } catch (err) {
    container.innerHTML = `<p class="text-red-500 text-sm">${err.message}</p>`;
  }
}

async function saveWAGroup(classId, groupJid) {
  if (!groupJid) return;
  try {
    await api(`/settings/wa-group/${classId}`, {
      method: 'PUT',
      body: JSON.stringify({ group_jid: groupJid }),
    });
    toast('Grup WhatsApp berhasil diatur');
  } catch (err) { toast(err.message, 'error'); }
}

async function loadSettingsData() {
  try {
    const settings = await api('/settings');
    document.getElementById('settings-ai-prompt').value = settings.ai_system_prompt || '';
  } catch (_) {}
}

async function saveAISettings() {
  try {
    await api('/settings', {
      method: 'PUT',
      body: JSON.stringify({
        ai_system_prompt: document.getElementById('settings-ai-prompt').value,
      }),
    });
    toast('Pengaturan AI berhasil disimpan');
  } catch (err) { toast(err.message, 'error'); }
}

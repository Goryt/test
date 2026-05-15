// Dashboard Module

let currentUser = null;
let currentProfile = null;
let weeklyChart = null;
let calendarYear = new Date().getFullYear();
let calendarMonth = new Date().getMonth();

async function initDashboard() {
  // Check auth
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'index.html';
    return;
  }

  currentUser = session.user;

  // Load profile
  currentProfile = await getUserProfile(currentUser.id);
  const displayName = currentProfile?.full_name || currentUser.user_metadata?.full_name || 'Pengguna';

  // Set greeting
  const hour = new Date().getHours();
  let greeting = 'Assalamu\'alaikum';
  if (hour < 10) greeting += ', Selamat Pagi';
  else if (hour < 15) greeting += ', Selamat Siang';
  else if (hour < 18) greeting += ', Selamat Sore';
  else greeting += ', Selamat Malam';

  document.getElementById('greeting').textContent = `${greeting}, ${displayName}!`;
  document.getElementById('user-name').textContent = displayName;
  document.getElementById('today-date').textContent = formatDate(new Date());
  document.getElementById('attendance-date').textContent = formatDate(new Date());

  // Show admin link if admin
  if (currentProfile?.role === 'admin') {
    document.getElementById('admin-link').classList.remove('hidden');
    document.getElementById('admin-link').classList.add('flex');
  }

  // Render prayer cards
  await renderPrayerCards();

  // Load stats
  await loadStats();

  // Load weekly chart
  await loadWeeklyChart();

  // Load calendar
  await loadCalendar();

  // Load history
  await loadHistory();

  showLoading(false);
}

async function renderPrayerCards() {
  const container = document.getElementById('prayer-cards');
  const today = getToday();
  const attendance = await getAttendanceForDate(currentUser.id, today);
  const attendedPrayers = attendance.map(a => a.prayer);

  const colorMap = {
    indigo: { bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-600', activeBg: 'bg-indigo-500' },
    yellow: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-600', activeBg: 'bg-yellow-500' },
    orange: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-600', activeBg: 'bg-orange-500' },
    red: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-600', activeBg: 'bg-red-500' },
    purple: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-600', activeBg: 'bg-purple-500' },
  };

  container.innerHTML = PRAYERS.map(prayer => {
    const isAttended = attendedPrayers.includes(prayer.id);
    const colors = colorMap[prayer.color];

    return `
      <button onclick="markAttendance('${prayer.id}')"
        class="prayer-card group relative p-4 rounded-xl border-2 transition-all duration-300 ${
          isAttended
            ? `${colors.activeBg} border-transparent text-white shadow-lg`
            : `${colors.bg} ${colors.border} hover:shadow-md`
        }" data-prayer="${prayer.id}">
        <div class="flex sm:flex-col items-center sm:items-center gap-3 sm:gap-2">
          <div class="w-10 h-10 rounded-full ${isAttended ? 'bg-white/20' : 'bg-white'} flex items-center justify-center">
            <i class="fas ${prayer.icon} ${isAttended ? 'text-white' : colors.text}"></i>
          </div>
          <div class="text-left sm:text-center">
            <p class="font-semibold text-sm">${prayer.name}</p>
            <p class="text-xs ${isAttended ? 'text-white/80' : 'text-gray-400'}">${prayer.time}</p>
          </div>
          <div class="ml-auto sm:ml-0">
            ${isAttended
              ? '<i class="fas fa-check-circle text-xl text-white/90"></i>'
              : `<i class="far fa-circle text-xl ${colors.text} opacity-50"></i>`}
          </div>
        </div>
      </button>
    `;
  }).join('');
}

async function markAttendance(prayerId) {
  const today = getToday();
  const result = await toggleAttendance(currentUser.id, prayerId, today);

  if (result) {
    // Re-render prayer cards
    await renderPrayerCards();
    // Update stats
    await loadStats();
    // Update chart
    await loadWeeklyChart();
    // Update calendar
    await loadCalendar();
    // Update history
    await loadHistory();
  }
}

async function loadStats() {
  const stats = await getAttendanceStats(currentUser.id);

  document.getElementById('stat-today').textContent = `${stats.today}/5`;
  document.getElementById('stat-week').textContent = `${stats.week}/${stats.maxWeek}`;
  document.getElementById('stat-month').textContent = `${stats.monthPercent}%`;
  document.getElementById('stat-streak').textContent = `${stats.streak}`;
}

async function loadWeeklyChart() {
  const chartData = await getWeeklyChartData(currentUser.id);

  const ctx = document.getElementById('weekly-chart').getContext('2d');

  if (weeklyChart) weeklyChart.destroy();

  weeklyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartData.labels,
      datasets: [{
        label: 'Sholat',
        data: chartData.data,
        backgroundColor: chartData.data.map(v =>
          v === 5 ? '#10b981' : v >= 3 ? '#fbbf24' : v >= 1 ? '#f97316' : '#e5e7eb'
        ),
        borderRadius: 8,
        barThickness: 32,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.raw}/5 sholat`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 5,
          ticks: {
            stepSize: 1,
            callback: (val) => `${val}/5`
          },
          grid: { color: '#f3f4f6' },
        },
        x: {
          grid: { display: false },
        }
      }
    }
  });
}

async function loadCalendar() {
  const calendarData = await getMonthlyCalendarData(currentUser.id, calendarYear, calendarMonth);

  document.getElementById('calendar-month').textContent =
    `${MONTHS_ID[calendarMonth]} ${calendarYear}`;

  const grid = document.getElementById('calendar-grid');
  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const lastDate = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const today = getToday();

  // Day headers
  let html = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(d =>
    `<div class="text-center text-xs font-medium text-gray-400 py-1">${d}</div>`
  ).join('');

  // Empty cells before first day
  const adjustedFirst = firstDay === 0 ? 0 : firstDay;
  for (let i = 0; i < adjustedFirst; i++) {
    html += '<div></div>';
  }

  // Day cells
  for (let d = 1; d <= lastDate; d++) {
    const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const count = calendarData[dateStr] || 0;
    const isToday = dateStr === today;

    let bgColor = 'bg-gray-100';
    if (count === 5) bgColor = 'bg-green-500 text-white';
    else if (count >= 3) bgColor = 'bg-green-300';
    else if (count >= 1) bgColor = 'bg-yellow-300';

    html += `
      <div class="text-center py-1">
        <span class="inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-medium
          ${bgColor} ${isToday ? 'ring-2 ring-primary ring-offset-1' : ''}"
          title="${count}/5 sholat">${d}</span>
      </div>
    `;
  }

  grid.innerHTML = html;
}

function changeMonth(delta) {
  calendarMonth += delta;
  if (calendarMonth > 11) {
    calendarMonth = 0;
    calendarYear++;
  } else if (calendarMonth < 0) {
    calendarMonth = 11;
    calendarYear--;
  }
  loadCalendar();
}

async function loadHistory() {
  const history = await getRecentHistory(currentUser.id, 7);
  const tbody = document.getElementById('history-table');

  tbody.innerHTML = history.map(day => `
    <tr class="border-b border-gray-50 hover:bg-gray-50">
      <td class="py-3 text-gray-700">${formatDateShort(day.date)}</td>
      ${PRAYERS.map(p => `
        <td class="py-3 text-center">
          ${day.prayers[p.id]
            ? '<i class="fas fa-check-circle text-green-500"></i>'
            : '<i class="fas fa-minus-circle text-gray-300"></i>'}
        </td>
      `).join('')}
      <td class="py-3 text-center">
        <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-bold ${
          day.total === 5 ? 'bg-green-100 text-green-700' :
          day.total >= 3 ? 'bg-yellow-100 text-yellow-700' :
          day.total >= 1 ? 'bg-orange-100 text-orange-700' :
          'bg-gray-100 text-gray-500'
        }">${day.total}/5</span>
      </td>
    </tr>
  `).join('');
}

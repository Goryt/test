// Attendance Module

async function getAttendanceForDate(userId, date) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date);

  if (error) {
    console.error('Get attendance error:', error);
    return [];
  }
  return data || [];
}

async function getAttendanceRange(userId, startDate, endDate) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('user_id', userId)
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date', { ascending: true });

  if (error) {
    console.error('Get attendance range error:', error);
    return [];
  }
  return data || [];
}

async function toggleAttendance(userId, prayerId, date) {
  // Check if already marked
  const { data: existing, error: checkError } = await supabase
    .from('attendance')
    .select('id')
    .eq('user_id', userId)
    .eq('prayer', prayerId)
    .eq('date', date)
    .maybeSingle();

  if (checkError) {
    console.error('Check attendance error:', checkError);
    return null;
  }

  if (existing) {
    // Remove attendance
    const { error } = await supabase
      .from('attendance')
      .delete()
      .eq('id', existing.id);

    if (error) {
      console.error('Delete attendance error:', error);
      return null;
    }
    return { action: 'removed' };
  } else {
    // Add attendance
    const { data, error } = await supabase
      .from('attendance')
      .insert({
        user_id: userId,
        prayer: prayerId,
        date: date,
        status: 'hadir',
      })
      .select()
      .single();

    if (error) {
      console.error('Insert attendance error:', error);
      return null;
    }
    return { action: 'added', data };
  }
}

async function getAttendanceStats(userId) {
  const today = getToday();
  const startOfWeek = getStartOfWeek();
  const startOfMonth = getStartOfMonth();

  // Today's attendance
  const todayData = await getAttendanceForDate(userId, today);
  const todayCount = todayData.length;

  // Week's attendance
  const weekData = await getAttendanceRange(userId, startOfWeek, today);
  const weekCount = weekData.length;

  // Calculate days in current week so far
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysInWeek = dayOfWeek === 0 ? 7 : dayOfWeek;
  const maxWeek = daysInWeek * 5;

  // Month's attendance
  const monthData = await getAttendanceRange(userId, startOfMonth, today);
  const monthCount = monthData.length;
  const dayOfMonth = now.getDate();
  const maxMonth = dayOfMonth * 5;
  const monthPercent = maxMonth > 0 ? Math.round((monthCount / maxMonth) * 100) : 0;

  // Streak calculation
  const streak = await calculateStreak(userId);

  return {
    today: todayCount,
    week: weekCount,
    maxWeek,
    monthPercent,
    streak,
    todayData,
    weekData,
    monthData,
  };
}

async function calculateStreak(userId) {
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    const dayAttendance = await getAttendanceForDate(userId, dateStr);
    if (dayAttendance.length === 5) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }

  return streak;
}

async function getWeeklyChartData(userId) {
  const labels = [];
  const data = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    labels.push(DAYS_ID[date.getDay()].substring(0, 3));
    const dayAttendance = await getAttendanceForDate(userId, dateStr);
    data.push(dayAttendance.length);
  }

  return { labels, data };
}

async function getMonthlyCalendarData(userId, year, month) {
  const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const data = await getAttendanceRange(userId, startDate, endDate);

  // Group by date
  const grouped = {};
  data.forEach(record => {
    if (!grouped[record.date]) grouped[record.date] = 0;
    grouped[record.date]++;
  });

  return grouped;
}

async function getRecentHistory(userId, days = 7) {
  const today = new Date();
  const history = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    const dayAttendance = await getAttendanceForDate(userId, dateStr);
    const prayers = {};
    dayAttendance.forEach(record => {
      prayers[record.prayer] = true;
    });

    history.push({
      date: dateStr,
      prayers,
      total: dayAttendance.length,
    });
  }

  return history;
}

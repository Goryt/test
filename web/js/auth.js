// Authentication Module

function showAlert(alertId, message, type = 'error') {
  const alert = document.getElementById(alertId);
  if (!alert) return;
  alert.className = `mb-4 p-3 rounded-lg text-sm ${
    type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' :
    type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' :
    'bg-blue-50 text-blue-700 border border-blue-200'
  }`;
  alert.textContent = message;
  alert.classList.remove('hidden');
  setTimeout(() => alert.classList.add('hidden'), 5000);
}

function showLoading(show = true) {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) {
    if (show) overlay.classList.remove('hidden');
    else overlay.classList.add('hidden');
  }
}

async function checkAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  if (session && (currentPage === 'index.html' || currentPage === 'register.html' || currentPage === '')) {
    window.location.href = 'dashboard.html';
  } else if (!session && currentPage !== 'index.html' && currentPage !== 'register.html' && currentPage !== '') {
    window.location.href = 'index.html';
  }
}

async function login(email, password) {
  showLoading(true);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      showAlert('login-alert', error.message === 'Invalid login credentials'
        ? 'Email atau password salah!'
        : error.message, 'error');
      showLoading(false);
      return;
    }

    window.location.href = 'dashboard.html';
  } catch (err) {
    showAlert('login-alert', 'Terjadi kesalahan. Coba lagi.', 'error');
    showLoading(false);
  }
}

async function register(name, phone, email, password) {
  showLoading(true);
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          phone_number: phone,
        }
      }
    });

    if (error) {
      showAlert('register-alert', error.message, 'error');
      showLoading(false);
      return;
    }

    // Create profile record
    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        full_name: name,
        phone_number: phone,
        role: 'user',
      });

      if (profileError) {
        console.error('Profile creation error:', profileError);
      }
    }

    showAlert('register-alert', 'Registrasi berhasil! Silakan cek email untuk verifikasi, atau langsung login.', 'success');
    showLoading(false);

    setTimeout(() => {
      window.location.href = 'index.html';
    }, 2000);
  } catch (err) {
    showAlert('register-alert', 'Terjadi kesalahan. Coba lagi.', 'error');
    showLoading(false);
  }
}

async function logout() {
  showLoading(true);
  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

async function getUserProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Get profile error:', error);
    return null;
  }
  return data;
}

# 🕌 Absensi Sholat

Sistem absensi sholat 5 waktu berbasis website yang terintegrasi dengan WhatsApp Bot.

## Fitur

### Website (Netlify)
- Login & Registrasi pengguna
- Dashboard absensi sholat 5 waktu (Subuh, Dzuhur, Ashar, Maghrib, Isya)
- Statistik harian, mingguan, dan bulanan
- Kalender absensi dengan warna indikator
- Grafik statistik mingguan (Chart.js)
- Streak counter untuk motivasi
- Riwayat absensi terbaru
- Halaman profil pengguna
- Admin panel untuk monitoring semua pengguna
- Responsive design (mobile-friendly)

### WhatsApp Bot (Pterodactyl)
- Pengingat otomatis setiap waktu sholat
- Cek status absensi via chat (`!status`)
- Laporan mingguan via chat (`!laporan`)
- Ringkasan harian otomatis (jam 21:00 WIB)

## Arsitektur

```
┌─────────────────┐     ┌──────────────┐     ┌─────────────────┐
│   Website       │     │   Supabase   │     │  WhatsApp Bot   │
│   (Netlify)     │────▶│  (Database)  │◀────│  (Pterodactyl)  │
│                 │     │              │     │                 │
│  - HTML/CSS/JS  │     │  - Auth      │     │  - Node.js      │
│  - Tailwind CSS │     │  - PostgreSQL│     │  - Baileys      │
│  - Chart.js     │     │  - RLS       │     │  - node-cron    │
└─────────────────┘     └──────────────┘     └─────────────────┘
```

## Struktur Folder

```
absensi-sholat/
├── web/                          # Frontend Website
│   ├── index.html                # Halaman login
│   ├── register.html             # Halaman registrasi
│   ├── dashboard.html            # Dashboard utama
│   ├── profile.html              # Halaman profil
│   ├── admin.html                # Admin panel
│   ├── css/
│   │   └── style.css             # Custom styles
│   ├── js/
│   │   ├── config.js             # Konfigurasi (Supabase URL, dll)
│   │   ├── supabase-client.js    # Inisialisasi Supabase client
│   │   ├── auth.js               # Modul autentikasi
│   │   ├── attendance.js         # Modul absensi
│   │   └── dashboard.js          # Modul dashboard
│   ├── netlify.toml              # Konfigurasi Netlify
│   └── _redirects                # Netlify redirects
├── bot/                          # WhatsApp Bot
│   ├── index.js                  # Entry point bot
│   ├── config.js                 # Konfigurasi bot
│   ├── package.json              # Dependencies
│   ├── handlers/
│   │   ├── message.js            # Handler pesan
│   │   └── reminder.js           # Handler pengingat
│   ├── utils/
│   │   └── supabase.js           # Supabase client untuk bot
│   └── pterodactyl/
│       └── egg-absensi-sholat-bot.json  # Pterodactyl egg config
├── database/
│   └── schema.sql                # SQL schema untuk Supabase
├── .gitignore
└── README.md
```

## Setup

### 1. Setup Supabase

1. Buat akun di [supabase.com](https://supabase.com)
2. Buat project baru
3. Buka **SQL Editor** → **New Query**
4. Copy-paste isi file `database/schema.sql` dan jalankan
5. Catat **Project URL** dan **anon/public key** dari **Settings** → **API**

### 2. Deploy Website ke Netlify

1. Fork/clone repository ini
2. Edit `web/js/config.js`:
   ```javascript
   const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
   const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
   ```
3. Di [Netlify](https://netlify.com):
   - **Add new site** → **Import an existing project**
   - Hubungkan repository GitHub
   - **Base directory**: `web`
   - **Publish directory**: `web`
   - Klik **Deploy site**

### 3. Setup Bot di Pterodactyl

#### Opsi A: Import Egg
1. Di Pterodactyl Admin Panel, buka **Nests** → **Import Egg**
2. Upload file `bot/pterodactyl/egg-absensi-sholat-bot.json`
3. Buat server baru menggunakan egg tersebut
4. Isi variabel:
   - **Supabase URL**: URL project Supabase
   - **Supabase Service Key**: Service Role Key (dari Supabase Settings → API)

#### Opsi B: Manual Setup
1. Buat server Node.js 20 di Pterodactyl
2. Upload folder `bot/` ke server
3. Set environment variables:
   ```
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_KEY=YOUR_SERVICE_ROLE_KEY
   ```
4. Install dependencies: `npm install`
5. Start: `npm start`
6. Scan QR Code yang muncul di console dengan WhatsApp

### 4. Jadikan User Sebagai Admin

Jalankan query berikut di Supabase SQL Editor:
```sql
UPDATE profiles SET role = 'admin' WHERE id = 'USER_UUID_DISINI';
```

Untuk mendapatkan UUID user, jalankan:
```sql
SELECT id, full_name, phone_number FROM profiles;
```

## Perintah Bot WhatsApp

| Perintah | Deskripsi |
|----------|-----------|
| `!status` | Cek absensi sholat hari ini |
| `!laporan` | Laporan absensi mingguan |
| `!info` | Informasi tentang bot |
| `!help` | Tampilkan daftar perintah |

## Pengingat Otomatis

Bot akan mengirim pengingat otomatis pada waktu berikut (WIB):

| Sholat | Waktu Pengingat |
|--------|----------------|
| Subuh | 04:25 |
| Dzuhur | 11:55 |
| Ashar | 15:10 |
| Maghrib | 17:55 |
| Isya | 19:10 |

Ringkasan harian dikirim setiap jam 21:00 WIB.

## Teknologi

- **Frontend**: HTML5, Tailwind CSS, JavaScript (Vanilla)
- **Chart**: Chart.js
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **Bot**: Node.js, @whiskeysockets/baileys
- **Scheduler**: node-cron
- **Hosting Web**: Netlify
- **Hosting Bot**: Pterodactyl Panel

## Keamanan

- Row Level Security (RLS) di Supabase
- User hanya bisa akses data sendiri
- Admin bisa melihat data semua user
- Password di-hash oleh Supabase Auth
- Service Role Key hanya digunakan oleh bot (server-side)

## Lisensi

MIT License

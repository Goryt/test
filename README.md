# 🕌 Absensi Sholat - Sistem Absensi Terintegrasi WhatsApp

Sistem absensi murid berbasis web yang terintegrasi dengan **WhatsApp Bot** dan **Telegram Bot (dev only)**.

## ✨ Fitur

### Website Dashboard
- **Multi-role system**: Dev, Pengabsen, Murid, dan custom roles
- **Absensi Jamaah Dhuhur**: Pengabsen memilih murid yang hadir per kelas
- **Absensi Kegiatan**: Kegiatan custom yang bisa dibuat oleh admin
- **Absensi Khataman**: Murid mengisi sendiri kehadiran khataman
- **Management**: Kelola users, roles, murid, kelas, dan kegiatan
- **Laporan**: Report harian per kelas dan jenis absensi
- **Responsive design**: Tampilan mobile-friendly

### WhatsApp Bot
- **AI Chatbot**: Tag `@AI` di grup atau chat pribadi untuk bertanya
- **Auto-report**: Laporan absensi otomatis terkirim ke grup WhatsApp setelah submit
- **Format pesan**: Sesuai template (Hijriah date, daftar hadir/ghoib, pengabsen)
- **Commands**: `!status`, `!laporan`, `!info`, `!help`

### Telegram Bot (Dev Only)
- `/stats` - Statistik hari ini
- `/users` - Info users
- `/students` - Info murid
- `/classes` - Daftar kelas
- `/db_status` - Status database

## 🏗️ Arsitektur

```
┌──────────────────┐     ┌─────────────────────────┐
│   Website (Web)  │────▶│  Bot Server (Pterodactyl)│
│   Netlify/Static │ API │  ├── Express API         │
│                  │◀────│  ├── WhatsApp Bot        │
└──────────────────┘     │  ├── Telegram Bot        │
                         │  ├── SQLite (absensi)    │
                         │  └── JSON (users/config) │
                         └─────────────────────────┘
```

## 📂 Struktur

```
absensi-sholat/
├── web/                        # Frontend (deploy ke Netlify)
│   ├── index.html              # Halaman login + setup awal
│   ├── dashboard.html          # Dashboard utama (SPA-like)
│   ├── css/style.css           # Custom styles
│   ├── js/
│   │   ├── config.js           # Konfigurasi API URL
│   │   ├── app.js              # Router & layout controller
│   │   └── pages/              # Page modules
│   │       ├── home.js
│   │       ├── absensi-jamaah.js
│   │       ├── absensi-kegiatan.js
│   │       ├── absensi-khataman.js
│   │       ├── manage-users.js
│   │       ├── manage-students.js
│   │       ├── manage-classes.js
│   │       ├── manage-kegiatan.js
│   │       ├── manage-roles.js
│   │       ├── settings.js
│   │       └── reports.js
│   ├── netlify.toml
│   └── _redirects
├── bot/                        # Backend + Bot (Pterodactyl)
│   ├── index.js                # Entry point
│   ├── config.js               # Konfigurasi
│   ├── package.json
│   ├── api/                    # REST API (Express)
│   │   ├── server.js
│   │   ├── middleware.js       # JWT auth + permission check
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── roles.js
│   │   ├── students.js
│   │   ├── classes.js
│   │   ├── kegiatan.js
│   │   ├── attendance.js       # 3 jenis absensi + auto WA report
│   │   └── settings.js
│   ├── whatsapp/               # WhatsApp Bot
│   │   ├── bot.js              # Baileys connection
│   │   ├── handler.js          # Message handler + commands
│   │   ├── ai-chat.js          # AI chatbot (Groq)
│   │   └── queries.js          # Status/report queries
│   ├── telegram/               # Telegram Bot
│   │   └── bot.js
│   ├── database/
│   │   └── init.js             # SQLite schema
│   ├── utils/
│   │   ├── json-store.js       # JSON CRUD (users, roles, dll)
│   │   ├── hijriah.js          # Konversi tanggal Hijriah
│   │   └── formatter.js        # Format pesan WA
│   └── pterodactyl/
│       └── egg-absensi-sholat-bot.json
├── .gitignore
└── README.md
```

## 🚀 Setup

### 1. Setup Bot Server (Pterodactyl)

#### Via Pterodactyl Egg:
1. Import `bot/pterodactyl/egg-absensi-sholat-bot.json` di admin panel
2. Buat server baru dengan egg tersebut
3. Isi environment variables:
   - `API_PORT`: Port API (default: 3000)
   - `JWT_SECRET`: String random untuk JWT (wajib diganti!)
   - `AI_API_KEY`: API key dari [console.groq.com](https://console.groq.com) (gratis, untuk AI chatbot)
   - `TELEGRAM_TOKEN`: Token dari @BotFather (opsional)

#### Manual:
```bash
cd bot
npm install
# Set environment variables
export JWT_SECRET="ganti-dengan-string-random-panjang"
export AI_API_KEY="gsk_xxxxx"  # dari console.groq.com
export API_PORT=3000
npm start
```

4. **Scan QR Code WhatsApp** yang muncul di console
5. Catat URL API server (contoh: `http://your-server:3000/api`)

### 2. Setup Website (Netlify)

1. Fork/clone repository ini
2. Di Netlify:
   - Connect repository
   - **Base directory**: `web`
   - **Publish directory**: `web`
3. Buka website → Klik **"Konfigurasi API"** di bawah form login
4. Masukkan API URL dari bot server (contoh: `http://your-server:3000/api`)
5. Klik **"Buat Akun Dev"** (hanya muncul pertama kali)

### 3. Setup Awal Sistem

Setelah login sebagai Dev:

1. **Kelola Kelas** → Buat kelas (contoh: 10A, 10B, 11A)
2. **Kelola Murid** → Tambah murid atau import massal per kelas
3. **Kelola Role** → Buat role custom jika perlu (atau pakai bawaan)
4. **Kelola User** → Buat akun untuk pengabsen dan murid
   - Akun murid: pilih role "Murid" dan link ke data murid
   - Akun pengabsen: pilih role "Pengabsen"
5. **Kelola Kegiatan** → Buat daftar kegiatan yang perlu diabsen
6. **Pengaturan** → Set grup WhatsApp untuk setiap kelas

## 📱 Cara Pakai

### Absensi Jamaah Dhuhur (Pengabsen)
1. Login → Absensi Jamaah → Pilih kelas & tanggal
2. Centang murid yang hadir → Submit
3. Laporan otomatis terkirim ke grup WhatsApp kelas

### Absensi Khataman (Murid)
1. Login → Absensi Khataman
2. Pilih status: Hadir / Izin (+ alasan)
3. Submit → Laporan terkirim ke grup kelas

### WhatsApp Bot
- **Di grup**: Tag `@AI tolong kirim datanya` untuk AI chatbot
- **Chat pribadi**: Langsung kirim pesan untuk AI chat
- **Commands**: `!status`, `!laporan`, `!info`, `!help`

## 🔧 Role System

| Role | Akses |
|------|-------|
| **Dev** | Semua fitur (manage users/roles/students/classes/kegiatan, settings) |
| **Pengabsen** | Absensi jamaah, absensi kegiatan, lihat laporan |
| **Murid** | Absensi khataman (self-fill), lihat data sendiri |
| Custom | Sesuai permission yang diatur Dev |

## 💾 Penyimpanan Data

| Data | Storage | Alasan |
|------|---------|--------|
| Users, Roles | JSON | Simpel, sesuai permintaan |
| Students, Classes | JSON | Data master, jarang berubah |
| Kegiatan, Settings | JSON | Konfigurasi |
| Attendance (3 jenis) | SQLite | Relational, query-friendly |

## 🤖 AI Chatbot

Bot menggunakan **Groq API** (gratis) dengan model LLaMA. Untuk mengaktifkan:
1. Buat akun di [console.groq.com](https://console.groq.com)
2. Buat API key
3. Set `AI_API_KEY` di environment variables bot

## 📋 Format Pesan WhatsApp

### Laporan Jamaah
```
*Assalamu'alaikum*
*Subhanallah Alhamdulillah Astaghfirullah*

🚨Data absensi jamaah Kelas {kelas} pada {tanggal} / {hijriah} :

1. Nama murid
2. ...

Jumlah murid {total}
Total Hadir : {hadir}
Total Ghoib : {ghoib}

Pengabsen : {nama}

Sekian Terimakasih 👋
```

### Laporan Khataman
```
*Assalamualaikum*
*Subhanallah Alhamdulillah Astaghfirullah*

🚨Data absensi Khataman {kelas} Pada {tanggal} / {hijriah} :

HADIR ✅ :
1. nama murid

IZIN ⚠️ :
1. NAMA :
   ALASAN :

TOTAL MURID: {total}
TOTAL MURID TANPA KETERANGAN : {tanpa_keterangan}
```

## 🛠️ Teknologi

- **Frontend**: HTML5, Tailwind CSS, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: SQLite (better-sqlite3) + JSON files
- **WhatsApp**: @whiskeysockets/baileys
- **Telegram**: node-telegram-bot-api
- **AI**: Groq SDK (LLaMA)
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Tanggal**: Hijriah converter built-in
- **Hosting**: Netlify (web), Pterodactyl (bot)

## 📄 Lisensi

MIT License

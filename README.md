# Trimora (Electron + Next.js)

Trimora desktop video editor built with **Electron** + **Next.js (App Router)** + **TypeScript** + **Tailwind**.  
Fitur fokus: timeline (video/audio), overlay (text/image), player preview, autosave proyek lokal, dan integrasi kontrol jendela desktop.

> ⚠️ Proyek masih tahap pengembangan. Lihat **Roadmap** untuk rencana berikutnya.

---

## ✨ Fitur Utama

- **Electron shell** dengan custom titlebar (minimize / toggle maximize / close) & single-instance.
- **Autosave Project** ke lokal (`userData/projects`) + restore project terakhir (local only, no cloud).
- **Daftar Projects** di halaman Home (grid), lanjutkan editing proyek yang ada.
- **Import media** (video/audio/image) via dialog/drag-n-drop.
- **Library → Timeline** drag-n-drop, dengan **badge “Added”** pada media yang sudah dipakai.
- **Timeline**
  - Track video/audio utama (primer) + beberapa lane **Overlay** (Text/Image) di atasnya.
  - Drag & move clip (snap ringan), zoom timeline + scrollbar sinkron.
  - Split clip (cut) di playhead, hapus (Delete), snapping ke batas split.
- **Player preview**
  - Play/Pause (Space), Fit/Full, Aspect Ratio (Original/16:9/9:16/1:1/4:3), Fullscreen (F).
  - Preview mengikuti playhead; klik timeline memindah playhead.
- **Audio**
  - **Master Mute/Unmute** + **Master Volume** (0..1).
- **Details Panel** (name/path/aspect/resolution/fps/import source).
- **IPC aman** via `preload.js` (`contextIsolation: true`, `nodeIntegration: false`).

---

## 🧱 Struktur Proyek

```
TRIMORA-UI/
├─ electron/
│  ├─ main.js        # Main process (window, IPC, dialogs, single instance)
│  └─ preload.js     # Bridge: expose Desktop API aman ke renderer
├─ src/
│  ├─ app/
│  │  ├─ page.tsx            # Home (projects list)
│  │  └─ editor/page.tsx     # Editor (EditorProvider + Shell)
│  └─ components/
│     ├─ Topbar.tsx
│     ├─ SidebarMain.tsx
│     ├─ HeroCreate.tsx
│     ├─ ProjectsSection.tsx
│     └─ editor/
│        ├─ EditorContext.tsx    # State global (media, clips, overlays, audio, autosave)
│        ├─ EditorHeader.tsx
│        ├─ MediaPanel.tsx
│        ├─ PlayerPanel.tsx
│        ├─ DetailsPanel.tsx
│        └─ TimelinePanel.tsx
├─ types/
│  └─ desktop.d.ts   # Tipe untuk window.Desktop (IPC API)
└─ public/
   └─ placeholder.png
```

**Desktop API (preload) singkat:**

- `minimize() / toggleMaximize() / close() / isMaximized() / onMaximizeChanged(cb)`
- `maximize() / unmaximize() / setBounds(b) / getState()`
- `openFiles()` → pilih file media (video/audio/image)
- `toFileUrl(path)` → `file://` URL untuk preview
- `projectPaths()` → lokasi `userData/projects`
- `saveProject(data)` / `loadProject(id?)` → autosave & restore

---

## 🧩 Prasyarat

- **Node.js 18+**
- NPM atau PNPM (opsional)

---

## 🚀 Menjalankan (Development)

> Default dev memuat Next di `http://localhost:3000`. `electron/main.js` akan memakai `process.env.NEXT_DEV_SERVER_URL || "http://localhost:3000"`.

Terminal A – jalankan Next:
```bash
npm install
npm run dev:next
# atau
npx next dev
```

Terminal B – jalankan Electron:
```bash
npm run dev:electron
# atau
npx electron .
```

Contoh `package.json` scripts (opsional, silakan sesuaikan):
```json
{
  "scripts": {
    "dev:next": "next dev",
    "dev:electron": "electron .",
    "dev": "concurrently \"next dev\" \"wait-on http://localhost:3000 && electron .\""
  },
  "devDependencies": {
    "concurrently": "^9.0.0",
    "wait-on": "^7.0.1"
  }
}
```

---

## 🏗️ Build (Static Export + Electron)

Proyek ini memakai **static export** untuk renderer:

```bash
# Build Next & export ke /out
npx next build && npx next export

# Jalankan Electron memuat file://
NODE_ENV=production npx electron .
```

> Packaging (installer) via **electron-builder** belum diset. Bisa ditambahkan nanti.

---

## 💾 Proyek & Autosave

- Semua metadata proyek disimpan di:
  - **`{Electron userData}/projects/`**
  - File `last.json` (atau per-ID) berisi state: nama, media list, clips, overlays, playhead, dll.
- Media **tidak disalin** ke folder proyek; tetap di lokasi asli (“Stay in original location”).
- Autosave:
  - Debounce ±500 ms saat ada perubahan (media/clip/overlay/playhead/volume/dll).
  - Saat aplikasi ditutup, renderer memanggil `window.__requestProjectSave?.()` agar state tersimpan.
- Halaman Home menampilkan daftar proyek tersimpan untuk dilanjutkan.

> Lokasi `userData`:
> - Windows: `C:\Users\<Nama>\AppData\Roaming\<NamaApp>`
> - macOS: `~/Library/Application Support/<NamaApp>`
> - Linux: `~/.config/<NamaApp>`

---

## 🎮 Cara Pakai Singkat

1. Dari **Home**, klik **Create project** → pindah ke **Editor** (auto maximize).
2. **Import media** dari panel **Media** (dialog/drag-n-drop).
3. **Drag** media ke **Timeline**:
   - Track utama: video/audio (primer).
   - Track overlay: text/image di atas track utama (bisa menumpuk di lane berbeda).
4. **Split** clip di playhead (cut), **Delete** untuk hapus.
5. Atur **Mute/Volume** master dari toolbar timeline.
6. **Preview** dengan **Space** / tombol Play. Ratio bisa diubah (Original/16:9/9:16/1:1/4:3). **F** untuk fullscreen.
7. Tutup aplikasi → **Autosave** jalan. Buka lagi, proyek tetap ada.

---

## ⌨️ Shortcuts

- **Space** — Play/Pause preview.
- **Delete** — Hapus clip/overlay yang terpilih.
- **F** — Fullscreen preview.
- **Klik Timeline** — Pindah playhead.
- **Drag media** dari Library → Timeline.
- **Zoom slider** — Zoom horizontal timeline.
- **Drag overlay di preview** — Pindah posisi X/Y overlay (0..1).

---

## 🛠️ Troubleshooting

- **Window kosong saat dev**  
  Pastikan `next dev` aktif di **http://localhost:3000**. Atau set environment:
  ```bash
  NEXT_DEV_SERVER_URL=http://localhost:3000 npx electron .
  ```
- **Media tidak bisa diputar**  
  Pastikan codec didukung Chromium (H.264/MP4, WebM, MP3/WAV).
- **Preview audio patah-patah**  
  Turunkan beban UI (zoom kecil), nonaktifkan overlay berat untuk testing, atur **masterVolume**.
- **Drag ke timeline jatuh offset**  
  Pastikan posisi drop dihitung relatif area track (tanpa gutter kiri). Implementasi terbaru memperbaiki hal ini.

---

## 🔐 Keamanan Renderer

- `contextIsolation: true`
- `nodeIntegration: false`
- Semua akses Node/FS via **`preload.js`** (`window.Desktop.*`)

---

## 🗺️ Roadmap

- [ ] Audio per-clip (gain, mute) + detach audio dari video.
- [ ] Pengelolaan multi project (rename/duplicate/delete permanen).
- [ ] Ekspor video (FFmpeg).
- [ ] Undo/Redo stack.
- [ ] Markers, ripple edit, snap yang lebih solid.
- [ ] Packaging (electron-builder).

---

## 🤝 Kontribusi

PR & issue dipersilakan:
1. Fork & buat branch fitur/bugfix.
2. Tambah/ubah test ringan bila perlu.
3. Jelaskan perubahan di PR + screenshot/gif singkat.

---

## 📄 Lisensi

MIT © 2025

export type Locale = "id" | "en";

export interface FeatureGroup {
  readonly code: string;
  readonly title: string;
  readonly items: readonly string[];
}

export interface PrivacyRow {
  readonly label: string;
  readonly detail: string;
}

export interface SiteContent {
  readonly nav: {
    readonly home: string;
    readonly features: string;
    readonly privacy: string;
    readonly install: string;
    readonly mainNavAria: string;
    readonly langToggleAria: string;
  };
  readonly hero: {
    readonly subtitle: string;
    readonly metaOffline: string;
    readonly ctaPrimary: string;
    readonly ctaSecondary: string;
  };
  readonly features: {
    readonly sectionNumber: string;
    readonly heading: string;
    readonly intro: string;
    readonly groups: readonly [
      FeatureGroup,
      FeatureGroup,
      FeatureGroup,
      FeatureGroup,
    ];
    readonly limitations: {
      readonly heading: string;
      readonly items: readonly string[];
    };
  };
  readonly privacy: {
    readonly sectionNumber: string;
    readonly heading: string;
    readonly intro: string;
    readonly neverUsed: {
      readonly title: string;
      readonly zeroBadge: string;
      readonly items: readonly PrivacyRow[];
    };
    readonly limitedAccess: {
      readonly title: string;
      readonly items: readonly PrivacyRow[];
      readonly androidxNote: string;
    };
    readonly transparentNotes: {
      readonly title: string;
      readonly items: readonly string[];
    };
    readonly sha256: {
      readonly title: string;
      readonly copyLabel: string;
      readonly copiedLabel: string;
      readonly manualFallback: string;
    };
  };
  readonly install: {
    readonly sectionNumber: string;
    readonly heading: string;
    readonly description: string;
    readonly downloadCta: string;
    readonly sourceCta: string;
    readonly upgradeNote: {
      readonly title: string;
      readonly body: string;
    };
  };
  readonly footer: {
    readonly licenseLabel: string;
    readonly githubLabel: string;
  };
}

export const CONTENT: Record<Locale, SiteContent> = {
  id: {
    nav: {
      home: "Beranda",
      features: "Fitur",
      privacy: "Privasi",
      install: "Pasang",
      mainNavAria: "Navigasi bagian halaman",
      langToggleAria: "Ganti bahasa antara Indonesia dan Inggris",
    },
    hero: {
      subtitle:
        "Aplikasi catatan tulisan tangan dan PDF untuk tablet Android. Ringan, tanpa akun, seluruh data tetap di perangkat Anda.",
      metaOffline: "100% Offline",
      ctaPrimary: "Pasang APK",
      ctaSecondary: "Lihat fitur",
    },
    features: {
      sectionNumber: "01",
      heading: "Dirancang untuk menulis tanpa gangguan",
      intro:
        "Dibangun secara native dengan Kotlin, Jetpack Compose, dan Room untuk menjaga tulisan terasa langsung di atas kertas digital.",
      groups: [
        {
          code: "01",
          title: "Alat Tulis & Kanvas",
          items: [
            "Pena peka tekanan, Pensil bertekstur (Kepekatan 20–100%), Stabilo, dan Kaligrafi.",
            "Penghapus Goresan utuh atau Standar sebagian, 3 preset ukuran + slider, dan 8 warna favorit atau kode Hex.",
            "Bentuk otomatis: tahan ujung pena 0,5 detik untuk merapikan garis lurus, persegi, elips, atau segitiga.",
            "Lasso (pindah, ubah warna, duplikat, ubah ukuran goresan utuh, salin-tempel internal), kotak teks, dan foto (maks. 100 objek per halaman).",
            "Batalkan/Ulangi hingga 100 langkah dan simpan otomatis tanpa tombol simpan.",
          ],
        },
        {
          code: "02",
          title: "Buku & Organisasi",
          items: [
            "Tab notebook aktif diingat, folder 1 tingkat, Favorit, Sampah (dengan Urungkan & konfirmasi hapus permanen), dan Cari judul.",
            "40 cover bawaan atau foto sendiri, ditambah gestur tahan lalu seret-lepas untuk menata folder.",
            "7 ukuran kertas (A7–A3, Letter, Tabloid), tegak atau mendatar, serta 6 warna kertas termasuk gelap (tinta gelap otomatis ditampilkan terang).",
            "9 template kertas (Polos, Titik, Bergaris, Kotak, Cornell, Legal, Satu kolom, Planner, Daftar tugas) dengan jarak garis 3–20 mm, bookmark, dan ganti tipe kertas per halaman.",
          ],
        },
        {
          code: "03",
          title: "Stylus & Gestur",
          items: [
            "Hanya stylus yang menulis; satu jari untuk menggeser halaman dan dua jari cubit untuk zoom 50–500%.",
            "Palm rejection aktif selama pena menempel hingga 0,5 detik sesudahnya.",
            "Tombol samping Xiaomi Focus Pen berganti antara pena dan penghapus (ujung penghapus stylus lain juga didukung).",
            "Gestur back bertingkat untuk menutup panel, keluar folder, atau kembali ke beranda.",
          ],
        },
        {
          code: "04",
          title: "PDF & Cadangan",
          items: [
            "Impor file PDF sebagai latar halaman yang dapat langsung ditulisi.",
            "Ekspor seluruh notebook atau halaman terpilih ke PDF 200 DPI, atau bagikan lewat menu sistem Android.",
            "Cadangan manual .zip dan cadangan otomatis (paling sering sekali per 24 jam saat aplikasi ditinggalkan, menyimpan 7 file terbaru) ke folder pilihan pengguna tanpa izin penyimpanan.",
          ],
        },
      ],
      limitations: {
        heading: "Batasan yang jujur",
        items: [
          "Hanya untuk Android 10+ (dirancang utama untuk Xiaomi Pad 6S Pro & Focus Pen) dan belum tersedia di Play Store.",
          "Tanpa sinkronisasi cloud, akun pengguna, atau kolaborasi lintas perangkat.",
          "Pencarian hanya mencakup judul notebook, belum dapat mencari isi tulisan tangan.",
          "Tombol samping stylus khusus dikenali dari nama perangkat \"Xiaomi Focus Pen Mouse\".",
          "Lasso khusus untuk goresan (tidak dapat diputar, tidak mengenai teks/foto, ubah ukuran hanya untuk goresan utuh, dan clipboard hilang saat aplikasi ditutup sistem).",
          "Ekspor PDF dirender sebagai gambar 200 DPI sehingga teks tidak dapat diseleksi atau dicari; latar PDF impor tampak agak lunak pada zoom tinggi.",
          "Mesin tinta androidx.ink masih berada pada versi alpha dan dikunci di proyek.",
        ],
      },
    },
    privacy: {
      sectionNumber: "02",
      heading: "Data tetap di perangkat Anda",
      intro:
        "Semua akses sistem dapat diaudit langsung di AndroidManifest.xml. Tidak ada izin tersembunyi, pelacak, atau koneksi server.",
      neverUsed: {
        title: "Tidak Pernah Digunakan",
        zeroBadge: "0",
        items: [
          {
            label: "Izin Internet",
            detail: "Tidak ada android.permission.INTERNET di manifest aplikasi.",
          },
          {
            label: "Izin Runtime",
            detail: "Tanpa akses kamera, penyimpanan massal, lokasi, mikrofon, atau kontak.",
          },
          {
            label: "Akun & Cloud",
            detail: "Tidak ada login, server jarak jauh, atau sinkronisasi latar belakang.",
          },
          {
            label: "Analitik & Iklan",
            detail: "Tanpa SDK pelacakan, telemetri penggunaan, atau jaringan iklan.",
          },
        ],
      },
      limitedAccess: {
        title: "Akses Terbatas Atas Pilihan Pengguna",
        items: [
          {
            label: "Photo Picker Android",
            detail: "PickVisualMedia hanya membuka foto yang Anda pilih untuk cover atau halaman.",
          },
          {
            label: "Storage Access Framework (SAF)",
            detail:
              "OpenDocument, CreateDocument, dan OpenDocumentTree (dengan persistable URI khusus folder cadangan otomatis).",
          },
          {
            label: "FileProvider",
            detail:
              "Otoritas id.nulis.share (exported=\"false\"), khusus cache/share/ saat Bagikan; salinan lebih dari 1 hari dibersihkan saat Bagikan berikutnya.",
          },
          {
            label: "Penyimpanan Internal",
            detail:
              "Database Room SQLite, folder privat filesDir/, dan SharedPreferences(\"nulis\", MODE_PRIVATE).",
          },
        ],
        androidxNote:
          "Catatan manifest teknis AndroidX: komponen bawaan library menambahkan izin internal bertingkat signature DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION serta ProfileInstallReceiver dengan izin DUMP sistem.",
      },
      transparentNotes: {
        title: "Catatan transparan",
        items: [
          "File cadangan .zip tidak dienkripsi — simpan di lokasi tepercaya.",
          "android:allowBackup memakai setelan bawaan Android (true), belum dinonaktifkan eksplisit di manifest.",
          "Batas cadangan dan pemulihan: total 4 GiB, 1 GiB per PDF atau cover, 32 MiB per foto, 64 MiB goresan per halaman, dan maksimal 100.000 halaman.",
        ],
      },
      sha256: {
        title: "Verifikasi file APK",
        copyLabel: "Salin SHA-256",
        copiedLabel: "Tersalin",
        manualFallback: "Pilih & salin manual",
      },
    },
    install: {
      sectionNumber: "03",
      heading: "Mulai menulis di perangkat Anda",
      description:
        "Pasang langsung berkas APK rilis resmi di tablet Android Anda tanpa akun atau langganan.",
      downloadCta: "Download .apk",
      sourceCta: "Lihat Kode di GitHub",
      upgradeNote: {
        title: "Upgrade dari APK dengan kunci berbeda",
        body: "APK dengan kunci tanda tangan berbeda tidak dapat menimpa pemasangan lama. Buat cadangan .zip terlebih dahulu, hapus aplikasi lama, pasang APK baru, lalu pulihkan cadangan Anda.",
      },
    },
    footer: {
      licenseLabel: "Lisensi MIT",
      githubLabel: "GitHub",
    },
  },
  en: {
    nav: {
      home: "Top",
      features: "Features",
      privacy: "Privacy",
      install: "Install",
      mainNavAria: "Page section navigation",
      langToggleAria: "Switch language between Indonesian and English",
    },
    hero: {
      subtitle:
        "Handwriting and PDF notes for Android tablets. Lightweight, account-free, and stored entirely on your device.",
      metaOffline: "100% Offline",
      ctaPrimary: "Get the APK",
      ctaSecondary: "Explore features",
    },
    features: {
      sectionNumber: "01",
      heading: "Built for distraction-free writing",
      intro:
        "Built natively with Kotlin, Jetpack Compose, and Room to keep ink responsive and predictable on digital paper.",
      groups: [
        {
          code: "01",
          title: "Writing Tools & Canvas",
          items: [
            "Pressure-sensitive Pen, textured Pencil (Density 20–100%), Highlighter, and Calligraphy.",
            "Whole-Stroke or partial Standard eraser, 3 size presets + slider, and 8 favorite colors or Hex input.",
            "Auto-shapes: hold the stylus tip for 0.5 s to snap straight lines, rectangles, ellipses, or triangles.",
            "Lasso (move, recolor, duplicate, resize whole strokes, internal copy-paste), text boxes, and photos (up to 100 objects per page).",
            "100-step undo/redo history and automatic saving without a save button.",
          ],
        },
        {
          code: "02",
          title: "Notebooks & Organization",
          items: [
            "Active notebook tabs remembered across launches, 1-level folders, Favorites, Trash (with Undo & permanent delete confirmation), and title search.",
            "40 built-in covers or custom photos, plus press-and-drag gestures for folder organization.",
            "7 paper sizes (A7–A3, Letter, Tabloid), portrait or landscape, and 6 paper colors including dark paper (dark ink renders light automatically).",
            "9 paper templates (Blank, Dotted, Lined, Grid, Cornell, Legal, Single column, Planner, Checklist) with 3–20 mm spacing, bookmarks, and per-page paper type overrides.",
          ],
        },
        {
          code: "03",
          title: "Stylus & Gestures",
          items: [
            "Stylus-only writing; one finger pans the page and two-finger pinch zooms from 50–500%.",
            "Palm rejection stays active while the stylus touches the screen and for 0.5 s afterward.",
            "Xiaomi Focus Pen side button toggles between pen and eraser (other styluses with hardware eraser ends are supported).",
            "Layered back gesture navigation for closing panels, exiting folders, and returning home.",
          ],
        },
        {
          code: "04",
          title: "PDF & Backup",
          items: [
            "Import PDF files as writable page backgrounds.",
            "Export an entire notebook or selected pages to 200 DPI PDF, or share through the Android share sheet.",
            "Manual .zip backups and automatic backups (at most once every 24 hours when leaving the app, keeping the latest 7 files) to a user-selected folder with no storage permission.",
          ],
        },
      ],
      limitations: {
        heading: "Honest limitations",
        items: [
          "Android 10+ only (designed primarily for Xiaomi Pad 6S Pro & Focus Pen) and not yet on the Play Store.",
          "No cloud sync, user accounts, or cross-device collaboration.",
          "Search only matches notebook titles and does not index handwriting yet.",
          "Stylus side-button toggling specifically detects the \"Xiaomi Focus Pen Mouse\" device name.",
          "Lasso applies to strokes only (no rotation, does not affect text or photos, resize requires whole strokes, and internal clipboard clears when the OS closes the app).",
          "PDF export renders pages as 200 DPI images so text cannot be selected or searched; imported PDF backgrounds appear slightly soft at high zoom.",
          "The androidx.ink engine is still in alpha and version-pinned.",
        ],
      },
    },
    privacy: {
      sectionNumber: "02",
      heading: "Your data stays on your device",
      intro:
        "Every system capability is auditable directly in AndroidManifest.xml. There are no hidden permissions, trackers, or server calls.",
      neverUsed: {
        title: "Never Used",
        zeroBadge: "0",
        items: [
          {
            label: "Internet Permission",
            detail: "No android.permission.INTERNET declared in the app manifest.",
          },
          {
            label: "Runtime Permissions",
            detail: "No camera, broad storage, location, microphone, or contacts access.",
          },
          {
            label: "Accounts & Cloud",
            detail: "No sign-in, remote servers, or background synchronization.",
          },
          {
            label: "Analytics & Ads",
            detail: "No tracking SDKs, usage telemetry, or ad networks.",
          },
        ],
      },
      limitedAccess: {
        title: "Limited User-Initiated Access",
        items: [
          {
            label: "Android Photo Picker",
            detail: "PickVisualMedia grants access solely to images you explicitly pick for covers or pages.",
          },
          {
            label: "Storage Access Framework (SAF)",
            detail:
              "OpenDocument, CreateDocument, and OpenDocumentTree (with a persistable URI only for the auto-backup folder).",
          },
          {
            label: "FileProvider",
            detail:
              "Authority id.nulis.share (exported=\"false\"), scoped to cache/share/ when sharing; copies older than 1 day are cleared on the next share.",
          },
          {
            label: "Internal App Storage",
            detail:
              "Room SQLite database, private filesDir/, and SharedPreferences(\"nulis\", MODE_PRIVATE).",
          },
        ],
        androidxNote:
          "Technical AndroidX manifest note: bundled AndroidX libraries add the signature-level DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION and ProfileInstallReceiver with system DUMP permission.",
      },
      transparentNotes: {
        title: "Transparent notes",
        items: [
          "Backup .zip files are not encrypted — store them in a trusted location.",
          "android:allowBackup uses Android's default behavior (true) and has not yet been explicitly disabled in the manifest.",
          "Backup and restore limits: 4 GiB total, 1 GiB per PDF or cover, 32 MiB per photo, 64 MiB strokes per page, and up to 100,000 pages.",
        ],
      },
      sha256: {
        title: "Verify APK integrity",
        copyLabel: "Copy SHA-256",
        copiedLabel: "Copied",
        manualFallback: "Select & copy manually",
      },
    },
    install: {
      sectionNumber: "03",
      heading: "Start writing on your device",
      description:
        "Install the official release APK directly on your Android tablet with no account or subscription.",
      downloadCta: "Download .apk",
      sourceCta: "View Source on GitHub",
      upgradeNote: {
        title: "Upgrading from a differently signed APK",
        body: "APKs signed with different keys cannot overwrite an existing install. Export a .zip backup first, uninstall the old build, install the release APK, and restore your backup.",
      },
    },
    footer: {
      licenseLabel: "MIT License",
      githubLabel: "GitHub",
    },
  },
};

# AI APP STUDIO — Windows Desktop (Fase 1)

Aplikasi desktop Windows berbasis Electron, React, dan TypeScript. Installer Windows `.exe` dibangun oleh GitHub Actions di cloud.

## Fitur Fase 1
- Jendela desktop tersendiri, tidak perlu membuka Chrome.
- Form konfigurasi Supabase saat pertama kali dijalankan.
- Login dan pendaftaran melalui Supabase Auth.
- Dashboard, workspace, daftar proyek, dan pengaturan.
- Penyimpanan konfigurasi lokal dengan Electron safeStorage bila tersedia.
- Installer NSIS dengan shortcut Desktop dan Start Menu.

## Supabase
Masukkan Project URL dan Supabase publishable key (`sb_publishable_...`) saat aplikasi pertama kali dibuka. Jangan pernah memasukkan `service_role` atau secret key ke aplikasi desktop.

Skema yang digunakan:
- `workspaces`: id, name, slug, created_by, created_at
- `workspace_members`: workspace_id, user_id, role
- `projects`: id, workspace_id, name, description, created_by, created_at

RLS harus mengizinkan pengguna membuat workspace miliknya, menjadi anggota dengan role owner, dan mengelola proyek hanya pada workspace yang diikutinya.

## Build installer
Workflow **Build Windows Installer** berjalan otomatis saat push ke branch main dan dapat dijalankan manual dari tab Actions. Setelah selesai, unduh artifact `AI-APP-STUDIO-Windows-Installer` yang berisi file `.exe`.

Build dilakukan di runner Windows milik GitHub; pengguna tidak perlu memasang Node.js atau menjalankan PowerShell di komputernya.

## Batasan Fase 1
Fase ini menyiapkan desktop shell, autentikasi, workspace, dan manajemen proyek dasar. Fitur AI app generator belum aktif. Integrasi model AI harus dilakukan melalui backend aman; jangan menyimpan API key AI di aplikasi desktop.

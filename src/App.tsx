import { useEffect, useState } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Activity, AppWindow, Blocks, FolderKanban, Languages, LogOut, Plus, Settings, ShieldCheck, Sparkles } from "lucide-react";

type Config = { supabaseUrl: string; publishableKey: string };
type Project = { id: string; name: string; description: string | null; created_at: string };
export default function App() {
  const [config, setConfig] = useState<Config>({ supabaseUrl: "", publishableKey: "" });
  const [configured, setConfigured] = useState(false);
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [name, setName] = useState(""); const [projects, setProjects] = useState<Project[]>([]);
  const [workspace, setWorkspace] = useState<any>(null);
  const [newProject, setNewProject] = useState(""); const [description, setDescription] = useState("");
  const [page, setPage] = useState("dashboard"); const [lang, setLang] = useState<"id" | "en">("id");
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const t = (id: string, en: string) => lang === "id" ? id : en;

  useEffect(() => {
    let alive = true;
    (async () => {
      const c = await window.desktop?.readConfig();
      if (alive && c?.supabaseUrl && c.publishableKey) { setConfig(c); setConfigured(true); connect(c); }
    })();
    return () => { alive = false; };
  }, []);

  const connect = (c: Config) => {
    try {
      const sb = createClient(c.supabaseUrl.trim(), c.publishableKey.trim());
      setClient(sb);
      sb.auth.getSession().then(({ data }) => setSession(data.session));
      sb.auth.onAuthStateChange((_event, s) => setSession(s));
    } catch { setMessage("Konfigurasi Supabase tidak valid."); }
  };

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const u = new URL(config.supabaseUrl);
      if (u.protocol !== "https:") throw new Error("URL Supabase harus menggunakan HTTPS.");
      if (!config.publishableKey.startsWith("sb_publishable_") && !config.publishableKey.startsWith("eyJ")) throw new Error("Masukkan Supabase publishable key yang benar.");
      await window.desktop?.saveConfig(config); setConfigured(true); connect(config); setMessage("Koneksi Supabase disimpan di perangkat ini.");
    } catch (err: any) { setMessage(err.message || "Gagal menyimpan konfigurasi."); }
    finally { setBusy(false); }
  }

  async function auth(mode: "in" | "up") {
    if (!client) return; setBusy(true); setMessage("");
    const result = mode === "in"
      ? await client.auth.signInWithPassword({ email, password })
      : await client.auth.signUp({ email, password, options: { data: { full_name: name } } });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else { setSession(result.data.session); setMessage(mode === "up" && !result.data.session ? "Periksa email untuk konfirmasi akun." : "Berhasil masuk."); }
  }

  async function loadData() {
    if (!client || !session) return;
    const { data: members } = await client.from("workspace_members").select("workspace_id,role,workspaces(id,name,created_at)").eq("user_id", session.user.id).limit(1);
    const w = (members?.[0] as any)?.workspaces || null; setWorkspace(w);
    if (w) {
      const { data, error } = await client.from("projects").select("id,name,description,created_at").eq("workspace_id", w.id).order("created_at", { ascending: false });
      if (!error) setProjects(data || []);
    }
  }
  useEffect(() => { if (session) loadData(); }, [session]);

  async function createWorkspace() {
    if (!client || !session) return; setBusy(true); setMessage("");
    const base = (session.user.email?.split("@")[0] || "my-workspace").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-workspace";
    const slug = `${base}-${session.user.id.slice(0, 8)}`;
    const { data, error } = await client.from("workspaces").insert({ name: `${session.user.email?.split("@")[0] || "My"} Workspace`, slug, created_by: session.user.id }).select().single();
    if (error) setMessage(error.message);
    else {
      const member = await client.from("workspace_members").insert({ workspace_id: data.id, user_id: session.user.id, role: "owner" });
      if (member.error) setMessage(`Workspace dibuat, tetapi penetapan owner gagal: ${member.error.message}`);
      else { setWorkspace(data); setMessage("Workspace berhasil dibuat."); }
    }
    setBusy(false);
  }

  async function addProject(e: React.FormEvent) {
    e.preventDefault(); if (!client || !workspace) return; setBusy(true);
    const { error } = await client.from("projects").insert({ workspace_id: workspace.id, name: newProject, description, created_by: session.user.id }).select();
    if (error) setMessage(error.message);
    else { setNewProject(""); setDescription(""); setMessage("Proyek berhasil dibuat."); await loadData(); }
    setBusy(false);
  }
  async function logout() { await client?.auth.signOut(); setSession(null); setWorkspace(null); setProjects([]); }

  if (!configured) return <div className="setup"><div className="setup-card"><div className="logo"><Sparkles /></div><p className="eyebrow">FIRST TIME SETUP</p><h1>Selamat datang di<br /><span>AI APP STUDIO</span></h1><p className="muted">Hubungkan aplikasi desktop ini ke proyek Supabase Anda. Pengaturan disimpan secara lokal di Windows.</p><form onSubmit={saveSettings}><label>Supabase Project URL<input required type="url" placeholder="https://xxxx.supabase.co" value={config.supabaseUrl} onChange={e => setConfig({ ...config, supabaseUrl: e.target.value })} /></label><label>Supabase Publishable Key<input required type="password" placeholder="sb_publishable_..." value={config.publishableKey} onChange={e => setConfig({ ...config, publishableKey: e.target.value })} /></label><button disabled={busy}>{busy ? "Menyimpan..." : "Simpan dan hubungkan"}</button></form>{message && <p className="notice">{message}</p>}<small>Jangan masukkan service_role atau secret key ke aplikasi desktop.</small></div></div>;

  if (!session) return <div className="setup"><div className="setup-card"><div className="logo"><Sparkles /></div><p className="eyebrow">AI APP STUDIO · DESKTOP</p><h1>Masuk ke<br /><span>Workspace Anda</span></h1><p className="muted">Gunakan akun Supabase Auth Anda.</p><form onSubmit={e => { e.preventDefault(); auth("in"); }}><label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label>Password<input type="password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></label><button disabled={busy}>{busy ? "Memproses..." : "Masuk"}</button></form><button className="secondary" onClick={() => auth("up")}>Daftar akun baru</button>{message && <p className="notice">{message}</p>}</div></div>;

  return <div className="shell"><aside className="sidebar"><div className="brand"><div className="brand-icon"><Sparkles /></div><div><b>AI APP STUDIO</b><small>Build ideas into apps</small></div></div><div className="nav-label">WORKSPACE</div><button className={page === "dashboard" ? "nav active" : "nav"} onClick={() => setPage("dashboard")}><AppWindow />Dashboard</button><button className={page === "projects" ? "nav active" : "nav"} onClick={() => setPage("projects")}><FolderKanban />Projects</button><button className={page === "activity" ? "nav active" : "nav"} onClick={() => setPage("activity")}><Activity />Activity</button><div className="nav-label">PREFERENCES</div><button className={page === "settings" ? "nav active" : "nav"} onClick={() => setPage("settings")}><Settings />Settings</button><div className="sidebar-bottom"><div className="secure"><ShieldCheck /><span>Workspace protected<br /><small>Supabase RLS</small></span></div><button className="nav" onClick={logout}><LogOut />Sign out</button></div></aside><main className="main"><header><div><p className="eyebrow">YOUR CREATIVE WORKSPACE</p><h1>{page === "dashboard" ? t("Dasbor", "Dashboard") : page === "projects" ? t("Proyek", "Projects") : page === "activity" ? t("Aktivitas", "Activity") : t("Pengaturan", "Settings")}</h1></div><button className="lang" onClick={() => setLang(lang === "id" ? "en" : "id")}><Languages /> {lang === "id" ? "ID" : "EN"}</button></header>{message && <div className="notice">{message}</div>}
  {page === "settings" ? <section className="panel"><h2>Supabase connection</h2><p className="muted">{config.supabaseUrl}</p><button className="secondary" onClick={() => { setConfigured(false); setPage("settings"); }}>Change connection</button></section> : !workspace ? <section className="welcome"><div className="welcome-icon"><Blocks /></div><h2>Mulai workspace pertama Anda</h2><p className="muted">Workspace menjadi ruang kerja untuk menyimpan proyek aplikasi.</p><button disabled={busy} onClick={createWorkspace}><Plus /> Buat workspace</button></section> : page === "dashboard" ? <><section className="hero"><div><p className="eyebrow">AI APP STUDIO</p><h2>Turn your ideas<br />into real applications.</h2><p>Kelola ide, workspace, dan proyek aplikasi dalam satu tempat.</p></div><div className="hero-art"><Sparkles size={76} /></div></section><div className="stats"><div className="stat"><span>Total projects</span><b>{projects.length}</b></div><div className="stat"><span>Workspace</span><b>1</b></div><div className="stat"><span>Account</span><b>Active</b></div></div><section className="panel"><div className="panel-head"><div><h2>Recent projects</h2><p className="muted">Your latest work</p></div><button className="secondary" onClick={() => setPage("projects")}>View all</button></div><ProjectList projects={projects} /></section></> : page === "projects" ? <section className="panel"><div className="panel-head"><div><h2>Projects</h2><p className="muted">Manage your application ideas.</p></div></div><form className="project-form" onSubmit={addProject}><input required placeholder="Nama proyek" value={newProject} onChange={e => setNewProject(e.target.value)} /><input placeholder="Deskripsi singkat" value={description} onChange={e => setDescription(e.target.value)} /><button disabled={busy}><Plus /> Buat proyek</button></form><ProjectList projects={projects} /></section> : page === "activity" ? <section className="panel"><h2>Activity</h2><p className="muted">Riwayat aktivitas akan ditampilkan di sini saat pencatatan aktivitas diaktifkan.</p></section> : <section className="panel"><h2>Settings</h2><p>Signed in as {session.user.email}</p><p className="muted">Workspace: {workspace.name}</p></section>}</main></div>;
}
function ProjectList({ projects }: { projects: Project[] }) { return projects.length ? <div className="project-list">{projects.map(p => <article className="project" key={p.id}><div className="project-icon"><FolderKanban /></div><div><b>{p.name}</b><p>{p.description || "No description yet"}</p></div><time>{new Date(p.created_at).toLocaleDateString()}</time></article>)}</div> : <div className="empty"><FolderKanban /><b>No projects yet</b><span>Create your first project to get started.</span></div>; }

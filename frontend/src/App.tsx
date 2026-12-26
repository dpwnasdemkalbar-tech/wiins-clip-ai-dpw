import { FormEvent, useEffect, useState } from "react";
import { Activity, ArrowRight, Clock3, Clapperboard, Film, History, Link2, LogOut, Menu, Search, Settings2, Sparkles, WandSparkles, X, Zap } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";

type ApiStatus = "checking" | "online" | "offline";
type AuthMode = "login" | "signup";
type ClipRecommendation = { id: string; title: string; summary: string; startSeconds: number; endSeconds: number; reason: string };

function formatTimestamp(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [clipCount, setClipCount] = useState(8);
  const [clipResults, setClipResults] = useState<ClipRecommendation[]>([]);
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState("");
  const [status, setStatus] = useState<ApiStatus>("checking");
  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");

  useEffect(() => {
    if (!supabase) { setStatus("offline"); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Supabase is the active backend for this phase; the legacy FastAPI health check is not used.
    setStatus(supabase ? "online" : "offline");
  }, []);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setAuthMessage("Konfigurasi Supabase belum tersedia. Periksa Environment Variables Vercel."); return; }
    setAuthBusy(true);
    setAuthMessage("");
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setAuthMessage(data.session ? "Akun berhasil dibuat. Anda sudah masuk." : "Pendaftaran berhasil. Periksa email untuk konfirmasi sebelum login.");
        if (data.session) setSession(data.session);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setSession(data.session);
      }
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Autentikasi gagal. Silakan coba lagi.");
    } finally { setAuthBusy(false); }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) alert(error.message);
  }

  async function analyze() {
    if (!/^https?:\\/\\/(www\\.)?(youtube\\.com|youtu\\.be)\\//i.test(url.trim())) {
      setAnalysisMessage("Masukkan URL video YouTube yang valid.");
      return;
    }
    if (!supabase) {
      setAnalysisMessage("Konfigurasi Supabase belum tersedia.");
      return;
    }
    setAnalysisBusy(true);
    setAnalysisMessage("AI sedang menganalisis video. Proses ini dapat memerlukan waktu beberapa menit.");
    setClipResults([]);
    setSelectedClipIds([]);
    setAnalysisId(null);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-video", {
        body: { url: url.trim(), clipCount },
      });
      if (error) throw error;
      if (!data?.ok || !Array.isArray(data.clips)) {
        throw new Error(data?.message || "Analisis belum berhasil. Silakan coba lagi.");
      }
      setClipResults(data.clips);
      setSelectedClipIds([]);
      setAnalysisId(data.analysisId);
      setAnalysisMessage(`Analisis selesai. Ditemukan ${data.clips.length} rekomendasi klip.`);
    } catch (error) {
      setAnalysisMessage(error instanceof Error ? error.message : "Analisis gagal. Silakan coba lagi.");
    } finally {
      setAnalysisBusy(false);
    }
  }

  async function toggleClipSelection(clipId: string, checked: boolean) {
    const next = checked
      ? [...selectedClipIds, clipId]
      : selectedClipIds.filter((id) => id !== clipId);
    setSelectedClipIds(next);
    if (!supabase || !analysisId) return;
    const { error } = await supabase
      .from("analysis_history")
      .update({
        result: { clips: clipResults, requestedClipCount: clipCount, selectedClipIds: next },
        updated_at: new Date().toISOString(),
      })
      .eq("id", analysisId);
    if (error) setAnalysisMessage("Pilihan klip tampil, tetapi belum berhasil disimpan. Coba pilih ulang.");
  }

  if (!session) return <main className="auth-page">
    <section className="auth-card">
      <div className="auth-brand"><div className="brand-mark"><Clapperboard size={22}/></div><div><strong>Wiin's-Clip</strong><span>AI STUDIO</span></div></div>
      <div className="eyebrow"><Sparkles size={14}/> AI-POWERED VIDEO INTELLIGENCE</div>
      <h1>{authMode === "login" ? "Selamat datang kembali" : "Buat akun Anda"}</h1>
      <p className="auth-description">Masuk untuk menyimpan dan mengakses riwayat analisis video YouTube Anda.</p>
      <form onSubmit={handleAuth}>
        <label htmlFor="auth-email">EMAIL</label>
        <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com"/>
        <label htmlFor="auth-password">PASSWORD</label>
        <input id="auth-password" type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter"/>
        <button className="primary-button auth-submit" type="submit" disabled={authBusy}>{authBusy ? "Memproses..." : authMode === "login" ? "Masuk" : "Daftar akun"} <ArrowRight size={17}/></button>
      </form>
      {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
      <p className="auth-switch">{authMode === "login" ? "Belum memiliki akun?" : "Sudah memiliki akun?"} <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthMessage(""); }}> {authMode === "login" ? "Daftar sekarang" : "Masuk"}</button></p>
      <p className="auth-foot">Akun dan sesi dikelola secara aman oleh Supabase Auth.</p>
    </section>
  </main>;

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Clapperboard size={22}/></div><div><strong>Wiin's-Clip</strong><span>AI STUDIO</span></div><button className="icon-button close-menu" onClick={() => setMenuOpen(false)} aria-label="Tutup menu"><X size={19}/></button></div>
      <div className="nav-label">MENU UTAMA</div>
      <nav><a className="nav-item active" href="#dashboard"><Activity size={18}/>Dashboard</a><a className="nav-item" href="#analyzer"><WandSparkles size={18}/>Analisis video</a><a className="nav-item" href="#history"><History size={18}/>Riwayat</a></nav>
      <div className="sidebar-bottom"><div className="plan-card"><div className="plan-icon"><Zap size={17}/></div><strong>AI Clip Workspace</strong><p>Temukan momen terbaik dari setiap video.</p></div><a className="nav-item" href="#settings"><Settings2 size={18}/>Pengaturan</a><div className="profile"><div className="avatar">{(session.user.email || "U").charAt(0).toUpperCase()}</div><div className="profile-user"><strong>{session.user.email}</strong><span>Akun terautentikasi</span></div><button className="icon-button logout-button" onClick={signOut} aria-label="Keluar" title="Keluar"><LogOut size={17}/></button></div></div>
    </aside>
    {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Tutup navigasi"/>}
    <main className="main-content" id="dashboard">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Buka menu"><Menu size={21}/></button><div className="breadcrumb">Workspace <span>/</span> <b>Dashboard</b></div><div className="topbar-right"><span className={`status-dot ${status}`}/><span className="status-text">{status === "online" ? "Supabase terhubung" : "Supabase belum dikonfigurasi"}</span><div className="top-avatar">{(session.user.email || "U").charAt(0).toUpperCase()}</div></div></header>
      <div className="content-wrap">
        <section className="welcome"><div className="eyebrow"><Sparkles size={14}/>AI-POWERED VIDEO INTELLIGENCE</div><h1>Temukan momen viral.<br/><span>Lebih cepat dengan AI.</span></h1><p>Ubah video YouTube panjang menjadi ide klip pendek yang siap dikembangkan untuk media sosial.</p></section>
        <section className="analyzer-card" id="analyzer"><div className="card-heading"><div className="heading-icon"><WandSparkles size={19}/></div><div><h2>Mulai analisis video</h2><p>Tempel tautan YouTube untuk memulai.</p></div></div><label htmlFor="youtube-url">URL VIDEO YOUTUBE</label><div className="url-input"><Link2 size={18}/><input id="youtube-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." inputMode="url"/><button onClick={() => setUrl("")} className="clear-input" aria-label="Hapus URL"><X size={16}/></button></div><div className="analyzer-options"><div className="option-chip"><Clock3 size={15}/>Durasi klip: <b>30 detik</b></div><div className="option-chip"><Sparkles size={15}/>Model: <b>Gemini</b></div><label className="clip-count-control" htmlFor="clip-count">Jumlah rekomendasi <select id="clip-count" value={clipCount} onChange={(e) => setClipCount(Math.min(8, Math.max(1, Number(e.target.value))))}>{Array.from({ length: 8 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} klip</option>)}</select></label></div><button className="primary-button" onClick={analyze} disabled={analysisBusy}>{analysisBusy ? "Sedang menganalisis..." : "Analisis video"} <ArrowRight size={17}/></button>{analysisMessage && <p className="analysis-message" role="status">{analysisMessage}</p>}<p className="privacy-note">Video harus bersifat publik agar dapat dianalisis oleh Gemini.</p></section>
        {clipResults.length > 0 && <section className="clip-results"><div className="section-heading"><div><h2>Rekomendasi klip</h2><p>Pilih klip yang ingin Anda gunakan. {selectedClipIds.length} dari {clipResults.length} dipilih.</p></div><span className="clip-limit">Maks. 8 klip</span></div><div className="clip-list">{clipResults.slice(0, 8).map((clip) => <label className="clip-result" key={clip.id}><input type="checkbox" checked={selectedClipIds.includes(clip.id)} onChange={(e) => toggleClipSelection(clip.id, e.target.checked)}/><span className="clip-result-body"><strong>{clip.title}</strong><small>{formatTimestamp(clip.startSeconds)} – {formatTimestamp(clip.endSeconds)}</small><span>{clip.summary}</span><em>{clip.reason}</em></span></label>)}</div></section>}
        <section className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Total analisis</span><div className="stat-icon blue"><Film size={17}/></div></div><strong>—</strong><small>Riwayat akan tampil di sini</small></div><div className="stat-card"><div className="stat-top"><span>Klip ditemukan</span><div className="stat-icon purple"><Clapperboard size={17}/></div></div><strong>—</strong><small>Rekomendasi AI</small></div><div className="stat-card"><div className="stat-top"><span>Waktu diproses</span><div className="stat-icon green"><Zap size={17}/></div></div><strong>—</strong><small>Akumulasi analisis</small></div></section>
        <section className="history-section" id="history"><div className="section-heading"><div><h2>Riwayat analisis</h2><p>Video yang pernah Anda analisis.</p></div><button className="text-button" disabled>Lihat semua <ArrowRight size={15}/></button></div><div className="empty-state"><div className="empty-icon"><Search size={23}/></div><strong>Belum ada riwayat</strong><p>Hasil analisis video Anda akan tersimpan di bagian ini.</p></div></section>
        <footer>© 2026 Wiin's-Clip AI <span>Built for creators · Mobile-first workspace</span></footer>
      </div>
    </main>
  </div>;
}

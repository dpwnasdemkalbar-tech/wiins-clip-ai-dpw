import { useEffect, useState } from "react";
import { Activity, ArrowRight, Clock3, Clapperboard, Film, History, Link2, Menu, Search, Settings2, Sparkles, WandSparkles, X, Zap } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
type ApiStatus = "checking" | "online" | "offline";

export default function App() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<ApiStatus>("checking");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => { if (!r.ok) throw new Error("API unavailable"); return r.json(); })
      .then(() => setStatus("online"))
      .catch(() => setStatus("offline"));
  }, []);

  function analyze() {
    if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url.trim())) {
      alert("Masukkan URL video YouTube yang valid.");
      return;
    }
    alert("Antarmuka siap. Modul analisis AI akan diaktifkan pada tahap integrasi berikutnya.");
  }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Clapperboard size={22}/></div><div><strong>Wiin's-Clip</strong><span>AI STUDIO</span></div><button className="icon-button close-menu" onClick={() => setMenuOpen(false)} aria-label="Tutup menu"><X size={19}/></button></div>
      <div className="nav-label">MENU UTAMA</div>
      <nav><a className="nav-item active" href="#dashboard"><Activity size={18}/>Dashboard</a><a className="nav-item" href="#analyzer"><WandSparkles size={18}/>Analisis video</a><a className="nav-item" href="#history"><History size={18}/>Riwayat</a></nav>
      <div className="sidebar-bottom"><div className="plan-card"><div className="plan-icon"><Zap size={17}/></div><strong>AI Clip Workspace</strong><p>Temukan momen terbaik dari setiap video.</p></div><a className="nav-item" href="#settings"><Settings2 size={18}/>Pengaturan</a><div className="profile"><div className="avatar">W</div><div><strong>Workspace</strong><span>Personal edition</span></div></div></div>
    </aside>
    {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Tutup navigasi"/>}
    <main className="main-content" id="dashboard">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Buka menu"><Menu size={21}/></button><div className="breadcrumb">Workspace <span>/</span> <b>Dashboard</b></div><div className="topbar-right"><span className={`status-dot ${status}`}/><span className="status-text">{status === "checking" ? "Memeriksa API" : status === "online" ? "API terhubung" : "API belum aktif"}</span><div className="top-avatar">W</div></div></header>
      <div className="content-wrap">
        <section className="welcome"><div className="eyebrow"><Sparkles size={14}/>AI-POWERED VIDEO INTELLIGENCE</div><h1>Temukan momen viral.<br/><span>Lebih cepat dengan AI.</span></h1><p>Ubah video YouTube panjang menjadi ide klip pendek yang siap dikembangkan untuk media sosial.</p></section>
        <section className="analyzer-card" id="analyzer"><div className="card-heading"><div className="heading-icon"><WandSparkles size={19}/></div><div><h2>Mulai analisis video</h2><p>Tempel tautan YouTube untuk memulai.</p></div></div><label htmlFor="youtube-url">URL VIDEO YOUTUBE</label><div className="url-input"><Link2 size={18}/><input id="youtube-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." inputMode="url"/><button onClick={() => setUrl("")} className="clear-input" aria-label="Hapus URL"><X size={16}/></button></div><div className="analyzer-options"><div className="option-chip"><Clock3 size={15}/>Durasi klip: <b>30 detik</b></div><div className="option-chip"><Sparkles size={15}/>Model: <b>Gemini</b></div></div><button className="primary-button" onClick={analyze}>Analisis video <ArrowRight size={17}/></button><p className="privacy-note">Analisis menggunakan transkrip dan AI. Hasil bergantung pada ketersediaan data video.</p></section>
        <section className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Total analisis</span><div className="stat-icon blue"><Film size={17}/></div></div><strong>—</strong><small>Riwayat akan tampil di sini</small></div><div className="stat-card"><div className="stat-top"><span>Klip ditemukan</span><div className="stat-icon purple"><Clapperboard size={17}/></div></div><strong>—</strong><small>Rekomendasi AI</small></div><div className="stat-card"><div className="stat-top"><span>Waktu diproses</span><div className="stat-icon green"><Zap size={17}/></div></div><strong>—</strong><small>Akumulasi analisis</small></div></section>
        <section className="history-section" id="history"><div className="section-heading"><div><h2>Riwayat analisis</h2><p>Video yang pernah Anda analisis.</p></div><button className="text-button" disabled>Lihat semua <ArrowRight size={15}/></button></div><div className="empty-state"><div className="empty-icon"><Search size={23}/></div><strong>Belum ada riwayat</strong><p>Hasil analisis video Anda akan tersimpan di bagian ini.</p></div></section>
        <footer>© 2026 Wiin's-Clip AI <span>Built for creators · Mobile-first workspace</span></footer>
      </div>
    </main>
  </div>;
}

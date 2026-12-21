import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowUpRight, Menu, X, Instagram, Mail, MapPin, Trophy, Users, CalendarDays,
  ShieldCheck, LogIn, LogOut, LayoutDashboard, Plus, Pencil, Trash2, Upload,
  Image as ImageIcon, Newspaper, ChevronRight, LoaderCircle, Save, Home,
  ClipboardList, Award, Settings, ExternalLink
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './supabase';
import './style.css';

const ASSET = '/images/';
const fallbackPlayers = [
  {name:'Irsad', number:null, position:'', generation:''},
  {name:'Sahrul', number:null, position:'', generation:''},
  {name:'Akbar', number:null, position:'', generation:''},
  {name:'Dapa', number:null, position:'', generation:''},
  {name:'Viendra', number:null, position:'', generation:''},
  {name:'Alfares', number:null, position:'', generation:''},
  {name:'Raka', number:null, position:'', generation:''},
  {name:'M. Tohir Qolbi', number:null, position:'', generation:''},
  {name:'Ozil', number:null, position:'', generation:''},
  {name:'Azril', number:null, position:'', generation:''},
  {name:'Firdan', number:null, position:'', generation:''}
];
const navItems = ['Beranda','Tentang','Pemain','Pertandingan','Prestasi','Galeri','Berita'];
const tableConfig = {
  players: {label:'Pemain', icon:Users, fields:[['name','Nama pemain','text'],['number','Nomor punggung','number'],['position','Posisi','text'],['generation','Angkatan','text'],['photo_url','URL foto','url'],['bio','Keterangan','textarea']], columns:['name','number','position','generation']},
  matches: {label:'Pertandingan', icon:CalendarDays, fields:[['opponent','Nama lawan','text'],['competition','Kompetisi','text'],['match_date','Tanggal & waktu','datetime-local'],['venue','Lokasi','text'],['our_score','Skor MPI','number'],['opponent_score','Skor lawan','number'],['status','Status (Akan datang/Selesai)','text']], columns:['opponent','competition','match_date','our_score','opponent_score']},
  achievements: {label:'Prestasi', icon:Trophy, fields:[['title','Nama prestasi','text'],['event','Nama turnamen','text'],['year','Tahun','number'],['description','Keterangan','textarea'],['image_url','URL gambar','url']], columns:['title','event','year']},
  news: {label:'Berita', icon:Newspaper, fields:[['title','Judul berita','text'],['slug','Slug URL','text'],['excerpt','Ringkasan','textarea'],['content','Isi berita','textarea'],['cover_url','URL gambar sampul','url'],['published','Tampilkan ke publik (true/false)','text']], columns:['title','slug','published']},
  gallery: {label:'Galeri', icon:ImageIcon, fields:[['title','Judul foto','text'],['image_url','URL gambar','url'],['caption','Keterangan','textarea']], columns:['title','image_url','caption']}
};
const demoAchievements = [{title:'Juara 3 Samudra Fest',event:'Samudra Fest',year:'2026',description:'Pencapaian tim Futsal MPI dalam ajang Samudra Fest.',image_url:ASSET+'poster-juara-3.jpg'}];
const demoGallery = [
  {title:'Skuad Futsal MPI',image_url:ASSET+'tim-bus-1.jpg',caption:'Kebersamaan tim Futsal MPI.'},
  {title:'Foto bersama tim',image_url:ASSET+'tim-bus-2.jpg',caption:'Dokumentasi perjalanan tim.'},
  {title:'Skuad pertandingan',image_url:ASSET+'tim-bus-3.jpg',caption:'Semangat dan kekompakan.'}
];

function App(){
  const [page,setPage]=useState('Beranda');
  const [menuOpen,setMenuOpen]=useState(false);
  const [adminOpen,setAdminOpen]=useState(false);
  const [session,setSession]=useState(null);
  const [profile,setProfile]=useState(null);
  const [data,setData]=useState({players:[],matches:[],achievements:[],news:[],gallery:[]});
  const [loading,setLoading]=useState(true);
  const [notice,setNotice]=useState('');
  const [loginEmail,setLoginEmail]=useState('');
  const [loginPassword,setLoginPassword]=useState('');
  const [loginBusy,setLoginBusy]=useState(false);
  const [activeTable,setActiveTable]=useState('players');
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState({});
  const [saving,setSaving]=useState(false);
  const [uploading,setUploading]=useState(false);

  useEffect(()=>{
    if(!supabase){setLoading(false);return;}
    supabase.auth.getSession().then(({data:{session}})=>setSession(session));
    const {data:listener}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next));
    return ()=>listener.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(session) loadProfile();
    else setProfile(null);
  },[session]);
  useEffect(()=>{loadPublicData();},[]);
  async function loadProfile(){
    const {data:row,error}=await supabase.from('profiles').select('role, name').eq('id',session.user.id).maybeSingle();
    if(error){setNotice('Gagal membaca profil admin: '+error.message);return;}
    setProfile(row);
  }
  async function loadPublicData(){
    if(!supabase){setData({players:fallbackPlayers,matches:[],achievements:demoAchievements,news:[],gallery:demoGallery});setLoading(false);return;}
    const names=['players','matches','achievements','news','gallery'];
    const results=await Promise.all(names.map(t=>supabase.from(t).select('*').order('created_at',{ascending:false}).limit(100)));
    const next={};
    names.forEach((t,i)=>{next[t]=results[i].error?(t==='achievements'?demoAchievements:t==='gallery'?demoGallery:[]):results[i].data||[];});
    if(!next.achievements.length)next.achievements=demoAchievements;
    if(!next.gallery.length)next.gallery=demoGallery;
    setData(next);setLoading(false);
  }
  async function signIn(e){
    e.preventDefault(); if(!supabase){setNotice('Hubungkan Supabase dulu melalui file .env.');return;}
    setLoginBusy(true);setNotice('');
    const {error}=await supabase.auth.signInWithPassword({email:loginEmail,password:loginPassword});
    setLoginBusy(false);
    if(error)setNotice('Login gagal: '+error.message);
  }
  async function signOut(){await supabase.auth.signOut();setAdminOpen(false);setNotice('Berhasil keluar dari akun admin.');}
  function openCreate(){setEditing('new');setForm({});}
  function openEdit(row){setEditing(row.id);setForm({...row});}
  async function saveRow(e){
    e.preventDefault(); if(!supabase)return;
    setSaving(true);
    const payload={...form}; delete payload.id; delete payload.created_at; delete payload.updated_at;
    if(activeTable==='news' && payload.published!==undefined)payload.published=String(payload.published)==='true';
    if(activeTable==='matches' && payload.match_date)payload.match_date=new Date(payload.match_date).toISOString();
    let result=editing==='new'?await supabase.from(activeTable).insert(payload):await supabase.from(activeTable).update(payload).eq('id',editing);
    setSaving(false);
    if(result.error){setNotice('Gagal menyimpan: '+result.error.message);return;}
    setEditing(null);setNotice('Data berhasil disimpan.');await loadPublicData();
  }
  async function deleteRow(id){
    if(!confirm('Yakin ingin menghapus data ini?'))return;
    const {error}=await supabase.from(activeTable).delete().eq('id',id);
    setNotice(error?'Gagal menghapus: '+error.message:'Data berhasil dihapus.');
    if(!error)loadPublicData();
  }
  async function uploadImage(file){
    if(!file||!supabase)return;
    setUploading(true);
    const ext=file.name.split('.').pop();const path=`${activeTable}/${Date.now()}.${ext}`;
    const {error}=await supabase.storage.from('futsal-media').upload(path,file,{upsert:true});
    if(error){setNotice('Upload gagal: '+error.message);setUploading(false);return;}
    const {data:publicData}=supabase.storage.from('futsal-media').getPublicUrl(path);
    setForm(f=>({...f,[activeTable==='players'?'photo_url':activeTable==='news'?'cover_url':'image_url']:publicData.publicUrl}));
    setUploading(false);setNotice('Foto berhasil diunggah.');
  }

  const isAdmin=profile?.role==='admin';
  const latestMatches=[...data.matches].sort((a,b)=>new Date(a.match_date)-new Date(b.match_date));
  const scrollTo=(name)=>{setPage(name);setMenuOpen(false);window.scrollTo({top:0,behavior:'smooth'});};
  const playerCount=data.players.length;
  const upcoming=latestMatches.filter(m=>m.status!=='Selesai' && new Date(m.match_date)>=new Date()).slice(0,3);
  const completed=latestMatches.filter(m=>m.status==='Selesai').slice(0,5);

  return <div className="app">
    <div className="topline"><span>UIN SIBER SYEKH NURJATI CIREBON</span><span>SPORT • SOLIDARITY • ACHIEVEMENT</span></div>
    <header className="header">
      <a className="brand" onClick={()=>scrollTo('Beranda')}><img src={ASSET+'logo-futsal-mpi.png'} /><span><b>FUTSAL MPI</b><small>UIN SIBER SYEKH NURJATI</small></span></a>
      <nav className={menuOpen?'nav open':'nav'}>{navItems.map(n=><button key={n} className={page===n?'active':''} onClick={()=>scrollTo(n)}>{n}</button>)}</nav>
      <button className="admin-entry" onClick={()=>setAdminOpen(true)}><ShieldCheck size={16}/> Admin</button>
      <button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Buka menu">{menuOpen?<X/>:<Menu/>}</button>
    </header>

    {page==='Beranda' && <main>
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow"><span></span> OFFICIAL FUTSAL TEAM</div>
          <h1>ONE TEAM.<br/><em>ONE SPIRIT.</em><br/>ONE FAMILY.</h1>
          <p>Wadah semangat, sportivitas, dan persaudaraan mahasiswa Manajemen Pendidikan Islam UIN Siber Syekh Nurjati Cirebon.</p>
          <div className="hero-actions"><button className="btn-gold" onClick={()=>scrollTo('Pemain')}>Kenali Tim Kami <ArrowUpRight size={17}/></button><button className="btn-ghost" onClick={()=>scrollTo('Tentang')}>Tentang Futsal MPI</button></div>
          <div className="hero-stats"><div><b>{playerCount.toString().padStart(2,'0')}</b><small>PEMAIN TERDAFTAR</small></div><div><b>{data.achievements.length.toString().padStart(2,'0')}</b><small>PRESTASI</small></div><div><b>{data.matches.length.toString().padStart(2,'0')}</b><small>PERTANDINGAN</small></div></div>
        </div>
        <div className="hero-visual"><div className="hero-frame"><img src={ASSET+'tim-bus-1.jpg'} alt="Skuad Futsal MPI" /></div><div className="hero-stamp"><img src={ASSET+'logo-futsal-mpi.png'}/><span>EST. UINSSC<br/><b>FUTSAL MPI</b></span></div><div className="vertical-label">MANAGEMENT EDUCATION • FUTSAL CLUB</div></div>
      </section>
      <section className="ticker"><span>FUTSAL MPI</span><b>✳</b><span>UNITY IN EVERY MATCH</span><b>✳</b><span>UINSSC</span><b>✳</b><span>PLAY WITH PRIDE</span></section>
      <section className="section intro-grid" id="tentang"><div><div className="eyebrow">WHO WE ARE</div><h2>Lebih dari sekadar<br/><em>permainan.</em></h2></div><div className="intro-text"><p>Futsal MPI adalah keluarga yang tumbuh dari semangat mahasiswa Manajemen Pendidikan Islam. Kami membawa nama program studi dengan kerja sama, disiplin, dan sportivitas di dalam maupun luar lapangan.</p><button className="text-link" onClick={()=>scrollTo('Tentang')}>Kenali perjalanan kami <ArrowUpRight size={16}/></button></div></section>
      <section className="feature-band"><div className="feature-photo"><img src={ASSET+'tim-bus-3.jpg'}/></div><div className="feature-copy"><div className="eyebrow">OUR IDENTITY</div><h2>Built by<br/><em>teamwork.</em></h2><p>Setiap pertandingan adalah kesempatan untuk bertumbuh, saling mendukung, dan membuktikan bahwa kebersamaan adalah kekuatan terbesar.</p><div className="feature-tags"><span>SPORTIVITAS</span><span>DISIPLIN</span><span>KEKELUARGAAN</span></div></div></section>
      <section className="section"><div className="section-head"><div><div className="eyebrow">THE SQUAD</div><h2>Kenali <em>pemain kami.</em></h2></div><button className="text-link" onClick={()=>scrollTo('Pemain')}>Lihat semua pemain <ArrowUpRight size={16}/></button></div><PlayerGrid players={data.players.slice(0,4)}/></section>
      <section className="section match-preview"><div className="section-head"><div><div className="eyebrow">MATCH CENTER</div><h2>Jadwal <em>pertandingan.</em></h2></div><button className="text-link" onClick={()=>scrollTo('Pertandingan')}>Semua pertandingan <ArrowUpRight size={16}/></button></div>{upcoming.length?<div className="match-grid">{upcoming.map(m=><MatchCard key={m.id} m={m}/>)}</div>:<div className="empty-state">Jadwal pertandingan berikutnya akan diumumkan di sini.</div>}</section>
      <section className="achievement-callout"><div className="callout-icon"><Trophy size={38}/></div><div><div className="eyebrow">PROUD MOMENT</div><h2>Juara 3 <em>Samudra Fest.</em></h2><p>Setiap proses punya cerita. Terus melangkah, terus berprestasi.</p></div><button className="btn-light" onClick={()=>scrollTo('Prestasi')}>Lihat prestasi <ArrowUpRight size={17}/></button></section>
      <GalleryStrip items={data.gallery.slice(0,3)} onMore={()=>scrollTo('Galeri')}/>
    </main>}

    {page==='Tentang' && <main><PageHero kicker="OUR STORY" title={<>Tentang <em>Futsal MPI.</em></>} desc="Membangun kebersamaan, menjunjung sportivitas, dan membawa semangat Manajemen Pendidikan Islam ke setiap pertandingan."/><section className="section about-layout"><img src={ASSET+'logo-futsal-mpi.png'} className="about-logo"/><div><div className="eyebrow">IDENTITAS TIM</div><h2>Satu nama.<br/><em>Satu keluarga.</em></h2><p>Futsal MPI merupakan tim futsal dari Program Studi Manajemen Pendidikan Islam, UIN Siber Syekh Nurjati Cirebon. Website ini menjadi pusat informasi, dokumentasi, dan perjalanan tim.</p><div className="values"><div><b>01</b><span>Sportivitas</span></div><div><b>02</b><span>Solidaritas</span></div><div><b>03</b><span>Prestasi</span></div></div></div></section></main>}

    {page==='Pemain' && <main><PageHero kicker="MEET THE SQUAD" title={<>The <em>Players.</em></>} desc="Kenali para pemain yang membawa semangat Futsal MPI di setiap pertandingan."/><section className="section"><div className="section-head"><div><div className="eyebrow">OFFICIAL ROSTER</div><h2>Skuad <em>Futsal MPI.</em></h2></div><span className="count-pill">{playerCount} PEMAIN</span></div>{data.players.length?<PlayerGrid players={data.players}/>:<div className="empty-state">Daftar pemain akan segera diperbarui. Nama, nomor punggung, posisi, dan foto pemain akan tampil di halaman ini.</div>}</section></main>}

    {page==='Pertandingan' && <main><PageHero kicker="MATCH CENTER" title={<>Match <em>Schedule.</em></>} desc="Ikuti jadwal pertandingan, lawan yang dihadapi, dan hasil perjuangan tim."/><section className="section"><div className="eyebrow">UPCOMING MATCHES</div><h2>Jadwal <em>mendatang.</em></h2>{upcoming.length?<div className="match-grid">{upcoming.map(m=><MatchCard key={m.id} m={m}/>)}</div>:<div className="empty-state">Belum ada jadwal pertandingan mendatang.</div>}<div className="subsection"><div className="eyebrow">PAST RESULTS</div><h2>Hasil <em>pertandingan.</em></h2>{completed.length?<div className="results-list">{completed.map(m=><MatchCard key={m.id} m={m} result/>)}</div>:<div className="empty-state">Hasil pertandingan akan tampil setelah data ditambahkan admin.</div>}</div></section></main>}

    {page==='Prestasi' && <main><PageHero kicker="OUR ACHIEVEMENTS" title={<>Made of <em>greatness.</em></>} desc="Catatan perjalanan, kerja keras, dan pencapaian Futsal MPI."/><section className="section"><div className="achievement-grid">{data.achievements.map((a,i)=><article className="achievement-card" key={a.id||i}><img src={a.image_url||ASSET+'poster-juara-3.jpg'}/><div className="achievement-info"><span>{a.year||'FUTSAL MPI'} • {a.event||'PRESTASI TIM'}</span><h3>{a.title}</h3><p>{a.description}</p></div></article>)}</div></section></main>}

    {page==='Galeri' && <main><PageHero kicker="MOMENTS & MEMORIES" title={<>Beyond the <em>game.</em></>} desc="Potret kebersamaan dan cerita di balik perjalanan Futsal MPI."/><section className="section"><div className="gallery-grid">{data.gallery.map((g,i)=><figure key={g.id||i}><img src={g.image_url} alt={g.title}/><figcaption><b>{g.title}</b><span>{g.caption}</span></figcaption></figure>)}</div></section></main>}

    {page==='Berita' && <main><PageHero kicker="LATEST STORIES" title={<>News & <em>Updates.</em></>} desc="Informasi terbaru, cerita kegiatan, dan kabar dari keluarga Futsal MPI."/><section className="section">{data.news.filter(n=>n.published).length?<div className="news-grid">{data.news.filter(n=>n.published).map(n=><article className="news-card" key={n.id}>{n.cover_url&&<img src={n.cover_url}/>}<div><span>FUTSAL MPI • UPDATE</span><h3>{n.title}</h3><p>{n.excerpt}</p></div></article>)}</div>:<div className="empty-state">Belum ada berita yang dipublikasikan. Nantikan kabar terbaru dari Futsal MPI.</div>}</section></main>}

    <footer className="footer"><div className="footer-main"><div className="footer-brand"><img src={ASSET+'logo-futsal-mpi.png'}/><div><b>FUTSAL MPI</b><small>UIN SIBER SYEKH NURJATI CIREBON</small></div></div><p>One team, one spirit, one family.<br/>Bergerak bersama. Bertumbuh bersama.</p><div className="footer-links"><button onClick={()=>scrollTo('Beranda')}>Beranda</button><button onClick={()=>scrollTo('Pemain')}>Pemain</button><button onClick={()=>scrollTo('Prestasi')}>Prestasi</button><button onClick={()=>scrollTo('Galeri')}>Galeri</button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} FUTSAL MPI • UINSSC</span><span>MADE WITH TEAM SPIRIT <span className="gold">✳</span></span></div></footer>

    {adminOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAdminOpen(false)}}><div className="admin-modal">
      <button className="modal-close" onClick={()=>setAdminOpen(false)}><X/></button>
      {!session?<><div className="admin-brand"><img src={ASSET+'logo-futsal-mpi.png'}/><div><div className="eyebrow">RESTRICTED AREA</div><h2>Admin <em>Login.</em></h2><p>Masuk untuk mengelola website Futsal MPI.</p></div></div>
        {!isSupabaseConfigured&&<div className="notice warning">Supabase belum dihubungkan. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.local.</div>}
        <form className="login-form" onSubmit={signIn}><label>Email admin<input type="email" required value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} placeholder="admin@email.com"/></label><label>Password<input type="password" required value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} placeholder="Password admin"/></label><button className="btn-gold full" disabled={loginBusy||!isSupabaseConfigured}>{loginBusy?<LoaderCircle className="spin"/>:<LogIn size={17}/>} Masuk ke dashboard</button></form>
        <p className="small-note">Akses dashboard hanya untuk akun yang memiliki role <b>admin</b> di tabel profiles.</p>
      </>:!isAdmin?<div className="no-access"><ShieldCheck size={38}/><h2>Akses tidak tersedia</h2><p>Akun ini belum memiliki role admin. Minta pengelola sistem untuk mengatur role akun menjadi <b>admin</b>.</p><button className="btn-ghost dark" onClick={signOut}>Keluar</button></div>:
      <div className="dashboard"><div className="dashboard-top"><div><div className="eyebrow">FUTSAL MPI CONTROL ROOM</div><h2>Dashboard <em>Admin.</em></h2><p>Halo, {profile?.name||session.user.email}</p></div><button className="logout" onClick={signOut}><LogOut size={16}/> Keluar</button></div>
        {notice&&<div className="notice">{notice}</div>}
        <div className="dash-tabs">{Object.entries(tableConfig).map(([key,cfg])=><button className={activeTable===key?'selected':''} onClick={()=>{setActiveTable(key);setEditing(null)}} key={key}><cfg.icon size={16}/>{cfg.label}</button>)}</div>
        {editing!==null?<form className="edit-form" onSubmit={saveRow}><div className="edit-head"><h3>{editing==='new'?'Tambah':'Edit'} {tableConfig[activeTable].label}</h3><button type="button" className="text-link" onClick={()=>setEditing(null)}>Batal</button></div>{tableConfig[activeTable].fields.map(([key,label,type])=><label key={key}>{label}{type==='textarea'?<textarea value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})}/>:<input type={type} value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</label>)}<label>Upload foto (opsional)<input type="file" accept="image/*" onChange={e=>uploadImage(e.target.files?.[0])}/></label>{uploading&&<span className="small-note">Mengunggah foto...</span>}<button className="btn-gold full" disabled={saving}>{saving?<LoaderCircle className="spin"/>:<Save size={16}/>} Simpan data</button></form>:
        <><div className="table-toolbar"><span>{data[activeTable].length} data tersimpan</span><button className="btn-gold compact" onClick={openCreate}><Plus size={16}/> Tambah {tableConfig[activeTable].label}</button></div><div className="admin-list">{data[activeTable].map(row=><div className="admin-row" key={row.id}><div className="admin-row-main"><b>{row.name||row.title||row.opponent||'Data'}</b><small>{row.position||row.event||row.competition||row.slug||row.caption||''}</small></div><button onClick={()=>openEdit(row)} aria-label="Edit"><Pencil size={16}/></button><button onClick={()=>deleteRow(row.id)} aria-label="Hapus"><Trash2 size={16}/></button></div>)}{!data[activeTable].length&&<div className="empty-state compact-empty">Belum ada data. Klik tombol tambah untuk mulai mengisi.</div>}</div></>}
      </div>}
      {notice&&!session&&<div className="notice">{notice}</div>}
    </div></div>}
  </div>;
}

function PageHero({kicker,title,desc}){return <section className="page-hero"><div className="eyebrow">{kicker}</div><h1>{title}</h1><p>{desc}</p></section>}
function PlayerGrid({players}){return <div className="players-grid">{players.map((p,i)=><article className="player-card" key={p.id||i}><div className="player-photo">{p.photo_url?<img src={p.photo_url}/>:<div className="player-placeholder"><Users size={38}/></div>}<b>#{p.number||'—'}</b></div><div className="player-info"><span>{p.position||'PEMAIN'} {p.generation?'• '+p.generation:''}</span><h3>{p.name}</h3></div></article>)}</div>}
function MatchCard({m,result}){return <article className="match-card"><div className="match-date"><CalendarDays size={16}/><span>{m.match_date?new Date(m.match_date).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}):'Tanggal menyusul'}</span></div><div className="match-versus"><div><img src={ASSET+'logo-futsal-mpi.png'}/><b>MPI</b></div><strong>{result?`${m.our_score??0} : ${m.opponent_score??0}`:'VS'}</strong><div className="opponent"><span>{(m.opponent||'LAWAN').slice(0,2).toUpperCase()}</span><b>{m.opponent||'Lawan'}</b></div></div><div className="match-meta"><span>{m.competition||'Pertandingan'}</span><span>{m.venue||'Lokasi menyusul'}</span></div></article>}
function GalleryStrip({items,onMore}){return <section className="section gallery-strip"><div className="section-head"><div><div className="eyebrow">CAPTURED MOMENTS</div><h2>Our <em>memories.</em></h2></div><button className="text-link" onClick={onMore}>Buka galeri <ArrowUpRight size={16}/></button></div><div className="gallery-grid">{items.map((g,i)=><figure key={i}><img src={g.image_url}/><figcaption><b>{g.title}</b><span>{g.caption}</span></figcaption></figure>)}</div></section>}
createRoot(document.getElementById('root')).render(<App/>);

<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PB-17 — Orca Stream | Orca Wealthtech</title>
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
<script src="https://unpkg.com/lucide@latest"></script>
<script>tailwind.config={theme:{extend:{fontFamily:{head:['"Plus Jakarta Sans"','sans-serif'],sans:['Inter','sans-serif']}}}}</script>
</head>
<body class="font-sans bg-[#F8FAFC] text-[#334155] min-h-screen">
<svg width="0" height="0" class="absolute" aria-hidden="true"><symbol id="orca" viewBox="0 0 48 50"><path d="M5 31C7 19 19 9 32 13c-3 2-3 5 0 7 3 2 6 5 10 1 0 8-9 12-18 11-7 0-14-1-19-1z" fill="currentColor"/><circle cx="31" cy="18" r="1.4" fill="#48CFCB"/><path d="M4 37q5-4 10 0t10 0 10 0 10 0" fill="none" stroke="#48CFCB" stroke-width="2.5" stroke-linecap="round"/><path d="M4 42q5-4 10 0t10 0 10 0 10 0" fill="none" stroke="#1A5F7A" stroke-width="2.5" stroke-linecap="round"/><path d="M4 47q5-4 10 0t10 0 10 0 10 0" fill="none" stroke="#48CFCB" stroke-width="2.5" stroke-linecap="round"/></symbol></svg>

<aside class="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col bg-[#0B192C] text-white p-4 gap-1 z-30">
  <div id="logoD" class="px-2 py-4 mb-4"></div>
  <a href="#" class="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-white/80 hover:bg-white/10 text-sm font-semibold"><i data-lucide="layout-dashboard" class="w-5 h-5"></i>Dashboard</a>
  <a href="#" class="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-white/80 hover:bg-white/10 text-sm font-semibold"><i data-lucide="pie-chart" class="w-5 h-5"></i>Produk RDPU</a>
  <a href="#" class="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-white/80 hover:bg-white/10 text-sm font-semibold"><i data-lucide="shield-check" class="w-5 h-5"></i>Persetujuan</a>
  <a href="#" class="flex items-center gap-3 min-h-[48px] px-3 rounded-xl bg-white/10 border-l-4 border-[#48CFCB] text-white text-sm font-semibold"><i data-lucide="calendar-clock" class="w-5 h-5 text-[#48CFCB]"></i>Orca Stream</a>
  <a href="#" class="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-white/80 hover:bg-white/10 text-sm font-semibold"><i data-lucide="user" class="w-5 h-5"></i>Profil</a>
  <a href="#" class="mt-auto flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-[#EF4444] hover:bg-white/10 text-sm font-semibold"><i data-lucide="log-out" class="w-5 h-5"></i>Keluar Akun</a>
</aside>

<div class="lg:pl-60">
  <header class="lg:hidden sticky top-0 z-20 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between min-h-[64px]">
    <div id="logoM"></div>
    <button class="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl text-[#0B192C] focus:outline-none focus:ring-4 focus:ring-[#48CFCB]/25" aria-label="Buka menu"><i data-lucide="menu" class="w-6 h-6"></i></button>
  </header>
  <main id="app" class="max-w-[960px] mx-auto px-4 md:px-6 lg:px-8 py-6 lg:py-8 space-y-4 pb-32"></main>
</div>

<div id="mdl"></div>

<div class="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
  <div id="sw" class="hidden w-[300px] max-h-[60vh] overflow-y-auto bg-white rounded-2xl border border-[#E2E8F0] p-3 shadow-[0_20px_25px_-5px_rgba(11,25,44,.15)]"><div id="chips" class="grid grid-cols-2 gap-2"></div></div>
  <button id="swb" class="min-h-[48px] px-4 rounded-xl bg-[#0B192C] text-white text-sm font-semibold flex items-center gap-2 shadow-lg focus:outline-none focus:ring-4 focus:ring-[#48CFCB]/40"><i data-lucide="sliders-horizontal" class="w-5 h-5"></i>State: <span id="cs">Default</span></button>
</div>

<script>
const PR=['RDPU Dana Likuid Prima','RDPU Kas Stabil Sejahtera'];
const DF={m:'nom',v:'500000',p:PR[0]};
const MD={
  af04:{ic:'alert-triangle',h:'Persetujuan Tidak Berlaku',x:'Persetujuan Anda telah dicabut atau kedaluwarsa. Instruksi tidak disimpan.',a:'Beri Persetujuan',b:'Tutup'},
  ef03:{ic:'alert-triangle',h:'Aturan Program Berubah',x:'Aturan program atau produk berubah. Mohon tinjau ulang pengaturan Anda.',a:'Tinjau Ulang',b:'Tutup'},
  af09:{ic:'alert-triangle',h:'Batalkan Pengaturan?',x:'Batalkan pengaturan? Instruksi baru tidak akan disimpan.',a:'Ya, Batalkan',b:'Lanjutkan Mengisi',d:1}
};
const STATES={
  default:{l:'Default',d:'Formulir awal',f:{p:''}},
  loading:{l:'Loading',d:'Skeleton halaman',skel:1},
  empty:{l:'Empty',d:'Produk kosong',np:'e'},
  af01:{l:'AF-01',d:'Sesi berakhir',blk:{ic:'lock',h:'Sesi Anda Berakhir',x:'Sesi Anda telah berakhir atau akun tidak aktif. Silakan masuk kembali.',a:'Masuk ke Akun'}},
  af02:{l:'AF-02',d:'Program belum aktif',dis:1,prog:['Belum Tersedia','warning'],bn:['error','Keanggotaan atau program Anda belum aktif, sehingga instruksi belum dapat dibuat.']},
  af03:{l:'AF-03',d:'Persetujuan belum ada',dis:1,appr:['Belum Ada','warning'],bn:['warning','Anda perlu memberikan persetujuan program terlebih dahulu.','Beri Persetujuan']},
  af04:{l:'AF-04',d:'Persetujuan dicabut',rev:1,appr:['Tidak Berlaku','error'],md:'af04'},
  af05:{l:'AF-05',d:'Produk tidak tersedia',np:'a'},
  af06:{l:'AF-06',d:'Metode dibatasi',lim:1},
  af07:{l:'AF-07',d:'Nilai di luar batas',f:{v:'50000'}},
  af08:{l:'AF-08',d:'Lewat cut-off',sch:'Jadwal melewati batas pengajuan. Gunakan tanggal efektif berikutnya: 25 Jan 2027.'},
  af09:{l:'AF-09',d:'Batal sebelum konfirmasi',rev:1,md:'af09'},
  ef01:{l:'EF-01',d:'Data gaji tidak ada',f:{m:'pct',v:'5'},bn:['error','Data gaji belum tersedia atau belum terbaru. Gunakan nominal tetap atau hubungi HR Anda.','Gunakan Nominal Tetap']},
  ef02:{l:'EF-02',d:'Database gagal',rev:1,bn:['error','Instruksi belum tersimpan karena gangguan sistem. Silakan coba lagi.','Coba Lagi']},
  ef03:{l:'EF-03',d:'Validasi ulang gagal',rev:1,md:'ef03'},
  ef04:{l:'EF-04',d:'Integrasi belum siap',done:{ic:'clock',c:'warning',h:'Instruksi Tersimpan, Belum Diproses',x:'Instruksi tersimpan, belum diproses. Pemotongan gaji belum terkonfirmasi.',st:['Belum Terkonfirmasi','warning']}},
  ef05:{l:'EF-05',d:'Kirim berulang',rev:1,bl:'Menyimpan Instruksi...',cap:'Permintaan Anda sedang diproses. Mohon tidak menekan tombol berulang kali.'},
  success:{l:'Success',d:'Instruksi tersimpan',done:{ic:'check-circle-2',c:'success',h:'Instruksi Tersimpan',x:'Instruksi tersimpan dengan referensi ORS-2026-000123.',st:['Menunggu Diproses','warning']}}
};
const T={error:['#FEF2F2','#EF4444','alert-circle'],warning:['#FFFBEB','#F59E0B','alert-triangle'],info:['#F0F9FF','#0284C7','info'],success:['#ECFDF5','#10B981','check-circle-2']};
const K={
  card:'bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_4px_20px_-2px_rgba(11,25,44,.06)] p-4 sm:p-6',
  wrap:'flex items-center min-h-[48px] rounded-lg border-[1.5px] border-[#CBD5E1] bg-white px-4 gap-2 focus-within:border-[#48CFCB] focus-within:ring-4 focus-within:ring-[#48CFCB]/25',
  inp:'flex-1 w-full min-h-[48px] bg-transparent outline-none text-[#0F172A] disabled:text-[#64748B]',
  pri:'min-h-[48px] w-full rounded-xl bg-[#0B192C] hover:bg-[#162B47] text-white font-semibold px-5 flex items-center justify-center gap-2 focus:outline-none focus:ring-4 focus:ring-[#48CFCB]/40 disabled:bg-[#CBD5E1] disabled:text-[#64748B] disabled:cursor-not-allowed',
  sec:'min-h-[48px] w-full rounded-xl bg-white border-[1.5px] border-[#CBD5E1] text-[#0B192C] font-semibold px-5 flex items-center justify-center gap-2 hover:bg-[#F1F5F9] focus:outline-none focus:ring-4 focus:ring-[#48CFCB]/40',
  lab:'block text-sm font-semibold text-[#0F172A] mb-2',
  err:'text-xs text-[#EF4444] mt-1 min-h-[16px] flex items-center gap-1'
};
const $=i=>document.getElementById(i);
const fmt=n=>'Rp '+Number(n).toLocaleString('id-ID');
const logo=(dark)=>`<div class="flex items-center gap-2 ${dark?'text-white':'text-[#0B192C]'}"><svg class="w-9 h-9" aria-label="Logo Orca"><use href="#orca"/></svg><div class="leading-none"><div class="font-head font-extrabold text-xl lowercase">orca</div><div class="text-[8px] font-semibold tracking-[0.3em] mt-0.5">WEALTHTECH</div></div><span class="ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#48CFCB] text-[#0B192C]">B2B2C</span></div>`;
$('logoD').innerHTML=logo(1);$('logoM').innerHTML=logo(0);
const badge=(t,k)=>`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-[#0F172A] border" style="background:${T[k][0]};border-color:${T[k][1]}"><span class="w-1.5 h-1.5 rounded-full" style="background:${T[k][1]}"></span>${t}</span>`;
const banner=(b)=>{const [k,x,c]=b,[bg,cl,ic]=T[k];return `<div class="flex gap-3 p-4 rounded-2xl border" style="background:${bg};border-color:${cl}" role="alert"><i data-lucide="${ic}" class="w-5 h-5 shrink-0 mt-0.5" style="color:${cl}"></i><div class="text-sm flex-1"><p class="text-[#0F172A]">${x}</p>${c?`<button onclick="act('${c}')" class="${K.sec} !w-auto mt-3 text-sm">${c}</button>`:''}</div></div>`};
let F={...DF},cur='default',S=STATES.default;

function render(k,keep){
  cur=k;S=STATES[k];if(!keep)F={...DF,...(S.f||{})};
  $('cs').textContent=S.l;
  const nom=F.m=='nom',lim=S.lim;
  const head=`<div class="hidden lg:flex items-center justify-between min-h-[48px]"><p class="text-sm text-[#64748B]">Orca Stream › Atur Investasi Berkala</p><div class="flex items-center gap-2 min-h-[48px] px-3 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#0F172A]"><i data-lucide="user" class="w-5 h-5"></i>Budi Santoso</div></div>
  <div><h1 class="font-head font-bold text-2xl lg:text-[28px] leading-8 text-[#0F172A] tracking-tight">Atur Investasi Berkala</h1>
  <p class="mt-1 text-sm text-[#334155]">Atur nominal atau persentase kontribusi, pilih produk RDPU, lalu tentukan jadwal investasi berkala Anda.</p>
  <div class="flex flex-wrap gap-2 mt-3"><span class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]"><i data-lucide="building-2" class="w-4 h-4"></i>PT Contoh Sejahtera</span>${badge(...(S.prog||['Aktif','success']))}${badge(...(S.appr||['Persetujuan Berlaku','success']))}</div></div>`;
  let body='';
  if(S.blk){const b=S.blk;body=`<div class="${K.card} text-center py-10 max-w-[520px] mx-auto"><div class="w-14 h-14 mx-auto rounded-full bg-[#FEF2F2] flex items-center justify-center"><i data-lucide="${b.ic}" class="w-6 h-6 text-[#EF4444]"></i></div><h2 class="font-head font-bold text-xl text-[#0F172A] mt-4">${b.h}</h2><p class="text-sm mt-2 mb-6">${b.x}</p><button class="${K.pri}">${b.a}</button></div>`;}
  else if(S.skel){const sk=w=>`<div class="h-12 rounded-lg bg-[#E2E8F0] animate-pulse ${w}"></div>`;body=`<p class="text-sm text-[#64748B]">Memeriksa persetujuan dan aturan program Anda...</p><div class="grid lg:grid-cols-[1fr_340px] gap-4"><div class="${K.card} space-y-4">${sk('w-1/3 !h-5')}${sk('')}${sk('')}${sk('')}${sk('')}</div><div class="${K.card} space-y-4">${sk('w-1/2 !h-5')}${sk('')}${sk('')}${sk('')}</div></div>`;}
  else if(S.done){const d=S.done,c=T[d.c][1];body=`<div class="${K.card} text-center py-10 max-w-[520px] mx-auto"><div class="w-14 h-14 mx-auto rounded-full flex items-center justify-center" style="background:${T[d.c][0]}"><i data-lucide="${d.ic}" class="w-7 h-7" style="color:${c}"></i></div><h2 class="font-head font-bold text-xl text-[#0F172A] mt-4">${d.h}</h2><p class="text-sm mt-2">${d.x}</p><div class="mt-4 flex flex-col items-center gap-2"><span class="text-xs text-[#64748B]">Referensi: <b class="text-[#0F172A] tabular-nums">ORS-2026-000123</b></span>${badge(...d.st)}</div><button class="${K.pri} mt-6">Kembali ke Dashboard</button></div>`;}
  else{
    const np=S.np,dis=S.dis?'disabled':'';
    const seg=(m,t)=>`<button type="button" onclick="setM('${m}')" class="min-h-[48px] rounded-lg text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-[#48CFCB]/25 ${F.m==m?'bg-white text-[#0B192C] border-2 border-[#48CFCB]':'text-[#64748B]'}" ${dis}>${t}</button>`;
    const prod=np=='e'?`<div class="rounded-xl border-2 border-dashed border-[#CBD5E1] p-5 text-center"><i data-lucide="package-open" class="w-6 h-6 mx-auto text-[#64748B]"></i><p class="text-sm font-semibold text-[#0F172A] mt-2">Belum ada produk yang dapat dipilih untuk program Anda.</p><button class="${K.sec} mt-3">Lihat Informasi Produk</button></div>`:
      `<div class="${K.wrap}" id="wp"><select id="ip" class="${K.inp}" onchange="F.p=this.value;upd()" ${np||dis?'disabled':''}><option value="">Pilih produk RDPU</option>${PR.map(p=>`<option ${F.p==p?'selected':''}>${p}</option>`).join('')}</select></div><p id="ep" class="${K.err}">${np=='a'?'<i data-lucide="alert-circle" class="w-4 h-4"></i>Produk RDPU belum tersedia untuk program ini, jadi belum dapat dipilih.':''}</p>`;
    const sch=S.sch;
    body=(S.bn?banner(S.bn):'')+`<div class="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
    <form onsubmit="return false" class="${K.card} space-y-6 ${S.dis?'opacity-60 pointer-events-none':''}">
      <section><h3 class="font-head font-semibold text-lg text-[#0F172A] mb-3">1. Metode Kontribusi *</h3>
        <div class="grid ${lim?'grid-cols-1':'grid-cols-2'} gap-1 p-1 bg-[#F1F5F9] rounded-lg">${seg('nom','Nominal Tetap')}${lim?'':seg('pct','Persentase Gaji')}</div>
        ${lim?'<p class="text-xs text-[#64748B] mt-2">Hanya metode kontribusi yang diizinkan program Anda yang ditampilkan.</p>':''}
        <label class="${K.lab} mt-4" for="iv">${nom?'Nilai Kontribusi *':'Persentase dari Gaji *'}</label>
        <div class="${K.wrap}" id="wv">${nom?'<span class="text-[#64748B] font-semibold">Rp</span>':''}<input id="iv" inputmode="numeric" class="${K.inp} tabular-nums" value="${F.v}" oninput="F.v=this.value.replace(/\\D/g,'');chk();upd()" placeholder="${nom?'500000':'5'}" ${dis}>${nom?'':'<span class="text-[#64748B] font-semibold">%</span>'}</div>
        <p id="ev" class="${K.err}"></p><p class="text-xs text-[#64748B]">Batas: ${nom?'Rp 100.000 – Rp 2.000.000':'1% – 10% dari gaji'}</p></section>
      <section><h3 class="font-head font-semibold text-lg text-[#0F172A] mb-3">2. Produk RDPU *</h3>${prod}</section>
      <section><h3 class="font-head font-semibold text-lg text-[#0F172A] mb-3">3. Jadwal Kontribusi *</h3>
        <div class="${K.wrap}"><select class="${K.inp}" ${dis}><option>Setiap bulan</option></select></div>
        <div class="mt-3 flex gap-3 p-4 rounded-xl border" style="background:${sch?T.error[0]:T.info[0]};border-color:${sch?T.error[1]:T.info[1]}"><i data-lucide="calendar-clock" class="w-5 h-5 shrink-0" style="color:${sch?T.error[1]:T.info[1]}"></i><div class="text-sm text-[#0F172A]">${sch?sch:'Tanggal efektif: <b>25 Des 2026</b><br><span class="text-[#334155]">Batas pengajuan (cut-off): 20 Des 2026</span>'}</div></div></section>
      <div class="space-y-3"><button type="button" onclick="tin()" class="${K.pri}" ${S.dis||np?'disabled':''}>Tinjau Instruksi</button><button type="button" onclick="render('af09')" class="${K.sec} lg:hidden">Batal</button></div>
    </form>
    <aside id="S" class="${K.card} ${S.rev?'':'hidden lg:block'} lg:sticky lg:top-6">
      <h3 class="font-head font-semibold text-lg text-[#0F172A]">Ringkasan Instruksi</h3>
      <dl class="mt-2">${[['Metode','sm'],['Nilai','sv'],['Produk','sp'],['Frekuensi','sf'],['Tanggal efektif','sd'],['Cut-off','sc']].map(([a,i])=>`<div class="flex justify-between gap-4 py-3 border-b border-[#E2E8F0] text-sm"><dt class="text-[#64748B]">${a}</dt><dd id="${i}" class="font-semibold text-[#0F172A] text-right tabular-nums"></dd></div>`).join('')}</dl>
      <div class="flex gap-2 mt-4 p-3 rounded-xl bg-[#F0F9FF] text-xs text-[#334155]"><i data-lucide="info" class="w-4 h-4 shrink-0 text-[#0284C7]"></i>Instruksi disimpan sebagai konfigurasi. Pemotongan gaji dan investasi diproses pihak berwenang.</div>
      <div class="space-y-3 mt-4"><button type="button" id="sb" onclick="save()" class="${K.pri}" ${S.bl?'disabled':''}>${S.bl?`<i data-lucide="loader-2" class="w-5 h-5 animate-spin"></i>${S.bl}`:'Konfirmasi &amp; Simpan'}</button>${S.cap?`<p class="text-xs text-[#64748B] text-center">${S.cap}</p>`:''}<button type="button" onclick="render('af09')" class="${K.sec}">Batal</button></div>
    </aside></div>`;
  }
  $('app').innerHTML=head+body;
  const m=MD[S.md];
  $('mdl').innerHTML=m?`<div class="fixed inset-0 z-40 flex items-center justify-center p-4" style="background:rgba(11,25,44,.55)" role="dialog"><div class="${K.card} w-full max-w-[420px] !p-6 shadow-[0_20px_25px_-5px_rgba(11,25,44,.15)]"><div class="w-12 h-12 rounded-full bg-[#FFFBEB] flex items-center justify-center"><i data-lucide="${m.ic}" class="w-6 h-6 text-[#F59E0B]"></i></div><h3 class="font-head font-semibold text-lg text-[#0F172A] mt-3">${m.h}</h3><p class="text-sm mt-1">${m.x}</p><div class="space-y-3 mt-6"><button onclick="render('default')" class="${m.d?K.pri+' !bg-[#EF4444] hover:!bg-[#DC2626]':K.pri}">${m.a}</button><button onclick="render('default')" class="${K.sec}">${m.b}</button></div></div></div>`:'';
  lucide.createIcons();
  if($('iv')){chk(!S.sch&&k!='default'&&k!='af07'?0:0);upd();}
  document.querySelectorAll('#chips button').forEach(b=>{const on=b.dataset.k==k;b.className=`min-h-[48px] rounded-lg border-[1.5px] px-2 text-left focus:outline-none focus:ring-4 focus:ring-[#48CFCB]/25 ${on?'border-[#48CFCB] bg-[#F0FDFA]':'border-[#CBD5E1] bg-white'}`});
}
function chk(){
  const nom=F.m=='nom',v=+F.v,[mn,mx]=nom?[100000,2000000]:[1,10],f=n=>nom?fmt(n):n+'%';
  const bad=!F.v||isNaN(v)||v<mn||v>mx;
  if(!$('ev'))return bad;
  $('ev').innerHTML=bad&&F.v?`<i data-lucide="alert-circle" class="w-4 h-4"></i>Nilai di luar batas. Masukkan antara ${f(mn)} dan ${f(mx)}.`:(bad?`<i data-lucide="alert-circle" class="w-4 h-4"></i>Nilai kontribusi wajib diisi.`:'');
  $('wv').classList.toggle('!border-[#EF4444]',bad);
  lucide.createIcons();return bad;
}
function upd(){
  const nom=F.m=='nom',s=(i,t)=>{if($(i))$(i).textContent=t};
  s('sm',nom?'Nominal Tetap':'Persentase Gaji');s('sv',F.v?(nom?fmt(F.v):F.v+'% dari gaji'):'—');s('sp',F.p||'—');s('sf','Setiap bulan');
  s('sd',S.sch?'—':'25 Des 2026');s('sc','20 Des 2026');
}
function setM(m){F.m=m;F.v=m=='pct'?'5':'500000';render(cur,1)}
function tin(){
  const bad=chk();
  if(!F.p&&$('ep')){$('ep').innerHTML='<i data-lucide="alert-circle" class="w-4 h-4"></i>Pilih produk RDPU terlebih dahulu.';$('wp').classList.add('!border-[#EF4444]');lucide.createIcons();return false}
  if(bad)return false;
  $('S').classList.remove('hidden');$('S').scrollIntoView({behavior:'smooth',block:'start'});return true;
}
function save(){
  if(!tin())return;
  const b=$('sb');b.disabled=true;b.innerHTML='<i data-lucide="loader-2" class="w-5 h-5 animate-spin"></i>Menyimpan Instruksi...';lucide.createIcons();
  setTimeout(()=>render('success'),900);
}
function act(c){
  if(c=='Gunakan Nominal Tetap')setM('nom');
  else if(c=='Coba Lagi')save();
  else render('default');
}
$('chips').innerHTML=Object.entries(STATES).map(([k,s])=>`<button data-k="${k}" onclick="render('${k}')"><span class="block text-xs font-semibold text-[#0F172A]">${s.l}</span><span class="block text-[10px] leading-3 text-[#64748B]">${s.d}</span></button>`).join('');
$('swb').onclick=()=>$('sw').classList.toggle('hidden');
render('default');
</script>
</body>
</html>

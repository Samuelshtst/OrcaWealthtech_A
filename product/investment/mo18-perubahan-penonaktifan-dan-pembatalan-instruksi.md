<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PB-18 — Kelola Instruksi Investasi | Orca Wealthtech</title>
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet">
<script src="https://unpkg.com/lucide@latest"></script>
<script>tailwind.config={theme:{extend:{fontFamily:{head:['"Plus Jakarta Sans"','sans-serif'],sans:['Inter','sans-serif']}}}}</script>
</head>
<body class="bg-[#F8FAFC] text-[#334155] font-sans min-h-screen">
<svg width="0" height="0" class="absolute" aria-hidden="true"><symbol id="orca" viewBox="0 0 48 48"><path fill="currentColor" d="M4 25C9 9 26 4 36 14c2 2 4 3 8 3-2 3-5 4-8 3 0 6-5 10-11 9 2-4 1-8-3-10-5-2-10 0-14 5z"/><path d="M4 34q5-4 10 0t10 0t10 0t10 0" stroke="#1A5F7A" fill="none" stroke-width="2.5" stroke-linecap="round"/><path d="M4 39q5-4 10 0t10 0t10 0t10 0" stroke="#48CFCB" fill="none" stroke-width="2.5" stroke-linecap="round"/><path d="M4 44q5-4 10 0t10 0t10 0t10 0" stroke="#48CFCB" fill="none" stroke-width="2.5" stroke-linecap="round"/></symbol></svg>

<div id="toast" class="hidden fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-md z-50 shadow-lg"></div>

<div class="lg:flex min-h-screen">
  <aside class="hidden lg:flex flex-col w-60 shrink-0 bg-[#0B192C] p-4 sticky top-0 h-screen">
    <div data-logo="1" class="flex items-center gap-2 px-2 py-4"></div>
    <nav class="flex flex-col gap-1 mt-4">
      <a href="#" class="min-h-[48px] flex items-center gap-3 px-3 rounded-lg text-white/80 hover:bg-white/10 font-semibold text-sm"><i data-lucide="layout-dashboard" class="w-5 h-5"></i>Dashboard</a>
      <a href="#" class="min-h-[48px] flex items-center gap-3 px-3 rounded-lg bg-white/10 text-white border-l-2 border-[#48CFCB] font-semibold text-sm"><i data-lucide="waves" class="w-5 h-5"></i>Orca Stream</a>
      <a href="#" class="min-h-[48px] flex items-center gap-3 px-3 rounded-lg text-[#EF4444] hover:bg-white/10 font-semibold text-sm"><i data-lucide="log-out" class="w-5 h-5"></i>Keluar Akun</a>
    </nav>
  </aside>

  <div class="flex-1 min-w-0">
    <header class="lg:hidden bg-white border-b border-[#E2E8F0] px-4 h-14 flex items-center gap-2"><div data-logo="0" class="flex items-center gap-2"></div></header>
    <header class="hidden lg:flex items-center justify-between bg-white border-b border-[#E2E8F0] px-8 h-16 text-sm">
      <p class="text-[#64748B]">Orca Stream <span class="mx-1">/</span> Instruksi #INS-0001 <span class="mx-1">/</span> <span class="text-[#0F172A] font-semibold">Kelola</span></p>
      <button class="min-h-[48px] flex items-center gap-2 px-3 rounded-lg hover:bg-[#F1F5F9] font-semibold text-[#0F172A]"><i data-lucide="circle-user" class="w-5 h-5"></i>Budi Santoso<i data-lucide="chevron-down" class="w-4 h-4"></i></button>
    </header>

    <main class="max-w-[1200px] mx-auto p-4 lg:p-8">
      <a href="#" class="lg:hidden inline-flex items-center gap-2 min-h-[48px] text-[#1A5F7A] font-semibold"><i data-lucide="arrow-left" class="w-5 h-5"></i>Orca Stream</a>
      <div id="banner" class="mb-4"></div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="font-head font-bold text-2xl lg:text-[28px] leading-8 lg:leading-9 tracking-tight text-[#0F172A]">Kelola Instruksi Investasi</h1>
        <span id="badge"></span>
      </div>
      <div id="full" class="hidden mt-4"></div>
      <div id="grid" class="grid lg:grid-cols-2 gap-4 lg:gap-6 mt-4 items-start">
        <section data-card>
          <div id="curs" class="hidden"></div>
          <div id="curc" class="space-y-4">
            <div class="flex items-center justify-between"><h2 class="font-head font-semibold text-lg text-[#0F172A]">Instruksi Saat Ini</h2><span class="text-xs text-[#64748B]">#INS-0001</span></div>
            <div id="cbanner"></div>
            <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt class="text-[#64748B]">Kontribusi</dt><dd id="kon" class="text-right font-semibold text-base text-[#0F172A] tabular-nums"></dd>
              <dt class="text-[#64748B]">Jadwal</dt><dd class="text-right text-[#0F172A]">Setiap tanggal 25</dd>
              <dt class="text-[#64748B]">Berlaku sejak</dt><dd class="text-right text-[#0F172A]">Periode berjalan</dd>
              <dt class="text-[#64748B]">Versi</dt><dd id="ver" class="text-right text-[#0F172A]"></dd>
            </dl>
            <p class="flex gap-2 text-xs text-[#64748B]"><i data-lucide="info" class="w-4 h-4 shrink-0 text-[#0284C7]"></i>Batas pengajuan periode ini: 20 Desember 2026</p>
            <div class="grid gap-3">
              <div class="lg:hidden"><button id="chg" data-b="p" onclick="document.getElementById('frm').scrollIntoView({behavior:'smooth'})"><i data-lucide="pencil" class="w-5 h-5"></i>Ubah Instruksi</button></div>
              <button id="deact" data-b="s" onclick="set('ef06')"><i data-lucide="power" class="w-5 h-5"></i>Nonaktifkan Instruksi</button>
              <a href="#pb-19" data-b="s">Lihat Status Proses<i data-lucide="chevron-right" class="w-5 h-5"></i></a>
            </div>
          </div>
        </section>

        <section id="frm" data-card>
          <div id="frms" class="hidden"></div>
          <div id="frmc" class="space-y-4">
            <h2 class="font-head font-semibold text-lg text-[#0F172A]">Ubah Instruksi</h2>
            <div>
              <p class="text-sm font-semibold text-[#0F172A] mb-1">Metode kontribusi</p>
              <div class="flex gap-1 p-1 bg-[#F1F5F9] rounded-lg"><button id="sn" data-seg onclick="md('n')">Nominal</button><button id="sp" data-seg onclick="md('p')">Persentase</button></div>
            </div>
            <div>
              <label id="lab" for="amt" class="block text-sm font-semibold text-[#0F172A] mb-1"></label>
              <div id="inw" data-w><span id="pre" class="font-semibold text-[#64748B]"></span><input id="amt" inputmode="numeric" oninput="val()" class="flex-1 min-w-0 min-h-[48px] bg-transparent outline-none tabular-nums text-[#0F172A] disabled:text-[#64748B]"><span id="suf" class="font-semibold text-[#64748B]"></span></div>
              <p id="err" class="hidden text-xs text-[#EF4444] mt-1" role="alert"></p>
              <p id="help" class="text-xs text-[#64748B] mt-1"></p>
            </div>
            <div>
              <label for="frek" class="block text-sm font-semibold text-[#0F172A] mb-1">Frekuensi *</label>
              <div data-w><select id="frek" class="w-full min-h-[48px] bg-transparent outline-none disabled:text-[#64748B]"><option>Bulanan</option></select></div>
            </div>
            <div>
              <label for="tgl" class="block text-sm font-semibold text-[#0F172A] mb-1">Tanggal potongan *</label>
              <div data-w><select id="tgl" onchange="val()" class="w-full min-h-[48px] bg-transparent outline-none disabled:text-[#64748B]"></select></div>
            </div>
            <div id="fbanner"></div>
            <div class="bg-[#F1F5F9] rounded-xl p-4 text-sm space-y-1">
              <h3 class="font-head font-semibold text-lg text-[#0F172A]">Ringkasan Perubahan</h3>
              <p class="tabular-nums"><span id="old"></span> → <b id="new" class="text-[#0F172A]"></b></p>
              <p>Jadwal: setiap tanggal <b id="jdw"></b></p>
              <p>Berlaku mulai <b id="eff" class="text-[#0F172A]"></b></p>
              <p id="imp"></p>
              <p class="text-xs text-[#64748B] pt-1">Periksa kembali perubahan Anda sebelum disimpan.</p>
            </div>
            <div class="grid gap-3">
              <button id="save" data-b="p" onclick="go('ac2')">Simpan Perubahan</button>
              <button id="cancel" data-b="s" onclick="set('af06')">Batalkan</button>
            </div>
            <p id="hint" class="text-xs text-[#64748B] text-center"></p>
          </div>
        </section>
      </div>
    </main>
  </div>
</div>

<div id="modal" class="hidden fixed inset-0 z-40 flex items-end lg:items-center justify-center bg-[#0B192C]/55 lg:p-4" role="dialog" aria-modal="true">
  <div class="bg-white w-full lg:max-w-[480px] rounded-t-2xl lg:rounded-2xl p-6 space-y-4 shadow-[0_20px_25px_-5px_rgba(11,25,44,0.15)]">
    <div class="flex items-center gap-3"><i data-lucide="alert-triangle" class="w-6 h-6 shrink-0 text-[#F59E0B]"></i><h3 id="mt" class="font-head font-semibold text-lg text-[#0F172A]"></h3></div>
    <p id="mx" class="text-sm"></p>
    <div class="grid gap-3"><button id="mok" onclick="go(STATES[key].next)"></button><button id="mno" data-b="s" onclick="set('default')"></button></div>
  </div>
</div>

<div class="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
  <div id="sw" class="hidden w-72 max-h-[60vh] overflow-auto bg-white border border-[#E2E8F0] rounded-2xl p-2 shadow-[0_20px_25px_-5px_rgba(11,25,44,0.15)]"></div>
  <button id="swb" class="min-h-[48px] flex items-center gap-2 px-4 rounded-full bg-[#0B192C] text-white font-semibold text-sm shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"><i data-lucide="layers" class="w-5 h-5"></i>State: <span id="swl">Default</span></button>
</div>

<script>
const STATES={
default:{l:'Default'},
loading:{l:'Loading',load:1,t:'Memuat instruksi Anda...'},
empty:{l:'Empty',full:['file-plus-2','Belum ada instruksi untuk dikelola','Buat instruksi investasi berkala terlebih dahulu di Orca Stream.','Ke Orca Stream']},
af01:{l:'AF-01 Sesi tidak valid',full:['lock','Sesi berakhir','Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.','Masuk ke Akun']},
af02:{l:'AF-02 Bukan pemilik',full:['shield-alert','Akses ditolak','Anda tidak memiliki akses ke instruksi ini.','Kembali ke Orca Stream']},
af03:{l:'AF-03 Tidak dapat diubah',dis:1,badge:['Sedang Diproses','info'],bn:['t','info','Instruksi ini sedang diproses dan tidak dapat diubah saat ini.']},
af04:{l:'AF-04 Input tidak valid',val:'50000',err:'Nominal harus antara Rp 100.000 dan Rp 5.000.000. Instruksi lama Anda tetap berlaku.',errP:'Persentase harus antara 1% dan 20%. Instruksi lama Anda tetap berlaku.'},
af05:{l:'AF-05 Cut-off terlewati',cut:1,bn:['f','warning','Batas pengajuan periode ini sudah lewat. Perubahan Anda berlaku mulai periode berikutnya.']},
af06:{l:'AF-06 Batal sebelum konfirmasi',modal:['Batalkan perubahan?','Data yang Anda isi tidak akan disimpan.','Ya, Batalkan','d','Lanjutkan Mengubah'],next:'default'},
af07:{l:'AF-07 Persetujuan dicabut',dis:1,bn:['t','error','Persetujuan program Anda tidak berlaku, sehingga perubahan belum dapat diproses.']},
ef01:{l:'EF-01 Status gagal dimuat',dis:1,bn:['c','error','Status terbaru belum dapat dimuat.',1]},
ef02:{l:'EF-02 Penyimpanan gagal',bn:['f','error','Permintaan belum tersimpan. Instruksi Anda sebelumnya tetap berlaku.',1]},
ef03:{l:'EF-03 Partner gagal/timeout',badge:['Menunggu Verifikasi','warning'],bn:['t','warning','Menunggu Verifikasi dari sistem pemroses. Kami belum dapat memastikan perubahan Anda berlaku.']},
ef04:{l:'EF-04 Permintaan berulang',saving:1,t:'Memproses...',h:'Mohon tunggu, jangan kirim ulang.'},
ef05:{l:'EF-05 Cut-off berubah',cut:1,modal:['Periode berlaku berubah','Periode berlaku berubah. Silakan tinjau ringkasan terbaru lalu konfirmasi kembali.','Konfirmasi Ulang','p','Tutup'],next:'ac2'},
ef06:{l:'EF-06 Nonaktif setelah proses berjalan',modal:['Nonaktifkan instruksi investasi?','Instruksi berhenti mulai Periode Desember 2026. Penonaktifan hanya menghentikan periode mendatang. Proses yang sudah berjalan tidak dibatalkan.','Ya, Nonaktifkan','d','Batalkan'],next:'ac3'},
ac2:{l:'Success: Perubahan tersimpan',v:1,toast:'Perubahan berhasil disimpan. Versi 3 kini tercatat di riwayat.'},
ac3:{l:'Success: Penonaktifan diterima',dis:1,badge:['Akan Nonaktif','warning'],toast:'Permintaan penonaktifan diterima. Instruksi berhenti mulai Periode Desember 2026.'},
ac5:{l:'AC-5 Gagal (tidak tampil berhasil)',badge:['Gagal','error'],bn:['t','error','Perubahan belum berhasil. Silakan coba lagi.',1]}
};
const $=i=>document.getElementById(i),fmt=n=>'Rp '+(+n).toLocaleString('id-ID');
const C={info:['#0284C7','#F0F9FF','info'],warning:['#F59E0B','#FFFBEB','alert-triangle'],error:['#EF4444','#FEF2F2','alert-circle'],success:['#10B981','#ECFDF5','check-circle-2']};
const BASE='min-h-[48px] w-full rounded-xl px-4 font-semibold text-base inline-flex items-center justify-center gap-2 transition disabled:bg-[#CBD5E1] disabled:text-[#64748B] disabled:border-transparent disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25';
const B={p:'bg-[#0B192C] hover:bg-[#162B47] text-white',s:'bg-white border-[1.5px] border-[#CBD5E1] text-[#0B192C] hover:bg-[#F1F5F9]',d:'bg-[#EF4444] text-white hover:opacity-90'};
const WR='flex items-center gap-2 min-h-[48px] bg-white border-[1.5px] border-[#CBD5E1] rounded-lg px-4 focus-within:border-[#48CFCB] focus-within:ring-4 focus-within:ring-[#48CFCB]/25';
const CARD='bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(11,25,44,0.06)]';
const SEG='min-h-[48px] flex-1 rounded-md font-semibold text-sm disabled:opacity-60';
const logo=r=>{const k=r?'text-white':'text-[#0B192C]';return `<svg class="w-9 h-9 ${k}"><use href="#orca"/></svg><div class="leading-none"><div class="font-head font-bold text-xl ${k}">orca</div><div class="text-[8px] tracking-[0.25em] font-semibold ${k}">WEALTHTECH</div></div><span class="ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-[#48CFCB] text-[#0B192C]">B2B2C</span>`};
const bn=(t,x,r)=>{const[c,g,i]=C[t];return `<div role="alert" class="flex gap-3 rounded-xl border p-4 text-sm" style="border-color:${c};background:${g}"><i data-lucide="${i}" class="w-5 h-5 shrink-0" style="color:${c}"></i><div class="flex-1"><p>${x}</p>${r?`<button onclick="set('default')" class="min-h-[48px] -mb-2 font-semibold text-[#1A5F7A] underline">Coba Lagi</button>`:''}</div></div>`};
const sk=()=>'<div class="animate-pulse space-y-3">'+['w-1/2 h-6','w-full h-12','w-full h-12','w-3/4 h-12'].map(c=>`<div class="bg-[#E2E8F0] rounded-lg ${c}"></div>`).join('')+`</div><p class="text-sm text-[#64748B] mt-3">${STATES.loading.t}</p>`;
let key='default',mode='n',tm;
const lock=()=>{const s=STATES[key];return !!(s.dis||s.saving||s.load)};
function initB(){document.querySelectorAll('[data-b]').forEach(e=>e.className=BASE+' '+B[e.dataset.b]);window.lucide&&lucide.createIcons()}
function val(){const n=+$('amt').value.replace(/\D/g,''),p=mode=='p',bad=!n||(p?n<1||n>20:n<1e5||n>5e6),e=bad?STATES.af04[p?'errP':'err']:'';
 $('err').textContent=e;$('err').classList.toggle('hidden',!e);$('inw').classList.toggle('!border-[#EF4444]',!!e);$('amt').setAttribute('aria-invalid',!!e);$('save').disabled=!!e||lock();
 const s=STATES[key];$('old').textContent='Rp 500.000';$('new').textContent=p?n+'%':fmt(n);$('jdw').textContent=$('tgl').value;
 $('eff').textContent=s.cut?'Periode Januari 2027':'Periode Desember 2026';
 $('imp').textContent=s.cut?'Karena batas pengajuan sudah lewat, perubahan berlaku pada periode berikutnya.':'Perubahan berlaku pada periode berjalan.'}
function md(m){mode=m;const p=m=='p';
 $('lab').textContent=p?'Persentase kontribusi *':'Nominal kontribusi *';$('pre').textContent=p?'':'Rp';$('suf').textContent=p?'%':'';
 $('help').textContent=p?'Min 1% – maks 20%':'Min Rp 100.000 – maks Rp 5.000.000';$('amt').value=p?'10':'750000';
 ['n','p'].forEach(x=>{$('s'+x).className=SEG+(x==m?' bg-white border border-[#48CFCB] text-[#0B192C] shadow-sm':' text-[#64748B]');$('s'+x).setAttribute('aria-pressed',x==m)});val()}
function go(n){if(n=='default')return set(n);set('ef04');setTimeout(()=>set(n),1000)}
function set(k){key=k;const s=STATES[k],L=!!s.load,lk=lock(),F=s.full;
 $('swl').textContent=s.l;$('sw').classList.add('hidden');
 document.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('bg-[#48CFCB]/25',b.dataset.k==k));
 ['banner','cbanner','fbanner'].forEach(i=>$(i).innerHTML='');
 if(s.bn){const[w,t,x,r]=s.bn;$({t:'banner',c:'cbanner',f:'fbanner'}[w]).innerHTML=bn(t,x,r)}
 const[bt,bc]=s.badge||['Aktif','success'],c=C[bc];
 $('badge').classList.toggle('hidden',L||!!F);
 $('badge').innerHTML=`<span class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-[#0F172A]" style="background:${c[1]}"><i data-lucide="${c[2]}" class="w-4 h-4" style="color:${c[0]}"></i>${bt}</span>`;
 $('full').classList.toggle('hidden',!F);$('grid').classList.toggle('hidden',!!F);
 if(F)$('full').innerHTML=`<div class="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center flex flex-col items-center gap-3 shadow-[0_4px_20px_-2px_rgba(11,25,44,0.06)]"><i data-lucide="${F[0]}" class="w-12 h-12 text-[#1A5F7A]"></i><h2 class="font-head font-bold text-2xl text-[#0F172A]">${F[1]}</h2><p class="max-w-md">${F[2]}</p><button data-b="p" style="max-width:320px">${F[3]}</button></div>`;
 ['cur','frm'].forEach(x=>{const e=$(x=='cur'?'curc':'frmc'),q=$(x=='cur'?'curs':'frms');e.classList.toggle('hidden',L);q.classList.toggle('hidden',!L);if(L)q.innerHTML=sk()});
 $('kon').textContent=s.v?(mode=='p'?$('amt').value+'%':fmt($('amt').value)):'Rp 500.000';
 $('ver').textContent=s.v?'Versi 3 · Diubah hari ini':'Versi 2 · Diubah 12 November 2026';
 if(s.val)$('amt').value=s.val;else if($('amt').value==STATES.af04.val)$('amt').value=mode=='p'?'10':'750000';
 document.querySelectorAll('#frmc input,#frmc select,[data-seg]').forEach(e=>e.disabled=lk);
 document.querySelectorAll('[data-w]').forEach(e=>e.classList.toggle('!bg-[#F1F5F9]',lk));
 ['chg','deact','cancel'].forEach(i=>$(i).disabled=lk);
 $('save').innerHTML=s.saving?`<i data-lucide="loader-2" class="animate-spin w-5 h-5"></i>${s.t}`:'Simpan Perubahan';
 $('hint').textContent=s.saving?s.h:'';
 const M=s.modal;$('modal').classList.toggle('hidden',!M);
 if(M){$('mt').textContent=M[0];$('mx').textContent=M[1];$('mok').textContent=M[2];$('mok').dataset.b=M[3];$('mno').textContent=M[4]}
 const T=$('toast');T.classList.toggle('hidden',!s.toast);clearTimeout(tm);
 if(s.toast){T.innerHTML=bn('success',s.toast);tm=setTimeout(()=>T.classList.add('hidden'),6000)}
 val();initB()}
document.querySelectorAll('[data-logo]').forEach(e=>e.innerHTML=logo(e.dataset.logo=='1'));
document.querySelectorAll('[data-w]').forEach(e=>e.className=WR);
document.querySelectorAll('[data-card]').forEach(e=>e.className=CARD);
$('tgl').innerHTML=Array.from({length:28},(_,i)=>`<option ${i==24?'selected':''}>${i+1}</option>`).join('');
$('sw').innerHTML=Object.entries(STATES).map(([k,s])=>`<button data-k="${k}" onclick="set('${k}')" class="w-full text-left min-h-[48px] px-3 rounded-lg text-sm font-semibold hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25">${s.l}</button>`).join('');
$('swb').onclick=()=>$('sw').classList.toggle('hidden');
md('n');set('default');
</script>
</body>
</html>
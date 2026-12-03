const $ = s => document.querySelector(s);
const samples = [
 ['Pixel Studio','Fotografi','Beri setiap foto sentuhan kreatif versimu.','Filter kreatif\nAlat edit lengkap','2.4.0','purple','✦'],
 ['Orbit Player','Hiburan','Ruang untuk semua musik favoritmu.','Tema kustom\nEqualizer audio','3.1.2','green','◉'],
 ['Taskflow','Produktivitas','Rapikan ide, selesaikan hal yang berarti.','Workspace kustom\nTampilan kalender','1.8.5','blue','✓'],
 ['Pocket Racer','Game','Sirkuit baru. Tantangan baru. Giliranmu.','Pilihan kendaraan\nSirkuit tambahan','4.2.0','orange','ϟ'],
 ['Luma Icons','Personalisasi','Tampilan baru untuk layar sehari-harimu.','Paket ikon\nPalet warna','2.0.1','pink','◈'],
 ['Zen Notes','Produktivitas','Tempat sederhana untuk ide luar biasa.','Tema tambahan\nFormat catatan','1.3.0','cyan','≋']
].map(([name,category,description,features,version,tone,icon], i) => ({name,category,description,features,version,tone,icon,id:`sample-${i}`,sample:true,size:0,downloads:0}));
let apps = [], category = 'Semua', loading = true;
const tones = {Game:'orange',Produktivitas:'blue',Fotografi:'purple',Hiburan:'green',Personalisasi:'pink'};
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
const size = bytes => bytes < 1048576 ? `${(bytes/1024).toFixed(1)} KB` : `${(bytes/1048576).toFixed(1)} MB`;
function icon(a) { return el('div',`app-icon tone-${a.tone || tones[a.category] || 'cyan'}`,a.icon || a.name.slice(0,1).toUpperCase()); }
function render() {
 const query = $('#search').value.trim().toLocaleLowerCase('id');
 const filtered = (apps.length ? apps : samples).filter(a => (category === 'Semua' || a.category === category) && `${a.name} ${a.description} ${a.features}`.toLocaleLowerCase('id').includes(query));
 if ($('#sort').value === 'popular') filtered.sort((a,b)=>b.downloads-a.downloads);
 else if ($('#sort').value === 'name') filtered.sort((a,b)=>a.name.localeCompare(b.name,'id'));
 else filtered.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
 $('#app-grid').replaceChildren(); $('#result-count').textContent = `${filtered.length} aplikasi${apps.length ? '' : ' contoh'}`;
 $('#sample-label').hidden = !!apps.length; $('#empty').hidden = !!filtered.length;
 for (const a of filtered) {
  const card=el('button','card'), top=el('div','card-top'), heading=el('div'), title=el('h3','app-name',a.name), bottom=el('div','card-bottom'); card.type='button';
  title.append(el('span','badge',a.sample?'DEMO':'MOD')); heading.append(title,el('span','category',a.category)); top.append(icon(a),heading);
  bottom.append(el('span','',`v${a.version}`),el('span','',a.sample?'Contoh aplikasi':`${size(a.size)} · ↓ ${a.downloads.toLocaleString('id')}`),el('span','arrow','↗'));
  card.append(top,el('p','description',a.description),el('span','tag',a.features.split('\n')[0]),bottom); card.addEventListener('click',()=>detail(a)); $('#app-grid').append(card);
 }
}
async function load() {
 $('#load-error').hidden=true;
 try { const r=await fetch('/api/apps'); if(!r.ok) throw Error(); apps=await r.json(); loading=false; render(); }
 catch { $('#load-error').hidden=false; $('#result-count').textContent='Koleksi tidak tersedia'; }
}
function detail(a) {
 const content=$('#detail-content'); content.replaceChildren(); content.append(el('div','eyebrow muted',a.sample?'PRATINJAU KOLEKSI':'APP DETAILS'));
 const header=el('div','detail-header'), title=el('div'), meta=el('div','detail-meta'); title.append(el('h2','',a.name),el('p','',a.category)); header.append(icon(a),title);
 for(const [label,value] of [['Versi',a.version],['Ukuran',a.sample?'—':size(a.size)],['Download',a.sample?'—':a.downloads.toLocaleString('id')]]) { const item=el('div'); item.append(el('small','',label),document.createTextNode(value)); meta.append(item); }
 content.append(header,meta,el('h3','','Tentang aplikasi'),el('p','detail-body',a.description),el('h3','','Fitur modifikasi'),el('div','detail-features',a.features));
 if(a.sample) content.append(el('p','sample-note','Ini adalah aplikasi contoh untuk pratinjau tampilan. Upload aplikasimu untuk menampilkan file yang bisa diunduh.'));
 else { const link=el('a','button detail-download',`Download ${a.extension.slice(1).toUpperCase()} · ${size(a.size)} ↓`); link.href=`/download/${a.id}`; content.append(link); }
 $('#detail-dialog').showModal();
}
document.querySelectorAll('.filter').forEach(button=>{ button.setAttribute('aria-pressed',String(button.classList.contains('selected'))); button.addEventListener('click',()=>{category=button.dataset.category;document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});if(!loading)render();});});
$('#search').addEventListener('input',()=>{if(!loading)render();});$('#sort').addEventListener('change',()=>{if(!loading)render();});$('#reset').addEventListener('click',()=>{$('#search').value='';document.querySelector('.filter').click();});$('#retry').addEventListener('click',load);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();$('#search').focus();}});
document.querySelectorAll('.upload-trigger').forEach(b=>b.addEventListener('click',()=>$('#upload-dialog').showModal()));
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.close').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});});
const fileInput=$('#app-file');function showFile(){const f=fileInput.files[0];$('#file-title').textContent=f?`${f.name} · ${size(f.size)}`:'Pilih file atau tarik ke sini';}fileInput.addEventListener('change',showFile);
$('#file-zone').addEventListener('dragover',e=>{e.preventDefault();$('#file-zone').classList.add('drag');});$('#file-zone').addEventListener('dragleave',()=>$('#file-zone').classList.remove('drag'));$('#file-zone').addEventListener('drop',e=>{e.preventDefault();$('#file-zone').classList.remove('drag');if(e.dataTransfer.files.length){fileInput.files=e.dataTransfer.files;showFile();}});
$('#upload-form').addEventListener('submit',e=>{
 e.preventDefault();const form=e.currentTarget,file=fileInput.files[0],status=$('#upload-status'),button=form.querySelector('.submit');
 if(!file||! /\.(apk|xapk)$/i.test(file.name)){status.textContent='Pilih file APK atau XAPK.';return;}
 if(file.size>200*1048576){status.textContent='File melebihi batas 200 MB.';return;}
 const metadata=Object.fromEntries(['name','version','category','description','features'].map(k=>[k,form.elements[k].value.trim()]));metadata.filename=file.name;
 const xhr=new XMLHttpRequest();xhr.open('POST','/api/apps');xhr.setRequestHeader('Authorization',`Bearer ${form.elements.token.value.trim()}`);xhr.setRequestHeader('X-App-Metadata',encodeURIComponent(JSON.stringify(metadata)));xhr.setRequestHeader('Content-Type','application/octet-stream');xhr.timeout=600000;
 button.disabled=true;button.textContent='Mengupload…';status.textContent='Jangan tutup halaman sampai upload selesai.';$('#upload-progress').hidden=false;$('#upload-progress').value=0;
 xhr.upload.onprogress=event=>{if(event.lengthComputable)$('#upload-progress').value=event.loaded/event.total*100;};
 const done=()=>{button.disabled=false;button.textContent='Publikasikan aplikasi ↗';$('#upload-progress').hidden=true;};
 xhr.onload=()=>{done();let response;try{response=JSON.parse(xhr.responseText);}catch{status.textContent='Respons server tidak valid. Coba lagi.';return;}if(xhr.status!==201){status.textContent=response.error||'Upload gagal.';return;}apps.unshift(response);loading=false;$('#search').value='';document.querySelector('.filter').click();form.reset();showFile();status.textContent='';$('#upload-dialog').close();$('#toast').textContent='Aplikasi berhasil dipublikasikan!';$('#toast').hidden=false;setTimeout(()=>$('#toast').hidden=true,4500);$('#explore').scrollIntoView({behavior:'smooth'});};
 xhr.onerror=()=>{done();status.textContent='Koneksi terputus. Periksa koneksi lalu coba lagi.';};xhr.ontimeout=()=>{done();status.textContent='Waktu upload habis. Coba lagi.';};xhr.send(file);
});
$('#year').textContent=new Date().getFullYear();load();

// AKBAR SCANNER iPhone Safari camera patch
// Requires ZXing Browser script loaded before this file in index.html.
const $=id=>document.getElementById(id), KEY="akbar-scanner-v1";
let records=[];let controls=null;let scanning=false;let lastRaw="",lastAt=0;
try{records=JSON.parse(localStorage.getItem(KEY)||"[]")}catch{records=[]}
function save(){localStorage.setItem(KEY,JSON.stringify(records));render()}
function clean(s){return (s||"").toString().trim()}
function cityFromText(raw){
 const t=raw.toUpperCase().replace(/[^A-Z0-9\s]/g," ");
 const aliases=[["TASIKMALAYA","Tasikmalaya"],["TASIK","Tasikmalaya"],["BALARAJA","Balaraja"],["JAKARTA","Jakarta"],["CIAMIS","Ciamis"],["CIAMIN","Ciamis"],["BANJAR","Banjar"],["BANDUNG","Bandung"],["GARUT","Garut"],["SUKABUMI","Sukabumi"],["BOGOR","Bogor"],["SERANG","Serang"]];
 const m=t.match(/TURUN\s*DI\s*([A-Z\s]{3,35})/),s=m?m[1]:t;
 for(const [k,v] of aliases)if(new RegExp("\\b"+k+"\\b").test(s))return v;return "";
}
function ticketFromText(raw){const m=raw.replace(/\s/g,"").match(/T\d{8,}/i);return m?m[0].toUpperCase():clean(raw).slice(0,120)}
function status(s){const el=$("scanStatus");if(el)el.textContent=s}
function addTicket(id,city,source="manual"){
 id=clean(id);city=clean(city);if(!id||!city){status("Nomor tiket dan kota tujuan wajib diisi.");return false}
 if(records.some(r=>r.id.toLowerCase()===id.toLowerCase())){status("Tiket duplikat tidak dihitung: "+id);return false}
 records.unshift({id,city,time:new Date().toISOString(),source});save();status("Berhasil ditambahkan: "+city+" • "+id);return true
}
function esc(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
 const map=new Map();records.forEach(r=>map.set(r.city,(map.get(r.city)||0)+1));
 if($("total"))$("total").textContent=records.length;if($("destCount"))$("destCount").textContent=map.size;
 if($("destinationList"))$("destinationList").innerHTML=map.size?[...map].sort((a,b)=>a[0].localeCompare(b[0],"id")).map(([c,n])=>`<div class="row"><span>${esc(c)}</span><span class="count">${n} tiket</span></div>`).join(""):'<div class="empty">Belum ada tiket yang direkap.</div>';
 if($("history"))$("history").innerHTML=records.length?records.slice(0,30).map(r=>`<div class="ticket"><b>${esc(r.city)}</b> · ${esc(r.id)}<br>${new Date(r.time).toLocaleString("id-ID")}</div>`).join(""):'<div class="empty">Belum ada riwayat.</div>';
}
async function startCamera(){
 if(!window.isSecureContext){status("Kamera perlu HTTPS. Buka URL GitHub Pages yang diawali https://.");return}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){status("Akses kamera tidak tersedia. Buka langsung di Safari.");return}
 if(!window.ZXingBrowser||!window.ZXingBrowser.BrowserQRCodeReader){status("Library QR belum termuat. Pastikan internet aktif lalu refresh.");return}
 try{
  const reader=new ZXingBrowser.BrowserQRCodeReader();scanning=true;
  $("startBtn").disabled=true;$("stopBtn").disabled=false;status("Meminta izin kamera…");
  controls=await reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:"environment"}}},$("video"),result=>{
   if(!scanning||!result)return;const raw=clean(result.getText()),now=Date.now();
   if(!raw||(raw===lastRaw&&now-lastAt<2500))return;lastRaw=raw;lastAt=now;
   const id=ticketFromText(raw),city=cityFromText(raw);
   if(city)addTicket(id,city,"qr");else{$("ticketId").value=id;status("QR terbaca, tetapi tujuan tidak ada di QR. Pilih tujuan di form manual.")}
  });
  status("Kamera aktif. Arahkan QR tiket ke kamera.");
 }catch(e){scanning=false;$("startBtn").disabled=false;$("stopBtn").disabled=true;status("Kamera gagal: "+(e.name==="NotAllowedError"?"Izin kamera ditolak. Izinkan Camera untuk Safari.":e.message||e))}
}
function stopCamera(){scanning=false;try{controls&&controls.stop()}catch{}controls=null;const v=$("video");if(v&&v.srcObject){v.srcObject.getTracks().forEach(t=>t.stop());v.srcObject=null}$("startBtn").disabled=false;$("stopBtn").disabled=true}
$("startBtn").addEventListener("click",startCamera);$("stopBtn").addEventListener("click",()=>{stopCamera();status("Kamera dimatikan.")});
$("destination").addEventListener("change",()=>$("customDestination").style.display=$("destination").value==="Lainnya"?"block":"none");
$("addBtn").addEventListener("click",()=>{const d=$("destination").value,c=d==="Lainnya"?clean($("customDestination").value):d;if(addTicket($("ticketId").value,c)){$("ticketId").value="";$("customDestination").value=""}});
$("resetBtn").addEventListener("click",()=>{if(confirm("Hapus semua rekap dan riwayat?")){records=[];save();status("Rekap direset.")}});
$("csvBtn").addEventListener("click",()=>{const rows=[["Nomor tiket","Kota tujuan","Waktu","Sumber"],...records.map(r=>[r.id,r.city,new Date(r.time).toLocaleString("id-ID"),r.source])];const csv=rows.map(a=>a.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download="rekap-akbar-scanner.csv";a.click();URL.revokeObjectURL(u)});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));render();

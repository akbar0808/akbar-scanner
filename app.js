const $ = id => document.getElementById(id);
const STORAGE_KEY = "akbar-scanner-v1";
let records = [];
let stream = null;
let detector = null;
let scanning = false;
let lastRaw = "";
let lastSeenAt = 0;

try { records = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { records = []; }
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); render(); }
function clean(s){ return (s || "").toString().trim(); }
function cityFromText(raw){
  const t = raw.toUpperCase().replace(/[^A-Z0-9\s]/g," ");
  const aliases = [
    ["TASIKMALAYA","Tasikmalaya"],["TASIK","Tasikmalaya"],["BALARAJA","Balaraja"],
    ["JAKARTA","Jakarta"],["CIAMIS","Ciamis"],["CIAMIN","Ciamis"],["BANJAR","Banjar"],
    ["BANDUNG","Bandung"],["GARUT","Garut"],["SUKABUMI","Sukabumi"],["BOGOR","Bogor"],["SERANG","Serang"]
  ];
  const drop = t.match(/TURUN\s*DI\s*([A-Z\s]{3,35})/);
  const search = drop ? drop[1] : t;
  for (const [key,value] of aliases) if (new RegExp(`\\b${key}\\b`).test(search)) return value;
  return "";
}
function ticketFromText(raw){
  const m = raw.replace(/\s/g,"").match(/T\d{8,}/i);
  return m ? m[0].toUpperCase() : clean(raw).slice(0,120);
}
function addTicket(id, city, source="manual"){
  id = clean(id); city = clean(city);
  if(!id || !city){ setStatus("Nomor tiket dan kota tujuan wajib diisi."); return false; }
  if(records.some(r => r.id.toLowerCase() === id.toLowerCase())){
    setStatus(`Tiket duplikat tidak dihitung: ${id}`); return false;
  }
  records.unshift({id, city, time:new Date().toISOString(), source});
  save(); setStatus(`Berhasil ditambahkan: ${city} • ${id}`); return true;
}
function setStatus(s){ $("scanStatus").textContent = s; }
function render(){
  const total = records.length;
  const map = new Map();
  records.forEach(r => map.set(r.city,(map.get(r.city)||0)+1));
  $("total").textContent = total;
  $("destCount").textContent = map.size;
  const list = $("destinationList");
  if(!map.size) list.innerHTML = '<div class="empty">Belum ada tiket yang direkap.</div>';
  else list.innerHTML = [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0],"id")).map(([city,n]) =>
    `<div class="row"><span>${escapeHtml(city)}</span><span class="count">${n} tiket</span></div>`).join("");
  $("history").innerHTML = records.length ? records.slice(0,30).map(r =>
    `<div class="ticket"><b>${escapeHtml(r.city)}</b> · ${escapeHtml(r.id)}<br>${new Date(r.time).toLocaleString("id-ID")}</div>`).join("") :
    '<div class="empty">Belum ada riwayat.</div>';
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

async function startCamera(){
  if(!("BarcodeDetector" in window)){
    setStatus("Browser ini belum mendukung pemindai QR bawaan. Coba Safari versi terbaru atau gunakan input manual.");
    return;
  }
  try{
    const supported = await BarcodeDetector.getSupportedFormats();
    if(!supported.includes("qr_code")) throw new Error("Format QR tidak tersedia di browser ini.");
    detector = new BarcodeDetector({formats:["qr_code"]});
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
    $("video").srcObject = stream;
    await $("video").play();
    scanning = true;
    $("startBtn").disabled = true; $("stopBtn").disabled = false;
    setStatus("Kamera aktif. Arahkan QR tiket ke kamera.");
    scanLoop();
  }catch(e){ setStatus("Kamera tidak bisa dibuka: " + (e.message || e)); stopCamera(); }
}
async function scanLoop(){
  if(!scanning) return;
  const video = $("video");
  if(video.readyState >= 2){
    try{
      const codes = await detector.detect(video);
      if(codes.length){
        const raw = clean(codes[0].rawValue);
        const now = Date.now();
        if(raw && (raw !== lastRaw || now-lastSeenAt > 2500)){
          lastRaw=raw; lastSeenAt=now;
          const id=ticketFromText(raw), city=cityFromText(raw);
          if(city) addTicket(id,city,"qr");
          else{
            $("ticketId").value=id;
            setStatus("QR terbaca, tetapi tujuan tidak ditemukan di dalam QR. Pilih tujuan pada form manual.");
          }
        }
      }
    }catch(e){ /* frame sementara gagal dibaca */ }
  }
  if(scanning) requestAnimationFrame(scanLoop);
}
function stopCamera(){
  scanning=false;
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  $("video").srcObject=null;
  $("startBtn").disabled=false; $("stopBtn").disabled=true;
}
$("startBtn").addEventListener("click",startCamera);
$("stopBtn").addEventListener("click",()=>{stopCamera();setStatus("Kamera dimatikan.");});
$("destination").addEventListener("change",()=>{$("customDestination").style.display=$("destination").value==="Lainnya"?"block":"none";});
$("addBtn").addEventListener("click",()=>{
  const selected=$("destination").value;
  const city=selected==="Lainnya"?clean($("customDestination").value):selected;
  const id=clean($("ticketId").value);
  if(addTicket(id,city,"manual")){$("ticketId").value="";$("customDestination").value="";}
});
$("resetBtn").addEventListener("click",()=>{
  if(confirm("Hapus semua rekap dan riwayat pada perangkat ini?")){
    records=[];save();setStatus("Rekap sudah direset.");
  }
});
$("csvBtn").addEventListener("click",()=>{
  const rows=[["Nomor tiket","Kota tujuan","Waktu","Sumber"],...records.map(r=>[r.id,r.city,new Date(r.time).toLocaleString("id-ID"),r.source])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="rekap-akbar-scanner.csv";a.click();URL.revokeObjectURL(url);
});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();

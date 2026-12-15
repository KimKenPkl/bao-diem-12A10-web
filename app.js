/* Dashboard 12A10 - tach tu index.html, nap sau khi mo khoa du lieu */
let lastMsg="", SEND_MODE="range812";
const LANS=Object.keys(DATA).filter(k=>k.startsWith("Lần "));
/* Mặc định = đợt mới nhất, tự đổi khi có Lần mới (không hard-code) */
let LAN=LANS.length?LANS[LANS.length-1]:"";
/* Đợt mới: 3 Lần gần nhất, tự cuộn theo dữ liệu */
const RECENT=(function(){
  return LANS.slice(-3);
})();
/* Đợt gửi theo khoảng Lần 8 – 12 (chỉ gồm các Lần đã có trong dữ liệu) */
const RANGE812=(function(){
  return LANS.filter(function(l){var n=parseInt(l.replace("Lần ",""),10);return n>=8&&n<=12;});
})();
/* Nhan dot moi + cac lan co Van: tu cap nhat khi them Lan, khong hard-code */
(function(){
  if(RECENT.length){
    document.getElementById("modeRecent").textContent="Gửi điểm: Lần "+RECENT[0].replace("Lần ","")+" – "+RECENT[RECENT.length-1].replace("Lần ","");
    document.getElementById("modeFull").textContent="Gửi điểm: đủ "+LANS.length+" Lần/tin";
    var mr812=document.getElementById("modeRange812");
    if(mr812&&RANGE812.length)mr812.textContent="Gửi điểm: Lần "+RANGE812[0].replace("Lần ","")+" – "+RANGE812[RANGE812.length-1].replace("Lần ","");
    const rn=document.getElementById("recentNote");
    if(rn)rn.textContent=RANGE812.length?("Lần "+RANGE812[0].replace("Lần ","")+" – "+RANGE812[RANGE812.length-1].replace("Lần ","")+" ("+RANGE812.length+" lần)"):"đợt mới nhất: "+RECENT.length+" Lần gần nhất (hiện là Lần "+RECENT[0].replace("Lần ","")+" – "+RECENT[RECENT.length-1].replace("Lần ","")+")";
  }
  const vanLans=LANS.filter(l=>(DATA[l]||[]).some(h=>h.van!=null));
  if(vanLans.length){
    document.getElementById("sVan").textContent=vanLans.map(l=>l.replace("Lần ","L")).join(" + ");
    document.getElementById("sVanNote").textContent="Văn có ở "+vanLans.join(", ");
  }
})();
const bySBD={};
LANS.forEach(lan=>{(DATA[lan]||[]).forEach(h=>{if(!bySBD[h.sbd])bySBD[h.sbd]={sbd:h.sbd,hoten:h.hoten,recs:{}};bySBD[h.sbd].hoten=h.hoten;bySBD[h.sbd].recs[lan]=h;});});
const ALL_HS=Object.values(bySBD).sort((a,b)=>a.sbd.localeCompare(b.sbd,"vi"));
const GRADS=[["#6366F1","#8B5CF6"],["#0EA5E9","#6366F1"],["#F59E0B","#EF4444"],["#10B981","#0EA5E9"],["#EC4899","#8B5CF6"],["#F97316","#EAB308"]];
function grad(sbd){let s=0;for(const c of String(sbd))s+=c.charCodeAt(0);const g=GRADS[s%GRADS.length];return `linear-gradient(135deg,${g[0]},${g[1]})`;}
function initials(name){const p=String(name||"").trim().split(/\s+/);return (p.slice(-2).map(w=>w[0]||"").join("")).toUpperCase();}
function fnum(v){if(v==null||v===""||isNaN(v))return "—";const n=Number(v);if(Math.abs(n-Math.round(n))<1e-9)return String(Math.round(n));return String(Math.round(n*100)/100);}
function diemTxt(v){return v==null?"—":fnum(v);}
function saveGVCN(){try{localStorage.setItem("gvcn_12a10",document.getElementById("gvcn").value);}catch(e){}}
function loadGVCN(){try{return localStorage.getItem("gvcn_12a10")||"";}catch(e){return "";}}
function saveTheme(t){try{localStorage.setItem("theme_12a10",t);}catch(e){}}
function loadTheme(){try{return localStorage.getItem("theme_12a10")||"light";}catch(e){return "light";}}
/* ----- Danh sách Lần sẽ đưa vào tin nhắn / phiếu ảnh theo chế độ ----- */
function modeLans(){
  if(SEND_MODE==="single")return [LAN];
  if(SEND_MODE==="recent")return RECENT;
  if(SEND_MODE==="range812")return RANGE812.length?RANGE812:RECENT;
  return LANS;
}
function modeLabel(){
  if(SEND_MODE==="single")return LAN;
  if(SEND_MODE==="recent")return (RECENT[0]+"–"+RECENT[RECENT.length-1]).replace(/Lần /g,"L");
  if(SEND_MODE==="range812")return RANGE812.length?(RANGE812[0]+"–"+RANGE812[RANGE812.length-1]).replace(/Lần /g,"L"):(RECENT[0]+"–"+RECENT[RECENT.length-1]).replace(/Lần /g,"L");
  return "đủ "+LANS.length+" Lần";
}
function buildMsg(sbd,lans,heading){
  // Format NGANG: moi Lan 1 hang — gon, khong nhay dong tung mon
  const em=bySBD[sbd], gvcn=(document.getElementById("gvcn").value||"").trim(), L=[];
  L.push("Kính gửi phụ huynh em "+em.hoten+" (lớp 12A10),");
  L.push(heading);
  lans.forEach(lan=>{
    const h=em.recs[lan];
    if(!h||(h.toan==null&&h.hoa==null&&h.sinh==null&&h.van==null&&h.b00==null)){L.push("- "+lan+": chưa có điểm.");}
    else{L.push("- "+lan+": Toán "+diemTxt(h.toan)+", Hoá "+diemTxt(h.hoa)+", Sinh "+diemTxt(h.sinh)+", Văn "+diemTxt(h.van)+" | Tổng B: "+diemTxt(h.b00));}
  });
  L.push("Kính mong phụ huynh nhắc nhở, động viên em ôn tập.");
  L.push(gvcn?("Trân trọng!\n"+gvcn):"Trân trọng!");
  return L.join("\n");
}
function makeFullMsg(sbd){return buildMsg(sbd,LANS,"Kết quả KTĐK của em:");}
function makeRecentMsg(sbd){return buildMsg(sbd,RECENT,"Kết quả KTĐK các lần gần nhất của em:");}
function makeRangeMsg(sbd){var r=RANGE812.length?RANGE812:RECENT;return buildMsg(sbd,r,"Kết quả KTĐK "+r[0]+" – "+r[r.length-1]+" của em:");}
function makeSingleMsg(sbd,lan){return buildMsg(sbd,[lan],"Kết quả KTĐK "+lan.toUpperCase()+" của em:");}
function msgFor(sbd){return SEND_MODE==="recent"?makeRecentMsg(sbd):(SEND_MODE==="range812"?makeRangeMsg(sbd):(SEND_MODE==="single"?makeSingleMsg(sbd,LAN):makeFullMsg(sbd)));}
function msgTitle(sbd){return bySBD[sbd].hoten+" — "+modeLabel();}
function setMode(m){
  SEND_MODE=m;
  ["recent","range812","full","single"].forEach(k=>{var el=document.getElementById("mode"+k.charAt(0).toUpperCase()+k.slice(1));if(el)el.classList.toggle("sel",m===k);});
  render();
}
/* ----- SĐT PH (bao mat: chi hien khi co file local danhba-private.js) ----- */
function normKey(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/\s+/g," ").trim();}
function getPhones(hoten){
  const k=normKey(hoten);
  let base={cha:"",me:""};
  try{if(typeof PHONES!=="undefined"&&PHONES&&PHONES[k])base={cha:PHONES[k].cha||"",me:PHONES[k].me||""};}catch(e){}
  try{
    const ov=JSON.parse(localStorage.getItem("phones_ovr")||"{}");
    if(ov[k]){if(ov[k].cha!==undefined)base.cha=ov[k].cha;if(ov[k].me!==undefined)base.me=ov[k].me;}
  }catch(e){}
  return base;
}
function hasPhoneFile(){try{return (typeof PHONES!=="undefined")&&PHONES&&Object.keys(PHONES).length>0;}catch(e){return false;}}
function editPhones(hoten){
  const cur=getPhones(hoten);
  const cha=prompt("SĐT CHA của "+hoten+":",cur.cha||"");
  if(cha===null)return;
  const me=prompt("SĐT MẸ của "+hoten+":",cur.me||"");
  if(me===null)return;
  try{
    const ov=JSON.parse(localStorage.getItem("phones_ovr")||"{}");
    ov[normKey(hoten)]={cha:cha.trim(),me:me.trim()};
    localStorage.setItem("phones_ovr",JSON.stringify(ov));
  }catch(e){}
  render();toast("Đã lưu SĐT (trên máy này) cho "+hoten+".");
}
function phoneHTML(em){
  if(!hasPhoneFile()){
    return `<div class="hint">SĐT ba/mẹ: <b>ẩn ở bản public</b> để bảo mật — mở bản local (file danhba-private.js) để hiện + bấm gọi/Zalo.</div>`;
  }
  const p=getPhones(em.hoten);
  const btn=(label,num)=>num?`<a class="pbtn" href="tel:${num}">📞 ${label}: ${num}</a><a class="pbtn" href="https://zalo.me/${num}" target="_blank" rel="noopener">Zalo ${label}</a>`:`<span class="pbtn">— ${label}: chưa có</span>`;
  return `<div class="phone"><span class="who">Ba/mẹ:</span>${btn("Ba",p.cha)}${btn("Mẹ",p.me)}<button class="pbtn" onclick="editPhones('${escapeHtml(em.hoten).replace(/'/g,"&#39;")}')">Sửa</button></div>`;
}
function toast(m){const t=document.getElementById("toast");t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2400);}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true;}catch(e){const ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");return true;}catch(_){return false;}finally{ta.remove();}}}
function avg(a){const f=a.filter(v=>v!=null);if(!f.length)return null;return Math.round(f.reduce((s,v)=>s+v,0)/f.length*100)/100;}
function renderLan(){
  const r=document.getElementById("lanRow");r.innerHTML="";
  LANS.forEach(l=>{const b=document.createElement("button");b.className="pill"+(l===LAN?" sel":"");b.textContent=l;b.setAttribute("role","tab");b.onclick=()=>{LAN=l;renderLan();render();};r.appendChild(b);});
  document.getElementById("chipLan").textContent=LANS[0]+" → "+LANS[LANS.length-1]+" • "+ALL_HS.length+" em";
}
let io=null;
function observe(){if(!("IntersectionObserver" in window))return;io=io||new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("show");io.unobserve(e.target);}});},{threshold:.08});document.querySelectorAll(".hs:not(.show)").forEach(el=>io.observe(el));}
function render(){
  const q=(document.getElementById("q").value||"").toLowerCase().trim();
  const list=DATA[LAN]||[];
  document.getElementById("stats").innerHTML=
    `<span class="mstat">${LAN} • TB Toán <b>${fnum(avg(list.map(h=>h.toan)))}</b></span>`+
    `<span class="mstat">TB Hoá <b>${fnum(avg(list.map(h=>h.hoa)))}</b></span>`+
    `<span class="mstat">TB Sinh <b>${fnum(avg(list.map(h=>h.sinh)))}</b></span>`+
    `<span class="mstat">TB khối B <b>${fnum(avg(list.map(h=>h.b00)))}</b></span>`;
  const lcur=DATA[LAN]||[];
  document.getElementById("lblTBB").textContent="TB khối B ("+LAN+")";
  document.getElementById("lblMaxB").textContent="Cao nhất khối B ("+LAN+")";
  document.getElementById("sTBB").textContent=fnum(avg(lcur.map(h=>h.b00)));
  document.getElementById("sMaxB").textContent=fnum(Math.max(...lcur.map(h=>h.b00??-1).filter(v=>v>=0)));
  const f=ALL_HS.filter(h=>{if(!q)return true;const p=getPhones(h.hoten);return h.hoten.toLowerCase().includes(q)||h.sbd.includes(q)||(p.cha&&p.cha.includes(q))||(p.me&&p.me.includes(q));});
  document.getElementById("dem").textContent=f.length+" / "+ALL_HS.length+" em • "+(SEND_MODE==="single"?LAN+" riêng":"gửi "+modeLabel());
  document.getElementById("phoneNote").textContent=hasPhoneFile()?"Đã nạp SĐT ba/mẹ (bản local).":"Bản public đang ẩn SĐT.";
  const g=document.getElementById("grid");g.innerHTML="";
  f.forEach(em=>{
    const lans=modeLans();
    const bvals=lans.map(l=>em.recs[l]?em.recs[l].b00:null);
    const mx=Math.max(...bvals.filter(v=>v!=null),1);
    const bars=lans.map((l,i)=>{const v=bvals[i];const h=v==null?6:Math.max(10,Math.round(v/mx*44));return `<div class="bar${v==null?" dim":""}" style="height:${h}px"><i>${v==null?"—":fnum(v)}</i></div>`;}).join("");
    const rows=lans.map(lan=>{const h=em.recs[lan];if(!h)return `<tr><td><b>${lan.replace("Lần ","L")}</b></td><td colspan="6">—</td></tr>`;const xh=h.xh!=null?h.xh+"/"+"33":"—";return `<tr><td><b>${lan.replace("Lần ","L")}</b></td><td>${diemTxt(h.toan)}</td><td>${diemTxt(h.hoa)}</td><td>${diemTxt(h.sinh)}</td><td>${diemTxt(h.van)}</td><td><b>${diemTxt(h.b00)}</b></td><td class="xh-cell" style="color:#6D28D9;font-weight:800">${xh}</td></tr>`;}).join("");
    const newest=lans.map(l=>em.recs[l]).filter(Boolean).pop()||{};
    const xhRow=lans.map(lan=>{const h=em.recs[lan];const t=h&&h.xh!=null?h.xh+"/33":"—";return `<span class="xh-chip">${lan.replace("Lần ","Hạng L")}: ${t}</span>`;}).join("");
    const d=document.createElement("div");d.className="hs";
    if(SEND_MODE==="single"){
      const h=em.recs[LAN]||{};
      const xh1=h.xh!=null?`<span class="xh-chip">Hạng ${LAN.replace("Lần ","L")}: ${h.xh}/33</span>`:`<span class="xh-chip">${LAN}: chưa có XH</span>`;
      d.innerHTML=`<div class="hs-top"><div class="avatar" style="background:${grad(em.sbd)}"><span>${escapeHtml(initials(em.hoten))}</span><img src="photos/${em.sbd}.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div><h3>${escapeHtml(em.hoten)}</h3><span class="sbd">SBD ${escapeHtml(em.sbd)} • ${LAN}</span></div></div>
      <div class="xh-row">${xh1}</div>
      <div class="hline"><div class="cell">Toán<b>${diemTxt(h.toan)}</b></div><div class="cell">Hoá<b>${diemTxt(h.hoa)}</b></div><div class="cell">Sinh<b>${diemTxt(h.sinh)}</b></div><div class="cell">Văn<b>${diemTxt(h.van)}</b></div><div class="cell tong">Tổng B<b>${diemTxt(h.b00)}</b></div></div>
      <div class="hint xhn"><b>XH</b> chỉ hiện trên web — <b>tin nhắn + ảnh gửi PH không có XH</b>.</div>
      ${phoneHTML(em)}
      <div class="row2"><button class="btn btn-primary" data-act="copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy ${modeLabel()}</button><button class="btn btn-soft" data-act="img"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>Tải ảnh</button><button class="btn btn-soft" data-act="view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>Xem trước</button></div>`;
    }else{
      d.innerHTML=`<div class="hs-top"><div class="avatar" style="background:${grad(em.sbd)}"><span>${escapeHtml(initials(em.hoten))}</span><img src="photos/${em.sbd}.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div><h3>${escapeHtml(em.hoten)}</h3><span class="sbd">SBD ${escapeHtml(em.sbd)} • Tổng B mới nhất: <b>${diemTxt(newest.b00)}</b></span></div></div>
      <div class="xh-row">${xhRow}</div>
      <div class="spark" title="Tổng khối B qua các Lần">${bars}</div>
      <table class="mini"><tr><th>Lần</th><th>Toán</th><th>Hoá</th><th>Sinh</th><th>Văn</th><th>Tổng B</th><th class="xh-head">XH</th></tr>${rows}</table>
      <div class="hint xhn">Cột <b>XH</b> chỉ hiện trên web cho thầy theo dõi — <b>tin nhắn + ảnh gửi PH không có XH</b>.</div>
      <div class="quick"><span>Gửi nhanh:</span>${RECENT.map(l=>`<button class="qbtn" data-quick="${l}">${l.replace("Lần ","L")}</button>`).join("")}<span class="qnote">bấm để copy ngay 1 Lần</span></div>
      ${phoneHTML(em)}
      <div class="row2"><button class="btn btn-primary" data-act="copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy ${modeLabel()}</button><button class="btn btn-soft" data-act="img"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>Tải ảnh</button><button class="btn btn-soft" data-act="view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>Xem trước</button></div>`;
    }
    const b1=d.querySelector('[data-act="copy"]'),b2=d.querySelector('[data-act="img"]'),b3=d.querySelector('[data-act="view"]');
    d.querySelectorAll("[data-quick]").forEach(q=>{q.onclick=async()=>{const l=q.getAttribute("data-quick");const ok=await copyText(makeSingleMsg(em.sbd,l));toast(ok?("Đã copy "+l+" của "+em.hoten+" — dán qua Zalo!"):"Không copy tự động, bấm Xem trước để copy tay.");};});
    b1.onclick=async()=>{const m=msgFor(em.sbd);const ok=await copyText(m);toast(ok?("Đã copy "+modeLabel()+" của "+em.hoten+" — dán qua Zalo!"):"Không copy tự động, bấm Xem trước để copy tay.");};
    b2.onclick=()=>{downloadCard(em.sbd);};
    b3.onclick=()=>{const m=msgFor(em.sbd);lastMsg=m;document.getElementById("mTitle").textContent=msgTitle(em.sbd);document.getElementById("mBody").textContent=m;document.getElementById("modal").classList.add("open");};
    g.appendChild(d);
  });
  if(!f.length)g.innerHTML="<p class='hint'>Không tìm thấy em nào. Thử từ khoá khác.</p>";
  observe();
}
function escapeHtml(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function fileName(sbd){
  const em=bySBD[sbd];
  const koDau=String(em.hoten||"HS").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").replace(/[^A-Za-z0-9]+/g,"");
  return SEND_MODE==="single"?`PhieuDiem_12A10_${LAN.replace("Lần ","L")}_${koDau}_${em.sbd}.png`:(SEND_MODE==="range812"&&RANGE812.length?`PhieuDiem_12A10_L${RANGE812[0].replace("Lần ","")}-L${RANGE812[RANGE812.length-1].replace("Lần ","")}_${koDau}_${em.sbd}.png`:(SEND_MODE==="recent"?`PhieuDiem_12A10_L${RECENT[0].replace("Lần ","")}-L${RECENT[RECENT.length-1].replace("Lần ","")}_${koDau}_${em.sbd}.png`:`PhieuDiem_12A10_L1-L${LANS.length}_${koDau}_${em.sbd}.png`));
}
/* Xuat anh phieu diem (KHONG XH - giong tin nhan gui PH), tu dat ten file */
function downloadCard(sbd){
  try{
  const em=bySBD[sbd], gvcn=(document.getElementById("gvcn").value||"").trim();
  const lans=modeLans();
  const W=1080, rowH=86, topH=370;
  const tableBottom=topH+rowH*(lans.length+1), footY=tableBottom+20;
  const H=footY+75+45;
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const x=cv.getContext("2d");
  x.fillStyle="#FFFFFF";x.fillRect(0,0,W,H);
  const gr=x.createLinearGradient(0,0,W,0);gr.addColorStop(0,"#131E3A");gr.addColorStop(.55,"#2B2A7A");gr.addColorStop(1,"#6D28D9");
  x.fillStyle=gr;x.fillRect(0,0,W,210);
  x.fillStyle="#C9A227";x.font="800 40px 'Be Vietnam Pro', Arial";x.textAlign="center";
  x.fillText("TRƯỜNG THPT CHI LĂNG — LỚP 12A10",W/2,70);
  x.fillStyle="#FFFFFF";x.font="700 44px 'Be Vietnam Pro', Arial";
  x.fillText(SEND_MODE==="single"?("PHIẾU ĐIỂM KTĐK "+LAN.toUpperCase()):("PHIẾU ĐIỂM KTĐK ("+lans[0].toUpperCase()+" → "+lans[lans.length-1].toUpperCase()+")"),W/2,135);
  x.font="500 30px 'Be Vietnam Pro', Arial";x.fillStyle="rgba(255,255,255,.9)";
  x.fillText("Mỗi Lần 1 hàng • Không xếp hạng",W/2,180);
  x.textAlign="left";x.fillStyle="#16213A";
  x.font="800 42px 'Be Vietnam Pro', Arial";
  x.fillText(em.hoten,60,275);
  x.font="500 30px 'Be Vietnam Pro', Arial";x.fillStyle="#5B6B8C";
  x.fillText("SBD "+em.sbd,60,318);
  // table
  const ty=topH, tw=W-120;
  x.font="800 28px 'Be Vietnam Pro', Arial";
  // header
  x.fillStyle="#1B2A4A";
  roundRect(x,60,ty,tw,rowH,18);x.fill();
  x.fillStyle="#fff";let cx=60;
  const headers=["Lần","Toán","Hoá","Sinh","Văn","Tổng B"];
  const widths=[160,140,140,140,140,240];
  headers.forEach((h,i)=>{x.textAlign="center";x.fillText(h,cx+widths[i]/2,ty+55);cx+=widths[i];});
  lans.forEach((lan,i)=>{
    const h=em.recs[lan]||{};const ry=ty+rowH*(i+1);
    x.fillStyle=i%2?"#F4F6FB":"#FFFFFF";roundRect(x,60,ry+6,tw,rowH-12,14);x.fill();
    x.strokeStyle="#E3E9F5";x.lineWidth=2;roundRect(x,60,ry+6,tw,rowH-12,14);x.stroke();
    const vals=[lan.replace("Lần ","L"),diemTxt(h.toan),diemTxt(h.hoa),diemTxt(h.sinh),diemTxt(h.van),diemTxt(h.b00)];
    let c2=60;
    vals.forEach((v,j)=>{x.fillStyle=j===5?"#1B2A4A":"#16213A";x.font=(j===0||j===5)?"800 30px 'Be Vietnam Pro', Arial":"500 30px 'Be Vietnam Pro', Arial";x.textAlign="center";x.fillText(String(v),c2+widths[j]/2,ry+58);c2+=widths[j];});
  });
  const fy=footY;
  x.textAlign="left";x.fillStyle="#5B6B8C";x.font="500 28px 'Be Vietnam Pro', Arial";
  x.fillText("Kính mong phụ huynh nhắc nhở, động viên em ôn tập.",60,fy+30);
  x.fillStyle="#16213A";x.font="700 30px 'Be Vietnam Pro', Arial";
  x.fillText(gvcn?("Trân trọng! ("+gvcn+")"):"Trân trọng!",60,fy+75);
  x.textAlign="right";x.fillStyle="#93A1C0";x.font="500 24px Arial";
  x.fillText("12A10 • "+new Date().toLocaleDateString("vi-VN"),W-60,fy+75);
  const a=document.createElement("a");a.download=fileName(sbd);a.href=cv.toDataURL("image/png");document.body.appendChild(a);a.click();a.remove();
  toast("Đã tải ảnh "+a.download+" — gửi qua Zalo cho PH!");
  }catch(e){toast("Không xuất được ảnh, thử lại giúp thầy.");}
}
function roundRect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
async function copyModal(){const ok=await copyText(lastMsg);toast(ok?"Đã copy! Dán qua Zalo cho PH.":"Copy tay giúp thầy nhé.");}
async function copyAll(){
  const list=DATA[LAN]||[];
  const hp=hasPhoneFile();
  const lines=list.map(h=>{const p=hp?getPhones(h.hoten):{cha:"",me:""};return [h.sbd,h.hoten,diemTxt(h.toan),diemTxt(h.hoa),diemTxt(h.sinh),diemTxt(h.van),diemTxt(h.b00),h.xh!=null?h.xh:"",p.cha||"",p.me||""].join("\t");});
  const t=[`SBD\tHọ tên\tToán\tHoá\tSinh\tVăn\tTổng B (${LAN})\tXH\tĐT Ba\tĐT Mẹ`,...lines].join("\n");
  const ok=await copyText(t);toast(ok?`Đã copy bảng ${LAN} (${list.length} em${hp?", kèm SĐT":""})!`:"Không copy được.");
}
document.getElementById("themeBtn").onclick=()=>{const h=document.documentElement;const n=h.getAttribute("data-theme")==="light"?"dark":"light";h.setAttribute("data-theme",n);saveTheme(n);};
/* An/hien hang de chup hinh gui PH (nho trang thai) */
(function(){
  const KEY="hideRank12A10";
  const btn=document.getElementById("rankBtn");
  if(!btn)return;
  function apply(hide){
    document.documentElement.classList.toggle("hide-rank",hide);
    btn.textContent=hide?"🏆 Hiện hạng":"🏆 Ẩn hạng";
    btn.setAttribute("aria-pressed",hide?"true":"false");
    btn.classList.toggle("on",hide);
  }
  let hide=false;
  try{hide=localStorage.getItem(KEY)==="1";}catch(e){}
  apply(hide);
  btn.onclick=function(){
    const next=!document.documentElement.classList.contains("hide-rank");
    apply(next);
    try{localStorage.setItem(KEY,next?"1":"0");}catch(e){}
    toast(next?"Đã ẩn hạng — chụp hình gửi PH được ngay":"Đã hiện lại hạng");
  };
})();
document.documentElement.setAttribute("data-theme",loadTheme());
document.getElementById("gvcn").value=loadGVCN();
/* Hiện nút "Giữa kì 1" chỉ khi data.js đã có điểm GK1 thật */
(function(){
  const g=DATA["Giữa kì 1"];
  const keys=["toan","ly","anh","van","su","dia","hoa","sinh","tin","ktpl","gdqp"];
  const has=Array.isArray(g)&&g.some(h=>h&&keys.some(k=>h[k]!=null));
  if(has&&location.protocol==="file:"){const a=document.getElementById("gk1Link");if(a)a.style.display="inline-flex";}
})();
renderLan();render();

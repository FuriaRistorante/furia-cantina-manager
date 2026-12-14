// ─── DA SISTEMARE ─────────────────────────────────────────────────────────────
// All'apertura del Cantina Manager (dopo il caricamento dei dati) compare in
// basso a destra un avviso se qualcosa va completato:
//   • carichi senza prezzo d'acquisto (gli omaggi non contano: costo 0 vero);
//   • bottiglie in giacenza senza prezzo in carta (non compaiono in carta).
// Cliccando l'avviso si apre l'elenco e ogni voce si completa li': il costo va
// su carico, lotto e scheda; il prezzo in carta sulla scheda (suggerito dal
// prezzo di listino dell'ordine, non da quello scontato).
(function(){
"use strict";

function num(v){ var n=parseFloat(String(v==null?"":v).replace(",",".")); return isNaN(n)?0:n; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function eur(v){ return "€ "+(Math.round(v*100)/100).toFixed(2).replace(".",","); }
function dataIT(d){ var p=String(d||"").split("-"); return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:String(d||""); }
function giac(w){ return parseInt(w&&w.giacenza)||0; }
function nomeVino(w){ return (w.produttore?w.produttore+" · ":"")+(w.nome||"")+(w.annata?" "+w.annata:""); }

// Prezzo di listino dell'ultima riga d'ordine di questo vino (per suggerire la carta)
function listino(w){
  var best=0, data="";
  (orders||[]).forEach(function(o){ (o.referenze||[]).forEach(function(r){
    var ok=r.wineId===w.id||((r.nomeVino||"")===w.nome&&(r.produttore||"")===(w.produttore||"")&&String(r.annata||"")===String(w.annata||""));
    if(ok&&num(r.prezzoAcq)>0&&(o.dataOrdine||"")>=data){ best=num(r.prezzoAcq); data=o.dataOrdine||""; }
  }); });
  return best;
}
function suggerito(w){
  var base=listino(w)||num(w.prezzoAcq); if(!base||typeof _calcPrezzoCartaSuggerito!=="function") return 0;
  try{ return num(_calcPrezzoCartaSuggerito({prezzoAcq:base,iva:parseInt(w.iva)||22,nome:w.nome||"",formato:parseFloat(w.formato)||0.75})); }catch(e){ return 0; }
}

function problemi(){
  var wm=new Map((wines||[]).map(function(w){ return [w.id,w]; }));
  var costi=new Map(); // chiave vino|ordine → righe carico senza prezzo
  (movements||[]).forEach(function(m){
    if(!m||m.deleted||m.tipo!=="carico"||m.omaggio) return;
    if(typeof _isAcquisto==="function"&&!_isAcquisto(m)) return;
    if(num(m.prezzoAcqLotto)>0) return;
    var w=wm.get(m.wineId); if(!w) return;
    var k=m.wineId+"|"+(m.ordineId||"");
    var x=costi.get(k)||{w:w,ordineId:m.ordineId||"",fornitore:m.fornitore||w.distributore||"",data:m.data||"",bt:0,movs:[]};
    x.bt+=parseInt(m.qty)||0; x.movs.push(m); costi.set(k,x);
  });
  var carta=(wines||[]).filter(function(w){ return giac(w)>0&&!w.sfuso&&!(num(w.prezzoCarta)>0); });
  return {costi:[...costi.values()], carta:carta};
}

// ── Salvataggi ───────────────────────────────────────────────────────────────
function salvaCosto(k,val){
  var p=num(val); if(!(p>0)){ if(typeof notify==="function") notify("Inserisci un prezzo d'acquisto valido","err"); return; }
  var x=problemi().costi.find(function(c){ return c.w.id+"|"+c.ordineId===k; }); if(!x) return;
  var chiavi=new Set();
  x.movs.forEach(function(m){ m.prezzoAcqLotto=p; chiavi.add((m.data||"")+"|"+(parseInt(m.qty)||0)); });
  wines=wines.map(function(w){
    if(w.id!==x.w.id) return w;
    var lots=(w.lots||[]).map(function(l){
      var k2=(l.data||"")+"|"+(parseInt(l.qtyCaricata)||0);
      if(!(num(l.prezzoAcq)>0)&&chiavi.has(k2)){ chiavi.delete(k2); return Object.assign({},l,{prezzoAcq:p}); }
      return l;
    });
    var nw=Object.assign({},w,{lots:lots});
    if(!(num(w.prezzoAcq)>0)){ nw=(typeof _trackPriceChange==="function")?_trackPriceChange(nw,p,null,"da_sistemare"):nw; nw.prezzoAcq=p; }
    return nw;
  });
  // anche la riga d'ordine, cosi' ordine e magazzino restano coerenti
  var o=(orders||[]).find(function(o){ return o.id===x.ordineId; });
  if(o) (o.referenze||[]).forEach(function(r){
    if((r.wineId===x.w.id||((r.nomeVino||"")===x.w.nome&&(r.produttore||"")===(x.w.produttore||"")))&&!(num(r.prezzoAcq)>0)) r.prezzoAcq=p;
  });
  dopo("Prezzo d'acquisto salvato");
}
function salvaCarta(id,val){
  var p=num(val); if(!(p>0)){ if(typeof notify==="function") notify("Inserisci un prezzo in carta valido","err"); return; }
  wines=wines.map(function(w){
    if(w.id!==id) return w;
    var nw=(typeof _trackPriceChange==="function")?_trackPriceChange(w,null,p,"da_sistemare"):Object.assign({},w);
    nw.prezzoCarta=p; return nw;
  });
  dopo("Prezzo in carta salvato");
}
function dopo(msg){
  try{ if(typeof scheduleSave==="function") scheduleSave(); }catch(e){}
  try{ if(typeof render==="function") render(); }catch(e){}
  if(typeof notify==="function") notify(msg);
  aggiorna(); if(document.getElementById("ds-pan")) apriPannello();
}

// ── Interfaccia ──────────────────────────────────────────────────────────────
var STILE=""
+"#ds-pill{position:fixed;right:18px;bottom:18px;z-index:9000;display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;cursor:pointer;"
+"font:600 13px/1.2 var(--font-sans,system-ui,sans-serif);color:var(--amber,#b45309);background:var(--bg2,#fff);"
+"border:1px solid rgba(var(--amber3-rgb,180,83,9),.55);box-shadow:var(--shadow-lg,0 6px 20px rgba(0,0,0,.18))}"
+"#ds-pill:hover{background:rgba(var(--amber-rgb,255,159,10),.12)}"
+"#ds-pill svg{width:16px;height:16px;flex:none}"
+"#ds-ov{position:fixed;inset:0;z-index:9500;background:rgba(9,16,24,.55);display:flex;align-items:center;justify-content:center;padding:20px}"
+"#ds-pan{width:100%;max-width:620px;max-height:84vh;overflow:auto;background:var(--bg2,#fff);color:inherit;border:1px solid var(--border,#ddd);border-radius:14px;padding:20px 22px;font-family:var(--font-sans,system-ui,sans-serif);box-shadow:var(--shadow-lg,0 10px 30px rgba(0,0,0,.25))}"
+"#ds-pan h3{margin:0;font-size:17px;font-weight:700}"
+"#ds-pan .ds-sub{margin:4px 0 14px;font-size:12.5px;opacity:.7}"
+"#ds-pan h4{margin:16px 0 6px;font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--amber,#b45309)}"
+"#ds-pan .ds-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--border,#e5e5e5)}"
+"#ds-pan .ds-row:first-of-type{border-top:0}"
+"#ds-pan .ds-txt{flex:1;min-width:0;font-size:13px;line-height:1.35}"
+"#ds-pan .ds-txt small{display:block;font-size:11.5px;opacity:.65}"
+"#ds-pan input{width:92px;padding:7px 9px;border-radius:8px;border:1px solid var(--border2,var(--border,#ccc));background:var(--bg,#fff);color:inherit;font:inherit;font-size:13px;text-align:right}"
+"#ds-pan button.ds-ok{padding:7px 12px;border-radius:8px;border:1px solid var(--accent,#2563eb);background:var(--accent,#2563eb);color:#fff;font:inherit;font-size:12.5px;cursor:pointer}"
+"#ds-pan .ds-x{float:right;border:0;background:none;color:inherit;font-size:22px;line-height:1;cursor:pointer;opacity:.6}"
+"#ds-pan .ds-vuoto{padding:10px 0;font-size:13px;opacity:.7}";
function stile(){ if(document.getElementById("ds-css")) return; var s=document.createElement("style"); s.id="ds-css"; s.textContent=STILE; document.head.appendChild(s); }
function icona(){ try{ if(typeof ic==="function") return ic("alert"); }catch(e){} return "⚠"; }

function aggiorna(){
  if(typeof _mobActive!=="undefined"&&_mobActive) { togli(); return; }
  if(typeof wines==="undefined"||!Array.isArray(wines)||!wines.length) return;
  var p=problemi(), n=p.costi.length+p.carta.length;
  var pill=document.getElementById("ds-pill");
  if(!n){ togli(); return; }
  stile();
  if(!pill){ pill=document.createElement("button"); pill.type="button"; pill.id="ds-pill"; pill.onclick=apriPannello; document.body.appendChild(pill); }
  pill.innerHTML=icona()+"<span>"+n+" "+(n===1?"cosa":"cose")+" da sistemare</span>";
  pill.title="Prezzi mancanti: clicca per completarli";
}
function togli(){ var p=document.getElementById("ds-pill"); if(p) p.remove(); }
function chiudi(){ var o=document.getElementById("ds-ov"); if(o) o.remove(); }

function apriPannello(){
  stile(); chiudi();
  var p=problemi();
  var h="<button class='ds-x' type='button' aria-label='Chiudi'>×</button><h3>Da sistemare</h3>"
  +"<p class='ds-sub'>Completa i prezzi qui: il costo va su carico, lotto e scheda; il prezzo in carta sulla scheda.</p>";
  h+="<h4>Prezzo d'acquisto mancante</h4>";
  if(!p.costi.length) h+="<div class='ds-vuoto'>Nessun carico senza prezzo.</div>";
  p.costi.forEach(function(c){
    var k=c.w.id+"|"+c.ordineId;
    h+="<div class='ds-row'><div class='ds-txt'>"+esc(nomeVino(c.w))
    +"<small>"+esc(c.fornitore||"Fornitore n.d.")+" · "+c.bt+" bt · carico del "+esc(dataIT(c.data))+"</small></div>"
    +"<input inputmode='decimal' placeholder='€ netto' data-k='"+esc(k)+"' data-t='costo' aria-label='Prezzo d&#39;acquisto per bottiglia'>"
    +"<button class='ds-ok' type='button' data-k='"+esc(k)+"' data-t='costo'>Salva</button></div>";
  });
  h+="<h4>In giacenza senza prezzo in carta</h4>";
  if(!p.carta.length) h+="<div class='ds-vuoto'>Tutte le bottiglie in giacenza hanno un prezzo in carta.</div>";
  p.carta.forEach(function(w){
    var s=suggerito(w);
    h+="<div class='ds-row'><div class='ds-txt'>"+esc(nomeVino(w))
    +"<small>"+giac(w)+" bt · non compare in carta"+(s?" · suggerito "+eur(s)+" (da listino)":"")+"</small></div>"
    +"<input inputmode='decimal' placeholder='"+(s?esc(String(s)):"€ carta")+"' value='"+(s?esc(String(s)):"")+"' data-k='"+esc(w.id)+"' data-t='carta' aria-label='Prezzo in carta'>"
    +"<button class='ds-ok' type='button' data-k='"+esc(w.id)+"' data-t='carta'>Salva</button></div>";
  });
  var o=document.createElement("div"); o.id="ds-ov";
  o.innerHTML="<div id='ds-pan' role='dialog' aria-modal='true' aria-label='Da sistemare'>"+h+"</div>";
  o.addEventListener("click",function(e){
    if(e.target===o||e.target.classList.contains("ds-x")){ chiudi(); return; }
    var b=e.target.closest("button.ds-ok"); if(!b) return;
    var inp=o.querySelector("input[data-k='"+CSS_ESC(b.getAttribute("data-k"))+"'][data-t='"+b.getAttribute("data-t")+"']");
    if(b.getAttribute("data-t")==="costo") salvaCosto(b.getAttribute("data-k"),inp&&inp.value);
    else salvaCarta(b.getAttribute("data-k"),inp&&inp.value);
  });
  o.addEventListener("keydown",function(e){
    if(e.key==="Escape"){ chiudi(); return; }
    if(e.key==="Enter"&&e.target.matches("input[data-k]")){ var b=e.target.nextElementSibling; if(b) b.click(); }
  });
  document.body.appendChild(o);
  var first=o.querySelector("input"); if(first) first.focus();
}
function CSS_ESC(s){ return (window.CSS&&window.CSS.escape)?window.CSS.escape(s):String(s).replace(/["'\\]/g,"\\$&"); }

// ── Quando controllare ────────────────────────────────────────────────────────
// Dopo ogni caricamento dati (apertura e "ricarica"), e poi ogni minuto.
if(typeof window.loadData==="function"){
  var _orig=window.loadData;
  window.loadData=async function(){ var r=await _orig.apply(this,arguments); try{ aggiorna(); }catch(e){} return r; };
}
setInterval(function(){ try{ aggiorna(); }catch(e){} },60000);
setTimeout(function(){ try{ aggiorna(); }catch(e){} },4000);

window.apriDaSistemare=apriPannello;
})();

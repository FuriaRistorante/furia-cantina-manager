// ─── CARTA BREVE COMPONIBILE ──────────────────────────────────────────────────
// Riquadro in Impostazioni per scegliere le referenze della "Carta breve" della
// carta online, indipendentemente dal prezzo. Scrive lo stesso campo
// (cartaBreve) dell'interruttore nella scheda vino: i due punti restano allineati.
// In carta compaiono solo le referenze scelte che hanno bottiglie in cantina;
// se non ne e' scelta nessuna, la carta breve torna al tetto di prezzo.
(function(){
"use strict";

var cerca="", soloScelte=false;

function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function elenco(){ return (typeof wines!=="undefined"&&Array.isArray(wines))?wines:[]; }
function txt(a,b){ return String(a||"").localeCompare(String(b||""),"it",{sensitivity:"base"}); }
var ORDINE_TIPI=["Champagne","Metodo Classico","Metodo Classico Rosato","Rifermentato","Col Fondo","Ancestrale","Bianco","Macerato","Orange","Rosato","Rosso","Passito","Dolce","Liquoroso"];
function rangoTipo(t){ var i=ORDINE_TIPI.indexOf(t||""); return i<0?ORDINE_TIPI.length:i; }

function conteggio(){
var L=elenco(), n=0, inCarta=0;
L.forEach(function(w){ if(w.cartaBreve){ n++; if((parseFloat(w.giacenza)||0)>0) inCarta++; } });
return {scelte:n, visibili:inCarta};
}
function aggiornaConteggio(){
var el=document.getElementById("cb-conta"); if(!el) return;
var c=conteggio();
el.textContent=c.scelte?(c.scelte+" scelt"+(c.scelte===1?"a":"e")+" · "+c.visibili+" con bottiglie, quindi in carta"):"Nessuna scelta: la carta breve usa il tetto di prezzo";
}

function righeHtml(){
var parole=cerca.toLowerCase().split(/\s+/).filter(Boolean);
var L=elenco().filter(function(w){
if(soloScelte&&!w.cartaBreve) return false;
if(!parole.length) return true;
var h=[w.nome,w.produttore,w.annata,w.regione,w.zona,w.tipologia,w.sku,w.distributore].join(" ").toLowerCase();
return parole.every(function(p){ return h.indexOf(p)>-1; });
}).slice().sort(function(a,b){
return (rangoTipo(a.tipologia)-rangoTipo(b.tipologia))||txt(a.tipologia,b.tipologia)||txt(a.produttore,b.produttore)||txt(a.nome,b.nome)||txt(a.annata,b.annata);
});
if(!L.length) return "<div style='padding:20px;text-align:center;color:var(--txt4);font-size:12px'>"+(elenco().length?"Nessuna referenza trovata":"Nessuna referenza in inventario")+"</div>";
var h="", tipo=null;
L.forEach(function(w){
if(w.tipologia!==tipo){
tipo=w.tipologia;
h+="<div style='padding:12px 0 4px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--txt4)'>"+esc(tipo||"Senza tipologia")+"</div>";
}
var g=parseFloat(w.giacenza)||0;
h+="<label style='display:flex;align-items:center;gap:12px;padding:8px 4px;border-top:1px solid var(--border);cursor:pointer'>"
+"<input type='checkbox' data-id='"+esc(w.id)+"'"+(w.cartaBreve?" checked":"")+" onchange='cbScegli(this.getAttribute(\"data-id\"),this.checked)' style='width:17px;height:17px;flex-shrink:0;accent-color:var(--amber)'>"
+"<span style='flex:1;min-width:0;font-size:13px;color:var(--txt2)'>"
+"<span style='font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--txt3)'>"+esc(w.produttore||"")+"</span><br>"
+esc(w.nome||"")+(w.annata?" <span style='color:var(--txt4)'>"+esc(w.annata)+"</span>":"")
+"</span>"
+"<span style='flex-shrink:0;font-size:11px;color:"+(g>0?"var(--txt3)":"var(--txt4)")+"'>"+(g>0?g+" bt":"0 bt")+"</span>"
+"</label>";
});
return h;
}
function disegna(){
var box=document.getElementById("cb-lista"); if(box) box.innerHTML=righeHtml();
aggiornaConteggio();
}

window.cbScegli=function(id,on){
var trovato=false;
wines=wines.map(function(x){ if(x.id===id){ trovato=true; return Object.assign({},x,{cartaBreve:!!on}); } return x; });
if(!trovato) return;
if(typeof scheduleSave==="function") scheduleSave();
aggiornaConteggio();
if(soloScelte&&!on) disegna();
};
window.cbCerca=function(v){ cerca=String(v||""); disegna(); };
window.cbSoloScelte=function(on){ soloScelte=!!on; disegna(); };

function riquadro(){
return "<div class='card' id='cb-card' style='margin-bottom:20px'>"
+"<div class='section-label'><span>Carta breve</span></div>"
+"<p style='font-size:12px;color:var(--txt3);margin-bottom:10px;line-height:1.5'>Scegli le referenze della <b>Carta breve</b> della carta online, qualunque sia il prezzo. "
+"In carta compaiono quelle che hanno bottiglie in cantina. Se non ne scegli nessuna, la carta breve mostra come prima le bottiglie fino al tetto di prezzo. "
+"La stessa scelta c'è anche nella scheda di ogni vino.</p>"
+"<div style='display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px'>"
+"<input class='form-input' style='max-width:320px' placeholder='Cerca vino, produttore, annata…' value='"+esc(cerca)+"' oninput='cbCerca(this.value)'>"
+"<label style='display:flex;align-items:center;gap:8px;font-size:12px;color:var(--txt3);cursor:pointer'><input type='checkbox'"+(soloScelte?" checked":"")+" onchange='cbSoloScelte(this.checked)' style='accent-color:var(--amber)'>Solo le scelte</label>"
+"<span id='cb-conta' style='margin-left:auto;font-size:12px;color:var(--txt3)'></span>"
+"</div>"
+"<div id='cb-lista' style='max-height:420px;overflow-y:auto;padding-right:4px'>"+righeHtml()+"</div>"
+"</div>";
}

var orig=window.renderImpostazioni;
if(typeof orig==="function"){
window.renderImpostazioni=function(){
var html=orig.apply(this,arguments);
setTimeout(aggiornaConteggio,0);
return riquadro()+html;
};
}
})();

// ─── CARTA BREVE COMPONIBILE ──────────────────────────────────────────────────
// Riquadro in Impostazioni per comporre la "Carta breve" della carta online.
// Un vino entra in carta breve se:
//   · e' scelto a mano (campo cartaBreve, lo stesso dell'interruttore nella
//     scheda vino), oppure
//   · rispetta TUTTE le regole attive: prezzo carta da/a, giacenza minima, zone.
// Le regole stanno in cm_carta.regole (riga pubblica della carta): la carta
// online le applica da sola con prezzi e giacenze sempre aggiornati.
// In carta compaiono comunque solo i vini con bottiglie in cantina.
// Senza scelte ne' regole, la carta breve torna al tetto di prezzo.
(function(){
"use strict";

var cerca="", soloScelte=false;
var regole=null, regoleSalvate="{}", caricamento=false, erroreRegole="";

function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function elenco(){ return (typeof wines!=="undefined"&&Array.isArray(wines))?wines:[]; }
function txt(a,b){ return String(a||"").localeCompare(String(b||""),"it",{sensitivity:"base"}); }
function num(v){ var n=parseFloat(String(v==null?"":v).replace(",",".")); return isFinite(n)?n:0; }
function norm(s){ return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(); }
var ORDINE_TIPI=["Champagne","Metodo Classico","Metodo Classico Rosato","Rifermentato","Col Fondo","Ancestrale","Bianco","Macerato","Orange","Rosato","Rosso","Passito","Dolce","Liquoroso"];
function rangoTipo(t){ var i=ORDINE_TIPI.indexOf(t||""); return i<0?ORDINE_TIPI.length:i; }
function dbUser(){ try{ if(typeof _effectiveDbUser==="function") return _effectiveDbUser(); }catch(e){} return (window.CM_CONFIG&&window.CM_CONFIG.dbUser)||"furia"; }

// ── Regole: stessa logica della carta online (carta.js) ─────────────────────
function pulisci(r){
r=r||{};
var z=Array.isArray(r.zone)?r.zone.filter(function(x){ return String(x||"").trim(); }):[];
return {prezzoMin:num(r.prezzoMin)||null, prezzoMax:num(r.prezzoMax)||null, giacenzaMin:Math.round(num(r.giacenzaMin))||null, zone:z};
}
function attive(r){ return !!r&&(r.prezzoMin>0||r.prezzoMax>0||r.giacenzaMin>0||(r.zone&&r.zone.length>0)); }
function rispetta(r,prezzo,giac,regione,zona){
if(!attive(r)) return false;
if(r.prezzoMin>0&&!(prezzo>=r.prezzoMin)) return false;
if(r.prezzoMax>0&&!(prezzo>0&&prezzo<=r.prezzoMax)) return false;
if(r.giacenzaMin>0&&!(giac>=r.giacenzaMin)) return false;
if(r.zone&&r.zone.length){ var z=r.zone.map(norm); if(z.indexOf(norm(regione))<0&&z.indexOf(norm(zona))<0) return false; }
return true;
}
function daRegola(w){ return !!regole&&rispetta(regole,num(w.prezzoCarta),num(w.giacenza),w.regione,w.zona); }

function caricaRegole(){
if(caricamento||regole) return;
if(typeof _sb==="undefined"||!_sb){ regole=pulisci({}); return; }
caricamento=true;
_sb.from("cm_carta").select("regole").eq("user_id",dbUser()).then(function(r){
caricamento=false;
if(r.error){ erroreRegole="Regole non leggibili: "+r.error.message; regole=pulisci({}); }
else { regole=pulisci(r.data&&r.data[0]&&r.data[0].regole); regoleSalvate=JSON.stringify(regole); }
ridisegnaRegole(); disegna();
},function(e){ caricamento=false; erroreRegole="Regole non leggibili"; regole=pulisci({}); ridisegnaRegole(); });
}

function conteggio(){
var n=0, auto=0, inCarta=0;
elenco().forEach(function(w){
var a=daRegola(w), s=!!w.cartaBreve;
if(s) n++; else if(a) auto++;
if((s||a)&&num(w.giacenza)>0) inCarta++;
});
return {scelte:n, auto:auto, visibili:inCarta};
}
function aggiornaConteggio(){
var el=document.getElementById("cb-conta"); if(!el) return;
var c=conteggio();
if(!c.scelte&&!c.auto&&!attive(regole)){ el.textContent="Nessuna scelta: la carta breve usa il tetto di prezzo"; return; }
el.textContent=c.scelte+" scelt"+(c.scelte===1?"a":"e")+" a mano · "+c.auto+" dalle regole · "+c.visibili+" con bottiglie, quindi in carta";
}

// ── Elenco referenze ─────────────────────────────────────────────────────────
function righeHtml(){
var parole=cerca.toLowerCase().split(/\s+/).filter(Boolean);
var L=elenco().filter(function(w){
if(soloScelte&&!w.cartaBreve&&!daRegola(w)) return false;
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
var g=num(w.giacenza), p=num(w.prezzoCarta), auto=daRegola(w);
var geo=[w.zona,w.regione].filter(Boolean).filter(function(x,i,a){ return a.indexOf(x)===i; }).join(" · ");
h+="<label style='display:flex;align-items:center;gap:12px;padding:8px 4px;border-top:1px solid var(--border);cursor:pointer'>"
+"<input type='checkbox' data-id='"+esc(w.id)+"'"+(w.cartaBreve?" checked":"")+" onchange='cbScegli(this.getAttribute(\"data-id\"),this.checked)' style='width:17px;height:17px;flex-shrink:0;accent-color:var(--amber)'>"
+"<span style='flex:1;min-width:0;font-size:13px;color:var(--txt2)'>"
+"<span style='font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--txt3)'>"+esc(w.produttore||"")+"</span>"
+(auto?" <span style='margin-left:6px;padding:1px 7px;border-radius:999px;border:1px solid var(--amber);color:var(--amber);font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase'>dalle regole</span>":"")
+"<br>"+esc(w.nome||"")+(w.annata?" <span style='color:var(--txt4)'>"+esc(w.annata)+"</span>":"")
+(geo?"<br><span style='font-size:11px;color:var(--txt4)'>"+esc(geo)+"</span>":"")
+"</span>"
+"<span style='flex-shrink:0;text-align:right;font-size:11px;line-height:1.5;color:var(--txt3)'>"+(p>0?"€ "+esc(String(p).replace(".",",")):"<span style='color:var(--txt4)'>senza prezzo</span>")+"<br><span style='color:"+(g>0?"var(--txt3)":"var(--txt4)")+"'>"+g+" bt</span></span>"
+"</label>";
});
return h;
}
function disegna(){
var box=document.getElementById("cb-lista"); if(box) box.innerHTML=righeHtml();
aggiornaConteggio();
}

// ── Pannello regole ──────────────────────────────────────────────────────────
function zoneDisponibili(){
var m={};
elenco().forEach(function(w){
[w.regione,w.zona].forEach(function(z){ z=String(z||"").trim(); if(z&&!m[norm(z)]) m[norm(z)]=z; });
});
(regole&&regole.zone||[]).forEach(function(z){ if(!m[norm(z)]) m[norm(z)]=z; }); // anche quelle salvate ma senza vini oggi
return Object.keys(m).map(function(k){ return m[k]; }).sort(txt);
}
function regoleHtml(){
if(!regole) return "<div style='font-size:12px;color:var(--txt4);padding:8px 0'>Carico le regole…</div>";
var scelte={}; regole.zone.forEach(function(z){ scelte[norm(z)]=1; });
var zone=zoneDisponibili();
var cambiate=JSON.stringify(regole)!==regoleSalvate;
var campo="class='form-input' type='number' inputmode='decimal' min='0' style='width:110px'";
return (erroreRegole?"<div style='font-size:12px;color:var(--red);margin-bottom:8px'>"+esc(erroreRegole)+"</div>":"")
+"<div style='display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end'>"
+"<div><label class='form-label'>Prezzo carta da €</label><input "+campo+" value='"+(regole.prezzoMin||"")+"' placeholder='—' oninput='cbRegola(\"prezzoMin\",this.value)'></div>"
+"<div><label class='form-label'>Prezzo carta fino a €</label><input "+campo+" value='"+(regole.prezzoMax||"")+"' placeholder='—' oninput='cbRegola(\"prezzoMax\",this.value)'></div>"
+"<div><label class='form-label'>Giacenza almeno (bt)</label><input "+campo+" inputmode='numeric' value='"+(regole.giacenzaMin||"")+"' placeholder='—' oninput='cbRegola(\"giacenzaMin\",this.value)'></div>"
+"</div>"
+"<label class='form-label' style='margin-top:12px'>Zone <span style='color:var(--txt4);font-size:11px;text-transform:none;letter-spacing:0'>— regioni o zone, basta che ne corrisponda una</span></label>"
+(zone.length
? "<div style='display:flex;flex-wrap:wrap;gap:6px;max-height:150px;overflow-y:auto'>"+zone.map(function(z){
var on=!!scelte[norm(z)];
return "<button type='button' data-z='"+esc(z)+"' onclick='cbZona(this.getAttribute(\"data-z\"))' style='padding:5px 11px;border-radius:999px;font:inherit;font-size:12px;cursor:pointer;border:1px solid "+(on?"var(--amber)":"var(--border2)")+";background:"+(on?"var(--amber)":"transparent")+";color:"+(on?"#fff":"var(--txt3)")+"'>"+esc(z)+"</button>";
}).join("")+"</div>"
: "<div style='font-size:12px;color:var(--txt4)'>Nessuna regione o zona nelle schede</div>")
+"<div style='display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap'>"
+"<button class='btn-primary btn-sm' type='button' onclick='cbSalvaRegole()'"+(cambiate?"":" disabled style='opacity:.5'")+">Salva regole</button>"
+(attive(regole)?"<button class='btn-outline btn-sm' type='button' onclick='cbAzzeraRegole()'>Togli tutte le regole</button>":"")
+"<span style='font-size:12px;color:var(--txt4)'>"+(cambiate?"Modifiche non ancora salvate: la lista sotto mostra già l'anteprima":(attive(regole)?"Regole attive sulla carta online":"Nessuna regola attiva"))+"</span>"
+"</div>";
}
function ridisegnaRegole(){
var el=document.getElementById("cb-regole"); if(el) el.innerHTML=regoleHtml();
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
window.cbRegola=function(campo,v){
if(!regole) return;
var n=num(v); regole[campo]=n>0?(campo==="giacenzaMin"?Math.round(n):n):null;
disegna();
var el=document.getElementById("cb-regole"); if(!el) return;
// aggiorna solo pulsanti e stato, senza ridisegnare i campi (non si perde il cursore)
var tmp=document.createElement("div"); tmp.innerHTML=regoleHtml();
var vecchi=el.lastElementChild, nuovi=tmp.lastElementChild;
if(vecchi&&nuovi) el.replaceChild(nuovi,vecchi);
};
window.cbZona=function(z){
if(!regole) return;
var k=norm(z), i=-1;
regole.zone.forEach(function(x,j){ if(norm(x)===k) i=j; });
if(i>-1) regole.zone.splice(i,1); else regole.zone.push(z);
ridisegnaRegole(); disegna();
};
window.cbAzzeraRegole=function(){
regole=pulisci({}); ridisegnaRegole(); disegna();
};
window.cbSalvaRegole=function(){
if(!regole) return;
if(typeof _sb==="undefined"||!_sb){ if(typeof notify==="function") notify("Database non collegato: regole non salvate","err"); return; }
if(regole.prezzoMin>0&&regole.prezzoMax>0&&regole.prezzoMin>regole.prezzoMax){ if(typeof notify==="function") notify("Il prezzo minimo è più alto del massimo","err"); return; }
var da=pulisci(regole);
_sb.from("cm_carta").update({regole:da}).eq("user_id",dbUser()).select("regole").then(function(r){
if(r.error||!r.data||!r.data.length){
if(typeof notify==="function") notify("Regole non salvate"+(r.error?": "+r.error.message:" (riga carta assente)"),"err");
return;
}
regole=pulisci(r.data[0].regole); regoleSalvate=JSON.stringify(regole); erroreRegole="";
ridisegnaRegole(); disegna();
if(typeof notify==="function") notify(attive(regole)?"Regole della carta breve salvate":"Regole della carta breve tolte");
},function(e){ if(typeof notify==="function") notify("Regole non salvate","err"); });
};

function riquadro(){
caricaRegole();
return "<div class='card' id='cb-card' style='margin-bottom:20px'>"
+"<div class='section-label'><span>Carta breve</span></div>"
+"<p style='font-size:12px;color:var(--txt3);margin-bottom:12px;line-height:1.5'>Un vino entra nella <b>Carta breve</b> della carta online se lo scegli a mano qui sotto (o nella sua scheda) <b>oppure</b> se rispetta tutte le regole. "
+"In carta compaiono solo i vini con bottiglie in cantina. Senza scelte né regole, la carta breve mostra come prima le bottiglie fino al tetto di prezzo.</p>"
+"<div style='font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--txt4);margin-bottom:8px'>Regole</div>"
+"<div id='cb-regole' style='padding-bottom:16px;margin-bottom:12px;border-bottom:1px solid var(--border)'>"+regoleHtml()+"</div>"
+"<div style='font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--txt4);margin-bottom:8px'>Scelte a mano</div>"
+"<div style='display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px'>"
+"<input class='form-input' style='max-width:320px' placeholder='Cerca vino, produttore, zona…' value='"+esc(cerca)+"' oninput='cbCerca(this.value)'>"
+"<label style='display:flex;align-items:center;gap:8px;font-size:12px;color:var(--txt3);cursor:pointer'><input type='checkbox'"+(soloScelte?" checked":"")+" onchange='cbSoloScelte(this.checked)' style='accent-color:var(--amber)'>Solo quelle in carta breve</label>"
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
window._cbRispetta=rispetta; // test da console
})();

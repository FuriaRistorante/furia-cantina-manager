// ─── STAMPA CARTA VINI (PDF) ──────────────────────────────────────────────────
// Genera dalla cantina la carta vini stampabile, con l'estetica della carta
// online di Furia: fondo crema #E9EAE4, tutto in blu #1C269A, Helvetica (come il sito),
// titoli in maiuscolo, nessun filo divisorio. Si salva in PDF dalla finestra di
// stampa ("Salva come PDF").
// Ordine e nomi delle sezioni come la carta online:
//   copertina → indice → al calice → bolle → bianchi → macerati → rosati → rossi →
//   dolci → passiti → liquorosi → altri formati (grandi formati, litro, mezze)
// e dentro ogni tipologia: paese → regione (da nord a sud / ordine classico
// francese) → produttore A-Z (senza "Domaine", "Château"…) → vino → annata.
// Usa i vini già caricati in memoria dal Cantina Manager (variabile wines)
// con le stesse regole della carta pubblica: solo vini con giacenza > 0.
(function(){
"use strict";

var BLU="#1C269A", BLU2="#3A43AA", BLU3="#6C72BD", CREMA="#E9EAE4";

// ── Tipologie ────────────────────────────────────────────────────────────────
var BOLLE=["Champagne","Champagne Rosè","Champagne Rosé","Metodo Classico","Metodo Classico Rosato",
"Rifermentato","Rifermentato Rosso","Rifermentato Rosato","Col Fondo","Colfondo","Ancestrale",
"Metodo Charmat","Charmat","Sidro","Sidro di Pera","Petillant","Pétillant","Spumante","Bolle"];
// Stesse categorie ed etichette della carta online (carta.js): Bolle, Dolci e
// Passiti separati, un'unica sezione "Altri formati".
function tipo(t){
if(BOLLE.indexOf(t)>-1) return "Spumante";
if(t==="Bianco"||t==="Bianchi") return "Bianco";
if(t==="Rosso"||t==="Rossi") return "Rosso";
if(t==="Rosato"||t==="Rosati") return "Rosato";
if(t==="Macerato"||t==="Macerati"||t==="Orange") return "Macerato";
if(t==="Naturale") return "Naturale";
if(t==="Passito"||t==="Passito rosso") return "Passito";
if(t==="Dolce"||t==="Vino Dolce") return "Dolce";
if(t==="Liquoroso"||t==="Vino Liquoroso"||t==="Ossidativo"||t==="Vino Ossidativo") return "Liquoroso";
if(t==="Vermouth"||t==="Amaro"||t==="Amari") return "Vermouth";
return "Altro";
}
var TIPI=["Spumante","Bianco","Macerato","Rosato","Rosso","Naturale","Dolce","Passito","Liquoroso","Vermouth","Altro"];
var TIPI_L={Spumante:"Bolle",Bianco:"Bianchi",Macerato:"Macerati",Rosato:"Rosati",Rosso:"Rossi",
Naturale:"Naturali",Dolce:"Dolci",Passito:"Passiti",Liquoroso:"Liquorosi",Vermouth:"Vermouth e amari",Altro:"Altro"};
// Dentro "Altri formati" lo stesso ordine del sito: grandi formati, litro, mezze.
var FORMATI=[
{k:"grandi",l:"Grandi formati",t:function(f){return f>=1.5;}},
{k:"litro",l:"Litro",t:function(f){return f>0.75&&f<1.5;}},
{k:"mezze",l:"Mezze bottiglie",t:function(f){return f<0.75;}}
];
var FMT_NOMI={0.1875:"Piccola",0.25:"Quarto",0.375:"Mezza",0.5:"0,50 L",1:"Litro",1.5:"Magnum",
2:"Jéroboam",2.25:"Marie-Jeanne",3:"Doppia Magnum",4.5:"Réhoboam",5:"5 L",6:"Mathusalem",
9:"Salmanazar",12:"Balthazar",15:"Nabuchodonosor"};

// ── Geografia: ordine classico ──────────────────────────────────────────────
var PAESI=["Italia","Francia","Germania","Austria","Svizzera","Slovenia","Spagna","Portogallo","Grecia"];
function norm(s){ return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z]+/g," ").trim(); }
var REG_ORDER={
Italia:["valle d aosta","piemonte","langhe","roero","lombardia","valtellina","franciacorta","oltrepo","liguria",
"trentino","alto adige","sudtirol","veneto","friuli","collio","emilia","romagna","toscana","marche","umbria",
"lazio","abruzzo","molise","campania","puglia","basilicata","calabria","sicilia","etna","sardegna"],
Francia:["champagne","alsazia","alsace","loira","loire","borgogna","bourgogne","chablis","beaujolais","jura",
"savoia","savoie","rodano","rhone","provenza","provence","languedoc","roussillon","cotes catalanes","sud ouest",
"bordeaux"]
};
function regRank(paese,reg){
var list=REG_ORDER[paese]; if(!list) return 999;
var r=norm(reg); if(!r) return 1000;
for(var i=0;i<list.length;i++){ if(r===list[i]||r.indexOf(list[i])>-1) return i; }
return 998;
}
function paeseRank(p){ var i=PAESI.indexOf(p||""); return i<0?(p?PAESI.length:PAESI.length+1):i; }
function paeseOf(w){
if(w.nazione) return w.nazione;
if(typeof inferPaese==="function"){ try{ var ip=inferPaese(w.nazione,w.regione,w.zona); if(ip) return ip; }catch(e){} }
var r=w.regione||w.zona||"";
if(regRank("Italia",r)<998) return "Italia";
if(regRank("Francia",r)<998) return "Francia";
return "";
}

var PROD_PREFIX=/^(?:domaine|dom\.|ch[aâ]teau|champagne|maison|weingut|bodegas?|quinta|tenuta|cantina|azienda agricola|az\.?\s*agr\.?|societ[aà] agricola|soc\.?\s*agr\.?|agricola)\s+/i;
var PROD_ART=/^(?:de la\s+|de l['’]\s*|du\s+|des\s+|de\s+|d['’]\s*|l['’]\s*|la\s+|le\s+|les\s+)/i;
function prodKey(p){
p=String(p||"").trim(); var s=p.replace(PROD_PREFIX,""); if(s!==p) s=s.replace(PROD_ART,"");
return norm(s||p);
}
function cmpTxt(a,b){
a=String(a||"").trim(); b=String(b||"").trim();
if(!a&&!b) return 0; if(!a) return 1; if(!b) return -1;
return a.localeCompare(b,"it",{sensitivity:"base"});
}
function annNum(a){ var n=parseInt(a,10); return isNaN(n)?0:n; }
function cmpCanon(a,b){
var d=paeseRank(a.paese)-paeseRank(b.paese); if(d) return d;
d=cmpTxt(a.paese,b.paese); if(d) return d;
d=regRank(a.paese,a.regione)-regRank(b.paese,b.regione); if(d) return d;
d=cmpTxt(a.regione,b.regione); if(d) return d;
d=cmpTxt(prodKey(a.produttore),prodKey(b.produttore)); if(d) return d;
d=cmpTxt(a.produttore,b.produttore); if(d) return d;
d=cmpTxt(a.nome,b.nome); if(d) return d;
d=annNum(a.annata)-annNum(b.annata); if(d) return d;
return (a.formato||0)-(b.formato||0);
}

// ── Utilità ──────────────────────────────────────────────────────────────────
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function num(v){
if(v==null||v==="") return 0;
if(typeof v==="number") return v;
var s=String(v).replace(/[^0-9.,]/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".");
return parseFloat(s)||0;
}
function eur(v){ var s=(Math.round(v*100)/100).toFixed(2).replace(/\.00$/,"").replace(/(\.\d)0$/,"$1").replace(".",","); return "€ "+s; }
function annata(a){ a=String(a==null?"":a).trim(); return /^(n\.?\s*v\.?|s\.?\s*a\.?)$/i.test(a)?"s.a.":a; }
function capVit(s){
if(!s) return "";
var low=["di","del","della","dei","degli","de","d","e","in","da"];
return String(s).split(",").map(function(seg){
return seg.trim().toLowerCase().split(/\s+/).map(function(w,i){
if(!w) return w; var ap=w.indexOf("'");
if(ap>0){ var post=w.slice(ap+1); return w.slice(0,ap+1)+(post?post.charAt(0).toUpperCase()+post.slice(1):""); }
return (i===0||low.indexOf(w)<0)?w.charAt(0).toUpperCase()+w.slice(1):w;
}).join(" ");
}).filter(Boolean).join(", ");
}
function abs(p){ try{ return new URL(p,location.href).href; }catch(e){ return p; } }

// ── Dati: stessi criteri della carta pubblica ──────────────────────────────
function raccogli(anteprima){
var src=(typeof wines!=="undefined"&&Array.isArray(wines))?wines:[];
var out=[], regCanon={};
src.forEach(function(w){
if(!w) return;
if(!anteprima&&(parseFloat(w.giacenza)||0)<=0) return; // anteprima: anche le schede a giacenza zero
var reg=String(w.regione||"").trim();
if(reg){ var k=norm(reg); reg=regCanon[k]||(regCanon[k]=reg); }
var f=parseFloat(w.formato)||0.75;
out.push({
nome:w.nome||w.nomeVino||w.n||"",
produttore:String(w.produttore||"").trim(),
annata:annata(w.annata),
tipo:tipo(w.tipologia||"Altro"),
paese:paeseOf(w),
regione:reg,
zona:(w.zona&&w.zona!==w.regione)?String(w.zona).trim():"",
vitigno:capVit(w.vitigni||w.vitigno||""),
formato:f,
sfuso:!!w.sfuso,
bt:w.sfuso?0:num(w.prezzoCarta),
cal:num(w.prezzoCalice||w.prezzoAlCalice),
quart:w.sfuso?num(w.prezzoQuartino):0,
breve:!!w.cartaBreve, raw:w
});
});
return out;
}
function runs(arr,key){
var out=[],cur=null;
arr.forEach(function(w){ var k=key(w); if(!cur||cur.k!==k){ cur={k:k,items:[]}; out.push(cur); } cur.items.push(w); });
return out;
}

// ── Render ───────────────────────────────────────────────────────────────────
// La carta esce come "flusso" di blocchi (titolo sezione, nazione, regione,
// produttore, riga al calice, note legali). impagina() li dispone poi su pagine
// A4 vere, misurando ogni blocco: cosi' si sanno i numeri di pagina (indice e
// piede), i titoli non restano soli in fondo al foglio e una tipologia nuova
// apre una pagina solo se in quella corrente non c'e' spazio sufficiente.
// Spazi verticali in mm, applicati dall'impaginatore (mai a inizio pagina).
var GAP={sez:10,l1:5.5,l1dopo:3,l2:4,l2dopo:3,prod:2.6,riga:0,legal:8};
function blocco(k,html,gap,extra){ return "<div class='b b-"+k+"' data-k='"+k+"' data-gap='"+gap+"'"+(extra||"")+">"+html+"</div>"; }

function metaRiga(w,conGeo){
var m=[];
if(w.vitigno) m.push(esc(w.vitigno));
if(conGeo){ var g=[w.zona,w.regione,w.paese&&w.paese!=="Italia"?w.paese:""].filter(Boolean).join(" · "); if(g) m.push(esc(g)); }
else if(w.zona) m.push(esc(w.zona));
return m.length?"<div class='meta'>"+m.join("<span class='sep'> · </span>")+"</div>":"";
}
function nomeRiga(w,fmt){
return "<div class='nome'>"+esc(w.nome||"—")
+(w.annata?" <span class='ann'>"+esc(w.annata)+"</span>":"")
+(fmt&&w.formato!==0.75?" <span class='fmt'>"+esc(FMT_NOMI[w.formato]||String(w.formato).replace(".",",")+" L")+"</span>":"")
+"</div>";
}
function rigaBottiglia(w,conGeo){
return "<div class='ref'><div class='ref-main'>"+nomeRiga(w,true)+metaRiga(w,conGeo)+"</div>"
+"<div class='prezzo'>"+(w.bt?eur(w.bt):"<span class='na'>su richiesta</span>")+"</div></div>";
}
function rigaCalice(w){
var p="";
if(w.sfuso&&w.quart) p+="<span>"+eur(w.quart)+" <i>quartino</i></span>";
if(w.cal) p+="<span>"+eur(w.cal)+(w.sfuso&&w.quart?" <i>calice</i>":"")+"</span>";
return "<div class='ref'><div class='ref-main'>"
+"<div class='prod-n'>"+esc(w.produttore||"")+"</div>"
+nomeRiga(w,false)+metaRiga(w,true)+"</div>"
+"<div class='prezzo'>"+p+"</div></div>";
}
function blocchiProduttore(list,conGeo){
var h="";
runs(list,function(w){ return norm(w.produttore); }).forEach(function(G){
var z0=G.items[0].zona, shared=!conGeo&&z0&&G.items.every(function(w){ return w.zona===z0; });
var testa="<div class='prod-h'><span class='prod-n'>"+esc(G.items[0].produttore||"Produttore n.d.")+"</span>"
+(shared?"<span class='prod-z'>"+esc(z0)+"</span>":"")+"</div>";
var righe=G.items.map(function(w){ return rigaBottiglia(shared?Object.assign({},w,{zona:""}):w,conGeo); }).join("");
h+=blocco("prod",testa+righe,GAP.prod);
});
return h;
}
function sezioneGeo(list){
var h="";
runs(list,function(w){ return w.paese||""; }).forEach(function(P){
h+=blocco("l1","<h3 class='l1'>"+esc(P.k||"Altre provenienze")+"</h3>",GAP.l1);
var regs=runs(P.items,function(w){ return w.regione||""; });
var named=regs.some(function(R){ return R.k; });
regs.forEach(function(R){
if(R.k||named) h+=blocco("l2","<h4 class='l2'>"+esc(R.k||"Altre zone")+"</h4>",GAP.l2);
h+=blocchiProduttore(R.items,false);
});
});
return h;
}

// Carta breve come sulla carta online: scelte a mano + regole (Impostazioni);
// se non c'e' nessuna delle due, bottiglie fino a 45 euro.
function regoleBreve(){
if(typeof _sb==="undefined"||!_sb) return Promise.resolve(null);
var u=(typeof _effectiveDbUser==="function")?_effectiveDbUser():"furia";
return _sb.from("cm_carta").select("regole").eq("user_id",u).then(function(r){ return (r.data&&r.data[0]&&r.data[0].regole)||null; },function(){ return null; });
}
function cartaBreve(all,r){
var conRegole=!!r&&(num(r.prezzoMin)>0||num(r.prezzoMax)>0||num(r.giacenzaMin)>0||["zone","produttori","nazioni","tipologie"].some(function(k){ return Array.isArray(r[k])&&r[k].length>0; }));
var scelte=all.some(function(w){ return w.breve; });
return function(w){
if(!scelte&&!conRegole) return w.bt>0&&w.bt<=45;
if(w.breve) return true;
if(!conRegole||typeof window._cbRispetta!=="function") return false;
return window._cbRispetta(r,{prezzo:num(w.raw.prezzoCarta),giac:num(w.raw.giacenza),valori:{zone:[w.raw.regione,w.raw.zona],produttori:[w.raw.produttore],nazioni:[w.paese],tipologie:[w.raw.tipologia]}});
};
}
function costruisci(opt){
var all=raccogli(!!opt.anteprima);
var calici=all.filter(function(w){ return w.cal>0||(w.sfuso&&w.quart>0); });
// Bottiglie senza prezzo in carta restano fuori (niente "su richiesta"), come sul sito
var bott=all.filter(function(w){ return !w.sfuso&&w.bt>0; });
if(opt.breve) bott=bott.filter(cartaBreve(all,opt.regole));
var nome=(typeof CONFIG!=="undefined"&&CONFIG&&CONFIG.nomeLocale)||"Furia";

var sez=[];
// Al calice: lista piatta per tipologia, come sul sito
if(opt.calici&&calici.length){
var hc="", primo=true;
TIPI.forEach(function(t){
var l=calici.filter(function(w){ return w.tipo===t; }).sort(cmpCanon);
if(!l.length) return;
hc+=blocco("l1","<h3 class='l1'>"+esc(TIPI_L[t])+"</h3>",primo?GAP.l1dopo:GAP.l1);
primo=false;
l.forEach(function(w){ hc+=blocco("riga",rigaCalice(w),GAP.riga); });
});
sez.push({t:"Al calice",h:hc});
}
// Bottiglie 0,75 per tipologia → paese → regione → produttore
if(opt.bottiglie){
TIPI.forEach(function(t){
var l=bott.filter(function(w){ return w.tipo===t&&w.formato===0.75; }).sort(cmpCanon);
if(l.length) sez.push({t:TIPI_L[t],h:sezioneGeo(l)});
});
// Altri formati: formato → tipologia → ordine canonico (come sul sito)
var ha="";
FORMATI.forEach(function(F){
var l=bott.filter(function(w){ return w.formato!==0.75&&F.t(w.formato); });
if(!l.length) return;
ha+=blocco("l1","<h3 class='l1'>"+esc(F.l)+"</h3>",GAP.l1);
TIPI.forEach(function(t){
var lt=l.filter(function(w){ return w.tipo===t; }).sort(cmpCanon);
if(lt.length) ha+=blocco("l2","<h4 class='l2'>"+esc(TIPI_L[t])+"</h4>",GAP.l2)+blocchiProduttore(lt,true);
});
});
if(ha) sez.push({t:"Altri formati",h:ha});
}
if(!sez.length) return null;

// Copertina: il titolo dice cosa c'e' dentro
var sotto=opt.breve?"Carta breve":(opt.bottiglie?"Carta dei vini":"Al calice");
var pagine="<section class='pg pg-cover'>"
+"<p class='slogan'>Ristorante senza sella</p>"
+"<div class='cover-c'><img class='logo' src='"+esc(abs("logo.svg"))+"' alt='"+esc(nome)+"'>"
+"<p class='sub'>"+sotto+"</p></div>"
+"<div class='cover-b'><span class='alga'></span></div>"
+"</section>";
var legal="<p>Prezzi in euro, IVA inclusa. Tutti i vini contengono solfiti; alcuni possono essere chiarificati con derivati di uova o latte. Per informazioni sugli allergeni rivolgiti al personale.</p>"
+"<p>Vietata la somministrazione di bevande alcoliche ai minori di 18 anni.</p>"
+"<p>Furia S.r.l. · Via Giovanni da Udine 45, 20156 Milano · P.IVA 14314930968</p>";
// Indice solo sulla carta completa (con o senza calici): la carta breve e i
// soli calici si leggono senza. Le note legali stanno in fondo all'indice;
// senza indice chiudono la carta.
var conIndice=!opt.breve&&sez.length>1;
if(conIndice){
pagine+="<section class='pg pg-indice'><div class='pg-c'><h2 class='titolo'>Indice</h2><ol>"
+sez.map(function(s,i){ return "<li><span>"+esc(s.t)+"</span><b data-pag='"+i+"'></b></li>"; }).join("")
+"</ol><div class='b b-legal'>"+legal+"</div></div></section>";
}
var flusso="";
sez.forEach(function(s,i){
flusso+=blocco("sez","<h2 class='titolo'>"+esc(s.t)+"</h2>",GAP.sez," data-sez='"+i+"' data-lbl='"+esc(s.t)+"'")+s.h;
});
// La carta breve chiude rimandando al sommelier per la carta completa
var invito=opt.breve?"<p class='invito'>Questa è una selezione della nostra cantina: per la carta completa chiedete al nostro sommelier.</p>":"";
if(!conIndice) flusso+=blocco("legal",invito+legal,GAP.legal);

var bg=opt.crema?CREMA:"#FFFFFF";
var css=""
+"@page{size:A4;margin:0}"
+"*{box-sizing:border-box;margin:0;padding:0}"
+"html,body{background:"+bg+";color:"+BLU+";-webkit-print-color-adjust:exact;print-color-adjust:exact}"
+"body{font-family:Helvetica,'Helvetica Neue',Arial,sans-serif;font-size:9.6pt;line-height:1.4;-webkit-font-smoothing:antialiased;font-kerning:normal}"
+".alga{display:block;background:"+BLU+";-webkit-mask:url('"+abs("alga.svg")+"') center/contain no-repeat;mask:url('"+abs("alga.svg")+"') center/contain no-repeat}"
// Pagine A4 fisse
+".pg{position:relative;width:210mm;height:297mm;overflow:hidden;background:"+bg+";break-after:page;page-break-after:always}"
+".pg:last-child{break-after:auto;page-break-after:auto}"
+".pg-c{position:absolute;left:20mm;right:20mm;top:17mm;bottom:17mm;display:flex;flex-direction:column}"
+".pg-c>*{flex-shrink:0}"
+".pg-testa{position:absolute;left:20mm;right:20mm;top:8.5mm;font-size:7.2pt;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:"+BLU3+"}"
+".pg-num{position:absolute;left:0;right:0;bottom:8.5mm;text-align:center;font-size:7.6pt;color:"+BLU3+";font-variant-numeric:tabular-nums}"
// Flusso da misurare: stessa larghezza della colonna di testo
+"#flusso{position:absolute;left:-10000mm;top:0;width:170mm}"
+".b{margin:0}"
// Copertina
+".pg-cover{padding:22mm 20mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center}"
+".slogan{font-size:10pt;text-transform:uppercase;letter-spacing:.01em}"
+".cover-c{display:flex;flex-direction:column;align-items:center}"
+".logo{width:96mm;height:auto;display:block}"
+".sub{margin-top:10mm;font-size:11pt;text-transform:uppercase;letter-spacing:.01em}"
+".cover-b{display:flex;flex-direction:column;align-items:center}"
+".cover-b .alga{width:16mm;height:12mm}"
// Indice
+".pg-indice .pg-c{top:30mm;left:34mm;right:34mm}"
+".pg-indice ol{list-style:none;margin-top:9mm}"
+".pg-indice li{display:flex;justify-content:space-between;align-items:baseline;padding:2.4mm 0;font-size:11pt;text-transform:uppercase;letter-spacing:.02em}"
+".pg-indice li b{font-weight:400;font-variant-numeric:tabular-nums;color:"+BLU2+"}"
// Gerarchia come la carta online: tipologia → nazione → regione → produttore → vino
+".titolo{font-size:19pt;font-weight:700;text-transform:uppercase;letter-spacing:.02em;line-height:1.1}"
+".b-sez .titolo{padding-bottom:1mm}"
+".l1{padding:0 0 1mm;font-size:12.5pt;font-weight:700;letter-spacing:.03em;text-transform:uppercase;line-height:1.15}"
+".l2{font-size:11.5pt;font-weight:700;line-height:1.2}"
+".prod-h{display:flex;gap:3mm;align-items:baseline;flex-wrap:wrap}"
+".prod-n{font-size:9.6pt;font-weight:700;letter-spacing:.02em;text-transform:uppercase;line-height:1.25}"
+".prod-z{font-size:9pt;color:"+BLU3+"}"
+".ref{display:flex;gap:6mm;align-items:baseline;padding:1.1mm 0}"
+".b-riga .ref{padding:1.6mm 0}"
+".b-riga .prod-n{font-size:8.6pt;margin-bottom:.4mm}"
+".ref-main{flex:1;min-width:0}"
+".nome{font-size:10.5pt;line-height:1.3}"
+".ann{font-size:9pt;color:"+BLU3+";white-space:nowrap;font-variant-numeric:tabular-nums}"
+".fmt{margin-left:1mm;font-size:7.2pt;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:"+BLU2+";white-space:nowrap}"
+".meta{font-size:8.7pt;color:"+BLU3+";margin-top:.4mm;line-height:1.35}"
+".sep{opacity:.6}"
+".prezzo{flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;font-size:10.5pt;white-space:nowrap;font-variant-numeric:tabular-nums}"
+".prezzo i{font-style:normal;font-size:7.8pt;color:"+BLU3+"}"
+".na{font-size:8.5pt;color:"+BLU3+"}"
+".b-legal{margin-top:auto!important;padding-top:6mm;text-align:center;font-size:7.4pt;line-height:1.6;color:"+BLU3+"}"
+".b-legal p+p{margin-top:1mm}"
+".b-legal .invito{margin-bottom:7mm;font-size:10.5pt;line-height:1.45;color:"+BLU+";text-wrap:balance}"
+".b-legal .invito+p{margin-top:0}"
+"@media screen{body{background:#c9cac4}.pg{margin:0 auto 6mm;box-shadow:0 1px 3px rgba(0,0,0,.18)}}";

return "<!DOCTYPE html><html lang='it'><head><meta charset='utf-8'><title>Carta dei vini — "+esc(nome)+"</title>"
+"<style>"+css+"</style></head><body>"+pagine+"<div id='flusso'>"+flusso+"</div></body></html>";
}

// ── Impaginazione ──────────────────────────────────────────────────────────
// Va chiamata nel documento della carta quando caratteri e immagini sono
// pronti: misura i blocchi alla larghezza della colonna e li distribuisce
// su pagine A4. Idempotente (una seconda chiamata non fa nulla).
function impagina(d){
var flusso=d.getElementById("flusso"); if(!flusso) return 0;
var PX=96/25.4, H=(297-34-1)*PX; // altezza utile della colonna (pg-c: 17mm sopra e sotto)
var blocchi=[].slice.call(flusso.children);
function alt(el){ return el.getBoundingClientRect().height; }
var info=blocchi.map(function(el){
var k=el.getAttribute("data-k"), o={el:el,k:k,gap:parseFloat(el.getAttribute("data-gap"))*PX,h:alt(el)};
if(k==="prod"){
var testa=el.querySelector(".prod-h"), refs=[].slice.call(el.querySelectorAll(".ref"));
o.hTesta=testa?alt(testa):0;
o.refs=refs.map(function(r){ return {el:r,h:alt(r)}; });
o.primo=o.hTesta+(o.refs[0]?o.refs[0].h:0);
}
return o;
});
var body=d.body, pagine=[], cur=null, usato=0, sezAtt=null, inizioSez={};
function nuova(){
var pg=d.createElement("section"); pg.className="pg";
var c=d.createElement("div"); c.className="pg-c"; pg.appendChild(c);
body.insertBefore(pg,flusso);
cur={pg:pg,c:c,sez:sezAtt,apre:false}; pagine.push(cur); usato=0;
}
function metti(el,h,gap){
var g=usato>0?gap:0;
el.style.marginTop=g?(g/PX).toFixed(2)+"mm":"0";
cur.c.appendChild(el); usato+=g+h;
}
function resta(){ return H-usato; }
function unitaMinima(o){ // cio' che deve stare sotto un titolo perche' non resti solo
if(!o) return 0;
if(o.k==="prod") return o.h<=H*0.5?o.h:o.primo;
return o.h;
}
nuova();
for(var i=0;i<info.length;i++){
var o=info[i];
if(o.k==="sez"||o.k==="l1"||o.k==="l2"){
// catena di titoli consecutivi + primo contenuto: stanno insieme
var j=i, serve=0;
while(j<info.length&&(info[j].k==="sez"||info[j].k==="l1"||info[j].k==="l2")){ serve+=(j===i&&usato===0?0:info[j].gap)+info[j].h; j++; }
if(j<info.length&&info[j].k!=="legal") serve+=info[j].gap+unitaMinima(info[j]);
// una tipologia nuova cambia pagina solo se resta meno di un quinto di foglio
var soglia=(o.k==="sez")?Math.max(serve,H*0.2):serve;
if(usato>0&&resta()<soglia) nuova();
for(var t=i;t<j;t++){
var q=info[t];
if(q.k==="sez"){ sezAtt=q.el.getAttribute("data-lbl"); inizioSez[q.el.getAttribute("data-sez")]=pagine.length+pagineFisse(); if(usato===0){ cur.apre=true; cur.sez=sezAtt; } }
metti(q.el,q.h,q.gap);
}
i=j-1; continue;
}
if(o.k==="legal"){
if(resta()<o.h+o.gap){
// mai una pagina con le sole note: l'ultimo produttore (con i suoi titoli) passa con loro
var prima=cur, sposta=[], x=prima.c.lastElementChild;
if(x){ sposta.unshift(x); x=x.previousElementSibling; while(x&&/b-(sez|l1|l2)/.test(x.className)){ sposta.unshift(x); x=x.previousElementSibling; } }
nuova();
if(sposta.length&&prima.c.children.length>sposta.length){
if(/b-sez/.test(sposta[0].className)) cur.apre=true;
sposta.forEach(function(e,n){ if(n===0) e.style.marginTop="0"; cur.c.appendChild(e); var cs=d.defaultView.getComputedStyle(e); usato+=e.getBoundingClientRect().height+(n?parseFloat(cs.marginTop)||0:0); });
}
}
metti(o.el,o.h,o.gap); continue;
}
if(o.k==="prod"&&o.h+o.gap>resta()){
if(o.h<=H*0.6||resta()<o.primo+o.gap){ nuova(); }
if(o.h>resta()){
// produttore piu' lungo dello spazio: si spezza tra le righe, il nome si ripete
var testa=o.el.querySelector(".prod-h");
var box=o.el.cloneNode(false); if(testa) box.appendChild(testa.cloneNode(true));
metti(box,o.hTesta,o.gap);
o.refs.forEach(function(r,n){
if(n>0&&r.h>resta()){
nuova(); box=o.el.cloneNode(false); if(testa) box.appendChild(testa.cloneNode(true)); metti(box,o.hTesta,0);
}
box.appendChild(r.el); usato+=r.h;
});
continue;
}
}
if(o.h+(usato>0?o.gap:0)>resta()) nuova();
metti(o.el,o.h,o.gap);
}
flusso.remove();
// Testatina sulle pagine che continuano una tipologia, numeri di pagina, indice
var fisse=pagineFisse();
pagine.forEach(function(p,n){
if(p.sez&&!p.apre){ var t=d.createElement("div"); t.className="pg-testa"; t.textContent=p.sez; p.pg.appendChild(t); }
});
[].slice.call(d.querySelectorAll(".pg")).forEach(function(pg,n){
if(n===0) return; // copertina senza numero
var f=d.createElement("div"); f.className="pg-num"; f.textContent=String(n+1); pg.appendChild(f);
});
[].slice.call(d.querySelectorAll("[data-pag]")).forEach(function(b){ b.textContent=inizioSez[b.getAttribute("data-pag")]||""; });
return fisse+pagine.length;
function pagineFisse(){ return d.querySelectorAll(".pg-cover,.pg-indice").length; }
}

// ── Stampa ──────────────────────────────────────────────────────────────────
// Cornice di stampa propria: il srcdoc si imposta PRIMA di inserirla e la stampa
// parte solo quando dentro c'e' davvero la carta (non la pagina vuota iniziale)
// e logo, cavallino e caratteri sono caricati. Cosi' la prima anteprima di
// stampa mostra subito la carta e non un foglio bianco.
function stampa(html){
var old=document.getElementById("stc-frame"); if(old) old.remove();
var f=document.createElement("iframe");
f.id="stc-frame"; f.setAttribute("aria-hidden","true"); f.tabIndex=-1;
f.style.cssText="position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0";
var avviata=false;
function pulisci(){ setTimeout(function(){ try{ f.remove(); }catch(e){} },1000); }
f.addEventListener("load",function(){
var d=f.contentDocument, cw=f.contentWindow;
if(avviata||!d||!d.querySelector(".pg-cover")) return; // caricamento vuoto: si aspetta la carta
avviata=true;
var attese=[].slice.call(d.images).map(function(im){
return (im.complete&&im.naturalWidth)?Promise.resolve():new Promise(function(r){ im.addEventListener("load",r); im.addEventListener("error",r); });
});
attese.push(new Promise(function(r){ var im=new Image(); im.onload=im.onerror=r; im.src=abs("alga.svg"); }));
if(d.fonts&&d.fonts.ready) attese.push(d.fonts.ready);
var limite=new Promise(function(r){ setTimeout(r,5000); }); // mai bloccati per sempre
Promise.race([Promise.all(attese),limite]).then(function(){
setTimeout(function(){
try{ impagina(d); }catch(e){ if(typeof console!=="undefined") console.error("impagina",e); }
try{ cw.onafterprint=pulisci; cw.focus(); cw.print(); }
catch(e){ if(typeof notify==="function") notify("Stampa non disponibile: riprova","err"); pulisci(); }
},150);
});
});
f.srcdoc=html;
document.body.appendChild(f);
}

// ── Finestra di scelta ──────────────────────────────────────────────────────
function chiudi(){ var o=document.getElementById("stc-ov"); if(o) o.remove(); }
function apri(){
chiudi();
var o=document.createElement("div");
o.id="stc-ov";
o.style.cssText="position:fixed;inset:0;z-index:9999;background:rgba(9,16,24,.6);display:flex;align-items:center;justify-content:center;padding:20px";
o.innerHTML=""
+"<div role='dialog' aria-modal='true' aria-label='Stampa carta vini' style=\"width:100%;max-width:400px;background:"+CREMA+";color:"+BLU+";border-radius:16px;padding:24px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif\">"
+"<div style='font-size:18px;font-weight:700;text-transform:uppercase;letter-spacing:.02em'>Stampa carta vini</div>"
+"<p style='font-size:13px;color:"+BLU2+";margin:6px 0 18px'>Si apre la finestra di stampa: scegli <b>Salva come PDF</b> come destinazione.</p>"
+["tutto|Carta completa con i calici","calici|Solo al calice","bottiglie|Solo bottiglie","breve|Carta breve","brevecal|Carta breve con i calici"].map(function(s,i){
var p=s.split("|");
return "<label style='display:flex;align-items:center;gap:10px;padding:9px 0;font-size:14px;cursor:pointer;border-top:1px solid rgba(28,38,154,.16)'>"
+"<input type='radio' name='stc-m' value='"+p[0]+"'"+(i===0?" checked":"")+" style='accent-color:"+BLU+"'>"+p[1]+"</label>";
}).join("")
+"<label style='display:flex;align-items:center;gap:10px;padding:9px 0;font-size:14px;cursor:pointer;border-top:1px solid rgba(28,38,154,.16);border-bottom:1px solid rgba(28,38,154,.16)'>"
+"<input type='checkbox' id='stc-crema' checked style='accent-color:"+BLU+"'>Sfondo crema (come il sito)</label>"
+"<label style='display:flex;align-items:center;gap:10px;padding:9px 0;font-size:14px;cursor:pointer;border-bottom:1px solid rgba(28,38,154,.16)'>"
+"<input type='checkbox' id='stc-zero' style='accent-color:"+BLU+"'>Anteprima: includi i vini a giacenza zero</label>"
+"<div style='display:flex;gap:10px;margin-top:20px'>"
+"<button type='button' id='stc-go' style='flex:1;height:44px;border-radius:20px;border:1px solid "+BLU+";background:"+BLU+";color:"+CREMA+";font:inherit;font-size:13.5px;text-transform:uppercase;cursor:pointer'>Crea PDF</button>"
+"<button type='button' id='stc-x' style='height:44px;padding:0 18px;border-radius:20px;border:1px solid "+BLU+";background:transparent;color:"+BLU+";font:inherit;font-size:13.5px;text-transform:uppercase;cursor:pointer'>Annulla</button>"
+"</div></div>";
o.addEventListener("click",function(e){ if(e.target===o) chiudi(); });
document.body.appendChild(o);
document.getElementById("stc-x").onclick=chiudi;
document.getElementById("stc-go").onclick=function(){
var m=(o.querySelector("input[name=stc-m]:checked")||{}).value||"tutto";
var breve=(m==="breve"||m==="brevecal");
var reg=breve?regoleBreve():Promise.resolve(null);
reg.then(function(regole){
var html=costruisci({calici:m!=="bottiglie"&&m!=="breve",bottiglie:m!=="calici",breve:breve,regole:regole,crema:document.getElementById("stc-crema").checked,anteprima:document.getElementById("stc-zero").checked});
if(!html){
if(typeof notify==="function") notify("Nessun vino da stampare: servono vini con giacenza e prezzo","err");
else alert("Nessun vino da stampare.");
return;
}
chiudi();
stampa(html);
});
};
}

window.apriStampaCarta=apri;
window._cartaStampaHtml=costruisci; // anteprima/debug da console
window._cartaImpagina=impagina;
})();

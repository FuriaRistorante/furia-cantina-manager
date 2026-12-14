// ─── STAMPA CARTA VINI (PDF) ──────────────────────────────────────────────────
// Genera dalla cantina la carta vini stampabile. Stile predefinito = carta online
// di Furia: fondo crema #E9EAE4, tutto in blu #1C269A, Helvetica, titoli in
// maiuscolo, nessun filo divisorio. Si salva in PDF dalla finestra di stampa.
// Ordine predefinito delle sezioni come la carta online:
//   copertina → indice → al calice → bolle → bianchi → macerati → rosati → rossi →
//   dolci → passiti → liquorosi → altri formati (grandi formati, litro, mezze)
// e dentro ogni tipologia: paese → regione (da nord a sud / ordine classico
// francese) → produttore A-Z (senza "Domaine", "Château"…) → vino → annata.
//
// PERSONALIZZAZIONE (14/12/2026): dalla finestra "Stampa carta" si scelgono
// ordine e nomi delle sezioni, ordine di nazioni / regioni / formati (anche
// nascondendole), ordine di produttori e vini, caratteri, colori, grandezza del
// testo, interlinea, spaziature, formato pagina e margini, elementi da mostrare.
// Anteprima dal vivo a destra. Le scelte si salvano da sole nel database
// (tabella cm_settings, riga "<utente>:stampa_carta"), uguali su tutti i
// computer; copia locale nel browser per l'apertura immediata e l'offline.
// (Prima: salvate solo su questo browser
// (localStorage, chiave <prefisso>stampa_carta_opt); "Stile Furia" ripristina.
// Usa i vini già caricati in memoria dal Cantina Manager (variabile wines)
// con le stesse regole della carta pubblica: solo vini con giacenza > 0.
(function(){
"use strict";

var BLU="#1C269A", BLU3="#6C72BD", CREMA="#E9EAE4";

// ── Tipologie ────────────────────────────────────────────────────────────────
var BOLLE=["Champagne","Champagne Rosè","Champagne Rosé","Metodo Classico","Metodo Classico Rosato",
"Rifermentato","Rifermentato Rosso","Rifermentato Rosato","Col Fondo","Colfondo","Ancestrale",
"Metodo Charmat","Charmat","Sidro","Sidro di Pera","Petillant","Pétillant","Spumante","Bolle"];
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
var FORMATI=[
{k:"grandi",l:"Grandi formati",t:function(f){return f>=1.5;}},
{k:"litro",l:"Litro",t:function(f){return f>0.75&&f<1.5;}},
{k:"mezze",l:"Mezze bottiglie",t:function(f){return f<0.75;}}
];
var FMT_NOMI={0.1875:"Piccola",0.25:"Quarto",0.375:"Mezza",0.5:"0,50 L",1:"Litro",1.5:"Magnum",
2:"Jéroboam",2.25:"Marie-Jeanne",3:"Doppia Magnum",4.5:"Réhoboam",5:"5 L",6:"Mathusalem",
9:"Salmanazar",12:"Balthazar",15:"Nabuchodonosor"};
var SEZ_DEF=["calice"].concat(TIPI).concat(["formati"]);
var SEZ_L=(function(){ var o={calice:"Al calice",formati:"Altri formati"}; TIPI.forEach(function(t){ o[t]=TIPI_L[t]; }); return o; })();

// ── Geografia: ordine classico ──────────────────────────────────────────────
var PAESI=["Italia","Francia","Germania","Austria","Svizzera","Slovenia","Spagna","Portogallo","Grecia"];
function norm(s){ return String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z]+/g," ").trim(); }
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
// Ordini personalizzati: chi è nella lista scelta va nella sua posizione, il
// resto dopo, nell'ordine classico (così un vino di una regione nuova non sparisce).
function idxNorm(list,v){
if(!list||!list.length) return -1;
var i=list.indexOf(v); if(i>-1) return i;
var n=norm(v); for(var j=0;j<list.length;j++){ if(norm(list[j])===n) return j; }
return -1;
}
function regRankO(o,paese,reg){
var c=o.regOrdine&&o.regOrdine[paese];
if(c&&c.length){ var i=idxNorm(c,reg); return i>-1?i:c.length+regRank(paese,reg); }
return regRank(paese,reg);
}
function paeseRankO(o,p){
var c=o.paesiOrdine;
if(c&&c.length){ var i=idxNorm(c,p||""); return i>-1?i:c.length+paeseRank(p); }
return paeseRank(p);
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
function cmpGeo(o){
return function(a,b){
var d=paeseRankO(o,a.paese)-paeseRankO(o,b.paese); if(d) return d;
d=cmpTxt(a.paese,b.paese); if(d) return d;
d=regRankO(o,a.paese,a.regione)-regRankO(o,b.paese,b.regione); if(d) return d;
return cmpTxt(a.regione,b.regione);
};
}
function cmpVinoBase(a,b){
var d=cmpTxt(a.nome,b.nome); if(d) return d;
d=annNum(a.annata)-annNum(b.annata); if(d) return d;
return (a.formato||0)-(b.formato||0);
}
// Produttori e vini dentro un gruppo geografico, secondo le scelte
function ordinaVini(o,list){
var gruppi={}, chiavi=[];
list.forEach(function(w){ var k=norm(w.produttore); if(!gruppi[k]){ gruppi[k]=[]; chiavi.push(k); } gruppi[k].push(w); });
var dp=o.dentroProduttore;
var cmpW=function(a,b){
var d=0;
if(dp==="prezzo") d=(a.bt||a.cal)-(b.bt||b.cal);
else if(dp==="prezzoDesc") d=(b.bt||b.cal)-(a.bt||a.cal);
else if(dp==="annata") d=annNum(a.annata)-annNum(b.annata);
else if(dp==="annataDesc") d=annNum(b.annata)-annNum(a.annata);
return d||cmpVinoBase(a,b);
};
function prezzi(G){ return G.map(function(w){ return w.bt||w.cal||0; }); }
chiavi.sort(function(x,y){
var A=gruppi[x], B=gruppi[y], d=0;
if(o.ordProduttori==="prezzo") d=Math.min.apply(null,prezzi(A))-Math.min.apply(null,prezzi(B));
else if(o.ordProduttori==="prezzoDesc") d=Math.max.apply(null,prezzi(B))-Math.max.apply(null,prezzi(A));
if(d) return d;
d=cmpTxt(prodKey(A[0].produttore),prodKey(B[0].produttore))||cmpTxt(A[0].produttore,B[0].produttore);
return o.ordProduttori==="za"?-d:d;
});
var out=[];
chiavi.forEach(function(k){ out=out.concat(gruppi[k].sort(cmpW)); });
return out;
}

// ── Opzioni di stile ─────────────────────────────────────────────────────────
var FONTS={
helvetica:{l:"Helvetica (come il sito)",css:"Helvetica,'Helvetica Neue',Arial,sans-serif"},
inter:{l:"Inter",css:"'Inter',Helvetica,Arial,sans-serif",g:"Inter"},
dmsans:{l:"DM Sans",css:"'DM Sans',Helvetica,Arial,sans-serif",g:"DM Sans"},
jost:{l:"Jost (stile Futura)",css:"'Jost',Futura,Helvetica,sans-serif",g:"Jost"},
josefin:{l:"Josefin Sans",css:"'Josefin Sans',Helvetica,sans-serif",g:"Josefin Sans"},
montserrat:{l:"Montserrat",css:"'Montserrat',Helvetica,sans-serif",g:"Montserrat"},
garamond:{l:"EB Garamond",css:"'EB Garamond',Garamond,Georgia,serif",g:"EB Garamond"},
cormorant:{l:"Cormorant Garamond",css:"'Cormorant Garamond',Garamond,Georgia,serif",g:"Cormorant Garamond"},
playfair:{l:"Playfair Display",css:"'Playfair Display',Georgia,serif",g:"Playfair Display"},
baskerville:{l:"Libre Baskerville",css:"'Libre Baskerville',Baskerville,Georgia,serif",g:"Libre Baskerville"},
bodoni:{l:"Bodoni Moda",css:"'Bodoni Moda',Didot,Georgia,serif",g:"Bodoni Moda"},
lora:{l:"Lora",css:"'Lora',Georgia,serif",g:"Lora"},
georgia:{l:"Georgia",css:"Georgia,'Times New Roman',serif"},
plexmono:{l:"IBM Plex Mono",css:"'IBM Plex Mono',Menlo,monospace",g:"IBM Plex Mono"}
};
var PALETTE=[
{l:"Furia crema",bg:CREMA,testo:BLU,tit:BLU,sec:BLU3,prezzo:BLU},
{l:"Furia bianco",bg:"#FFFFFF",testo:BLU,tit:BLU,sec:BLU3,prezzo:BLU},
{l:"Nero classico",bg:"#FFFFFF",testo:"#1A1A1A",tit:"#000000",sec:"#6B6B6B",prezzo:"#1A1A1A"},
{l:"Avorio e bordeaux",bg:"#F6F1E7",testo:"#3B2A26",tit:"#6E1423",sec:"#8C7B72",prezzo:"#6E1423"},
{l:"Verde bosco",bg:"#F3F1EA",testo:"#22332B",tit:"#1F4D3A",sec:"#7A8A80",prezzo:"#1F4D3A"},
{l:"Notte",bg:"#141B4D",testo:"#E9EAE4",tit:"#FFFFFF",sec:"#A9AEDC",prezzo:"#E9EAE4"}
];
var PAGINE={A4:{w:210,h:297,l:"A4 (210×297 mm)"},A5:{w:148,h:210,l:"A5 (148×210 mm)"},Letter:{w:216,h:279,l:"Letter USA"}};
// Elementi di testo formattabili come in un editor (carattere, dimensione in
// punti, grassetto, corsivo, sottolineato, maiuscolo, colore, allineamento).
// col "" = colore del tema; al "" = allineamento generale dei titoli.
var LIVELLI=[
["sez","Titoli delle sezioni"],
["naz","Nazioni"],
["reg","Regioni"],
["prod","Produttori"],
["vino","Nomi dei vini"],
["det","Vitigni e zone"],
["prezzo","Prezzi"],
["tip","Tipologie (in Al calice e Altri formati)"],
["fmtt","Formati (Grandi formati, Mezze…)"],
["slogan","Copertina: frase"],
["sub","Copertina: sottotitolo"],
["indice","Indice"]
];
function lvx(pt,b,u){ return {font:"helvetica",pt:pt,b:!!b,i:false,s:false,u:!!u,col:"",al:""}; }
function LIV_DEF(){ return {
sez:lvx(19,1,1), naz:lvx(12.5,1,1), reg:lvx(11.5,1,1), prod:lvx(9.6,1,1), vino:lvx(10.5,0,0),
det:lvx(8.7,0,0), prezzo:lvx(10.5,0,0), tip:lvx(12.5,1,1), fmtt:lvx(12.5,1,1),
slogan:lvx(10,0,1), sub:lvx(11,0,1), indice:lvx(11,0,1) }; }
var LIV_BASE={sez:19,naz:12.5,reg:11.5,prod:9.6,vino:10.5,det:8.7,prezzo:10.5,tip:12.5,fmtt:12.5,slogan:10,sub:11,indice:11};
// elementi che sono titoli: hanno l'allineamento
var LIV_TIT={sez:1,naz:1,reg:1,tip:1,fmtt:1};
// colore di default (dal tema) di ogni elemento
var LIV_COL={sez:"tit",naz:"tit",reg:"tit",tip:"tit",fmtt:"tit",slogan:"tit",sub:"tit",prod:"testo",vino:"testo",indice:"testo",det:"sec",prezzo:"prezzo"};
function DEF(){
return {
sezOrdine:SEZ_DEF.slice(), sezOff:[], sezNomi:{},
formatiOrdine:FORMATI.map(function(F){ return F.k; }), formatiOff:[], formatiNomi:{},
paesiOrdine:[], paesiOff:[], paesiNomi:{}, regOrdine:{}, regOff:{}, regNomi:{},
raggruppa:"regione", ordProduttori:"az", dentroProduttore:"nome",
fontTitoli:"helvetica", fontTesto:"helvetica", scala:100, interlinea:1.4, spazi:100,
maiuscTitoli:true, maiuscRegioni:true, maiuscProduttori:true, allineaTitoli:"sinistra", liv:LIV_DEF(),
bg:CREMA, testo:BLU, tit:BLU, sec:BLU3, prezzo:BLU,
pagina:"A4", margineL:20, margineV:17,
mostraVitigno:true, mostraZona:true, mostraAnnata:true, mostraFormato:true,
valuta:"pre", decimali:"auto", puntini:false, filetti:false,
copertina:true, logo:true, indice:true, noteLegali:true, numeriPagina:true, testatina:true, nuovaPagina:false,
slogan:"Ristorante senza sella", sottotitolo:""
};
}
function lsk(){ try{ return (typeof _lsKey==="function")?_lsKey("stampa_carta_opt"):"stampa_carta_opt"; }catch(e){ return "stampa_carta_opt"; } }
function mergeOrdine(lista,base){
var out=(Array.isArray(lista)?lista:[]).filter(function(x){ return base.indexOf(x)>-1; });
base.forEach(function(x){ if(out.indexOf(x)<0) out.push(x); });
return out;
}
function completa(src){
var d=DEF();
if(!src||typeof src!=="object") return d;
Object.keys(d).forEach(function(k){
var v=src[k]; if(v===undefined||v===null) return;
if(Array.isArray(d[k])){ if(Array.isArray(v)) d[k]=v.slice(); }
else if(typeof d[k]==="object"){ if(typeof v==="object"&&!Array.isArray(v)) d[k]=JSON.parse(JSON.stringify(v)); }
else if(typeof v===typeof d[k]) d[k]=v;
});
d.sezOrdine=mergeOrdine(d.sezOrdine,SEZ_DEF);
d.formatiOrdine=mergeOrdine(d.formatiOrdine,FORMATI.map(function(F){ return F.k; }));
if(!FONTS[d.fontTitoli]) d.fontTitoli="helvetica";
// livelli: completa quelli mancanti; converte il formato precedente (s = %,
// f = titoli/testo) e le vecchie spunte "maiuscolo"
var L=LIV_DEF(), sl=(src.liv&&typeof src.liv==="object")?src.liv:null, sc0=(parseFloat(src.scala)||100)/100;
Object.keys(L).forEach(function(k){
var x=sl&&sl[k], y=L[k];
if(!x||typeof x!=="object"){
if(!sl){ if(k==="sez"||k==="naz"||k==="tip"||k==="fmtt"||k==="slogan"||k==="sub"||k==="indice") y.u=d.maiuscTitoli!==false; if(k==="reg") y.u=d.maiuscRegioni!==false; if(k==="prod") y.u=d.maiuscProduttori!==false; }
y.font=(LIV_TIT[k]||k==="slogan"||k==="sub"||k==="indice")?d.fontTitoli:d.fontTesto; if(!FONTS[y.font]) y.font="helvetica";
y.pt=Math.round(y.pt*sc0*10)/10; return; }
if(typeof x.pt!=="number"&&typeof x.s==="number"){ y.pt=Math.round(LIV_BASE[k]*x.s/100*sc0*10)/10; y.font=x.f==="t"?d.fontTitoli:d.fontTesto; y.b=!!x.b; y.u=!!x.u; y.i=!!x.i; return; }
Object.keys(y).forEach(function(q){ if(typeof x[q]===typeof y[q]) y[q]=x[q]; });
if(!FONTS[y.font]) y.font="helvetica";
});
d.scala=100;
d.liv=L;
if(!FONTS[d.fontTesto]) d.fontTesto="helvetica";
if(!PAGINE[d.pagina]) d.pagina="A4";
return d;
}
function caricaOpt(){ try{ return completa(JSON.parse(localStorage.getItem(lsk())||"null")); }catch(e){ return DEF(); } }
function salvaOpt(o){ try{ localStorage.setItem(lsk(),JSON.stringify(o)); }catch(e){} }
// ── Salvataggio condiviso nel database ──
function dbKey(){ var u="furia"; try{ if(typeof _effectiveDbUser==="function") u=_effectiveDbUser()||u; }catch(e){} return u+":stampa_carta"; }
function dbOk(){ return typeof _sb!=="undefined"&&!!_sb; }
function statoSync(t,err){ var e=document.getElementById("stc-sync"); if(e){ e.textContent=t; e.style.color=err?"#C0392B":""; } }
function leggiDb(){
if(!dbOk()) return Promise.resolve(undefined);
return _sb.from("cm_settings").select("data").eq("user_id",dbKey()).then(function(r){
if(r.error) throw r.error;
var d=r.data&&r.data[0]&&r.data[0].data; return (d&&d.stampaCarta)||null;
});
}
var tDb=null, dbSeq=0;
function scriviDb(subito){
if(!dbOk()){ statoSync("Salvato solo su questo browser (database non raggiungibile)",true); return; }
clearTimeout(tDb); statoSync("Salvataggio…");
tDb=setTimeout(function(){
var n=++dbSeq, dati=JSON.parse(JSON.stringify(ST));
_sb.from("cm_settings").upsert({user_id:dbKey(),data:{stampaCarta:dati,ts:Date.now()}},{onConflict:"user_id"}).then(function(r){
if(n!==dbSeq) return;
if(r.error){ console.warn("[stampa carta] salvataggio:",r.error.message); statoSync("Non salvato nel database: riprova",true); }
else statoSync("Salvato per tutti i computer ✓");
},function(e){ if(n===dbSeq){ console.warn("[stampa carta] salvataggio:",e); statoSync("Non salvato nel database: riprova",true); } });
},subito?0:700);
}

// ── Utilità ──────────────────────────────────────────────────────────────────
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function num(v){
if(v==null||v==="") return 0;
if(typeof v==="number") return v;
var s=String(v).replace(/[^0-9.,]/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".");
return parseFloat(s)||0;
}
function eurO(o,v){
var s;
if(o.decimali==="intero") s=String(Math.round(v));
else if(o.decimali==="sempre") s=(Math.round(v*100)/100).toFixed(2).replace(".",",");
else s=(Math.round(v*100)/100).toFixed(2).replace(/\.00$/,"").replace(/(\.\d)0$/,"$1").replace(".",",");
return o.valuta==="post"?s+" €":o.valuta==="nessuna"?s:"€ "+s;
}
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
function nomePaese(o,p){ var n=o.paesiNomi&&String(o.paesiNomi[p||""]||"").trim(); return n||p; }
function nomeReg(o,p,r){ var m=o.regNomi&&o.regNomi[p||""]; if(m&&r){ var n=String(m[r]||"").trim(); if(!n){ var k=norm(r); for(var x in m){ if(norm(x)===k&&String(m[x]||"").trim()){ n=String(m[x]).trim(); break; } } } if(n) return n; } return r; }
function sezNome(o,k){ var n=o.sezNomi&&String(o.sezNomi[k]||"").trim(); return n||SEZ_L[k]||k; }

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
function visibile(o,w){
if(o.paesiOff.indexOf(w.paese||"")>-1) return false;
var ro=o.regOff[w.paese||""];
if(ro&&ro.length&&w.regione&&idxNorm(ro,w.regione)>-1) return false;
return true;
}

// ── Render ───────────────────────────────────────────────────────────────────
// La carta esce come "flusso" di blocchi (titolo sezione, nazione, regione,
// produttore, riga al calice, note legali). impagina() li dispone poi su pagine
// vere, misurando ogni blocco: così si sanno i numeri di pagina (indice e
// piede), i titoli non restano soli in fondo al foglio e una tipologia nuova
// apre una pagina solo se in quella corrente non c'è spazio sufficiente.
// Spazi verticali in mm, applicati dall'impaginatore (mai a inizio pagina).
var GAP={sez:10,l1:5.5,l1dopo:3,l2:4,l2dopo:3,prod:2.6,riga:0,legal:8};
function blocco(k,html,gap,extra){ return "<div class='b b-"+k+"' data-k='"+k+"' data-gap='"+gap+"'"+(extra||"")+">"+html+"</div>"; }

// geo: 0 = solo zona, 1 = zona · regione, 2 = zona · regione · nazione (se non Italia)
function metaRiga(o,w,geo){
var m=[];
if(o.mostraVitigno&&w.vitigno) m.push(esc(w.vitigno));
if(o.mostraZona){
var g=[w.zona];
if(geo>=1) g.push(nomeReg(o,w.paese,w.regione));
if(geo>=2&&w.paese&&w.paese!=="Italia") g.push(nomePaese(o,w.paese));
g=g.filter(Boolean).join(" · ");
if(g) m.push(esc(g));
}
return m.length?"<div class='meta'>"+m.join("<span class='sep'> · </span>")+"</div>":"";
}
function nomeRiga(o,w,fmt){
return "<div class='nome'>"+esc(w.nome||"—")
+(o.mostraAnnata&&w.annata?" <span class='ann'>"+esc(w.annata)+"</span>":"")
+(o.mostraFormato&&fmt&&w.formato!==0.75?" <span class='fmt'>"+esc(FMT_NOMI[w.formato]||String(w.formato).replace(".",",")+" L")+"</span>":"")
+"</div>";
}
function rigaBottiglia(o,w,geo){
return "<div class='ref'><div class='ref-main'>"+nomeRiga(o,w,true)+metaRiga(o,w,geo)+"</div>"
+(o.puntini?"<div class='lead'></div>":"")
+"<div class='prezzo'>"+(w.bt?eurO(o,w.bt):"<span class='na'>su richiesta</span>")+"</div></div>";
}
function rigaCalice(o,w){
var p="";
if(w.sfuso&&w.quart) p+="<span>"+eurO(o,w.quart)+" <i>quartino</i></span>";
if(w.cal) p+="<span>"+eurO(o,w.cal)+(w.sfuso&&w.quart?" <i>calice</i>":"")+"</span>";
return "<div class='ref'><div class='ref-main'>"
+"<div class='prod-n'>"+esc(w.produttore||"")+"</div>"
+nomeRiga(o,w,false)+metaRiga(o,w,2)+"</div>"
+(o.puntini?"<div class='lead'></div>":"")
+"<div class='prezzo'>"+p+"</div></div>";
}
function blocchiProduttore(o,list,geo,gap){
var h="";
runs(list,function(w){ return norm(w.produttore); }).forEach(function(G){
var z0=G.items[0].zona, shared=geo===0&&o.mostraZona&&z0&&G.items.every(function(w){ return w.zona===z0; });
var testa="<div class='prod-h'><span class='prod-n'>"+esc(G.items[0].produttore||"Produttore n.d.")+"</span>"
+(shared?"<span class='prod-z'>"+esc(z0)+"</span>":"")+"</div>";
var righe=G.items.map(function(w){ return rigaBottiglia(o,shared?Object.assign({},w,{zona:""}):w,geo); }).join("");
h+=blocco("prod",testa+righe,gap.prod);
});
return h;
}
function sezioneGeo(o,list,gap){
if(o.raggruppa==="nessuno") return blocchiProduttore(o,ordinaVini(o,list),2,gap);
var h="";
runs(list.slice().sort(cmpGeo(o)),function(w){ return w.paese||""; }).forEach(function(P){
h+=blocco("l1","<h3 class='l1'>"+esc(nomePaese(o,P.k)||"Altre provenienze")+"</h3>",gap.l1);
if(o.raggruppa==="paese"){ h+=blocchiProduttore(o,ordinaVini(o,P.items),1,gap); return; }
var regs=runs(P.items,function(w){ return w.regione||""; });
var named=regs.some(function(R){ return R.k; });
regs.forEach(function(R){
if(R.k||named) h+=blocco("l2","<h4 class='l2'>"+esc(nomeReg(o,P.k,R.k)||"Altre zone")+"</h4>",gap.l2);
h+=blocchiProduttore(o,ordinaVini(o,R.items),0,gap);
});
});
return h;
}

// Carta breve come sulla carta online: scelte a mano + regole (Impostazioni);
// se non c'è nessuna delle due, bottiglie fino a 45 euro.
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
opt=opt||{};
var o=completa(opt.stile||caricaOpt());
// compatibilità: il vecchio parametro crema:false vuol dire fondo bianco
if(opt.crema===false&&!opt.stile) o.bg="#FFFFFF";
var PG=PAGINE[o.pagina]||PAGINE.A4;
var gap={}; Object.keys(GAP).forEach(function(k){ gap[k]=Math.round(GAP[k]*o.spazi)/100; });

var all=raccogli(!!opt.anteprima).filter(function(w){ return visibile(o,w); });
var calici=all.filter(function(w){ return w.cal>0||(w.sfuso&&w.quart>0); });
// Bottiglie senza prezzo in carta restano fuori (niente "su richiesta"), come sul sito
var bott=all.filter(function(w){ return !w.sfuso&&w.bt>0; });
if(opt.breve) bott=bott.filter(cartaBreve(all,opt.regole));
var nome=(typeof CONFIG!=="undefined"&&CONFIG&&CONFIG.nomeLocale)||"Furia";
var tipiOrd=o.sezOrdine.filter(function(k){ return TIPI.indexOf(k)>-1; });

var sez=[];
o.sezOrdine.forEach(function(k){
if(o.sezOff.indexOf(k)>-1) return;
if(k==="calice"){
// Al calice: lista per tipologia, nell'ordine scelto per le sezioni
if(!opt.calici||!calici.length) return;
var hc="", primo=true;
tipiOrd.forEach(function(t){
var l=calici.filter(function(w){ return w.tipo===t; });
if(!l.length) return;
l=o.raggruppa==="nessuno"?ordinaVini(o,l):runs(l.sort(cmpGeo(o)),function(w){ return (w.paese||"")+"|"+(w.regione||""); }).reduce(function(a,R){ return a.concat(ordinaVini(o,R.items)); },[]);
hc+=blocco("l1","<h3 class='tip'>"+esc(sezNome(o,t))+"</h3>",primo?gap.l1dopo:gap.l1);
primo=false;
l.forEach(function(w){ hc+=blocco("riga",rigaCalice(o,w),gap.riga); });
});
if(hc) sez.push({t:sezNome(o,"calice"),h:hc});
return;
}
if(!opt.bottiglie) return;
if(k==="formati"){
// Altri formati: formato → tipologia → ordine scelto
var ha="";
o.formatiOrdine.forEach(function(fk){
if(o.formatiOff.indexOf(fk)>-1) return;
var F=FORMATI.filter(function(x){ return x.k===fk; })[0]; if(!F) return;
var l=bott.filter(function(w){ return w.formato!==0.75&&F.t(w.formato); });
if(!l.length) return;
ha+=blocco("l1","<h3 class='fmtt'>"+esc(String(o.formatiNomi[fk]||"").trim()||F.l)+"</h3>",gap.l1);
tipiOrd.forEach(function(t){
if(o.sezOff.indexOf(t)>-1) return;
var lt=l.filter(function(w){ return w.tipo===t; });
if(!lt.length) return;
lt=o.raggruppa==="nessuno"?ordinaVini(o,lt):runs(lt.sort(cmpGeo(o)),function(w){ return (w.paese||"")+"|"+(w.regione||""); }).reduce(function(a,R){ return a.concat(ordinaVini(o,R.items)); },[]);
ha+=blocco("l2","<h4 class='tip'>"+esc(sezNome(o,t))+"</h4>",gap.l2)+blocchiProduttore(o,lt,2,gap);
});
});
if(ha) sez.push({t:sezNome(o,"formati"),h:ha});
return;
}
// Bottiglie 0,75 di una tipologia → nazione → regione → produttore
var lb=bott.filter(function(w){ return w.tipo===k&&w.formato===0.75; });
if(lb.length) sez.push({t:sezNome(o,k),h:sezioneGeo(o,lb,gap)});
});
if(!sez.length) return null;

// Copertina: il titolo dice cosa c'è dentro
var sotto=String(o.sottotitolo||"").trim()||(opt.breve?"Carta breve":(opt.bottiglie?"Carta dei vini":"Al calice"));
var pagine="";
if(o.copertina){
pagine+="<section class='pg pg-cover'>"
+"<p class='slogan'>"+esc(o.slogan||"")+"</p>"
+"<div class='cover-c'>"+(o.logo?"<div class='logo' role='img' aria-label='"+esc(nome)+"'></div>":"<p class='nome-loc'>"+esc(nome)+"</p>")
+"<p class='sub'>"+esc(sotto)+"</p></div>"
+"<div class='cover-b'>"+(o.logo?"<span class='alga'></span>":"")+"</div>"
+"</section>";
}
var legal=o.noteLegali?("<p>Prezzi in euro, IVA inclusa. Tutti i vini contengono solfiti; alcuni possono essere chiarificati con derivati di uova o latte. Per informazioni sugli allergeni rivolgiti al personale.</p>"
+"<p>Vietata la somministrazione di bevande alcoliche ai minori di 18 anni.</p>"
+"<p>Furia S.r.l. · Via Giovanni da Udine 45, 20156 Milano · P.IVA 14314930968</p>"):"";
// Indice solo sulla carta completa (con o senza calici): la carta breve e i
// soli calici si leggono senza. Le note legali stanno in fondo all'indice;
// senza indice chiudono la carta.
var conIndice=o.indice&&!opt.breve&&sez.length>1;
if(conIndice){
pagine+="<section class='pg pg-indice'><div class='pg-c'><h2 class='titolo'>Indice</h2><ol>"
+sez.map(function(s,i){ return "<li><span>"+esc(s.t)+"</span><b data-pag='"+i+"'></b></li>"; }).join("")
+"</ol>"+(legal?"<div class='b b-legal'>"+legal+"</div>":"")+"</div></section>";
}
var flusso="";
sez.forEach(function(s,i){
flusso+=blocco("sez","<h2 class='titolo'>"+esc(s.t)+"</h2>",gap.sez," data-sez='"+i+"' data-lbl='"+esc(s.t)+"'")+s.h;
});
// La carta breve chiude rimandando al sommelier per la carta completa
var invito=opt.breve?"<p class='invito'>Questa è una selezione della nostra cantina: per la carta completa chiedete al nostro sommelier.</p>":"";
if(!conIndice&&(invito||legal)) flusso+=blocco("legal",invito+legal,gap.legal);

// ── Stile ──
var LV=o.liv, fT=FONTS[LV.vino.font]||FONTS.helvetica, fH=FONTS[LV.sez.font]||FONTS.helvetica;
var gfam=Object.keys(LV).map(function(k){ return FONTS[LV[k].font]; }).filter(function(f,i,a){ return f&&f.g&&a.indexOf(f)===i; });
var link=gfam.length?"<link rel='preconnect' href='https://fonts.googleapis.com'><link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>"
+"<link rel='stylesheet' href='https://fonts.googleapis.com/css2?"+gfam.map(function(f){ return "family="+encodeURIComponent(f.g).replace(/%20/g,"+")+":ital,wght@0,400;0,700;1,400"; }).join("&")+"&display=block'>":"";
var sc=o.scala/100;
function pt(x){ return (x*sc).toFixed(2)+"pt"; }
var ML=o.margineL, MV=o.margineV, W=PG.w, H=PG.h;
var up=LV.sez.u?"uppercase":"none";
var AL={sinistra:"left",centro:"center",destra:"right"};
var al=AL[o.allineaTitoli]||"left";
function lv(k,colDef){ var x=LV[k]; return "font-size:"+x.pt+"pt;font-weight:"+(x.b?700:400)+";text-transform:"+(x.u?"uppercase":"none")+";font-style:"+(x.i?"italic":"normal")
+";text-decoration:"+(x.s?"underline":"none")+";text-underline-offset:.15em;letter-spacing:"+(x.u?".03em":"normal")+";font-family:"+(FONTS[x.font]||FONTS.helvetica).css
+(colDef?";color:"+(x.col||colDef):"")+(LIV_TIT[k]?";text-align:"+(AL[x.al]||al):""); }
var logoW=Math.round(W*0.457*10)/10;
var css=""
+"@page{size:"+W+"mm "+H+"mm;margin:0}"
+":root{--bg:"+o.bg+";--tx:"+o.testo+";--ti:"+o.tit+";--se:"+o.sec+";--pr:"+o.prezzo+"}"
+"*{box-sizing:border-box;margin:0;padding:0}"
+"html,body{background:var(--bg);color:var(--tx);-webkit-print-color-adjust:exact;print-color-adjust:exact}"
+"body{font-family:"+fT.css+";font-size:"+pt(9.6)+";line-height:"+o.interlinea+";-webkit-font-smoothing:antialiased;font-kerning:normal}"
+".nome-loc,.pg-testa{font-family:"+fH.css+"}"
+".alga{display:block;background:var(--ti);-webkit-mask:url('"+abs("alga.svg")+"') center/contain no-repeat;mask:url('"+abs("alga.svg")+"') center/contain no-repeat}"
+".logo{width:"+logoW+"mm;height:"+(Math.round(logoW*163/600*10)/10)+"mm;background:var(--ti);-webkit-mask:url('"+abs("logo.svg")+"') center/contain no-repeat;mask:url('"+abs("logo.svg")+"') center/contain no-repeat}"
// Pagine fisse
+".pg{position:relative;width:"+W+"mm;height:"+H+"mm;overflow:hidden;background:var(--bg);break-after:page;page-break-after:always}"
+".pg:last-child{break-after:auto;page-break-after:auto}"
+".pg-c{position:absolute;left:"+ML+"mm;right:"+ML+"mm;top:"+MV+"mm;bottom:"+MV+"mm;display:flex;flex-direction:column}"
+".pg-c>*{flex-shrink:0}"
+".pg-testa{position:absolute;left:"+ML+"mm;right:"+ML+"mm;top:"+(MV/2)+"mm;font-size:"+pt(7.2)+";font-weight:700;letter-spacing:.06em;text-transform:"+up+";color:var(--se);text-align:"+al+"}"
+".pg-num{position:absolute;left:0;right:0;bottom:"+(MV/2)+"mm;text-align:center;font-size:"+pt(7.6)+";color:var(--se);font-variant-numeric:tabular-nums}"
// Flusso da misurare: stessa larghezza della colonna di testo
+"#flusso{position:absolute;left:-10000mm;top:0;width:"+(W-2*ML)+"mm}"
+".b{margin:0}"
// Copertina
+".pg-cover{padding:"+(MV+5)+"mm "+ML+"mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center}"
+".slogan{"+lv("slogan","var(--ti)")+"}"
+".cover-c{display:flex;flex-direction:column;align-items:center}"
+".nome-loc{font-size:"+pt(34)+";font-weight:700;color:var(--ti);text-transform:"+up+";letter-spacing:.04em}"
+".sub{margin-top:10mm;"+lv("sub","var(--ti)")+"}"
+".cover-b{display:flex;flex-direction:column;align-items:center;min-height:12mm}"
+".cover-b .alga{width:16mm;height:12mm}"
// Indice
+".pg-indice .pg-c{top:"+(MV+13)+"mm;left:"+(ML+14)+"mm;right:"+(ML+14)+"mm}"
+".pg-indice ol{list-style:none;margin-top:9mm}"
+".pg-indice li{display:flex;justify-content:space-between;align-items:baseline;padding:2.4mm 0;"+lv("indice","var(--tx)")+"}"
+".pg-indice li b{font-weight:400;text-transform:none;font-variant-numeric:tabular-nums;color:var(--se)}"
// Gerarchia: tipologia → nazione → regione → produttore → vino
+".titolo{"+lv("sez","var(--ti)")+";line-height:1.1}"
+".b-sez .titolo{padding-bottom:1mm}"
+".l1{padding:0 0 1mm;"+lv("naz","var(--ti)")+";line-height:1.15}"
+".l2{"+lv("reg","var(--ti)")+";line-height:1.2}"
+".tip{padding:0 0 1mm;"+lv("tip","var(--ti)")+";line-height:1.15}"
+".fmtt{padding:0 0 1mm;"+lv("fmtt","var(--ti)")+";line-height:1.15}"
+".prod-h{display:flex;gap:3mm;align-items:baseline;flex-wrap:wrap}"
+".prod-n{"+lv("prod","var(--tx)")+";line-height:1.25}"
+".prod-z{font-size:"+(LV.prod.pt*0.94).toFixed(2)+"pt;color:var(--se)}"
+".ref{display:flex;gap:"+(o.puntini?"2mm":"6mm")+";align-items:baseline;padding:1.1mm 0}"
+".b-riga .ref{padding:1.6mm 0}"
+".b-riga .prod-n{font-size:"+(LV.prod.pt*0.9).toFixed(2)+"pt;margin-bottom:.4mm}"
+".ref-main{flex:1;min-width:0}"
+(o.puntini?".ref-main{flex:0 1 auto}.lead{flex:1 1 8mm;min-width:8mm;border-bottom:1px dotted var(--se);transform:translateY(-.25em);align-self:baseline;height:1px}":"")
+".nome{"+lv("vino","var(--tx)")+";line-height:1.3}"
+".ann{font-size:"+(LV.vino.pt*0.86).toFixed(2)+"pt;font-weight:400;font-style:normal;text-transform:none;color:var(--se);white-space:nowrap;font-variant-numeric:tabular-nums}"
+".fmt{margin-left:1mm;font-size:"+pt(7.2)+";font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--ti);white-space:nowrap}"
+".meta{"+lv("det","var(--se)")+";margin-top:.4mm;line-height:1.35}"
+".sep{opacity:.6}"
+".prezzo{flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;"+lv("prezzo","var(--pr)")+";white-space:nowrap;font-variant-numeric:tabular-nums}"
+".prezzo i{font-style:normal;font-size:"+pt(7.8)+";color:var(--se)}"
+".na{font-size:"+pt(8.5)+";color:var(--se)}"
+(o.filetti?".b-prod{border-top:.5pt solid color-mix(in srgb,var(--se) 45%,transparent);padding-top:1.6mm}.pg-c>.b-prod:first-child,.b-l1+.b-prod,.b-l2+.b-prod,.b-sez+.b-prod{border-top:0;padding-top:0}":"")
+".b-legal{margin-top:auto!important;padding-top:6mm;text-align:center;font-size:"+pt(7.4)+";line-height:1.6;color:var(--se)}"
+".b-legal p+p{margin-top:1mm}"
+".b-legal .invito{margin-bottom:7mm;font-size:"+pt(10.5)+";line-height:1.45;color:var(--tx);text-wrap:balance}"
+".b-legal .invito+p{margin-top:0}"
+"@media screen{body{background:#c9cac4;padding:6mm 0}.pg{margin:0 auto 6mm;box-shadow:0 1px 3px rgba(0,0,0,.18)}}";

var attr=" data-carta='1' data-h='"+(H-2*MV-1)+"' data-np='"+(o.nuovaPagina?1:0)+"' data-num='"+(o.numeriPagina?1:0)+"' data-testa='"+(o.testatina?1:0)+"'"
+" data-fam='"+esc(gfam.map(function(f){ return f.g; }).join("|"))+"' data-pgw='"+W+"'";
return "<!DOCTYPE html><html lang='it'><head><meta charset='utf-8'><title>Carta dei vini — "+esc(nome)+"</title>"
+link+"<style>"+css+"</style></head><body"+attr+">"+pagine+"<div id='flusso'>"+flusso+"</div></body></html>";
}

// ── Impaginazione ──────────────────────────────────────────────────────────
// Va chiamata nel documento della carta quando caratteri e immagini sono
// pronti: misura i blocchi alla larghezza della colonna e li distribuisce
// sulle pagine. Idempotente (una seconda chiamata non fa nulla).
function impagina(d){
var flusso=d.getElementById("flusso"); if(!flusso) return 0;
var body=d.body;
var PX=96/25.4, H=(parseFloat(body.getAttribute("data-h"))||262)*PX; // altezza utile della colonna
var npSez=body.getAttribute("data-np")==="1";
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
var pagine=[], cur=null, usato=0, sezAtt=null, inizioSez={};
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
function unitaMinima(o){ // ciò che deve stare sotto un titolo perché non resti solo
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
// (o sempre, se è stato scelto "ogni sezione su pagina nuova")
var soglia=(o.k==="sez")?Math.max(serve,H*0.2):serve;
if(usato>0&&(resta()<soglia||(o.k==="sez"&&npSez))) nuova();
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
// produttore più lungo dello spazio: si spezza tra le righe, il nome si ripete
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
if(body.getAttribute("data-testa")!=="0") pagine.forEach(function(p){
if(p.sez&&!p.apre){ var t=d.createElement("div"); t.className="pg-testa"; t.textContent=p.sez; p.pg.appendChild(t); }
});
if(body.getAttribute("data-num")!=="0") [].slice.call(d.querySelectorAll(".pg")).forEach(function(pg,n){
if(/pg-cover/.test(pg.className)) return; // copertina senza numero
var f=d.createElement("div"); f.className="pg-num"; f.textContent=String(n+1); pg.appendChild(f);
});
[].slice.call(d.querySelectorAll("[data-pag]")).forEach(function(b){ b.textContent=inizioSez[b.getAttribute("data-pag")]||""; });
return fisse+pagine.length;
function pagineFisse(){ return d.querySelectorAll(".pg-cover,.pg-indice").length; }
}

// Attende fogli di stile, caratteri web, logo e cavallino (mai più di ~6 s)
function pronto(d){
function tempo(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }
var att=[].slice.call(d.querySelectorAll("link[rel=stylesheet]")).map(function(l){
return new Promise(function(r){ if(l.sheet) r(); else { l.addEventListener("load",r); l.addEventListener("error",r); } });
});
["logo.svg","alga.svg"].forEach(function(src){ att.push(new Promise(function(r){ var im=new Image(); im.onload=im.onerror=r; im.src=abs(src); })); });
return Promise.race([Promise.all(att),tempo(5000)]).then(function(){
if(!d.fonts) return null;
var fam=(d.body.getAttribute("data-fam")||"").split("|").filter(Boolean);
var carichi=[];
fam.forEach(function(f){ ["400","700","italic 400"].forEach(function(p){ carichi.push(d.fonts.load(p+" 12px '"+f+"'").catch(function(){})); }); });
return Promise.race([Promise.all(carichi).then(function(){ return d.fonts.ready; }),tempo(3500)]);
});
}

// ── Stampa ──────────────────────────────────────────────────────────────────
// Cornice di stampa propria: il srcdoc si imposta PRIMA di inserirla e la stampa
// parte solo quando dentro c'è davvero la carta (non la pagina vuota iniziale)
// e logo, cavallino e caratteri sono caricati.
function stampa(html){
var old=document.getElementById("stc-frame"); if(old) old.remove();
var f=document.createElement("iframe");
f.id="stc-frame"; f.setAttribute("aria-hidden","true"); f.tabIndex=-1;
f.style.cssText="position:fixed;left:-10000px;top:0;width:300mm;height:300mm;border:0";
var avviata=false;
function pulisci(){ setTimeout(function(){ try{ f.remove(); }catch(e){} },1000); }
f.addEventListener("load",function(){
var d=f.contentDocument, cw=f.contentWindow;
if(avviata||!d||!d.body||!d.body.getAttribute("data-carta")) return; // caricamento vuoto: si aspetta la carta
avviata=true;
pronto(d).then(function(){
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

// ── Finestra di scelta e personalizzazione ──────────────────────────────────
var ST=null, UI={paeseReg:""}, tPrev=null, genPrev=0;
function chiudi(){ var o=document.getElementById("stc-ov"); if(o) o.remove(); clearTimeout(tPrev); }
function modo(){ var m=document.getElementById("stc-m"); return (m&&m.value)||"tutto"; }
function zero(){ var z=document.getElementById("stc-zero"); return !!(z&&z.checked); }
function parametri(regole){
var m=modo(), breve=(m==="breve"||m==="brevecal");
return {calici:m!=="bottiglie"&&m!=="breve",bottiglie:m!=="calici",breve:breve,regole:regole,anteprima:zero(),stile:ST};
}

// Dati per gli elenchi: nazioni e regioni presenti in cantina
function paesiPresenti(){
var s={}; raccogli(true).forEach(function(w){ s[w.paese||""]=1; });
return Object.keys(s).sort(function(a,b){ return paeseRankO(ST,a)-paeseRankO(ST,b)||cmpTxt(a,b); });
}
function regioniDi(p){
var s={}, canon={};
raccogli(true).forEach(function(w){ if((w.paese||"")===p&&w.regione){ var k=norm(w.regione); if(!canon[k]){ canon[k]=w.regione; s[w.regione]=1; } } });
return Object.keys(s).sort(function(a,b){ return regRankO(ST,p,a)-regRankO(ST,p,b)||cmpTxt(a,b); });
}
// Descrittori degli elenchi riordinabili
function elenco(id){
if(id==="sez") return {items:ST.sezOrdine.slice(),lbl:function(k){ return SEZ_L[k]; },off:ST.sezOff,nomi:ST.sezNomi,
set:function(a){ ST.sezOrdine=a; }};
if(id==="fmt") return {items:ST.formatiOrdine.slice(),lbl:function(k){ return (FORMATI.filter(function(F){ return F.k===k; })[0]||{}).l||k; },off:ST.formatiOff,nomi:ST.formatiNomi,
set:function(a){ ST.formatiOrdine=a; }};
if(id==="paesi") return {items:paesiPresenti(),lbl:function(k){ return k||"Senza nazione"; },off:ST.paesiOff,nomi:ST.paesiNomi,
set:function(a){ ST.paesiOrdine=a; }};
if(id==="reg"){ var p=UI.paeseReg; if(!ST.regOff[p]) ST.regOff[p]=[]; if(!ST.regNomi[p]) ST.regNomi[p]={};
return {items:regioniDi(p),lbl:function(k){ return k; },off:ST.regOff[p],nomi:ST.regNomi[p],
set:function(a){ ST.regOrdine[p]=a; }}; }
return null;
}
function rigaElenco(id,E,k,i,n){
var on=E.off.indexOf(k)<0;
return "<li class='stc-it"+(on?"":" stc-off")+"' draggable='true' data-l='"+id+"' data-k='"+esc(k)+"'>"
+"<span class='stc-grip' title='Trascina per spostare'>⋮⋮</span>"
+"<input type='checkbox' data-vis "+(on?"checked":"")+" title='Mostra in carta'>"
+(E.nomi?"<input class='stc-ren' data-ren value='"+esc(E.nomi[k]||E.lbl(k))+"' placeholder='"+esc(E.lbl(k))+"' title='Nome in carta (svuota per tornare al nome originale)'>":"<span class='stc-lbl'>"+esc(E.lbl(k))+"</span>")
+"<button type='button' data-su "+(i===0?"disabled":"")+" title='Su'>↑</button>"
+"<button type='button' data-giu "+(i===n-1?"disabled":"")+" title='Giù'>↓</button></li>";
}
function disegnaElenco(id){
var box=document.getElementById("stc-l-"+id); if(!box) return;
var E=elenco(id);
if(!E.items.length){ box.innerHTML="<li class='stc-vuoto'>Nessuna voce</li>"; return; }
box.innerHTML=E.items.map(function(k,i){ return rigaElenco(id,E,k,i,E.items.length); }).join("");
}
function disegnaElenchi(){
["sez","fmt","paesi","reg"].forEach(disegnaElenco);
var sel=document.getElementById("stc-paese-reg");
if(sel){
var ps=paesiPresenti().filter(function(p){ return regioniDi(p).length; });
if(ps.indexOf(UI.paeseReg)<0) UI.paeseReg=ps[0]||"";
sel.innerHTML=ps.map(function(p){ return "<option value='"+esc(p)+"'"+(p===UI.paeseReg?" selected":"")+">"+esc(p||"Senza nazione")+"</option>"; }).join("");
disegnaElenco("reg");
}
}
function sposta(id,k,dir,versoK){
var E=elenco(id), a=E.items, i=a.indexOf(k); if(i<0) return;
a.splice(i,1);
var j=versoK!=null?a.indexOf(versoK):i+dir;
if(versoK!=null&&j<0) j=a.length;
j=Math.max(0,Math.min(a.length,j));
a.splice(j,0,k);
E.set(a); disegnaElenco(id); cambiato();
}
function cambiato(){ salvaOpt(ST); scriviDb(); programmaAnteprima(); }

function opzioni(arr,sel){ return arr.map(function(p){ return "<option value='"+esc(p[0])+"'"+(String(sel)===String(p[0])?" selected":"")+">"+esc(p[1])+"</option>"; }).join(""); }
function campo(lbl,inner,full){ return "<div class='stc-f"+(full?" stc-full":"")+"'><span>"+lbl+"</span>"+inner+"</div>"; }
function sel(key,arr){ return "<select data-o='"+key+"'>"+opzioni(arr,ST[key])+"</select>"; }
function chk(key,lbl){ return "<label class='stc-c'><input type='checkbox' data-o='"+key+"' "+(ST[key]?"checked":"")+">"+lbl+"</label>"; }
function rng(key,min,max,step,suf){ return "<span class='stc-r'><input type='range' data-o='"+key+"' min='"+min+"' max='"+max+"' step='"+step+"' value='"+ST[key]+"'><output data-out='"+key+"'>"+ST[key]+(suf||"")+"</output></span>"; }
function col(key,lbl){ return "<label class='stc-col'><input type='color' data-o='"+key+"' value='"+esc(ST[key])+"'><span>"+lbl+"</span></label>"; }

var DIM=[6,7,8,8.5,9,9.5,10,10.5,11,11.5,12,12.5,13,14,15,16,18,19,20,22,24,26,28,32,36,40,48];
var MARGINI={stretti:[12,10,"Stretti"],normali:[20,17,"Normali"],ampi:[28,22,"Ampi"]};
var SPAZI={compatta:[70,"Compatta"],normale:[100,"Normale"],ariosa:[140,"Ariosa"]};
var PREZZI=[["pre|auto","€ 45"],["post|auto","45 €"],["nessuna|auto","45"],["pre|sempre","€ 45,00"],["post|sempre","45,00 €"],["nessuna|sempre","45,00"],["pre|intero","€ 45 (arrotondato)"]];
function valMargini(){ for(var k in MARGINI) if(MARGINI[k][0]===ST.margineL&&MARGINI[k][1]===ST.margineV) return k; return "_"; }
function valSpazi(){ for(var k in SPAZI) if(SPAZI[k][0]===ST.spazi) return k; return "_"; }
function valTema(){ for(var i=0;i<PALETTE.length;i++){ var p=PALETTE[i]; if(p.bg===ST.bg&&p.testo===ST.testo&&p.tit===ST.tit&&p.sec===ST.sec&&p.prezzo===ST.prezzo) return String(i); } return "_"; }
function valDett(){ return (ST.mostraVitigno?"v":"")+(ST.mostraZona?"z":"")||"-"; }
function valSep(){ return (ST.puntini?"p":"")+(ST.filetti?"l":"")||"-"; }
function selX(key,arr,val){ var has=arr.some(function(p){ return String(p[0])===String(val); }); return "<select data-x='"+key+"'>"+(has?"":"<option value='_' selected>Personalizzato</option>")+opzioni(arr,val)+"</select>"; }
// Barra di formattazione tipo editor: si sceglie l'elemento e lo si formatta
function colDi(k){ var x=ST.liv[k]; return x.col||ST[LIV_COL[k]]||ST.testo; }
function barra(){
var k=UI.liv||"sez", x=ST.liv[k], tit=!!LIV_TIT[k], alCur=x.al||ST.allineaTitoli||"sinistra";
function bt(q,t,tl,st,on){ return "<button type='button' class='stc-tb"+(on?" on":"")+"' data-t='"+q+"' title='"+tl+"' aria-pressed='"+(on?"true":"false")+"' style='"+(st||"")+"'>"+t+"</button>"; }
var IC={sinistra:"<svg width='16' height='16' viewBox='0 0 16 16'><path d='M2 3h12M2 6.5h8M2 10h12M2 13.5h8' stroke='currentColor' stroke-width='1.6'/></svg>",
centro:"<svg width='16' height='16' viewBox='0 0 16 16'><path d='M2 3h12M4 6.5h8M2 10h12M4 13.5h8' stroke='currentColor' stroke-width='1.6'/></svg>",
destra:"<svg width='16' height='16' viewBox='0 0 16 16'><path d='M2 3h12M6 6.5h8M2 10h12M6 13.5h8' stroke='currentColor' stroke-width='1.6'/></svg>"};
return "<div class='stc-bar'>"
+"<select data-t='el' class='stc-el' aria-label='Elemento da formattare'>"+opzioni(LIVELLI.map(function(L){ return [L[0],L[1]]; }),k)+"</select>"
+"<div class='stc-row'>"
+"<select data-t='font' class='stc-font' aria-label='Carattere'>"+Object.keys(FONTS).map(function(f){ return "<option value='"+f+"'"+(f===x.font?" selected":"")+">"+esc(FONTS[f].l)+"</option>"; }).join("")+"</select>"
+"<input data-t='pt' class='stc-pt' type='number' min='5' max='72' step='0.5' value='"+x.pt+"' list='stc-dims' aria-label='Dimensione in punti' title='Dimensione (pt): scrivi un numero o scegli'>"
+"<datalist id='stc-dims'>"+DIM.map(function(d){ return "<option value='"+d+"'>"; }).join("")+"</datalist>"
+bt("piu","A<sup>+</sup>","Aumenta dimensione","font-size:13px")+bt("meno","A<sup>−</sup>","Riduci dimensione","font-size:11px")
+"</div>"
+"<div class='stc-row'>"
+"<span class='stc-grp'>"+bt("b","G","Grassetto","font-weight:700",x.b)+bt("i","C","Corsivo","font-style:italic;font-family:Georgia,serif",x.i)+bt("s","S","Sottolineato","text-decoration:underline",x.s)+bt("u","AA","Tutto maiuscolo","font-size:10.5px;font-weight:700;letter-spacing:.02em",x.u)+"</span>"
+"<label class='stc-tcol' title='Colore del testo'><input type='color' data-t='col' value='"+esc(colDi(k))+"' aria-label='Colore'><span style='--c:"+esc(colDi(k))+"'>A</span></label>"
+(tit?"<span class='stc-grp'>"+["sinistra","centro","destra"].map(function(a){ return bt("al-"+a,IC[a],"Allinea "+(a==="centro"?"al centro":"a "+a),"",alCur===a); }).join("")+"</span>":"")
+"</div>"
+"<div class='stc-row stc-links'><button type='button' class='stc-lk' data-t='tuttifont'>Usa questo carattere per tutta la carta</button><button type='button' class='stc-lk' data-t='resetel'>Ripristina</button></div>"
+"</div>";
}
function pannello(){
var mm=valMargini();
return ""
+"<details open><summary>Testo</summary><div class='stc-g'><div id='stc-barra' style='width:100%'>"+barra()+"</div>"
+"</div></details>"

+"<details><summary>Cosa stampare</summary><div class='stc-g'>"
+campo("Carta","<select id='stc-m'>"+opzioni([["tutto","Completa con i calici"],["calici","Solo al calice"],["bottiglie","Solo bottiglie"],["breve","Carta breve"],["brevecal","Carta breve con i calici"]],"tutto")+"</select>")
+campo("Sotto il nome del vino",selX("dett",[["vz","Vitigni e zona"],["v","Solo vitigni"],["z","Solo zona"],["-","Niente"]],valDett()))
+"<div class='stc-2c'>"+chk("mostraAnnata","Annata")+chk("mostraFormato","Formato (Magnum…)")+chk("copertina","Copertina")+chk("logo","Logo in copertina")+chk("indice","Indice")+chk("noteLegali","Note legali")
+chk("numeriPagina","Numeri di pagina")+chk("testatina","Testatina")+chk("nuovaPagina","Sezioni su pagina nuova")+"<label class='stc-c'><input type='checkbox' id='stc-zero'>Anche giacenza zero</label></div>"
+campo("Frase in copertina","<input data-o='slogan' value='"+esc(ST.slogan)+"'>",true)
+campo("Sottotitolo copertina","<input data-o='sottotitolo' value='"+esc(ST.sottotitolo)+"' placeholder='automatico (Carta dei vini, Al calice…)'>",true)
+"</div></details>"

+"<details><summary>Pagina e colori</summary><div class='stc-g'>"
+campo("Tema colori",selX("tema",PALETTE.map(function(p,i){ return [String(i),p.l]; }),valTema()))
+campo("Formato pagina",sel("pagina",Object.keys(PAGINE).map(function(k){ return [k,PAGINE[k].l]; })))
+"<div class='stc-cols'>"+col("bg","Sfondo")+col("tit","Titoli")+col("testo","Testo")+col("sec","Dettagli")+col("prezzo","Prezzi")+"</div>"
+campo("Margini",selX("margini",Object.keys(MARGINI).map(function(k){ return [k,MARGINI[k][2]]; }),mm))
+campo("Interlinea",sel("interlinea",[[1.2,"Stretta"],[1.4,"Normale"],[1.6,"Ampia"],[1.8,"Molto ampia"]]))
+campo("Spazi tra i blocchi",selX("spazi",Object.keys(SPAZI).map(function(k){ return [k,SPAZI[k][1]]; }),valSpazi()))
+campo("Prezzo",selX("prezzo",PREZZI,ST.valuta+"|"+ST.decimali))
+campo("Separatori",selX("sep",[["-","Nessuno"],["p","Puntini fino al prezzo"],["l","Linea tra i produttori"],["pl","Puntini e linee"]],valSep()))
+"</div></details>"

+"<details><summary>Ordine e nomi</summary><div class='stc-g'>"
+"<p class='stc-h'>Trascina o usa le frecce; la spunta mostra o nasconde; nel campo scrivi il nome che vuoi in carta.</p>"
+campo("Sezioni","<ul class='stc-l' id='stc-l-sez'></ul>",true)
+campo("Altri formati","<ul class='stc-l' id='stc-l-fmt'></ul>",true)
+campo("Raggruppa i vini per",sel("raggruppa",[["regione","Nazione → regione"],["paese","Solo nazione"],["nessuno","Solo produttori"]]))
+campo("Produttori",sel("ordProduttori",[["az","A → Z"],["za","Z → A"],["prezzo","Prezzo più basso prima"],["prezzoDesc","Prezzo più alto prima"]]))
+campo("Vini dello stesso produttore",sel("dentroProduttore",[["nome","Per nome"],["prezzo","Prezzo crescente"],["prezzoDesc","Prezzo decrescente"],["annata","Annata più vecchia prima"],["annataDesc","Annata più giovane prima"]]),true)
+campo("Nazioni","<ul class='stc-l' id='stc-l-paesi'></ul>",true)
+campo("Regioni di","<select id='stc-paese-reg'></select>",true)
+"<ul class='stc-l' id='stc-l-reg'></ul>"
+"<button type='button' class='stc-mini' id='stc-geo-reset'>Ripristina ordine e nomi classici</button>"
+"</div></details>";
}

var CSS_UI=""
+"#stc-ov{position:fixed;inset:0;z-index:9999;background:rgba(9,16,24,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif}"
+"#stc-ov *{box-sizing:border-box}"
+"#stc-ov .stc-box{width:100%;max-width:1180px;height:min(92vh,900px);background:"+CREMA+";color:"+BLU+";border-radius:16px;display:grid;grid-template-columns:400px 1fr;overflow:hidden}"
+"#stc-ov .stc-side{display:flex;flex-direction:column;min-height:0;border-right:1px solid rgba(28,38,154,.16)}"
+"#stc-ov .stc-top{padding:20px 20px 10px}"
+"#stc-ov .stc-top h2{font-size:18px;font-weight:700;text-transform:uppercase;letter-spacing:.02em;margin:0}"
+"#stc-ov .stc-top p{font-size:12.5px;color:#3A43AA;margin:5px 0 0}"
+"#stc-ov .stc-top p.stc-sync{font-size:11.5px;color:#30a46c;margin-top:4px}"
+"#stc-ov .stc-scroll{flex:1;overflow:auto;padding:0 20px 10px}"
+"#stc-ov details{border-top:1px solid rgba(28,38,154,.16)}"
+"#stc-ov summary{cursor:pointer;padding:11px 0;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;list-style:none;display:flex;justify-content:space-between}"
+"#stc-ov summary::after{content:'+';font-weight:400}#stc-ov details[open] summary::after{content:'−'}"
+"#stc-ov summary::-webkit-details-marker{display:none}"
+"#stc-ov .stc-g{display:flex;flex-wrap:wrap;gap:8px 12px;padding:0 0 14px}"
+"#stc-ov .stc-c{display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer;width:100%}"
+"#stc-ov input[type=checkbox],#stc-ov input[type=radio]{accent-color:"+BLU+";width:16px;height:16px;flex-shrink:0}"
+"#stc-ov .stc-f{display:flex;flex-direction:column;gap:4px;font-size:12px;flex:1 1 150px;min-width:0}"
+"#stc-ov .stc-f>span{color:#3A43AA;text-transform:uppercase;letter-spacing:.03em;font-size:10.5px}"
+"#stc-ov .stc-full{flex-basis:100%}"
+"#stc-ov select,#stc-ov .stc-f input:not([type]),#stc-ov .stc-ren{height:32px;border:1px solid rgba(28,38,154,.3);border-radius:8px;background:#fff;color:"+BLU+";font:inherit;font-size:13px;padding:0 8px;min-width:0;width:100%}"
+"#stc-ov .stc-r{display:flex;align-items:center;gap:8px}#stc-ov .stc-r input{flex:1;accent-color:"+BLU+"}#stc-ov output{font-size:12px;min-width:46px;text-align:right;font-variant-numeric:tabular-nums}"
+"#stc-ov .stc-h{font-size:12px;color:#3A43AA;margin:2px 0 0;width:100%}"
+"#stc-ov .stc-sep{width:100%;height:1px;background:rgba(28,38,154,.12);margin:2px 0}"
+"#stc-ov .stc-l{list-style:none;margin:0;padding:0;width:100%;display:flex;flex-direction:column;gap:4px}"
+"#stc-ov .stc-it{display:flex;align-items:center;gap:6px;background:#fff;border:1px solid rgba(28,38,154,.18);border-radius:8px;padding:4px 6px;font-size:13px}"
+"#stc-ov .stc-it.stc-off{opacity:.5}#stc-ov .stc-it.stc-drag{outline:2px dashed "+BLU+"}"
+"#stc-ov .stc-grip{cursor:grab;color:#6C72BD;letter-spacing:-2px;padding:0 2px;user-select:none}"
+"#stc-ov .stc-lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
+"#stc-ov .stc-ren{flex:1;height:28px!important}"
+"#stc-ov .stc-it button{width:28px;height:28px;border:1px solid rgba(28,38,154,.25);border-radius:6px;background:transparent;color:"+BLU+";cursor:pointer;font-size:14px;flex-shrink:0}"
+"#stc-ov .stc-it button:disabled{opacity:.25;cursor:default}"
+"#stc-ov .stc-vuoto{font-size:12px;color:#6C72BD;padding:4px 0}"
+"#stc-ov .stc-lv{width:100%;background:#fff;border:1px solid rgba(28,38,154,.18);border-radius:8px;padding:6px 8px}"
+"#stc-ov .stc-lvh{display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px}"
+"#stc-ov .stc-lvr{display:flex;align-items:center;gap:5px}#stc-ov .stc-lvr input[type=range]{flex:1;min-width:60px;accent-color:"+BLU+"}"
+"#stc-ov .stc-lvr select{width:auto;height:28px;font-size:11.5px;padding:0 4px}"
+"#stc-ov .stc-tg input{display:none}#stc-ov .stc-tg span{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;border:1px solid rgba(28,38,154,.3);border-radius:6px;font-size:11.5px;font-weight:700;cursor:pointer;user-select:none}"
+"#stc-ov .stc-tg input:checked+span{background:"+BLU+";color:"+CREMA+";border-color:"+BLU+"}"
+"#stc-ov .stc-mini{border:1px solid "+BLU+";background:transparent;color:"+BLU+";border-radius:16px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}"
+"#stc-ov .stc-bar{background:#fff;border:1px solid rgba(28,38,154,.22);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}"
+"#stc-ov .stc-bar select{height:32px;border:1px solid rgba(28,38,154,.3);border-radius:6px;background:#fff;color:"+BLU+";font:inherit;font-size:13px;padding:0 6px}"
+"#stc-ov .stc-el{width:100%;font-weight:700}"
+"#stc-ov .stc-row{display:flex;gap:5px;align-items:center}"
+"#stc-ov .stc-font{flex:1;min-width:0}"
+"#stc-ov .stc-pt{width:58px;height:32px;border:1px solid rgba(28,38,154,.3);border-radius:6px;font:inherit;font-size:13px;text-align:center;color:"+BLU+";background:#fff;padding:0 2px}"
+"#stc-ov .stc-grp{display:inline-flex}#stc-ov .stc-grp .stc-tb{border-radius:0;margin-left:-1px}#stc-ov .stc-grp .stc-tb:first-child{border-radius:6px 0 0 6px;margin-left:0}#stc-ov .stc-grp .stc-tb:last-child{border-radius:0 6px 6px 0}"
+"#stc-ov .stc-tb{display:inline-flex;align-items:center;justify-content:center}#stc-ov .stc-tb sup{font-size:.65em;margin-left:1px}"
+"#stc-ov .stc-row{flex-wrap:wrap}"
+"#stc-ov .stc-tb{width:32px;height:32px;border:1px solid rgba(28,38,154,.3);border-radius:6px;background:#fff;color:"+BLU+";cursor:pointer;font-size:14px;flex-shrink:0}"
+"#stc-ov .stc-tb.on{background:"+BLU+";color:"+CREMA+";border-color:"+BLU+"}"
+"#stc-ov .stc-tcol{position:relative;width:32px;height:32px;flex-shrink:0;cursor:pointer}"
+"#stc-ov .stc-tcol input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}"
+"#stc-ov .stc-tcol span{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border:1px solid rgba(28,38,154,.3);border-radius:6px;font-weight:700;font-size:15px;pointer-events:none;box-shadow:inset 0 -5px 0 var(--c)}"
+"#stc-ov .stc-links{justify-content:space-between}#stc-ov .stc-lk{border:0;background:none;color:#3A43AA;font:inherit;font-size:11.5px;text-decoration:underline;cursor:pointer;padding:0}"
+"#stc-ov .stc-2c{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;width:100%}#stc-ov .stc-2c .stc-c{font-size:12.5px}"
+"#stc-ov .stc-cols{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;width:100%}"
+"#stc-ov .stc-col{flex-direction:column;gap:2px!important;font-size:10.5px!important;text-align:center}"
+"#stc-ov .stc-col{display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer}"
+"#stc-ov .stc-col input{width:34px;height:26px;border:1px solid rgba(28,38,154,.3);border-radius:6px;padding:0;background:none;cursor:pointer}"
+"#stc-ov .stc-bot{display:flex;gap:8px;padding:12px 20px 16px;border-top:1px solid rgba(28,38,154,.16);flex-wrap:wrap}"
+"#stc-ov .stc-bot button{height:42px;border-radius:21px;border:1px solid "+BLU+";font:inherit;font-size:13px;text-transform:uppercase;cursor:pointer;padding:0 16px;background:transparent;color:"+BLU+"}"
+"#stc-ov .stc-bot #stc-go{flex:1;background:"+BLU+";color:"+CREMA+"}"
+"#stc-ov .stc-prev{display:flex;flex-direction:column;min-height:0;background:#c9cac4}"
+"#stc-ov .stc-ph{display:flex;justify-content:space-between;align-items:center;padding:10px 16px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#3A43AA;background:"+CREMA+";border-bottom:1px solid rgba(28,38,154,.16)}"
+"#stc-ov .stc-pz{display:flex;gap:6px;align-items:center}#stc-ov .stc-pz button{width:28px;height:28px;border-radius:14px;border:1px solid "+BLU+";background:transparent;color:"+BLU+";cursor:pointer}"
+"#stc-ov #stc-prev{flex:1;overflow:auto;position:relative}"
+"#stc-ov #stc-prev .stc-wrap{position:relative;margin:0 auto;overflow:hidden}"
+"#stc-ov #stc-prev iframe{border:0;position:absolute;left:0;top:0;transform-origin:0 0;background:#c9cac4}"
+"#stc-ov .stc-msg{padding:30px;text-align:center;font-size:13px;color:#3A43AA}"
+"@media (max-width:860px){#stc-ov{padding:0}#stc-ov .stc-box{grid-template-columns:1fr;grid-template-rows:auto 45vh;height:100%;border-radius:0}#stc-ov .stc-side{border-right:0;min-height:0;overflow:hidden}#stc-ov .stc-scroll{max-height:none}}";

var zoomPrev=1;
function programmaAnteprima(){ clearTimeout(tPrev); tPrev=setTimeout(anteprima,300); }
function anteprima(){
var box=document.getElementById("stc-prev"); if(!box) return;
var gen=++genPrev;
var m=modo(), breve=(m==="breve"||m==="brevecal");
(breve?regoleBreve():Promise.resolve(null)).then(function(regole){
if(gen!==genPrev||!document.getElementById("stc-prev")) return;
var html=costruisci(parametri(regole));
var info=document.getElementById("stc-pinfo");
if(!html){ box.innerHTML="<p class='stc-msg'>Nessun vino da mostrare con queste scelte: servono vini con giacenza e prezzo in carta.</p>"; if(info) info.textContent="Anteprima"; return; }
var PG=PAGINE[ST.pagina]||PAGINE.A4, PX=96/25.4, wpx=Math.ceil(PG.w*PX)+24;
var wrap=document.createElement("div"); wrap.className="stc-wrap"; wrap.style.cssText="visibility:hidden;position:absolute;left:0;top:0";
var f=document.createElement("iframe"); f.setAttribute("title","Anteprima carta"); f.style.width=wpx+"px"; f.style.height="400px";
wrap.appendChild(f);
f.addEventListener("load",function(){
var d=f.contentDocument; if(!d||!d.body||!d.body.getAttribute("data-carta")) return;
pronto(d).then(function(){
if(gen!==genPrev){ wrap.remove(); return; }
var n=0; try{ n=impagina(d); }catch(e){ console.error("impagina",e); }
var hpx=d.documentElement.scrollHeight;
f.style.height=hpx+"px";
[].slice.call(box.querySelectorAll(".stc-wrap,.stc-msg")).forEach(function(x){ if(x!==wrap) x.remove(); });
wrap.style.cssText="";
wrap.__w=wpx; wrap.__h=hpx;
scalaAnteprima();
if(info) info.textContent="Anteprima · "+n+" pagin"+(n===1?"a":"e")+" "+(PAGINE[ST.pagina]||PAGINE.A4).l.split(" ")[0];
});
});
f.srcdoc=html;
box.appendChild(wrap);
});
}
function scalaAnteprima(){
var box=document.getElementById("stc-prev"); if(!box) return;
var wrap=box.querySelector(".stc-wrap:not([style*=hidden])")||box.querySelector(".stc-wrap"); if(!wrap||!wrap.__w) return;
var k=Math.max(.15,Math.min(2,(box.clientWidth-20)/wrap.__w*zoomPrev));
var f=wrap.querySelector("iframe"); f.style.transform="scale("+k+")";
wrap.style.width=Math.ceil(wrap.__w*k)+"px"; wrap.style.height=Math.ceil(wrap.__h*k)+"px";
}

function apri(){
chiudi();
ST=caricaOpt();
if(!document.getElementById("stc-css")){ var s=document.createElement("style"); s.id="stc-css"; s.textContent=CSS_UI; document.head.appendChild(s); }
var o=document.createElement("div");
o.id="stc-ov";
o.innerHTML="<div class='stc-box' role='dialog' aria-modal='true' aria-label='Stampa carta vini'>"
+"<div class='stc-side'><div class='stc-top'><h2>Stampa carta vini</h2><p>Personalizza a sinistra, controlla l'anteprima a destra, poi <b>Crea PDF</b> e scegli <b>Salva come PDF</b>.</p><p class='stc-sync' id='stc-sync'>Carico le impostazioni…</p></div>"
+"<div class='stc-scroll' id='stc-pan'>"+pannello()+"</div>"
+"<div class='stc-bot'><button type='button' id='stc-go'>Crea PDF</button><button type='button' id='stc-reset' title='Torna allo stile della carta online di Furia'>Stile Furia</button><button type='button' id='stc-x'>Chiudi</button></div></div>"
+"<div class='stc-prev'><div class='stc-ph'><span id='stc-pinfo'>Anteprima</span><span class='stc-pz'><button type='button' data-z='-1' title='Rimpicciolisci'>−</button><button type='button' data-z='0' title='Adatta'>⤢</button><button type='button' data-z='1' title='Ingrandisci'>+</button></span></div>"
+"<div id='stc-prev'><p class='stc-msg'>Preparo l'anteprima…</p></div></div>"
+"</div>";
o.addEventListener("click",function(e){ if(e.target===o) chiudi(); });
document.body.appendChild(o);
var pan=document.getElementById("stc-pan");
disegnaElenchi();

// Campi semplici (data-o) e menù composti (data-x)
function leggi(el){
var k=el.getAttribute("data-o"); if(!k) return;
var v=el.type==="checkbox"?el.checked:(el.type==="range"||el.type==="number")?parseFloat(el.value):el.value;
if(k==="interlinea") v=parseFloat(v);
ST[k]=v;
if(k==="raggruppa"||k==="pagina") zoomPrev=1;
if(["bg","testo","tit","sec","prezzo"].indexOf(k)>-1){ var t=pan.querySelector("select[data-x=tema]"); if(t){ var vt=valTema(); if(vt==="_"&&!t.querySelector("option[value=_]")) t.insertAdjacentHTML("afterbegin","<option value='_'>Personalizzato</option>"); t.value=vt; } disegnaBarra(); }
cambiato();
}
function leggiX(el){
var k=el.getAttribute("data-x"), v=el.value; if(v==="_") return;
if(k==="dett"){ ST.mostraVitigno=v.indexOf("v")>-1; ST.mostraZona=v.indexOf("z")>-1; }
else if(k==="sep"){ ST.puntini=v.indexOf("p")>-1; ST.filetti=v.indexOf("l")>-1; }
else if(k==="margini"){ ST.margineL=MARGINI[v][0]; ST.margineV=MARGINI[v][1]; }
else if(k==="spazi"){ ST.spazi=SPAZI[v][0]; }
else if(k==="prezzo"){ var a=v.split("|"); ST.valuta=a[0]; ST.decimali=a[1]; }
else if(k==="tema"){ var p=PALETTE[+v]; ["bg","testo","tit","sec","prezzo"].forEach(function(q){ ST[q]=p[q]; var c=pan.querySelector("input[data-o='"+q+"']"); if(c) c.value=p[q]; }); disegnaBarra(); }
var o=el.querySelector("option[value=_]"); if(o) o.remove();
cambiato();
}
function disegnaBarra(){ var b=document.getElementById("stc-barra"); if(b) b.innerHTML=barra(); }
function barraAzione(t,ev){
var q=t.getAttribute("data-t"), k=UI.liv||"sez", x=ST.liv[k];
if(q==="el"){ UI.liv=t.value; disegnaBarra(); return; }
if(q==="pt"){ var n=parseFloat(String(t.value).replace(",",".")); if(!(n>=5&&n<=72)) return; x.pt=Math.round(n*2)/2; if(ev==="input"){ cambiato(); return; } }
else if(q==="font") x.font=t.value;
else if(q==="piu"||q==="meno"){ var nx=DIM.filter(function(d){ return q==="piu"?d>x.pt:d<x.pt; }); x.pt=nx.length?(q==="piu"?nx[0]:nx[nx.length-1]):x.pt; }
else if(q.indexOf("al-")===0) x.al=q.slice(3);
else if(q==="col"){ x.col=t.value; var sp=t.nextElementSibling; if(sp) sp.style.setProperty("--c",t.value); cambiato(); return; }
else if(q==="b"||q==="i"||q==="s"||q==="u") x[q]=!x[q];
else if(q==="tuttifont"){ Object.keys(ST.liv).forEach(function(n){ ST.liv[n].font=x.font; }); if(typeof notify==="function") notify("Carattere applicato a tutta la carta"); }
else if(q==="resetel"){ ST.liv[k]=LIV_DEF()[k]; }
var foc=document.activeElement&&document.activeElement.getAttribute&&document.activeElement.getAttribute("data-t");
disegnaBarra(); cambiato();
if(foc){ var f=document.querySelector("#stc-barra [data-t='"+foc+"']"); if(f) f.focus(); }
}
pan.addEventListener("input",function(e){
var t=e.target;
var dt=t.getAttribute("data-t"); if(dt==="col"||dt==="pt"){ barraAzione(t,"input"); return; }
if(t.hasAttribute("data-o")&&t.type!=="checkbox"&&t.tagName!=="SELECT") leggi(t);
else if(t.hasAttribute("data-ren")){ var li=t.closest("li"), k=li.getAttribute("data-k"), E=elenco(li.getAttribute("data-l")), v=t.value.trim(); if(v&&v!==E.lbl(k)) E.nomi[k]=v; else delete E.nomi[k]; cambiato(); }
});
pan.addEventListener("change",function(e){
var t=e.target;
if(t.id==="stc-m"||t.id==="stc-zero"){ disegnaElenchi(); programmaAnteprima(); return; }
if(t.hasAttribute("data-t")){ barraAzione(t,"change"); return; }
if(t.hasAttribute("data-x")){ leggiX(t); return; }
if(t.id==="stc-paese-reg"){ UI.paeseReg=t.value; disegnaElenco("reg"); return; }
if(t.hasAttribute("data-o")&&(t.type==="checkbox"||t.tagName==="SELECT"||t.type==="color")){ leggi(t); return; }
if(t.hasAttribute("data-vis")){
var li=t.closest("li"), id=li.getAttribute("data-l"), k=li.getAttribute("data-k"), E=elenco(id);
var i=E.off.indexOf(k);
if(t.checked&&i>-1) E.off.splice(i,1); else if(!t.checked&&i<0) E.off.push(k);
if(id==="paesi"&&!ST.paesiOrdine.length) ST.paesiOrdine=E.items.slice();
li.classList.toggle("stc-off",!t.checked); cambiato();
}
});
pan.addEventListener("click",function(e){
var b=e.target.closest("button"); if(!b) return;
if(b.hasAttribute("data-t")){ barraAzione(b,"click"); return; }
if(b.hasAttribute("data-su")||b.hasAttribute("data-giu")){
var li=b.closest("li"); sposta(li.getAttribute("data-l"),li.getAttribute("data-k"),b.hasAttribute("data-su")?-1:1); return;
}
if(b.id==="stc-geo-reset"){ ST.paesiOrdine=[]; ST.regOrdine={}; ST.paesiOff=[]; ST.regOff={}; ST.paesiNomi={}; ST.regNomi={}; disegnaElenchi(); cambiato(); }
});
// Trascinamento delle voci (desktop)
var trasc=null;
pan.addEventListener("dragstart",function(e){
var li=e.target.closest&&e.target.closest("li.stc-it"); if(!li) return;
trasc={l:li.getAttribute("data-l"),k:li.getAttribute("data-k")}; li.classList.add("stc-drag");
try{ e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain",trasc.k); }catch(x){}
});
pan.addEventListener("dragover",function(e){ var li=e.target.closest&&e.target.closest("li.stc-it"); if(trasc&&li&&li.getAttribute("data-l")===trasc.l) e.preventDefault(); });
pan.addEventListener("drop",function(e){
var li=e.target.closest&&e.target.closest("li.stc-it"); if(!trasc||!li||li.getAttribute("data-l")!==trasc.l) return;
e.preventDefault();
var dst=li.getAttribute("data-k"); if(dst===trasc.k) return;
var E=elenco(trasc.l), a=E.items, from=a.indexOf(trasc.k), to=a.indexOf(dst);
a.splice(from,1); a.splice(to,0,trasc.k); E.set(a); disegnaElenco(trasc.l); cambiato();
});
pan.addEventListener("dragend",function(){ trasc=null; [].slice.call(pan.querySelectorAll(".stc-drag")).forEach(function(x){ x.classList.remove("stc-drag"); }); });

o.querySelector(".stc-pz").addEventListener("click",function(e){
var b=e.target.closest("button"); if(!b) return;
var z=+b.getAttribute("data-z"); zoomPrev=z===0?1:Math.max(.4,Math.min(3,zoomPrev*(z>0?1.25:0.8))); scalaAnteprima();
});
window.addEventListener("resize",scalaAnteprima);
document.getElementById("stc-x").onclick=chiudi;
document.getElementById("stc-reset").onclick=function(){
var m=modo(), z=zero();
ST=DEF(); salvaOpt(ST); scriviDb(true);
pan.innerHTML=pannello();
var r=document.getElementById("stc-m"); if(r) r.value=m;
var zz=document.getElementById("stc-zero"); if(zz) zz.checked=z;
disegnaElenchi(); programmaAnteprima();
if(typeof notify==="function") notify("Stile Furia ripristinato");
};
document.getElementById("stc-go").onclick=function(){
var m=modo(), breve=(m==="breve"||m==="brevecal");
(breve?regoleBreve():Promise.resolve(null)).then(function(regole){
var html=costruisci(parametri(regole));
if(!html){
if(typeof notify==="function") notify("Nessun vino da stampare: servono vini con giacenza e prezzo","err");
else alert("Nessun vino da stampare.");
return;
}
salvaOpt(ST);
stampa(html);
});
};
anteprima();
// Allinea con il database: vince la versione salvata online; se online non
// c'è ancora nulla, si carica la configurazione di questo browser.
var locale=null; try{ locale=localStorage.getItem(lsk()); }catch(e){}
leggiDb().then(function(rem){
if(!document.getElementById("stc-ov")) return;
if(rem===undefined){ statoSync("Salvato solo su questo browser (database non raggiungibile)",true); return; }
if(rem){
var nuovo=completa(rem);
if(JSON.stringify(nuovo)!==JSON.stringify(ST)){
var m=modo(), z=zero(); ST=nuovo; salvaOpt(ST);
pan.innerHTML=pannello(); var r=document.getElementById("stc-m"); if(r) r.value=m; var zz=document.getElementById("stc-zero"); if(zz) zz.checked=z;
disegnaElenchi(); programmaAnteprima();
}
statoSync("Salvato per tutti i computer ✓");
} else if(locale){ scriviDb(true); }
else statoSync("Stile Furia · le modifiche si salvano per tutti i computer");
},function(e){ console.warn("[stampa carta] lettura:",e); statoSync("Impostazioni online non lette: uso quelle di questo browser",true); });
}

window.apriStampaCarta=apri;
window._cartaStampaHtml=costruisci; // anteprima/debug da console
window._cartaImpagina=impagina;
window._cartaStampaOpt=function(){ return caricaOpt(); };
})();

(function(){
'use strict';
var D=window.DATA;
if(!D)return;
window.MUSEUM_READY=true;
var $=function(s,r){return (r||document).querySelector(s)};
var main=$('#main'),hdr=$('#hdr'),tipc=null;
var IDX={factions:{},heroes:{},figures:{},events:{},eras:{}};
D.factions.forEach(function(x){IDX.factions[x.id]=x});D.heroes.forEach(function(x){IDX.heroes[x.id]=x});
D.figures.forEach(function(x){IDX.figures[x.id]=x});D.events.forEach(function(x){IDX.events[x.id]=x});D.eras.forEach(function(x){IDX.eras[x.id]=x});
var TYPES={epoch:'Эпоха',event:'Событие',faction:'Фракция',hero:'Герой',figure:'Фигура'};
var COLL={epoch:'eras',event:'events',faction:'factions',hero:'heroes',figure:'figures'};
var GRAY='#ffffff',BGC='#0B1220',PNL='#121C2F';
/* ---------- утилиты ---------- */
function ico(d,sw){return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(sw||2.4)+'" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
var IC={x:ico('M5 5l14 14M19 5L5 19'),prev:ico('M15 5l-7 7 7 7'),next:ico('M9 5l7 7-7 7'),plus:ico('M12 5v14M5 12h14'),minus:ico('M5 12h14'),reset:ico('M4.5 12a7.5 7.5 0 1 0 2.3-5.4M4.5 4v4.5H9'),menu:ico('M4 7h16M4 12h16M4 17h16')};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cap(s){s=String(s==null?'':s);return s.charAt(0).toUpperCase()+s.slice(1)}
function get(t,id){return IDX[COLL[t]][id]}
function title(o){return o.title||o.name}
function A(t,id,txt){var o=get(t,id);if(!o)return '';return '<a href="#/'+t+'/'+id+'">'+esc(txt||title(o))+'</a>'}
function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')}
function rgb(c){var n=parseInt(c.slice(1),16);return [n>>16,n>>8&255,n&255]}
function hex(a){return '#'+a.map(function(v){v=Math.max(0,Math.min(255,Math.round(v)));return (v<16?'0':'')+v.toString(16)}).join('')}
function mix(c1,c2,t){var a=rgb(c1),b=rgb(c2);return hex([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}
function dark(c,k){var a=rgb(c);return 'rgb('+Math.round(a[0]*k)+','+Math.round(a[1]*k)+','+Math.round(a[2]*k)+')'}
function fstyle(c){return '--fc:'+c+';--fcbg:'+mix(c,BGC,.7)+';--cbg:'+mix(c,PNL,.8)+';--cbr:'+mix(c,'#000000',.4)}
/* картинки: в обычной сборке лежат в img/, в «одном файле» хранятся внутри страницы */
var URLS={};
function imgSrc(n){
  if(URLS[n])return URLS[n];
  var d=window.IMGS&&window.IMGS[n];
  if(!d)return URLS[n]='img/'+n+'.webp';
  try{var b=atob(d.split(',')[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
    return URLS[n]=URL.createObjectURL(new Blob([a],{type:d.split(';')[0].slice(5)}))}catch(e){return URLS[n]=d}
}
function img(n,alt,cls,lazy){return '<img src="'+imgSrc(n)+'" alt="'+esc(alt)+'"'+(cls?' class="'+cls+'"':'')+(lazy===false?'':' loading="lazy"')+'>'}
function zimg(n,alt,cls){return '<button type="button" class="zbtn" data-zoom aria-label="Увеличить изображение: '+esc(alt)+'">'+img(n,alt,cls,false)+'</button>'}
function badge(id){var f=IDX.factions[id];if(!f)return '';return '<a class="badge" href="#/faction/'+id+'" style="'+fstyle(f.color)+'">'+esc(f.name)+'</a>'}
function fact(k,v){return '<p class="fact"><span class="k">'+k+':</span> '+v+'</p>'}
function links(t,ids){return ids&&ids.length?ids.map(function(id){return A(t,id)}).join(', '):'—'}
function snap(day){for(var i=0;i<D.snapshots.length;i++){var s=D.snapshots[i];if(day>=s.from&&day<=s.to)return s}return D.snapshots[D.snapshots.length-1]}
function eraOf(day){return day>=40000?IDX.eras.wilting:IDX.eras.split}
function fOrder(){return ['lyudi','orly','hranitely','peschanniki','mertvyaki','zemnovodnye','blednokozhie','revuny'].map(function(i){return IDX.factions[i]})}
/* ---------- карта: слой территорий ---------- */
var SVGN=0;
function zonesSVG(day,focus,clickable){
  var s=snap(day),pid='ht'+(++SVGN),h='<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="'+pid+'" width=".012" height=".012" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".012" height=".012" fill="#4a4458"/><rect width=".005" height=".012" fill="#e23b2e"/></pattern></defs>';
  Object.keys(D.zones).forEach(function(z){
    var o=s.owners[z]||{f:null},pts=D.zones[z].poly.map(function(p){return p[0]+','+p[1]}).join(' ');
    if(!o.f){h+='<polygon points="'+pts+'" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';return}
    var f=IDX.factions[o.f],dim=focus&&focus!==o.f,fill=o.contested?'url(#'+pid+')':f.color;
    h+='<polygon class="z" data-f="'+o.f+'" data-z="'+z+'" points="'+pts+'" fill="'+fill+'" fill-opacity="'+(dim?.1:.62)+'" stroke="'+dark(f.color,.5)+'" stroke-opacity="'+(dim?.3:1)+'" stroke-width="2" vector-effect="non-scaling-stroke"></polygon>';
  });
  return h+'</svg>';
}
function mini(day,o){o=o||{};var pts='';(o.events||[]).forEach(function(id){IDX.events[id].points.forEach(function(p){pts+='<i style="left:'+p[0]*100+'%;top:'+p[1]*100+'%"></i>'})});
  return '<a class="mini'+(o.cls?' '+o.cls:'')+'" href="#/map/'+(o.day||day)+(o.ev?'/'+o.ev:'')+'" aria-label="'+esc(o.label||'Открыть большую карту')+'"><img src="'+imgSrc('map')+'" alt="" loading="lazy">'+zonesSVG(day,o.focus,false)+pts+'</a>'}
var OPEN='<p class="cap">Нажмите, чтобы открыть большую карту.</p>';
/* ---------- хранилище и подборка ---------- */
var MEM={};var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return k in MEM?MEM[k]:d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){MEM[k]=v}}};
function marks(){return LS.get('magbat.bookmarks',[])}
function favBtn(t,id){var on=marks().indexOf(t+'/'+id)>-1;return '<button type="button" class="btn fav" data-fav="'+t+'/'+id+'" aria-pressed="'+on+'">'+(on?'★ В подборке':'☆ В подборку')+'</button>'}
/* ---------- вспомогательные блоки ---------- */
function tocBlock(items){return '<nav class="toc panel" aria-label="Оглавление"><strong>Оглавление</strong><ol>'+items.map(function(i){return '<li><a href="#" data-go="'+i[0]+'">'+esc(i[1])+'</a></li>'}).join('')+'</ol></nav>'}
function sec(id,t,body){return '<section id="'+id+'"><h2>'+esc(t)+'</h2>'+body+'</section>'}
function evList(ids,cls){if(!ids||!ids.length)return '<p class="note">Связанных событий нет.</p>';return '<ul class="evlist'+(cls?' '+cls:'')+'">'+ids.map(function(id){var e=IDX.events[id];return '<li><a href="#/event/'+id+'">'+esc(e.title)+'</a><span class="d">'+esc(e.date).replace(/\s*([–—-])\s*/,' <br>$1 ')+'</span></li>'}).join('')+'</ul>'}
/* ссылки в тексте: слово целиком, с окончанием */
var LINKS=[
 ['hero/danko','Данко'],
 ['hero/larra','Ларр(?:а|ы|е|у|ой|ою)'],
 ['hero/urvin','Урвин(?:а|у|е|ом)?(?: Одноглаз(?:ый|ого|ому|ым|ом))?'],
 ['hero/korol-zhab','коро(?:ль|ля|лю|лём|лем)[ -]жаб(?:а|ы|у|е|ом|ов)?'],
 ['hero/tritone','молод(?:ой|ого|ому|ым|ом) тритон(?:а|у|е|ом)?'],
 ['hero/hyumar','Хьюмар(?:а|у|е|ом)?'],
 ['hero/vladyka','владык(?:а|и|е|у|ой|ою)'],
 ['hero/pravaya-ruka','прав(?:ая|ой|ую|ою|ого|ый) рук(?:а|и|е|у|ой|ою)'],
 ['hero/starik','старик(?:а|у|е|ом)?'],
 ['hero/fonarshchik','Фонарщик(?:а|у|е|ом)?'],
 ['hero/otshelnik','Отшельник(?:а|у|е|ом)?'],
 ['hero/koroleva','королев(?:а|ы|е|у|ой|ою)(?: дюн)?'],
 ['faction/mertvyaki','мертвяк(?:и|ов|ам|ами|ах|а|у|е|ом)?'],
 ['faction/blednokozhie','бледнокож(?:ие|их|им|ими|ий|ая|его)|уродец|уродц(?:ы|ев|ам|ами|ах|а|у|е|ем)'],
 ['faction/zemnovodnye','земноводн(?:ые|ых|ым|ыми)|болотн(?:ые|ых|ым|ыми)|пресноводн(?:ые|ых|ым|ыми)'],
 ['faction/orly','люд(?:и|ей|ям|ьми)-орл(?:ы|ов|ам|ами)|орл(?:ы|ов|ам|ами|ах)'],
 ['faction/hranitely','хранител(?:и|ей|ям|ями|ях) леса'],
 ['faction/peschanniki','песчанник(?:и|ов|ам|ами|ах)'],
 ['faction/revuny','ревун(?:ы|ов|ам|ами|ах)']];
var LRE=new RegExp('(?:'+LINKS.map(function(l){return '('+l[1]+')'}).join('|')+')(?![а-яёА-ЯЁ])','gi');
var CYR=/[а-яёА-ЯЁ]/;
function linkify(t){var out='',last=0,m;LRE.lastIndex=0;
  while((m=LRE.exec(t))){
    if(m.index>0&&CYR.test(t.charAt(m.index-1))){LRE.lastIndex=m.index+1;continue}
    var gi=0;for(var i=1;i<m.length;i++)if(m[i]){gi=i-1;break}
    out+=esc(t.slice(last,m.index))+'<a href="#/'+LINKS[gi][0]+'">'+esc(m[0])+'</a>';last=m.index+m[0].length;if(m[0].length===0)LRE.lastIndex++}
  return out+esc(t.slice(last))}
function ps(a){return a.map(function(p){return '<p>'+esc(cap(p))+'</p>'}).join('')}
/* ---------- страницы ---------- */

function nf(){return '<h1>Страница не найдена</h1><p><a href="#/">На главную</a></p>'}
var CTN={epochs:'Эпохи',events:'События',factions:'Фракции',heroes:'Герои',figures:'Фигуры'};
var FORD=['lyudi','orly','hranitely','peschanniki','mertvyaki','zemnovodnye','blednokozhie','revuny'];
var CHV={l:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L5 12l7 9M20 3l-7 9 7 9"/></svg>',r:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l7 9-7 9M12 3l7 9-7 9"/></svg>'};
function back(k){return '<a class="back btn" href="#/catalog/'+k+'">'+CHV.l+CTN[k]+'</a>'}
function banner(src,h,k,fav){return '<header class="head">'+back(k)+(fav||'')+img(src,h,'',false)+'<h1>'+esc(h)+'</h1></header>'}
function catMenu(){return '<div class="dd"><button type="button" class="'+(this===1?'btn':'mb')+'" data-dd aria-expanded="false">Каталог ▾</button><div class="drop">'+Object.keys(CTN).map(function(k){return '<a href="#/catalog/'+k+'">'+CTN[k]+'</a>'}).join('')+'</div></div>'}
var P={};
P.home=function(){
  var st=LS.get('magbat.stop',null),sp='';for(var i=0;i<18;i++)sp+='<i style="left:'+(i*53%97)+'%;top:'+(35+i*29%60)+'%;animation-delay:'+(i*.7%7)+'s"></i>';
  return '<div class="home-wrap"><div class="fx" aria-hidden="true"><b></b>'+sp+'</div><h1 class="skip">Magbat онлайн-музей</h1><img class="logo" src="'+imgSrc('logo')+'" alt="Magbat онлайн-музей"><div class="hb">'+
  (st&&st.h&&st.t?'<button type="button" class="btn big" id="cont">Продолжить: '+esc(st.t)+'</button>':'<a class="btn big" href="#/catalog/epochs">Начать с эпох</a>')+'<div class="row">'+catMenu.call(1)+'<a class="btn" href="#/map">Карта</a><a class="btn" href="#/bookmarks">Моя подборка</a><a class="btn" href="#/about">О проекте</a></div></div></div>'};
function slider(label,sl){
  return '<section class="sl" aria-label="'+label+'" aria-roledescription="карусель" tabindex="0"><h1 class="skip">'+label+'</h1><div class="track">'+sl.join('')+'</div><button type="button" class="arr pv" aria-label="Предыдущий слайд">'+CHV.l+'</button><button type="button" class="arr nx" aria-label="Следующий слайд">'+CHV.r+'</button><div class="dots">'+sl.map(function(x,i){return '<button type="button" aria-label="Слайд '+(i+1)+'"'+(x.indexOf('soon')>-1?' class="g"':'')+'></button>'}).join('')+'</div></section>'}
function slide(src,name,sub,text,href){return '<a class="slide" href="'+href+'">'+img(src,name,'',false)+'<span class="info"><span class="ttl">'+esc(name)+'</span><span class="note">'+esc(sub)+'</span>'+(text?'<span>'+esc(text)+'</span>':'')+'</span></a>'}
var SLP={};
function slInit(key){var el=$('.sl'),tr=$('.track',el),ss=tr.children,ds=$('.dots',el).children,n=ss.length,i=SLP[key]||0,x0=null;
  function go(v){i=SLP[key]=(v+n)%n;tr.style.transform='translateX('+(-100*i)+'%)';for(var k=0;k<n;k++){ss[k].classList.toggle('on',k===i);if(k===i)ds[k].setAttribute('aria-current','true');else ds[k].removeAttribute('aria-current')}}
  $('.pv',el).onclick=function(){go(i-1)};$('.nx',el).onclick=function(){go(i+1)};Array.prototype.forEach.call(ds,function(d,k){d.onclick=function(){go(k)}});
  el.onkeydown=function(e){if(e.key==='ArrowLeft')go(i-1);if(e.key==='ArrowRight')go(i+1)};
  el.ontouchstart=function(e){x0=e.touches[0].clientX};el.ontouchend=function(e){var d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(i+(d<0?1:-1))};go(i);el.focus({preventScroll:true})}
var FO=false;
var CAT={ev:'',hf:'',ff:'',fr:'',ft:'',bt:'',so:{events:'chrono',heroes:'faction',figures:'faction',bm:'added'},gr:{events:'none',heroes:'none',figures:'none',bm:'none'}};
var RAR=['Обычная','Редкая','Эпическая','Легендарная','Королевская'];
var SORTS={events:[['chrono','По хронологии'],['name','По названию']],heroes:[['faction','По фракциям'],['name','По названию']],figures:[['faction','По фракциям'],['rarity','По редкости'],['type','По типу'],['name','По названию']],bm:[['added','По порядку добавления'],['name','По названию']]};
var GROUPS={events:[['none','Без группировки'],['era','По эпохам']],heroes:[['none','Без группировки'],['faction','По фракциям']],figures:[['none','Без группировки'],['faction','По фракциям'],['rarity','По редкости'],['type','По типу']],bm:[['none','Без группировки'],['cat','По категориям']]};
function ru(a,b){return String(a).localeCompare(String(b),'ru')}
function ctl(kind,key,label,opts,val,all){
  var o=(all?[['',all]]:[]).concat(opts),cur=o.filter(function(x){return x[0]===val})[0]||o[0];
  return '<div class="fdd"><span>'+label+'</span><div class="dd"><button type="button" class="sel" data-dd aria-expanded="false">'+esc(cur[1])+' ▾</button><div class="drop">'+o.map(function(x){return '<button type="button" data-opt="'+esc(x[0])+'" data-kind="'+kind+'" data-key="'+key+'"'+(x===cur?' aria-current="true"':'')+'>'+esc(x[1])+'</button>'}).join('')+'</div></div></div>'}
function fcol(o){return o.faction?IDX.factions[o.faction].color:GRAY}
function perRow(){var w=window.innerWidth;return w>=1100?5:w>=800?4:w>=560?3:2}
function glints(){var h='',n=Math.random()<.45?0:Math.random()<.7?1:2;while(n--){var r=Math.random,side=r()*4|0,t=15+r()*70,x=side<2?t:(side===2?5:95),y=side<2?(side?90:10):t;h+='<em style="left:'+x.toFixed(0)+'%;top:'+y.toFixed(0)+'%;animation-duration:'+(3+r()*4).toFixed(1)+'s;animation-delay:-'+(r()*6).toFixed(1)+'s"></em>'}return h}
var BASE={"fonarshchik": 232, "hyumar": 200, "koroleva": 214, "mertvec": 218, "totem": 258, "tritone": 245, "urvin": 309};
function shelves(list){var n=perRow(),h='';for(var i=0;i<list.length;i+=n){var r=list.slice(i,i+n);h+='<div class="shelfrow" style="--n:'+n+'"><div class="figs">'+r.map(function(o){return '<a class="fg" style="--fc:'+fcol(o)+'" href="#/figure/'+o.id+'"><span class="glow">'+esc(o.name)+'</span>'+img('cut-'+o.id,o.name).replace('<img','<img style="--k:'+(420/BASE[o.id]).toFixed(3)+'"')+'</a>'}).join('')+'</div><div class="shelf"></div><div class="planks">'+r.map(function(o){return '<span>'+esc(o.rarity)+' · '+esc(o.type)+'</span>'}).join('')+'</div></div>'}return h}
P.catalog=function(p){
  var tab=CTN[p[1]]?p[1]:'epochs';
  if(tab==='epochs')return slider('Эпохи',D.eras.map(function(e){return slide(e.img,e.title,e.period,e.desc,'#/epoch/'+e.id)}).concat(['<div class="slide"><p class="soon">Скоро…</p></div>']));
  if(tab==='factions')return slider('Фракции',FORD.map(function(id){var f=IDX.factions[id];return slide('wide-'+id,f.name,'Земли: '+f.lands,'','#/faction/'+id)}));
  var fo=fOrder(),FI={};fo.forEach(function(f,i){FI[f.id]=i});var fopts=fo.map(function(f){return [f.id,f.name]}).concat([['none','Без фракции']]);
  function fidx(o){return o.faction?FI[o.faction]:99}
  function nm(a,b){return ru(title(a),title(b))}
  var so=CAT.so[tab],gr=CAT.gr[tab],c=ctl('so',tab,'Сортировка',SORTS[tab],so)+ctl('gr',tab,'Группировка',GROUPS[tab],gr),list,cmp,types=[],wrap;
  if(tab==='events'){c+=ctl('f','ev','Эпоха',D.eras.map(function(e){return [e.id,e.title]}),CAT.ev,'Все эпохи');
    list=D.events.filter(function(x){return !CAT.ev||x.era===CAT.ev});cmp=so==='name'?nm:function(a,b){return D.events.indexOf(a)-D.events.indexOf(b)};
    wrap=function(l){return '<div class="grid">'+l.map(function(o){return '<a class="evc" href="#/event/'+o.id+'"><span class="frm" style="--d:-'+(D.events.indexOf(o)*1.7%7).toFixed(1)+'s">'+img(o.img,'')+'<span></span>'+glints()+'</span><span class="glow">'+esc(o.title)+'</span><small>'+esc(o.date)+'</small></a>'}).join('')+'</div>'}}
  else if(tab==='heroes'){c+=ctl('f','hf','Фракция',fopts,CAT.hf,'Все фракции');
    list=D.heroes.filter(function(x){return !CAT.hf||(x.faction||'none')===CAT.hf});cmp=so==='name'?nm:function(a,b){return fidx(a)-fidx(b)||nm(a,b)};
    wrap=function(l){return '<div class="grid">'+l.map(function(o){return '<a class="card" style="--fc:'+(o.faction?fcol(o):'#cfd8e6')+'" href="#/hero/'+o.id+'"><span class="pic">'+img(o.img,'')+'</span><b>'+esc(o.name)+'</b><small>'+esc(o.faction?IDX.factions[o.faction].name:'Без фракции')+'</small></a>'}).join('')+'</div>'}}
  else{D.figures.forEach(function(x){if(types.indexOf(x.type)<0)types.push(x.type)});types.sort(ru);
    c+=ctl('f','ff','Фракция',fopts,CAT.ff,'Все фракции')+ctl('f','fr','Редкость',RAR.map(function(r){return [r,r]}),CAT.fr,'Любая')+ctl('f','ft','Тип',types.map(function(r){return [r,r]}),CAT.ft,'Любой');
    list=D.figures.filter(function(x){return (!CAT.ff||(x.faction||'none')===CAT.ff)&&(!CAT.fr||x.rarity===CAT.fr)&&(!CAT.ft||x.type===CAT.ft)});
    var K={faction:function(a,b){return fidx(a)-fidx(b)},rarity:function(a,b){return RAR.indexOf(a.rarity)-RAR.indexOf(b.rarity)},type:function(a,b){return ru(a.type,b.type)},name:nm};
    cmp=function(a,b){return K[so](a,b)||fidx(a)-fidx(b)||nm(a,b)};wrap=shelves}
  list=list.slice().sort(cmp);
  var order={none:[''],era:D.eras.map(function(e){return e.id}),faction:fo.map(function(f){return f.id}).concat(['none']),rarity:RAR,type:types}[gr];
  var body=order.map(function(g){var l=list.filter(function(o){return gr==='none'||(gr==='era'?o.era:gr==='faction'?(o.faction||'none'):o[gr])===g});if(!l.length)return '';
    return (gr==='none'?'':gr==='faction'?'<h2>'+(g==='none'?'Без фракции':badge(g))+'</h2>':'<h2>'+esc(gr==='era'?IDX.eras[g].title:g)+'</h2>')+wrap(l)}).join('');
  return '<h1>'+CTN[tab]+'</h1><button type="button" class="btn fbtn" data-flt aria-expanded="'+FO+'">Фильтры</button><div class="filters'+(FO?' show':'')+'">'+c+'</div>'+(body||'<p class="note">Под выбранные условия ничего не подошло.</p>')};
function eraRange(e){var i=D.eras.indexOf(e);return [i?40000:0,i?D.maxDay:39975]}
function eraMini(e,d){var ids=D.events.filter(function(x){return x.era===e.id&&x.start<=d}).map(function(x){return x.id});return mini(d,{day:d,events:ids,label:'Карта эпохи, день '+d+'. Открыть большую карту'})}
P.epoch=function(p){
  var e=IDX.eras[p[1]];if(!e)return nf();var i=D.eras.indexOf(e),pr=D.eras[i-1],nx=D.eras[i+1],r=eraRange(e);
  var evs=D.events.filter(function(x){return x.era===e.id}).map(function(x){return x.id});
  function nb(o,left){var c=(left?CHV.l:'')+'<span>'+(o?esc(o.title):'нет')+'</span>'+(left?'':CHV.r);return '<div><h3>'+(left?'Предыдущая эпоха':'Следующая эпоха')+'</h3>'+(o?'<a class="btn" href="#/epoch/'+o.id+'">'+c+'</a>':'<button type="button" class="btn" disabled>'+c+'</button>')+'</div>'}
  return banner(e.img,e.title,'epochs')+'<div class="band"><div class="wrap wide"><div class="cen"><p>'+esc(e.desc)+'</p><p class="note">Эпоха '+e.n+' из '+D.eras.length+' · '+esc(e.period)+'</p><div class="pn2">'+nb(pr,true)+nb(nx)+'</div></div>'+
  '<div class="two"><div><h2>Карта эпохи</h2><div id="em" data-e="'+e.id+'">'+eraMini(e,e.mapDay)+'</div>'+OPEN+'<input id="er" type="range" min="'+r[0]+'" max="'+r[1]+'" step="25" value="'+e.mapDay+'" aria-label="День на карте эпохи"><div class="note" id="erd">День '+fmt(e.mapDay)+'</div></div><div><h2>События эпохи</h2>'+evList(evs)+'</div></div></div></div>'+
  '<div class="wrap"><div class="col"><h2 class="mid">История эпохи</h2>'+tocBlock(e.chapters.map(function(c){return [c.id,c.title]}))+e.chapters.map(function(c){return sec(c.id,c.title,(c.events.length?chapterMap(c):'')+c.paras.map(function(t){return '<p>'+linkify(t)+'</p>'}).join(''))}).join('')+'</div></div>'};
function chapterMap(c){var f=IDX.events[c.events[0]];return mini(f.start,{events:c.events,label:'Карта событий главы «'+c.title+'»',cls:'chmap'})+'<p class="cap">События главы: '+c.events.map(function(id){return A('event',id)}).join(', ')+'. Нажмите на карту, чтобы открыть большую.</p>'}
P.event=function(p){
  var e=IDX.events[p[1]];if(!e)return nf();var ep=IDX.eras[e.era],ch=null;ep.chapters.forEach(function(c){if(c.events.indexOf(e.id)>-1)ch=c});
  function nav(ids,left){return '<div><h3>'+(left?'Предыдущие события':'Следующие события')+'</h3>'+(ids.length?ids.map(function(id){return '<a class="btn" href="#/event/'+id+'">'+(left?CHV.l:'')+'<span>'+esc(IDX.events[id].title)+'</span>'+(left?'':CHV.r)+'</a>'}).join(''):'<button type="button" class="btn" disabled>'+(left?CHV.l:'')+'<span>нет</span>'+(left?'':CHV.r)+'</button>')+'</div>'}
  return banner(e.img,e.title,'events',favBtn('event',e.id))+'<div class="band"><div class="wrap"><div class="facts">'+
   fact('Категория','<a href="#/catalog/events">Событие</a>')+fact('Эпоха',A('epoch',ep.id))+fact(e.start===e.end?'Дата':'Период',esc(e.date))+fact('Место',esc(e.place))+fact('Участники (фракции)',e.factions.length?e.factions.map(badge).join(''):'—')+fact('Участники (герои)',links('hero',e.heroes))+'</div><div class="pn2">'+nav(e.prev||[],true)+nav(e.next||[])+'</div>'+
   '<h2 class="cen">Место на карте</h2>'+mini(e.start,{events:[e.id],day:e.start,ev:e.id,label:'Показать место события на большой карте'})+OPEN+'</div></div><div class="wrap col">'+sec('s1','Что произошло','<p>'+esc(e.summary)+'</p>'+(ch?'<p class="note">Подробнее в летописи: <a href="#/epoch/'+ep.id+'/'+ch.id+'">глава «'+esc(ch.title)+'»</a></p>':''))+sec('s2','Итог','<p>'+esc(e.result)+'</p>')+'</div>'};
var CARS=[{day:300,t:'Раскол'},{day:40300,t:'Нашествие на Трёхречье'},{day:40450,t:'Увядание'}];
function carSlide(fid,i){var c=CARS[i];return mini(c.day,{focus:fid,day:c.day,label:'Территории: '+c.t+', день '+c.day+'. Открыть большую карту'})}
function carCap(i){var c=CARS[i];return esc(c.t)+' (День '+fmt(c.day)+')'}
P.faction=function(p){
  var f=IDX.factions[p[1]];if(!f)return nf();
  var lead=f.leaders.map(function(l){return l.h?A('hero',l.h)+(l.n?' ('+esc(l.n)+')':''):esc(l.t)}).join(', ');
  return banner('wide-'+f.id,f.name,'factions',favBtn('faction',f.id))+'<div class="band"><div class="wrap wide"><div class="facts">'+
   fact('Категория','<a href="#/catalog/factions">Фракция</a>')+fact('Цвет для обозначения','<span class="sw" style="background:'+f.color+'"></span>'+f.color)+fact('Земли',esc(f.lands))+fact('Соседи',links('faction',f.neighbors))+fact('Лидеры',lead||'—')+fact('Герои',links('hero',f.heroes))+fact('Знак',esc(f.sign))+'</div>'+
   '<div class="two"><div id="car" data-f="'+f.id+'"><h2>Территория по эпохам</h2><div class="carbox"><div id="carv">'+carSlide(f.id,0)+'</div><button type="button" class="prev" aria-label="Предыдущая карта">'+CHV.l+'</button><button type="button" class="next" aria-label="Следующая карта">'+CHV.r+'</button><div class="dots">'+CARS.map(function(c,i){return '<button type="button" aria-label="'+c.t+'"'+(i?'':' aria-current="true"')+'></button>'}).join('')+'</div></div>'+OPEN+'<p class="cen" id="carc">'+carCap(0)+'</p></div><div><h2>События</h2>'+evList(f.events)+'</div></div></div></div>'+
   '<div class="wrap col"><h2 class="mid">Информация о фракции</h2>'+tocBlock(f.sections.map(function(s,i){return ['fs'+i,s.t]}))+f.sections.map(function(s,i){return sec('fs'+i,s.t,ps(s.p))}).join('')+'</div>'};
P.hero=function(p){
  var h=IDX.heroes[p[1]];if(!h)return nf();
  var evs=h.events;
  return '<div class="port"><div class="pi">'+back('heroes')+'<h1>'+esc(h.name)+'</h1>'+fact('Категория','Герой')+fact('Фракция',h.faction?badge(h.faction):'Нет')+
   fact('Родственники',esc(cap(h.relatives)))+fact('Статус',esc(h.status))+fact('Фигура',h.figure?A('figure',h.figure):'—')+'</div><div class="pp">'+img(h.img,h.name,'',false)+favBtn('hero',h.id)+'</div></div><div class="wrap col">'+
   '<h2 class="mid">События героя</h2>'+evList(evs,evs.length>5?'multi':'')+'<div><h2 class="mid">Информация</h2>'+h.sections.map(function(s){return sec('h'+D.heroes.indexOf(h)+esc(s.t),s.t,ps(s.p))}).join('')+(h.note?'<p class="note">'+esc(h.note)+'</p>':'')+'</div></div>'};
var ABI={hyumar:['hyumar'],totem:['totem'],tritone:['tritone'],koroleva:['koroleva-1','koroleva-2'],urvin:['urvin-1','urvin-2']};
P.figure=function(p){
  var f=IDX.figures[p[1]];if(!f)return nf();
  var ab=f.abilities.length?'<div><h2>Способности</h2><div class="ab"><div class="abi" role="tablist" aria-orientation="vertical">'+f.abilities.map(function(a,i){return '<button type="button" role="tab" data-ab="'+i+'" aria-selected="'+!i+'" aria-label="'+esc(a.name)+'">'+img('ab-'+(ABI[f.id]||[])[i],'')+'</button>'}).join('')+'</div>'+f.abilities.map(function(a,i){return '<div class="panel abd" role="tabpanel"'+(i?' hidden':'')+'><strong>'+esc(a.name)+'</strong> <span class="note">('+esc(a.kind)+')</span><p>'+esc(cap(a.text))+'</p></div>'}).join('')+'</div></div>':'';
  return '<div class="port"><div class="pi">'+back('figures')+'<h1>'+esc(f.name)+'</h1><p>'+esc(cap(f.text||'—'))+'</p>'+fact('Герой',f.hero?A('hero',f.hero):(f.id==='totem'?'Нет (создан Правой рукой)':'Нет'))+fact('Фракция',f.faction?badge(f.faction):'Нет')+fact('Редкость',esc(f.rarity))+fact('Тип',esc(f.type))+'</div><div class="pp">'+img(f.img,'Фигура: '+f.name,'',false)+'</div></div><div class="wrap"><div class="two"><div><h2>Характеристики</h2>'+Object.keys(f.stats).map(function(k){return fact(esc(k),esc(f.stats[k]))}).join('')+'</div>'+ab+'</div></div>'};
/* ---------- о проекте ---------- */
P.about = function () {return '<div class="col"><h1 class="cen">О проекте</h1><h2>Авторство</h2><p>Учебный проект «Онлайн-музей» по вселенной игры Magbat (курс ППИ). Автор проекта и лора: Астанаев Марк Романович (ИТД-11М). Сайт сделан с помощью ИИ (Claude, модель Sonnet 5.5).</p>' +
 '<h2>Источники и лицензии</h2><ul class="list"><li>Лор, названия, события и персонажи придуманы автором проекта; часть описаний дописана с помощью ИИ.</li><li>Изображения созданы с помощью ИИ (Max, GPT); использованы в учебных целях.</li><li>Образы Ларры и Данко навеяны рассказом М. Горького «Старуха Изергиль».</li><li>Реальные персональные данные на сайте не используются.</li><li>Шрифт заголовков Forum (© Denis Masharov), лицензия SIL Open Font License 1.1.</li></ul>' +
 '<h2>Пометка</h2><p>Все персонажи, народы и события вымышлены, любые совпадения случайны.</p></div>'};
/* ---------- подборка ---------- */
function bmFields(t,o){
  var f=[];
  if(t==='event'){f=[[o.start===o.end?'Дата':'Период',o.date],['Эпоха',IDX.eras[o.era].title],['Место',o.place],['Что произошло',o.summary],['Итог',o.result]]}
  else if(t==='faction'){f=[['Земли',o.lands]].concat(o.sections.map(function(s){return [s.t,s.p[0]]}))}
  else if(t==='hero'){f=[['Фракция',o.faction?IDX.factions[o.faction].name:'Нет'],['Статус',o.status]].concat(o.sections.map(function(s){return [s.t,s.p[0]]}))}
  else if(t==='epoch'){f=[['Период',o.period],['Описание',o.desc]]}
  else if(t==='figure'){f=[['Редкость',o.rarity],['Тип',o.type],['Описание',o.text]]}
  return f.filter(function(x){return x[1]&&x[1]!=='—'})}

var SEL={},undo=null;
function pic(t,o){return t==='faction'?o.crest:o.img}
P.bookmarks=function(){
  var CL={event:'Событие',faction:'Фракция',hero:'Герой'};
  var items=marks().map(function(k){var a=k.split('/');return {k:k,t:a[0],id:a[1],o:get(a[0],a[1])}}).filter(function(x){return x.o&&(!CAT.bt||x.t===CAT.bt)});
  if(CAT.so.bm==='name')items.sort(function(a,b){return ru(title(a.o),title(b.o))});
  if(CAT.gr.bm==='cat')items.sort(function(a,b){return ru(TYPES[a.t],TYPES[b.t])});
  var u=undo?'<div class="row"><button type="button" class="btn" id="un">Отменить удаление</button></div>':'';
  if(!marks().length)return '<h1>Моя подборка</h1><p>Подборка пуста. Откройте событие, фракцию или героя и нажмите «В подборку».</p>'+u;
  var head='',cards=items.map(function(x){var g='';if(CAT.gr.bm==='cat'&&head!==x.t){head=x.t;g='<h2 style="grid-column:1/-1;margin:0">'+TYPES[x.t]+'</h2>'}
    var c=x.t==='faction'?x.o.color:x.t==='hero'?(x.o.faction?fcol(x.o):'#cfd8e6'):'#4DA3FF';
    return g+'<div class="card bm" style="--fc:'+c+'"><div class="bar"><label><input type="checkbox" data-sel="'+x.k+'"'+(SEL[x.k]?' checked':'')+'>Выбрать</label><button type="button" class="rm" data-fav="'+x.k+'" aria-label="Убрать из подборки">✕</button></div><a href="#/'+x.k+'"><span class="pic">'+img(pic(x.t,x.o),'')+'</span><b>'+esc(title(x.o))+'</b><small>'+TYPES[x.t]+'</small></a></div>'}).join('');
  var n=items.filter(function(x){return SEL[x.k]}).length;
  return '<h1>Моя подборка</h1><p class="note">Сохранено в этом браузере.</p><button type="button" class="btn fbtn" data-flt aria-expanded="'+FO+'">Фильтры</button><div class="filters'+(FO?' show':'')+'">'+ctl('so','bm','Сортировка',SORTS.bm,CAT.so.bm)+ctl('gr','bm','Группировка',GROUPS.bm,CAT.gr.bm)+ctl('f','bt','Категория',Object.keys(CL).map(function(t){return [t,CL[t]]}),CAT.bt,'Все')+'</div><div class="acts">'+[['Выбор',[['all','Все'],['none','Снять']]],['Скачать',[['dla','Всё'],['dl','Выбранное ('+n+')']]],['Копировать',[['cp','Как текст']]],['Удалить',[['dsel','Выбранное'],['del','Всё']]]].map(function(g){return '<div><span class="note">'+g[0]+'</span>'+g[1].map(function(b){return '<button type="button" class="btn'+(g[0]==='Удалить'?' red':'')+'" id="'+b[0]+'"'+(!n&&(b[0]==='dsel'||b[0]==='none')?' disabled':'')+'>'+b[1]+'</button>'}).join('')+'</div>'}).join('')+'</div>'+u+'<div class="grid">'+cards+'</div>'};
function bmText(onlySel){var ks=Array.prototype.map.call(main.querySelectorAll('[data-sel]'),function(c){return c.getAttribute('data-sel')});var s=ks.filter(function(k){return SEL[k]});if(onlySel&&s.length)ks=s;
  return 'Моя подборка. Magbat онлайн-музей\n\n'+ks.map(function(k){var a=k.split('/'),o=get(a[0],a[1]);return '['+TYPES[a[0]]+'] '+title(o)+'\n'+bmFields(a[0],o).map(function(f){return '    '+f[0]+': '+cap(f[1])}).join('\n')+'\n'}).join('\n')}
function save(t){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));a.download='moya-podborka.txt';document.body.appendChild(a);a.click();a.remove()}
function rerender(){restore=window.pageYOffset;render()}
function selSync(){var n=main.querySelectorAll('[data-sel]:checked').length;$('#dl').textContent='Выбранное ('+n+')';$('#dsel').disabled=$('#none').disabled=!n}
function bmInit(){function on(id,f){var b=$('#'+id);if(b)b.onclick=f}
  Array.prototype.forEach.call(main.querySelectorAll('[data-sel]'),function(c){c.onchange=function(){SEL[c.getAttribute('data-sel')]=c.checked;selSync()}});
  on('all',function(){Array.prototype.forEach.call(main.querySelectorAll('[data-sel]'),function(c){SEL[c.getAttribute('data-sel')]=c.checked=true});selSync()});
  on('dla',function(){var keep=SEL;SEL={};save(bmText(false));SEL=keep});on('dl',function(){save(bmText(true))});
  on('cp',function(){var t=bmText(true),b=$('#cp'),a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');b.textContent='Скопировано'}catch(e){}a.remove()});
  on('none',function(){SEL={};Array.prototype.forEach.call(main.querySelectorAll('[data-sel]'),function(c){c.checked=false});selSync()});
  on('dsel',function(){undo=marks();LS.set('magbat.bookmarks',undo.filter(function(k){return !SEL[k]}));SEL={};rerender()});
  on('del',function(){undo=marks();LS.set('magbat.bookmarks',[]);rerender();setTimeout(function(){undo=null;var b=$('#un');if(b)b.remove()},6000)});
  on('un',function(){LS.set('magbat.bookmarks',undo);undo=null;rerender()})}
function carInit(){var car=$('#car');if(!car)return;var fid=car.getAttribute('data-f'),i=0;
  function show(n){i=(n+CARS.length)%CARS.length;$('#carv').innerHTML=carSlide(fid,i);$('#carc').textContent=carCap(i);Array.prototype.forEach.call(car.querySelectorAll('.dots button'),function(d,k){if(k===i)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current')})}
  Array.prototype.forEach.call(car.querySelectorAll('.dots button'),function(d,k){d.onclick=function(){show(k)}});
  $('.prev',car).onclick=function(){show(i-1)};$('.next',car).onclick=function(){show(i+1)}}
var SEARCH=[];['epoch','event','faction','hero','figure'].forEach(function(t){D[COLL[t]].forEach(function(o){SEARCH.push({t:title(o),y:TYPES[t],r:'#/'+t+'/'+o.id,k:title(o).toLowerCase()})})});
var SVGI=ico('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4');
function shell(home,cur){
  hdr.hidden=home;document.body.classList.toggle('home',home);if(home){hdr.innerHTML='';return}
  function l(k,t){return '<a href="#/'+k+'"'+(cur===k?' aria-current="page"':'')+'>'+t+'</a>'}
  hdr.innerHTML='<a class="brand" href="#/" aria-label="На главную"><img src="'+imgSrc('logo')+'" alt="Magbat онлайн-музей"></a><div class="search" id="sw"><input id="q" type="search" placeholder="Поиск по названию" aria-label="Поиск по названию" autocomplete="off"><button type="button" class="icb" id="sx" aria-label="Закрыть поиск">'+IC.x+'</button><ul class="results" id="res" hidden></ul></div><button type="button" class="icb" id="so" aria-label="Поиск">'+SVGI+'</button><button type="button" class="icb" id="bg" aria-label="Меню">'+IC.menu+'</button><nav id="nav" aria-label="Основное меню">'+catMenu()+l('map','Карта')+l('bookmarks','Моя подборка')+l('about','О проекте')+'</nav>';
  if(cur==='catalog'||COLL[cur])$('.mb',hdr).setAttribute('aria-current','true');
  var q=$('#q'),res=$('#res'),sw=$('#sw');
  q.oninput=function(){var v=q.value.trim().toLowerCase(),o=SEARCH.filter(function(s){return s.k.indexOf(v)>-1}).slice(0,8);res.hidden=!v;res.innerHTML=o.length?o.map(function(s){return '<li><a href="'+s.r+'">'+esc(s.t)+'<small>'+s.y+'</small></a></li>'}).join(''):'<li class="note">Ничего не найдено</li>'};
  q.onkeydown=function(e){var a=$('a',res);if(e.key==='Enter'&&a)location.hash=a.getAttribute('href')};
  $('#so').onclick=function(){sw.classList.add('open');q.focus()};$('#sx').onclick=function(){sw.classList.remove('open')};
  $('#bg').onclick=function(){$('#nav').classList.toggle('open')};
}
function place(d){var m=$('.drop',d);if(!m)return;d.classList.remove('up');var r=d.getBoundingClientRect(),h=m.offsetHeight;if(h&&r.bottom+h>window.innerHeight&&r.top>h)d.classList.add('up')}
document.addEventListener('mouseover',function(e){var d=e.target.closest('.dd');if(d&&!d.contains(e.relatedTarget))place(d)});
function closeMenus(){Array.prototype.forEach.call(document.querySelectorAll('.open'),function(x){x.classList.remove('open')});var r=$('#res');if(r)r.hidden=true;Array.prototype.forEach.call(document.querySelectorAll('[data-dd]'),function(x){x.setAttribute('aria-expanded','false')});hideCard()}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenus();
  var b=e.target.closest&&e.target.closest('[data-ab]');if(b&&/Arrow(Up|Down)/.test(e.key)){e.preventDefault();var l=b.parentNode.children,n=(+b.getAttribute('data-ab')+(e.key==='ArrowDown'?1:l.length-1))%l.length;l[n].focus();l[n].click()}});
document.addEventListener('click',function(e){
  var t=e.target,b,d=t.closest('[data-dd]');
  if((b=t.closest('[data-opt]'))){var kd=b.getAttribute('data-kind'),ky=b.getAttribute('data-key'),v=b.getAttribute('data-opt');if(kd==='f')CAT[ky]=v;else CAT[kd][ky]=v;b.blur();rerender();return}
  if(t.closest('[data-flt]')){FO=!FO;$('.filters').classList.toggle('show',FO);t.setAttribute('aria-expanded',FO);return}
  if(d){var box=d.parentNode,o=!box.classList.contains('open');box.classList.toggle('open',o);d.setAttribute('aria-expanded',o);if(o)place(box);return}
  if(!t.closest('#hdr'))closeMenus();
  if((b=t.closest('[data-fav]'))){var k=b.getAttribute('data-fav'),m=marks(),i=m.indexOf(k);if(i>-1)m.splice(i,1);else m.push(k);LS.set('magbat.bookmarks',m);if(route().p[0]==='bookmarks'){delete SEL[k];rerender()}else{b.textContent=i<0?'★ В подборке':'☆ В подборку';b.setAttribute('aria-pressed',i<0)}return}
  if((b=t.closest('[data-ab]'))){var n=+b.getAttribute('data-ab');Array.prototype.forEach.call(main.querySelectorAll('[data-ab]'),function(x,i){x.setAttribute('aria-selected',i===n)});Array.prototype.forEach.call(main.querySelectorAll('.abd'),function(x,i){x.hidden=i!==n});return}
  if((b=t.closest('[data-go]'))){e.preventDefault();var el=document.getElementById(b.getAttribute('data-go'));if(el)el.scrollIntoView();return}
  if(t.closest('[data-skip]')){e.preventDefault();main.focus()}
  if(t.id==='cont'){var s=LS.get('magbat.stop',null);restore=s.y||0;location.hash=s.h}
});
/* всплывающие карточки у ссылок в тексте */
var card=null,ct;
function hideCard(){clearTimeout(ct);if(card){card.remove();card=null}}
if(window.matchMedia('(hover:hover)').matches){
  document.addEventListener('mouseover',function(e){var a=e.target.closest('main p a[href^="#/"]:not(.btn),main li a[href^="#/"]');if(!a)return;var p=a.getAttribute('href').slice(2).split('/'),o=(p[0]==='hero'||p[0]==='faction'||p[0]==='event')&&get(p[0],p[1]);if(!o)return;hideCard();
    ct=setTimeout(function(){var r=a.getBoundingClientRect();card=document.createElement('div');card.className='tipc';card.innerHTML=img(p[0]==='faction'?'wide-'+o.id:o.img,'','',false)+'<b>'+esc(title(o))+'</b><br><small>'+TYPES[p[0]]+'</small>';document.body.appendChild(card);card.style.left=Math.max(8,Math.min(r.left,window.innerWidth-240))+'px';var c=card,put=function(){c.style.top=Math.max(8,r.bottom+c.offsetHeight+8>window.innerHeight?r.top-c.offsetHeight-8:r.bottom+8)+'px'};put();var im=c.querySelector('img');if(im)im.onload=put},250)});
  document.addEventListener('mouseout',function(e){if(e.target.closest('a'))hideCard()});window.addEventListener('scroll',hideCard)}
/* рамки кнопок: рисуются целиком под размер кнопки, цвет и толщина внутренней линии заданы в css/style.css */
function frame(b){
  var W=b.offsetWidth,H=b.offsetHeight;if(!W||!H)return;
  var cs=getComputedStyle(b),iw=parseFloat(cs.getPropertyValue('--frame-inner-width'))||1,k=H/259,
      left=!!b.querySelector(':scope>svg:first-child'),right=!!b.querySelector(':scope>span+svg'),mid=H/2,t=30*k,u=H-t;
  function n(v){return Math.round(v*100)/100}
  function url(g){return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" fill="none" stroke="#000">'+g+'</svg>')+'")'}
  var r=Math.max(0,(parseFloat(cs.borderTopLeftRadius)||8)-.75);
  var outer='<rect x=".75" y=".75" width="'+(W-1.5)+'" height="'+(H-1.5)+'" rx="'+n(r)+'" stroke-width="1.5"/>';
  function dot(x){return '<circle cx="'+n(x)+'" cy="'+mid+'" r="'+n(22*k)+'" fill="#000" stroke="none"/>'}
  if(!left)outer+=dot(38*k);if(!right)outer+=dot(W-38*k);
  var R=right?'L'+n(W-82*k)+' '+n(t)+'L'+n(W-18*k)+' '+mid+'L'+n(W-82*k)+' '+n(u):'L'+n(W-22*k)+' '+n(t)+'L'+n(W-87*k)+' '+mid+'L'+n(W-22*k)+' '+n(u);
  var d=left?'M'+n(82*k)+' '+n(t)+R+'L'+n(82*k)+' '+n(u)+'L'+n(18*k)+' '+mid+'Z':'M'+n(21*k)+' '+n(t)+R+'L'+n(21*k)+' '+n(u)+'L'+n(86*k)+' '+mid+'Z';
  b.style.setProperty('--fo',url(outer));b.style.setProperty('--fi',url('<path d="'+d+'" stroke-width="'+iw+'"/>'));
}
var RO=window.ResizeObserver?new ResizeObserver(function(l){l.forEach(function(x){frame(x.target)})}):null;
function frames(){Array.prototype.forEach.call(document.querySelectorAll('.btn:not([data-fr])'),function(b){b.setAttribute('data-fr','');frame(b);if(RO)RO.observe(b,{box:'border-box'})})}
new MutationObserver(frames).observe(document.body,{childList:true,subtree:true});
var tt=$('#totop');
function topCheck(){var s=window.pageYOffset>window.innerHeight*.5;tt.classList.toggle('show',s);tt.tabIndex=s?0:-1}
tt.onclick=function(){window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
window.addEventListener('scroll',topCheck);
var rm=document.createElement('style');rm.textContent='@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.fx{display:none}}';document.head.appendChild(rm);
/* ---------- большая карта ---------- */
function tickLeft(v){var f=v/D.maxDay;return 'calc('+(f*100)+'% + '+((0.5-f)*22)+'px)'}
P.map=function(p){
  var ev=p[2]&&IDX.events[p[2]],day=ev?ev.start:(p[1]&&!isNaN(+p[1])?+p[1]:300);
  var starts=[];D.events.forEach(function(e){if(starts.indexOf(e.start)<0)starts.push(e.start)});
  var ticks=starts.map(function(s){return '<span class="tick'+(s===0||s===40000?' ep':'')+'" style="left:'+tickLeft(s)+'"></span>'}).join('');
  var order=fOrder();
  var leg=order.map(function(f){return badge(f.id)}).join('');
  return '<h1>Карта</h1>'+
   '<div class="vpwrap" id="vpw"><div class="vp" id="vp" tabindex="0" aria-label="Карта: перетаскивайте и масштабируйте"><div class="zoomb"><button type="button" id="zi" aria-label="Приблизить">'+IC.plus+'</button><button type="button" id="zo" aria-label="Отдалить">'+IC.minus+'</button><button type="button" id="zr" aria-label="Показать карту целиком">'+IC.reset+'</button></div><div class="inner" id="inner"><img src="'+imgSrc('map')+'" alt="Карта острова: северо-запад заснежен, на севере горы, на востоке дремучий лес, на юге пески, на юго-западе чёрные скалы и болота" draggable="false"></div><div class="hint" id="hint">Для масштабирования используйте Ctrl + колёсико мыши</div></div><div class="legend lg-over" aria-label="Цвета фракций">'+leg+'</div><div class="tip" id="tip" hidden></div></div>'+
   '<p class="note">Зоны окрашены в цвета фракций; красные метки показывают места событий. Нажмите на зону или метку.</p><div class="mapctl"><label for="day"><strong id="dl2" class="dl"></strong></label>'+
   '<div class="rangebox"><input id="day" type="range" min="0" max="'+D.maxDay+'" step="25" value="'+day+'">'+ticks+'<button type="button" class="elab" id="e1" style="left:0">Раскол</button><button type="button" class="elab r" id="e2">Увядание</button></div>'+
   '<div class="row"><button type="button" class="btn sm" id="pv">'+CHV.l+'<span>Предыдущее событие</span></button><button type="button" class="btn sm" id="nx"><span>Следующее событие</span>'+CHV.r+'</button></div></div>'+
   '<div class="legend lg-under" aria-label="Цвета фракций">'+leg+'</div><div id="mi" class="panel" style="margin-top:12px"></div>'};
function zoneOfFaction(fid){var z='Z6';Object.keys(D.snapshots[1].owners).forEach(function(k){if(D.snapshots[1].owners[k].f===fid)z=k});return z}
function mapInit(p){
  var starts=D.events.map(function(e){return e.start});
  var vp=$('#vp'),inner=$('#inner'),rng=$('#day'),wrap=$('#vpw'),tip=$('#tip'),hint=$('#hint'),st={z:0,x:0,y:0,min:1},ev=p[2]&&IDX.events[p[2]];
  function fit(){var w=vp.clientWidth,h=vp.clientHeight,was=st.z<=st.min*1.001;inner.style.width=w+'px';inner.style.height=(w*3278/4096)+'px';st.min=Math.min(1,h/(w*3278/4096));if(was||st.z<st.min)st.z=st.min;clamp();apply()}
  function clamp(){var w=vp.clientWidth,h=vp.clientHeight,iw=w*st.z,ih=w*3278/4096*st.z;st.x=iw<=w?(w-iw)/2:Math.min(0,Math.max(w-iw,st.x));st.y=ih<=h?(h-ih)/2:Math.min(0,Math.max(h-ih,st.y))}
  function apply(){inner.style.transform='translate('+st.x+'px,'+st.y+'px) scale('+st.z+')';inner.style.setProperty('--z',st.z);vp.style.touchAction=st.z>st.min*1.001?'none':'pan-y'}
  function zoomAt(f,cx,cy){var nz=Math.min(4,Math.max(st.min,st.z*f));f=nz/st.z;st.x=cx-(cx-st.x)*f;st.y=cy-(cy-st.y)*f;st.z=nz;clamp();apply()}
  function draw(){var d=+rng.value,e=eraOf(d),s=snap(d);
    rng.style.setProperty('--p',(d/D.maxDay*100)+'%');
    $('#pv').disabled=!starts.some(function(x){return x<d});$('#nx').disabled=!starts.some(function(x){return x>d});
    $('#dl2').textContent='День '+fmt(d)+' · Эпоха «'+e.title+'»';
    var cur=-1;D.events.forEach(function(x){if(x.start<=d&&x.start>cur)cur=x.start});
    var mk=D.events.filter(function(x){return x.start<=d}).map(function(x){return x.points.map(function(pt){return '<a class="mk'+(x.start===cur?'':' old')+(ev&&ev.id===x.id?' hl':'')+'" href="#/event/'+x.id+'" data-ev="'+x.id+'" style="left:'+pt[0]*100+'%;top:'+pt[1]*100+'%" aria-label="'+esc(x.title+', '+x.date)+'"></a>'}).join('')}).join('');
    var old=inner.querySelectorAll('svg,.mk');for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
    inner.insertAdjacentHTML('beforeend',zonesSVG(d,null,true)+mk);
    var own=D.zoneOrder.map(function(z){var o=s.owners[z];return '<li><strong>'+esc(D.zones[z].name)+':</strong> '+(o.f?A('faction',o.f)+(o.note?' <span class="note">('+esc(o.note)+')</span>':'')+(o.contested?' · спорная':''):'ничья земля')+'</li>'}).join('');
    $('#mi').innerHTML='<ul class="list">'+own+'</ul>';hideTip()}
  /* подсказки при наведении на метку или территорию */
  function tipHTML(t){var m=t.getAttribute('data-ev');
    if(m){var x=IDX.events[m];return '<strong>'+esc(x.title)+'</strong><small>'+esc(x.date)+' · '+esc(x.place)+'</small>'}
    var z=t.getAttribute('data-z');if(z){var o=snap(+rng.value).owners[z];return '<strong>'+esc(D.zones[z].name)+'</strong><small>'+esc(IDX.factions[o.f].name+(o.note?' ('+o.note+')':''))+'</small>'}
    return ''}
  function showTip(t,x,y){var h=tipHTML(t);if(!h){hideTip();return}tip.innerHTML=h;tip.hidden=false;var w=wrap.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight,tx=x-w.left+14,ty=y-w.top+16;
    if(tx+tw>w.width-6)tx=x-w.left-tw-14;if(ty+th>w.height-6)ty=y-w.top-th-14;tip.style.left=Math.max(4,tx)+'px';tip.style.top=Math.max(4,ty)+'px'}
  function hideTip(){tip.hidden=true}
  wrap.addEventListener('mousemove',function(e){if(drag&&moved)return;var t=e.target.closest('.mk,polygon.z');if(t&&vp.contains(t))showTip(t,e.clientX,e.clientY);else hideTip()});
  wrap.addEventListener('mouseleave',hideTip);
  wrap.addEventListener('focusin',function(e){var t=e.target.closest('.mk');if(t){var r=t.getBoundingClientRect();showTip(t,r.right,r.bottom)}});
  wrap.addEventListener('focusout',hideTip);
  rng.addEventListener('input',draw);
  function jump(v){rng.value=v;draw()}
  $('#e1').onclick=function(){jump(0)};$('#e2').onclick=function(){jump(40000)};
  var starts=D.events.map(function(x){return x.start}).filter(function(v,i,a){return a.indexOf(v)===i}).sort(function(a,b){return a-b});
  $('#pv').onclick=function(){var d=+rng.value,t=null;starts.forEach(function(v){if(v<d)t=v});jump(t===null?0:t)};
  $('#nx').onclick=function(){var d=+rng.value,t=null;for(var i=starts.length-1;i>=0;i--)if(starts[i]>d)t=starts[i];jump(t===null?D.maxDay:t)};
  $('#zi').onclick=function(){zoomAt(1.5,vp.clientWidth/2,vp.clientHeight/2)};$('#zo').onclick=function(){zoomAt(1/1.5,vp.clientWidth/2,vp.clientHeight/2)};$('#zr').onclick=function(){st.z=st.min;st.x=0;st.y=0;clamp();apply()};
  /* масштаб — только с Ctrl (или ⌘); обычная прокрутка листает страницу и показывает подсказку */
  var hintT;
  vp.addEventListener('wheel',function(e){
    if(e.ctrlKey||e.metaKey){e.preventDefault();var r=vp.getBoundingClientRect(),f=Math.exp(-e.deltaY*(e.deltaMode===1?.08:.0025));zoomAt(Math.min(2,Math.max(.5,f)),e.clientX-r.left,e.clientY-r.top);hideTip()}
    else{hint.classList.add('show');clearTimeout(hintT);hintT=setTimeout(function(){hint.classList.remove('show')},1100)}
  },{passive:false});
  vp.addEventListener('keydown',function(e){var s=60;if(e.key==='+'||e.key==='=')zoomAt(1.3,vp.clientWidth/2,vp.clientHeight/2);else if(e.key==='-')zoomAt(1/1.3,vp.clientWidth/2,vp.clientHeight/2);else if(e.key==='ArrowLeft')st.x+=s;else if(e.key==='ArrowRight')st.x-=s;else if(e.key==='ArrowUp')st.y+=s;else if(e.key==='ArrowDown')st.y-=s;else return;e.preventDefault();clamp();apply()});
  /* мышь: перетаскивание */
  var drag=null,moved=false;
  vp.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('.zoomb'))return;drag={x:e.clientX,y:e.clientY};moved=false});
  vp.addEventListener('pointermove',function(e){if(!drag||e.pointerType!=='mouse')return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved&&Math.abs(dx)+Math.abs(dy)>4){moved=true;vp.classList.add('dragging');hideTip();try{vp.setPointerCapture(e.pointerId)}catch(x){}}
    if(moved){st.x+=dx;st.y+=dy;drag={x:e.clientX,y:e.clientY};clamp();apply()}});
  function up(){drag=null;vp.classList.remove('dragging')}
  vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
  vp.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false;return}var z=e.target.closest('polygon.z');if(z)location.hash='#/faction/'+z.getAttribute('data-f')},true);
  /* сенсорный экран: два пальца — масштаб и перемещение; один палец — прокрутка страницы (а при увеличении — перемещение карты) */
  var tch=null;
  function td(e){var a=e.touches[0],b=e.touches[1];return {d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),cx:(a.clientX+b.clientX)/2,cy:(a.clientY+b.clientY)/2}}
  vp.addEventListener('touchstart',function(e){tch=e.touches.length===2?td(e):(e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY,one:true}:null)},{passive:true});
  vp.addEventListener('touchmove',function(e){if(!tch)return;var r=vp.getBoundingClientRect();
    if(e.touches.length===2){e.preventDefault();var n=td(e);if(!tch.d){tch=n;return}st.x+=n.cx-tch.cx;st.y+=n.cy-tch.cy;zoomAt(n.d/tch.d,n.cx-r.left,n.cy-r.top);tch=n}
    else if(e.touches.length===1&&st.z>st.min*1.001&&tch.one){e.preventDefault();var t=e.touches[0];st.x+=t.clientX-tch.x;st.y+=t.clientY-tch.y;tch={x:t.clientX,y:t.clientY,one:true};clamp();apply()}},{passive:false});
  vp.addEventListener('touchend',function(e){tch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY,one:true}:null},{passive:true});
  window.addEventListener('resize',fit);
  fit();draw();
  if(ev){var pt=ev.points[0];st.z=2;var w=vp.clientWidth,h=vp.clientHeight;st.x=w/2-pt[0]*w*2;st.y=h/2-pt[1]*w*3278/4096*2;clamp();apply()}
}
/* ---------- маршрутизация ---------- */
function route(){var h=location.hash.replace(/^#\/?/,'');var p=h.split('/').filter(Boolean);return {p:p.length?p:['home'],raw:h}}
var restore=null;
var SC={};try{SC=JSON.parse(sessionStorage.getItem('magbat.sc')||'{}')}catch(e){}
var curId=null;
try{history.scrollRestoration='manual'}catch(e){}
function persistSC(){try{sessionStorage.setItem('magbat.sc',JSON.stringify(SC))}catch(e){}}
/* у каждой записи истории свой номер: если запись уже была показана (назад, вперёд, обновление), вернём прежнее место */
function entryKnown(){
  var st=null;try{st=history.state}catch(e){}
  if(st&&st.mid){curId=st.mid;return Object.prototype.hasOwnProperty.call(SC,curId)}
  curId='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{history.replaceState({mid:curId},'')}catch(e){}
  return false}
window.addEventListener('scroll',function(){if(curId)SC[curId]=Math.round(window.pageYOffset)});
window.addEventListener('pagehide',persistSC);
function fill(r){r.style.setProperty('--p',((r.value-r.min)/(r.max-r.min)*100)+'%')}
function render(){
  var r=route(),p=r.p,k=p[0],home=k==='home';
  hideCard();persistSC();var known=entryKnown(),want=known?(SC[curId]||0):0;
  try{main.innerHTML=P[k]?P[k](p):nf()}catch(err){main.innerHTML='<h1>Не удалось построить страницу</h1><p>'+esc(err.message)+'</p>'}
  main.className=home||main.querySelector('.sl,.head,.port')?'full':'';
  main.classList.toggle('glassy',p[1]==='heroes'||k==='bookmarks');
  main.style.animation='none';void main.offsetWidth;main.style.animation='';
  shell(home,k);
  var h=main.querySelector('h1'),name=h?h.textContent:'';document.title=(home?'':name+' · ')+'Magbat онлайн-музей';
  if(k==='map')mapInit(p);
  if(k==='faction')carInit();
  if(k==='epoch'&&$('#er'))$('#er').oninput=function(){var v=+this.value;$('#em').innerHTML=eraMini(IDX.eras[$('#em').getAttribute('data-e')],v);$('#erd').textContent='День '+fmt(v);fill(this)};if($('#er'))fill($('#er'));
  if($('.sl'))slInit(p[1]||'epochs');
  if(k==='bookmarks')bmInit();
  if(restore!==null){window.scrollTo(0,restore);restore=null}
  else if(known)window.scrollTo(0,want);
  else if(k==='epoch'&&p[2]&&document.getElementById(p[2]))document.getElementById(p[2]).scrollIntoView();
  else window.scrollTo(0,0);
  SC[curId]=Math.round(window.pageYOffset);
  if(COLL[k]&&get(k,p[1]))LS.set('magbat.stop',{h:'#/'+r.raw,y:window.pageYOffset,t:name});
  topCheck();
}
var tm;window.addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){var s=LS.get('magbat.stop',null);if(s&&s.h==='#/'+route().raw){s.y=window.pageYOffset;LS.set('magbat.stop',s)}},250)});
window.addEventListener('hashchange',render);
var rows=perRow();window.addEventListener('resize',function(){if(perRow()!==rows){rows=perRow();if(route().raw==='catalog/figures')rerender()}});
render();frames();
})();

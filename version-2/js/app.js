(function(){
'use strict';
var D=window.DATA;
if(!D)return;
window.MUSEUM_READY=true;
var $=function(s,r){return (r||document).querySelector(s)};
var main=$('#main'),hdr=$('#hdr'),side=$('#side'),ftr=$('#ftr');
var IDX={factions:{},heroes:{},figures:{},events:{},eras:{}};
D.factions.forEach(function(x){IDX.factions[x.id]=x});D.heroes.forEach(function(x){IDX.heroes[x.id]=x});
D.figures.forEach(function(x){IDX.figures[x.id]=x});D.events.forEach(function(x){IDX.events[x.id]=x});D.eras.forEach(function(x){IDX.eras[x.id]=x});
var TYPES={epoch:'Эпоха',event:'Событие',faction:'Фракция',hero:'Герой',figure:'Фигура'};
var COLL={epoch:'eras',event:'events',faction:'factions',hero:'heroes',figure:'figures'};
var GRAY='#ffffff',BGC='#14110f',PNL='#201b17';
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
function fOrder(){return D.factions.slice().sort(function(a,b){return a.born-b.born||a.name.localeCompare(b.name,'ru')})}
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
/* ---------- увеличение изображений ---------- */
var lb=null,lbFrom=null;
function openLB(src,alt,from){
  closeLB();lbFrom=from||document.activeElement;
  lb=document.createElement('div');lb.id='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Увеличенное изображение');
  lb.innerHTML='<button type="button" class="x" aria-label="Закрыть">'+IC.x+'</button><img alt="">';
  var im=lb.querySelector('img');im.src=src;im.alt=alt||'';
  document.body.appendChild(lb);document.body.style.overflow='hidden';lb.querySelector('.x').focus();
  lb.addEventListener('click',closeLB);
}
function closeLB(){if(!lb)return;document.body.removeChild(lb);lb=null;document.body.style.overflow='';if(lbFrom&&lbFrom.focus){try{lbFrom.focus({preventScroll:true})}catch(e){}}lbFrom=null}
document.addEventListener('click',function(e){
  var z=e.target.closest('[data-zoom]');
  if(z){var im=z.querySelector('img');openLB(im.currentSrc||im.src,im.alt,z);return}
  var b=e.target.closest('[data-fav]');
  if(b){var k=b.getAttribute('data-fav'),m=marks(),i=m.indexOf(k);if(i>-1)m.splice(i,1);else m.push(k);LS.set('magbat.bookmarks',m);var on=i===-1;b.setAttribute('aria-pressed',on);b.textContent=on?'★ В подборке':'☆ В подборку';if(route().p[0]==='bookmarks'){restore=window.pageYOffset;render()}return}
  var g=e.target.closest('[data-go]');
  if(g){e.preventDefault();var el=document.getElementById(g.getAttribute('data-go'));if(el){el.scrollIntoView({block:'start'});el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}return}
  if(e.target.closest('[data-skip]')){e.preventDefault();main.focus()}
});
/* ---------- вспомогательные блоки ---------- */
function tocBlock(items){return '<nav class="toc panel" aria-label="Оглавление"><strong>Оглавление</strong><ol>'+items.map(function(i){return '<li><a href="#" data-go="'+i[0]+'">'+esc(i[1])+'</a></li>'}).join('')+'</ol></nav>'}
function sec(id,t,body){return '<section id="'+id+'"><h2>'+esc(t)+'</h2>'+body+'</section>'}
function evList(ids){if(!ids||!ids.length)return '<p class="empty">Связанных событий нет.</p>';return '<ul class="evlist">'+ids.map(function(id){var e=IDX.events[id];return '<li class="evi"><a href="#/event/'+id+'">'+esc(e.title)+'</a><span class="d">'+esc(e.date)+'</span></li>'}).join('')+'</ul>'}
function page(h1,card,body){return '<div class="cols"><h1>'+esc(h1)+'</h1><aside class="side"><div class="infocard">'+card+'</div></aside><div class="body">'+body+'</div></div>'}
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
var P={};
P.home=function(){
  var e=D.eras;
  return '<div class="home-wrap"><h1 class="sr" style="position:absolute;left:-999px">Magbat онлайн-музей</h1><img class="logo" src="'+imgSrc('logo')+'" alt="Magbat онлайн-музей">'+
  '<div class="eras">'+e.map(function(x){return '<a class="era-card" href="#/epoch/'+x.id+'">'+img(x.img,'Арт эпохи «'+x.title+'»','',false)+'<span>Эпоха '+x.n+' · '+esc(x.title)+'</span></a>'}).join('')+'</div>'+
  '<div class="btns"><a class="btn" href="#/catalog/epochs">Каталог</a><a class="btn" href="#/map">Карта</a><a class="btn" href="#/bookmarks">Моя подборка</a><a class="btn" href="#/about">О проекте</a></div></div>'};
function chapterMap(c){
  var first=IDX.events[c.events[0]];
  return mini(first.start,{events:c.events,label:'Карта событий главы «'+c.title+'»',cls:'chmap'})+
   '<p class="cap" style="margin-bottom:.2em">События главы: '+c.events.map(function(id){return A('event',id)}).join(', ')+'.</p><p class="note" style="margin:0 0 1.2em">Нажмите, чтобы открыть большую карту.</p>'}
P.epoch=function(p){
  var e=IDX.eras[p[1]];if(!e)return nf();var i=D.eras.indexOf(e),pr=D.eras[i-1],nx=D.eras[i+1];
  var evs=D.events.filter(function(x){return x.era===e.id}).map(function(x){return x.id});
  var toc=tocBlock(e.chapters.map(function(c){return [c.id,c.title]}));
  var txt=e.chapters.map(function(c){
    var h=(c.events.length?chapterMap(c):'')+c.paras.map(function(t){return '<p>'+linkify(t)+'</p>'}).join('');
    return sec(c.id,c.title,h)}).join('');
  var card=zimg(e.img,'Арт эпохи «'+e.title+'»','sq')+'<p class="ic-title">'+esc(e.title)+'</p>'+
    fact('Категория','<a href="#/catalog/epochs">Эпоха</a>')+fact('Период',esc(e.period))+fact('Номер эпохи',e.n+' из '+D.eras.length)+
    fact('Предыдущая эпоха',pr?A('epoch',pr.id):'—')+fact('Следующая эпоха',nx?A('epoch',nx.id):'—');
  return page(e.title,card,'<p class="lead">'+esc(e.desc)+'</p>'+mini(e.mapDay,{events:evs,label:'Карта эпохи «'+e.title+'»'})+OPEN+'<h2>События эпохи</h2>'+evList(evs)+'<hr class="sep">'+toc+'<div class="txt">'+txt+'</div>')};
P.event=function(p){
  var e=IDX.events[p[1]];if(!e)return nf();var ep=IDX.eras[e.era],ch=null;
  ep.chapters.forEach(function(c){if(c.events.indexOf(e.id)>-1)ch=c});
  var toc=tocBlock([['s1','Что произошло'],['s2','Итог']]);
  var body=favBtn('event',e.id)+'<div class="txt">'+sec('s3','Место на карте',mini(e.start,{events:[e.id],day:e.start,ev:e.id,label:'Показать место события на большой карте'})+OPEN).replace('<h2>','<h2 style="margin-top:.4em">')+'</div><hr class="sep">'+toc+'<div class="txt">'+
    sec('s1','Что произошло','<p>'+esc(e.summary)+'</p>'+(ch?'<p class="note">Подробнее в летописи: <a href="#/epoch/'+ep.id+'/'+ch.id+'">глава «'+esc(ch.title)+'»</a></p>':''))+
    sec('s2','Итог','<p>'+esc(e.result)+'</p>')+'</div>';
  var card=zimg(e.img,'Иллюстрация: '+e.title,'wd')+(e.imgTemp?'<p class="note" style="margin:-6px 0 10px">Временная иллюстрация (будет заменена).</p>':'')+
    '<p class="ic-title">'+esc(e.title)+'</p>'+
    fact('Категория','<a href="#/catalog/events">Событие</a>')+fact('Эпоха',A('epoch',ep.id))+
    fact(e.start===e.end?'Дата':'Период',esc(e.date))+fact('Место',esc(e.place))+
    fact('Участники (фракции)',e.factions.length?e.factions.map(badge).join(''):'—')+
    fact('Участники (герои)',links('hero',e.heroes))+
    fact('Предыдущие события',links('event',e.prev))+fact('Следующие события',links('event',e.next));
  return page(e.title,card,body)};
/* конвейер карт территорий фракции */
var CARS=[{day:300,t:'Раскол'},{day:40300,t:'Нашествие на Трёхречье'},{day:40450,t:'Увядание'}];
function carSlide(fid,i){var c=CARS[i];return mini(c.day,{focus:fid,day:c.day,label:'Территории: '+c.t+', день '+c.day+'. Открыть большую карту'})}
function carCap(i){var c=CARS[i];return '<span>'+esc(c.t)+' (День '+fmt(c.day)+')</span> <span class="cnt">· '+(i+1)+' из '+CARS.length+'</span>'}
P.faction=function(p){
  var f=IDX.factions[p[1]];if(!f)return nf();
  var toc=tocBlock(f.sections.map(function(s,i){return ['fs'+i,s.t]}));
  var txt=f.sections.map(function(s,i){return sec('fs'+i,s.t,ps(s.p))}).join('');
  var leaders=f.leaders.map(function(l){return l.h?A('hero',l.h)+(l.n?' ('+esc(l.n)+')':''):esc(l.t)}).join(', ');
  var card=zimg(f.crest,'Знак: '+f.name,'sq')+'<p class="ic-title">'+esc(f.name)+'</p>'+
    fact('Категория','<a href="#/catalog/factions">Фракция</a>')+
    fact('Цвет для обозначения','<span class="sw" style="background:'+f.color+'"></span>'+f.color)+
    fact('Земли',esc(f.lands))+fact('Соседи',links('faction',f.neighbors))+fact('Лидеры',leaders||'—')+fact('Герои',links('hero',f.heroes));
  var body=favBtn('faction',f.id)+'<div class="txt"><section><h2 style="margin-top:.4em">Знак</h2><p>'+esc(cap(f.sign))+'</p></section>'+
    '<section><h2>Территория по эпохам</h2><div class="car" id="car" data-f="'+f.id+'"><div id="carv">'+carSlide(f.id,0)+'</div><button type="button" class="cb prev" aria-label="Предыдущая карта">'+IC.prev+'</button><button type="button" class="cb next" aria-label="Следующая карта">'+IC.next+'</button></div><p class="cap" id="carc" aria-live="polite" style="margin-bottom:.2em"><strong>'+carCap(0)+'</strong></p><p class="note" style="margin:0">Нажмите, чтобы открыть большую карту.</p></section></div>'+
    sec('fe','События',evList(f.events))+'<hr class="sep">'+toc+'<div class="txt">'+txt+'</div>';
  return page(f.name,card,body)};
P.hero=function(p){
  var h=IDX.heroes[p[1]];if(!h)return nf();
  var toc=tocBlock(h.sections.map(function(s,i){return ['hs'+i,s.t]}));
  var txt=h.sections.map(function(s,i){return sec('hs'+i,s.t,ps(s.p))}).join('')+(h.note?'<p class="note">'+esc(h.note)+'</p>':'');
  var card=zimg(h.img,'Портрет: '+h.name,'sq')+'<p class="ic-title">'+esc(h.name)+'</p>'+
    fact('Категория','<a href="#/catalog/heroes">Герой</a>')+fact('Фракция',h.faction?badge(h.faction):'Нет')+
    fact('Родственники',esc(cap(h.relatives)))+fact('Статус',esc(h.status))+fact('Фигура',h.figure?A('figure',h.figure):'—');
  return page(h.name,card,favBtn('hero',h.id)+sec('he','События',evList(h.events)).replace('<h2>','<h2 style="margin-top:.4em">')+'<hr class="sep">'+toc+'<div class="txt">'+txt+'</div>')};
P.figure=function(p){
  var f=IDX.figures[p[1]];if(!f)return nf();
  var stats='<ul>'+Object.keys(f.stats).map(function(k){return '<li><span class="k">'+esc(k)+':</span> '+esc(f.stats[k])+'</li>'}).join('')+'</ul>';
  var hero=f.hero?A('hero',f.hero):(f.id==='totem'?'Нет (создан Правой рукой)':'Нет');
  var card=zimg(f.img,'Фигура: '+f.name,'sq')+(f.imgTemp?'<p class="note" style="margin:-6px 0 10px">Временное изображение (будет заменено).</p>':'')+'<p class="ic-title">'+esc(f.name)+'</p>'+
    fact('Герой',hero)+fact('Фракция',f.faction?badge(f.faction):'Нет')+fact('Редкость',esc(f.rarity))+fact('Тип',esc(f.type))+'<p class="fact"><span class="k">Характеристики:</span></p>'+stats.replace('<ul>','<ul class="fact" style="margin-top:0;padding-left:1.1em">');
  var ab=f.abilities.length?'<ul class="list">'+f.abilities.map(function(a){return '<li><strong>'+esc(a.name)+'</strong> <span class="note">('+esc(a.kind)+')</span><br>'+esc(cap(a.text))+'</li>'}).join('')+'</ul>':'<p class="empty">Способностей нет.</p>';
  return page(f.name,card,'<div class="txt"><h2 style="margin-top:.4em">Способности</h2>'+ab+'<h2>Описание</h2><p>'+esc(cap(f.text||'—'))+'</p></div>')};
/* ---------- каталог: сортировка и группировка выбираются пользователем ---------- */
var CAT={ev:'',hf:'',ff:'',fr:'',ft:'',so:{epochs:'chrono',events:'chrono',factions:'chrono',heroes:'faction',figures:'faction'},gr:{events:'none',heroes:'none',figures:'none'}};
var RAR=['Обычная','Редкая','Эпическая','Легендарная','Королевская'];
var SORTS={epochs:[['chrono','По хронологии'],['name','По названию']],events:[['chrono','По хронологии'],['name','По названию']],
 factions:[['chrono','По времени возникновения'],['name','По названию']],heroes:[['faction','По фракциям'],['name','По названию']],
 figures:[['faction','По фракциям'],['rarity','По редкости'],['type','По типу'],['name','По названию']]};
var GROUPS={events:[['none','Без группировки'],['era','По эпохам']],heroes:[['none','Без группировки'],['faction','По фракциям']],
 figures:[['none','Без группировки'],['faction','По фракциям'],['rarity','По редкости'],['type','По типу']]};
function ru(a,b){return String(a).localeCompare(String(b),'ru')}
function ctl(kind,key,label,opts,val,all){return '<label>'+label+'<select data-kind="'+kind+'" data-key="'+key+'">'+(all?'<option value="">'+all+'</option>':'')+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(val===o[0]?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select></label>'}
function groupHead(fid){return '<div class="grp">'+(fid?badge(fid):'<span class="badge" style="--fc:'+GRAY+';cursor:default">Без фракции</span>')+'</div>'}
function groupBy(list,kind,fo,types){
  if(kind==='none')return [{head:'',items:list}];
  var map={};list.forEach(function(o){var g=kind==='era'?o.era:kind==='faction'?(o.faction||'none'):kind==='rarity'?o.rarity:o.type;(map[g]=map[g]||[]).push(o)});
  var order=kind==='era'?D.eras.map(function(e){return e.id}):kind==='faction'?fo.map(function(f){return f.id}).concat(['none']):kind==='rarity'?RAR:types;
  return order.filter(function(g){return map[g]}).map(function(g){
    var head=kind==='era'?'<h2>'+esc(IDX.eras[g].title)+'</h2>':kind==='faction'?groupHead(g==='none'?null:g):'<h2>'+esc(g)+'</h2>';
    return {head:head,items:map[g]}})}
P.catalog=function(p){
  var tab=p[1]||'epochs',T={epochs:'Эпохи',events:'События',factions:'Фракции',heroes:'Герои',figures:'Фигуры'};if(!T[tab])tab='epochs';
  var tabs='<div class="tabs" role="tablist">'+Object.keys(T).map(function(k){return '<button type="button" role="tab" data-tab="'+k+'" aria-selected="'+(k===tab)+'">'+T[k]+'</button>'}).join('')+'</div>';
  function card(t,o,sub,im,wide,col){return '<a class="card'+(wide?' wide':'')+(col?' fc':'')+'"'+(col?' style="'+fstyle(col)+'"':'')+' href="#/'+t+'/'+o.id+'">'+img(im,title(o))+'<div>'+esc(title(o))+(sub?'<small>'+esc(sub)+'</small>':'')+'</div></a>'}
  var fo=fOrder(),FI={};fo.forEach(function(f,i){FI[f.id]=i});
  var pos={};D.events.forEach(function(e,i){pos[e.id]=i});var epos={};D.eras.forEach(function(e,i){epos[e.id]=i});
  function fidx(o){return o.faction?FI[o.faction]:99}
  function nm(a,b){return ru(title(a),title(b))}
  var so=CAT.so[tab],gr=CAT.gr[tab]||'none',ctrls=ctl('so',tab,'Сортировка',SORTS[tab],so),list=[],cmp,cardFn,types=[];
  if(tab==='epochs'){list=D.eras.slice();cmp=so==='name'?nm:function(a,b){return epos[a.id]-epos[b.id]};cardFn=function(o){return card('epoch',o,o.period,o.img)}}
  if(tab==='events'){
    ctrls+=ctl('gr',tab,'Группировка',GROUPS[tab],gr)+ctl('f','ev','Эпоха',D.eras.map(function(e){return [e.id,e.title]}),CAT.ev,'Все эпохи');
    list=D.events.filter(function(x){return !CAT.ev||x.era===CAT.ev});
    cmp=so==='name'?nm:function(a,b){return pos[a.id]-pos[b.id]};cardFn=function(o){return card('event',o,o.date,o.img,true)}}
  if(tab==='factions'){list=D.factions.slice();cmp=so==='name'?nm:function(a,b){return a.born-b.born||nm(a,b)};cardFn=function(o){return card('faction',o,'',o.crest,false,o.color)}}
  if(tab==='heroes'){
    ctrls+=ctl('gr',tab,'Группировка',GROUPS[tab],gr)+ctl('f','hf','Фракция',fo.map(function(f){return [f.id,f.name]}).concat([['none','Без фракции']]),CAT.hf,'Все фракции');
    list=D.heroes.filter(function(x){return !CAT.hf||(x.faction||'none')===CAT.hf});
    cmp=so==='name'?nm:function(a,b){return fidx(a)-fidx(b)||nm(a,b)};
    cardFn=function(o){return card('hero',o,o.faction?IDX.factions[o.faction].name:'Без фракции',o.img,false,o.faction?IDX.factions[o.faction].color:GRAY)}}
  if(tab==='figures'){
    D.figures.forEach(function(x){if(types.indexOf(x.type)<0)types.push(x.type)});types.sort(ru);
    ctrls+=ctl('gr',tab,'Группировка',GROUPS[tab],gr)+ctl('f','ff','Фракция',fo.map(function(f){return [f.id,f.name]}).concat([['none','Без фракции']]),CAT.ff,'Все фракции')+ctl('f','fr','Редкость',RAR.map(function(r){return [r,r]}),CAT.fr,'Любая')+ctl('f','ft','Тип',types.map(function(r){return [r,r]}),CAT.ft,'Любой');
    list=D.figures.filter(function(x){return (!CAT.ff||(x.faction||'none')===CAT.ff)&&(!CAT.fr||x.rarity===CAT.fr)&&(!CAT.ft||x.type===CAT.ft)});
    var ord=[so].concat(['faction','rarity','type','name'].filter(function(k){return k!==so}));
    cmp=function(a,b){for(var i=0;i<ord.length;i++){var k=ord[i],d=k==='faction'?fidx(a)-fidx(b):k==='rarity'?RAR.indexOf(a.rarity)-RAR.indexOf(b.rarity):k==='type'?ru(a.type,b.type):nm(a,b);if(d)return d}return 0};
    cardFn=function(o){return card('figure',o,o.rarity+' · '+o.type,o.img,false,o.faction?IDX.factions[o.faction].color:GRAY)}}
  list=list.slice().sort(cmp);
  var body=list.length?groupBy(list,gr,fo,types).map(function(g){return g.head+'<div class="grid">'+g.items.map(cardFn).join('')+'</div>'}).join(''):'<p class="empty">Под выбранные условия ничего не подошло.</p>';
  return '<h1>Каталог</h1>'+tabs+'<div class="filters">'+ctrls+'</div>'+body};
/* ---------- о проекте ---------- */
P.about = function () {return '<h1>О проекте</h1><div class="txt"><h2>Авторство</h2><p>Учебный проект «Онлайн-музей» по вселенной игры Magbat (курс ППИ). Автор проекта и лора: Астанаев Марк Романович (ИТД-11М). Сайт сделан с помощью ИИ (Claude, модель Sonnet 5.5).</p>' +
 '<h2>Источники и лицензии</h2><ul class="list"><li>Лор, названия, события и персонажи придуманы автором проекта; часть описаний дописана с помощью ИИ.</li><li>Изображения созданы с помощью ИИ (Max, GPT); использованы в учебных целях.</li><li>Образы Ларры и Данко навеяны рассказом М. Горького «Старуха Изергиль».</li><li>Реальные персональные данные на сайте не используются.</li></ul>' +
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
P.bookmarks=function(){
  var m=marks(),items=m.map(function(k){var a=k.split('/');return {t:a[0],id:a[1],o:get(a[0],a[1])}}).filter(function(x){return x.o});
  var list=items.length?items.map(function(x){return '<div class="bm">'+(x.t==='faction'?'<span class="t">'+badge(x.id)+'</span>':'<a class="t" href="#/'+x.t+'/'+x.id+'">'+esc(title(x.o))+'</a>')+'<span class="y">'+TYPES[x.t]+'</span><button type="button" class="btn" data-fav="'+x.t+'/'+x.id+'">Убрать</button></div>'}).join(''):'<p class="empty">Подборка пуста. Откройте событие, фракцию или героя и нажмите «В подборку».</p>';
  var text='Моя подборка. Magbat онлайн-музей\n\n'+items.map(function(x){return '['+TYPES[x.t]+'] '+title(x.o)+'\n'+bmFields(x.t,x.o).map(function(f){return '    '+f[0]+': '+cap(f[1])}).join('\n')+'\n'}).join('\n');
  return '<h1>Моя подборка</h1><p class="lead">Сохранено в этом браузере (на другом устройстве подборка не появится).</p>'+list+(items.length?'<div class="row" style="margin:14px 0"><button type="button" class="btn" id="dl">Скачать .txt</button><button type="button" class="btn" id="cp">Скопировать текст</button></div><h2>Текст для заметок</h2><textarea id="tx" class="bmtx" readonly rows="16">'+esc(text)+'</textarea>':'')};
function nf(){return '<h1>Страница не найдена</h1><p><a href="#/">На главную</a></p>'}
/* ---------- большая карта ---------- */
function tickLeft(v){var f=v/D.maxDay;return 'calc('+(f*100)+'% + '+((0.5-f)*22)+'px)'}
P.map=function(p){
  var ev=p[2]&&IDX.events[p[2]],day=ev?ev.start:(p[1]&&!isNaN(+p[1])?+p[1]:300);
  var starts=[];D.events.forEach(function(e){if(starts.indexOf(e.start)<0)starts.push(e.start)});
  var ticks=starts.map(function(s){return '<span class="tick'+(s===0||s===40000?' ep':'')+'" style="left:'+tickLeft(s)+'"></span>'}).join('');
  var order=fOrder().sort(function(a,b){return D.zoneOrder.indexOf(zoneOfFaction(a.id))-D.zoneOrder.indexOf(zoneOfFaction(b.id))});
  var leg=order.map(function(f){return badge(f.id)}).join('');
  return '<h1>Карта</h1><div class="mapctl"><label for="day"><strong id="dl2" class="dl"></strong></label>'+
   '<div class="rangebox"><input id="day" type="range" min="0" max="'+D.maxDay+'" step="25" value="'+day+'">'+ticks+'<span class="elab" style="left:0">Раскол</span><span class="elab r">Увядание</span></div>'+
   '<div class="row"><span class="lbl">Выбор эпохи:</span><button type="button" class="btn sm" id="e1">Раскол</button><button type="button" class="btn sm" id="e2">Увядание</button></div>'+
   '<div class="row"><button type="button" class="btn sm" id="pv">◀ Предыдущее событие</button><button type="button" class="btn sm" id="nx">Следующее событие ▶</button></div></div>'+
   '<div class="vpwrap" id="vpw"><div class="vp" id="vp" tabindex="0" aria-label="Карта: перетаскивайте и масштабируйте"><div class="zoomb"><button type="button" id="zi" aria-label="Приблизить">'+IC.plus+'</button><button type="button" id="zo" aria-label="Отдалить">'+IC.minus+'</button><button type="button" id="zr" aria-label="Показать карту целиком">'+IC.reset+'</button></div><div class="inner" id="inner"><img src="'+imgSrc('map')+'" alt="Карта острова: северо-запад заснежен, на севере горы, на востоке дремучий лес, на юге пески, на юго-западе чёрные скалы и болота" draggable="false"></div><div class="hint" id="hint">Для масштабирования используйте Ctrl + колёсико мыши</div></div><div class="legend lg-over" aria-label="Цвета фракций">'+leg+'</div><div class="tip" id="tip" hidden></div></div>'+
   '<p class="note">Зоны окрашены в цвета фракций; красные метки показывают места событий. Нажмите на зону или метку.</p><div class="legend lg-under" aria-label="Цвета фракций">'+leg+'</div><div id="mi" class="panel" style="margin-top:12px"></div>'};
function zoneOfFaction(fid){var z='Z6';Object.keys(D.snapshots[1].owners).forEach(function(k){if(D.snapshots[1].owners[k].f===fid)z=k});return z}
function mapInit(p){
  var vp=$('#vp'),inner=$('#inner'),rng=$('#day'),wrap=$('#vpw'),tip=$('#tip'),hint=$('#hint'),st={z:0,x:0,y:0,min:1},ev=p[2]&&IDX.events[p[2]];
  function fit(){var w=vp.clientWidth,h=vp.clientHeight,was=st.z<=st.min*1.001;inner.style.width=w+'px';inner.style.height=(w*3278/4096)+'px';st.min=Math.min(1,h/(w*3278/4096));if(was||st.z<st.min)st.z=st.min;clamp();apply()}
  function clamp(){var w=vp.clientWidth,h=vp.clientHeight,iw=w*st.z,ih=w*3278/4096*st.z;st.x=iw<=w?(w-iw)/2:Math.min(0,Math.max(w-iw,st.x));st.y=ih<=h?(h-ih)/2:Math.min(0,Math.max(h-ih,st.y))}
  function apply(){inner.style.transform='translate('+st.x+'px,'+st.y+'px) scale('+st.z+')';inner.style.setProperty('--z',st.z);vp.style.touchAction=st.z>st.min*1.001?'none':'pan-y'}
  function zoomAt(f,cx,cy){var nz=Math.min(4,Math.max(st.min,st.z*f));f=nz/st.z;st.x=cx-(cx-st.x)*f;st.y=cy-(cy-st.y)*f;st.z=nz;clamp();apply()}
  function draw(){var d=+rng.value,e=eraOf(d),s=snap(d);
    rng.style.setProperty('--p',(d/D.maxDay*100)+'%');
    $('#dl2').textContent='День '+fmt(d)+' · Эпоха «'+e.title+'»';
    $('#e1').setAttribute('aria-pressed',e.id==='split');$('#e2').setAttribute('aria-pressed',e.id==='wilting');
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
function carInit(){
  var car=$('#car');if(!car)return;var fid=car.getAttribute('data-f'),i=0;
  function show(n){i=(n+CARS.length)%CARS.length;$('#carv').innerHTML=carSlide(fid,i);$('#carc').innerHTML='<strong>'+carCap(i)+'</strong>'}
  car.querySelector('.prev').onclick=function(){show(i-1)};car.querySelector('.next').onclick=function(){show(i+1)};
  car.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){show(i-1)}else if(e.key==='ArrowRight'){show(i+1)}})
}
/* ---------- оболочка: шапка, панель, подвал ---------- */
var NAV=[['catalog/epochs','📚','Каталог'],['map','🗺️','Карта'],['bookmarks','⭐','Моя подборка'],['about','ℹ️','О проекте']];
var SEARCH=[];
['epoch','event','faction','hero','figure'].forEach(function(t){D[COLL[t]].forEach(function(o){SEARCH.push({t:title(o),y:TYPES[t],r:'#/'+t+'/'+o.id,k:title(o).toLowerCase()})})});
function shell(home,cur){
  hdr.hidden=home;side.hidden=home;ftr.hidden=home;document.body.classList.toggle('home',home);
  if(home)return;
  hdr.innerHTML='<a class="brand" href="#/" aria-label="Magbat онлайн-музей — на главную"><img src="'+imgSrc('logo')+'" alt="Magbat онлайн-музей"></a><div class="search"><input id="q" type="search" placeholder="Поиск по названию" aria-label="Поиск по названию объектов" autocomplete="off"><ul class="results" id="res" hidden></ul></div><button type="button" class="burger" id="bg" aria-label="Открыть меню">'+IC.menu+'</button>';
  side.innerHTML='<button type="button" class="closeb" id="cl" aria-label="Закрыть меню">'+IC.x+'</button>'+NAV.map(function(n){return '<a href="#/'+n[0]+'"'+(cur===n[0].split('/')[0]?' aria-current="page"':'')+'><span class="ic" aria-hidden="true">'+n[1]+'</span><span>'+n[2]+'</span></a>'}).join('');
  ftr.innerHTML='<a href="#/about">О проекте</a>';
  var q=$('#q'),res=$('#res');
  q.addEventListener('input',function(){var v=q.value.trim().toLowerCase();if(!v){res.hidden=true;return}
    var out=SEARCH.filter(function(s){return s.k.indexOf(v)>-1}).slice(0,8);
    res.innerHTML=out.length?out.map(function(s){return '<li><a href="'+s.r+'">'+esc(s.t)+'<small>'+s.y+'</small></a></li>'}).join(''):'<li class="note" style="padding:8px">Ничего не найдено</li>';res.hidden=false});
  q.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=res.querySelector('a');if(a){location.hash=a.getAttribute('href');q.value='';res.hidden=true}}if(e.key==='Escape'){res.hidden=true}if(e.key==='ArrowDown'){var a2=res.querySelector('a');if(a2){e.preventDefault();a2.focus()}}});
  res.addEventListener('click',function(){res.hidden=true;q.value=''});
  $('#bg').onclick=function(){side.classList.add('open');$('#cl').focus()};
  $('#cl').onclick=function(){side.classList.remove('open')};
  side.addEventListener('click',function(e){if(e.target.closest('a'))side.classList.remove('open')});
}
document.addEventListener('keydown',function(e){if(e.key==='Escape'){side.classList.remove('open');closeLB()}});
/* ---------- кнопка «Наверх» ---------- */
var tt=$('#totop'),tick=false;
function topCheck(){tick=false;var show=window.pageYOffset>window.innerHeight*.5&&document.documentElement.scrollHeight>window.innerHeight*1.4;tt.classList.toggle('show',show);tt.tabIndex=show?0:-1}
tt.addEventListener('click',function(){var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;try{window.scrollTo({top:0,behavior:rm?'auto':'smooth'})}catch(e){window.scrollTo(0,0)}});
window.addEventListener('scroll',function(){if(!tick){tick=true;(window.requestAnimationFrame||setTimeout)(topCheck)}});
window.addEventListener('resize',topCheck);
/* ---------- путь над заголовком ---------- */
var CT={epoch:'epochs',event:'events',faction:'factions',hero:'heroes',figure:'figures'},CTN={epochs:'Эпохи',events:'События',factions:'Фракции',heroes:'Герои',figures:'Фигуры'};
function crumbs(p){
  var k=p[0],c=[['Главная','#/']];
  if(CT[k]){var o=get(k,p[1]);if(!o)return '';c.push(['Каталог','#/catalog/epochs'],[CTN[CT[k]],'#/catalog/'+CT[k]],[title(o)])}
  else if(k==='catalog'){c.push(['Каталог','#/catalog/epochs'],[CTN[p[1]]||'Эпохи'])}
  else if(k==='map')c.push(['Карта']);else if(k==='bookmarks')c.push(['Моя подборка']);else if(k==='about')c.push(['О проекте']);
  else return '';
  return '<nav class="crumbs" aria-label="Путь"><ol>'+c.map(function(x,i){return '<li'+(i===c.length-1?' aria-current="page">'+esc(x[0]):'><a href="'+x[1]+'">'+esc(x[0])+'</a>')+'</li>'}).join('')+'</ol></nav>'}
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
function render(){
  var r=route(),p=r.p,k=p[0],home=k==='home';
  closeLB();persistSC();
  var known=entryKnown(),want=known?(SC[curId]||0):0;
  try{main.innerHTML=(P[k]?(home?'':crumbs(p))+P[k](p):nf())}catch(err){main.innerHTML='<h1>Не удалось построить страницу</h1><p class="note">'+esc(String(err&&err.message||err))+'</p><p><a href="#/">На главную</a></p>'}
  shell(home,k==='catalog'?'catalog':k);
  document.title=(main.querySelector('h1')&&!home?main.querySelector('h1').textContent+' · ':'')+'Magbat онлайн-музей';
  if(k==='map')mapInit(p);
  if(k==='faction')carInit();
  if(k==='catalog'){
    Array.prototype.forEach.call(main.querySelectorAll('[data-tab]'),function(b){b.onclick=function(){location.hash='#/catalog/'+b.getAttribute('data-tab')}});
    Array.prototype.forEach.call(main.querySelectorAll('[data-kind]'),function(s){s.onchange=function(){var k=s.getAttribute('data-kind'),key=s.getAttribute('data-key');if(k==='f')CAT[key]=s.value;else if(k==='so')CAT.so[key]=s.value;else CAT.gr[key]=s.value;restore=window.pageYOffset;render()}})}
  if(k==='bookmarks'&&$('#dl')){$('#dl').onclick=function(){var b=new Blob([$('#tx').value],{type:'text/plain;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='moya-podborka.txt';document.body.appendChild(a);a.click();document.body.removeChild(a)};$('#cp').onclick=function(){var t=$('#tx');t.select();try{if(navigator.clipboard)navigator.clipboard.writeText(t.value);else document.execCommand('copy')}catch(e){}}}
  if(restore!==null){window.scrollTo(0,restore);restore=null}
  else if(known){window.scrollTo(0,want);if(want>0)setTimeout(function(){if(window.pageYOffset<want-2&&!lb)window.scrollTo(0,want)},350)}
  else if(k==='epoch'&&p[2]){var el=document.getElementById(p[2]);if(el)el.scrollIntoView()}
  else window.scrollTo(0,0);
  SC[curId]=Math.round(window.pageYOffset);
  if(!home)LS.set('magbat.stop',{h:'#/'+r.raw,y:0});
  topCheck();
}
var tm;window.addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){var s=LS.get('magbat.stop',null);if(s&&route().p[0]!=='home'&&s.h==='#/'+route().raw){s.y=window.pageYOffset;LS.set('magbat.stop',s)}},250)});
window.addEventListener('hashchange',render);
/* первый запуск: место остановки (главная не запоминается) */
(function(){
  var first=false;try{first=!sessionStorage.getItem('magbat.s');sessionStorage.setItem('magbat.s','1')}catch(e){}
  var st=LS.get('magbat.stop',null);
  if(first&&(!location.hash||location.hash==='#'||location.hash==='#/')&&st&&st.h){restore=st.y||0;location.hash=st.h;return}
  render();
})();
})();

(function(){
'use strict';
var D=window.DATA,$=function(s,r){return (r||document).querySelector(s)};
var main=$('#main'),hdr=$('#hdr'),side=$('#side'),ftr=$('#ftr');
var IDX={factions:{},heroes:{},figures:{},events:{},eras:{}};
D.factions.forEach(function(x){IDX.factions[x.id]=x});D.heroes.forEach(function(x){IDX.heroes[x.id]=x});
D.figures.forEach(function(x){IDX.figures[x.id]=x});D.events.forEach(function(x){IDX.events[x.id]=x});D.eras.forEach(function(x){IDX.eras[x.id]=x});
var TYPES={epoch:'Эпоха',event:'Событие',faction:'Фракция',hero:'Герой',figure:'Фигура'};
var COLL={epoch:'eras',event:'events',faction:'factions',hero:'heroes',figure:'figures'};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(t,id){return IDX[COLL[t]][id]}
function A(t,id,txt,cls){var o=get(t,id);if(!o)return '';return '<a href="#/'+t+'/'+id+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(txt||o.name||o.title)+'</a>'}
function title(o){return o.title||o.name}
function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')}
function dark(c,k){var n=parseInt(c.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return 'rgb('+Math.round(r*k)+','+Math.round(g*k)+','+Math.round(b*k)+')'}
function fg(c){var n=parseInt(c.slice(1),16),l=.299*(n>>16)+.587*(n>>8&255)+.114*(n&255);return l>140?'#14110f':'#fff'}
function badge(f){f=IDX.factions[f];return '<a class="badge" href="#/faction/'+f.id+'" style="background:'+f.color+';color:'+fg(f.color)+'">'+esc(f.name)+'</a>'}
function img(n,alt,cls,lazy){return '<img src="img/'+n+'.webp" alt="'+esc(alt)+'"'+(cls?' class="'+cls+'"':'')+(lazy===false?'':' loading="lazy"')+'>'}
function snap(day){for(var i=0;i<D.snapshots.length;i++){var s=D.snapshots[i];if(day>=s.from&&day<=s.to)return s}return D.snapshots[D.snapshots.length-1]}
function eraOf(day){return day>=40000?IDX.eras.wilting:IDX.eras.split}
/* ---------- карта: слой территорий ---------- */
function zonesSVG(day,focus,clickable){
  var s=snap(day),h='<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="hatch" width=".012" height=".012" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".012" height=".012" fill="#4a4458"/><rect width=".005" height=".012" fill="#c0261c"/></pattern></defs>';
  Object.keys(D.zones).forEach(function(z){
    var o=s.owners[z]||{f:null},pts=D.zones[z].poly.map(function(p){return p[0]+','+p[1]}).join(' ');
    if(!o.f){h+='<polygon points="'+pts+'" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';return}
    var f=IDX.factions[o.f],dim=focus&&focus!==o.f,fill=o.contested?'url(#hatch)':f.color;
    h+='<polygon class="z" data-f="'+o.f+'" points="'+pts+'" fill="'+fill+'" fill-opacity="'+(dim?.1:.55)+'" stroke="'+dark(f.color,.45)+'" stroke-opacity="'+(dim?.3:1)+'" stroke-width="2" vector-effect="non-scaling-stroke">'+(clickable?'<title>'+esc(D.zones[z].name+': '+f.name+(o.note?' ('+o.note+')':''))+'</title>':'')+'</polygon>';
  });
  return h+'</svg>';
}
function mini(day,o){o=o||{};var pts='';(o.events||[]).forEach(function(id){IDX.events[id].points.forEach(function(p){pts+='<i style="left:'+p[0]*100+'%;top:'+p[1]*100+'%"></i>'})});
  return '<a class="mini" href="#/map/'+(o.day||day)+(o.ev?'/'+o.ev:'')+'" aria-label="'+esc(o.label||'Открыть карту')+'"><img src="img/map.webp" alt="" loading="lazy">'+zonesSVG(day,o.focus,false)+pts+'</a>'}
/* ---------- закладки ---------- */
var MEM={};var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return k in MEM?MEM[k]:d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){MEM[k]=v}}};
function marks(){return LS.get('magbat.bookmarks',[])}
function favBtn(t,id){var on=marks().indexOf(t+'/'+id)>-1;return '<button class="btn fav" data-fav="'+t+'/'+id+'" aria-pressed="'+on+'">'+(on?'★ В подборке':'☆ В подборку')+'</button>'}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-fav]');
  if(b){var k=b.getAttribute('data-fav'),m=marks(),i=m.indexOf(k);if(i>-1)m.splice(i,1);else m.push(k);LS.set('magbat.bookmarks',m);var on=i===-1;b.setAttribute('aria-pressed',on);b.textContent=on?'★ В подборке':'☆ В подборку';if(route().p[0]==='bookmarks')render();return}
  var g=e.target.closest('[data-go]');
  if(g){e.preventDefault();var el=document.getElementById(g.getAttribute('data-go'));if(el){el.scrollIntoView({block:'start'});el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}return}
  if(e.target.closest('[data-skip]')){e.preventDefault();main.focus()}
});
/* ---------- вспомогательные блоки ---------- */
function tocBlock(items){return '<nav class="toc panel" aria-label="Оглавление"><strong>Оглавление</strong><ol>'+items.map(function(i){return '<li><a href="#" data-go="'+i[0]+'">'+esc(i[1])+'</a></li>'}).join('')+'</ol></nav>'}
function sec(id,t,body){return '<section id="'+id+'"><h2>'+esc(t)+'</h2>'+body+'</section>'}
function ps(a){return a.map(function(p){return '<p>'+esc(p)+'</p>'}).join('')}
function evList(ids){if(!ids||!ids.length)return '<p class="empty">Нет связанных событий.</p>';return '<ul class="list">'+ids.map(function(id){var e=IDX.events[id];return '<li>'+A('event',id,e.n+'. '+e.title)+' <span class="note">· '+esc(e.date)+'</span></li>'}).join('')+'</ul>'}
function neigh(ids){return ids.length?ids.map(function(id){return A('event',id,IDX.events[id].title)}).join(', '):'—'}
var LINKS=[
 ['hero/danko','Данко'],['hero/larra','Ларр\\w*'],['hero/urvin','Урвин\\w*'],['hero/korol-zhab','[Кк]оро(?:ль|ля|лю) жаб\\w*'],['hero/tritone','[Мм]олод\\w+ тритон\\w*'],
 ['hero/hyumar','Хьюмар\\w*'],['hero/vladyka','[Вв]ладык\\w*'],['hero/pravaya-ruka','[Пп]рав(?:ая|ой|ую|ого) рук\\w*'],['hero/starik','[Сс]тарик\\w*'],
 ['hero/fonarshchik','Фонарщик\\w*'],['hero/koroleva','[Кк]оролев\\w+'],['faction/mertvyaki','[Мм]ертвяк\\w*'],['faction/blednokozhie','[Бб]леднокож\\w*|[Уу]родц\\w+'],
 ['faction/zemnovodnye','[Бб]олотн\\w+'],['faction/orly','[Оо]рл\\w*']];
var LRE=new RegExp('(?:^|(?<=[^А-Яа-яЁё]))(?:'+LINKS.map(function(l){return '('+l[1]+')'}).join('|')+')','g');
function linkify(t){var out='',last=0,m;LRE.lastIndex=0;while((m=LRE.exec(t))){var gi=0;for(var i=1;i<m.length;i++)if(m[i]){gi=i-1;break}
  out+=esc(t.slice(last,m.index))+'<a href="#/'+LINKS[gi][0]+'">'+esc(m[0])+'</a>';last=m.index+m[0].length;if(m[0].length===0)LRE.lastIndex++}
  return out+esc(t.slice(last))}
/* ---------- страницы ---------- */
var P={};
P.home=function(){
  var e=D.eras;
  return '<div class="home-wrap"><h1 class="sr" style="position:absolute;left:-999px">Magbat онлайн-музей</h1><img class="logo" src="img/logo.webp" alt="Magbat онлайн-музей">'+
  '<div class="eras">'+e.map(function(x){return '<a class="era-card" href="#/epoch/'+x.id+'">'+img(x.img,'Арт эпохи «'+x.title+'»','',false)+'<span>Эпоха '+x.n+' · '+esc(x.title)+'</span></a>'}).join('')+'</div>'+
  '<div class="btns"><a class="btn" href="#/catalog/epochs">Каталог</a><a class="btn" href="#/map">Карта</a><a class="btn" href="#/bookmarks">Моя подборка</a><a class="btn" href="#/about">О проекте</a></div></div>'};
P.epoch=function(p,extra){
  var e=IDX.eras[p[1]];if(!e)return nf();var i=D.eras.indexOf(e),pr=D.eras[i-1],nx=D.eras[i+1];
  var evs=D.events.filter(function(x){return x.era===e.id});
  var toc=tocBlock(e.chapters.map(function(c){return [c.id,c.title]}));
  var txt=e.chapters.map(function(c){
    var h=c.paras.map(function(t){return '<p>'+linkify(t)+'</p>'}).join('');
    if(c.events.length){h+='<p class="note">События главы: '+c.events.map(function(id){return A('event',id,IDX.events[id].n+'. '+IDX.events[id].title)}).join(', ')+'</p>'+mini(IDX.events[c.events[0]].start,{events:c.events,label:'Карта событий главы «'+c.title+'»'})}
    return sec(c.id,c.title,h)}).join('');
  return '<p class="note">'+(pr?A('epoch',pr.id,'← '+pr.title):'')+(pr&&nx?' · ':'')+(nx?A('epoch',nx.id,nx.title+' →'):'')+'</p><h1>Эпоха '+e.n+' из '+D.eras.length+': '+esc(e.title)+'</h1>'+
   '<div class="meta"><span>'+esc(e.period)+'</span></div><p class="lead">'+esc(e.desc)+'</p>'+
   '<div class="cols"><div class="txt">'+toc+txt+'</div><aside><div class="panel"><h3>События эпохи</h3>'+evList(evs.map(function(x){return x.id}))+'</div><h3>Карта эпохи</h3>'+mini(e.start===0?300:40300,{day:e.start===0?300:40300,label:'Карта эпохи'})+'<p class="note">Нажмите, чтобы открыть большую карту.</p>'+img(e.img,'Арт эпохи «'+e.title+'»','hero-img')+'</aside></div>'};
P.event=function(p){
  var e=IDX.events[p[1]];if(!e)return nf();var ep=IDX.eras[e.era],ch=null;
  ep.chapters.forEach(function(c){if(c.events.indexOf(e.id)>-1)ch=c});
  var zn=(e.zone||'').replace(/Z\d/g,function(z){return D.zones[z]?D.zones[z].name:z});
  var toc=tocBlock([['s1','Что произошло'],['s2','Итог'],['s3','Участники и место']]);
  return '<p class="note">'+A('epoch',ep.id,'Эпоха '+ep.n+' · '+ep.title)+'</p><h1>'+esc(e.n+'. '+e.title)+'</h1><div class="meta"><span>'+esc(e.date)+'</span></div>'+
   '<div class="cols"><div class="txt">'+toc+sec('s1','Что произошло','<p>'+esc(e.summary)+'</p>'+(ch?'<p class="note">Подробнее в летописи: <a href="#/epoch/'+ep.id+'/'+ch.id+'">глава «'+esc(ch.title)+'»</a></p>':''))+
   sec('s2','Итог','<p>'+esc(e.result)+'</p>')+sec('s3','Участники и место','<p><strong>Фракции:</strong> '+(e.factions.length?e.factions.map(badge).join(' '):'без фракции')+'</p><p><strong>Герои:</strong> '+(e.heroes.length?e.heroes.map(function(h){return A('hero',h)}).join(', '):'—')+'</p><p><strong>Место:</strong> '+esc(zn)+'</p>')+
   '<h2>Соседние события</h2><p><strong>Предшествующие:</strong> '+neigh(e.prev)+'</p><p><strong>Последующие:</strong> '+neigh(e.next)+'</p>'+favBtn('event',e.id)+'</div>'+
   '<aside>'+img(e.img,'Иллюстрация: '+e.title,'ev-img',false)+(e.imgTemp?'<p class="note">Временная иллюстрация (будет заменена).</p>':'')+'<h3>Место на карте</h3>'+mini(e.start,{events:[e.id],day:e.start,ev:e.id,label:'Показать место события на карте'})+'<p><a href="#/map/'+e.start+'/'+e.id+'">Открыть на большой карте</a></p></aside></div>'};
P.faction=function(p){
  var f=IDX.factions[p[1]];if(!f)return nf();
  var toc=tocBlock(f.sections.map(function(s,i){return ['fs'+i,s.t]}).concat([['fe','События']]));
  var txt=f.sections.map(function(s,i){return sec('fs'+i,s.t,s.p.map(function(t){return '<p>'+esc(t)+'</p>'}).join(''))}).join('');
  var heroes=f.heroes.length?'<ul class="list">'+f.heroes.map(function(h){var o=IDX.heroes[h];return '<li>'+A('hero',h)+(o.figure?' · <a href="#/figure/'+o.figure+'">фигура: '+esc(IDX.figures[o.figure].name)+'</a>':'')+'</li>'}).join('')+'</ul>':'<p class="empty">Известных героев нет.</p>';
  return '<h1>'+esc(f.name)+'</h1><div class="meta"><span class="badge" style="background:'+f.color+';color:'+fg(f.color)+'">Цвет '+f.color+'</span><span>Земли: '+esc(f.zone)+'</span></div>'+
   '<div class="cols"><div class="txt">'+toc+'<section><h2>Знак</h2><p>'+esc(f.sign)+'</p></section>'+txt+
   '<section><h2>Соседи</h2><p>'+(f.neighbors.map(function(n){return A('faction',n)}).join(', ')||'—')+'</p></section><section><h2>Герои</h2>'+heroes+'</section>'+sec('fe','События',evList(f.events))+favBtn('faction',f.id)+'</div>'+
   '<aside>'+img(f.crest,'Знак: '+f.name,'hero-img')+'<h3>Территории по эпохам</h3><div class="maps-row"><figure>'+mini(300,{focus:f.id,label:'Эпоха I'})+'<figcaption>Эпоха I (День 300)</figcaption></figure><figure>'+mini(40300,{focus:f.id,day:40300,label:'Нашествие'})+'<figcaption>Нашествие (День 40 300)</figcaption></figure><figure>'+mini(40450,{focus:f.id,day:40450,label:'Эпоха II'})+'<figcaption>Эпоха II (День 40 450)</figcaption></figure></div></aside></div>'};
P.hero=function(p){
  var h=IDX.heroes[p[1]];if(!h)return nf();
  var toc=tocBlock(h.sections.map(function(s,i){return ['hs'+i,s.t]}).concat([['he','События']]));
  var txt=h.sections.map(function(s,i){return sec('hs'+i,s.t,'<p>'+esc(s.p[0])+'</p>')}).join('');
  return '<h1>'+esc(h.name)+'</h1><div class="meta"><span>Фракция: '+(h.faction?badge(h.faction):esc(h.factionNote||'нет'))+'</span><span>Родственники: '+esc(h.relatives||'нет')+'</span></div>'+
   '<div class="cols"><div class="txt">'+toc+txt+(h.note?'<p class="note">'+esc(h.note)+'</p>':'')+(h.figure?'<section><h2>Фигура в игре</h2><p>'+A('figure',h.figure,IDX.figures[h.figure].name)+'</p></section>':'')+sec('he','События',evList(h.events))+favBtn('hero',h.id)+'</div>'+
   '<aside>'+img(h.img,'Портрет: '+h.name,'hero-img')+'</aside></div>'};
P.figure=function(p){
  var f=IDX.figures[p[1]];if(!f)return nf();
  var rows=Object.keys(f.stats).map(function(k){return '<tr><th>'+k+'</th><td>'+esc(f.stats[k])+'</td></tr>'}).join('');
  var ab=f.abilities.length?'<ul class="list">'+f.abilities.map(function(a){return '<li><strong>'+esc(a.name)+'</strong> <span class="note">('+esc(a.kind)+')</span><br>'+esc(a.text)+'</li>'}).join('')+'</ul>':'<p class="empty">Способностей нет.</p>';
  return '<h1>'+esc(f.name)+'</h1><div class="meta"><span>'+esc(f.rarity)+' · '+esc(f.type)+'</span></div>'+
   '<div class="cols"><div class="txt"><table><tr><th>Герой</th><td>'+(f.hero?A('hero',f.hero):'нет'+(f.id==='totem'?' (создан Правой рукой)':''))+'</td></tr><tr><th>Фракция</th><td>'+(f.faction?badge(f.faction):'нет')+'</td></tr>'+rows+'</table>'+
   '<h2>Способности</h2>'+ab+'<h2>Описание</h2><p>'+esc(f.text||'')+'</p><h2>События</h2>'+evList(f.events)+'</div><aside>'+img(f.img,'Фигура: '+f.name,'hero-img')+(f.imgTemp?'<p class="note">Временное изображение (будет заменено фигурой на подставке).</p>':'')+'</aside></div>'};
P.catalog=function(p){
  var tab=p[1]||'epochs',T={epochs:'Эпохи',events:'События',factions:'Фракции',heroes:'Герои',figures:'Фигуры'};
  var tabs='<div class="tabs" role="tablist">'+Object.keys(T).map(function(k){return '<button role="tab" data-tab="'+k+'" aria-selected="'+(k===tab)+'">'+T[k]+'</button>'}).join('')+'</div>';
  function card(t,o,sub,im,wide){return '<a class="card'+(wide?' wide':'')+'" href="#/'+t+'/'+o.id+'">'+img(im,title(o))+'<div>'+esc(title(o))+'<small>'+esc(sub||'')+'</small></div></a>'}
  var h='';
  if(tab==='epochs')h='<div class="grid">'+D.eras.map(function(e){return card('epoch',e,e.period,e.img)}).join('')+'</div>';
  if(tab==='events')h=D.eras.map(function(e){return '<h2>Эпоха '+e.n+' · '+esc(e.title)+'</h2><div class="grid">'+D.events.filter(function(x){return x.era===e.id}).sort(function(a,b){return a.start-b.start||a.n-b.n}).map(function(x){return card('event',x,x.date,x.img,true)}).join('')+'</div>'}).join('');
  if(tab==='factions')h='<div class="grid">'+D.factions.map(function(f){return card('faction',f,f.zone,f.crest)}).join('')+'</div>';
  if(tab==='heroes')h='<div class="grid">'+D.heroes.map(function(x){return card('hero',x,x.faction?IDX.factions[x.faction].name:'без фракции',x.img)}).join('')+'</div>';
  if(tab==='figures')h='<div class="grid">'+D.figures.map(function(x){return card('figure',x,x.rarity+' · '+x.type,x.img)}).join('')+'</div>';
  return '<h1>Каталог</h1>'+tabs+(tab==='events'?'<p class="note">События идут по хронологии (по возрастанию дня) и сгруппированы по эпохам.</p>':'')+h};
P.about=function(){return '<h1>О проекте</h1><div class="txt"><h2>Авторство</h2><p>Учебный проект «Онлайн-музей» по вселенной игры Magbat (курс ППИ). Автор проекта и лора: Астанаев Марк Романович (ИТД-11М). Сайт сделан с помощью ИИ (Claude, модель Sonnet 5.5).</p>'+
 '<h2>Источники и лицензии</h2><ul class="list"><li>Лор, названия, события и персонажи придуманы автором проекта; часть описаний дописана с помощью ИИ.</li><li>Изображения созданы с помощью ИИ (Max, GPT); использованы в учебных целях.</li><li>Образы Ларры и Данко навеяны рассказом М. Горького «Старуха Изергиль».</li><li>Реальные персональные данные на сайте не используются.</li></ul>'+
 '<h2>Пометка</h2><p>Все персонажи, народы и события вымышлены, любые совпадения случайны.</p></div>'};
P.bookmarks=function(){
  var m=marks(),items=m.map(function(k){var a=k.split('/');return {t:a[0],id:a[1],o:get(a[0],a[1])}}).filter(function(x){return x.o});
  var list=items.length?'<ul class="list">'+items.map(function(x){return '<li>'+A(x.t,x.id,title(x.o))+' <span class="note">· '+TYPES[x.t]+'</span> <button class="btn" data-fav="'+x.t+'/'+x.id+'" style="min-height:36px;min-width:0;padding:0 12px">Убрать</button></li>'}).join('')+'</ul>':'<p class="empty">Подборка пуста. Откройте событие, фракцию или героя и нажмите «В подборку».</p>';
  var base=location.href.split('#')[0];
  var text='Моя подборка. Magbat онлайн-музей\n\n'+items.map(function(x){var o=x.o,d=x.t==='event'?o.date+'. '+o.summary:x.t==='faction'?o.sections.map(function(s){return s.t+': '+s.p[0]}).join(' '):o.sections.map(function(s){return s.t+': '+s.p[0]}).join(' ');return '['+TYPES[x.t]+'] '+title(o)+'\n'+d+'\n'+base+'#/'+x.t+'/'+x.id+'\n'}).join('\n');
  return '<h1>Моя подборка</h1><p class="lead">Сохранено в этом браузере (на другом устройстве подборка не появится).</p>'+list+(items.length?'<div class="row"><button class="btn" id="dl">Скачать .txt</button><button class="btn" id="cp">Скопировать текст</button></div><h2>Текст для заметок</h2><textarea id="tx" readonly rows="14" style="width:100%;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px;font:inherit">'+esc(text)+'</textarea>':'')};
function nf(){return '<h1>Страница не найдена</h1><p><a href="#/">На главную</a></p>'}
/* ---------- большая карта ---------- */
P.map=function(p){
  var ev=p[2]&&IDX.events[p[2]],day=ev?ev.start:(p[1]&&!isNaN(+p[1])?+p[1]:300);
  var ticks=D.events.map(function(e){return '<span class="tick" style="left:'+(e.start/D.maxDay*100)+'%"></span>'}).join('');
  var leg=D.factions.map(function(f){return '<a class="badge" href="#/faction/'+f.id+'" style="background:'+f.color+';color:'+fg(f.color)+'">'+esc(f.name)+'</a>'}).join('');
  return '<h1>Карта</h1><div class="mapctl"><label for="day"><strong id="dl2"></strong></label><div class="rangebox"><input id="day" type="range" min="0" max="'+D.maxDay+'" step="25" value="'+day+'">'+ticks+'</div>'+
   '<div class="row"><button class="btn" id="e1">Раскол · День 0</button><button class="btn" id="e2">Увядание · День 40 000</button><button class="btn" id="pv">◀ Предыдущее событие</button><button class="btn" id="nx">Следующее событие ▶</button></div></div>'+
   '<div class="vp" id="vp" tabindex="0" aria-label="Карта: перетаскивайте и масштабируйте"><div class="zoomb"><button id="zi" aria-label="Приблизить">+</button><button id="zo" aria-label="Отдалить">−</button><button id="zr" aria-label="Сбросить масштаб">⟲</button></div><div class="inner" id="inner"><img src="img/map.webp" alt="Карта острова: северо-запад заснежен, на севере горы, на востоке дремучий лес, на юге пески, на юго-западе чёрные скалы и болота" draggable="false"><span id="zl"></span></div></div>'+
   '<p class="note">Зоны окрашены в цвета фракций; красные метки показывают места событий. Нажмите на зону или метку.</p><div id="mi" class="panel"></div><div class="legend">'+leg+'</div>'};
function mapInit(p){
  var vp=$('#vp'),inner=$('#inner'),rng=$('#day'),st={z:1,x:0,y:0},ev=p[2]&&IDX.events[p[2]],layer=$('#zl');
  function fit(){var w=vp.clientWidth;inner.style.width=w+'px';inner.style.height=(w*3278/4096)+'px';clamp();apply()}
  function clamp(){var w=vp.clientWidth,h=vp.clientHeight,iw=w*st.z,ih=w*3278/4096*st.z;st.x=iw<=w?(w-iw)/2:Math.min(0,Math.max(w-iw,st.x));st.y=ih<=h?(h-ih)/2:Math.min(0,Math.max(h-ih,st.y))}
  function apply(){inner.style.transform='translate('+st.x+'px,'+st.y+'px) scale('+st.z+')';inner.style.setProperty('--z',st.z)}
  function zoomAt(f,cx,cy){var nz=Math.min(4,Math.max(1,st.z*f));f=nz/st.z;st.x=cx-(cx-st.x)*f;st.y=cy-(cy-st.y)*f;st.z=nz;clamp();apply()}
  function draw(){var d=+rng.value,e=eraOf(d),s=snap(d);
    $('#dl2').textContent='День '+fmt(d)+' · Эпоха '+e.n+' «'+e.title+'»';
    var cur=0;D.events.forEach(function(x){if(x.start<=d&&x.start>=cur)cur=x.start});
    var mk=D.events.filter(function(x){return x.start<=d}).map(function(x){var p0=x.points[0];return x.points.map(function(pt,i){return '<a class="mk'+(x.start===cur?'':' old')+'" href="#/event/'+x.id+'" style="left:'+pt[0]*100+'%;top:'+pt[1]*100+'%" aria-label="Событие '+x.n+': '+esc(x.title)+'"'+(ev&&ev.id===x.id?' data-hl':'')+'>'+x.n+'</a>'}).join('')}).join('');
    var old=inner.querySelectorAll('svg,.mk');for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
    inner.insertAdjacentHTML('beforeend',zonesSVG(d,null,true)+mk);
    var own=Object.keys(s.owners).map(function(z){var o=s.owners[z];return '<li><strong>'+esc(D.zones[z].name)+':</strong> '+(o.f?A('faction',o.f)+(o.note?' <span class="note">('+esc(o.note)+')</span>':'')+(o.contested?' · спорная':''):'ничья земля')+'</li>'}).join('');
    var near=D.events.filter(function(x){return x.start===cur&&x.start<=d}).map(function(x){return A('event',x.id,x.n+'. '+x.title)}).join(', ');
    $('#mi').innerHTML='<p><strong>Ближайшее прошедшее событие:</strong> '+(near||'—')+'</p><ul class="list">'+own+'</ul>'}
  rng.addEventListener('input',draw);
  function jump(v){rng.value=v;draw()}
  $('#e1').onclick=function(){jump(0)};$('#e2').onclick=function(){jump(40000)};
  var starts=D.events.map(function(x){return x.start}).filter(function(v,i,a){return a.indexOf(v)===i}).sort(function(a,b){return a-b});
  $('#pv').onclick=function(){var d=+rng.value,t=null;starts.forEach(function(v){if(v<d)t=v});jump(t===null?0:t)};
  $('#nx').onclick=function(){var d=+rng.value,t=null;for(var i=starts.length-1;i>=0;i--)if(starts[i]>d)t=starts[i];jump(t===null?D.maxDay:t)};
  $('#zi').onclick=function(){zoomAt(1.5,vp.clientWidth/2,vp.clientHeight/2)};$('#zo').onclick=function(){zoomAt(1/1.5,vp.clientWidth/2,vp.clientHeight/2)};$('#zr').onclick=function(){st.z=1;st.x=0;st.y=0;clamp();apply()};
  vp.addEventListener('wheel',function(e){e.preventDefault();var r=vp.getBoundingClientRect();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top)},{passive:false});
  vp.addEventListener('keydown',function(e){var s=60;if(e.key==='+'||e.key==='=')zoomAt(1.3,vp.clientWidth/2,vp.clientHeight/2);else if(e.key==='-')zoomAt(1/1.3,vp.clientWidth/2,vp.clientHeight/2);else if(e.key==='ArrowLeft')st.x+=s;else if(e.key==='ArrowRight')st.x-=s;else if(e.key==='ArrowUp')st.y+=s;else if(e.key==='ArrowDown')st.y-=s;else return;e.preventDefault();clamp();apply()});
  var ptr={},moved=false,last=0;
  vp.addEventListener('pointerdown',function(e){if(e.target.closest('.zoomb'))return;ptr[e.pointerId]={x:e.clientX,y:e.clientY};moved=false});
  vp.addEventListener('pointermove',function(e){var q=ptr[e.pointerId];if(!q)return;var ks=Object.keys(ptr);
    if(ks.length===1){var dx=e.clientX-q.x,dy=e.clientY-q.y;if(!moved&&Math.abs(dx)+Math.abs(dy)>4){moved=true;try{vp.setPointerCapture(e.pointerId)}catch(x){}}if(moved){st.x+=dx;st.y+=dy;clamp();apply()}}
    else if(ks.length===2){var o=ptr[ks[0]===String(e.pointerId)?ks[1]:ks[0]],d0=Math.hypot(q.x-o.x,q.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y),r=vp.getBoundingClientRect();moved=true;if(d0>0)zoomAt(d1/d0,(e.clientX+o.x)/2-r.left,(e.clientY+o.y)/2-r.top)}
    ptr[e.pointerId]={x:e.clientX,y:e.clientY}});
  function up(e){delete ptr[e.pointerId]}
  vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
  vp.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false;return}var z=e.target.closest('polygon.z');if(z)location.hash='#/faction/'+z.getAttribute('data-f')},true);
  window.addEventListener('resize',fit);
  fit();draw();
  if(ev){var pt=ev.points[0];st.z=2;var w=vp.clientWidth,h=vp.clientHeight;st.x=w/2-pt[0]*w*2;st.y=h/2-pt[1]*w*3278/4096*2;clamp();apply()}
}
/* ---------- оболочка: шапка, панель, подвал ---------- */
var NAV=[['catalog/epochs','📚','Каталог'],['map','🗺️','Карта'],['bookmarks','⭐','Моя подборка'],['about','ℹ️','О проекте']];
function shell(home,cur){
  hdr.hidden=home;side.hidden=home;ftr.hidden=home;document.body.classList.toggle('home',home);
  if(home)return;
  hdr.innerHTML='<a class="brand" href="#/"><img src="img/logo.webp" alt="">Magbat онлайн-музей</a><div class="search"><input id="q" type="search" placeholder="Поиск по названию" aria-label="Поиск по названию объектов" autocomplete="off"><ul class="results" id="res" hidden></ul></div><button class="burger" id="bg" aria-label="Открыть меню">☰</button>';
  side.innerHTML='<button class="closeb" id="cl" aria-label="Закрыть меню">×</button>'+NAV.map(function(n){return '<a href="#/'+n[0]+'"'+(cur===n[0].split('/')[0]?' aria-current="page"':'')+'><span class="ic" aria-hidden="true">'+n[1]+'</span><span>'+n[2]+'</span></a>'}).join('');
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
document.addEventListener('keydown',function(e){if(e.key==='Escape')side.classList.remove('open')});
var SEARCH=[];
['epoch','event','faction','hero','figure'].forEach(function(t){D[COLL[t]].forEach(function(o){SEARCH.push({t:title(o),y:TYPES[t],r:'#/'+t+'/'+o.id,k:title(o).toLowerCase()})})});
/* ---------- маршрутизация ---------- */
function route(){var h=location.hash.replace(/^#\/?/,'');var p=h.split('/').filter(Boolean);return {p:p.length?p:['home'],raw:h}}
var restore=null;
function render(){
  var r=route(),p=r.p,k=p[0],home=k==='home';
    main.innerHTML=(P[k]?P[k](p):nf());
  shell(home,k==='catalog'?'catalog':k);
  document.title=(main.querySelector('h1')&&!home?main.querySelector('h1').textContent+' · ':'')+'Magbat онлайн-музей';
  if(k==='map')mapInit(p);
  if(k==='catalog')Array.prototype.forEach.call(main.querySelectorAll('[data-tab]'),function(b){b.onclick=function(){location.hash='#/catalog/'+b.getAttribute('data-tab')}});
  if(k==='bookmarks'&&$('#dl')){$('#dl').onclick=function(){var b=new Blob([$('#tx').value],{type:'text/plain;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='moya-podborka.txt';document.body.appendChild(a);a.click();document.body.removeChild(a)};$('#cp').onclick=function(){var t=$('#tx');t.select();try{if(navigator.clipboard)navigator.clipboard.writeText(t.value);else document.execCommand('copy')}catch(e){}}}
  if(restore!==null){window.scrollTo(0,restore);restore=null}
  else if(k==='epoch'&&p[2]){var el=document.getElementById(p[2]);if(el)el.scrollIntoView()}
  else window.scrollTo(0,0);
  if(!home)LS.set('magbat.stop',{h:'#/'+r.raw,y:0});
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

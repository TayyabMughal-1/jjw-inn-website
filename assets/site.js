/* 14 Sires: navigation and shared behaviour */
(function(){
  /* ===== Morphing navigation ===== */
  (function(){
    var header=document.getElementById('header'),nav=document.getElementById('nav'),dd=document.getElementById('dd');
    var ORDER=['suites','explore','guides'],PAD=20,current=null,closeTimer;
    var panels={},triggers={};
    ORDER.forEach(function(id){panels[id]=dd.querySelector('[data-panel="'+id+'"]');triggers[id]=nav.querySelector('[data-menu="'+id+'"]');});
    function place(id){
      var p=panels[id],t=triggers[id].getBoundingClientRect(),h=header.getBoundingClientRect();
      var w=p.offsetWidth,ht=p.offsetHeight;
      var x=Math.min(Math.max(t.left-PAD,h.left+12),h.right-w-12);
      x-=(dd.offsetParent||header).getBoundingClientRect().left;
      dd.style.setProperty('--x',x+'px');dd.style.setProperty('--w',w+'px');dd.style.setProperty('--h',ht+'px');
    }
    function open(id){
      clearTimeout(closeTimer);
      if(id===current)return;
      var np=panels[id];
      if(!current){
        dd.classList.add('instant','snap');
        ORDER.forEach(function(k){panels[k].classList.add('snap');panels[k].removeAttribute('data-state');});
        place(id);void dd.offsetWidth;
        dd.classList.remove('snap');ORDER.forEach(function(k){panels[k].classList.remove('snap');});
        dd.classList.add('open');
        requestAnimationFrame(function(){dd.classList.remove('instant');});
      }else{
        var dir=ORDER.indexOf(id)>ORDER.indexOf(current)?1:-1;
        panels[current].setAttribute('data-state',dir>0?'exit-left':'exit-right');
        np.classList.add('snap');np.setAttribute('data-state',dir>0?'exit-right':'exit-left');
        void np.offsetWidth;np.classList.remove('snap');
        place(id);
      }
      np.setAttribute('data-state','active');
      ORDER.forEach(function(k){triggers[k].setAttribute('aria-expanded',k===id?'true':'false');});
      current=id;
    }
    function close(){
      dd.classList.remove('open');
      if(current)panels[current].removeAttribute('data-state');
      ORDER.forEach(function(k){triggers[k].setAttribute('aria-expanded','false');});
      current=null;
    }
    function scheduleClose(ms){clearTimeout(closeTimer);closeTimer=setTimeout(close,ms==null?140:ms);}
    ORDER.forEach(function(id){
      var t=triggers[id];
      t.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')open(id);});
      t.addEventListener('click',function(){current===id?close():open(id);});
    });
    document.getElementById('story-link').addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')scheduleClose(60);});
    nav.addEventListener('pointerenter',function(){clearTimeout(closeTimer);});
    nav.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')scheduleClose();});
    nav.addEventListener('focusout',function(e){if(!nav.contains(e.relatedTarget))scheduleClose(0);});
    document.addEventListener('pointerdown',function(e){if(current&&!nav.contains(e.target))close();});
    addEventListener('resize',function(){if(current)place(current);});
    /* suites list: hover/focus swaps the preview photo */
    var items=dd.querySelectorAll('.d-item'),imgs=dd.querySelectorAll('.d-media img');
    items.forEach(function(it){function act(){items.forEach(function(x){x.classList.toggle('is-active',x===it);});imgs.forEach(function(im,i){im.classList.toggle('is-active',String(i)===it.dataset.img);});}
      it.addEventListener('pointerenter',act);it.addEventListener('focus',act);});
    /* close the menu after choosing a link (same-page anchors) */
    dd.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){close();});});
    /* mobile sheet */
    var mb=header.querySelector('.hn-menu'),sheet=document.getElementById('sheet');
    function setSheet(o){sheet.classList.toggle('open',o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Close menu':'Open menu');}
    mb.addEventListener('click',function(){setSheet(!sheet.classList.contains('open'));});
    sheet.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){setSheet(false);});});
    document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(current){var t=triggers[current];close();t.focus();}if(sheet.classList.contains('open')){setSheet(false);mb.focus();}});
    /* hairline under the bar once the page scrolls */
    var hero=document.querySelector('.wf-frame');function sc(){header.classList.toggle('scrolled',header.classList.contains('hn-over')&&hero?hero.getBoundingClientRect().bottom<90:scrollY>8);}addEventListener('scroll',sc,{passive:true});sc();
  })();
    var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
})();

/* ===== Engagement layer ===== */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* scroll reveal: groups stagger their children */
  if('IntersectionObserver' in window&&!reduce){
    var sel='.sec-head,.split>*,.slist>*,.cmp-wrap,.stats>div,.finder,.moment,.grid-3>*,.grid-4>*,.spots>*,.ways>*,.dist>li,.rooms>*,.hl>div,.others>*,.know>div,.cta-band,.faq-group,.form-card,.side-card,.article h2,.article .cover,.area>*,.g-feature,.related';
    var els=[].slice.call(document.querySelectorAll(sel)).filter(function(e){return !e.closest('.hn,.lb,.sc')&&e.getBoundingClientRect().top>innerHeight*.9&&!e.closest('.why-sec');});
    if(els.length){document.documentElement.classList.add('js-rv');
      els.forEach(function(e){var p=e.parentElement,i=[].indexOf.call(p.children,e);e.classList.add('rv');e.style.setProperty('--d',Math.min(i,5));});
      var ro=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');ro.unobserve(x.target);}});},{rootMargin:'0px 0px -8% 0px'});
      els.forEach(function(e){ro.observe(e);});}
  }
  /* reading progress on articles */
  var art=document.querySelector('.article');
  if(art){var bar=document.createElement('div');bar.className='progress';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
    var upd=function(){var r=art.getBoundingClientRect(),t=r.height-innerHeight;bar.style.transform='scaleX('+Math.max(0,Math.min(1,-r.top/(t>0?t:1)))+')';};
    addEventListener('scroll',upd,{passive:true});upd();}
  /* back to top */
  var tt=document.createElement('button');tt.type='button';tt.className='to-top';tt.setAttribute('aria-label','Back to top');
  tt.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg>';document.body.appendChild(tt);
  tt.addEventListener('click',function(){scrollTo({top:0,behavior:reduce?'auto':'smooth'});var h=document.querySelector('.hn-logo');h&&h.focus({preventScroll:true});});
  addEventListener('scroll',function(){tt.classList.toggle('show',scrollY>innerHeight*1.4);},{passive:true});
})();

/* ===== Booking drawer ===== */
(function(){
  var BOOK={"can": "https://jjwinn.guestybookings.com/properties/643983b5b7f8d900a2d8927f", "ell": "https://jjwinn.guestybookings.com/properties/6440378c4bd26600357f57a0"},STAYS={can:{n:'The Cannonborough Suite',s:'Iron queen bed · up to 2',img:'img/can-bed-wide.jpg',max:2},ell:{n:'The Elliotborough Apartment',s:'One bedroom · up to 4',img:'img/ell-living.jpg',max:4}};
  var st={stay:null,ci:null,co:null,a:2,c:0,view:null},opener=null;
  var M=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function d0(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate());}
  function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function nice(d){return d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});}
  var today=d0(new Date());st.view=new Date(today.getFullYear(),today.getMonth(),1);
  var ov=document.createElement('div');ov.className='bk-ov';
  var el=document.createElement('aside');el.className='bk';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','bkT');el.hidden=true;
  el.innerHTML='<div class="bk-h"><b id="bkT">Check availability</b><button type="button" class="bk-x" aria-label="Close"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button></div>'+
   '<div class="bk-body" id="bkForm">'+
   '<p class="bk-lbl">Dates</p><div class="bk-card"><div class="bk-cal-h"><b id="bkM"></b><div class="bk-nav"><button type="button" id="bkP" aria-label="Previous month"><svg class="ic" aria-hidden="true"><use href="#i-left"/></svg></button><button type="button" id="bkN" aria-label="Next month"><svg class="ic" aria-hidden="true"><use href="#i-right"/></svg></button></div></div>'+
   '<div class="bk-grid" aria-hidden="true">'+['Su','Mo','Tu','We','Th','Fr','Sa'].map(function(x){return '<span class="bk-dow">'+x+'</span>';}).join('')+'</div><div class="bk-grid" id="bkDays"></div>'+
   '<p class="bk-tip">Pick your check-in, then your check-out date.</p><div class="bk-sum"><span>Check-in<br><b id="bkCi">Select a date</b></span><span style="text-align:right">Check-out<br><b id="bkCo">Select a date</b></span></div></div>'+
   '<p class="bk-lbl">Guests</p><div class="bk-card"><div class="bk-row"><span>Adults<small>Age 13+</small></span><span class="bk-step"><button type="button" data-g="a" data-d="-1" aria-label="Fewer adults">−</button><output id="bkA">2</output><button type="button" data-g="a" data-d="1" aria-label="More adults">+</button></span></div>'+
   '<div class="bk-row"><span>Children<small>Ages 2–12</small></span><span class="bk-step"><button type="button" data-g="c" data-d="-1" aria-label="Fewer children">−</button><output id="bkC">0</output><button type="button" data-g="c" data-d="1" aria-label="More children">+</button></span></div></div>'+
   '<p class="bk-note"><svg class="ic ic-sm" aria-hidden="true"><use href="#i-check"/></svg><span id="bkNote">Check-in 4:00 PM · check-out 11:00 AM. Smoke-free, no pets.</span></p></div>'+
   '<div class="bk-body" id="bkRes" hidden><button type="button" class="bk-back" id="bkBack">← Change dates or guests</button><p class="bk-rsum" id="bkRsum"></p><div class="bk-list" id="bkList"></div></div>'+
   '<div class="bk-f"><button type="button" class="bk-go" id="bkGo">Select your dates</button><p class="bk-msg" id="bkMsg" role="status"></p></div>';
  document.body.appendChild(ov);document.body.appendChild(el);
  var $=function(i){return document.getElementById(i);};
  function paint(){
    var mx=4;if(st.a+st.c>mx){st.c=Math.max(0,mx-st.a);if(st.a>mx)st.a=mx;}
    $('bkA').textContent=st.a;$('bkC').textContent=st.c;
    el.querySelectorAll('.bk-step button').forEach(function(b){var k=b.dataset.g,d=+b.dataset.d;b.disabled=d<0?(k==='a'?st.a<=1:st.c<=0):(st.a+st.c>=mx);});
    var v=st.view;$('bkM').textContent=M[v.getMonth()]+' '+v.getFullYear();
    $('bkP').disabled=v<=new Date(today.getFullYear(),today.getMonth(),1);
    var first=new Date(v.getFullYear(),v.getMonth(),1),n=new Date(v.getFullYear(),v.getMonth()+1,0).getDate(),h='';
    for(var i=0;i<first.getDay();i++)h+='<span></span>';
    for(var dd=1;dd<=n;dd++){var d=new Date(v.getFullYear(),v.getMonth(),dd),t=+d,c='bk-d';
      if(st.ci&&t===+st.ci)c+=' s';if(st.co&&t===+st.co)c+=' e';if(st.ci&&st.co&&t>+st.ci&&t<+st.co)c+=' in';if(t===+today)c+=' today';
      h+='<button type="button" class="'+c+'" data-t="'+t+'"'+(d<today?' disabled':'')+' aria-label="'+d.toDateString()+'"'+((st.ci&&t===+st.ci)||(st.co&&t===+st.co)?' aria-pressed="true"':'')+'>'+dd+'</button>';}
    $('bkDays').innerHTML=h;
    $('bkCi').textContent=st.ci?nice(st.ci):'Select a date';$('bkCo').textContent=st.co?nice(st.co):'Select a date';
    var go=$('bkGo'),nights=st.ci&&st.co?Math.round((st.co-st.ci)/864e5):0;
    go.disabled=!nights;go.textContent=nights?'Check availability · '+nights+' night'+(nights>1?'s':''):(st.ci?'Select your check-out date':'Select your dates');
    $('bkNote').textContent='Check-in 4:00 PM, check-out 11:00 AM. The Cannonborough Suite sleeps 2; the Elliotborough Apartment sleeps up to 4.';
  }
  el.addEventListener('click',function(e){
    var d=e.target.closest('.bk-d');if(d&&!d.disabled){var t=new Date(+d.dataset.t);
      if(!st.ci||st.co||t<=st.ci){st.ci=t;st.co=null;}else st.co=t;paint();$('bkMsg').textContent='';
      var nb=el.querySelector('.bk-d[data-t="'+(+t)+'"]');nb&&nb.focus();return;}
    var g=e.target.closest('.bk-step button');if(g&&!g.disabled){st[g.dataset.g]+= +g.dataset.d;paint();}
  });
  $('bkP').addEventListener('click',function(){st.view=new Date(st.view.getFullYear(),st.view.getMonth()-1,1);paint();});
  $('bkN').addEventListener('click',function(){st.view=new Date(st.view.getFullYear(),st.view.getMonth()+1,1);paint();});
  function view(res){$('bkForm').hidden=res;$('bkRes').hidden=!res;$('bkGo').parentNode.hidden=res;$('bkT').textContent=res?'Available stays':'Check availability';}
  $('bkGo').addEventListener('click',function(){if(!st.ci||!st.co)return;
    var n=Math.round((st.co-st.ci)/864e5),g=st.a+st.c,keys=Object.keys(STAYS);
    if(st.stay&&STAYS[st.stay])keys.sort(function(x){return x===st.stay?-1:1;});
    $('bkRsum').innerHTML='<b>'+nice(st.ci)+' → '+nice(st.co)+'</b> · '+n+' night'+(n>1?'s':'')+' · '+g+' guest'+(g>1?'s':'');
    $('bkList').innerHTML=keys.map(function(k){var s=STAYS[k],ok=g<=s.max,url=BOOK[k]+'?checkIn='+iso(st.ci)+'&checkOut='+iso(st.co)+'&minOccupancy='+g;
      return '<article class="bk-r'+(ok?'':' no')+'"><img src="'+s.img+'" alt=""><div><b>'+s.n+'</b><span>'+s.s+'</span>'+
        (ok?'<a class="bk-book" href="'+url+'" target="_blank" rel="noopener">Book this stay</a>':'<em>Sleeps up to '+s.max+'. Not available for '+g+' guests.</em>')+'</div></article>';}).join('')+
      '<p class="bk-fine">You\'ll confirm live availability and the total price on the next page.</p>';
    view(true);$('bkBack').focus();});
  $('bkBack').addEventListener('click',function(){view(false);$('bkGo').focus();});
  function open(stay,src,o){st.stay=(stay&&STAYS[stay])?stay:null;opener=src||document.activeElement;
    if(o){if(o.ci&&o.co){var p=function(s){var q=s.split('-');return new Date(+q[0],+q[1]-1,+q[2]);};st.ci=p(o.ci);st.co=p(o.co);st.view=new Date(st.ci.getFullYear(),st.ci.getMonth(),1);}if(o.a)st.a=o.a;if(o.c!=null)st.c=o.c;}
    view(false);paint();el.hidden=false;
    requestAnimationFrame(function(){el.classList.add('open');ov.classList.add('open');});document.body.classList.add('bk-lock');setTimeout(function(){var f=el.querySelector('.bk-d:not(:disabled)')||el.querySelector('.bk-x');f.focus();},60);}
  function close(){el.classList.remove('open');ov.classList.remove('open');document.body.classList.remove('bk-lock');setTimeout(function(){el.hidden=true;},450);opener&&opener.focus&&opener.focus();}
  el.querySelector('.bk-x').addEventListener('click',close);ov.addEventListener('click',close);
  el.addEventListener('keydown',function(e){if(e.key==='Escape'){close();return;}
    if(e.key==='Tab'){var f=[].slice.call(el.querySelectorAll('button:not(:disabled),a[href]')).filter(function(x){return x.offsetParent!==null;}),a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}});
  document.addEventListener('click',function(e){var t=e.target.closest('[data-book]');if(!t)return;e.preventDefault();open(t.dataset.book,t);});
  window.jjwBook=open;
})();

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

/* Booking is handled by the Cloudbeds bridge in app/booking-bridge.js. */

/* ===== Homepage location bars and guest review slider ===== */
(function(){
  var loc=document.getElementById('locList');
  if(loc){
    if('IntersectionObserver' in window){
      var observer=new IntersectionObserver(function(entries){
        if(entries.some(function(entry){return entry.isIntersecting;})){
          loc.classList.add('in');
          observer.disconnect();
        }
      },{threshold:.4});
      observer.observe(loc);
    }else loc.classList.add('in');
  }

  var slider=document.getElementById('rvSlider');
  var previous=document.getElementById('rvPrev');
  var next=document.getElementById('rvNext');
  if(!slider||!previous||!next)return;

  function step(){
    var card=slider.querySelector('.review');
    if(!card)return slider.clientWidth;
    var gap=parseFloat(getComputedStyle(slider).columnGap)||0;
    return card.getBoundingClientRect().width+gap;
  }
  function update(){
    previous.disabled=slider.scrollLeft<=2;
    next.disabled=slider.scrollLeft+slider.clientWidth>=slider.scrollWidth-2;
  }
  function move(direction){slider.scrollBy({left:direction*step(),behavior:'smooth'});}

  previous.addEventListener('click',function(){move(-1);});
  next.addEventListener('click',function(){move(1);});
  slider.addEventListener('scroll',update,{passive:true});
  slider.addEventListener('keydown',function(event){
    if(event.key==='ArrowLeft'){event.preventDefault();move(-1);}
    if(event.key==='ArrowRight'){event.preventDefault();move(1);}
  });
  addEventListener('resize',update);
  update();
})();

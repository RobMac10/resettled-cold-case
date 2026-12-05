/* Mary's road: animated map. Needs map-data.js (window.RMAP). No audio, no network. */
(function(){
'use strict';
var D=window.RMAP; if(!D) return;
var NS='http://www.w3.org/2000/svg';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var TAGS={real:'On the record',family:'Family record',made:'Made up',disagree:'Records disagree'};
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function h(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
[].forEach.call(document.querySelectorAll('[data-rmap]'),init);

function init(host){
  var exLink=host.getAttribute('data-exlink')||'';       // e.g. "index.html#" for the timeline page
  var wrap=h('section','rmap'); wrap.setAttribute('aria-label','Mary’s road, drawn as a map');
  var head=h('div','rmap-head'); head.appendChild(h('h3','', host.getAttribute('data-title')||'Mary’s road, from the workhouse to Deebing Creek'));
  var key=h('div','rm-key'); key.innerHTML='<span><i></i>on the record</span><span><i class="dot"></i>a guide only</span><span><i class="made"></i>made up in the story</span>'; head.appendChild(key);
  var stage=h('div','rmap-stage');
  var svgs={};
  D.maps.forEach(function(m){
    var svg=el('svg',{viewBox:'0 0 '+m.w+' '+m.h,role:'img','aria-label':'Map: '+m.id,class:'rm-map'});
    var meta=D.meta[m.id];
    var defs=el('defs',{},svg);
    var f=el('filter',{id:'wob-'+m.id,x:'-2%',y:'-2%',width:'104%',height:'104%'},defs);
    el('feTurbulence',{type:'fractalNoise',baseFrequency:'0.018',numOctaves:'2',seed:'4',result:'n'},f);
    el('feDisplacementMap',{in:'SourceGraphic',in2:'n',scale:'4.5'},f);
    el('rect',{class:'rm-paper',width:m.w,height:m.h},svg);
    var g=el('g',{filter:'url(#wob-'+m.id+')'},svg);
    el('path',{d:m.land,class:'rm-sea'},g);
    el('path',{d:m.land,class:'rm-land'},g);
    (meta.notes||[]).forEach(function(n){var t=el('text',{x:n.x,y:n.y,class:'rm-note','font-size':n.size},svg);t.textContent=n.text});
    if(meta.compass){var c=el('g',{class:'rm-compass',transform:'translate('+meta.compass.x+','+meta.compass.y+')'},svg);
      el('path',{d:'M0 -34 L9 8 L0 0 L-9 8 Z'},c);var tn=el('text',{x:-8,y:-42},c);tn.textContent='N';}
    if(meta.scale){var s=el('g',{class:'rm-scale',transform:'translate('+meta.scale.x+','+meta.scale.y+')'},svg);
      el('line',{x1:0,y1:0,x2:meta.scale.px,y2:0},s);el('line',{x1:0,y1:-7,x2:0,y2:7},s);el('line',{x1:meta.scale.px,y1:-7,x2:meta.scale.px,y2:7},s);
      var st=el('text',{x:meta.scale.px+10,y:6},s);st.textContent=meta.scale.label}
    m._g=el('g',{class:'rm-routes',filter:'url(#wob-'+m.id+')'},svg);
    m._pts={};
    Object.keys(m.points).forEach(function(k){
      var pm=meta.points[k]; if(!pm||pm.kind==='hidden') return;
      var p=m.points[k];
      var gp=el('g',{class:'rm-pt'+(pm.kind==='madepin'?' madepin':''),transform:'translate('+p.x+','+p.y+')'},svg);
      if(pm.kind==='about'||pm.kind==='madepin') el('circle',{r:26,class:'rm-halo'},gp);
      el('circle',{r:8,class:'rm-pulse'},gp);
      el('circle',{r:9,class:'rm-dot'},gp);
      var t=el('text',{x:pm.dx,y:pm.dy,'text-anchor':pm.anchor,class:'rm-label'+(pm.label.length>22?' small':'')},gp); t.textContent=pm.label;
      m._pts[k]=gp;
    });
    m._segs={};
    stage.appendChild(svg); svgs[m.id]=svg; m._svg=svg;
  });
  var byMap={}; D.maps.forEach(function(m){byMap[m.id]=m});
  // build route elements per segment
  Object.keys(D.segs).forEach(function(id,i){
    var s=D.segs[id], m=byMap[s.map];
    var mask=el('mask',{id:'mk-'+id,maskUnits:'userSpaceOnUse',x:0,y:0,width:m.w,height:m.h},m._svg.querySelector('defs'));
    var rv=el('path',{d:s.d,fill:'none',stroke:'#fff','stroke-width':14,'stroke-linecap':'round',pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':1},mask);
    var ln=el('path',{d:s.d,class:'rm-line '+s.kind,mask:'url(#mk-'+id+')',opacity:0},m._g);
    s._rv=rv; s._ln=ln; s._len=rv.getTotalLength?0:0;
    m._segs[id]=s;
    var tr=el('circle',{r:9,class:'rm-trav',opacity:0},m._g); s._tr=tr;
  });
  var card=h('div','rmap-card'); card.setAttribute('aria-live','polite');
  var when=h('p','rm-when'),title=h('h4','rm-title'),text=h('p','rm-text'),meta=h('div','rm-meta');
  card.appendChild(when);card.appendChild(title);card.appendChild(text);card.appendChild(meta);
  var ctl=h('div','rmap-ctl');
  var bBack=h('button','alt','◀ Back'),bPlay=h('button','','▶ Play the road'),bNext=h('button','alt','Next ▶'),bFs=h('button','alt','Full screen');
  [bBack,bPlay,bNext].forEach(function(b){b.type='button';ctl.appendChild(b)});
  if(document.fullscreenEnabled){bFs.type='button';ctl.appendChild(bFs)}
  var dots=h('div','rm-dots'); dots.setAttribute('role','group');dots.setAttribute('aria-label','Stages');
  ctl.appendChild(dots);
  wrap.appendChild(head);wrap.appendChild(stage);wrap.appendChild(card);wrap.appendChild(ctl);
  host.innerHTML='';host.appendChild(wrap);

  var S=D.stages,cur=-1,raf=0,timer=0,playing=false;
  S.forEach(function(st,i){var b=h('button');b.type='button';b.setAttribute('aria-label','Stage '+(i+1)+': '+st.title);b.addEventListener('click',function(){pause();go(i)});dots.appendChild(b)});
  function setCard(st){
    when.textContent=st.date;title.textContent=st.title;text.textContent=st.text;meta.innerHTML='';
    var tg=h('span','rm-tag '+st.tag,TAGS[st.tag]||'');meta.appendChild(tg);
    var src=h('span','',' Source: '+st.src);meta.appendChild(src);
    if(st.ex){var a=h('a','', 'Exhibit '+st.ex);a.href=(exLink?exLink:'#')+'ex-'+st.ex.toLowerCase();meta.appendChild(a)}
  }
  function showMap(id){D.maps.forEach(function(m){m._svg.classList.toggle('on',m.id===id)})}
  function paint(i,animate){
    var st=S[i]; showMap(st.map);
    // reset
    D.maps.forEach(function(m){Object.keys(m._pts).forEach(function(k){m._pts[k].classList.remove('seen','now')})});
    Object.keys(D.segs).forEach(function(id){var s=D.segs[id];s._rv.setAttribute('stroke-dashoffset',1);s._ln.setAttribute('opacity',0);s._tr.setAttribute('opacity',0)});
    // everything up to and including i is drawn (on the maps that are not active too)
    var drawnNow=[];
    for(var j=0;j<=i;j++){
      var sj=S[j]; byMap[sj.map]._pts[sj.at]&&byMap[sj.map]._pts[sj.at].classList.add('seen');
      sj.segs.forEach(function(id){var s=D.segs[id]; if(j<i||!animate){s._rv.setAttribute('stroke-dashoffset',0);s._ln.setAttribute('opacity',1)} else drawnNow.push(id)});
    }
    var cp=byMap[st.map]._pts[st.at]; if(cp){cp.classList.add('now')}
    // on the world map the Plymouth and Sydney pins show once their stage is reached
    if(st.map==='world'){['plymouth'].forEach(function(k){byMap.world._pts[k]&&byMap.world._pts[k].classList.add('seen')});}
    if(st.map==='world'&&i>=4){byMap.world._pts.sydney.classList.add('seen')}
    // pins on this map that belong to earlier stages on the same map
    S.forEach(function(sj,j){if(j<=i&&sj.map===st.map&&byMap[sj.map]._pts[sj.at])byMap[sj.map]._pts[sj.at].classList.add('seen')});
    drawnNow.forEach(function(id){travel(id)});
    if(st.map==='world'&&i===3){} 
  }
  function travel(id){
    var s=D.segs[id]; var path=s._rv; var L=path.getTotalLength(); var dur=reduce?1:2600; var t0=null;
    s._ln.setAttribute('opacity',1); s._tr.setAttribute('opacity',reduce?0:1);
    cancelAnimationFrame(raf);
    function step(ts){ if(t0===null)t0=ts; var t=Math.min(1,(ts-t0)/dur); var e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
      s._rv.setAttribute('stroke-dashoffset',1-e); var p=path.getPointAtLength(L*e); s._tr.setAttribute('cx',p.x); s._tr.setAttribute('cy',p.y);
      if(t<1) raf=requestAnimationFrame(step); else {s._tr.setAttribute('opacity',0); if(playing) schedule();} }
    raf=requestAnimationFrame(step);
  }
  function go(i,animate){
    i=Math.max(0,Math.min(S.length-1,i)); cur=i; if(animate===undefined)animate=true;
    paint(i,animate&&!reduce); setCard(S[i]);
    if(!S[i].segs.length&&playing) schedule();
    [].forEach.call(dots.children,function(b,j){b.className=j<i?'seen':(j===i?'now':'');b.setAttribute('aria-current',j===i?'step':'false')});
    bBack.disabled=i===0; bNext.disabled=i===S.length-1;
    if(i===S.length-1&&playing){pause(true)}
  }
  function schedule(){clearTimeout(timer); timer=setTimeout(function(){ if(playing&&cur<S.length-1) go(cur+1) },reduce?1500:6500)}
  function pause(done){playing=false;clearTimeout(timer);bPlay.textContent=done===true?'▶ Play again':'▶ Play the road'}
  function play(){ if(cur>=S.length-1) cur=-1; playing=true; bPlay.textContent='❚❚ Pause'; go(cur+1) }
  bPlay.addEventListener('click',function(){ if(playing) pause(); else play() });
  bNext.addEventListener('click',function(){pause();go(cur+1)});
  bBack.addEventListener('click',function(){pause();go(cur-1,false)});
  bFs.addEventListener('click',function(){ if(!document.fullscreenElement) wrap.requestFullscreen(); else document.exitFullscreen() });
  wrap.addEventListener('keydown',function(e){ if(e.key==='ArrowRight'){e.stopPropagation();pause();go(cur+1)} else if(e.key==='ArrowLeft'){e.stopPropagation();pause();go(cur-1,false)} });
  go(0,false);
  host.rmap={go:go,play:play,pause:pause,cur:function(){return cur},len:S.length};
}
})();

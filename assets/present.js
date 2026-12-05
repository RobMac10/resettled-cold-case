/* Big-screen view: one step per screen. Next reveals the next line of a document; then moves on. */
(function(){
'use strict';
var slides=[].slice.call(document.querySelectorAll('.slide')),num=document.getElementById('pnum'),i=0;
function lines(s){return [].slice.call(s.querySelectorAll('.ln'))}
function shown(s){return lines(s).filter(function(l){return l.classList.contains('on')}).length}
function setShown(s,n){lines(s).forEach(function(l,k){l.classList.toggle('on',k<n)})}
function show(n,all){i=Math.max(0,Math.min(slides.length-1,n));
 slides.forEach(function(s,k){s.classList.toggle('on',k===i)});
 var s=slides[i]; setShown(s,all?lines(s).length:0);
 if(num) num.textContent=String(i+1);
 if(history.replaceState) history.replaceState(null,'','#'+(i+1));
 var d=document.getElementById('deck'); if(d) d.scrollTop=0;
 var im=s.querySelector('img.fs'); if(im) im.classList.remove('fs');}
function rm(s){var m=s.querySelector('[data-rmap]');return m&&m.rmap?m.rmap:null}
function next(){var s=slides[i],L=lines(s),k=shown(s); var r=rm(s); if(r&&r.cur()<r.len-1){r.pause();r.go(r.cur()+1);return} if(k<L.length){setShown(s,k+1);scroll(s)} else show(i+1)}
function prev(){var s=slides[i],k=shown(s); var r=rm(s); if(r&&r.cur()>0){r.pause();r.go(r.cur()-1,false);return} if(k>0) setShown(s,k-1); else show(i-1,true)}
function scroll(s){var on=s.querySelectorAll('.ln.on'); var l=on[on.length-1]; if(l&&l.scrollIntoView) l.scrollIntoView({block:'nearest',behavior:'smooth'})}
document.getElementById('next').addEventListener('click',next);
document.getElementById('prev').addEventListener('click',prev);
document.addEventListener('keydown',function(e){var t=e.target&&e.target.tagName; if(t==='INPUT'||t==='TEXTAREA')return;
 if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();next()}
 else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();prev()}
 else if(e.key==='Home')show(0); else if(e.key==='End')show(slides.length-1,true);
 else if(e.key==='f'||e.key==='F')toggleFs();
 else if(e.key==='s'||e.key==='S'){var b=slides[i].querySelector('.reveal-btn'); if(b)b.click()}});
function toggleFs(){var d=document; if(!d.fullscreenElement){if(d.documentElement.requestFullscreen)d.documentElement.requestFullscreen()} else if(d.exitFullscreen)d.exitFullscreen()}
document.getElementById('fs').addEventListener('click',toggleFs);
[].forEach.call(document.querySelectorAll('.reveal-btn'),function(b){b.addEventListener('click',function(){var r=b.nextElementSibling,open=r.hasAttribute('hidden'); if(open)r.removeAttribute('hidden'); else r.setAttribute('hidden',''); b.setAttribute('aria-expanded',String(open)); b.textContent=open?b.textContent.replace('Show','Hide'):b.textContent.replace('Hide','Show')})});
[].forEach.call(document.querySelectorAll('.slide-img img'),function(im){im.addEventListener('click',function(){im.classList.toggle('fs')})});
var x0=null; document.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',function(e){if(x0===null)return; var dx=e.changedTouches[0].clientX-x0; x0=null; if(e.target.closest&&e.target.closest('input,.reveal,.reveal-btn,img'))return; if(Math.abs(dx)>60){if(dx<0)next();else prev()}},{passive:true});
function fromHash(){var h=parseInt((location.hash||'').replace('#',''),10); if(isNaN(h))h=1; show(h-1,true); setShown(slides[i],0)}
window.addEventListener('hashchange',function(){var h=parseInt((location.hash||'').replace('#',''),10); if(!isNaN(h)&&h-1!==i)show(h-1)});
fromHash();
})();

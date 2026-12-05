(function(){
'use strict';
var root=document.documentElement; root.classList.add('js');
var KEY='resettled-case-v1';
var tabs=[].slice.call(document.querySelectorAll('[role=tab]'));
var panels={page:document.getElementById('page'),case:document.getElementById('case'),finding:document.getElementById('finding'),sleuth:document.getElementById('sleuth')};
function show(n,top){ if(!panels[n]) n='page';
 Object.keys(panels).forEach(function(k){panels[k].classList.toggle('active',k===n)});
 tabs.forEach(function(t){t.setAttribute('aria-selected',String(t.dataset.tab===n))});
 if(top!==undefined&&history.replaceState) history.replaceState(null,'','#'+n);
 grow(); if(top){var t=document.querySelector('.tabs'); if(t) t.scrollIntoView({behavior:'smooth',block:'start'});}}
tabs.forEach(function(t){t.addEventListener('click',function(){show(t.dataset.tab,true)})});
[].forEach.call(document.querySelectorAll('[data-goto]'),function(b){b.addEventListener('click',function(){show(b.dataset.goto,true)})});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]'); if(a){var n=a.getAttribute('href').slice(1); if(panels[n]){e.preventDefault();show(n,true)} else if(/^ex-/.test(n)){e.preventDefault(); history.replaceState(null,'','#'+n); fromHash()}}});
function fromHash(){var n=(location.hash||'').replace('#','');
 if(/^ex-/.test(n)&&document.getElementById(n)){show('case'); setTimeout(function(){var e=document.getElementById(n); if(e){e.scrollIntoView({behavior:'smooth',block:'start'}); e.classList.add('flash'); setTimeout(function(){e.classList.remove('flash')},2200)}},120); setTimeout(function(){var e=document.getElementById(n); if(e) e.scrollIntoView({block:'start'})},900); return}
 show(panels[n]?n:'page')}
window.addEventListener('hashchange',fromHash); fromHash();
// easy-read
var easy=document.getElementById('easy-read'),EK=KEY+'-easy';
function applyEasy(on){document.body.classList.toggle('easy-read',!!on); if(easy){easy.checked=!!on;easy.setAttribute('aria-checked',on?'true':'false');var s=document.querySelector('.easy-state'); if(s)s.textContent=on?'On':'Off'} try{localStorage.setItem(EK,on?'1':'0')}catch(e){}}
if(easy){var se=false;try{se=localStorage.getItem(EK)==='1'}catch(e){} applyEasy(se); easy.addEventListener('change',function(){applyEasy(easy.checked)})}
// saved answers
var data={}; try{data=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
var fields=[].slice.call(document.querySelectorAll('[data-key]'));
var radios=[].slice.call(document.querySelectorAll('input[type=radio][name]'));
function size(f){if(f.tagName!=='TEXTAREA')return; f.style.height='auto'; f.style.height=(f.scrollHeight+2)+'px'}
function grow(){if(fields)fields.forEach(size)}
fields.forEach(function(f){var k=f.dataset.key;
 if(f.type==='checkbox'){ if(data[k]) f.checked=true; f.addEventListener('change',function(){data[k]=f.checked;save()}); }
 else{ if(data[k]) f.value=data[k]; f.addEventListener('input',function(){data[k]=f.value;save();size(f)}); f.addEventListener('change',function(){data[k]=f.value;save()}); }});
radios.forEach(function(r){if(data[r.name]===r.value) r.checked=true; r.addEventListener('change',function(){data[r.name]=r.value;save()})});
window.addEventListener('resize',grow); window.addEventListener('beforeprint',grow); setTimeout(grow,50);
var clr=document.getElementById('clear');
if(clr) clr.addEventListener('click',function(){ if(!confirm('Clear everything you have written on this device?')) return; data={}; save(); fields.forEach(function(f){ if(f.type==='checkbox') f.checked=false; else f.value=''; size(f)}); radios.forEach(function(r){r.checked=false})});
// print
[].forEach.call(document.querySelectorAll('[data-print]'),function(b){b.addEventListener('click',function(){var p=document.getElementById(b.dataset.print); document.querySelectorAll('.panel').forEach(function(x){x.classList.remove('printing')}); p.classList.add('printing'); window.print(); setTimeout(function(){p.classList.remove('printing')},500)})});
// line-by-line documents
[].forEach.call(document.querySelectorAll('.doc-card'),function(card){
 var lines=[].slice.call(card.querySelectorAll('.docbody .ln')), count=card.querySelector('.doc-count'), n=0;
 function paint(){lines.forEach(function(l,i){l.classList.toggle('on',i<n)}); if(count) count.textContent=n+' of '+lines.length+' lines'; var nb=card.querySelector('[data-next]'); if(nb){nb.textContent=n===0?'Read the first line':(n>=lines.length?'All lines shown':'Read the next line'); nb.disabled=n>=lines.length}}
 card.querySelector('[data-next]').addEventListener('click',function(){ if(n<lines.length){n++;paint()} });
 card.querySelector('[data-all]').addEventListener('click',function(){n=lines.length;paint()});
 card.querySelector('[data-reset]').addEventListener('click',function(){n=0;paint()});
 paint();
});
[].forEach.call(document.querySelectorAll('[data-src]'),function(b){b.addEventListener('click',function(){var r=b.nextElementSibling; var open=r.hasAttribute('hidden'); if(open) r.removeAttribute('hidden'); else r.setAttribute('hidden',''); b.setAttribute('aria-expanded',String(open)); b.textContent=(open?'Hide ':'Show ')+b.textContent.replace(/^(Show|Hide) /,'')})});
var rb=document.getElementById('recap-btn'); if(rb) rb.addEventListener('click',function(){var r=document.getElementById('recap'); var open=r.hasAttribute('hidden'); if(open) r.removeAttribute('hidden'); else r.setAttribute('hidden',''); rb.setAttribute('aria-expanded',String(open)); rb.textContent=open?'Hide the recap':'Show the recap'});
// lightbox
var lb=document.getElementById('lightbox'),lbi=lb.querySelector('img');
document.addEventListener('click',function(e){var z=e.target.closest&&e.target.closest('.zoom'); if(z){lbi.src=z.dataset.full; lb.removeAttribute('hidden'); document.body.classList.add('lightbox-open')} else if(e.target===lb||e.target.closest('.lightbox-close')){lb.setAttribute('hidden','');document.body.classList.remove('lightbox-open')}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){lb.setAttribute('hidden','')}});
})();

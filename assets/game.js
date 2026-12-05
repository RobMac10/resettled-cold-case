/* Sort the Claims. No audio, no network, nothing leaves the device except the best score kept in localStorage. */
(function(){
'use strict';
var DATA=JSON.parse(document.getElementById('game-data').textContent);
var CLAIMS=DATA.claims, BINS=DATA.bins, LEVELS=DATA.levels;
var BEST_KEY='resettled-game-best-v1';
var $=function(id){return document.getElementById(id)};
var panels={intro:$('g-intro'),round:$('g-round'),play:$('g-play'),end:$('g-end'),final:$('g-final')};
var order=['fact','fiction','plausible','hearsay','propaganda'];
var S;

function show(name){
  Object.keys(panels).forEach(function(k){panels[k].hidden=(k!==name)});
  document.body.classList.toggle('g-playing',name==='play');
  window.scrollTo({top:0,left:0,behavior:'instant'});
}
function esc(t){var d=document.createElement('div');d.textContent=t;return d.innerHTML}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function stamp(b,extra){return '<span class="g-stamp b-'+b+(extra?' '+extra:'')+'">'+BINS[b].name+'</span>'}
function binsFor(level){return order.filter(function(b){return BINS[b].level<=level})}
function getBest(){try{return parseInt(localStorage.getItem(BEST_KEY)||'0',10)||0}catch(e){return 0}}
function setBest(n){try{localStorage.setItem(BEST_KEY,String(n))}catch(e){}}

/* ---------- start / levels ---------- */
function newGame(){
  S={level:1,score:0,streak:0,right:0,half:0,wrong:0,all:[],skipped3:false,roundScore:0,roundRight:0,roundN:0,q:[],i:0,state:'ask',cur:null,startedLevels:{}};
  roundIntro();
}
function roundIntro(){
  var L=LEVELS[S.level-1], n=CLAIMS.filter(function(c){return c.level===S.level}).length;
  var h='<p class="eyebrow">Level '+S.level+' of '+LEVELS.length+'</p><h2>'+esc(L.title)+'</h2><p class="g-lead">'+esc(L.blurb)+'</p>';
  h+='<p><b>'+n+' claims.</b> Boxes in this level:</p><ul class="g-binkey">'+binsFor(S.level).map(function(b){
    return '<li>'+stamp(b)+'<span>'+esc(BINS[b].def)+'</span></li>'}).join('')+'</ul>';
  if(L.newBox){h+='<p class="g-warnbox"><b>New box: '+BINS[L.newBox].name+'.</b> '+esc(BINS[L.newBox].tip)+'</p>'}
  if(L.note){h+='<p class="g-warnbox">'+esc(L.note)+'</p>'}
  h+='<div class="g-start"><button type="button" class="btn big" id="go">Start level '+S.level+'</button>';
  if(S.level===LEVELS.length){h+=' <button type="button" class="btn quiet" id="skip">Skip this level and finish</button>'}
  h+='</div>';
  $('g-round-body').innerHTML=h; show('round');
  $('go').addEventListener('click',startRound);
  if($('skip'))$('skip').addEventListener('click',function(){S.skipped3=true;finish()});
  $('go').focus({preventScroll:true});
}
function startRound(){
  S.q=shuffle(CLAIMS.filter(function(c){return c.level===S.level}));
  S.i=0;S.roundScore=0;S.roundRight=0;S.roundN=S.q.length;S.dots=[];
  buildBins(); show('play'); nextClaim();
}
function buildBins(){
  var bs=binsFor(S.level);
  $('g-bins').innerHTML=bs.map(function(b){
    return '<button type="button" class="g-bin b-'+b+'" data-bin="'+b+'" aria-label="Put it in '+BINS[b].name+'">'+stamp(b)+'<small>'+esc(BINS[b].short)+'</small></button>'}).join('');
  [].forEach.call($('g-bins').querySelectorAll('.g-bin'),function(btn){
    btn.addEventListener('click',function(){ if(S.state==='ask') answer(btn.dataset.bin,'tap') });
  });
}
function hud(){
  $('g-lvl').textContent='Level '+S.level+' · claim '+Math.min(S.i+1,S.roundN)+' of '+S.roundN;
  $('g-score').textContent=S.score;
  $('g-streak').textContent=S.streak>=2?('Streak '+S.streak+''):'';
  $('g-dots').innerHTML=S.q.map(function(c,k){
    var cls=k<S.dots.length?S.dots[k]:(k===S.i?'now':'');return '<i class="'+cls+'"></i>'}).join('');
}
function nextClaim(){
  if(S.i>=S.q.length){return endRound()}
  S.cur=S.q[S.i]; S.state='ask';
  var card=$('g-card');
  card.className='g-card'; card.removeAttribute('aria-disabled');
  card.setAttribute('tabindex','0');
  card.setAttribute('aria-label','Claim: '+S.cur.text+'. Press Enter to pick it up, then choose a box. Or drag it to a box.');
  card.innerHTML='<span class="g-tag">Claim '+(S.i+1)+'</span><span class="g-text"></span><span class="g-mark" aria-hidden="true"></span>';
  card.querySelector('.g-text').textContent=S.cur.text;
  $('g-fb').innerHTML=''; $('g-fb').hidden=true;
  var bins=$('g-bins'); bins.className='g-bins ready';
  [].forEach.call(bins.children,function(b){b.className=b.className.replace(/\s?(right|over)/g,'')});
  $('g-hint').textContent='Drag the claim into a box, or tap a box.';
  hud();
  if(S.i>0)card.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---------- answering ---------- */
function answer(bin,how){
  if(S.state!=='ask')return; S.state='fb';
  var c=S.cur, outcome, pts=0;
  if(bin===c.bin){outcome='ok';S.streak++;pts=10+(S.streak>=3?5:0);S.right++;S.roundRight++}
  else if(c.alt&&bin===c.alt){outcome='half';pts=5;S.half++;S.roundRight+=.5}
  else{outcome='no';S.streak=0;S.wrong++}
  S.score+=pts;S.roundScore+=pts;S.dots.push(outcome);
  S.all.push({id:c.id,pick:bin,outcome:outcome,level:S.level});
  var card=$('g-card'); card.classList.remove('picked','dragging'); card.classList.add('locked','stamped');
  card.setAttribute('tabindex','-1'); card.setAttribute('aria-disabled','true');
  card.querySelector('.g-mark').innerHTML=stamp(c.bin);
  if(outcome==='no'){card.classList.add('shake')}
  var bins=$('g-bins'); bins.className='g-bins locked';
  [].forEach.call(bins.children,function(b){b.classList.toggle('right',b.dataset.bin===c.bin)});
  var title=outcome==='ok'?['Spot on!','You got it.','Right again.'][S.right%3]:outcome==='half'?'A fair argument':'Not this time';
  var h='<h3>'+title+'</h3><p class="goes">It goes in: '+stamp(c.bin)+(outcome==='half'?' <span>You picked '+stamp(bin)+' and that can be argued.</span>':(outcome==='no'?' <span>You picked '+stamp(bin)+'.</span>':''))+'</p>';
  h+='<p class="why">'+esc(c.why)+'</p>';
  if(c.altNote){h+='<p class="alt"><b>Two boxes could fit.</b> '+esc(c.altNote)+'</p>'}
  h+='<p class="srcline note"><b>Source:</b> '+esc(c.src)+'</p>';
  h+='<p class="pts">'+(pts?('+'+pts+' points'+(outcome==='ok'&&S.streak>=3?' (streak bonus)':'')):'No points this time.')+'</p>';
  h+='<button type="button" class="btn big" id="g-next">'+(S.i+1>=S.q.length?'Finish level '+S.level:'Next claim')+'</button>';
  var fb=$('g-fb'); fb.className='g-fb '+outcome; fb.innerHTML=h; fb.hidden=false;
  $('g-hint').textContent='';
  hud();
  $('g-next').addEventListener('click',function(){S.i++;nextClaim()});
  $('g-next').focus({preventScroll:true});
  card.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---------- drag, tap and keyboard on the card ---------- */
(function(){
  var card=$('g-card'), drag=null, ghost=null;
  function binAt(x,y){var el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('.g-bin'):null}
  function over(b){[].forEach.call($('g-bins').children,function(k){k.classList.toggle('over',k===b)})}
  card.addEventListener('pointerdown',function(e){
    if(S.state!=='ask'||(e.button!==undefined&&e.button>0))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    try{card.setPointerCapture(e.pointerId)}catch(x){}
  });
  card.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
      drag.moved=true; card.classList.add('dragging'); card.classList.remove('picked');
      ghost=document.createElement('div'); ghost.className='g-ghost'; ghost.textContent=S.cur.text; document.body.appendChild(ghost);
    }
    if(drag.moved){
      ghost.style.transform='translate('+(e.clientX-60)+'px,'+(e.clientY-30)+'px) rotate(3deg)';
      over(binAt(e.clientX,e.clientY));
    }
  });
  function end(e,cancel){
    if(!drag||e.pointerId!==drag.id)return;
    var d=drag; drag=null;
    try{card.releasePointerCapture(e.pointerId)}catch(x){}
    if(ghost){ghost.remove();ghost=null}
    over(null); card.classList.remove('dragging');
    if(cancel)return;
    if(d.moved){
      var b=binAt(e.clientX,e.clientY);
      if(b&&S.state==='ask')answer(b.dataset.bin,'drag');
    }else if(S.state==='ask'){
      togglePick();
    }
  }
  card.addEventListener('pointerup',function(e){end(e,false)});
  card.addEventListener('pointercancel',function(e){end(e,true)});
  function togglePick(){
    var on=card.classList.toggle('picked');
    $('g-hint').textContent=on?'Picked up. Now tap the box where it belongs.':'Drag the claim into a box, or tap a box.';
  }
  card.addEventListener('keydown',function(e){
    if(S.state!=='ask')return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();togglePick();
      if(card.classList.contains('picked'))$('g-bins').firstElementChild.focus()}
  });
})();

/* ---------- end of a level ---------- */
function endRound(){
  var pct=S.roundRight/S.roundN, stars=pct>=.85?3:pct>=.6?2:1;
  var h='<p class="eyebrow">Level '+S.level+' done</p><h2>'+esc(LEVELS[S.level-1].title)+'</h2>';
  h+='<p class="g-stars" aria-label="'+stars+' of 3 stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</p>';
  h+='<p class="g-lead">You got <b>'+(Math.round(S.roundRight*2)/2)+'</b> of '+S.roundN+' right in this level. Score so far: <b>'+S.score+'</b>.</p>';
  h+='<p>'+(stars===3?'Sharp eyes. You can tell a record from a story.':stars===2?'Good work. A few of these are tricky, even for historians.':'These are hard. Every one you missed showed you something, so that is a good start.')+'</p>';
  var last=S.level>=LEVELS.length;
  h+='<div class="g-start"><button type="button" class="btn big" id="cont">'+(last?'See my results':'Go to level '+(S.level+1))+'</button></div>';
  $('g-end-body').innerHTML=h; show('end');
  $('cont').addEventListener('click',function(){ if(last)finish(); else{S.level++;roundIntro()} });
  $('cont').focus({preventScroll:true});
}

/* ---------- final screen ---------- */
function finish(){
  var N=S.all.length, pts=S.right+S.half*.5, pct=N?pts/N:0;
  var rank=pct>=.9?'Chief Record Keeper':pct>=.7?'Senior Detective':pct>=.5?'Junior Detective':'Keen Beginner';
  var best=getBest(), isBest=S.score>best; if(isBest)setBest(S.score);
  var h='<p class="eyebrow">Case reviewed</p><h2>Your results</h2>';
  h+='<p class="g-big" aria-label="Score '+S.score+'">'+S.score+' <small style="font-size:.35em">points</small></p>';
  h+='<p class="g-rank">'+rank+'</p>';
  h+='<p class="g-lead">'+S.right+' right, '+S.half+' fair arguments, '+S.wrong+' to look at again, out of '+N+' claims.'+(S.skipped3?' You skipped level 3.':'')+(isBest&&N?' <b>That is your best score on this device.</b>':'')+'</p>';
  var tally={};order.forEach(function(b){tally[b]=[0,0]});
  S.all.forEach(function(r){var c=byId(r.id);tally[c.bin][1]++;if(r.outcome!=='no')tally[c.bin][0]++});
  h+='<ul class="g-tally">'+order.filter(function(b){return tally[b][1]}).map(function(b){return '<li>'+stamp(b)+'<br>'+tally[b][0]+' of '+tally[b][1]+'</li>'}).join('')+'</ul>';
  var missed=S.all.filter(function(r){return r.outcome==='no'}).map(function(r){return byId(r.id)});
  if(missed.length){
    h+='<div class="g-card2"><h3 style="margin-top:0">Look again</h3><p>These are the ones to read once more. Each one has its source.</p><ul>'+missed.map(function(c){
      return '<li><details><summary>'+esc(c.text)+' '+stamp(c.bin)+'</summary><p>'+esc(c.why)+'</p><p class="note"><b>Source:</b> '+esc(c.src)+'</p></details></li>'}).join('')+'</ul></div>';
  }
  /* argue it */
  var pool=S.all.map(function(r){return byId(r.id)}).filter(function(c){return c.alt});
  var missedAlt=pool.filter(function(c){return missed.indexOf(c)>-1});
  var pick=shuffle(missedAlt).concat(shuffle(pool.filter(function(c){return missedAlt.indexOf(c)<0}))).slice(0,3);
  h+='<div class="g-card2 g-argue"><h3>Swap with a friend and argue it</h3><p>Now the fun part. Hand this page to a friend, or play side by side. Take it in turns.</p><ol>'
   +'<li>Read out a claim. Do not say which box you picked.</li>'
   +'<li>Your friend picks a box and argues for it, using only the source.</li>'
   +'<li>You argue for a different box. Be fair: what would change your mind?</li>'
   +'<li>Open the source. Who had the better evidence? “We can’t know” is an honest answer, as long as you can say why.</li></ol>';
  if(pick.length){
    h+='<p><b>Good ones to argue.</b> Each could fairly go in two boxes.</p>'+pick.map(function(c){
      return '<div class="g-chall"><p style="margin:0 0 .3rem">'+esc(c.text)+'</p><div class="opts">'+stamp(c.bin)+' <span>or</span> '+stamp(c.alt)+'</div><details style="margin-top:.5rem"><summary>Open the source and the reasons</summary><p>'+esc(c.why)+'</p><p><b>Two boxes.</b> '+esc(c.altNote||'')+'</p><p class="note"><b>Source:</b> '+esc(c.src)+'</p></details></div>'}).join('');
  }
  h+='</div>';
  h+='<div class="g-start"><button type="button" class="btn big" id="again">Play again</button> <a class="btn alt" href="index.html">Back to the case file</a></div>';
  $('g-final-body').innerHTML=h; show('final');
  $('again').addEventListener('click',newGame);
  if(pct>=.5)confetti();
}
function byId(id){for(var i=0;i<CLAIMS.length;i++)if(CLAIMS[i].id===id)return CLAIMS[i]}
function confetti(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var box=document.createElement('div');box.className='g-confetti';box.setAttribute('aria-hidden','true');
  var cols=['#87313e','#a67c2e','#2e6b2e','#2f5f7f','#6b3a7a','#e3c185','#a3281f'];
  for(var i=0;i<70;i++){var p=document.createElement('i');
    p.style.left=Math.random()*100+'%';p.style.background=cols[i%cols.length];
    p.style.setProperty('--dx',(Math.random()*160-80)+'px');p.style.setProperty('--r',(Math.random()*900-450)+'deg');
    p.style.animationDuration=(2.4+Math.random()*2.2)+'s';p.style.animationDelay=(Math.random()*.9)+'s';box.appendChild(p)}
  document.body.appendChild(box);setTimeout(function(){box.remove()},6500);
}

/* ---------- boot ---------- */
var b=getBest(); if(b){$('g-best').textContent='Your best score on this device: '+b}
$('g-start').addEventListener('click',newGame);
window.__game={claims:CLAIMS};
})();

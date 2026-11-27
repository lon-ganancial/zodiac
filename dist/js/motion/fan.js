// A shared reveal path: no collision, no independent spins, no source-icon zoom.
function pairVisual(el){const f=el.querySelector('.float'),r=designRect(f),m=new DOMMatrixReadOnly(getComputedStyle(f).transform==='none'?undefined:getComputedStyle(f).transform);return {x:r.left+r.width/2,y:r.top+r.height/2,w:el.offsetWidth,h:el.offsetHeight,roll:Math.atan2(m.b,m.a)*180/Math.PI};}
// At maximum fan separation, swap stacking order only while silhouettes are clear.
// Use actual card dimensions and angle, not a fixed pixel nudge.
const fanHandoffTime=.70;
const fanExchangeHandoffTime=.65;
function fanHandoff(a,b,primaryPath,partnerPath,at=fanHandoffTime){
 // Complete the original fan at its normal pace; reserve the final portion
 // for a separate, gentle return from maximum separation.
 const phase=t=>Math.min(1,t/at);
 const v=primaryPath(1),w=partnerPath(1);
 const halfWidth=(pose,f)=>{const r=(pose.roll+(f.roll??0))*Math.PI/180;return (Math.abs(Math.cos(r))*pose.w+Math.abs(Math.sin(r))*pose.h)*(f.scale??1)/2};
 const ar=halfWidth(a,v),br=halfWidth(b,w),gap=5;
 const spread=Math.max(0,v.x+ar-(w.x-br)+gap);
 // Preserve the original card's sense of anchoring; partner takes most of the clearance.
 const roomR=Math.max(0,(designScale===1?document.documentElement.clientWidth:viewer.clientWidth)-3-(w.x+br));
 const roomL=Math.max(0,v.x-ar-3);
 const right=Math.min(roomR,Math.max(spread*.72,spread-roomL));
 const left=spread-right;
 const envelope=t=>t<=.14?0:t<=at?pairSmooth((t-.14)/(at-.14)):1-pairSmooth((t-at)/(1-at));
 return {primary:t=>{const v=primaryPath(phase(t));return {...v,x:v.x-left*envelope(t)}},partner:t=>{const v=partnerPath(phase(t));return {...v,x:v.x+right*envelope(t)}}};
}
function fanDepth(duration,at=fanHandoffTime,delay=0){
 return pairAnim(reveal,[{offset:0,zIndex:3,easing:'steps(1,end)'},{offset:at,zIndex:2},{offset:1,zIndex:2}],{duration,delay,easing:'linear'});
}
// Shared Fan exchange: a single unfolding path, played backward for the old
// card, then forward for its replacement. Change depth only at clear separation.
async function exchangeSharedFan(index,geometry,p,epoch){
 const a=pairVisual(reveal),b=pairVisual(partnerReveal),unit=Math.min(1,a.w/250),dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy)||1;
 const folded={x:a.x+dx/dist*p.exchangeShift*unit,y:a.y+dy/dist*p.exchangeShift*unit-p.exchangeLift*unit};
 const foldedScale=Math.min(a.w/b.w,a.h/b.h)*.92;
 const primary=t=>{const q=pairSmooth(t);return {x:pairMix(folded.x,a.x,q),y:pairMix(folded.y,a.y,q),scale:1}};
 const partner=t=>{const q=pairSmooth(Math.max(0,(t-p.release)/(1-p.release)));return {x:pairMix(folded.x,b.x,q),y:pairMix(folded.y,b.y,q)-p.exchangeLift*unit*.4*Math.sin(Math.PI*q),scale:pairMix(foldedScale,1,q),roll:(a.roll-b.roll)*(1-q),opacity:pairSmooth(t/.12)}};
 const at=fanExchangeHandoffTime,paths=fanHandoff(a,b,primary,partner,at),duration=p.exchangeIn,total=2*duration;
 const primaryFrames=sharedFrames(reveal,a,paths.primary),partnerFrames=sharedFrames(partnerReveal,b,paths.partner);
 const depthFrames=[{offset:0,zIndex:3,easing:'steps(1,end)'},{offset:at,zIndex:2},{offset:1,zIndex:2}];
 const options={duration,easing:'linear'};
 partnerReveal.inert=true;
 const departing=[pairAnim(reveal,primaryFrames,{...options,direction:'reverse'}),pairAnim(partnerReveal,partnerFrames,{...options,direction:'reverse'}),pairAnim(reveal,depthFrames,{...options,direction:'reverse'})];
 pairAnim($('pair-halo'),[{opacity:1},{opacity:.64,offset:.5},{opacity:1}],{duration:total,easing:'linear'});
 pairAnim($('pair-ground').lastElementChild,[{opacity:1},{opacity:0,offset:.5},{opacity:1}],{duration:total,easing:'linear'});
 if(geometry.revealResult){$('compat-result').inert=true;pairInfoTrail(total);}
 await Promise.allSettled(departing.map(anim=>anim.finished));
 if(epoch!==pairEpoch||!viewer.open||!compatibilityOpen)return;
 // Both cards are at the folded pose, old partner fully hidden behind primary.
 // Install the new artwork and forward animations in the same task, with no flash.
 populatePartner(index);
 pairAnim(reveal,primaryFrames,options);pairAnim(partnerReveal,partnerFrames,options);pairAnim(reveal,depthFrames,options);
 for(const anim of departing){pairAnimations=pairAnimations.filter(x=>x!==anim);anim.cancel()}
 await finishPair(epoch,!!geometry.revealResult);
 if(viewer.open&&displayedPartner===index&&!viewer.classList.contains('pair-moving'))partnerReveal.inert=false;
}
// Preserve the single halo's size and screen position while the card stage reflows.
const singleHalo=document.querySelector('.single-halo');
function singleHaloPose(){const r=designRect(singleHalo);return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,border:getComputedStyle(singleHalo).borderColor,shadow:getComputedStyle(singleHalo).boxShadow};}
function blendSingleHalo(pose,duration,returning=false){
 const r=designRect(singleHalo),x=pose.x-(r.left+r.width/2),y=pose.y-(r.top+r.height/2);
 const geometry={width:pose.w+'px',transform:`translate(${x}px,${y}px)`,borderColor:pose.border,boxShadow:pose.shadow};
 const frames=returning?[{...geometry,opacity:0,offset:0},{...geometry,opacity:0,offset:.62},{...geometry,opacity:1,offset:1}]:[{...geometry,opacity:1,offset:0},{...geometry,opacity:0,offset:.38},{...geometry,opacity:0,offset:1}];
 return pairAnim(singleHalo,frames,{duration,easing:'linear'});
}
async function collapseSharedFan(p,{toHome=false}={}){
 infoLayoutAnimation?.cancel();infoLayoutAnimation=null;
 cancelPairAnimations();resetTilt(true);resetPartner(true);
 const epoch=pairEpoch,partnerFloat=partnerReveal.querySelector('.float'),floats=[floating,partnerFloat],paused=floats.map(f=>f.style.animationPlayState);
 floats.forEach(f=>f.style.animationPlayState='paused');
 try{
  const a=pairVisual(reveal),b=pairVisual(partnerReveal);
  // Measure the real single-card destination synchronously without painting it.
  partnerReveal.hidden=true;viewer.classList.remove('paired');
  const single=pairVisual(reveal),singleRing=singleHaloPose();
  viewer.classList.add('paired');partnerReveal.hidden=false;
  viewer.classList.add('pair-moving','pair-coupled');partnerReveal.inert=true;
  // A full dismissal is more urgent than returning to the profile. Preserve the same paths and depth handoff.
  const paths=sharedRevealPaths(single,a,b,p),duration=toHome?780:p.partner,options={duration,easing:'linear',direction:'reverse'};
  viewer.style.setProperty('--ambient-duration',`${Math.round(duration*.88)}ms`);
  viewer.classList.add('ambient-unpairing');
  if(toHome)viewer.classList.add('ambient-home');else blendSingleHalo(singleRing,duration,true);
  const depth=[{offset:0,zIndex:3,easing:'steps(1,end)'},{offset:fanHandoffTime,zIndex:2},{offset:1,zIndex:2}];
  pairAnim(reveal,sharedFrames(reveal,a,paths.primary),options);
  pairAnim(partnerReveal,sharedFrames(partnerReveal,b,paths.partner),options);
  pairAnim(reveal,depth,options);
  pairAnim($('pair-ground'),[{opacity:0},{opacity:0,offset:.35},{opacity:1,offset:.91},{opacity:1}],options);
  pairAnim($('pair-halo'),[{opacity:0},{opacity:.12,offset:.23},{opacity:1,offset:.9},{opacity:1}],options);
  await Promise.allSettled(pairAnimations.map(anim=>anim.finished));
  // Remove the partner only at the concealed endpoint, before cancelling the transforms.
  if(epoch===pairEpoch||motion.matches)clearPair();
 }finally{floats.forEach((f,i)=>f.style.animationPlayState=paused[i]);}
}
async function showCoupledPair(index,geometry,p,wasPaired){
 resetTilt(true);resetPartner(true);const epoch=pairEpoch,exchanging=wasPaired,old=geometry.primaryVisual||pairVisual(reveal);
 viewer.classList.add('pair-moving','pair-coupled');
 if(exchanging)return exchangeSharedFan(index,geometry,p,epoch);
 {
  const singleRing=singleHaloPose();
  populatePartner(index);partnerReveal.hidden=false;partnerReveal.inert=true;viewer.classList.add('paired');$('pair-ground').hidden=false;
  if(matchMedia('(max-width:850px)').matches)viewer.scrollTop=0;
  const a=pairVisual(reveal),b=pairVisual(partnerReveal);
  const duration=p.partner,paths=sharedRevealPaths(old,a,b,p);
  blendSingleHalo(singleRing,duration);
  pairAnim(reveal,sharedFrames(reveal,a,paths.primary),{duration,easing:'linear'});
  pairAnim(partnerReveal,sharedFrames(partnerReveal,b,paths.partner),{duration,easing:'linear'});
  fanDepth(duration);
  pairAnim($('pair-ground'),[{opacity:0},{opacity:0,offset:.35},{opacity:1,offset:.91},{opacity:1}],{duration,easing:'linear'});
  pairAnim($('pair-halo'),[{opacity:0},{opacity:.12,offset:.23},{opacity:1,offset:.9},{opacity:1}],{duration,easing:'linear'});
  if(geometry.revealResult){$('compat-result').inert=true;pairInfoTrail(duration);}
 }
 await finishPair(epoch,!!geometry.revealResult);if(viewer.open&&displayedPartner===index&&!viewer.classList.contains('pair-moving'))partnerReveal.inert=false;
}
async function showPair(index,geometry={}){
 const profile=PAIR_MOTION;
 viewer.style.setProperty('--ambient-duration',`${Math.round(profile.partner*.88)}ms`);
 viewer.classList.remove('ambient-unpairing','ambient-home');
 const wasPaired=viewer.classList.contains('paired'),same=displayedPartner===index&&wasPaired;
 cancelPairAnimations();
 if(same){partnerReveal.inert=false;if(geometry.revealResult&&canAnimate()){const epoch=pairEpoch;$('compat-result').inert=true;pairInfoTrail(0);return finishPair(epoch,true)}return;}
 if(!geometry.immediate&&canAnimate())return showCoupledPair(index,geometry,profile,wasPaired);
 // Reduced motion (or unavailable Web Animations): update the final state directly.
 resetTilt(true);resetPartner(true);
 populatePartner(index);partnerReveal.hidden=false;partnerReveal.inert=false;viewer.classList.add('paired');$('pair-ground').hidden=false;
 if(!wasPaired&&matchMedia('(max-width:850px)').matches)viewer.scrollTop=0;
}
async function hidePair({toHome=false}={}){
 if(!viewer.classList.contains('paired'))return;
 if(canAnimate())return collapseSharedFan(PAIR_MOTION,{toHome});
 viewer.style.setProperty('--ambient-duration','420ms');clearPair();
}

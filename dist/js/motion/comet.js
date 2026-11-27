const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
function animate(el,frames,options,animations){const a=el.animate(frames,{fill:'both',...options});animations.push(a);journeyAnimations.add(a);return a}
async function settle(animations){await Promise.allSettled(animations.map(a=>a.finished))}
function flightTile(button,r){const clone=button.cloneNode(true);clone.classList.add('flight-tile');clone.removeAttribute('aria-label');clone.setAttribute('aria-hidden','true');clone.tabIndex=-1;const metal=clone.querySelector('.glyph-metal');if(metal){metal.id+='-flight';clone.querySelector('.glyph-shape').setAttribute('fill',`url(#${metal.id})`)}const computed=getComputedStyle(button);Object.assign(clone.style,{borderColor:computed.borderColor,boxShadow:`0 ${10+6*(gridPoses.get(button)?.pose.a||0)}px ${28+14*(gridPoses.get(button)?.pose.a||0)}px rgb(0 0 0 / ${.219608+.313725*(gridPoses.get(button)?.pose.a||0)}), inset 0 0 0 2px #141a25`,filter:computed.filter,left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});viewer.append(clone);return clone}
function begin(kind){journeyBusy=true;viewer.setAttribute('aria-busy','true');viewer.classList.add(kind)}
function freezePose(){// Sample the rendered transforms before disabling CSS motion.
 stopHoverFrame();
 const pose={float:getComputedStyle(floating).transform,tilt:getComputedStyle(tilt).transform};
 floating.style.transform=pose.float;tilt.style.transform=pose.tilt;drag=false;return pose;
}
function releasePose(){resetTilt(true);floating.style.removeProperty('transform');tilt.style.removeProperty('transform')}
function cleanup(animations,tile,button){for(const a of animations){a.cancel();journeyAnimations.delete(a)}tile?.remove();if(button){button.style.visibility='';button.parentElement.classList.remove('in-flight');}releasePose();viewer.classList.remove('journey','departing');viewer.removeAttribute('aria-busy');journeyBusy=false}
function canAnimate(){return !motion.matches&&typeof Element.prototype.animate==='function'}
function fullyVisible(){const r=designRect(tilt),v=designRect(viewer);return r.top>=v.top-1&&r.bottom<=v.bottom+1&&r.left>=v.left-1&&r.right<=v.right+1}
function relaxPose(pose,animations,duration){animate(floating,[{transform:pose.float},{transform:'translateY(0px)'}],{duration,easing:COMET_SWEEP.settle},animations);tilt.style.removeProperty('transform');returnHoverForClose(duration)}
async function openSign(i,b,{immediate=false}={}){
 if(journeyBusy||viewer.open)return;returnFocus=b;showSign(i);resetTilt(true);
 if(immediate||!canAnimate()){for(const slot of grid.children)resetGridPose(slot.firstElementChild);viewer.showModal();document.body.style.overflow='hidden';viewer.scrollTop=0;syncShareAddress();tilt.focus({preventScroll:true});return}
 const motionProfile=COMET_SWEEP,source=designRect(b.parentElement),pickup={...gridPoses.get(b).pose};begin('journey');viewer.showModal();document.body.style.overflow='hidden';viewer.scrollTop=0;syncShareAddress();
 const target=designRect(reveal),tile=flightTile(b,source),animations=[];let handoffStyles=null;b.style.visibility='hidden';b.parentElement.classList.add('in-flight');for(const slot of grid.children)resetGridPose(slot.firstElementChild);
 try{animate(home,[{opacity:1},{opacity:.07}],{duration:650,easing:motionProfile.ease},animations);
 animate(tile,flipFrames(source,target,false,false,pickup),{duration:motionProfile.open},animations);const rim=tile.querySelector('.back-rim');if(rim)animate(rim,[{opacity:.83*pickup.a},{opacity:0,offset:faceEdge()},{opacity:0}],{duration:motionProfile.open},animations);const arrival=animate(reveal,flipFrames(source,target,true,false,pickup),{duration:motionProfile.open},animations);
 // On touch layouts, settle the journey styles when the card arrives, before the
 // information trail finishes. Keep idle motion and interaction held until cleanup.
 if(matchMedia('(max-width:850px) and (pointer:coarse)').matches)arrival.finished.then(()=>{
  if(!viewer.open||!journeyBusy||!viewer.classList.contains('journey')||viewer.classList.contains('departing'))return;
  handoffStyles={floating:floating.style.animationPlayState,overflow:viewer.style.overflow,pointer:viewer.style.pointerEvents};
  floating.style.animationPlayState='paused';viewer.style.overflow='hidden';viewer.style.pointerEvents='none';viewer.classList.remove('journey');
 }).catch(()=>{});
 animate(tile,faceVisibility(false),{duration:motionProfile.open},animations);animate(reveal,faceVisibility(true),{duration:motionProfile.open},animations);
 animate($('info'),infoFrames(1),{duration:INFO_TRAIL,delay:motionProfile.open,easing:INFO_EASE},animations);
 await settle(animations)}finally{try{cleanup(animations,tile,b)}finally{if(handoffStyles){floating.style.animationPlayState=handoffStyles.floating;viewer.style.overflow=handoffStyles.overflow;viewer.style.pointerEvents=handoffStyles.pointer}}tilt.focus({preventScroll:true})}
}
async function closeSign(){
 if(journeyBusy||!viewer.open||pairClosing||viewer.classList.contains('pair-moving'))return;
 cancelSelection();pairClosing=true;
 try{
  // On a scrolled reading, restore the card to view before measuring the flight.
  // Keep reduced-motion dismissal immediate and prevent overlapping close requests.
  if(canAnimate())await bringCardsIntoView(160);
  if(!viewer.open)return;
  if(viewer.classList.contains('paired')){
   if(canAnimate()){snapshotInfo();viewer.classList.add('info-held')}
   await hidePair({toHome:true});
   if(!viewer.open)return;
   if(canAnimate())await bringCardsIntoView(160);
  }
 }finally{pairClosing=false}
 if(!viewer.open)return;
 const button=grid.children[current].firstElementChild;returnFocus=button;if(!canAnimate()){viewer.close();return}
 const motionProfile=COMET_SWEEP,visible=fullyVisible(),pose=freezePose();begin('journey');viewer.classList.add('departing');
 // Bring the return destination into view without moving the inspection stage.
 let r=designRect(button.parentElement);if(r.top<0||r.bottom>innerHeight/designScale){button.parentElement.scrollIntoView({block:'center',behavior:'instant'});r=designRect(button.parentElement)}
 const source=designRect(reveal),tile=flightTile(button,r),animations=[];button.style.visibility='hidden';button.parentElement.classList.add('in-flight');
 try{animate(home,[{opacity:.07},{opacity:1}],{duration:motionProfile.close,easing:motionProfile.ease},animations);
 animate($('info'),[{opacity:1},{opacity:0,transform:'none'}],{duration:180,easing:motionProfile.ease},animations);
 if(visible){relaxPose(pose,animations,240);animate(reveal,flipFrames(r,source,true,true),{duration:motionProfile.close},animations);animate(tile,flipFrames(r,source,false,true),{duration:motionProfile.close},animations);animate(reveal,faceVisibility(true,true),{duration:motionProfile.close},animations);animate(tile,faceVisibility(false,true),{duration:motionProfile.close},animations)}
 else{ // Avoid a clipped card flying from outside the viewport.
 animate(reveal,[{opacity:1},{opacity:0}],{duration:180},animations);animate(tile,[{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:320,delay:540,easing:motionProfile.ease},animations)}
 await settle(animations)}finally{viewer.close();cleanup(animations,tile,button)}
}

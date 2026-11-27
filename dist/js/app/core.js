let selectionAnimation=null,selectionEpoch=0,selectingPartner=false;
// Approved Shared Fan choreography. Times in milliseconds.
const PAIR_MOTION={feedback:100,partner:1060,exchangeIn:760,lift:8,release:.14,exchangeShift:8,exchangeLift:6};

function cancelSelection(){selectionEpoch++;if(selectionAnimation){selectionAnimation.cancel();selectionAnimation=null}selectingPartner=false;$('compat-picker').inert=false;}
function compatibilityBusy(){return journeyBusy||pairClosing||selectingPartner||viewer.classList.contains('pair-moving')}
function cardsNeedScroll(){const cards=partnerReveal.hidden?[reveal]:[reveal,partnerReveal];return cards.some(card=>{const r=designRect(card.querySelector('.float'));return r.top<0||r.bottom>viewer.clientHeight})}
async function bringCardsIntoView(duration=240,valid=()=>viewer.open){
 if(!viewer.scrollTop||!cardsNeedScroll())return;
 const start=viewer.scrollTop;
 if(!canAnimate()){viewer.scrollTop=0;return}
 const began=performance.now();
 await new Promise(resolve=>{function tick(now){if(!valid()){resolve();return}const t=Math.min(1,(now-began)/duration);viewer.scrollTop=start*(1-t*t*(3-2*t));if(t<1)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});
}
async function selectCompatibility(option){
 if(compatibilityBusy())return;
 const index=Number(option.dataset.partner);
 selectingPartner=true;const scrollEpoch=++selectionEpoch;
 await bringCardsIntoView(240,()=>viewer.open&&compatibilityOpen&&scrollEpoch===selectionEpoch);
 if(!viewer.open||!compatibilityOpen||scrollEpoch!==selectionEpoch)return;
 selectingPartner=false;
 const primaryVisual=pairVisual(reveal);
 renderPartner(index);renderInterpretation(index);
 if(canAnimate()){
  selectingPartner=true;const epoch=++selectionEpoch;$('compat-heading').focus({preventScroll:true});$('compat-picker').inert=true;
  
  selectionAnimation=$('compat-picker').animate([{opacity:1},{opacity:1,offset:.32},{opacity:0}],{duration:PAIR_MOTION.feedback,easing:'ease-in',fill:'both'});
  try{await selectionAnimation.finished}catch{return}
  if(epoch!==selectionEpoch||!compatibilityOpen||!viewer.open)return;
  selectionAnimation.cancel();selectionAnimation=null;selectingPartner=false;$('compat-picker').inert=false;
 }
 infoLayoutAnimation?.cancel();infoLayoutAnimation=null;
 showCompatibilityContent(true,{focus:!canAnimate(),animate:false});
 return showPair(index,{primaryVisual,revealResult:true});
}
// V36.7: two reading stages, independent of the card and halo layout.
let readingAnimation=null;
function setCompatMore(open){
 readingAnimation?.cancel();readingAnimation=null;
 const overview=$('compat-overview-stage'),deep=$('compat-more');
 overview.hidden=open;overview.inert=open;deep.hidden=!open;deep.inert=!open;
}
async function navigateReading(open){
 if(compatibilityBusy()||readingAnimation||$('compat-result').hidden||!compatibilityOpen)return;
 const outgoing=$(open?'compat-overview-stage':'compat-more'),incoming=$(open?'compat-more':'compat-overview-stage');
 if(outgoing.hidden)return;
 const valid=()=>viewer.open&&compatibilityOpen&&!$('compat-result').hidden&&!compatibilityBusy();
 const direction=open?1:-1;
 if(canAnimate()){
  const a=outgoing.animate(readingExitFrames(direction),{duration:READING_EXIT,easing:INFO_EASE,fill:'both'});readingAnimation=a;
  try{await a.finished}catch{return}
  if(readingAnimation!==a||!valid()){if(readingAnimation===a){a.cancel();readingAnimation=null}return}
 }
 setCompatMore(open);
 const heading=$(open?'reading-title':'result-title');heading.focus({preventScroll:true});
 // Only adjust scroll if the new heading is obscured; desktop cards remain fixed.
 const rect=designRect(heading),header=designRect($('compat-heading').parentElement);
 if(rect.top<Math.max(0,header.bottom)||rect.bottom>viewer.clientHeight)heading.scrollIntoView({block:'nearest',behavior:'instant'});
 if(canAnimate()){
  const a=incoming.animate(infoFrames(direction),{duration:INFO_TRAIL,easing:INFO_EASE,fill:'both'});readingAnimation=a;
  a.finished.catch(()=>{}).finally(()=>{if(readingAnimation===a){a.cancel();readingAnimation=null}});
 }
}
$('compat-more-toggle').addEventListener('click',()=>navigateReading(true));
$('compat-reading-back').addEventListener('click',()=>navigateReading(false));
let profileReadingAnimation=null;
function stopProfileReading(){profileReadingAnimation?.cancel();profileReadingAnimation=null;}
function setProfileReading(deep){stopProfileReading();$('profile-reading-back').hidden=!deep;if(!compatibilityOpen)viewer.setAttribute('aria-labelledby',deep?'profile-reading-title':'sign-title');for(const [id,active] of [['profile-overview',!deep],['profile-deep',deep]]){const el=$(id);el.inert=!active;if(active)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden','true');}}
async function navigateProfile(deep){
 if(compatibilityBusy()||compatibilityOpen||profileReadingAnimation||!viewer.open)return;
 const outgoing=$(deep?'profile-overview':'profile-deep'),incoming=$(deep?'profile-deep':'profile-overview');if(outgoing.inert)return;
 const direction=deep?1:-1;
 if(canAnimate()){
  const a=outgoing.animate(readingExitFrames(direction),{duration:READING_EXIT,easing:INFO_EASE,fill:'both'});profileReadingAnimation=a;
  try{await a.finished}catch{return}
  if(profileReadingAnimation!==a||!viewer.open||compatibilityOpen||compatibilityBusy()){if(profileReadingAnimation===a)stopProfileReading();return}
 }
 setProfileReading(deep);
 const heading=$(deep?'profile-reading-title':'sign-title');heading.focus({preventScroll:true});const r=designRect(heading),header=designRect($('profile-header'));if(r.top<Math.max(0,deep?header.bottom:header.top)||r.bottom>viewer.clientHeight)heading.scrollIntoView({block:'nearest',behavior:'instant'});
 if(canAnimate()){
  const a=incoming.animate(infoFrames(direction),{duration:INFO_TRAIL,easing:INFO_EASE,fill:'both'});profileReadingAnimation=a;a.finished.catch(()=>{}).finally(()=>{if(profileReadingAnimation===a)stopProfileReading()});
 }
}
$('profile-more-toggle').addEventListener('click',()=>navigateProfile(true));$('profile-reading-back').addEventListener('click',()=>navigateProfile(false));

function showCompatibilityContent(result,{focus=false,animate=true}={}){$('compat-heading').parentElement.classList.toggle('has-result',result);if(!result)setCompatMore(false);const previous=animate&&viewer.open?infoBounds():null;cancelSelection();$('compat-result').inert=false;const active=$(result?'compat-result':'compat-picker'),inactive=$(result?'compat-picker':'compat-result');active.hidden=false;inactive.hidden=true;syncShareAddress();if(focus)(result?$('result-title'):$('compat-grid').querySelector('[aria-pressed="true"]')||$('compat-grid').firstElementChild)?.focus({preventScroll:true});if(animate&&canAnimate()){glideInfo(previous);}}
function renderInterpretation(index){setCompatMore(false);const a=signs[current],b=signs[index],key=[current,index].sort((x,y)=>x-y).join(','),[title,overview,chemistry,friction,deepChemistry]=pairInterpretations[key];const values={'result-title':a.name+' & '+b.name,'result-connection':title,'result-overview':overview,'result-chemistry':chemistry,'reading-pair':a.name+' & '+b.name,'result-chemistry-deep':deepChemistry,'result-friction':friction,'result-elements':a.element+' × '+b.element,'result-element-note':elementConnections[[a.element,b.element].sort().join('|')],'result-modalities':a.modality+' × '+b.modality,'result-modality-note':modalityConnections[[a.modality,b.modality].sort().join('|')]};for(const [id,value] of Object.entries(values))$(id).textContent=value;}
// V28: a local view state, independent of the selected card and hover engine.
let compatibilityOpen=false,partnerIndex=null;
function buildPartnerGrid(){if($('compat-grid').childElementCount)return;const fragment=document.createDocumentFragment();signs.forEach((sign,index)=>{const button=document.createElement('button');button.type='button';button.className='compat-option';button.dataset.partner=String(index);button.setAttribute('aria-pressed','false');button.style.setProperty('--partner-accent',sign.accent);button.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${ZODIAC_PATHS[sign.name]}" fill="currentColor"/></svg><span>${sign.name}</span><small class="partner-dates">${sign.dates}</small>`;fragment.append(button)});$('compat-grid').append(fragment)}
function renderPartner(index){partnerIndex=index;for(const option of $('compat-grid').children)option.setAttribute('aria-pressed',String(Number(option.dataset.partner)===index))}
// V35.8: UI motion stays on the information layer, independent of card paths.
let infoLayoutAnimation=null,infoGhost=null;
const INFO_EASE='cubic-bezier(.32,0,.18,1)';
function infoBounds(){return designRect($('info'))}
function stopInfoMotion(){infoLayoutAnimation?.cancel();infoLayoutAnimation=null;infoGhost?.remove();infoGhost=null;viewer.classList.remove('info-held')}
const INFO_TRAIL=280,INFO_DISTANCE=16,READING_EXIT=120;
function readingExitFrames(direction){return [{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-direction*10}px)`}]}
function infoFrames(direction=1){return [{opacity:0,transform:`translateX(${direction*INFO_DISTANCE}px)`},{opacity:1,transform:'none'}]}
function glideInfo(from,to=infoBounds(),duration=INFO_TRAIL){
 if(!canAnimate()||!viewer.open)return;
 infoLayoutAnimation?.cancel();
 const direction=from&&from.left<to.left?-1:1;
 const a=$('info').animate(infoFrames(direction),{duration:Math.min(duration,INFO_TRAIL),easing:INFO_EASE,fill:'both'});
 infoLayoutAnimation=a;a.finished.catch(()=>{}).finally(()=>{if(infoLayoutAnimation===a){a.cancel();infoLayoutAnimation=null}});
 return a;
}
function pairInfoTrail(delay,direction=1){
 infoLayoutAnimation?.cancel();infoLayoutAnimation=null;
 return pairAnim($('info'),infoFrames(direction),{delay,duration:INFO_TRAIL,easing:INFO_EASE});
}
function snapshotInfo(){
 if(!canAnimate())return null;
 const panel=$(compatibilityOpen?'compat-panel':'profile-panel'),r=designRect(panel),ghost=document.createElement('div');
 ghost.className='info info-transition-ghost';ghost.inert=true;ghost.setAttribute('aria-hidden','true');
 const copy=panel.cloneNode(true);copy.removeAttribute('inert');copy.removeAttribute('aria-hidden');
 // Copy computed typography before dropping IDs, including ID-specific heading rules.
 const originals=[panel,...panel.querySelectorAll('*')],copies=[copy,...copy.querySelectorAll('*')];
 originals.forEach((el,i)=>{const cs=getComputedStyle(el),c=copies[i];for(const k of ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','marginTop','marginBottom'])c.style[k]=cs[k];c.removeAttribute('id');});
 ghost.append(copy);Object.assign(ghost.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',maxWidth:'none',margin:'0',pointerEvents:'none',zIndex:6});
 viewer.append(ghost);infoGhost?.remove();infoGhost=ghost;
 const a=ghost.animate([{opacity:1,transform:'none'},{opacity:0,transform:'none'}],{duration:160,easing:INFO_EASE,fill:'both'});
 a.finished.catch(()=>{}).finally(()=>{ghost.remove();if(infoGhost===ghost)infoGhost=null});return ghost;
}
function setCompatibility(open,{focus=true,animate=true}={}){stopProfileReading();const previous=animate&&viewer.open?infoBounds():null;compatibilityOpen=open;viewer.classList.toggle('compat-open',open);syncShareAddress();$('compat-heading').parentElement.classList.remove('is-stuck');const active=$(open?'compat-panel':'profile-panel'),inactive=$(open?'profile-panel':'compat-panel');active.inert=false;active.removeAttribute('aria-hidden');$('compat-entry').setAttribute('aria-expanded',String(open));viewer.setAttribute('aria-labelledby',open?'compat-heading':($('profile-deep').inert?'sign-title':'profile-reading-title'));if(focus)(open?$('compat-heading'):$('compat-entry')).focus({preventScroll:true});inactive.inert=true;inactive.setAttribute('aria-hidden','true');if(animate&&!motion.matches&&active.animate){glideInfo(previous);}}
function prepareCompatibility(){clearPair();buildPartnerGrid();showCompatibilityContent(false,{animate:false});$('compat-prompt').textContent='Choose a partner by sign or birthday.';renderPartner(null);setCompatibility(false,{focus:false,animate:false})}
$('compat-entry').addEventListener('click',()=>{if(!journeyBusy&&!pairClosing){setCompatibility(true,{animate:partnerIndex===null});if(partnerIndex!==null){renderInterpretation(partnerIndex);showCompatibilityContent(true,{animate:false});showPair(partnerIndex,{revealResult:true})}}});
$('compat-back').addEventListener('click',async()=>{if(!compatibilityBusy()){pairClosing=true;try{
 if(viewer.classList.contains('paired'))await bringCardsIntoView();
 const previous=infoBounds(),paired=viewer.classList.contains('paired');
 if(paired&&canAnimate()){snapshotInfo();viewer.classList.add('info-held');setCompatibility(false,{animate:false,focus:false});showCompatibilityContent(false,{animate:false});
  await hidePair();
  if(viewer.open){viewer.classList.remove('info-held');const a=glideInfo(previous);if(a)await a.finished.catch(()=>{});if(viewer.open)$('compat-entry').focus({preventScroll:true})}
 }else{setCompatibility(false);showCompatibilityContent(false,{animate:false});await hidePair()}
 }finally{pairClosing=false}}});
$('compat-grid').addEventListener('click',event=>{const option=event.target.closest('button[data-partner]');if(option&&compatibilityOpen&&!journeyBusy&&!pairClosing)selectCompatibility(option)});
$('compat-close').addEventListener('click',closeSign);
const compatHeader=$('compat-heading').parentElement;
function syncCompatHeader(){compatHeader.classList.toggle('is-stuck',compatibilityOpen&&viewer.scrollTop>0&&designRect(compatHeader).top<=1);const profileHeader=$('profile-header');profileHeader.classList.toggle('is-stuck',!compatibilityOpen&&viewer.scrollTop>0&&designRect(profileHeader).top<=1)}
viewer.addEventListener('scroll',syncCompatHeader,{passive:true});
viewer.addEventListener('close',()=>{compatHeader.classList.remove('is-stuck');setCompatMore(false)});

$('compat-change').addEventListener('click',()=>{if(compatibilityOpen&&!compatibilityBusy())showCompatibilityContent(false,{focus:true})});

function showSign(i){current=(i+12)%12;const s=signs[current];tilt.setAttribute('aria-label',cardInspectionLabel(s.name));viewer.style.setProperty('--accent',s.accent);viewer.style.setProperty('--accent2',s.accent2);$('card-number').textContent=`No. ${num(current)}`;$('card-name').textContent=s.name;$('card-element').textContent=s.element+' · '+s.modality;$('card-symbol').textContent=s.symbol;$('art').innerHTML=makeArt(s,current);artSurface=$('art').querySelector('svg');artFoil=artSurface.querySelector('.art-foil');artLight=artSurface.querySelector('.art-foil-light');$('sign-title').textContent=s.name;$('profile-sign-reference').textContent=s.name+' · '+s.symbol;$('subtitle').textContent=s.dates;$('profile-headline').textContent=profileHeadlines[current];$('desc').textContent=profileReadings[current][0];$('strength-line').textContent=s.traits.join(' · ');$('profile-values-text').textContent=profileValues[current];$('profile-strengths').textContent=profileReadings[current][1];$('profile-challenges').textContent=profileReadings[current][2];setProfileReading(false);$('element').textContent=s.element;$('modality').textContent=s.modality;$('element-note').textContent=elementNotes[s.element];$('modality-note').textContent=modalityNotes[s.modality];prepareCompatibility();}
const home=$('home'), motion=matchMedia('(prefers-reduced-motion: reduce)'), floating=reveal.querySelector('.float'), stage=viewer.querySelector('.stage');
let journeyBusy=false;
const journeyAnimations=new Set();
const COMET_SWEEP={open:980,close:780,ease:'cubic-bezier(.2,.9,.18,1)',settle:'cubic-bezier(.18,.74,.24,1)',arcY:12,swayX:26,roll:-14,pickup:.92,openStages:[[0,0,0,1],[.10,.03,-7,.985],[.28,.36,72,1.008],[.62,.92,170,1.022],[.82,1,183,1.008],[1,1,180,1]],closeStages:[[0,1,180,1],[.08,.98,190,1.01],[.30,.64,104,1],[.72,.06,5,1.006],[1,0,0,1]]};
viewer.style.setProperty("--journey-open",`${COMET_SWEEP.open}ms`);viewer.style.setProperty("--journey-close",`${COMET_SWEEP.close}ms`);

$('info-close').addEventListener('click',closeSign);
viewer.addEventListener('cancel',e=>{e.preventDefault();closeSign()});viewer.addEventListener('close',()=>{stopInfoMotion();cancelSelection();clearPair();viewer.classList.remove('ambient-home','ambient-unpairing');setProfileReading(false);document.body.style.overflow='';drag=false;press=null;resetTilt(true);returnFocus?.focus({preventScroll:true})});
// One pose drives every reflective surface. No independent CSS easing.
const HOVER={track:24,release:85,epsilon:.001};
const hoverPose={x:0,y:0,active:0}, hoverTarget={x:0,y:0,active:0};
let hoverFrame=0,hoverLast=0,hoverReturn=null,primaryPaintTime=-Infinity,partnerPaintTime=-Infinity;
// Session-local adaptive rendering. Measure only uninterrupted active inspection;
// no device guessing, persistence, timer loop or changes during card journeys.
let lightTier=false,pairLightTier=false,qualitySince=0,qualityFrames=0,qualitySlow=0,qualityMode=null;
function resetQualitySample(){qualitySince=0;qualityFrames=0;qualitySlow=0;qualityMode=null}
// Paired inspection has its own session-local quality budget. A slow pair does not
// downgrade the single-card view or the homepage. Keep all geometry and primary foil.
function effectiveLightTier(){return lightTier||(pairLightTier&&viewer.classList.contains('paired'))}
function observeQuality(now,dt){const paired=viewer.classList.contains('paired');
 if(effectiveLightTier()||document.hidden||journeyBusy||viewer.classList.contains('pair-moving')||motion.matches||!(hoverTarget.active||partnerHover?.target.active)){resetQualitySample();return}
 if(!qualitySince||qualityMode!==paired){resetQualitySample();qualitySince=now;qualityMode=paired;return}
 if(dt>160){resetQualitySample();return}
 qualityFrames++;if(dt>=(paired?25:30))qualitySlow++;
 if(now-qualitySince>=1600){const avg=(now-qualitySince)/qualityFrames;
  if(qualityFrames>=20&&qualitySlow/qualityFrames>=(paired?.5:.7)&&avg>=(paired?28:30)){
   if(paired){pairLightTier=true;viewer.dataset.pairRenderTier='light'}else{lightTier=true;document.documentElement.dataset.renderTier='light'}
  }resetQualitySample()}
}

function stopHoverFrame(){if(hoverFrame)cancelAnimationFrame(hoverFrame);hoverFrame=0;hoverLast=0;hoverReturn=null;resetQualitySample()}
// Only write changing styles on the surfaces which consume them, not the whole SVG subtree.
const surface={glare:tilt.querySelector('.glare'),foil:tilt.querySelector('.foil'),frame:tilt.querySelector('.frame-light'),text:[...tilt.querySelectorAll('.card-label strong,.card-label small,.card-label .sub,.card-heading>span:first-child')]};
const reflectLayers=[surface.glare,surface.foil,surface.frame].map(el=>{const light=document.createElement('span');light.className='reflect-light';el.append(light);return {el,light}});
const primaryText=surface.text.find(el=>el.id==='card-name');
let artSurface=null,artFoil=null,artLight=null;
function drawCardHover(card,pose){const {tilt,surface,reflectLayers,primaryText,artSurface,artFoil,artLight}=card;const {x:dx,y:dy,active}=pose,m=materialLight(dx,dy,active),lite=effectiveLightTier()&&(dx!==0||dy!==0||active!==0);
 tilt.style.transform=`rotateX(${q(-dy*11)}deg) rotateY(${q(dx*13)}deg)`;
 const lx=parseFloat(m['--light-x'])-50,ly=parseFloat(m['--light-y'])-50;
 if(artSurface){paint(artSurface,'transform',`translate(${q(-dx*7)}px,${q(-dy*7)}px)`);paint(artFoil,'opacity',String(q(+m['--art-light'],200)));paint(artLight,'transform',`translate(${q(lx,4)}%,${q(ly,4)}%)`)}
 const lightTransform=`translate(${q(lx/2,4)}%,${q(ly/2,4)}%)`;
 for(const {el,light} of reflectLayers){if(lite&&el!==surface.foil)continue;paint(light,'transform',lightTransform);paint(el,'opacity',String(q(+(el===surface.glare?m['--coat-light']:m['--metal-light']),200)))}
 const textLight=String(q(+m['--text-light'],100)),textX=`${q(parseFloat(m['--text-x']),2)}%`;
 for(const el of lite?[primaryText]:surface.text){paint(el,'--text-light',textLight,true);paint(el,'--text-x',textX,true)}
}
function drawHover(){drawCardHover({tilt,surface,reflectLayers,primaryText,artSurface,artFoil,artLight},hoverPose)}
function queueHover(){if(!hoverFrame)hoverFrame=requestAnimationFrame(stepHover)}
function stepHover(now){hoverFrame=0;const rawDt=hoverLast?now-hoverLast:1000/60;const dt=Math.min(rawDt,64);hoverLast=now;
 if(hoverReturn){const r=hoverReturn;if(r.start===null)r.start=now;const t=Math.min(1,(now-r.start)/r.duration),remaining=(1-t)**3;for(const k of ['x','y','active'])hoverPose[k]=r.from[k]*remaining;drawHover();if(t<1){queueHover();return}hoverReturn=null;hoverLast=0;return}
 if(journeyBusy||!viewer.open){hoverLast=0;return}
 observeQuality(now,rawDt);const tau=hoverTarget.active?HOVER.track:HOVER.release,alpha=1-Math.exp(-dt/tau);let moving=false,changed=false;
 for(const k of ['x','y','active']){const old=hoverPose[k];hoverPose[k]+=(hoverTarget[k]-old)*alpha;if(Math.abs(hoverTarget[k]-hoverPose[k])<=HOVER.epsilon)hoverPose[k]=hoverTarget[k];else moving=true;if(hoverPose[k]!==old)changed=true;}
 // Retain the same continuous pose simulation; only the passive card may skip a paint.
 // Always render the exact final pose, including when a skipped frame reaches rest.
 const passive=pairLightTier&&viewer.classList.contains('paired')&&!hoverTarget.active&&partnerHover?.target.active;
 if(changed&&(!passive||!moving||now-primaryPaintTime>=42)){drawHover();primaryPaintTime=now}
 const partnerMoving=stepPartnerHover(dt,now);if(moving||partnerMoving)queueHover();else{hoverLast=0;resetQualitySample()}
}
function applyTilt(x,y){if(journeyBusy||pairClosing||viewer.classList.contains('pair-moving')||motion.matches)return;hoverTarget.x=(Math.max(0,Math.min(100,x))-50)/50;hoverTarget.y=(Math.max(0,Math.min(100,y))-50)/50;hoverTarget.active=1;tilt.classList.add('active');queueHover()}
function resetTilt(immediate=false){if(journeyBusy&&immediate!==true)return;tilt.classList.remove('active');Object.assign(hoverTarget,{x:0,y:0,active:0});keyboardX=keyboardY=50;if(immediate===true||motion.matches||!viewer.open){stopHoverFrame();Object.assign(hoverPose,hoverTarget);drawHover()}else queueHover()}
function returnHoverForClose(duration){stopHoverFrame();Object.assign(hoverTarget,{x:0,y:0,active:0});tilt.classList.remove('active');keyboardX=keyboardY=50;hoverReturn={from:{...hoverPose},start:null,duration};queueHover()}
function cardInspectionLabel(name,partner=false){return name+(partner?' partner card.':' zodiac card.')+(motion.matches?' Motion effects are disabled.':' Use arrow keys to tilt the card, or Home to reset.')}
motion.addEventListener('change',()=>{if(motion.matches)stopInfoMotion();
 if(viewer.open){tilt.setAttribute('aria-label',cardInspectionLabel(signs[current].name));if(displayedPartner!==null)partnerTilt.setAttribute('aria-label',cardInspectionLabel(signs[displayedPartner].name,true))}
 if(!motion.matches)return;
 for(const a of journeyAnimations)a.cancel();
 // Resolve the selected identity, not the currently painted outgoing face.
 const pending=selectingPartner, resultVisible=!$('compat-result').hidden;
 cancelSelection();resetTilt(true);resetPartner(true);cancelPairAnimations();

 if(viewer.open&&compatibilityOpen&&!pairClosing&&partnerIndex!==null&&(pending||resultVisible)){
  renderInterpretation(partnerIndex);showCompatibilityContent(true,{focus:pending||document.activeElement===$('compat-heading'),animate:false});showPair(partnerIndex);
 }else if(!partnerReveal.hidden&&!pairClosing){partnerReveal.inert=false}
});

// Offset coordinates follow the floating base pose, not the reactive tilt.
const hitSizes=new WeakMap();
const hitSizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{for(const {target} of entries)hitSizes.delete(target)}):null;
hitSizeObserver?.observe(hit);
function localPointer(e,target){let size=hitSizes.get(target);if(!size){size=[Math.max(1,target.clientWidth),Math.max(1,target.clientHeight)];if(hitSizeObserver)hitSizes.set(target,size)}return [e.offsetX/size[0]*100,e.offsetY/size[1]*100]}
function pointerTilt(e){applyTilt(...localPointer(e,hit))}
// Card pointer input only inspects the material; the close button dismisses the view.
let press=null;
hit.addEventListener('pointerenter',()=>{hitSizes.delete(hit)});
hit.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'||drag)pointerTilt(e)});
hit.addEventListener('pointerdown',e=>{if(journeyBusy||!e.isPrimary||e.button!==0)return;press={id:e.pointerId};if(e.pointerType!=='mouse'){drag=true;hit.setPointerCapture(e.pointerId);pointerTilt(e)}});
hit.addEventListener('pointerup',e=>{if(press?.id!==e.pointerId)return;press=null;drag=false;if(e.pointerType!=='mouse')resetTilt()});
hit.addEventListener('pointerleave',e=>{if(!drag){press=null;resetTilt()}});
for(const event of ['pointercancel','lostpointercapture'])hit.addEventListener(event,e=>{if(press?.id===e.pointerId){press=null;drag=false;resetTilt()}});
tilt.addEventListener('blur',()=>resetTilt());tilt.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){resetTilt();return}if(e.key==='ArrowLeft')keyboardX-=10;if(e.key==='ArrowRight')keyboardX+=10;if(e.key==='ArrowUp')keyboardY-=10;if(e.key==='ArrowDown')keyboardY+=10;keyboardX=Math.min(100,Math.max(0,keyboardX));keyboardY=Math.min(100,Math.max(0,keyboardY));applyTilt(keyboardX,keyboardY)});
function invalidateBounds(){hitSizes.delete(hit);hitSizes.delete(partnerHit);for(const slot of grid.children){const state=gridPoses.get(slot.firstElementChild);if(state)state.bounds=null}}
window.addEventListener('resize',invalidateBounds,{passive:true});window.addEventListener('scroll',invalidateBounds,{passive:true,capture:true});

// V29: same artwork and material engine, separate input/pose per card, one RAF.
let partnerHover=null, pairAnimations=[], pairEpoch=0, pairClosing=false, displayedPartner=null;
const partnerReveal=reveal.cloneNode(true);partnerReveal.id='partner-reveal';partnerReveal.classList.add('partner-reveal');partnerReveal.hidden=true;
for(const node of partnerReveal.querySelectorAll('[id]'))node.removeAttribute('id');
const partnerTilt=partnerReveal.querySelector('.tilt'),partnerHit=partnerReveal.querySelector('.hit'),partnerArt=partnerReveal.querySelector('.art');
const partnerSurface={glare:partnerTilt.querySelector('.glare'),foil:partnerTilt.querySelector('.foil'),frame:partnerTilt.querySelector('.frame-light'),text:[...partnerTilt.querySelectorAll('.card-label strong,.card-label small,.card-label .sub,.card-heading>span:first-child')]};
const partnerLayers=[partnerSurface.glare,partnerSurface.foil,partnerSurface.frame].map(el=>({el,light:el.querySelector('.reflect-light')}));
partnerReveal.inert=true;reveal.after(partnerReveal);hitSizeObserver?.observe(partnerHit);
function namespacedArt(markup){return markup.replace(/id="([^"]+)"/g,'id="pair-$1"').replace(/url\(#([^)]*)\)/g,'url(#pair-$1)')}
function populatePartner(index){const sign=signs[index];partnerReveal.style.setProperty('--accent',sign.accent);partnerReveal.style.setProperty('--accent2',sign.accent2);viewer.style.setProperty('--pair-accent',sign.accent);partnerReveal.querySelector('.card-heading span').textContent='No. '+num(index);partnerReveal.querySelector('.card-label strong').textContent=sign.name;partnerReveal.querySelector('.card-label small').textContent=sign.element+' · '+sign.modality;partnerReveal.querySelector('.card-label .sub').textContent=sign.symbol;partnerTilt.setAttribute('aria-label',cardInspectionLabel(sign.name,true));partnerArt.innerHTML=namespacedArt(makeArt(sign,index));const svg=partnerArt.querySelector('svg');partnerHover={tilt:partnerTilt,surface:partnerSurface,reflectLayers:partnerLayers,primaryText:partnerSurface.text[2],artSurface:svg,artFoil:svg.querySelector('.art-foil'),artLight:svg.querySelector('.art-foil-light'),pose:{x:0,y:0,active:0},target:{x:0,y:0,active:0},press:null,drag:false,kx:50,ky:50};partnerHover.primaryText=partnerTilt.querySelector('.card-label strong');drawCardHover(partnerHover,partnerHover.pose);displayedPartner=index}
function stepPartnerHover(dt,now){const p=partnerHover;if(!p||partnerReveal.hidden)return false;const alpha=1-Math.exp(-dt/(p.target.active?HOVER.track:HOVER.release));let moving=false,changed=false;for(const k of ['x','y','active']){const old=p.pose[k];p.pose[k]+=(p.target[k]-old)*alpha;if(Math.abs(p.target[k]-p.pose[k])<=HOVER.epsilon)p.pose[k]=p.target[k];else moving=true;if(p.pose[k]!==old)changed=true}const passive=pairLightTier&&viewer.classList.contains('paired')&&!p.target.active&&hoverTarget.active;if(changed&&(!passive||!moving||now-partnerPaintTime>=42)){drawCardHover(p,p.pose);partnerPaintTime=now}return moving}
function resetPartner(immediate=false){const p=partnerHover;if(!p)return;Object.assign(p.target,{x:0,y:0,active:0});p.kx=p.ky=50;partnerTilt.classList.remove('active');if(immediate||motion.matches||partnerReveal.hidden){Object.assign(p.pose,p.target);drawCardHover(p,p.pose);p.press=null;p.drag=false}else queueHover()}
function partnerApply(x,y){const p=partnerHover;if(!p||journeyBusy||pairClosing||motion.matches||viewer.classList.contains('pair-moving'))return;Object.assign(p.target,{x:(Math.max(0,Math.min(100,x))-50)/50,y:(Math.max(0,Math.min(100,y))-50)/50,active:1});partnerTilt.classList.add('active');queueHover()}
function partnerPointer(e){if(partnerHover)partnerApply(...localPointer(e,partnerHit))}
partnerHit.addEventListener('pointerenter',()=>{hitSizes.delete(partnerHit);});partnerHit.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'||partnerHover?.drag)partnerPointer(e)});partnerHit.addEventListener('pointerdown',e=>{const p=partnerHover;if(!p||journeyBusy||pairClosing||!e.isPrimary||e.button!==0)return;p.press=e.pointerId;if(e.pointerType!=='mouse'){p.drag=true;partnerHit.setPointerCapture(e.pointerId);partnerPointer(e)}});partnerHit.addEventListener('pointerup',e=>{const p=partnerHover;if(p?.press!==e.pointerId)return;p.press=null;p.drag=false;if(e.pointerType!=='mouse')resetPartner()});partnerHit.addEventListener('pointerleave',()=>{if(!partnerHover?.drag)resetPartner()});for(const event of ['pointercancel','lostpointercapture'])partnerHit.addEventListener(event,e=>{if(partnerHover?.press===e.pointerId){partnerHover.press=null;partnerHover.drag=false;resetPartner()}});
partnerTilt.addEventListener('blur',()=>resetPartner());partnerTilt.addEventListener('keydown',e=>{const p=partnerHover;if(!p||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){resetPartner();return}p.kx=Math.max(0,Math.min(100,p.kx+(e.key==='ArrowRight'?10:e.key==='ArrowLeft'?-10:0)));p.ky=Math.max(0,Math.min(100,p.ky+(e.key==='ArrowDown'?10:e.key==='ArrowUp'?-10:0)));partnerApply(p.kx,p.ky)});
function cancelPairAnimations(){pairEpoch++;for(const a of pairAnimations)a.cancel();pairAnimations=[];viewer.classList.remove('pair-moving','pair-coupled');$('compat-result').inert=false;if(!partnerReveal.hidden)partnerReveal.inert=false;}
function clearPair(){cancelPairAnimations();resetPartner(true);partnerReveal.hidden=true;partnerReveal.inert=true;$('pair-ground').hidden=true;viewer.classList.remove('paired','ambient-unpairing');resetTilt(true);viewer.style.removeProperty('--pair-accent');displayedPartner=null;partnerHover=null;partnerArt.replaceChildren()}
function pairAnim(el,frames,options){const a=el.animate(frames,{fill:'both',...options});pairAnimations.push(a);return a}
async function finishPair(epoch,focusResult=false){await Promise.allSettled(pairAnimations.map(a=>a.finished));if(epoch!==pairEpoch)return;cancelPairAnimations();if(focusResult&&viewer.open&&compatibilityOpen&&!$('compat-result').hidden&&document.activeElement===$('compat-heading'))$('result-title').focus({preventScroll:true})}
if('IntersectionObserver' in window){const partnerObserver=new IntersectionObserver(entries=>{const visible=entries[0].isIntersecting;viewer.classList.toggle('partner-offscreen',!visible);if(!visible)resetPartner(true)},{root:viewer});partnerObserver.observe(partnerReveal)}

// Ambient animation lifecycle; avoid work when the page or its target is not visible.
function syncVisibility(){const hidden=document.hidden;document.documentElement.classList.toggle('page-hidden',hidden);if(hidden&&!journeyBusy){press=null;drag=false;resetTilt(true);resetPartner(true);for(const slot of grid.children)resetGridPose(slot.firstElementChild)}if(!hidden)invalidateBounds()}

document.addEventListener('visibilitychange',syncVisibility);syncVisibility();
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const e of entries){viewer.classList.toggle('card-offscreen',!e.isIntersecting);if(!e.isIntersecting&&!journeyBusy&&viewer.open)resetTilt(true)}},{root:viewer,threshold:0});observer.observe(reveal)}

// Magical introduction: deal the actual collection from a small stack. The slot is
// the outer motion layer; its existing button/shadow pickup transforms stay untouched.
const magicalMotion={delay:i=>130+i*62,duration:(i,d)=>Math.round(730+Math.min(90,d*.10)+(i%3)*22),beats:[[0,0,0,0,0],[.15,.045,.55,-.03,.25],[.42,.46,1.05,.44,1],[.67,.87,.57,.85,.66],[.88,1,0,1.012,0],[1,1,0,1,0]],arc:2.35,roll:1.55,lift:1.7};
function playDeckIntro(){
 if(!canAnimate()||document.hidden||!grid.children.length||document.activeElement?.closest('.sign-slot'))return;
 const profile=magicalMotion;
 const slots=[...grid.children],rects=slots.map(slot=>designRect(slot));
 const bounds=designRect(grid),viewportHeight=designScale===1?document.documentElement.clientHeight:innerHeight/designScale;
 const width=rects[0].width,height=rects[0].height;
 if(!width||!height||bounds.top>=viewportHeight||bounds.bottom<=0)return;
 const cx=bounds.left+bounds.width/2,cy=(Math.max(0,bounds.top)+Math.min(viewportHeight,bounds.bottom))/2;
 const stackScale=Math.min(1.22,(viewportHeight-32)/height);
 const scale=Math.max(1,stackScale),animations=[];
 let active=true;
 grid.classList.add('deck-intro');
 const finish=()=>{
  if(!active)return;active=false;
  for(const animation of animations)animation.cancel();
  for(const slot of slots){slot.style.removeProperty('z-index');const state=gridPoses.get(slot.firstElementChild);if(state)state.bounds=null}
  grid.classList.remove('deck-intro');
  document.removeEventListener('click',skipClick,true);
  document.removeEventListener('keydown',finish,true);
  grid.removeEventListener('focusin',finish);
  window.removeEventListener('resize',finish);
  window.removeEventListener('scroll',finish);
  document.removeEventListener('visibilitychange',onVisibility);
  gridReduced.removeEventListener('change',onMotion);
 };
 // A click on a moving card completes the deal, rather than selecting a card
 // whose destination may be different from the clicked location.
 function skipClick(e){if(grid.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}finish()}
 function onVisibility(){if(document.hidden)finish()}
 function onMotion(){if(gridReduced.matches)finish()}
 document.addEventListener('click',skipClick,true);
 document.addEventListener('keydown',finish,true);
 grid.addEventListener('focusin',finish);
 window.addEventListener('resize',finish,{passive:true});
 window.addEventListener('scroll',finish,{passive:true});
 document.addEventListener('visibilitychange',onVisibility);
 gridReduced.addEventListener('change',onMotion);
 // t, travel, arc, scale progress, roll. A small lift, uninterrupted glide,
 // then a restrained landing; no bounce or per-frame JavaScript.
 const beats=profile.beats;
 const times=[...new Set([...Array.from({length:41},(_,i)=>i/40),...beats.map(b=>b[0])])].sort((a,b)=>a-b);
 try{
  slots.forEach((slot,i)=>{
   const r=rects[i],depth=i/(slots.length-1),side=(i%2?1:-1);
   const dx=cx-r.left-r.width/2+(depth-.5)*Math.min(14,width*.075),dy=cy-r.top-r.height/2+depth*Math.min(15,height*.07);
   const initialRoll=-5+depth*10,travelRoll=side*3.5*profile.roll;
   const distance=Math.hypot(dx,dy),arc=Math.min(20,Math.max(5,distance*.045))*profile.arc;
   const ax=distance>1?dy/distance*arc*side:arc*side,ay=distance>1?-dx/distance*arc*side:-arc;
   slot.style.zIndex=String(slots.length-i);
   const frames=times.map(offset=>{
    const p=sample(beats,offset,1),a=sample(beats,offset,2),k=sample(beats,offset,3),roll=sample(beats,offset,4);
    const x=dx*(1-p)+ax*a,y=dy*(1-p)+ay*a-6*a*profile.lift;
    const angle=initialRoll*(1-p)+travelRoll*roll;
    const size=scale+(1-scale)*k+.035*a;
    return {offset,transform:`translate(${x}px,${y}px) rotate(${angle}deg) scale(${size})`};
   });
   const animation=slot.animate(frames,{delay:profile.delay(i),duration:profile.duration(i,distance),easing:'linear',fill:'both'});
   animations.push(animation);
  });
  Promise.allSettled(animations.map(a=>a.finished)).then(finish);
 }catch{finish()}
}

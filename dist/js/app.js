// Shareable reading URLs. A shared reading always opens at its overview.
const signSlug=index=>signs[index].name.toLowerCase();
// Capture the base before replaceState can change how a relative <base> resolves.
const appBaseURL=new URL(document.baseURI);
function readingURL(sign=null,partner=null){
 const url=new URL(location.href);url.searchParams.delete('sign');url.searchParams.delete('partner');url.hash='';
 const root=appBaseURL.pathname.endsWith('/')?appBaseURL.pathname:appBaseURL.pathname.replace(/[^/]*$/,'');
 url.pathname=root+(sign===null?'':partner===null?'sign/'+signSlug(sign)+'/':'compatibility/'+signSlug(sign)+'-'+signSlug(partner)+'/');
 return url;
}
function syncShareAddress(){
 const active=viewer.open,paired=active&&compatibilityOpen&&!$('compat-result').hidden&&partnerIndex!==null;
 const url=readingURL(active?current:null,paired?partnerIndex:null);
 if(shareFeedbackButton&&url.href!==location.href)resetShareFeedback();
 // replace, not push: the in-app back and close controls retain their semantics.
 try{if(url.href!==location.href)history.replaceState(history.state,'',url.href)}catch{/* Local file URLs may restrict history updates. */}
}
let shareFeedbackTimer=0,shareFeedbackButton=null,shareCopyEpoch=0;
const shareConfirmation=$('share-confirmation');
function resetShareFeedback(){
 clearTimeout(shareFeedbackTimer);shareFeedbackTimer=0;shareFeedbackButton=null;
 shareConfirmation.classList.remove('is-visible');$('share-status').textContent='';
}
function positionShareConfirmation(){
 if(!shareFeedbackButton)return;
 const margin=8,view=designRect(viewer),viewportWidth=innerWidth/designScale,viewportHeight=innerHeight/designScale;
 const leftEdge=Math.max(0,view.left)+margin,rightEdge=Math.min(viewportWidth,view.right)-margin;
 shareConfirmation.style.maxWidth=Math.max(0,rightEdge-leftEdge)+'px';
 const button=designRect(shareFeedbackButton),popup=designRect(shareConfirmation);
 if(button.bottom<=0||button.top>=viewportHeight||button.right<=0||button.left>=viewportWidth){resetShareFeedback();return}
 const left=Math.max(leftEdge,Math.min(button.left+(button.width-popup.width)/2,rightEdge-popup.width));
 const top=Math.max(margin,Math.min(button.top-popup.height-6,viewportHeight-popup.height-margin));
 shareConfirmation.style.left=left+'px';shareConfirmation.style.top=top+'px';
}
function showShareFeedback(button,epoch){
 resetShareFeedback();shareFeedbackButton=button;positionShareConfirmation();
 if(!shareFeedbackButton)return;
 shareConfirmation.classList.add('is-visible');
 // Clear first so successive successful copies can be announced independently.
 requestAnimationFrame(()=>{if(epoch===shareCopyEpoch&&shareFeedbackButton===button)$('share-status').textContent='Link copied to clipboard';});
 shareFeedbackTimer=setTimeout(resetShareFeedback,2000);
}
window.addEventListener('resize',positionShareConfirmation,{passive:true});
viewer.addEventListener('scroll',positionShareConfirmation,{passive:true});
viewer.addEventListener('cancel',()=>{shareCopyEpoch++;resetShareFeedback()});
// Navigation can move or hide the active button while a copy is pending.
for(const id of ['profile-more-toggle','profile-reading-back','compat-entry','compat-more-toggle','compat-reading-back','compat-change','compat-back','compat-close','info-close']){
 $(id).addEventListener('click',()=>{shareCopyEpoch++;resetShareFeedback()});
}
async function copyReadingLink(button,paired){
 if(!viewer.open||compatibilityBusy()||(paired&&(!compatibilityOpen||$('compat-result').hidden||partnerIndex===null||displayedPartner!==partnerIndex)))return;
 const epoch=++shareCopyEpoch,link=readingURL(current,paired?partnerIndex:null).href;
 resetShareFeedback();
 const stillCurrent=()=>epoch===shareCopyEpoch&&viewer.open&&!button.closest('[inert],[hidden]')&&readingURL(current,paired?partnerIndex:null).href===link;
 let copied=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(link);copied=true}}catch{}
 if(!stillCurrent())return;
 if(!copied){
  const input=document.createElement('textarea');input.value=link;input.setAttribute('readonly','');Object.assign(input.style,{position:'fixed',left:'0',top:'0',opacity:'0',width:'1px',height:'1px',pointerEvents:'none'});viewer.append(input);input.select();input.setSelectionRange(0,input.value.length);
  try{copied=document.execCommand('copy')}catch{}finally{input.remove();if(viewer.open&&!button.closest('[inert]'))button.focus({preventScroll:true})}
 }
 if(!stillCurrent())return;
 if(!copied){window.prompt('Copy this link:',link);return}
 showShareFeedback(button,epoch);
}
$('share-profile').addEventListener('click',()=>copyReadingLink($('share-profile'),false));
$('share-pair').addEventListener('click',()=>copyReadingLink($('share-pair'),true));
viewer.addEventListener('close',()=>{shareCopyEpoch++;resetShareFeedback();syncShareAddress()});
async function restoreSharedReading(){
 const params=new URL(location.href).searchParams;
 const indexOf=value=>value===null?-1:signs.findIndex(sign=>sign.name.toLowerCase()===value.toLowerCase());
 const root=appBaseURL.pathname.endsWith('/')?appBaseURL.pathname:appBaseURL.pathname.replace(/[^/]*$/,'');
 const path=location.pathname.startsWith(root)?location.pathname.slice(root.length):'';
 const single=path.match(/^sign\/([a-z]+)\/$/i),pair=path.match(/^compatibility\/([a-z]+)-([a-z]+)\/$/i);
 // Existing query links remain valid. Path destinations preserve their explicit order.
 const sign=indexOf(single?single[1]:pair?pair[1]:params.get('sign'));
 const partner=indexOf(pair?pair[2]:single?null:params.get('partner'));
 if(sign<0){if(params.has('sign')||params.has('partner'))syncShareAddress();return {home:true};}
 // A direct link starts at the requested reading, without playing the homepage deal.
 await openSign(sign,grid.children[sign].firstElementChild,{immediate:true});
 if(partner>=0){setCompatibility(true,{focus:false,animate:false});renderPartner(partner);renderInterpretation(partner);showCompatibilityContent(true,{animate:false});await showPair(partner,{immediate:true});$('result-title').focus({preventScroll:true});}
 syncShareAddress();
 return {home:false,focus:partner>=0?$('result-title'):tilt};
}
async function initializeFirstView(){
 let initial;
 try{
  initial=await restoreSharedReading();
  if(document.fonts?.ready)await document.fonts.ready;
  // Prepare the initial animation in the frame that will reveal the finished DOM.
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(initial.home)playDeckIntro();
 }catch(error){console.error('Unable to initialize the first view:',error)}
 finally{
  window.__zodiacInitialReveal?.();
  if(initial?.focus&&viewer.open)initial.focus.focus({preventScroll:true});
 }
}
initializeFirstView();


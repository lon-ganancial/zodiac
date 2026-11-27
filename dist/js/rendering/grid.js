// One small pose per grid card. Coordinates come from the stationary slot,
// so moving the card cannot feed back into its own pointer calculation.
const gridPoses=new WeakMap(), gridMoving=new Set();
const gridFine=matchMedia('(hover:hover) and (pointer:fine)'),gridReduced=matchMedia('(prefers-reduced-motion:reduce)');
let gridFrame=0,gridLast=0,gridLightTier=false,gridQualitySince=0,gridQualityFrames=0,gridQualitySlow=0;
function resetGridQuality(){gridQualitySince=gridQualityFrames=gridQualitySlow=0}
function observeGridQuality(now,dt){
 if(gridLightTier||document.hidden||gridReduced.matches||journeyBusy||viewer.open||![...gridMoving].some(s=>s.target.a)){resetGridQuality();return}
 if(!gridQualitySince){gridQualitySince=now;return}
 if(dt>160){resetGridQuality();return}
 gridQualityFrames++;if(dt>=30)gridQualitySlow++;
 if(now-gridQualitySince>=1200){if(gridQualityFrames>=15&&gridQualitySlow/gridQualityFrames>=.65&&(now-gridQualitySince)/gridQualityFrames>=29){gridLightTier=true;document.documentElement.dataset.gridRenderTier='light'}resetGridQuality()}
}
const q=(v,n=1000)=>Math.round(v*n)/n, painted=new WeakMap();
function paint(el,key,value,custom=false){if(!el)return;let cache=painted.get(el);if(!cache){cache=Object.create(null);painted.set(el,cache)}if(cache[key]===value)return;cache[key]=value;if(custom)el.style.setProperty(key,value);else el.style[key]=value}
function drawGridPose(state){const {x,y,a}=state.pose,b=state.button;
 const transform=`translateY(${q(-6*a)}px) perspective(1100px) rotateX(${q(-y*7)}deg) rotateY(${q(x*9)}deg) scale(${q(1+.025*a,10000)})`;
 paint(b,'transform',transform);paint(state.shadow,'transform',transform);
 const alpha=q(a,200);paint(state.shadowRest,'opacity',String(q(1-alpha,200)));paint(state.shadowLift,'opacity',String(alpha));
 paint(state.crest,'opacity',String(q(.61+alpha*.29,200)));if(!gridLightTier)paint(state.rim,'opacity',String(q(alpha*.83,200)));
 if(!gridLightTier)paint(state.rimLight,'transform',`translate(${q(x*21.5,4)}%,${q(y*21.5,4)}%)`);
 const metal=`translate(${q(x*54*a,gridLightTier&&!state.target.a?.25:4)} 0)`;if(state.glyphMetal.getAttribute('gradientTransform')!==metal)state.glyphMetal.setAttribute('gradientTransform',metal);
}
function stopGridPose(state){gridMoving.delete(state);if(!gridMoving.size&&gridFrame){cancelAnimationFrame(gridFrame);gridFrame=0;gridLast=0}}
function resetGridPose(button){const state=gridPoses.get(button);if(!state)return {x:0,y:0,a:0};const pose={...state.pose};stopGridPose(state);Object.assign(state.pose,{x:0,y:0,a:0});Object.assign(state.target,state.pose);state.slot.classList.remove('is-picked');drawGridPose(state);return pose}
function queueGrid(state){gridMoving.add(state);if(!gridFrame)gridFrame=requestAnimationFrame(stepGrid)}
function stepGrid(now){gridFrame=0;const rawDt=gridLast?now-gridLast:1000/60,dt=Math.min(rawDt,64);gridLast=now;observeGridQuality(now,rawDt);
 for(const state of gridMoving){const alpha=1-Math.exp(-dt/(state.target.a?40:85));let moving=false;for(const k of ['x','y','a']){state.pose[k]+=(state.target[k]-state.pose[k])*alpha;if(Math.abs(state.target[k]-state.pose[k])<.001)state.pose[k]=state.target[k];else moving=true}drawGridPose(state);if(!moving){gridMoving.delete(state);if(!state.target.a)state.slot.classList.remove('is-picked')}}
 if(gridMoving.size)gridFrame=requestAnimationFrame(stepGrid);else{gridLast=0;resetGridQuality()}
}
function wireGridHover(slot,button){const shadow=document.createElement('span');shadow.className='pickup-shadow';shadow.setAttribute('aria-hidden','true');shadow.innerHTML='<span class="shadow-rest"></span><span class="shadow-lift"></span>';slot.append(shadow);
 const rim=button.querySelector('.back-rim'),rimLight=document.createElement('span');rimLight.className='back-rim-light';rim.append(rimLight);
 const state={slot,button,shadow,shadowRest:shadow.firstElementChild,shadowLift:shadow.lastElementChild,crest:button.querySelector('.crest'),rim,rimLight,glyphMetal:button.querySelector('.glyph-metal'),pose:{x:0,y:0,a:0},target:{x:0,y:0,a:0}};gridPoses.set(button,state);
 function track(e){if(!gridFine.matches||gridReduced.matches||e.pointerType!=='mouse'||viewer.open||journeyBusy||grid.classList.contains('deck-intro'))return;const r=state.bounds||(state.bounds=designRect(slot));const clamp=v=>Math.max(-1,Math.min(1,v));Object.assign(state.target,{x:clamp((e.clientX/designScale-r.left)/r.width*2-1),y:clamp((e.clientY/designScale-r.top)/r.height*2-1),a:1});if(!slot.classList.contains('is-picked'))slot.classList.add('is-picked');queueGrid(state)}
 function leave(){if(!state.target.a&&!state.pose.a)return;Object.assign(state.target,{x:0,y:0,a:0});queueGrid(state)}
 slot.addEventListener('pointerenter',track);slot.addEventListener('pointermove',track);slot.addEventListener('pointerleave',leave);slot.addEventListener('pointercancel',leave);
}
gridReduced.addEventListener('change',()=>{if(gridReduced.matches)for(const slot of grid.children)resetGridPose(slot.firstElementChild)});
gridFine.addEventListener('change',()=>{if(!gridFine.matches)for(const slot of grid.children)resetGridPose(slot.firstElementChild)});
for(const [i,s] of signs.entries()){const b=document.createElement('button');b.type='button';b.className='sign';b.style.setProperty('--accent',s.accent);b.style.setProperty('--accent2',s.accent2);b.setAttribute('aria-label',`${s.name}, ${s.dates}`);b.innerHTML=`<span class="number" aria-hidden="true">${num(i)}</span><span class="back-emblem" aria-hidden="true"><svg class="crest" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke="currentColor" stroke-width=".65"><circle cx="50" cy="50" r="43" opacity=".68"/><circle cx="50" cy="50" r="36" opacity=".35"/><path d="M50 13V9M50 87v4M13 50H9M87 50h4" opacity=".8"/><path d="M21 21l4 4m50 50 4 4m0-58-4 4M25 75l-4 4" opacity=".45"/></g><g fill="currentColor" opacity=".76"><path d="M50 3l2.5 4-2.5 4-2.5-4ZM50 89l2.5 4-2.5 4-2.5-4ZM3 50l4-2.5 4 2.5-4 2.5ZM89 50l4-2.5 4 2.5-4 2.5Z"/></g></svg>${backGlyph(s,i)}</span><span class="back-rim" aria-hidden="true"></span><span class="sign-name">${s.name}</span><span class="dates">${s.dates}</span>`;b.addEventListener('click',()=>openSign(i,b));const slot=document.createElement('div');slot.className='sign-slot';slot.append(b);grid.append(slot);wireGridHover(slot,b)}

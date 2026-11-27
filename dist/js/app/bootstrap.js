
'use strict';
const $=id=>document.getElementById(id), grid=$('grid'),viewer=$('viewer'),tilt=$('tilt'),reveal=$('reveal'),hit=$('hit');
// Native layout zoom keeps scrolling and touch targets functional. DOMRects and
// client pointer coordinates are visual pixels, so convert them to design pixels
// before using them for card choreography or fixed-position clones.
const MIN_DESIGN_WIDTH=320;
let designScale=1;
function syncDesignScale(){
 const root=document.documentElement;
 designScale=Math.min(1,Math.max(1,window.innerWidth)/MIN_DESIGN_WIDTH);
 if(designScale<1&&CSS.supports('zoom','0.5')){root.setAttribute('data-narrow-canvas','');root.style.setProperty('--narrow-scale',String(designScale))}
 else{designScale=1;root.removeAttribute('data-narrow-canvas');root.style.removeProperty('--narrow-scale')}
}
syncDesignScale();
window.addEventListener('resize',syncDesignScale,{passive:true});
function designRect(element){const r=element.getBoundingClientRect();return designScale===1?r:new DOMRect(r.x/designScale,r.y/designScale,r.width/designScale,r.height/designScale)}

const num=i=>String(i+1).padStart(2,'0');let current=0,returnFocus=null,drag=false,keyboardX=50,keyboardY=50;

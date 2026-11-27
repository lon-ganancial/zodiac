// Comet Sweep beats: time, travel progress, angle, size multiplier.
// Shape-preserving cubic Hermite interpolation: continuous velocity at each beat,
// zero velocity at extrema, and no additional unintended overshoot.
function tangent(points,i,k){if(i===0||i===points.length-1)return 0;const h0=points[i][0]-points[i-1][0],h1=points[i+1][0]-points[i][0];const a=(points[i][k]-points[i-1][k])/h0,b=(points[i+1][k]-points[i][k])/h1;if(a*b<=0)return 0;const w1=2*h1+h0,w2=h1+2*h0;return (w1+w2)/(w1/a+w2/b)}
function sample(points,t,k){let i=0;while(i<points.length-2&&t>points[i+1][0])i++;const a=points[i],b=points[i+1],h=b[0]-a[0],u=(t-a[0])/h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*h*tangent(points,i,k)+(-2*u3+3*u2)*b[k]+(u3-u2)*h*tangent(points,i+1,k)}
function flipFrames(from,to,front,reverse=false,pickup=null){
 const motionProfile=COMET_SWEEP,a=center(from),b=center(to),base=front?to:from,c=center(base),stages=reverse?motionProfile.closeStages:motionProfile.openStages;
 const times=[...new Set([...Array.from({length:101},(_,i)=>i/100),...stages.map(s=>s[0]),faceEdge(reverse)])].sort((a,b)=>a-b);
 return times.map(offset=>{const p=sample(stages,offset,1),angle=sample(stages,offset,2),k=sample(stages,offset,3);const t=Math.min(1,offset/.20),w=pickup?(1-t*t*(3-2*t)):0,rx=pickup?-pickup.y*7*w*motionProfile.pickup:0,ry=pickup?pickup.x*9*w*motionProfile.pickup:0,lift=pickup?-6*pickup.a*w*motionProfile.pickup:0,grow=pickup?1+.025*pickup.a*w*motionProfile.pickup:1;const arc=Math.sin(Math.PI*p),xArc=(reverse?-1:1)*motionProfile.swayX*arc,yArc=-motionProfile.arcY*arc,rz=motionProfile.roll*arc;const x=a.x+(b.x-a.x)*p-c.x+xArc,y=a.y+(b.y-a.y)*p-c.y+lift+yArc;const sx=(from.width+(to.width-from.width)*p)/base.width*k*grow,sy=(from.height+(to.height-from.height)*p)/base.height*k*grow;return {offset,transform:`translate(${x}px,${y}px) perspective(1100px) rotateX(${rx}deg) rotateY(${angle-(front?180:0)+ry}deg) rotateZ(${front?-rz:rz}deg) scale(${sx},${sy})`}});
}
// The two surfaces are opposite faces of the same moving plane. Resolve the
// handoff from the interpolated rotation, not a timestamp from an older preset.
function faceEdge(reverse=false){
 const stages=reverse?COMET_SWEEP.closeStages:COMET_SWEEP.openStages;
 let lo=0,hi=1;
 for(let i=0;i<36;i++){const mid=(lo+hi)/2,angle=sample(stages,mid,2);if(reverse?angle>90:angle<90)lo=mid;else hi=mid;}
 return (lo+hi)/2;
}
function faceVisibility(front,reverse=false){
 const edge=faceEdge(reverse),first=front===reverse?1:0;
 return [{offset:0,opacity:first,easing:'steps(1,end)'},{offset:edge,opacity:1-first},{offset:1,opacity:1-first}];
}
const pairSmooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10)};
const pairMix=(a,b,t)=>a+(b-a)*t;
function sharedFrames(el,pose,fn){const r=designRect(el),cx=r.left+r.width/2,cy=r.top+r.height/2;return Array.from({length:61},(_,i)=>{const offset=i/60,v=fn(offset),scale=v.scale??1,roll=v.roll??0,rad=roll*Math.PI/180,ox=pose.x-cx,oy=pose.y-cy;return {offset,opacity:v.opacity??1,transform:`translate(${v.x-cx-scale*(ox*Math.cos(rad)-oy*Math.sin(rad))}px,${v.y-cy-scale*(ox*Math.sin(rad)+oy*Math.cos(rad))}px) rotateZ(${roll}deg) scale(${scale})`}})}
// Shared Fan reveal geometry is reused by its reverse return to single-card view.
function sharedRevealPaths(old,a,b,p){
 const lift=p.lift*Math.min(1,a.w/250),initialScale=old.w/a.w,initialPartnerScale=Math.min(1.12,old.w/b.w);
 const primaryPath=t=>{const q=pairSmooth(t);return {x:pairMix(old.x,a.x,q),y:pairMix(old.y,a.y,q)-lift*Math.sin(Math.PI*q),scale:pairMix(initialScale,1,q),roll:(old.roll-a.roll)*(1-q)}};
 const partnerPath=t=>{const q=pairSmooth(t),lead=pairSmooth(Math.max(0,(t-p.release)/(1-p.release)));return {x:pairMix(old.x,b.x,lead),y:pairMix(old.y,b.y,lead)-lift*Math.sin(Math.PI*q),scale:pairMix(initialPartnerScale,1,lead),roll:(old.roll-b.roll)*(1-lead),opacity:pairSmooth((t-.06)/.27)}};
 return fanHandoff(a,b,primaryPath,partnerPath);
}

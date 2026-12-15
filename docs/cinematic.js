import {gsap} from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm';
import {ScrollTrigger} from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js/+esm';
import Lenis from 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/+esm';
gsap.registerPlugin(ScrollTrigger);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro=document.querySelector('.cin-intro');
const motion=document.querySelector('#motion');
const enabled=()=>!reduced&&motion.getAttribute('aria-pressed')!=='true';
if(!reduced){
 const lenis=new Lenis({duration:1.1,smoothWheel:true});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));
 motion.addEventListener('click',()=>{if(enabled())lenis.start();else lenis.stop(),lenis.start();});
 gsap.from('.hero h1',{y:45,opacity:0,duration:1.1,ease:'power3.out'});
 document.querySelectorAll('.section').forEach(s=>gsap.from(s.querySelector('h2'),{y:35,opacity:0,duration:.8,scrollTrigger:{trigger:s,start:'top 85%'},clearProps:'all'}));
 gsap.to('.cin-progress',{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:true}});
 gsap.to('.hero .stage',{yPercent:12,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
 if(matchMedia('(pointer:fine)').matches){
 const cursor=document.querySelector('.cin-cursor');const cx=gsap.quickTo(cursor,'x',{duration:.22}),cy=gsap.quickTo(cursor,'y',{duration:.22});
 addEventListener('pointermove',e=>{if(!enabled()){cursor.style.opacity=0;return}cursor.style.opacity=1;cx(e.clientX-14);cy(e.clientY-14)});
 document.querySelectorAll('a,button,summary').forEach(el=>{el.addEventListener('pointerenter',()=>cursor.classList.add('active'));el.addEventListener('pointerleave',()=>cursor.classList.remove('active'))});
 document.querySelectorAll('.card').forEach(card=>{card.addEventListener('pointermove',e=>{if(!enabled())return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;card.style.setProperty('--mx',x*100+'%');card.style.setProperty('--my',y*100+'%');gsap.to(card,{rotationY:(x-.5)*12,rotationX:(.5-y)*12,transformPerspective:700,duration:.3,overwrite:true})});card.addEventListener('pointerleave',()=>gsap.to(card,{rotationX:0,rotationY:0,duration:.4}))});
 document.querySelectorAll('.cta').forEach(el=>{el.addEventListener('pointermove',e=>{if(!enabled())return;const r=el.getBoundingClientRect();gsap.to(el,{x:(e.clientX-r.left-r.width/2)*.18,y:(e.clientY-r.top-r.height/2)*.18,duration:.25})});el.addEventListener('pointerleave',()=>gsap.to(el,{x:0,y:0,duration:.3}))});
 }
}
document.querySelectorAll('.timeline details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open&&enabled())gsap.from(d.querySelector('p'),{opacity:0,y:8,duration:.35})}));
if(intro&&!intro.hidden&&!reduced)gsap.from(intro.querySelector('strong'),{opacity:0,scale:.9,duration:.7});

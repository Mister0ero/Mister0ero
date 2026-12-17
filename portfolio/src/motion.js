import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const toggle = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover:hover) and (pointer:fine)');
let pausedByUser = root.classList.contains('motion-paused');
let context, lenis, ticker;
let enabled = false;
let sphereRequested = false;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const progress = document.querySelector('.scroll-progress');
const hero = document.querySelector('.hero');
const sculpture = document.querySelector('#sculpture');
const stage = sculpture?.querySelector('.sculpture-stage');
const cards = [...document.querySelectorAll('.collection .case')];

function resetPointer(card) {
  for (const property of ['--rx','--ry','--px','--py','--mx','--my']) card.style.removeProperty(property);
}
for (const card of cards) {
  card.addEventListener('pointermove', event => {
    if (!enabled || !fine.matches || event.pointerType === 'touch') return;
    const bounds = card.getBoundingClientRect();
    const x = clamp((event.clientX - bounds.left) / bounds.width - .5, -.5, .5);
    const y = clamp((event.clientY - bounds.top) / bounds.height - .5, -.5, .5);
    card.style.setProperty('--rx', (-y * 22).toFixed(2) + 'deg');
    card.style.setProperty('--ry', (x * 22).toFixed(2) + 'deg');
    card.style.setProperty('--px', (-x * 9).toFixed(2) + 'px');
    card.style.setProperty('--py', (-y * 9).toFixed(2) + 'px');
    card.style.setProperty('--mx', ((x + .5) * 100).toFixed(1) + '%');
    card.style.setProperty('--my', ((y + .5) * 100).toFixed(1) + '%');
  });
  card.addEventListener('pointerleave', () => resetPointer(card));
}

if (sculpture && stage) {
  sculpture.addEventListener('pointermove', (event) => {
    if (!enabled || !fine.matches || event.pointerType === 'touch') return;
    const r = sculpture.getBoundingClientRect();
    stage.style.setProperty('--look-x', ((event.clientY - r.top) / r.height - .5) * -14 + 'deg');
    stage.style.setProperty('--look-y', ((event.clientX - r.left) / r.width - .5) * 14 + 'deg');
  });
  sculpture.addEventListener('pointerleave', () => {
    stage.style.removeProperty('--look-x');
    stage.style.removeProperty('--look-y');
  });
}

function requestSphere() {
  if (sphereRequested || !stage) return;
  sphereRequested = true;
  // WebGL is an enhancement. The CSS sphere is always present and animated
  // when motion is enabled, including on machines without an accelerated GPU.
  const canvas = document.createElement('canvas');
  let gl;
  try { gl = canvas.getContext('webgl2',{alpha:true,antialias:true}); } catch {}
  if (!gl) { sculpture.dataset.renderer = 'css'; return; }
  import('./sphere.js').then(({mountSphere}) => {
    mountSphere(stage, canvas, gl, () => enabled, renderer => { sculpture.dataset.renderer = renderer; });
  }).catch(error => {
    sculpture.dataset.renderer = 'css';
    console.warn('3D enhancement unavailable; using animated CSS scene.', error);
  });
}

function startMotion() {
  if (context) return;
  lenis = new Lenis({duration:1.1,smoothWheel:true});
  lenis.on('scroll', ScrollTrigger.update);
  ticker = seconds => lenis?.raf(seconds * 1000);
  gsap.ticker.add(ticker);
  context = gsap.context(() => {
    gsap.to(progress, {scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:.25}});
    if (hero) {
      const lines = hero.querySelectorAll('h1 .line > *');
      gsap.fromTo(lines, {yPercent:65,rotate:3,opacity:.4}, {yPercent:0,rotate:0,opacity:1,duration:1.1,stagger:.13,ease:'power4.out',clearProps:'transform,opacity'});
      gsap.fromTo(hero.querySelectorAll('.hero-copy > :not(h1)'),{y:22,opacity:.55},{y:0,opacity:1,stagger:.07,duration:.85,ease:'power3.out',clearProps:'transform,opacity'});
      gsap.to(hero,{'--scene-y':'-13%','--scene-angle':'-16deg','--scene-scale':1.22,'--hero-shift':'-40px',ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:1}});
    }
    // The card's scroll transform lives on the outer article; pointer tilt
    // lives on its inner body. They never overwrite one another.
    for (const card of cards) {
      gsap.fromTo(card, {'--enter-y':'74px','--enter-angle':'17deg','--enter-scale':.92,'--image-y':'7px'}, {
        '--enter-y':'0px','--enter-angle':'0deg','--enter-scale':1,'--image-y':'-5px',ease:'none',
        scrollTrigger:{trigger:card,start:'top 100%',end:'top 50%',scrub:.65,invalidateOnRefresh:true}
      });
    }
    for (const section of document.querySelectorAll('.section-head,.section-heading,.section-copy,.study-detail,.diagram,.archive-heading,.archive-card,.profile-band,.profile-details,.tool-section,.profile-contact')) {
      gsap.fromTo(section,{y:38,opacity:.62},{y:0,opacity:1,ease:'power3.out',duration:.85,clearProps:'transform,opacity',scrollTrigger:{trigger:section,start:'top 90%',once:true}});
    }
    const intro = document.querySelector('.study-intro,.catalog-intro,.profile-intro');
    if (intro) {
      gsap.fromTo(intro.children,{y:26,opacity:.5},{y:0,opacity:1,duration:.85,stagger:.08,ease:'power3.out',clearProps:'transform,opacity'});
      const cover = document.querySelector('.study-cover');
      if (cover) gsap.to(cover,{'--study-image-y':'5px',ease:'none',scrollTrigger:{trigger:cover,start:'top bottom',end:'bottom top',scrub:.7}});
    }
  });
  ScrollTrigger.refresh();
  requestSphere();
}

function stopMotion() {
  context?.revert();
  context = undefined;
  if (ticker) gsap.ticker.remove(ticker);
  ticker = undefined;
  lenis?.destroy();
  lenis = undefined;
  cards.forEach(resetPointer);
  stage?.style.removeProperty('--look-x');
  stage?.style.removeProperty('--look-y');
}
function synchronize() {
  enabled = !reduced.matches && !pausedByUser;
  root.classList.toggle('motion-paused', !enabled);
  root.dataset.motion = enabled ? 'active' : 'paused';
  if (toggle) {
    toggle.hidden = false;
    toggle.disabled = reduced.matches;
    toggle.textContent = reduced.matches ? 'Motion reduced' : enabled ? 'Pause motion' : 'Resume motion';
    toggle.setAttribute('aria-pressed',String(!enabled));
  }
  if (enabled) startMotion(); else stopMotion();
}

toggle?.addEventListener('click', () => {
  pausedByUser = !pausedByUser;
  try { sessionStorage.setItem('motion-paused', String(pausedByUser)); } catch {}
  synchronize();
});
reduced.addEventListener('change', synchronize);

// Preserve normal navigation, keyboard focus, modifier clicks and deep links.
document.addEventListener('click', event => {
  const link = event.target.closest('.hero .cta, .site-header nav a');
  if (!link || !lenis || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const url = new URL(link.href, location.href);
  if (url.pathname !== location.pathname || !['#work','#about','#contact'].includes(url.hash)) return;
  const target = document.querySelector(url.hash);
  if (!target) return;
  event.preventDefault();
  history.pushState(null,'',url.hash);
  lenis.scrollTo(target, {offset:-(document.querySelector('.site-header')?.offsetHeight || 0),duration:1.25,
    onComplete:()=>{target.tabIndex=-1;target.focus({preventScroll:true});}});
});
synchronize();

document.addEventListener('portfolio:filter', () => {
  if (enabled) requestAnimationFrame(() => ScrollTrigger.refresh());
});

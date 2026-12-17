import {test,expect} from '@playwright/test';

test('home and all seven case studies preserve content and source links',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/Mister0ero/');
  await expect(page.locator('.featured-collection .case')).toHaveCount(3);
  await expect(page.locator('.archive-list .case')).toHaveCount(4);
  const links=await page.locator('.case-link').evaluateAll(a=>a.map(x=>x.href));
  expect(links.length).toBe(7);
  for(const url of links){
    await page.goto(url);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('heading',{name:'Evidence & limitations'})).toBeVisible();
    await expect(page.getByRole('link',{name:'Inspect source repository'})).toBeVisible();
    expect(await page.locator('.evidence-list a').count()).toBeGreaterThan(0);
    await expect.poll(()=>page.locator('.study-cover img').evaluate(e=>e.complete&&e.naturalWidth>0)).toBeTruthy();
  }
});

test('desktop and mobile pages remain readable without horizontal overflow',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    for(const path of ['/Mister0ero/','/Mister0ero/work/','/Mister0ero/about/','/Mister0ero/work/erp-audit-lab/']){
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    }
  }
});

test('all seven editorial covers load on the home page',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/Mister0ero/');
  const covers=page.locator('.project-cover img');
  await expect(covers).toHaveCount(7);
  for(const img of await covers.all()){
    await img.scrollIntoViewIfNeeded();
    await expect.poll(()=>img.evaluate(e=>e.complete&&e.naturalWidth===1200)).toBeTruthy();
  }
});

test('catalog categories are functional and expose all seven projects',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/Mister0ero/work/');
  await expect(page.locator('.catalog .case:visible')).toHaveCount(7);
  await page.getByRole('button',{name:'Audit & risk',exact:true}).click();
  await expect(page.locator('.catalog .case:visible')).toHaveCount(2);
  await expect(page.getByRole('status')).toHaveText('2 projects');
  await expect(page.getByRole('button',{name:'Audit & risk',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Defensive security',exact:true}).click();
  await expect(page.locator('.catalog .case:visible')).toHaveCount(1);
  await page.getByRole('button',{name:'All',exact:true}).click();
  await expect(page.locator('.catalog .case:visible')).toHaveCount(7);
  await page.locator('.catalog .case-link').first().click();
  await expect(page.getByRole('heading',{name:'Evidence & limitations'})).toBeVisible();
});

test('profile route exposes authentic background and internship objective',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/Mister0ero/');
  await page.getByRole('navigation',{name:'Main'}).getByRole('link',{name:'About',exact:true}).click();
  await expect(page.getByRole('heading',{level:1})).toContainText('Ahmed');
  await expect(page.getByRole('heading',{name:'Open to a PFE opportunity.'})).toBeVisible();
  await expect(page.getByText('ENSIASD · Morocco')).toBeVisible();
});

test('3D motion works without WebGL, responds to scroll and pointer, and pauses',async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1280,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:getContext.call(this,type,...args);
    };
  });
  await page.goto('/Mister0ero/');
  await expect(page.locator('html')).toHaveAttribute('data-motion','active');
  await expect(page.locator('#sculpture')).toHaveAttribute('data-renderer','css');
  const grid=page.locator('.globe-grid');
  await expect(grid).toHaveCSS('animation-name','globe-turn');
  await expect(grid).toHaveCSS('animation-play-state','running');
  const first=page.locator('.collection .case').first();
  await first.scrollIntoViewIfNeeded();
  await expect.poll(()=>page.locator('.scroll-progress').evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).a)).toBeGreaterThan(.05);
  await expect.poll(()=>first.evaluate(e=>parseFloat(getComputedStyle(e).getPropertyValue('--enter-angle')))).toBeLessThan(16);
  const card=await first.boundingBox();
  await page.mouse.move(card.x+card.width*.78,Math.max(132,card.y+card.height*.5));
  await expect.poll(()=>first.evaluate(e=>Math.abs(parseFloat(e.style.getPropertyValue('--ry'))))).toBeGreaterThan(3);
  await page.getByRole('button',{name:'Pause motion'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion','paused');
  await expect(grid).toHaveCSS('animation-play-state','paused');
  await expect(first.locator('.card-body')).toHaveCSS('transform','none');
  await page.getByRole('button',{name:'Resume motion'}).click();
  await expect(grid).toHaveCSS('animation-play-state','running');
  expect(errors).toEqual([]);
});

test('case study also initializes motion, and reduced motion remains usable',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/Mister0ero/work/erp-audit-lab/');
  await expect(page.locator('html')).toHaveAttribute('data-motion','active');
  await expect(page.getByRole('heading',{name:/ERP Audit Lab/})).toBeVisible();
  await page.getByRole('button',{name:'Pause motion'}).click();
  await page.goto('/Mister0ero/');
  await expect(page.locator('html')).toHaveAttribute('data-motion','paused');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.getByRole('button',{name:'Motion reduced'})).toBeDisabled();
  await expect(page.locator('.collection .case')).toHaveCount(3);
  await expect(page.locator('.collection .case').first()).toHaveCSS('transform','none');
});

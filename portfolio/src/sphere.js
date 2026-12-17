import * as THREE from 'three';

export function mountSphere(host, canvas, gl, isEnabled, onRenderer) {
  const renderer = new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setClearColor(0x000000,0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34,1,.1,40);
  camera.position.set(0,0,7.4);
  const assembly = new THREE.Group();
  scene.add(assembly);

  // A procedural, lit titanium surface. No textures or external assets.
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      varying vec3 normalView;
      varying vec3 viewDirection;
      void main() {
        surface = normalize(position);
        normalView = normalize(normalMatrix * normal);
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        viewDirection = normalize(-p.xyz);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 surface;
      varying vec3 normalView;
      varying vec3 viewDirection;
      void main() {
        vec3 N = normalize(normalView);
        vec3 V = normalize(viewDirection);
        float latitude = asin(clamp(surface.y, -1.0, 1.0));
        float longitude = atan(surface.z, surface.x);
        float bands = sin(latitude*26.0 + sin(longitude*3.0)*0.8);
        float grooves = smoothstep(0.89, 0.99, bands);
        float fine = sin(longitude*70.0 + latitude*36.0)*0.012;
        float light = max(0.0, dot(N, normalize(vec3(-0.65,0.8,0.6))));
        float rim = pow(1.0-max(0.0,dot(N,V)),2.8);
        vec3 H = normalize(normalize(vec3(-0.65,0.8,0.6))+V);
        float spec = pow(max(0.0,dot(N,H)),36.0);
        float panel = exp(-pow((N.x+0.35+N.y*0.35)*3.8,2.0));
        vec3 metal = mix(vec3(0.045,0.055,0.08),vec3(0.67,0.70,0.77),light*0.75 + panel*0.23);
        metal += spec*vec3(0.8,0.84,0.94);
        metal += rim*vec3(0.19,0.24,0.36);
        metal = mix(metal, metal*0.37 + vec3(.035,.04,.06), grooves*0.65);
        metal += vec3(fine);
        gl_FragColor = vec4(metal,1.0);
      }`
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.46,80,56),material);
  body.rotation.z=.32;
  assembly.add(body);

  const orbits = new THREE.Group();
  assembly.add(orbits);
  function orbit(radius, rotation, opacity) {
    const points = Array.from({length:144},(_,i)=>{
      const a = i/144*Math.PI*2;
      return new THREE.Vector3(Math.cos(a)*radius,Math.sin(a)*radius,0);
    });
    const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({color:0xc2c9e2,transparent:true,opacity}));
    ring.rotation.set(...rotation);
    orbits.add(ring);
    const marker = new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),
      new THREE.MeshBasicMaterial({color:0xe6e8f2}));
    marker.position.set(radius,0,0);
    ring.add(marker);
  }
  orbit(1.82,[.98,.35,-.33],.65);
  orbit(2.03,[-.87,.55,.48],.38);
  orbit(1.66,[1.39,-.45,.2],.38);
  const points = [];
  for(let i=0;i<72;i++){
    const a=i/72*Math.PI*2;
    points.push(Math.cos(a)*2.13,Math.sin(a)*2.13,0);
  }
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const ticks = new THREE.Points(pointGeometry,new THREE.PointsMaterial({color:0x9fa7b8,size:.022,transparent:true,opacity:.55}));
  ticks.rotation.set(1.1,.2,.4); orbits.add(ticks);

  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);
  let visible = true, dirty = true, failed = false;
  const view = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true;});
  view.observe(host);
  function resize() {
    const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    dirty=true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  let x=0,y=0,time=0,last=0;
  host.addEventListener('pointermove',e=>{
    const r=host.getBoundingClientRect();
    x=(e.clientX-r.left)/r.width-.5;
    y=(e.clientY-r.top)/r.height-.5;
  });
  host.addEventListener('pointerleave',()=>{x=y=0});
  canvas.addEventListener('webglcontextlost',()=>{
    failed=true; renderer.setAnimationLoop(null); observer.disconnect(); view.disconnect();
    canvas.remove(); host.classList.remove('has-webgl'); onRenderer('css');
  },{once:true});
  renderer.render(scene,camera);
  host.classList.add('has-webgl');
  onRenderer('webgl');
  renderer.setAnimationLoop(now=>{
    if(failed)return;
    const delta = last ? Math.min(.05,(now-last)/1000) : 0;
    last=now;
    if(!visible || document.hidden || (!dirty && !isEnabled()))return;
    if(isEnabled()) {
      time+=delta;
      body.rotation.y=time*.22;
      orbits.rotation.z=time*.095;
      assembly.rotation.x += ((.12-y*.35)-assembly.rotation.x)*.06;
      assembly.rotation.y += ((x*.48)-assembly.rotation.y)*.06;
    }
    renderer.render(scene,camera);
    dirty=false;
  });
}

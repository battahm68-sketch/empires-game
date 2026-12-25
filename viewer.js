import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

const canvas=document.querySelector('#viewport');
const status=document.querySelector('#status');
const toggle=document.querySelector('#toggle');
const animationSelect=document.querySelector('#animation');
const characterSelect=document.querySelector('#character');
const characterNames={'guard_stage50.glb':'الحارس المشرقي','veteran_stage50.glb':'المحارب المخضرم','scout_stage50.glb':'الكشاف الخفيف','noble_stage50.glb':'الفارس النبيل'};
let animations=[];
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x263b47);
scene.fog=new THREE.Fog(0x263b47,8,22);
const camera=new THREE.PerspectiveCamera(36,1,.1,100);
let yaw=.42,pitch=.08,distance=4.5,drag=false,lastX=0,lastY=0,model=null,mixer=null,clipAction=null,playing=true,raf=0;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
scene.add(new THREE.HemisphereLight(0xe8e2cf,0x53606a,2.0));
const key=new THREE.DirectionalLight(0xffe0b1,3.1);key.position.set(3,6,4);scene.add(key);
const fill=new THREE.DirectionalLight(0x9bbbd2,1.3);fill.position.set(-4,3,-3);scene.add(fill);
const floor=new THREE.Mesh(new THREE.CircleGeometry(3,64),new THREE.MeshStandardMaterial({color:0x59614f,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.015;scene.add(floor);
const grid=new THREE.GridHelper(6,24,0x8b8c73,0x777c70);grid.position.y=-.005;scene.add(grid);
const loader=new GLTFLoader();
function resize(){const r=canvas.getBoundingClientRect();const w=Math.max(1,r.width),h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function cameraUpdate(){camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,1.05+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(0,1.02,0);}
function selectAnimation(index){if(!mixer||!animations.length)return; if(clipAction)clipAction.stop();clipAction=mixer.clipAction(animations[index]||animations[0]);clipAction.reset();clipAction.play();clipAction.paused=!playing;status.textContent=`الحركة الحالية: ${clipAction.getClip().name} · ${animations.length} حركات متاحة.`;toggle.disabled=false;toggle.textContent=playing?'إيقاف الحركة':'تشغيل الحركة';}
function load(){if(model){scene.remove(model);model.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});model=null;}if(mixer)mixer.stopAllAction();mixer=null;clipAction=null;status.textContent='جارٍ تحميل '+(characterNames[characterSelect.value]||'الشخصية')+'…';loader.load('assets/characters/'+encodeURIComponent(characterSelect.value),g=>{model=g.scene;model.position.set(0,0,0);scene.add(model);animations=g.animations||[];if(animations.length){mixer=new THREE.AnimationMixer(model);playing=true;animationSelect.innerHTML='';animations.forEach((a,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=a.name;animationSelect.appendChild(o);});animationSelect.value='0';selectAnimation(0);}const box=new THREE.Box3().setFromObject(model);const size=box.getSize(new THREE.Vector3());const center=box.getCenter(new THREE.Vector3());model.position.x-=center.x;model.position.z-=center.z;model.position.y-=box.min.y;cameraUpdate();status.textContent=`تم تحميل ${characterNames[characterSelect.value]} · ${g.animations.length} مقاطع حركة · ارتفاع ${size.y.toFixed(2)} متر · اسحب للتدوير.`;toggle.disabled=!clipAction;toggle.textContent=playing?'إيقاف الحركة':'تشغيل الحركة';},undefined,e=>{console.error(e);status.textContent='تعذر تحميل النموذج. تحقق من تشغيل الخادم والاتصال بالإنترنت لتحميل مكتبة العرض.';});}
canvas.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-lastX)*.009;pitch=Math.max(-.65,Math.min(.75,pitch+(e.clientY-lastY)*.008));lastX=e.clientX;lastY=e.clientY;cameraUpdate();});
canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(2.6,Math.min(8,distance+e.deltaY*.004));cameraUpdate();},{passive:false});
animationSelect.addEventListener('change',()=>selectAnimation(Number(animationSelect.value)));
characterSelect.addEventListener('change',load);
toggle.addEventListener('click',()=>{if(!clipAction)return;playing=!playing;if(playing)clipAction.paused=false;else clipAction.paused=true;toggle.textContent=playing?'إيقاف الحركة':'تشغيل الحركة';});
document.querySelector('#reset').addEventListener('click',()=>{yaw=.42;pitch=.08;distance=4.5;cameraUpdate();});
document.querySelector('#reload').addEventListener('click',load);
window.addEventListener('resize',resize);
function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.05,renderer.info?clock.getDelta():0);if(mixer&&playing)mixer.update(dt);renderer.render(scene,camera);}
const clock=new THREE.Clock();resize();cameraUpdate();load();frame();
window.addEventListener('beforeunload',()=>cancelAnimationFrame(raf));

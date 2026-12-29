/* إضافة فقط: أشجار ومبانٍ ومشاة وإشارات مرور على جانبي الطريق. لا تغيّر منطق اللعبة. */
(()=>{
if(!THREE.GLTFLoader||typeof draw3d2!=='function')return;
const L=new THREE.GLTFLoader(),root=new THREE.Group(),dm=new THREE.Object3D(),sets=[],people=[],lights=[];
sc.add(root);
const phone=/Android|iPhone/i.test(navigator.userAgent);
const load=(f,cb)=>L.load(''+f,g=>{try{g.scene.updateMatrixWorld(true);cb(g.scene)}catch(e){console.warn(f,e)}},undefined,()=>console.warn('missing '+f));
const roadX=d=>curve(d)/10;
/* مجموعة منسوخة (Instancing): طلب رسم واحد لكل خامة */
function set(file,h,n,gap,off,shadow,city){load(file,o=>{
  const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),k=h/(b.max.y-b.min.y),parts=[];
  o.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.clone().applyMatrix4(m.matrixWorld).translate(-c.x,-b.min.y,-c.z).scale(k,k,k);
    const i=new THREE.InstancedMesh(g,m.material,n);i.frustumCulled=false;i.castShadow=shadow&&!phone;i.receiveShadow=!phone;root.add(i);parts.push(i)});
  sets.push({parts,n,gap,off,city,last:null})})}
const N_=phone?10:16;
set('palm.glb',7,N_,16,15,true);
set('tree.glb',5,N_,13,19,true);
set('building_small.glb',14,N_,22,29,false,true);
set('building_big.glb',22,4,95,42,false,true);
set('skyline.glb',30,4,110,75,false,true);
/* المشاة: النماذج بلا هيكل عظمي، لذلك الحركة: مشي واهتزاز وتمايل */
load('citizens.glb',o=>{
  const list=[];o.traverse(m=>{if(!m.isMesh&&/^Citizen/i.test(m.name)&&m.children.some(c=>c.isMesh))list.push(m)});
  for(let i=0;i<(phone?6:10)&&list.length;i++){
    const src=list[(i*3)%list.length],m=src.clone(true);src.matrixWorld.decompose(m.position,m.quaternion,m.scale);
    const b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),k=2.1/(b.max.y-b.min.y),w=new THREE.Group(),p=new THREE.Group();
    m.position.x-=c.x;m.position.y-=b.min.y;m.position.z-=c.z;w.add(m);w.scale.setScalar(k);p.add(w);root.add(p);
    people.push({p,i,side:i%2?1:-1,dir:i%3?1:-1})}
});
/* إشارات مرور (شكلية، لا توقف السباق) */
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.4});
const pole=new THREE.CylinderGeometry(.14,.18,5,8),head=new THREE.BoxGeometry(.7,1.9,.6),lamp=new THREE.SphereGeometry(.2,10,8),dark=mat('#20242b');
const lampM=['#ff2a1f','#ffb000','#1fe06a'].map(c=>({on:new THREE.MeshBasicMaterial({color:c,toneMapped:false}),off:mat('#15171a')}));
for(let i=0;i<4;i++){const g=new THREE.Group(),a=new THREE.Mesh(pole,dark),h=new THREE.Mesh(head,dark);a.position.y=2.5;h.position.y=5.6;a.castShadow=!phone;g.add(a,h);
  g.lamps=[0,1,2].map(j=>{const s=new THREE.Mesh(lamp,lampM[j].off);s.position.set(0,6.2-j*.6,.32);g.add(s);return s});root.add(g);lights.push(g)}
/* ديكور nyc (المسار الأخضر) و horror (المسار الليلي): يتحمّل غير وقت الحاجة */
const flt=a=>{const max=a.normalized?(a.array instanceof Int16Array?32767:a.array instanceof Uint16Array?65535:a.array instanceof Int8Array?127:a.array instanceof Uint8Array?255:1):1,
  n=a.itemSize,out=new Float32Array(a.count*n),get=['getX','getY','getZ','getW'];
  for(let i=0;i<a.count;i++)for(let c=0;c<n;c++)out[i*n+c]=Math.max(-1e9,a[get[c]](i)/max);return new THREE.BufferAttribute(out,n)};
const packs={0:{files:['nyc_15','nyc_14','nyc_13','nyc_12'],list:[],size:22},3:{files:['horror_4','horror_8','horror_14','horror_13'],list:[],size:16}};
function loadPack(P){if(P.go)return;P.go=1;
  P.files.slice(0,phone?2:4).forEach((f,q)=>load(f+'.glb',o=>{
    const geos=[],box=new THREE.Box3();
    o.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.clone();
      ['position','normal','tangent'].forEach(a=>{if(g.attributes[a])g.setAttribute(a,flt(g.attributes[a]))});
      g.applyMatrix4(m.matrixWorld);g.computeBoundingBox();box.union(g.boundingBox);geos.push([g,m.material])});
    const c=box.getCenter(new THREE.Vector3()),v=box.getSize(new THREE.Vector3()),k=P.size/Math.max(v.x,v.y,v.z);
    const parts=geos.map(([g,mat])=>{g.translate(-c.x,-box.min.y,-c.z).scale(k,k,k);
      const i=new THREE.InstancedMesh(g,mat,4);i.frustumCulled=false;i.visible=false;root.add(i);return i});
    P.list.push({parts,q,last:null})}))}
function scenery(d){for(const key in packs){const P=packs[key],on=ti===+key;if(on)loadPack(P);
  for(const s of P.list){s.parts.forEach(p=>p.visible=on);if(!on)continue;
    const gap=120,first=Math.floor((d-30*s.q)/gap)-1;if(s.last===first)continue;s.last=first;
    for(let j=0;j<4;j++){const k=first+j,side=(k+s.q)%2?1:-1,z=k*gap+30*s.q;
      dm.position.set(roadX(z)+side*(38+s.q*4),0,-z);dm.rotation.set(0,side>0?-Math.PI/2:Math.PI/2,0);dm.updateMatrix();
      s.parts.forEach(p=>{p.setMatrixAt(((k%4)+4)%4,dm.matrix);p.instanceMatrix.needsUpdate=true})}}}}
function tick(){
  if(!st)return;const d=st.dist,t=performance.now()/1000,rain=ti===3;
  scenery(d);
  for(const s of sets){
    const hide=rain&&s.city;s.parts.forEach(p=>p.visible=!hide);
    const first=Math.floor(d/s.gap)-1;if(s.last===first)continue;s.last=first;
    for(let j=0;j<s.n;j++){
      const k=first+Math.floor(j/2),side=j%2?1:-1,z=k*s.gap+(side>0?s.gap/2:0);
      const slot=((k%(s.n/2))+s.n/2)%(s.n/2)*2+j%2;
      dm.position.set(roadX(z)+side*s.off,0,-z);dm.rotation.set(0,side>0?-Math.PI/2:Math.PI/2,0);dm.updateMatrix();
      s.parts.forEach(p=>{p.setMatrixAt(slot,dm.matrix);p.instanceMatrix.needsUpdate=true})}
  }
  for(const h of people){
    const span=160,rel=((h.i*17+h.dir*t*1.4-d)%span+span)%span-15,z=d+rel;
    h.p.position.set(roadX(z)+h.side*(13+(h.i%3)*.5),Math.abs(Math.sin(t*6+h.i))*.09,-z);
    h.p.rotation.set(0,h.dir>0?Math.PI:0,Math.sin(t*6+h.i)*.05)}
  const base=Math.floor(d/120);
  lights.forEach((g,i)=>{const k=base+i,z=k*120+60,side=k%2?1:-1,phase=(t+k*3)%9,on=phase<4?0:phase<5?1:2;
    g.position.set(roadX(z)+side*12,0,-z);g.lamps.forEach((l,j)=>l.material=j===on?lampM[j].on:lampM[j].off)});
}
const draw=draw3d2;draw3d2=function(){try{tick()}catch(e){console.warn(e)}draw()};
/* سيارات GLB: جرّب مجلد assets إن لم توجد بجانب اللعبة */
const orig=L.constructor.prototype.load;
THREE.GLTFLoader.prototype.load=function(u,ok,pr,no){orig.call(this,u,ok,pr,/^[\w-]+\.glb$/.test(u)?()=>orig.call(this,''+u,ok,pr,no):no)};
})();

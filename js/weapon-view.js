/* ---------- 視点の武器 ---------- */
const vm=new THREE.Group();camera.add(vm);
function buildViewmodel(cid){
 while(vm.children.length)vm.remove(vm.children[0]);
 const dark=new THREE.MeshStandardMaterial({color:0x2a2f37,roughness:.6,metalness:.4}),trim=new THREE.MeshStandardMaterial({color:0x2f7bff,roughness:.5}),glow=new THREE.MeshBasicMaterial({color:0x7fe8ff});
 const B=(w,h,d,m,x,y,z)=>{const me=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);me.position.set(x,y,z);vm.add(me)};
 const len={striker:1.1,bulwark:.9,falcon:1.8,mender:.8,phantom:.9,howitzer:1.2}[cid];
 const thick=cid==='howitzer'?.32:cid==='bulwark'?.28:.16;
 B(.34,.3,.9,trim,0,0,0);B(thick,thick,len,dark,0,.03,-.45-len/2);B(.05,.05,.05,glow,0,.2,-.2);
 if(cid==='bulwark')for(const d of[-.1,.1])B(.07,.07,len,dark,d,-.06,-.45-len/2);
 if(cid==='falcon')B(.12,.12,.5,dark,0,.24,-.3);
 if(cid==='phantom')B(.05,.1,1.3,new THREE.MeshBasicMaterial({color:0xff8a3a}),-.9,-.1,-.9);
 vm.scale.setScalar(.32);vm.position.set(.26,-.24,-.5);
}


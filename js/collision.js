/* ---------- 共通の当たり判定 ---------- */
const R=.9,H=3.2,GRAV=24,CEIL=10; // 足元の高さ10mまで。高層ビルの屋上には届かない
function rayBox(o,d,b){let n=0,f=1e9,t1,t2,i;
 if(d.x!==0){i=1/d.x;t1=(b.minx-o.x)*i;t2=(b.maxx-o.x)*i;if(t1>t2){i=t1;t1=t2;t2=i}if(t1>n)n=t1;if(t2<f)f=t2}else if(o.x<b.minx||o.x>b.maxx)return Infinity;
 if(d.y!==0){i=1/d.y;t1=(b.miny-o.y)*i;t2=(b.maxy-o.y)*i;if(t1>t2){i=t1;t1=t2;t2=i}if(t1>n)n=t1;if(t2<f)f=t2}else if(o.y<b.miny||o.y>b.maxy)return Infinity;
 if(d.z!==0){i=1/d.z;t1=(b.minz-o.z)*i;t2=(b.maxz-o.z)*i;if(t1>t2){i=t1;t1=t2;t2=i}if(t1>n)n=t1;if(t2<f)f=t2}else if(o.z<b.minz||o.z>b.maxz)return Infinity;
 return n<=f?n:Infinity}
function raySphere(o,d,cx,cy,cz,r){const ox=o.x-cx,oy=o.y-cy,oz=o.z-cz;const b=ox*d.x+oy*d.y+oz*d.z;const c=ox*ox+oy*oy+oz*oz-r*r;const h=b*b-c;if(h<0)return Infinity;const t=-b-Math.sqrt(h);return t>=0?t:(c<0?0:Infinity)}
const _lo=new V3(),_ld=new V3();
function rayShield(o,d,s){const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);const px=o.x-s.x,pz=o.z-s.z;
 _lo.set(px*c-pz*sn,o.y,px*sn+pz*c);_ld.set(d.x*c-d.z*sn,d.y,d.x*sn+d.z*c);
 return rayBox(_lo,_ld,{minx:-s.hw,maxx:s.hw,miny:s.y0,maxy:s.y0+3.6,minz:-.2,maxz:.2})}
function inShield(p,s){const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);const px=p.x-s.x,pz=p.z-s.z;const lx=px*c-pz*sn,lz=px*sn+pz*c;return Math.abs(lx)<s.hw&&Math.abs(lz)<.5&&p.y>s.y0&&p.y<s.y0+3.6}
function los(a,b){_ld.subVectors(b,a);const L=_ld.length();_ld.multiplyScalar(1/L);for(const bx of boxes)if(rayBox(a,_ld,bx)<L-.3)return false;
 if(typeof rayPayload==='function'&&game&&game.pl){const d=_ld.clone();if(rayPayload(a,d)<L-.3)return false}   // カーゴの陰は見えない
 return true}
function groundAt(x,z,feet){let g=0;const r=R*.7;for(const q of ramps){if(x>=q.minx&&x<=q.maxx&&z>=q.minz&&z<=q.maxz){const h=rampH(q,x,z);if(h<=feet+.6&&h>g)g=h}}for(const b of boxes){if(!b.ramp&&x+r>b.minx&&x-r<b.maxx&&z+r>b.minz&&z-r<b.maxz&&b.maxy<=feet+.6&&b.maxy>g)g=b.maxy}return g}
function blocked(x,z,feet){for(const q of ramps){if(x>=q.minx&&x<=q.maxx&&z>=q.minz&&z<=q.maxz&&rampH(q,x,z)>feet+.6)return true}for(const b of boxes){if(!b.ramp&&x+R>b.minx&&x-R<b.maxx&&z+R>b.minz&&z-R<b.maxz&&feet<b.maxy-.6&&feet+H>b.miny)return true}return false}


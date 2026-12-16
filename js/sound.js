/* ---------- サウンド ---------- */
let AC=null,NB=null,MASTER=null;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();MASTER=AC.createGain();MASTER.gain.value=.32;MASTER.connect(AC.destination);const n=AC.sampleRate*.7|0;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;AC.resume&&AC.resume().catch(()=>{})}catch(e){AC=null}}
const SND={shot:[.07,2200,.45],gat:[.05,1600,.3],snipe:[.4,1100,.9],shotgun:[.2,1000,.9],rocket:[.3,600,.55],boom:[.7,260,1.1],dash:[.28,800,.35],blade:[.18,3000,.5]};
function sfx(type,vol=1,pos){if(!AC)return;try{
 if(pos&&player){const dd=pos.distanceTo(player.pos);vol*=Math.max(0,1-dd/100);if(vol<.04)return}
 const t=AC.currentTime,g=AC.createGain();g.connect(MASTER);
 if(type==='hit'||type==='kill'||type==='head'){const o=AC.createOscillator();o.type='square';o.frequency.setValueAtTime(type==='kill'?660:type==='head'?1800:1300,t);if(type==='kill')o.frequency.setValueAtTime(990,t+.08);g.gain.setValueAtTime(.1*vol,t);g.gain.exponentialRampToValueAtTime(.001,t+(type==='kill'?.22:.06));o.connect(g);o.start(t);o.stop(t+.25);return}
 const[dur,fq,amp]=SND[type]||SND.shot;const s=AC.createBufferSource();s.buffer=NB;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(fq,t);f.frequency.exponentialRampToValueAtTime(Math.max(60,fq*.2),t+dur);s.connect(f);f.connect(g);g.gain.setValueAtTime(amp*vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.start(t);s.stop(t+dur+.02)}catch(e){}}


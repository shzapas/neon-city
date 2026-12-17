/* Original synthesized audio: no remote streams, samples or copyrighted tracks. */
(function(G){
 function create(){
  const AC=G.AudioContext||G.webkitAudioContext;if(!AC)return null;
  const ac=new AC(),master=ac.createGain(),engine=ac.createGain(),radio=ac.createGain(),noiseGain=ac.createGain(),sirGain=ac.createGain(),filter=ac.createBiquadFilter(),noiseFilter=ac.createBiquadFilter();
  master.gain.value=0;engine.gain.value=0;radio.gain.value=0;noiseGain.gain.value=0;sirGain.gain.value=0;
  const compressor=ac.createDynamicsCompressor();master.connect(compressor);compressor.connect(ac.destination);engine.connect(master);radio.connect(master);filter.type='lowpass';filter.connect(engine);
  const oscillators=['sawtooth','triangle','sine'].map((type,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=[.36,.55,.3][i];o.connect(g);g.connect(filter);o.start();return o});
  const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);let seed=123456;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=seed/2147483648-1}
  const noise=ac.createBufferSource();noise.buffer=buf;noise.loop=true;noiseFilter.type='bandpass';noiseFilter.Q.value=.7;noise.connect(noiseFilter);noiseFilter.connect(noiseGain);noiseGain.connect(master);noise.start();
  const sir=ac.createOscillator();sir.type='sine';sir.connect(sirGain);sirGain.connect(master);sir.start();
  let station=0,next=0,beat=0,gear=1,shiftUntil=0,priorSpeed=0,lastImpact=-10;
  const names=['RADIO OFF','NEON FM','NIGHT DRIVE','AFTER HOURS'];
  const patterns=[[0,7,12,7,3,7,10,7],[0,0,7,12,5,5,3,10],[0,3,7,10,12,10,7,3]];
  const roots=[[45,41,48,43],[40,40,43,38],[48,45,41,43]];
  function tone(at,midi,len,volume,type='sine'){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=440*2**((midi-69)/12);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+.015);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g);g.connect(radio);o.start(at);o.stop(at+len+.02)}
  function drum(at){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(110,at);o.frequency.exponentialRampToValueAtTime(38,at+.15);g.gain.setValueAtTime(.19,at);g.gain.exponentialRampToValueAtTime(.0001,at+.19);o.connect(g);g.connect(radio);o.start(at);o.stop(at+.21)}
  function impact(){const t=ac.currentTime;if(t-lastImpact<.24)return;lastImpact=t;const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=buf;f.type='lowpass';f.frequency.value=420;g.gain.setValueAtTime(.24,t);g.gain.exponentialRampToValueAtTime(.0001,t+.25);n.connect(f);f.connect(g);g.connect(master);n.start(t,0,.26)}
  function tick(s){
   const t=ac.currentTime,on=s.active&&!s.muted,driving=on&&!s.walking,abs=Math.abs(s.speed),ratio=Math.min(1,abs/Math.max(1,s.max));
   const ng=Math.min(5,1+Math.floor(ratio*4.8));if(ng!==gear){gear=ng;shiftUntil=t+.16}const rpm=32+(ratio*4.8%1)*65+gear*9;
   master.gain.setTargetAtTime(on?.55:0,t,.08);engine.gain.setTargetAtTime(driving?(.085+ratio*.085)*(t<shiftUntil?.48:1):0,t,.07);
   const shape=s.shape||0;oscillators.forEach((o,i)=>o.frequency.setTargetAtTime((rpm*(1+shape*.09))*[1,.5,2.01][i],t,.07));
   filter.frequency.setTargetAtTime(230+ratio*1200+(s.boost?700:0)+shape*100,t,.08);
   noiseFilter.frequency.setTargetAtTime(s.drift?1450:450+ratio*900,t,.1);
   noiseGain.gain.setTargetAtTime(on?((driving?ratio*.045:0)+(s.rain?.025:0)+(s.drift&&driving?.065:0)):0,t,.12);
   sir.frequency.setTargetAtTime(620+Math.sin(t*5)*210,t,.07);sirGain.gain.setTargetAtTime(driving&&s.heat>0?.018*Math.min(3,s.heat):0,t,.12);
   if(driving&&priorSpeed-abs>8)impact();priorSpeed=abs;
   radio.gain.setTargetAtTime(driving&&station?.38:0,t,.1);
   if(!driving||!station||ac.state!=='running'){next=t+.04;return}
   if(next<t)next=t+.04;const k=station-1,interval=[.26,.235,.34][k];
   while(next<t+.12){const i=beat%8,root=roots[k][Math.floor(beat/16)%4];if(beat%4===0)drum(next);if(beat%2===0)tone(next,root,.32,.11,'triangle');tone(next,root+12+patterns[k][i],interval*.82,.045,k===1?'triangle':'sine');if(beat%8===0)tone(next,root+19,interval*6,.035,'sine');beat++;next+=interval}
  }
  return {ac,master,tick,impact,cycle(){station=(station+1)%names.length;beat=0;next=ac.currentTime+.05;return names[station]},get station(){return station},get name(){return names[station]}};
 }
 G.NeonAudio={create};
})(globalThis);

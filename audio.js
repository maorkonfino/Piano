// צליל פסנתר לשני הדפים: דגימות פסנתר אמיתי (Salamander Grand Piano, CC BY 3.0) דרך Tone.js, נטענות בלחיצה הראשונה.
// אם הטעינה נכשלת, חוזרים לצליל מסונתז משופר.
(function(){
  const TONE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js';
  const SAMPLES = {A1:'A1.mp3',C2:'C2.mp3','D#2':'Ds2.mp3','F#2':'Fs2.mp3',A2:'A2.mp3',C3:'C3.mp3','D#3':'Ds3.mp3','F#3':'Fs3.mp3',A3:'A3.mp3',
    C4:'C4.mp3','D#4':'Ds4.mp3','F#4':'Fs4.mp3',A4:'A4.mp3',C5:'C5.mp3','D#5':'Ds5.mp3','F#5':'Fs5.mp3',A5:'A5.mp3',C6:'C6.mp3'};
  let sampler = null, loading = null;

  function loadPiano(){
    if(loading) return loading;
    loading = new Promise(resolve=>{
      const done = ok => resolve(ok);
      const timer = setTimeout(()=>done(false), 15000);
      const s = document.createElement('script');
      s.src = TONE_URL;
      s.onerror = ()=>{ clearTimeout(timer); done(false); };
      s.onload = ()=>{
        try{
          const reverb = new Tone.Reverb({decay:2.4, wet:0.2}).toDestination();
          sampler = new Tone.Sampler({
            urls: SAMPLES, baseUrl: 'https://tonejs.github.io/audio/salamander/', release: 1.4,
            onload: ()=>{ clearTimeout(timer); done(true); },
            onerror: ()=>{ clearTimeout(timer); done(false); }
          }).connect(reverb);
        }catch(e){ clearTimeout(timer); done(false); }
      };
      document.head.appendChild(s);
    });
    return loading;
  }

  // ---------- גיבוי: צליל מסונתז ----------
  let ctx = null, rev = null;
  function synthCtx(){
    if(ctx) return ctx;
    ctx = new (window.AudioContext||window.webkitAudioContext)();
    const len = ctx.sampleRate * 2.2, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for(let c=0;c<2;c++){ const d = buf.getChannelData(c); for(let i=0;i<len;i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/len, 3); }
    rev = ctx.createConvolver(); rev.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.18; rev.connect(wet); wet.connect(ctx.destination);
    return ctx;
  }
  function synthNote(midi, t0, dur, vel){
    const c = synthCtx(), f = 440*Math.pow(2,(midi-69)/12);
    const out = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f*8), t0); lp.frequency.exponentialRampToValueAtTime(Math.max(600, f*2), t0+dur*0.6);
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(0.3*vel, t0+0.008); out.gain.exponentialRampToValueAtTime(0.0008, t0+dur);
    [[1,1],[2,0.45],[3,0.22],[4,0.12],[5,0.06]].forEach(([h,a],i)=>{
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f*h*(1+0.0004*h*h); o.detune.value = (i%2?4:-4);
      g.gain.setValueAtTime(a, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur/(1+i*0.8));
      o.connect(g); g.connect(lp); o.start(t0); o.stop(t0+dur+0.1);
    });
    lp.connect(out); out.connect(c.destination); out.connect(rev);
  }

  // ---------- ממשק ----------
  const vel = (i, n, bass) => bass ? 0.85 : 0.55 + 0.25*(1 - i/Math.max(1,n-1));
  async function schedule(events){            // events: [{midi, at, dur, vel}] כש-at בשניות מעכשיו
    const ok = await loadPiano();
    if(ok){
      await Tone.start();
      const now = Tone.now() + 0.05;
      events.forEach(e=> sampler.triggerAttackRelease(Tone.Frequency(e.midi,'midi').toNote(), e.dur, now + e.at, e.vel));
    } else {
      const c = synthCtx(); if(c.state === 'suspended') await c.resume();
      const t = c.currentTime + 0.05;
      events.forEach(e=> synthNote(e.midi, t + e.at, Math.max(1.2, e.dur), e.vel));
    }
  }
  // ---------- פתיחת האודיו בתוך לחיצה (חובה בטלפונים) ----------
  let silentEl = null;
  function silentWav(){                       // קובץ שקט קצר, כדי שבאייפון הצליל לא יושתק במצב שקט
    const n = 800, buf = new ArrayBuffer(44 + n*2), v = new DataView(buf);
    const w = (o,s)=>{ for(let i=0;i<s.length;i++) v.setUint8(o+i, s.charCodeAt(i)); };
    w(0,'RIFF'); v.setUint32(4,36+n*2,true); w(8,'WAVE'); w(12,'fmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
    v.setUint32(24,8000,true); v.setUint32(28,16000,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n*2,true);
    return URL.createObjectURL(new Blob([buf], {type:'audio/wav'}));
  }
  function unlock(){
    try{ if(navigator.audioSession) navigator.audioSession.type = 'playback'; }catch(e){}
    try{
      if(!silentEl){ silentEl = new Audio(silentWav()); silentEl.loop = true; silentEl.setAttribute('playsinline',''); }
      const p = silentEl.play(); if(p && p.catch) p.catch(()=>{});
    }catch(e){}
    try{
      if(typeof Tone !== 'undefined'){
        Tone.start();
        const c = Tone.context.rawContext, b = c.createBuffer(1,1,22050), s = c.createBufferSource();
        s.buffer = b; s.connect(c.destination); s.start(0);
      }
      if(ctx && ctx.state === 'suspended') ctx.resume();
    }catch(e){}
  }
  // האם אפשר להתחיל לנגן בלי שהמשתמש לחץ? (תלוי בדפדפן)
  async function canAutoplay(){
    try{
      await loadPiano();
      if(typeof Tone === 'undefined') return false;
      await Promise.race([Tone.start(), new Promise(r=>setTimeout(r,500))]);
      return Tone.context.rawContext.state === 'running';
    }catch(e){ return false; }
  }
  window.PianoAudio = {
    preload(){ return loadPiano(); },   // טעינה מראש של הדגימות (בלי להשמיע כלום)
    unlock, canAutoplay,
    // אקורד אחד: midis מהנמוך לגבוה. arp=true מנגן תו אחרי תו
    chord(midis, opts){
      const arp = opts && opts.arp, n = midis.length;
      return schedule(midis.map((m,i)=>({midi:m, at: arp ? i*0.3 : i*0.012, dur: arp ? 1.8 : 2.2, vel: vel(i,n,false)})));
    },
    // רצף: [{notes:[midi...], bass:midi}] עם רווח בשניות בין אקורדים
    sequence(items, spacing){
      const ev = [];
      items.forEach((it,k)=>{
        const t = it.at !== undefined ? it.at : k*(spacing||1.3), d = it.dur !== undefined ? it.dur : (spacing||1.3)*1.4;
        if(it.bass !== undefined) ev.push({midi:it.bass, at:t, dur:d, vel:0.85});
        it.notes.forEach((m,i)=> ev.push({midi:m, at:t + 0.03 + i*0.012, dur:d, vel:vel(i,it.notes.length,false)}));
      });
      return schedule(ev);
    }
  };
  document.addEventListener('DOMContentLoaded', ()=>{
    // בטלפון התפריט נגלל: מוודאים שהלשונית הנוכחית נראית
    const showTab = ()=>{ try{ const on = document.querySelector('nav a.on'); if(on) on.scrollIntoView({inline:'center', block:'nearest'}); }catch(e){} };
    showTab(); window.addEventListener('load', showTab);
    const w = document.querySelector('.wrap'); if(!w) return;
    const d = document.createElement('div');
    d.style.cssText = 'margin-top:28px;font-size:11px;color:var(--mute);direction:ltr';
    d.textContent = 'Piano sound: Salamander Grand Piano by Alexander Holm (CC BY 3.0), played with Tone.js. Samples load on the first play.';
    w.appendChild(d);
  });
})();

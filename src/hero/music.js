// Home-page music. It plays only while the sound switch in the hero footer is ON and the visitor is on the portfolio home (hero).
// Sound starts OFF: nothing is downloaded or decoded until the visitor switches it on. Switching it off fades it out; it also fades
// out when they leave the home (Explore my work, a case study, the game) and fades back in if they return while sound is still on.
//
// It plays through the SAME Web Audio engine as the logo whoosh and the voice lines (window.najahSound.getCtx), which already works
// in every browser the visitor hears those in, instead of a separate <audio> element that some browsers/shields treat differently.
// Browsers refuse sound before a touch, so a visitor who left the switch ON last time gets the song on their first tap / key press.
const VOLUME = 1.7, FADE_IN = 1.6, FADE_OUT = 0.6;

export function initMusic() {
  const root = document.documentElement, S = window.najahSound || {};
  let want = false, blocked = false, buffer = null, loading = null, node = null, gen = 0;

  const onHome = () => !!S.on && !root.classList.contains('is-loading') && !root.classList.contains('is-work')
    && !root.classList.contains('is-case') && !root.classList.contains('is-game') && !document.hidden;

  const load = () => loading || (loading = (async () => {
    const ctx = S.getCtx();
    const res = await fetch(window.__MUSIC__ || 'assets/music/home.mp3');
    return ctx.decodeAudioData(await res.arrayBuffer());                 // promise form; also works for the data: URI of the single file
  })().then((b) => (buffer = b), (e) => { loading = null; console.warn('Home music could not load', e); return null; }));

  const start = async () => {
    const my = ++gen;
    if (node) return;
    let ctx = S.getCtx && S.getCtx();
    if (!ctx && S.ready) { try { await S.ready(); } catch (e) {} ctx = S.getCtx(); }
    if (!ctx) { blocked = true; return; }
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
    if (ctx.state !== 'running') { blocked = true; return; }
    blocked = false;
    const buf = buffer || await load();
    if (!buf || my !== gen || !want || node) return;                       // switched off / left the home while it was loading
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = ctx.createGain(), t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(VOLUME, t + FADE_IN);
    // the track is quiet (about -22 dB on average, so it needs lifting) but peaks near full scale: a gentle compressor keeps the lift from clipping
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.01; comp.release.value = 0.25;
    src.connect(g).connect(comp).connect(ctx.destination); src.start();
    node = { src, g };
  };
  const stop = () => {
    gen++;
    if (!node) return;
    const { src, g } = node, ctx = S.getCtx(), t = ctx.currentTime;
    node = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + FADE_OUT);
    try { src.stop(t + FADE_OUT + 0.05); } catch (e) {}
  };
  const sync = () => {
    const now = onHome();
    if (now === want && !(now && blocked && !node)) return;
    want = now;
    if (want) start(); else stop();
  };

  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', sync);
  addEventListener('najah-sound', sync);                 // fired by the sound switch
  // blocked (the browser had not allowed sound yet): any real interaction retries. Mouse counts on press, touch on release, keys on down/up.
  const kick = () => { if (onHome() && !node) { want = true; start(); } };
  ['pointerdown', 'pointerup', 'mousedown', 'click', 'touchend', 'keydown', 'keyup'].forEach((t) => addEventListener(t, kick, { passive: true, capture: true }));
  if (/debug/.test(location.hash)) window.__music = { get node() { return node; }, get blocked() { return blocked; }, get buffer() { return buffer; }, get ctx() { return S.getCtx(); } };
  sync();
}

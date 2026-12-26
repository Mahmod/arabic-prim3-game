// Web Audio API Sound Effects & Arabic Speech Synthesis Helper
const SoundFX = (() => {
  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(val) {
    enabled = !!val;
    if (!enabled && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  function isEnabled() {
    return enabled;
  }

  function tone(freq, duration, type = 'sine', gainVal = 0.14, delay = 0) {
    if (!enabled) return;
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    tone(520, 0.06, 'triangle', 0.08);
  }

  function playCorrect() {
    tone(523.25, 0.12, 'triangle', 0.16, 0);
    tone(659.25, 0.12, 'triangle', 0.16, 0.09);
    tone(783.99, 0.22, 'sine', 0.18, 0.18);
  }

  function playMatch() {
    tone(587.33, 0.1, 'sine', 0.14, 0);
    tone(880, 0.18, 'triangle', 0.16, 0.08);
  }

  function playWrong() {
    tone(260, 0.16, 'sawtooth', 0.08, 0);
    tone(210, 0.22, 'sawtooth', 0.08, 0.12);
  }

  function playStar() {
    tone(880, 0.12, 'sine', 0.15, 0);
    tone(1174.66, 0.22, 'triangle', 0.16, 0.1);
  }

  function playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      tone(n, idx === notes.length - 1 ? 0.45 : 0.14, 'triangle', 0.17, idx * 0.11);
    });
  }

  function speakArabic(text, onEnd) {
    if (!window.speechSynthesis) {
      if (onEnd) onEnd();
      return false;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ar-EG';
    utter.rate = 0.88;
    utter.pitch = 1.05;
    const voices = window.speechSynthesis.getVoices();
    const arVoice =
      voices.find(v => v.lang.toLowerCase().startsWith('ar-eg')) ||
      voices.find(v => v.lang.toLowerCase().startsWith('ar-sa')) ||
      voices.find(v => v.lang.toLowerCase().startsWith('ar'));
    if (arVoice) utter.voice = arVoice;
    utter.onend = () => { if (onEnd) onEnd(); };
    utter.onerror = () => { if (onEnd) onEnd(); };
    window.speechSynthesis.speak(utter);
    return true;
  }

  function stopSpeaking() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  return {
    setEnabled,
    isEnabled,
    playClick,
    playCorrect,
    playMatch,
    playWrong,
    playStar,
    playVictory,
    speakArabic,
    stopSpeaking
  };
})();

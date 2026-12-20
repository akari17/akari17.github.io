// 轻摆的电钢琴与鼓。按拍生成一次采样，跨小节的尾音绕回开头，循环时没有断点。
async function makeLoop(context) {
  const rate = 24000, beat = 60 / 76;
  const chords = [
    [41, 57, 60, 64, 67], [40, 55, 59, 62, 67],
    [38, 53, 57, 60, 64], [36, 52, 55, 59, 62],
  ];
  const buffer = context.createBuffer(1, Math.round(16 * beat * rate), rate);
  const samples = buffer.getChannelData(0);

  function mix(at, duration, voice) {
    const start = Math.round(at * beat * rate);
    for (let i = 0; i < duration * rate; i++) {
      const t = i / rate;
      samples[(start + i) % samples.length] += voice(t) * Math.min(1, (duration - t) * 30);
    }
  }

  // 轻微调频造出琴槌起音，随后过渡到柔和的基音。
  function key(at, midi, volume, length) {
    const omega = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12);
    mix(at, length, t => {
      const phase = omega * t;
      const env = Math.min(t * 70, 1) * Math.exp(-3.5 * t / length);
      return volume * env * Math.sin(phase + 0.45 * Math.exp(-6 * t) * Math.sin(2.003 * phase));
    });
  }

  for (const [bar, [bass, ...notes]] of chords.entries()) {
    // 每小节让出一次主线程，首次合成时也能及时响应操作。
    await new Promise(resolve => setTimeout(resolve, 0));
    const at = bar * 4;
    notes.forEach((note, i) => key(at + i * 0.016, note, 0.055, 3.3));
    key(at, bass, 0.12, 1.8);
    key(at + 2.56, bass + 7, 0.075, 1.1);
    key(at + 1.57, notes[1] + 12, 0.034, 1.65);
    key(at + 3.04, notes[0] + 12, 0.028, 1.28);

    for (const offset of [0, 2.56]) {
      mix(at + offset, 0.43, t =>
        0.14 * Math.exp(-12 * t) * Math.sin(320 * t + 9 * (1 - Math.exp(-39 * t))));
    }
    for (const offset of [1.03, 3.03]) {
      let noise = 0;
      mix(at + offset, 0.22, t => {
        noise = 0.76 * noise + 0.24 * (2 * Math.random() - 1);
        return 0.085 * noise * Math.exp(-21 * t);
      });
    }
    for (let i = 0; i < 4; i++) {
      mix(at + i + 0.57, 0.09, t => 0.018 * (Math.random() - 0.5) * Math.exp(-48 * t));
    }
  }
  return buffer;
}

export function bindSound(button) {
  const label = button.querySelector('[data-sound-label]');
  let current, loop;

  function render(on) {
    button.setAttribute('aria-pressed', String(on));
    label.textContent = on ? 'SOUND ON' : 'SOUND OFF';
  }

  function stop() {
    if (!current) return;
    const { context, gain } = current;
    current = null;
    render(false);
    if (context.state === 'closed') return;
    if (!gain || document.hidden) return void context.close();
    gain.gain.setTargetAtTime(0, context.currentTime, 0.015);
    setTimeout(() => context.close(), 100);
  }

  render(false);
  button.addEventListener('click', async () => {
    if (current) return stop();
    // 仅在用户手势中创建音频环境，等待解锁期间允许再次点击取消。
    let context;
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
      current = { context };
      await context.resume();
      if (current?.context !== context) return;
      loop ??= makeLoop(context);
      const buffer = await loop;
      if (current?.context !== context) return;
      const source = context.createBufferSource();
      const gain = current.gain = context.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(context.destination);
      source.start();
      gain.gain.setTargetAtTime(0.65, context.currentTime, 0.08);
      render(true);
    } catch {
      if (current?.context !== context) return;
      stop();
      loop = null;
      label.textContent = 'RETRY SOUND';
    }
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
}

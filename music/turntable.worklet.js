/** Reads the record at whatever speed the platter turns, backwards too. */
class Turntable extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { data: null, pos: 0, rate: 0, goal: 0, slew: 0.0001, held: false, target: 0, down: 0, gain: 0, n: 0 });
    this.port.onmessage = (e) => Object.assign(this, e.data);
  }
  process(_, [[out]]) {
    const d = this.data;
    for (let i = 0; i < out.length; i++) {
      if (this.held) this.rate = Math.max(-5, Math.min(5, (this.target - this.pos) * 0.0011));
      else this.rate += (this.goal - this.rate) * this.slew;
      if (!this.held && this.goal === 0 && Math.abs(this.rate) < 0.004) this.rate = 0;
      this.gain += ((this.down && this.rate ? 1 : 0) - this.gain) * 0.004;
      if (this.down) this.pos += this.rate;
      if (d && this.pos >= 0 && this.pos < d.length - 1) { const a = this.pos | 0; out[i] = (d[a] + (d[a + 1] - d[a]) * (this.pos - a)) * this.gain; }
    }
    if (++this.n % 6 === 0) this.port.postMessage([this.pos, this.rate]);
    return true;
  }
}
registerProcessor('turntable', Turntable);

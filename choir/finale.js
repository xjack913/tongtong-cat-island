import { end } from './score.js';

// The child's wait at the cake can be arbitrarily long. Background time never
// advances the countdown and never resets the cast to its entrance positions.
export class Finale {
  constructor(now) {
    this.start = now;
    this.origin = end;
    this.blown = false;
    this.offset = 0;
  }
  pause(now) {
    this.offset = now - this.start;
  }
  resume(now) {
    this.start = now - this.offset;
  }
  blow(now) {
    if (this.blown) return;
    this.origin += now - this.start;
    this.start = now;
    this.blown = true;
  }
  frame(now) {
    const elapsed = now - this.start;
    const after = this.blown ? elapsed : -1;
    const photo = after >= 4.5;
    const caption = !this.blown
      ? '許個願，點蛋糕吹蠟燭！'
      : photo
        ? ''
        : after < 1.5
          ? '一起看鏡頭！'
          : String(Math.ceil(4.5 - after));
    return { time: this.origin + elapsed, after, wish: !this.blown, photo, caption };
  }
}

// Snow festival decorations (PixelLab art in assets/xmas/) — drawn only while the festival is on (src/data/season.js).
// Styles: .xm-* in assets/ui/pixel.css. Mock: .claude/mock/xmas.html
import { XMAS, XMAS_DIR } from '../data/season';

export { XMAS };

// Blinking string lights along the bottom edge of a wooden bar (the bar needs position: relative).
export function XmasLights({ n = 30 }) {
  if (!XMAS) return null;
  return <div className="xm-lights" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i}/>)}</div>;
}

// One decoration image: holly · wreath · garland · stocking. flip = mirrored.
export function XmasImg({ name, flip, className = 'xm-deco', style }) {
  if (!XMAS) return null;
  return <img src={XMAS_DIR + name + '.png'} alt="" aria-hidden="true" draggable={false} className={className}
    style={{ ...(flip ? { transform: 'scaleX(-1)' } : null), ...style }}/>;
}

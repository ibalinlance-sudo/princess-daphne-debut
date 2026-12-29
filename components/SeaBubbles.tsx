// Soft, slightly blurred bubbles rising behind a section. CSS only; fixed values, so server and browser agree.
// [left %, size px, seconds, delay s, blur px, sideways drift px]
const BUBBLES = [
  [6, 46, 21, -3, 2, 26], [15, 16, 14, -9, 1, -18], [24, 74, 27, -17, 4, 34], [33, 22, 16, -5, 1, 20], [42, 12, 12, -2, 0.5, -14],
  [51, 54, 24, -12, 3, -30], [60, 18, 15, -7, 1, 16], [69, 88, 30, -22, 5, -36], [77, 26, 17, -14, 1.5, 22], [85, 14, 13, -4, 0.5, -16],
  [92, 60, 25, -19, 3, -28], [97, 20, 16, -10, 1, -20],
];

export default function SeaBubbles({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <div className={`sea-bubbles on-${tone}`} aria-hidden>
      {BUBBLES.map(([left, size, dur, delay, blur, drift], i) => (
        <i key={i} style={{ left: `${left}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s`, ["--drift" as string]: `${drift}px` }}>
          <b style={{ width: size, height: size, filter: `blur(${blur}px)` }} />
        </i>
      ))}
    </div>
  );
}

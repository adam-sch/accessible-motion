/**
 * A small, original Lottie animation for tests, stories and the fixture page:
 * an orange ball on a 200 × 200 canvas that rises from the bottom (frame 0)
 * to the top (frame 30) and falls back (frame 60), at 30 frames per second.
 */

const ease = { i: { x: [0.4], y: [1] }, o: { x: [0.6], y: [0] } };

/** Where the ball's center is at frame 0 and at frame 30, in canvas pixels. */
export const BALL = { size: 200, bottom: [100, 150], top: [100, 50] } as const;

export const SAMPLE_ANIMATION = {
  v: '5.7.0',
  fr: 30,
  ip: 0,
  op: 60,
  w: BALL.size,
  h: BALL.size,
  nm: 'Bouncing ball',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'Ball',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: {
          a: 1,
          k: [
            { t: 0, s: [...BALL.bottom, 0], ...ease },
            { t: 30, s: [...BALL.top, 0], ...ease },
            { t: 60, s: [...BALL.bottom, 0] },
          ],
        },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      ao: 0,
      shapes: [
        {
          ty: 'gr',
          nm: 'Circle',
          it: [
            { ty: 'el', nm: 'Ellipse', d: 1, p: { a: 0, k: [0, 0] }, s: { a: 0, k: [60, 60] } },
            {
              ty: 'fl',
              nm: 'Fill',
              c: { a: 0, k: [0.96, 0.45, 0.1, 1] },
              o: { a: 0, k: 100 },
              r: 1,
            },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
      bm: 0,
    },
  ],
};

/** A still of the animation's first and last frame, as an SVG data URL, for `poster`. */
export const SAMPLE_POSTER = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(BALL.size)} ${String(BALL.size)}"><circle cx="${String(BALL.bottom[0])}" cy="${String(BALL.bottom[1])}" r="30" fill="#f5731a"/></svg>`,
)}`;

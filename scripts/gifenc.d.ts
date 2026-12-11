// gifenc ships without types; these cover the parts scripts/record-gifs.ts uses.
declare module 'gifenc' {
  type Palette = number[][];
  interface Encoder {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      options?: {
        palette?: Palette;
        delay?: number;
        repeat?: number;
        transparent?: boolean;
        transparentIndex?: number;
        dispose?: number;
      },
    ): void;
    finish(): void;
    bytes(): Uint8Array;
  }
  // A CommonJS module: Node exposes it as a default export only.
  const gifenc: {
    GIFEncoder: () => Encoder;
    quantize: (rgba: Uint8Array | Uint8ClampedArray, maxColors: number) => Palette;
    applyPalette: (rgba: Uint8Array | Uint8ClampedArray, palette: Palette) => Uint8Array;
  };
  export default gifenc;
}

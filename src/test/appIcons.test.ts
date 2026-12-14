/**
 * Installable app icons: each PNG must be exactly one opaque tile of its declared size,
 * otherwise iOS paints transparent pixels black and home-screen icons look broken.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import appleTouchIcon from '../../public/apple-touch-icon.png?inline';
import icon192 from '../../public/icons/icon-192.png?inline';
import icon512 from '../../public/icons/icon-512.png?inline';
import iconMaskable from '../../public/icons/icon-maskable-512.png?inline';

/** Decodes an inlined 8-bit RGB/RGBA PNG data URL into its size and a pixel reader. */
async function decodePng(dataUrl: string) {
  const data = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
  const view = new DataView(data.buffer);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  const channels = data[25] === 6 ? 4 : 3;
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  for (let offset = 8; offset < data.length; ) {
    const length = view.getUint32(offset);
    if (String.fromCharCode(...data.subarray(offset + 4, offset + 8)) === 'IDAT') chunks.push(data.slice(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  const source = new ReadableStream<BufferSource>({ start(controller) { chunks.forEach((chunk) => controller.enqueue(chunk)); controller.close(); } });
  const stream = source.pipeThrough(new DecompressionStream('deflate'));
  const raw = new Uint8Array(await new Response(stream).arrayBuffer());
  const stride = width * channels;
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      const paeth = () => { const p = left + up - upLeft; const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft); return pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft; };
      const predictor = [0, left, up, (left + up) >> 1, paeth()][filter];
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }
  const pixel = (x: number, y: number) => Array.from(pixels.subarray(y * stride + x * channels, y * stride + x * channels + channels));
  return { width, height, channels, pixel };
}

const ICONS: Array<[string, string, number]> = [['apple-touch-icon.png', appleTouchIcon, 180], ['icons/icon-192.png', icon192, 192], ['icons/icon-512.png', icon512, 512], ['icons/icon-maskable-512.png', iconMaskable, 512]];

describe('installable app icons', () => {
  it.each(ICONS)('%s is a single opaque tile', async (_path, dataUrl, size) => {
    const icon = await decodePng(dataUrl);
    expect([icon.width, icon.height]).toEqual([size, size]);
    for (const [x, y] of [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1], [0, size / 2], [size - 1, size / 2]]) {
      if (icon.channels === 4) expect(icon.pixel(x, y)[3]).toBe(255);
    }
    // The logomark sits centered once: the middle row is symmetric (ring on both sides) and the bottom edge row is plain background.
    const bottom = icon.pixel(size / 2, size - 2).slice(0, 3);
    const top = icon.pixel(size / 2, 1).slice(0, 3);
    expect(bottom).toEqual(top);
  });
});

import { Buffer } from 'node:buffer';
import { matchImage } from '../src/domain/pmalign-practice.ts';

export function grayBitmap(pixels) {
  const { width, height } = matchImage;
  const stride = Math.ceil(width / 4) * 4;
  const offset = 14 + 40 + 256 * 4;
  const bytes = Buffer.alloc(offset + stride * height);
  bytes.write('BM');
  bytes.writeUInt32LE(bytes.length, 2);
  bytes.writeUInt32LE(offset, 10);
  bytes.writeUInt32LE(40, 14);
  bytes.writeInt32LE(width, 18);
  bytes.writeInt32LE(height, 22);
  bytes.writeUInt16LE(1, 26);
  bytes.writeUInt16LE(8, 28);
  bytes.writeUInt32LE(stride * height, 34);
  bytes.writeUInt32LE(256, 46);
  for (let gray = 0; gray < 256; gray++) bytes.fill(gray, 54 + gray * 4, 57 + gray * 4);
  for (let y = 0; y < height; y++) {
    const start = offset + (height - 1 - y) * stride;
    bytes.set(pixels.subarray(y * width, (y + 1) * width), start);
  }
  return bytes;
}

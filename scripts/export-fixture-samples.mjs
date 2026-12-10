import { Buffer } from 'node:buffer';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import { checkFixture, makeStationFrame, measureEdge, reportSamples } from '../src/domain/inspection-station.ts';
import { matchImage } from '../src/domain/pmalign-practice.ts';
import { makeGrayImage } from '../src/domain/practice-image.ts';

const directory = process.argv[2];
if (!directory) throw new Error('Pass the output directory for the SDK sample files.');

function grayBitmap(pixels) {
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

await mkdir(directory, { recursive: true });
const rows = [
  'File,RequestId,InputSpace,RoiSpace,FixtureValid,ResultValid,ResultRequestId,ProductX,ProductY,PixelX,PixelY,Status',
];
for (const [index, [sample, info]] of Object.entries(reportSamples).entries()) {
  const request = index + 1;
  const frame = makeStationFrame({ id: request, recipe: { kind: 'sample', sample } });
  const gray = makeGrayImage(frame.parts);
  await writeFile(join(directory, info.file), grayBitmap(gray));
  const fixture = checkFixture(frame, null, 'none');
  const edge = fixture.reason === null ? measureEdge(gray, fixture).edge : null;
  const coordinates = edge
    ? [edge.product.x, edge.product.y, edge.pixel.x, edge.pixel.y].map((v) => v.toFixed(2))
    : ['', '', '', ''];
  rows.push([
    info.file, request, frame.inputSpace, fixture.roiSpace, fixture.reason === null, Boolean(edge),
    edge ? request : -1, ...coordinates, edge ? 'ACCEPT' : fixture.reason ?? 'NO_EDGE',
  ].join(','));
}
await writeFile(join(directory, 'expected.csv'), rows.join('\r\n') + '\r\n');
await copyFile(new URL('../docs/fixture-caliper-sdk.md', import.meta.url), join(directory, 'quickbuild.md'));

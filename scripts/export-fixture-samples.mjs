import { grayBitmap } from './gray-bitmap.mjs';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import { checkFixture, makeStationFrame, measureEdge, reportSamples } from '../src/domain/inspection-station.ts';
import { makeGrayImage } from '../src/domain/practice-image.ts';

const directory = process.argv[2];
if (!directory) throw new Error('Pass the output directory for the SDK sample files.');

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

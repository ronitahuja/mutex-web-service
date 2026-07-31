import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, '..');
const sourceLogo = join(repositoryRoot, 'src', 'assets', 'logo.png');
const sourceAssetsDirectory = join(repositoryRoot, 'src', 'assets');
const publicDirectory = join(repositoryRoot, 'public');
const outputIcon = join(publicDirectory, 'favicon.ico');
const iconSizes = [16, 32, 48, 64, 128, 256];
const publicPngSizes = [16, 32, 180, 192, 512];
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function runSips(argumentsList) {
  const result = spawnSync('/usr/bin/sips', argumentsList, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || result.stdout.trim() || 'sips failed');
  }
}

function createIco(images) {
  const directorySize = 6 + (16 * images.length);
  const directory = Buffer.alloc(directorySize);

  directory.writeUInt16LE(0, 0);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(images.length, 4);

  let imageOffset = directorySize;
  images.forEach(({ size, data }, index) => {
    const entryOffset = 6 + (index * 16);
    directory.writeUInt8(size === 256 ? 0 : size, entryOffset);
    directory.writeUInt8(size === 256 ? 0 : size, entryOffset + 1);
    directory.writeUInt8(0, entryOffset + 2);
    directory.writeUInt8(0, entryOffset + 3);
    directory.writeUInt16LE(1, entryOffset + 4);
    directory.writeUInt16LE(32, entryOffset + 6);
    directory.writeUInt32LE(data.length, entryOffset + 8);
    directory.writeUInt32LE(imageOffset, entryOffset + 12);
    imageOffset += data.length;
  });

  return Buffer.concat([directory, ...images.map(({ data }) => data)]);
}

const sourceBytes = readFileSync(sourceLogo);
if (!sourceBytes.subarray(0, pngSignature.length).equals(pngSignature)) {
  throw new Error(`${sourceLogo} is not a PNG file`);
}

const temporaryDirectory = mkdtempSync(join(tmpdir(), 'mutex-favicon-'));

try {
  const whiteBackedJpeg = join(temporaryDirectory, 'logo-white.jpg');
  runSips(['-s', 'format', 'jpeg', '-s', 'formatOptions', 'best', sourceLogo, '--out', whiteBackedJpeg]);

  const generatedPngs = new Map();
  const requestedSizes = [...new Set([...iconSizes, ...publicPngSizes])];

  requestedSizes.forEach((size) => {
    const outputPng = join(temporaryDirectory, `favicon-${size}.png`);
    runSips(['-s', 'format', 'png', '-z', String(size), String(size), whiteBackedJpeg, '--out', outputPng]);
    generatedPngs.set(size, readFileSync(outputPng));
  });

  const images = iconSizes.map((size) => ({ size, data: generatedPngs.get(size) }));

  mkdirSync(publicDirectory, { recursive: true });
  mkdirSync(sourceAssetsDirectory, { recursive: true });
  writeFileSync(outputIcon, createIco(images));

  writeFileSync(join(publicDirectory, 'mutex-favicon-16x16.png'), generatedPngs.get(16));
  writeFileSync(join(publicDirectory, 'mutex-favicon-32x32.png'), generatedPngs.get(32));
  writeFileSync(join(sourceAssetsDirectory, 'mutex-favicon-32x32.png'), generatedPngs.get(32));
  writeFileSync(join(publicDirectory, 'apple-touch-icon.png'), generatedPngs.get(180));
  writeFileSync(join(publicDirectory, 'icon-192x192.png'), generatedPngs.get(192));
  writeFileSync(join(publicDirectory, 'icon-512x512.png'), generatedPngs.get(512));

  process.stdout.write(`Generated ${outputIcon} from ${sourceLogo}\n`);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}

/**
 * Icon Generation Script
 *
 * This script generates PNG icons from favicon.ico for PWA compatibility.
 *
 * Prerequisites:
 *   npm install -D sharp decode-ico
 *
 * Usage:
 *   node scripts/generate-icons.mjs
 */

import { readFile } from 'fs/promises';
import { existsSync } from 'fs';

async function main() {
  let sharp, decodeIco;
  try {
    sharp = (await import('sharp')).default;
    decodeIco = (await import('decode-ico')).default;
  } catch (e) {
    console.log('Dependencies not installed. Run: npm install -D sharp decode-ico');
    process.exit(1);
  }

  const icoPath = 'public/favicon.ico';

  if (!existsSync(icoPath)) {
    console.error('Error: public/favicon.ico not found');
    process.exit(1);
  }

  // Read and decode the ICO file
  const icoBuffer = await readFile(icoPath);
  const images = decodeIco(icoBuffer);

  // Find the largest image in the ICO (usually 256x256)
  const largest = images.reduce((a, b) => (a.width > b.width ? a : b));
  console.log(`Using ${largest.width}x${largest.height} image from favicon.ico (type: ${largest.type})`);

  // Convert to PNG buffer - handle both raw BMP data and embedded PNG
  let sourceBuffer;
  if (largest.type === 'png') {
    // Already PNG data, use directly
    sourceBuffer = Buffer.from(largest.data);
  } else {
    // Raw BMP data, needs conversion
    sourceBuffer = await sharp(Buffer.from(largest.data), {
      raw: {
        width: largest.width,
        height: largest.height,
        channels: 4,
      },
    })
      .png()
      .toBuffer();
  }

  const sizes = [
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
    { name: 'apple-touch-icon.png', size: 180 },
  ];

  for (const { name, size } of sizes) {
    await sharp(sourceBuffer).resize(size, size).png().toFile(`public/${name}`);
    console.log(`Generated public/${name} (${size}x${size})`);
  }

  console.log('Done! All icons generated.');
}

main().catch(console.error);

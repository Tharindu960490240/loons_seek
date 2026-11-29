/**
 * Draws each email icon as a crisp PNG (3x resolution, transparent background).
 * Email clients don't support SVG, so we ship PNGs and embed them in each email (CID),
 * which means they show even when the reader has "load images" turned off in Gmail.
 *
 *   npm run email:icons   →   src/emails/icons/*.png
 */
import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { join } from 'path';
import { ICONS } from './icon-paths';

const OUT = join(__dirname, 'icons');
const SIZE = 96; // drawn at 96px, shown at 32px (tile) or 18px (inline) → sharp on retina screens

async function main() {
  mkdirSync(OUT, { recursive: true });
  for (const [name, icon] of Object.entries(ICONS)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${SIZE}" height="${SIZE}">${icon.paths
      .map((d) => `<path fill="${icon.color}" d="${d}"/>`)
      .join('')}</svg>`;
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(join(OUT, `${name}.png`));
    console.log(`  ${name}.png  (${icon.mui})`);
  }
}
main();

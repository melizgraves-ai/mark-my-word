// Generate PNG icons from the SVG source for PWA + iOS apple-touch-icon
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const iconDir = path.join(__dirname, '..', 'www', 'icons');
const src = fs.readFileSync(path.join(iconDir, 'icon.svg'));
const maskableSrc = fs.readFileSync(path.join(iconDir, 'icon-maskable.svg'));

const targets = [
  { src, size: 192,  name: 'icon-192.png' },
  { src, size: 512,  name: 'icon-512.png' },
  { src, size: 180,  name: 'apple-touch-icon.png' },
  { src: maskableSrc, size: 512, name: 'icon-maskable-512.png' }
];

(async () => {
  for (const t of targets) {
    await sharp(t.src).resize(t.size, t.size).png().toFile(path.join(iconDir, t.name));
    console.log('wrote', t.name);
  }
})();

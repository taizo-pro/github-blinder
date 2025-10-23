const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function createIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // 背景（濃いグレー - GitHub dark theme風）
  ctx.fillStyle = '#24292e';
  ctx.fillRect(0, 0, size, size);

  // スケール計算
  const centerX = size / 2;
  const centerY = size / 2;
  const scale = size / 128;

  // 目の形（楕円）
  ctx.strokeStyle = '#58a6ff'; // GitHub blue
  ctx.fillStyle = '#0d1117'; // dark background
  ctx.lineWidth = Math.max(2, 3 * scale);

  // 外側の楕円（目）
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, size * 0.35, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 斜めの線（目隠し・非表示効果）
  ctx.strokeStyle = '#f85149'; // GitHub red
  ctx.lineWidth = Math.max(3, 4 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.15, size * 0.15);
  ctx.lineTo(size * 0.85, size * 0.85);
  ctx.stroke();

  return canvas;
}

function generateIcons() {
  const sizes = [16, 48, 128];
  const iconsDir = path.join(__dirname, '../extension/icons');

  // アイコンディレクトリが存在しない場合は作成
  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }

  sizes.forEach(size => {
    const canvas = createIcon(size);
    const buffer = canvas.toBuffer('image/png');
    const filePath = path.join(iconsDir, `icon${size}.png`);
    fs.writeFileSync(filePath, buffer);
    console.log(`✓ Generated: icon${size}.png`);
  });

  console.log('\nAll icons generated successfully! 🎉');
}

// 実行
generateIcons();

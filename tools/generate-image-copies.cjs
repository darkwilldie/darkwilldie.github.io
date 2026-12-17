'use strict';

// Run manually with: node tools/generate-image-copies.cjs
// Requires ffmpeg with libwebp. Originals are never modified.
if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const { spawnSync } = require('child_process');
  const root = path.resolve(__dirname, '..');
  const inputDir = path.join(root, 'source', 'img', 'gitee');
  const outputDir = path.join(root, 'source', 'img', 'optimized');
  fs.mkdirSync(outputDir, { recursive: true });
  for (const file of fs.readdirSync(inputDir, { withFileTypes: true })) {
    if (!file.isFile() || !/^\d+\.(png|jpe?g)$/i.test(file.name)) continue;
    const input = path.join(inputDir, file.name);
    const size = fs.statSync(input).size;
    const avatar = file.name === '202409151058647.jpg';
    if (!avatar && size <= 250000) continue;
    const output = path.join(outputDir, (avatar ? 'avatar' : path.parse(file.name).name) + '.webp');
    const temporary = output + '.tmp.webp';
    const scale = avatar
      ? 'scale=256:256:force_original_aspect_ratio=decrease'
      : 'scale=1600:1600:force_original_aspect_ratio=decrease:force_divisible_by=2';
    const result = spawnSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-vf', scale,
      '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', '-compression_level', '6', temporary
    ], { stdio: 'inherit' });
    if (result.error || result.status !== 0) {
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
      throw result.error || new Error('ffmpeg failed for ' + file.name);
    }
    if (avatar || fs.statSync(temporary).size < size) {
      fs.copyFileSync(temporary, output);
    }
    fs.unlinkSync(temporary);
  }
}

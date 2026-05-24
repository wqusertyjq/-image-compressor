const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

function mapQuality(quality, format) {
  switch (format) {
    case 'png':
      return { compressionLevel: Math.round((100 - quality) / 11) };
    case 'avif':
      return { quality: Math.round(quality * 0.63) };
    case 'jpeg':
    case 'webp':
    default:
      return { quality };
  }
}

function generateOutputPath(inputPath, options) {
  const ext = path.extname(inputPath);
  const baseName = path.basename(inputPath, ext);
  const formatExt = options.format || ext.slice(1);
  const suffix = options.suffix || '_compressed';
  const outputDir = options.outputDir || path.dirname(inputPath);

  let outputPath = path.join(outputDir, `${baseName}${suffix}.${formatExt}`);

  if (options.conflictStrategy === 'rename') {
    let counter = 1;
    while (fs.existsSync(outputPath)) {
      outputPath = path.join(outputDir, `${baseName}${suffix}_${counter}.${formatExt}`);
      counter++;
    }
  } else if (options.conflictStrategy === 'skip') {
    if (fs.existsSync(outputPath)) {
      return null;
    }
  }

  return outputPath;
}

async function processImage(inputPath, options) {
  const outputPath = generateOutputPath(inputPath, options);

  if (outputPath === null) {
    return { skipped: true, reason: 'File already exists (skip strategy)' };
  }

  const originalStat = fs.statSync(inputPath);
  const originalSize = originalStat.size;

  let pipeline = sharp(inputPath);

  if (options.width || options.height) {
    pipeline = pipeline.resize({
      width: options.width || undefined,
      height: options.height || undefined,
      fit: options.fit || 'inside',
      withoutEnlargement: true
    });
  }

  const formatOpts = mapQuality(options.quality, options.format);
  pipeline = pipeline.toFormat(options.format, formatOpts);

  const result = await pipeline.toFile(outputPath);
  const compressedSize = result.size;

  return {
    originalSize,
    compressedSize,
    outputPath,
    saved: originalSize - compressedSize,
    savedPercent: originalSize > 0 ? ((originalSize - compressedSize) / originalSize * 100) : 0
  };
}

module.exports = { processImage };

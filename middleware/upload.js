const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
exports.upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 12, parts: 14 }, fileFilter(req, file, cb) {
  cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype));
} }).single('image');
exports.saveImage = async file => {
  if (!file) return null;
  const filename = `${crypto.randomUUID()}.webp`;
  const folder = path.join(__dirname, '../public/uploads');
  await fs.mkdir(folder, { recursive: true });
  try {
    const image = sharp(file.buffer, { limitInputPixels: 25000000 });
    const metadata = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(metadata.format)) throw new Error('Unsupported image format');
    await image.rotate().resize(1200, 1000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(folder, filename));
  } catch { const error = new Error('Choose a valid JPEG, PNG or WebP image (up to 5 MB and 25 megapixels).'); error.status = 400; throw error; }
  return `/uploads/${filename}`;
};
exports.removeImage = async image => {
  if (/^\/uploads\/[a-f0-9-]+\.webp$/.test(image || '')) await fs.unlink(path.join(__dirname, '../public', image)).catch(() => {});
};

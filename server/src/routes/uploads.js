import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config, integrations } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/validate.js';
import { uploadToSupabaseStorage } from '../db/supabase.js';

const router = Router();
fs.mkdirSync(config.uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  },
});

router.post(
  '/',
  requireAuth,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const fileName = `${crypto.randomUUID()}${ext}`;

    if (integrations.supabase) {
      try {
        const publicUrl = await uploadToSupabaseStorage(req.file.buffer, fileName, req.file.mimetype);
        return res.status(201).json({ url: publicUrl, storage: 'supabase' });
      } catch (err) {
        console.warn('[upload] Supabase storage fallback to local disk:', err.message);
      }
    }

    const outPath = path.join(config.uploadsDir, fileName);
    fs.writeFileSync(outPath, req.file.buffer);
    res.status(201).json({ url: `/uploads/${fileName}`, storage: 'local' });
  })
);

export default router;

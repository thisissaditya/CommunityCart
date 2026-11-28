import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env first (works whether launched from repo root or server/), then root .env as fallback
const serverEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');

const envConfig = {};
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath, processEnv: envConfig });
} else if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath, processEnv: envConfig });
}

// Only populate process.env for variables that were not already set in the environment
for (const [key, value] of Object.entries(envConfig)) {
  if (process.env[key] === undefined) {
    process.env[key] = value;
  }
}

export const getJwtSecret = () =>
  process.env.JWT_SECRET || 'community_cart_dev_jwt_secret_key_2026';

export const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(
    CLOUDINARY_CLOUD_NAME &&
      CLOUDINARY_API_KEY &&
      CLOUDINARY_API_SECRET &&
      !CLOUDINARY_CLOUD_NAME.startsWith('your_') &&
      !CLOUDINARY_API_KEY.startsWith('your_')
  );
};

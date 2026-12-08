import dotenv from 'dotenv';
dotenv.config();
export const PORT = process.env.PORT || 4000;
export const DATABASE_URL = process.env.DATABASE_URL!;
export const JWT_SECRET = process.env.JWT_SECRET!;
export const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS || '10', 10);
export const JWT_TOKEN_EXPIRES_IN = process.env.JWT_TOKEN_EXPIRES_IN || '30d';

export const RP_NAME = process.env.RP_NAME || 'ROBOKOP Test';
export const RP_ID = process.env.RP_ID || 'localhost';
export const RP_ORIGIN = process.env.RP_ORIGIN || 'https://localhost:3000';

export const AZURE_LLM_ENDPOINT = process.env.AZURE_LLM_ENDPOINT!;
export const AZURE_LLM_API_KEY = process.env.AZURE_LLM_API_KEY!;
export const AZURE_LLM_DEPLOYMENT = process.env.AZURE_LLM_DEPLOYMENT!;

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value || '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const ROBOKOP_SCHEMA_URL =
  process.env.ROBOKOP_SCHEMA_URL || 'https://robokop-automat.apps.renci.org/robokopkg/schema';
export const ROBOKOP_SCHEMA_CACHE_TTL_MS = positiveInteger(
  process.env.ROBOKOP_SCHEMA_CACHE_TTL_MS,
  6 * 60 * 60 * 1000,
);
export const ROBOKOP_SCHEMA_TIMEOUT_MS = positiveInteger(
  process.env.ROBOKOP_SCHEMA_TIMEOUT_MS,
  15 * 1000,
);
export const ROBOKOP_SCHEMA_CACHE_FILE =
  process.env.ROBOKOP_SCHEMA_CACHE_FILE || '.cache/robokop-schema.json';
export const BIOLINK_MODEL_URL = process.env.BIOLINK || '';

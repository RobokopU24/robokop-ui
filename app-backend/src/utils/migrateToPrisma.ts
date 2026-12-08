import sqlite3 from 'sqlite3';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const SQLITE_DB_PATH = process.env.EXPLORE_DB!;
const TABLE_NAME = 'drug_disease_pairs';
const BATCH_SIZE = 5000;

interface CountResult {
  count: number;
}

interface DrugDiseasePairRow {
  drug_name: string;
  drug_id: string;
  disease_name: string;
  disease_id: string;
  score: number;
  known: number;
}

async function migrateData() {
  const sqliteDb = new sqlite3.Database(SQLITE_DB_PATH);

  try {
    console.log('Starting migration');

    const totalRows: number = await new Promise((resolve, reject) => {
      sqliteDb.get(`SELECT COUNT(*) as count FROM ${TABLE_NAME}`, (err, row: CountResult) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });

    console.log(`Total rows to migrate: ${totalRows}`);

    let offset = 0;
    let migratedCount = 0;

    while (offset < totalRows) {
      const rows: DrugDiseasePairRow[] = await new Promise((resolve, reject) => {
        sqliteDb.all(
          `SELECT drug_name, drug_id, disease_name, disease_id, score, known FROM ${TABLE_NAME} LIMIT ? OFFSET ?`,
          [BATCH_SIZE, offset],
          (err, rows) => {
            if (err) reject(err);
            else resolve(rows as DrugDiseasePairRow[]);
          },
        );
      });

      if (rows.length === 0) break;

      await prisma.drugDiseasePair.createMany({
        data: rows.map((row) => ({
          drugName: row.drug_name,
          drugId: row.drug_id,
          diseaseName: row.disease_name,
          diseaseId: row.disease_id,
          score: row.score,
          known: row.known === 1,
        })),
        skipDuplicates: true,
      });

      migratedCount += rows.length;
      offset += BATCH_SIZE;

      console.log(
        `Progress: ${migratedCount}/${totalRows} rows migrated (${((migratedCount / totalRows) * 100).toFixed(2)}%)`,
      );
    }

    console.log('Migration completed successfully!');
    console.log(`Total rows migrated: ${migratedCount}`);
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    sqliteDb.close();
    await prisma.$disconnect();
  }
}

migrateData()
  .then(() => {
    console.log('Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  });

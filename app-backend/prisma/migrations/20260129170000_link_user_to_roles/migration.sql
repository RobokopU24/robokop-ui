-- Create Premium and Admin roles (User role with ID 1 already exists)
INSERT INTO "Roles" ("roleName", "description") VALUES ('Premium', 'Premium user with access to advanced features');
INSERT INTO "Roles" ("roleName", "description") VALUES ('Admin', 'Administrator with full access to all features');

-- Add roleId column with default value (preserving data)
ALTER TABLE "User" ADD COLUMN "roleId" INTEGER NOT NULL DEFAULT 1;

-- Map existing enum values to role IDs
-- User=1 (existing), Premium=2, Admin=3
UPDATE "User" SET "roleId" = 1 WHERE "role" = 'user';
UPDATE "User" SET "roleId" = (SELECT id FROM "Roles" WHERE "roleName" = 'Premium') WHERE "role" = 'premium';
UPDATE "User" SET "roleId" = (SELECT id FROM "Roles" WHERE "roleName" = 'Admin') WHERE "role" = 'admin';

-- Add foreign key constraint
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Drop the old role column
ALTER TABLE "User" DROP COLUMN "role";

-- Drop the old enum type
DROP TYPE "UserRole";

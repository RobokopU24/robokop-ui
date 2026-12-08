-- Insert the missing basic User role and fix the column default so new
-- registrations are no longer assigned Premium by accident.

DO $$
DECLARE
  user_role_id INTEGER;
BEGIN
  INSERT INTO "Roles" ("roleName", "description", "isActive")
  VALUES ('User', 'Standard registered user', true)
  ON CONFLICT ("roleName") DO NOTHING;

  SELECT id INTO user_role_id FROM "Roles" WHERE "roleName" = 'User';

  EXECUTE 'ALTER TABLE "User" ALTER COLUMN "roleId" SET DEFAULT ' || user_role_id;
END $$;

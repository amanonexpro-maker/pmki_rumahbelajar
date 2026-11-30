-- Forward-fix: align finance permission codes with PERMISSION_LABELS & finance-policy.ts
DELETE FROM "permissions"
WHERE "code" IN (
  'finance.create',
  'finance.verify',
  'finance.void',
  'finance.manage_accounts',
  'finance.close_period',
  'finance.share'
);

INSERT INTO "permissions" ("id", "code", "name", "module")
VALUES
  (gen_random_uuid(), 'finance.read', 'Lihat keuangan', 'finance'),
  (gen_random_uuid(), 'finance.account.manage', 'Kelola kas & rekening', 'finance'),
  (gen_random_uuid(), 'finance.transaction.create', 'Catat transaksi keuangan', 'finance'),
  (gen_random_uuid(), 'finance.transaction.verify', 'Verifikasi transaksi keuangan', 'finance'),
  (gen_random_uuid(), 'finance.transaction.void', 'Batalkan transaksi keuangan', 'finance'),
  (gen_random_uuid(), 'finance.period.close', 'Tutup periode keuangan', 'finance'),
  (gen_random_uuid(), 'finance.share.manage', 'Kelola tautan berbagi keuangan', 'finance')
ON CONFLICT ("code") DO NOTHING;

-- Full finance permissions for PLATFORM_ADMIN, ORG_ADMIN, UNIT_COORDINATOR
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" IN ('PLATFORM_ADMIN', 'ORG_ADMIN', 'UNIT_COORDINATOR')
  AND p."module" = 'finance'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

-- Reviewer: read & verify (supports SoD verification)
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" = 'REVIEWER'
  AND p."code" IN ('finance.read', 'finance.transaction.verify')
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

-- Approver & Auditor: read-only finance access
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" IN ('APPROVER', 'AUDITOR')
  AND p."code" = 'finance.read'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

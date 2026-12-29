CREATE SCHEMA IF NOT EXISTS "public";

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'WebsitePaymentStatus'
          AND n.nspname = current_schema()
    ) THEN
        CREATE TYPE "WebsitePaymentStatus" AS ENUM ('pending', 'approved', 'processing', 'completed', 'failed', 'rejected', 'refunded');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "WebsitePayment" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "username" VARCHAR(128) NOT NULL,
    "planId" VARCHAR(32) NOT NULL,
    "amount" INTEGER NOT NULL,
    "transferContent" VARCHAR(64) NOT NULL,
    "ownerSessionHash" CHAR(64) NOT NULL,
    "status" "WebsitePaymentStatus" NOT NULL DEFAULT 'pending',
    "botOrderCode" VARCHAR(128),
    "dnsUrl" TEXT,
    "approvedBy" VARCHAR(128),
    "approvedAt" TIMESTAMP(3),
    "botError" TEXT,
    "note" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "archivedBy" VARCHAR(128),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WebsitePayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "WebhookEvent" (
    "id" VARCHAR(128) NOT NULL,
    "source" VARCHAR(64) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "WebsitePaymentEvent" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "action" VARCHAR(32) NOT NULL,
    "fromStatus" "WebsitePaymentStatus",
    "toStatus" "WebsitePaymentStatus",
    "note" TEXT,
    "actor" VARCHAR(32) NOT NULL DEFAULT 'system',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WebsitePaymentEvent_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "WebsitePayment"
ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "archivedBy" VARCHAR(128);

DROP INDEX IF EXISTS "WebsitePayment_transferContent_key";
CREATE UNIQUE INDEX IF NOT EXISTS "WebsitePayment_code_key" ON "WebsitePayment"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "WebsitePayment_botOrderCode_key" ON "WebsitePayment"("botOrderCode");
CREATE INDEX IF NOT EXISTS "WebsitePayment_status_createdAt_idx" ON "WebsitePayment"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "WebsitePayment_username_idx" ON "WebsitePayment"("username");
CREATE INDEX IF NOT EXISTS "WebsitePayment_ownerSessionHash_createdAt_idx" ON "WebsitePayment"("ownerSessionHash", "createdAt");
CREATE INDEX IF NOT EXISTS "WebsitePayment_archivedAt_status_createdAt_idx" ON "WebsitePayment"("archivedAt", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "WebsitePaymentEvent_paymentId_createdAt_idx" ON "WebsitePaymentEvent"("paymentId", "createdAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'WebsitePaymentEvent_paymentId_fkey'
          AND conrelid = '"WebsitePaymentEvent"'::regclass
    ) THEN
        ALTER TABLE "WebsitePaymentEvent"
        ADD CONSTRAINT "WebsitePaymentEvent_paymentId_fkey"
        FOREIGN KEY ("paymentId") REFERENCES "WebsitePayment"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END
$$;

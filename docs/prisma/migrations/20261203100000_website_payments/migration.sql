-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "WebsitePaymentStatus" AS ENUM ('pending', 'approved', 'processing', 'completed', 'failed', 'rejected', 'refunded');

-- CreateTable
CREATE TABLE "WebsitePayment" (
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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsitePayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEvent" (
    "id" VARCHAR(128) NOT NULL,
    "source" VARCHAR(64) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebsitePayment_code_key" ON "WebsitePayment"("code");

-- CreateIndex
CREATE UNIQUE INDEX "WebsitePayment_transferContent_key" ON "WebsitePayment"("transferContent");

-- CreateIndex
CREATE UNIQUE INDEX "WebsitePayment_botOrderCode_key" ON "WebsitePayment"("botOrderCode");

-- CreateIndex
CREATE INDEX "WebsitePayment_status_createdAt_idx" ON "WebsitePayment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "WebsitePayment_username_idx" ON "WebsitePayment"("username");

-- CreateIndex
CREATE INDEX "WebsitePayment_ownerSessionHash_createdAt_idx" ON "WebsitePayment"("ownerSessionHash", "createdAt");

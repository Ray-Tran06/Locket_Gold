ALTER TABLE "WebsitePayment"
ADD COLUMN "archivedAt" TIMESTAMP(3),
ADD COLUMN "archivedBy" VARCHAR(128);

CREATE INDEX "WebsitePayment_archivedAt_status_createdAt_idx"
ON "WebsitePayment"("archivedAt", "status", "createdAt");

CREATE TABLE "WebsitePaymentEvent" (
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

CREATE INDEX "WebsitePaymentEvent_paymentId_createdAt_idx"
ON "WebsitePaymentEvent"("paymentId", "createdAt");

ALTER TABLE "WebsitePaymentEvent"
ADD CONSTRAINT "WebsitePaymentEvent_paymentId_fkey"
FOREIGN KEY ("paymentId") REFERENCES "WebsitePayment"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

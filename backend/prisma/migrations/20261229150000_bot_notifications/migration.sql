-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE 'ADMIN_NEW_ORDER';
ALTER TYPE "notification_type" ADD VALUE 'ADMIN_ORDER_CANCELLED';
ALTER TYPE "notification_type" ADD VALUE 'ADMIN_SUPPORT_MESSAGE';

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "telegram_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "telegram_sent_at" TIMESTAMPTZ(3);

-- Eski bildirishnomalar botdan qayta yuborilmasin
UPDATE "notifications" SET "telegram_sent_at" = CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "notifications_telegram_sent_at_created_at_idx" ON "notifications"("telegram_sent_at", "created_at");

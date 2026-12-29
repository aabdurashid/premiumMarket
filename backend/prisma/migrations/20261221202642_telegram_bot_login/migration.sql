-- CreateEnum
CREATE TYPE "login_request_status" AS ENUM ('PENDING', 'CONFIRMED', 'CONSUMED', 'REJECTED');

-- CreateTable
CREATE TABLE "login_requests" (
    "id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "poll_secret_hash" CHAR(64) NOT NULL,
    "status" "login_request_status" NOT NULL DEFAULT 'PENDING',
    "user_id" UUID,
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(512),
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "login_requests_token_hash_key" ON "login_requests"("token_hash");

-- CreateIndex
CREATE INDEX "login_requests_expires_at_idx" ON "login_requests"("expires_at");

-- AddForeignKey
ALTER TABLE "login_requests" ADD CONSTRAINT "login_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

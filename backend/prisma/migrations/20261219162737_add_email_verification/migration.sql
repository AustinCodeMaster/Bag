-- AlterTable
ALTER TABLE `user` ADD COLUMN `verificationAttempts` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `verificationCodeHash` VARCHAR(191) NULL,
    ADD COLUMN `verificationExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `verificationSentAt` DATETIME(3) NULL;

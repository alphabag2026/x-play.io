ALTER TABLE `otc_orders` MODIFY COLUMN `status` enum('pending','partial','filled','cancelled') NOT NULL DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `otc_orders` ADD `filledAmount` decimal(18,8) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE `otc_orders` ADD `remainingAmount` decimal(18,8);
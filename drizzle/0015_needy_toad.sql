ALTER TABLE `admin_rewards` ADD `autoTransferStatus` enum('none','sent','failed','points_added') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `admin_rewards` ADD `autoTxHash` varchar(100);--> statement-breakpoint
ALTER TABLE `admin_rewards` ADD `transferError` text;
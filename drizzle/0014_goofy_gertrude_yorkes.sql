CREATE TABLE `signal_favorites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletAddress` varchar(100) NOT NULL,
	`pair` varchar(30) NOT NULL,
	`type` enum('BUY','SELL') NOT NULL,
	`price` varchar(50) NOT NULL,
	`confidence` int NOT NULL,
	`note` varchar(300),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `signal_favorites_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `bot_users` ADD `xusdPoints` decimal(18,8) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE `reward_distributions` ADD `rewardCurrency` varchar(20) DEFAULT 'USDT' NOT NULL;--> statement-breakpoint
ALTER TABLE `reward_distributions` ADD `autoTransferStatus` enum('none','sent','failed','points_added') DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `reward_distributions` ADD `autoTxHash` varchar(100);--> statement-breakpoint
ALTER TABLE `reward_distributions` ADD `transferError` text;
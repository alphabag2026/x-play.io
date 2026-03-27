CREATE TABLE `level_limits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`level` int NOT NULL,
	`maxInvestment` decimal(18,8) NOT NULL,
	`maxSubscriptions` int NOT NULL,
	`description` varchar(200),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `level_limits_id` PRIMARY KEY(`id`),
	CONSTRAINT `level_limits_level_unique` UNIQUE(`level`)
);
--> statement-breakpoint
ALTER TABLE `bot_users` ADD `autoRenew` boolean DEFAULT false NOT NULL;
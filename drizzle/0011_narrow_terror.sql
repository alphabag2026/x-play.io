CREATE TABLE `mining_machines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userWallet` varchar(100) NOT NULL,
	`machineType` enum('solo','combo') NOT NULL,
	`xusdAmount` decimal(18,8) NOT NULL,
	`usdtAmount` decimal(18,8) NOT NULL DEFAULT '0',
	`dailyRate` decimal(5,4) NOT NULL,
	`totalXpMined` decimal(18,8) NOT NULL DEFAULT '0',
	`status` enum('active','inactive') NOT NULL DEFAULT 'active',
	`purchasedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `mining_machines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `otc_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` varchar(50) NOT NULL,
	`userWallet` varchar(100) NOT NULL,
	`side` enum('buy','sell') NOT NULL,
	`xpAmount` decimal(18,8) NOT NULL,
	`pricePerXp` decimal(18,8) NOT NULL,
	`totalUsdt` decimal(18,8) NOT NULL,
	`feeRate` decimal(5,4) NOT NULL,
	`feeAmount` decimal(18,8) NOT NULL,
	`status` enum('pending','filled','cancelled') NOT NULL DEFAULT 'pending',
	`filledAt` timestamp,
	`cancelledAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `otc_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `otc_orders_orderId_unique` UNIQUE(`orderId`)
);
--> statement-breakpoint
CREATE TABLE `xp_mining_rewards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userWallet` varchar(100) NOT NULL,
	`machineId` int NOT NULL,
	`xpAmount` decimal(18,8) NOT NULL,
	`xpPriceAtTime` decimal(18,8) DEFAULT '1',
	`rewardDate` varchar(10) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `xp_mining_rewards_id` PRIMARY KEY(`id`)
);

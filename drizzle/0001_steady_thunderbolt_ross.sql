CREATE TABLE `admin_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`sessionToken` varchar(256) NOT NULL,
	`ipAddress` varchar(50),
	`userAgent` text,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `admin_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_sessions_sessionToken_unique` UNIQUE(`sessionToken`)
);
--> statement-breakpoint
CREATE TABLE `arbitrage_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` varchar(50) NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`amount` decimal(18,8) NOT NULL,
	`profit` decimal(18,8) DEFAULT '0',
	`status` enum('pending','running','completed','failed') NOT NULL DEFAULT 'pending',
	`arbitrageAddress` varchar(100),
	`txHash` varchar(100),
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `arbitrage_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `arbitrage_orders_orderId_unique` UNIQUE(`orderId`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`adminId` int,
	`adminName` varchar(100),
	`action` varchar(100) NOT NULL,
	`targetType` varchar(50),
	`targetId` varchar(50),
	`description` text,
	`ipAddress` varchar(50),
	`userAgent` text,
	`oldValue` json,
	`newValue` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bot_products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`nameKo` varchar(100),
	`nameEn` varchar(100),
	`nameZh` varchar(100),
	`type` enum('sprint','velocity','custom') NOT NULL DEFAULT 'sprint',
	`minAmount` decimal(18,8) NOT NULL,
	`maxAmount` decimal(18,8) NOT NULL,
	`dailyRoi` decimal(8,4) NOT NULL,
	`cycleDays` int NOT NULL,
	`totalRoi` decimal(8,4) NOT NULL,
	`description` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bot_products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bot_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`uid` varchar(20) NOT NULL,
	`walletAddress` varchar(100) NOT NULL,
	`referrerUid` varchar(20),
	`inviteCode` varchar(20) NOT NULL,
	`level` int NOT NULL DEFAULT 0,
	`tag` varchar(50),
	`isReturned` boolean NOT NULL DEFAULT false,
	`pendingAmount` decimal(18,8) NOT NULL DEFAULT '0',
	`threshold` decimal(18,8) NOT NULL DEFAULT '5',
	`receiveAddress` varchar(100),
	`country` varchar(100),
	`region` varchar(100),
	`city` varchar(100),
	`isPausedReward` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`isOnlyUp` boolean NOT NULL DEFAULT false,
	`canViewTeam` boolean NOT NULL DEFAULT false,
	`userType` enum('normal','internal') NOT NULL DEFAULT 'normal',
	`lastLoginAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bot_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `bot_users_uid_unique` UNIQUE(`uid`),
	CONSTRAINT `bot_users_walletAddress_unique` UNIQUE(`walletAddress`),
	CONSTRAINT `bot_users_inviteCode_unique` UNIQUE(`inviteCode`)
);
--> statement-breakpoint
CREATE TABLE `contract_addresses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`address` varchar(100) NOT NULL,
	`label` varchar(100),
	`type` enum('exchange','arbitrage','reward','other') NOT NULL DEFAULT 'exchange',
	`network` varchar(50) NOT NULL DEFAULT 'polygon',
	`balance` decimal(18,8) DEFAULT '0',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contract_addresses_id` PRIMARY KEY(`id`),
	CONSTRAINT `contract_addresses_address_unique` UNIQUE(`address`)
);
--> statement-breakpoint
CREATE TABLE `daily_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reportDate` varchar(10) NOT NULL,
	`totalUsers` int DEFAULT 0,
	`newUsers` int DEFAULT 0,
	`activeUsers` int DEFAULT 0,
	`totalOrders` int DEFAULT 0,
	`newOrders` int DEFAULT 0,
	`totalAmount` decimal(18,8) DEFAULT '0',
	`totalRewards` decimal(18,8) DEFAULT '0',
	`platformOrders` int DEFAULT 0,
	`platformAmount` decimal(18,8) DEFAULT '0',
	`extraData` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_reports_id` PRIMARY KEY(`id`),
	CONSTRAINT `daily_reports_reportDate_unique` UNIQUE(`reportDate`)
);
--> statement-breakpoint
CREATE TABLE `exchange_configs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`fromCurrency` varchar(20) NOT NULL,
	`toCurrency` varchar(20) NOT NULL,
	`rate` decimal(18,8) NOT NULL,
	`minAmount` decimal(18,8) DEFAULT '0',
	`maxAmount` decimal(18,8),
	`fee` decimal(8,4) DEFAULT '0',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_configs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` varchar(50) NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`botProductId` int,
	`amount` decimal(18,8) NOT NULL,
	`currency` varchar(20) NOT NULL DEFAULT 'USDT',
	`status` enum('pending','active','completed','cancelled','redeemed') NOT NULL DEFAULT 'pending',
	`dailyRoi` decimal(8,4),
	`totalEarned` decimal(18,8) DEFAULT '0',
	`contractAddress` varchar(100),
	`txHash` varchar(100),
	`startedAt` timestamp,
	`expiresAt` timestamp,
	`redeemedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `exchange_orders_orderId_unique` UNIQUE(`orderId`)
);
--> statement-breakpoint
CREATE TABLE `redemption_reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` varchar(50) NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`requestAmount` decimal(18,8) NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reviewedBy` int,
	`reviewNote` text,
	`requestedAt` timestamp NOT NULL DEFAULT (now()),
	`reviewedAt` timestamp,
	CONSTRAINT `redemption_reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reward_distributions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`orderId` varchar(50),
	`amount` decimal(18,8) NOT NULL,
	`type` enum('daily','referral','bonus','manual') NOT NULL DEFAULT 'daily',
	`status` enum('pending','distributed','paused') NOT NULL DEFAULT 'pending',
	`distributedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reward_distributions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `system_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text,
	`description` text,
	`category` varchar(50) NOT NULL DEFAULT 'general',
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `system_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `system_settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','admin','sub_admin') NOT NULL DEFAULT 'user';
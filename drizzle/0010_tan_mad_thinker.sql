CREATE TABLE `notification_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`telegramEnabled` boolean NOT NULL DEFAULT true,
	`inAppEnabled` boolean NOT NULL DEFAULT true,
	`emailEnabled` boolean NOT NULL DEFAULT false,
	`notifyEarnings` boolean NOT NULL DEFAULT true,
	`notifyExpiry` boolean NOT NULL DEFAULT true,
	`notifyPayment` boolean NOT NULL DEFAULT true,
	`notifyLevelUp` boolean NOT NULL DEFAULT true,
	`notifySystem` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notification_preferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_preferences_userUid_unique` UNIQUE(`userUid`)
);

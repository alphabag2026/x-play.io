CREATE TABLE `admin_rewards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`rewardType` enum('xusd','usdt','xp_mining') NOT NULL,
	`amount` decimal(18,8) NOT NULL,
	`status` enum('pending','paid') NOT NULL DEFAULT 'pending',
	`note` varchar(500),
	`paidAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `admin_rewards_id` PRIMARY KEY(`id`)
);

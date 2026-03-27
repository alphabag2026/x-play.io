CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`type` enum('expiry_warning','reward','system','payment') NOT NULL DEFAULT 'system',
	`title` varchar(200) NOT NULL,
	`message` text NOT NULL,
	`isRead` boolean NOT NULL DEFAULT false,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);

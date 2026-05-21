CREATE TABLE `referral_change_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requesterUid` varchar(20) NOT NULL,
	`currentReferrerUid` varchar(20),
	`newInviteCode` varchar(20) NOT NULL,
	`newReferrerUid` varchar(20),
	`reason` varchar(500),
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`adminNote` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `referral_change_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `bot_users` ADD `inviteLinkClicks` int DEFAULT 0 NOT NULL;
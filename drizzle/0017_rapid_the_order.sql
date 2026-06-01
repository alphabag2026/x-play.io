CREATE TABLE `kyc_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletAddress` varchar(100) NOT NULL,
	`fullName` varchar(100) NOT NULL,
	`phoneNumber` varchar(30) NOT NULL,
	`kakaoId` varchar(100),
	`telegramId` varchar(100),
	`passportUrl` text,
	`passportBonusGranted` boolean NOT NULL DEFAULT false,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reviewedBy` int,
	`reviewNote` text,
	`submittedAt` timestamp NOT NULL DEFAULT (now()),
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `kyc_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `kyc_profiles_walletAddress_unique` UNIQUE(`walletAddress`)
);
--> statement-breakpoint
CREATE TABLE `spin_tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletAddress` varchar(100) NOT NULL,
	`source` enum('referral_join','kyc_complete','kyc_passport','admin_grant','spin_bonus') NOT NULL,
	`sourceRef` varchar(100),
	`isUsed` boolean NOT NULL DEFAULT false,
	`reward` varchar(100),
	`rewardType` enum('xusd','usdt','mining_machine','spin_bonus','none'),
	`rewardAmount` decimal(18,8),
	`usedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `spin_tickets_id` PRIMARY KEY(`id`)
);

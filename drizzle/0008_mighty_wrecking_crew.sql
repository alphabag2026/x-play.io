CREATE TABLE `refund_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userUid` varchar(20) NOT NULL,
	`orderId` varchar(50) NOT NULL,
	`amount` decimal(18,8) NOT NULL,
	`walletAddress` varchar(100) NOT NULL,
	`reason` text,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reviewedBy` int,
	`reviewNote` text,
	`txHash` varchar(100),
	`requestedAt` timestamp NOT NULL DEFAULT (now()),
	`reviewedAt` timestamp,
	CONSTRAINT `refund_requests_id` PRIMARY KEY(`id`)
);

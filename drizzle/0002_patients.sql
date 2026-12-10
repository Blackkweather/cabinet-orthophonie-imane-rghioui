CREATE TABLE IF NOT EXISTS `patients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`firstName` varchar(80) NOT NULL,
	`lastName` varchar(80) NOT NULL,
	`birthYear` int,
	`guardianName` varchar(120),
	`phone` varchar(20),
	`email` varchar(320),
	`objective` varchar(200),
	`notes` text,
	`patient_status` enum('active','pending','archived') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patients_id` PRIMARY KEY(`id`)
);

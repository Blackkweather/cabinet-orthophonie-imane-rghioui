ALTER TABLE `bookings` MODIFY COLUMN `serviceId` varchar(32) NOT NULL;
--> statement-breakpoint
ALTER TABLE `bookings` MODIFY COLUMN `status` enum('confirmed','cancelled','done','no_show') NOT NULL DEFAULT 'confirmed';
--> statement-breakpoint
ALTER TABLE `bookings` ADD `adminNote` text;
--> statement-breakpoint
ALTER TABLE `bookings` ADD `patientId` int;
--> statement-breakpoint
ALTER TABLE `bookings` ADD `source` enum('online','admin') NOT NULL DEFAULT 'online';
--> statement-breakpoint
ALTER TABLE `bookings` ADD `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP;
--> statement-breakpoint
CREATE INDEX `bookings_date_idx` ON `bookings` (`date`);
--> statement-breakpoint
ALTER TABLE `patients` ADD `address` varchar(200);
--> statement-breakpoint
ALTER TABLE `patients` ADD `school` varchar(120);
--> statement-breakpoint
ALTER TABLE `patients` ADD `referredBy` varchar(160);
--> statement-breakpoint
ALTER TABLE `patients` ADD `diagnosis` varchar(200);
--> statement-breakpoint
CREATE TABLE `session_notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`patientId` int NOT NULL,
	`date` varchar(10) NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `session_notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `session_notes_patient_idx` ON `session_notes` (`patientId`);
--> statement-breakpoint
CREATE TABLE `closures` (
	`id` int AUTO_INCREMENT NOT NULL,
	`startDate` varchar(10) NOT NULL,
	`endDate` varchar(10) NOT NULL,
	`startTime` varchar(5),
	`endTime` varchar(5),
	`reason` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `closures_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `app_settings` (
	`key` varchar(64) NOT NULL,
	`value` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `app_settings_key` PRIMARY KEY(`key`)
);

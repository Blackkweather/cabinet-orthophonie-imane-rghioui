CREATE TABLE IF NOT EXISTS `bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ref` varchar(16) NOT NULL,
	`serviceId` varchar(16) NOT NULL,
	`date` varchar(10) NOT NULL,
	`time` varchar(5) NOT NULL,
	`durationMin` int NOT NULL,
	`fullName` varchar(120) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`email` varchar(320),
	`patientName` varchar(120),
	`note` text,
	`status` enum('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `bookings_ref_unique` UNIQUE(`ref`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `booking_cells` (
	`date` varchar(10) NOT NULL,
	`time` varchar(5) NOT NULL,
	`bookingId` int NOT NULL,
	CONSTRAINT `booking_cells_date_time_pk` PRIMARY KEY(`date`,`time`)
);

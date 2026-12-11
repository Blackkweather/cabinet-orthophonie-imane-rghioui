CREATE TYPE "public"."booking_source" AS ENUM('online', 'admin');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('confirmed', 'cancelled', 'done', 'no_show');--> statement-breakpoint
CREATE TYPE "public"."patient_status" AS ENUM('active', 'pending', 'archived');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TABLE "app_settings" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "booking_cells" (
	"date" varchar(10) NOT NULL,
	"time" varchar(5) NOT NULL,
	"bookingId" integer NOT NULL,
	CONSTRAINT "booking_cells_date_time_pk" PRIMARY KEY("date","time")
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"ref" varchar(16) NOT NULL,
	"serviceId" varchar(32) NOT NULL,
	"date" varchar(10) NOT NULL,
	"time" varchar(5) NOT NULL,
	"durationMin" integer NOT NULL,
	"fullName" varchar(120) NOT NULL,
	"phone" varchar(20) NOT NULL,
	"email" varchar(320),
	"patientName" varchar(120),
	"note" text,
	"adminNote" text,
	"patientId" integer,
	"status" "booking_status" DEFAULT 'confirmed' NOT NULL,
	"source" "booking_source" DEFAULT 'online' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_ref_unique" UNIQUE("ref")
);
--> statement-breakpoint
CREATE TABLE "closures" (
	"id" serial PRIMARY KEY NOT NULL,
	"startDate" varchar(10) NOT NULL,
	"endDate" varchar(10) NOT NULL,
	"startTime" varchar(5),
	"endTime" varchar(5),
	"reason" varchar(160),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" serial PRIMARY KEY NOT NULL,
	"firstName" varchar(80) NOT NULL,
	"lastName" varchar(80) NOT NULL,
	"birthYear" integer,
	"guardianName" varchar(120),
	"phone" varchar(20),
	"email" varchar(320),
	"address" varchar(200),
	"school" varchar(120),
	"referredBy" varchar(160),
	"diagnosis" varchar(200),
	"objective" varchar(200),
	"notes" text,
	"status" "patient_status" DEFAULT 'active' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"patientId" integer NOT NULL,
	"date" varchar(10) NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" "role" DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
CREATE INDEX "bookings_date_idx" ON "bookings" USING btree ("date");--> statement-breakpoint
CREATE INDEX "session_notes_patient_idx" ON "session_notes" USING btree ("patientId");
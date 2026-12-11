CREATE TABLE "media" (
	"id" serial PRIMARY KEY NOT NULL,
	"mime" varchar(32) NOT NULL,
	"data" "bytea" NOT NULL,
	"bytes" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

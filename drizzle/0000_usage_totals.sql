CREATE TABLE `usage_totals` (
	`id` integer PRIMARY KEY NOT NULL,
	`visitors` integer DEFAULT 0 NOT NULL,
	`addresses` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "singleton" CHECK("usage_totals"."id" = 1)
);

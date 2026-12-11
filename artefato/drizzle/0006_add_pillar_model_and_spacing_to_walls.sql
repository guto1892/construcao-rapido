ALTER TABLE `walls` ADD COLUMN `pilar_model` text DEFAULT '19x39' NOT NULL;
--> statement-breakpoint
ALTER TABLE `walls` ADD COLUMN `pilar_spacing_m` real;

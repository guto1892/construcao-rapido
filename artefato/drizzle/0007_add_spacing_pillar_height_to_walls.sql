ALTER TABLE `walls` ADD COLUMN `pilar_spacing_altura_modo` text DEFAULT 'parede' NOT NULL;
--> statement-breakpoint
ALTER TABLE `walls` ADD COLUMN `pilar_spacing_altura_valor` real;

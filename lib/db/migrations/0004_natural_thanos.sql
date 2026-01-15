ALTER TABLE `images` ADD `sort_order` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `library_images` ADD `sort_order` integer DEFAULT 0 NOT NULL;
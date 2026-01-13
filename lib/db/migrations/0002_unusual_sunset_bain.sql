CREATE TABLE `library_images` (
	`id` text PRIMARY KEY NOT NULL,
	`library_id` text NOT NULL,
	`filename` text NOT NULL,
	`content_hash` text NOT NULL,
	`original_path` text NOT NULL,
	`thumbnail_path` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`file_size` integer NOT NULL,
	`mime_type` text NOT NULL,
	`default_caption` text,
	`default_crop_data` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`library_id`) REFERENCES `photo_libraries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `photo_libraries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `images` ADD `source_library_id` text;--> statement-breakpoint
ALTER TABLE `images` ADD `source_library_image_id` text;--> statement-breakpoint
ALTER TABLE `images` ADD `content_hash` text;
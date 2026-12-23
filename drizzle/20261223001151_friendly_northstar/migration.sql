CREATE TABLE `cycle_items` (
	`id` text PRIMARY KEY,
	`cycle_id` text NOT NULL,
	`product_id` text NOT NULL,
	`product_name` text NOT NULL,
	`functional_category` text NOT NULL,
	`priority` text NOT NULL,
	`net_quantity` real NOT NULL,
	`unit_price` real NOT NULL,
	`total_cost` real NOT NULL,
	`cost_benefit_score` real NOT NULL,
	`status` text NOT NULL,
	CONSTRAINT `fk_cycle_items_cycle_id_shopping_cycles_id_fk` FOREIGN KEY (`cycle_id`) REFERENCES `shopping_cycles`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `shopping_cycles` (
	`id` text PRIMARY KEY,
	`cycle_start_date` integer NOT NULL,
	`budget_cap` real NOT NULL,
	`horizon_days` integer NOT NULL,
	`price_buffer_percent` real NOT NULL,
	`savings_percent` real NOT NULL,
	`debt_percent` real NOT NULL,
	`deficit_strategy` text NOT NULL,
	`final_status` text NOT NULL,
	`total_allocated` real NOT NULL,
	`surplus` real NOT NULL,
	`savings_amount` real NOT NULL,
	`debt_amount` real NOT NULL,
	`vital_coverage_percent` real NOT NULL,
	`vital_pressure_percent` real NOT NULL,
	`cart_quality_score` real NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inventory_items` (
	`product_id` text PRIMARY KEY,
	`current_quantity` real NOT NULL,
	`expiration_date` integer,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_inventory_items_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`functional_category` text NOT NULL,
	`unit_of_measure` text NOT NULL,
	`unit_price` real NOT NULL,
	`yield_days` real NOT NULL,
	`impact_level` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);

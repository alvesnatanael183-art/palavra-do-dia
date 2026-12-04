CREATE TABLE `personal_notes` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `storageId` varchar(255) NOT NULL,
  `note` text NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `personal_notes_id` PRIMARY KEY(`id`),
  CONSTRAINT `personal_notes_user_storage_unique` UNIQUE(`userId`,`storageId`)
);

CREATE TABLE `user_history` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `kind` enum('reading','search') NOT NULL,
  `contentId` varchar(255) NOT NULL,
  `query` varchar(255),
  `viewedAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `user_history_id` PRIMARY KEY(`id`)
);

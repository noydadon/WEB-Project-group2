-- =========================================================
-- schema.sql
-- Creates the PawHome database and its three tables.
-- Running it again deletes the old tables and starts clean.
-- =========================================================

CREATE DATABASE IF NOT EXISTS pawhome
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE pawhome;

-- the order matters: tables with foreign keys are dropped first
DROP TABLE IF EXISTS adoption_requests;
DROP TABLE IF EXISTS dogs;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------
-- users: adopters and publishers share one table.
-- user_type tells them apart. The home details are filled
-- only for adopters, publisher_kind only for publishers.
-- ---------------------------------------------------------
CREATE TABLE users (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_type       ENUM('adopter', 'publisher') NOT NULL,
    full_name       VARCHAR(40)  NOT NULL,
    email           VARCHAR(60)  NOT NULL UNIQUE,
    phone           CHAR(10)     NOT NULL,
    city            VARCHAR(30)  NOT NULL,
    password_hash   CHAR(60)     NOT NULL,              -- bcrypt hash, never the password itself
    publisher_kind  ENUM('org', 'private') NULL,
    home_type       ENUM('apartment', 'house') NULL,
    has_kids        BOOLEAN NULL,
    has_dogs        BOOLEAN NULL,
    hours_away      ENUM('upTo4', '4to8', 'over8') NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- dogs: every listing belongs to one publisher.
-- status: available -> inProcess (a request was approved)
--         -> closed (adopted) or back to available.
-- ---------------------------------------------------------
CREATE TABLE dogs (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    publisher_id    INT UNSIGNED NOT NULL,
    name            VARCHAR(20)  NOT NULL,
    image_path      VARCHAR(255) NOT NULL,
    age             TINYINT UNSIGNED NOT NULL,           -- years, 0 = puppy under one year
    gender          ENUM('male', 'female') NOT NULL,
    size            ENUM('small', 'medium', 'large') NOT NULL,
    breed           VARCHAR(30)  NULL,
    city            VARCHAR(30)  NOT NULL,
    energy          ENUM('low', 'medium', 'high') NOT NULL,
    good_with_kids  BOOLEAN NOT NULL,
    good_with_dogs  BOOLEAN NOT NULL,
    needs_yard      BOOLEAN NOT NULL,
    description     VARCHAR(1000) NOT NULL,
    status          ENUM('available', 'inProcess', 'closed') NOT NULL DEFAULT 'available',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dogs_publisher FOREIGN KEY (publisher_id)
        REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_dogs_search (status, city, size)
);

-- ---------------------------------------------------------
-- adoption_requests: a request of one adopter for one dog.
-- When a listing is deleted the request stays, so the adopter
-- still sees it: dog_id becomes NULL and dog_name keeps the name.
-- ---------------------------------------------------------
CREATE TABLE adoption_requests (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    dog_id          INT UNSIGNED NULL,
    dog_name        VARCHAR(20)  NOT NULL,
    adopter_id      INT UNSIGNED NOT NULL,
    message         VARCHAR(500) NOT NULL,
    contact_time    ENUM('morning', 'afternoon', 'evening') NOT NULL,
    status          ENUM('pending', 'approved', 'adopted', 'notCompleted',
                         'declined', 'cancelled', 'dogRemoved') NOT NULL DEFAULT 'pending',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_requests_dog FOREIGN KEY (dog_id)
        REFERENCES dogs (id) ON DELETE SET NULL,
    CONSTRAINT fk_requests_adopter FOREIGN KEY (adopter_id)
        REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_requests_dog (dog_id, status),
    INDEX idx_requests_adopter (adopter_id)
);

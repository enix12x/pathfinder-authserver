CREATE DATABASE IF NOT EXISTS pathfinder;
USE pathfinder;

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    passwordHash VARCHAR(255) NOT NULL,
    isAdmin BOOLEAN DEFAULT FALSE,
    isVerified BOOLEAN DEFAULT FALSE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS links (
    id INT PRIMARY KEY AUTO_INCREMENT,
    parentId INT NULL,
    title VARCHAR(255) NOT NULL,
    url VARCHAR(500) NULL,
    submenu BOOLEAN DEFAULT FALSE,
    description TEXT NULL,
    password VARCHAR(255) NULL,
    disclaimer TEXT NULL,
    visibility ENUM('all', 'specific') DEFAULT 'all',
    createdByUserId INT NOT NULL,
    FOREIGN KEY (parentId) REFERENCES links(id) ON DELETE CASCADE,
    FOREIGN KEY (createdByUserId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS link_visibility (
    userId INT NOT NULL,
    linkId INT NOT NULL,
    PRIMARY KEY (userId, linkId),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (linkId) REFERENCES links(id) ON DELETE CASCADE
);


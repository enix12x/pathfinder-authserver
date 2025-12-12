import mysql from 'mysql2/promise';
import { loadConfig } from '../config';

function getPoolForInit(): mysql.Pool {
  const config = loadConfig();
  return mysql.createPool({
    host: config.database.host,
    user: config.database.user,
    password: config.database.password,
    database: config.database.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true
  });
}

export async function initializeDatabase(): Promise<void> {
  const config = loadConfig();
  
  // First, create a connection without specifying database to create it if needed
  const adminPool = mysql.createPool({
    host: config.database.host,
    user: config.database.user,
    password: config.database.password,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  
  try {
    // Create database if it doesn't exist
    await adminPool.execute(`CREATE DATABASE IF NOT EXISTS ${config.database.database}`);
    await adminPool.end();
  } catch (error: any) {
    console.error('Error creating database:', error.message);
    await adminPool.end();
    throw error;
  }
  
  const pool = getPoolForInit();
  
  try {
    // Check if users table exists
    const [tables] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = ? 
      AND table_name = 'users'
    `, [config.database.database]);
    
    const tableExists = (tables as any[])[0].count > 0;
    
    if (!tableExists) {
      console.log('Database tables not found. Creating tables...');
      
      // Create users table
      await pool.execute(`
        CREATE TABLE IF NOT EXISTS users (
          id INT PRIMARY KEY AUTO_INCREMENT,
          email VARCHAR(255) UNIQUE NOT NULL,
          passwordHash VARCHAR(255) NOT NULL,
          isAdmin BOOLEAN DEFAULT FALSE,
          isVerified BOOLEAN DEFAULT FALSE,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      // Create links table
      await pool.execute(`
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
        )
      `);
      
      // Create link_visibility table
      await pool.execute(`
        CREATE TABLE IF NOT EXISTS link_visibility (
          userId INT NOT NULL,
          linkId INT NOT NULL,
          PRIMARY KEY (userId, linkId),
          FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (linkId) REFERENCES links(id) ON DELETE CASCADE
        )
      `);
      
      console.log('Database tables created successfully.');
    } else {
      console.log('Database tables already exist.');
    }
  } catch (error: any) {
    // If foreign key constraints fail, try creating tables in order without foreign keys first
    if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.message?.includes('foreign key')) {
      console.log('Creating tables without foreign key constraints first...');
      
      // Drop and recreate links table without foreign keys first
      try {
        await pool.execute('DROP TABLE IF EXISTS link_visibility');
        await pool.execute('DROP TABLE IF EXISTS links');
      } catch (e) {
        // Ignore errors
      }
      
      // Create users table
      await pool.execute(`
        CREATE TABLE IF NOT EXISTS users (
          id INT PRIMARY KEY AUTO_INCREMENT,
          email VARCHAR(255) UNIQUE NOT NULL,
          passwordHash VARCHAR(255) NOT NULL,
          isAdmin BOOLEAN DEFAULT FALSE,
          isVerified BOOLEAN DEFAULT FALSE,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      // Create links table
      await pool.execute(`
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
          createdByUserId INT NOT NULL
        )
      `);
      
      // Add foreign keys after tables are created
      try {
        await pool.execute(`
          ALTER TABLE links 
          ADD CONSTRAINT fk_links_parent 
          FOREIGN KEY (parentId) REFERENCES links(id) ON DELETE CASCADE
        `);
      } catch (e) {
        // Foreign key might already exist
      }
      
      try {
        await pool.execute(`
          ALTER TABLE links 
          ADD CONSTRAINT fk_links_creator 
          FOREIGN KEY (createdByUserId) REFERENCES users(id) ON DELETE CASCADE
        `);
      } catch (e) {
        // Foreign key might already exist
      }
      
      // Create link_visibility table
      await pool.execute(`
        CREATE TABLE IF NOT EXISTS link_visibility (
          userId INT NOT NULL,
          linkId INT NOT NULL,
          PRIMARY KEY (userId, linkId)
        )
      `);
      
      // Add foreign keys
      try {
        await pool.execute(`
          ALTER TABLE link_visibility 
          ADD CONSTRAINT fk_visibility_user 
          FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
        `);
      } catch (e) {
        // Foreign key might already exist
      }
      
      try {
        await pool.execute(`
          ALTER TABLE link_visibility 
          ADD CONSTRAINT fk_visibility_link 
          FOREIGN KEY (linkId) REFERENCES links(id) ON DELETE CASCADE
        `);
      } catch (e) {
        // Foreign key might already exist
      }
      
      console.log('Database tables created successfully.');
    } else {
      console.error('Error initializing database:', error.message);
      throw error;
    }
  } finally {
    // Close the temporary initialization pool
    await pool.end();
  }
}


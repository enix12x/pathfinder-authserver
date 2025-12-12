import { getPool } from '../database';

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  isAdmin: boolean;
  isVerified: boolean;
  createdAt: Date;
}

export class UserModel {
  static async create(email: string, passwordHash: string): Promise<User> {
    const pool = getPool();
    
    // Check if this is the first user
    const [users] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const count = (users as any[])[0].count;
    const isAdmin = count === 0; // First user is admin
    const isVerified = isAdmin; // First user (admin) is automatically verified
    
    const [result] = await pool.execute(
      'INSERT INTO users (email, passwordHash, isAdmin, isVerified) VALUES (?, ?, ?, ?)',
      [email, passwordHash, isAdmin, isVerified]
    );
    
    const insertId = (result as any).insertId;
    const user = await this.findById(insertId);
    if (!user) {
      throw new Error('Failed to create user');
    }
    return user;
  }

  static async findById(id: number): Promise<User | null> {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
    const users = rows as User[];
    return users.length > 0 ? users[0] : null;
  }

  static async findByEmail(email: string): Promise<User | null> {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    const users = rows as User[];
    return users.length > 0 ? users[0] : null;
  }

  static async updatePassword(id: number, passwordHash: string): Promise<void> {
    const pool = getPool();
    await pool.execute('UPDATE users SET passwordHash = ? WHERE id = ?', [passwordHash, id]);
  }

  static async updateAdminStatus(id: number, isAdmin: boolean): Promise<void> {
    const pool = getPool();
    await pool.execute('UPDATE users SET isAdmin = ? WHERE id = ?', [isAdmin, id]);
  }

  static async updateVerificationStatus(id: number, isVerified: boolean): Promise<void> {
    const pool = getPool();
    await pool.execute('UPDATE users SET isVerified = ? WHERE id = ?', [isVerified, id]);
  }

  static async delete(id: number): Promise<void> {
    const pool = getPool();
    await pool.execute('DELETE FROM users WHERE id = ?', [id]);
  }

  static async findAll(): Promise<User[]> {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT * FROM users ORDER BY createdAt DESC');
    return rows as User[];
  }
}


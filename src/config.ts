import * as fs from 'fs';
import * as TOML from '@iarna/toml';

export interface Config {
  server: {
    port: number;
    apiSecret: string;
  };
  database: {
    host: string;
    user: string;
    password: string;
    database: string;
  };
  email: {
    checkDomain: boolean;
    whitelist: string[];
  };
  registration: {
    requireAdminVerification: boolean;
  };
}

export function loadConfig(): Config {
  const configPath = process.cwd() + '/config.toml';
  const configContent = fs.readFileSync(configPath, 'utf-8');
  return TOML.parse(configContent) as unknown as Config;
}


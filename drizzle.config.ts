import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url: process.env.MYSQL_URL || 'mysql://root:password@localhost:3306/test_pilot',
  },
});

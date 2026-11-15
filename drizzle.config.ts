import { defineConfig } from 'drizzle-kit';

const mysqlUrl = process.env.MYSQL_URL;
if (!mysqlUrl) {
  throw new Error('MYSQL_URL must be configured before running Drizzle Kit');
}

export default defineConfig({
  schema: './db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url: mysqlUrl,
  },
});

import { createApp } from './app.ts';
import { config } from './config.ts';
import { openDatabase } from './db/connection.ts';

createApp(openDatabase(config.databasePath)).listen(config.port, (error) => {
  if (error) throw error;
  console.log(`HookHub is running at http://localhost:${config.port}`);
});

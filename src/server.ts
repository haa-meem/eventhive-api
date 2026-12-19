import app from "./app";
import { config, initializeDatabase, pool } from "./config/db";

const startServer = async (): Promise<void> => {
  try {
    // Initialize PostgreSQL before starting the server
    await initializeDatabase();

    // Start Express server
    app.listen(config.port, "0.0.0.0", () => {
      console.log(`EventHive server is running on port ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);

    // Close the database pool after startup failure
    await pool.end();

    process.exit(1);
  }
};

void startServer();

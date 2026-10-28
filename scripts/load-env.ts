// Loads .env.local into process.env for scripts (never prints values).
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

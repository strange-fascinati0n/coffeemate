// Loads env and refuses to continue unless on the dev database.
import "./load-env";
import { assertDevDb } from "./assert-dev-db";

assertDevDb();
console.log("Dev database guard: OK (dev branch).");

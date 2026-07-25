import "dotenv/config";
import { app } from "./app";
import { getConfig } from "./config/env";
import { logInfo } from "./lib/logger";

const config = getConfig();
app.listen(config.PORT, () => logInfo("server_started", { port: config.PORT, environment: config.NODE_ENV }));

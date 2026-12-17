import app from "./app.js";
import { env } from "./config/env.js";

// On Vercel the app is exported as a serverless handler; locally it listens on a port.
if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Lifedrop API running on http://localhost:${env.port}`);
  });
}

export default app;

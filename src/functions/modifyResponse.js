const { app } = require("@azure/functions");
const { DefaultAzureCredential } = require("@azure/identity");
const { QueueClient } = require("@azure/storage-queue");

const credential = new DefaultAzureCredential();
const queueClient = new QueueClient(
  `https://${process.env.STORAGE_ACCOUNT_NAME}.queue.core.windows.net/${process.env.QUEUE_NAME}`,
  credential,
);

app.http("modifyResponse", {
  methods: ["GET", "POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    // ✅ Valider les env vars au démarrage
    if (!process.env.STORAGE_ACCOUNT_NAME || !process.env.QUEUE_NAME) {
      context.log.error("Missing required environment variables");
      return { status: 500, body: "Server misconfiguration" };
    }

    const name = request.query.get("name") || (await request.text()) || "world";

    try {
      const result = await queueClient.sendMessage(
        // ✅ Encoder le message en base64 (bonne pratique Azure Queue)
        Buffer.from(JSON.stringify({ name, url: request.url })).toString(
          "base64",
        ),
      );
      context.log(`Message sent. MessageId: ${result.messageId}`);
    } catch (error) {
      context.log.error(`Queue error: ${error.message}`);
      return { status: 500, body: "Failed to queue message" };
      // ✅ Ne pas exposer error.message en prod (info sensible)
    }

    context.log(`Processed request for url "${request.url}"`);
    return { body: `Hello, ${name}!` };
  },
});

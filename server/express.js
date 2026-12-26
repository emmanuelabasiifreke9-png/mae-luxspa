const express = require("express");
const cors = require("cors");

const app = express();
const port = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";

app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", service: "soft-touch-booking-api" });
});

app.listen(port, () => {
  console.log(`Royal Xtasy Spa API listening on http://localhost:${port}`);
});

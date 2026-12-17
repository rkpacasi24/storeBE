require("dotenv").config();

// A known fallback secret would let anyone sign valid tokens, so production must set its own.
if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be set in production");
}

const config = {
  HOST_BE: process.env.HOST_BE || "127.0.0.1",
  PORT_BE: process.env.PORT_BE || 3000,

  db: {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    name: process.env.DB_NAME || "store",
  },

  // Where "today" starts and ends: the server may run in another zone (UTC in most hosts).
  timezone: process.env.STORE_TIMEZONE || "America/La_Paz",

  jwt: {
    secret: process.env.JWT_SECRET || "supersecret",
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  },
};

module.exports = config;

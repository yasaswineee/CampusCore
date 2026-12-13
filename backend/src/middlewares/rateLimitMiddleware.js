const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 10,
  skipSuccessfulRequests = false,
  message = "Too many requests, please try again later.",
} = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const entry = hits.get(key);

    if (entry && now <= entry.resetAt && entry.count >= max) {
      const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    res.on("finish", () => {
      if (skipSuccessfulRequests && res.statusCode < 400) {
        return;
      }

      const finishedAt = Date.now();
      const current = hits.get(key);

      if (!current || finishedAt > current.resetAt) {
        hits.set(key, { count: 1, resetAt: finishedAt + windowMs });
      } else {
        current.count += 1;
      }

      // Periodically clean up expired entries to bound memory growth
      if (hits.size > 1000) {
        for (const [k, v] of hits.entries()) {
          if (finishedAt > v.resetAt) hits.delete(k);
        }
      }
    });

    return next();
  };
};

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 10,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Please try again later.",
});

module.exports = { createRateLimiter, loginRateLimiter };

const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

const showCreateSchema = z.object({
  title: z.string().trim().min(1).max(160),
  type: z.enum(['anime', 'tv']).default('anime'),
  totalEpisodes: z.coerce.number().int().min(1).max(5000).default(12),
  genres: z.array(z.string().trim().min(1).max(32)).min(1).max(8),
  year: z.coerce.number().int().min(1960).max(2035).default(2025),
  description: z.string().trim().max(2000).default(''),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(10),
  text: z.string().trim().min(2).max(1000),
});

const watchlistSchema = z.object({
  showId: z.string().trim().min(2).max(80),
  status: z.enum(['Watching', 'Completed', 'On Hold', 'Dropped', 'Plan to Watch']),
  currentEpisode: z.coerce.number().int().min(0).max(5000).default(0),
});

const clubCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(''),
});

const clubPostSchema = z.object({
  text: z.string().trim().min(2).max(1000),
  spoilers: z.boolean().default(false),
});

function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        msg: 'Validation failed',
        errors: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    req.body = parsed.data;
    return next();
  };
}

module.exports = {
  registerSchema,
  loginSchema,
  showCreateSchema,
  reviewSchema,
  watchlistSchema,
  clubCreateSchema,
  clubPostSchema,
  validateBody,
};

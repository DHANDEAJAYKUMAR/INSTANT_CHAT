// An error with a status code and a message that is safe to show to the user.
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "This address does not exist." });
};

// Express 5 sends every error of every route here, so the controllers do not need try/catch.
export const errorHandler = (error, req, res, next) => {
  if (error instanceof AppError) {
    return res.status(error.status).json({ success: false, message: error.message });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "This photo is too big. Please choose a smaller one." });
  }

  // MongoDB code 11000: two accounts cannot have the same email.
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "This email already has an account. Please login." });
  }

  // Unknown error: the full reason goes only to the server logs.
  console.error(`${req.method} ${req.originalUrl} failed:`, error);
  res.status(error.status === 400 ? 400 : 500).json({ success: false, message: "Something went wrong on the server. Please try again." });
};

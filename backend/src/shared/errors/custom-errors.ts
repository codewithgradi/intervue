export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
//HTTP ERRORS

export class NotFound extends AppError {
  constructor(message: string = "Resource not found") {
    super(message, 404);
  }
}

export class BadRequest extends AppError {
  constructor(message: string = "Bad request") {
    super(message, 400);
  }
}

export class Unauthorized extends AppError {
  constructor(message: string = "Unauthorised") {
    super(message, 401);
  }
}

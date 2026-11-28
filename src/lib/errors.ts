/**
 * Hierarquia de erros do domínio (ADR 0008). Cada filho "é um" AppError com o status HTTP que o representa;
 * o handler da API converte qualquer AppError em resposta sem conhecer cada caso.
 */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Dados inválidos") {
    super(message, 422, "validation_error");
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Faça login para continuar") {
    super(message, 401, "unauthorized");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Você não tem acesso a este recurso") {
    super(message, 403, "forbidden");
  }
}

/** Também usado para recurso de outro usuário: não revela que ele existe. */
export class NotFoundError extends AppError {
  constructor(message = "Não encontrado") {
    super(message, 404, "not_found");
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, "conflict");
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor() {
    super("Envie o corpo como JSON (Content-Type: application/json)", 415, "unsupported_media_type");
  }
}

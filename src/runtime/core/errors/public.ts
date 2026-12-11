import type { ProvidedFunction } from "./safe-execution"

export abstract class MoxCacheError extends Error {
    public path: string
    protected explanation: string

    constructor(explanation: string, path: string = "self") {
        super(`[${path}]: ${explanation}`)

        this.explanation = explanation
        this.path = path
        this.name = new.target.name
    }
}

export class MoxCacheValidationError<T> extends MoxCacheError {
    public readonly data: T

    constructor(data: T, path: string = "self") {
        super("validation failed", path)
        this.data = data
    }
}

export class MoxCacheNotFoundError extends MoxCacheError {}

export class MoxCacheUnexpectedReturnTypeError extends MoxCacheError {
    public readonly providedFunction: ProvidedFunction

    constructor(
        providedFunction: ProvidedFunction,
        explanation: string,
        path: string = "self",
    ) {
        super(`'${providedFunction}' provided function ${explanation}`, path)
        this.explanation = explanation
        this.providedFunction = providedFunction
    }
}

export class MoxCacheConfigurationError extends MoxCacheError {}

export class MoxCacheInternalError extends MoxCacheError {}

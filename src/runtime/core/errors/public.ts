import type { ProvidedFunction } from "./safe-execution"

export abstract class MoxCacheError extends Error {
    readonly collection: string

    constructor(collection: string, message: string, complement?: string) {
        complement = complement ? `.${complement}` : ""
        super(`[${collection}${complement}]: ${message}`)

        this.collection = collection
        this.name = new.target.name
    }
}

abstract class MoxCacheFieldError extends MoxCacheError {
    readonly field: string

    constructor(collection: string, field: string, message: string) {
        field = field || "self"
        super(collection, message, field)

        this.field = field
    }
}

export class MoxCacheValidationError<T> extends MoxCacheFieldError {
    readonly data: T

    constructor(collection: string, data: T, field: string = "self") {
        super(collection, field, "validation failed")
        this.data = data
    }
}

export class MoxCacheNotFoundError extends MoxCacheFieldError {
    constructor(collection: string, field: string = "self") {
        super(collection, field, "not found")
    }
}

export class MoxCacheUnexpectedReturnTypeError extends MoxCacheError {
    readonly providedFunction: ProvidedFunction

    constructor(
        collection: string,
        providedFunction: ProvidedFunction,
        message: string,
    ) {
        super(collection, `${providedFunction} provided function : ${message}`)
        this.providedFunction = providedFunction
    }
}

export class MoxCacheConfigurationError extends MoxCacheError {}

export class MoxCacheInternalError extends MoxCacheError {
    constructor(collection: string) {
        super(collection, "Internal error")
    }
}

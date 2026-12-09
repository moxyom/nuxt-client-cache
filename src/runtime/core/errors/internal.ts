import {
    MoxCacheError,
    MoxCacheConfigurationError,
    MoxCacheInternalError,
    MoxCacheNotFoundError,
    MoxCacheUnexpectedReturnTypeError,
    MoxCacheValidationError,
} from "./public"

export interface Prefixable {
    prefix(prefix: string): MoxCacheError & Prefixable
    readonly priority: number
}

const prefixField = (field: string, prefix: string) => {
    return field != "self" ? `${prefix}.${field}` : prefix
}

export class ValidationError<T>
    extends MoxCacheValidationError<T>
    implements Prefixable
{
    priority = 0
    prefix(prefix: string) {
        return new ValidationError(
            this.collection,
            this.data,
            prefixField(this.field, prefix),
        )
    }
}

export class NotFoundError extends MoxCacheNotFoundError implements Prefixable {
    priority = 1
    prefix(prefix: string) {
        return new NotFoundError(
            this.collection,
            prefixField(this.field, prefix),
        )
    }
}

export class UnexpectedReturnTypeError
    extends MoxCacheUnexpectedReturnTypeError
    implements Prefixable
{
    priority = 2
    prefix() {
        return this
    }
}

export class ConfigurationError
    extends MoxCacheConfigurationError
    implements Prefixable
{
    priority = 3
    prefix() {
        return this
    }
}

export class InternalError extends MoxCacheInternalError implements Prefixable {
    priority = 4
    prefix() {
        return this
    }
}

// do like MoxCacheError implements Prefixable. Like every
// errors will be created with classes below
export type CacheError = MoxCacheError & Prefixable
export const isCacheError = (
    object: unknown,
): object is CacheError & Prefixable => {
    if (!(object instanceof MoxCacheError)) return false
    return "prefix" in object
}

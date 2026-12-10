import {
    MoxCacheError,
    MoxCacheConfigurationError,
    MoxCacheInternalError,
    MoxCacheNotFoundError,
    MoxCacheUnexpectedReturnTypeError,
    MoxCacheValidationError,
} from "./public"

export interface ErrorPackageProps {
    prefix(field: string): CacheError
    readonly priority: number
}

export const prefixPath = (path: string, prefix: string) => {
    return path != "self" ? `${prefix}.${path}` : prefix
}

export class ValidationError<T>
    extends MoxCacheValidationError<T>
    implements ErrorPackageProps
{
    priority = 0
    prefix(prefix: string) {
        return new ValidationError(this.data, prefixPath(this.path, prefix))
    }
}

export class NotFoundError
    extends MoxCacheNotFoundError
    implements ErrorPackageProps
{
    priority = 1
    prefix(prefix: string) {
        return new NotFoundError(
            this.explanation,
            prefixPath(this.path, prefix),
        )
    }
}

export class UnexpectedReturnTypeError
    extends MoxCacheUnexpectedReturnTypeError
    implements ErrorPackageProps
{
    priority = 2
    prefix(prefix: string) {
        return new UnexpectedReturnTypeError(
            this.providedFunction,
            this.explanation,
            prefixPath(this.path, prefix),
        )
    }
}

export class ConfigurationError
    extends MoxCacheConfigurationError
    implements ErrorPackageProps
{
    priority = 3
    prefix(prefix: string) {
        return new ConfigurationError(
            this.explanation,
            prefixPath(this.path, prefix),
        )
    }
}

export class InternalError
    extends MoxCacheInternalError
    implements ErrorPackageProps
{
    priority = 4
    prefix(prefix: string) {
        return new InternalError(
            this.explanation,
            prefixPath(this.path, prefix),
        )
    }
}

// do like MoxCacheError implements Prefixable. Like every
// errors will be created with classes below
export type CacheError = MoxCacheError & ErrorPackageProps
export const isCacheError = (
    object: unknown,
): object is CacheError & ErrorPackageProps => {
    if (!(object instanceof MoxCacheError)) return false
    return "prefix" in object
}

import {
    MoxCacheError,
    MoxCacheConfigurationError,
    MoxCacheInternalError,
    MoxCacheNotFoundError,
    MoxCacheUnexpectedReturnTypeError,
    MoxCacheValidationError,
} from "./public"

export interface ErrorPackageProps {
    sufix(field: string): CacheError
    readonly priority: number
}

export const sufixPath = (path: string, sufix: string) => {
    return path != "self" ? `${path}.${sufix}` : sufix
}

export class ValidationError<T>
    extends MoxCacheValidationError<T>
    implements ErrorPackageProps
{
    priority = 0
    sufix(sufix: string) {
        return new ValidationError(this.data, sufixPath(this.path, sufix))
    }
}

export class NotFoundError
    extends MoxCacheNotFoundError
    implements ErrorPackageProps
{
    priority = 1
    sufix(sufix: string) {
        return new NotFoundError(this.explanation, sufixPath(this.path, sufix))
    }
}

export class UnexpectedReturnTypeError
    extends MoxCacheUnexpectedReturnTypeError
    implements ErrorPackageProps
{
    priority = 2
    sufix(sufix: string) {
        return new UnexpectedReturnTypeError(
            this.providedFunction,
            this.explanation,
            sufixPath(this.path, sufix),
        )
    }
}

export class ConfigurationError
    extends MoxCacheConfigurationError
    implements ErrorPackageProps
{
    priority = 3
    sufix(sufix: string) {
        return new ConfigurationError(
            this.explanation,
            sufixPath(this.path, sufix),
        )
    }
}

export class InternalError
    extends MoxCacheInternalError
    implements ErrorPackageProps
{
    priority = 4
    sufix(sufix: string) {
        return new InternalError(this.explanation, sufixPath(this.path, sufix))
    }
}

// do like MoxCacheError implements Sufixable. Like every
// errors will be created with classes below
export type CacheError = MoxCacheError & ErrorPackageProps
export const isCacheError = (
    object: unknown,
): object is CacheError & ErrorPackageProps => {
    if (!(object instanceof MoxCacheError)) return false
    return "sufix" in object
}

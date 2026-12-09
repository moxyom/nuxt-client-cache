import { isPromiseLike } from "../helpers"
import type { CacheContext } from "../helpers/context"
import { UnexpectedReturnTypeError } from "./internal"

export type ProvidedFunction =
    | "validate"
    | "search by id"
    | `search by ${string}`
    | `search ${string} scope ids`

/**
 * execute a function with UnexpectedReturnTypeError  
 * error handling.
 * @param ctx the cache context to be able to run with context
 * @param collectionName the collection name
 * @param providedFunction the name of the provided function
 * @param fn a async wrapper to execute the function
 * @returns what the provided funtion return
 */
export function safeExecuteProvidedFunction<T>(
    ctx: CacheContext,
    collectionName: string,
    providedFunction: ProvidedFunction,
    fn: () => T,
): T

/**
 * execute a function with UnexpectedReturnTypeError  
 * error handling.
 * @param ctx the cache context to be able to run with context
 * @param collectionName the collection name
 * @param providedFunction the name of the provided function
 * @param fn a sync wrapper to execute the function
 * @returns what the provided funtion return
 */
export function safeExecuteProvidedFunction<T>(
    ctx: CacheContext,
    collectionName: string,
    providedFunction: ProvidedFunction,
    fn: () => Promise<T>,
): Promise<T>

export function safeExecuteProvidedFunction<T>(
    ctx: CacheContext,
    collectionName: string,
    providedFunction: ProvidedFunction,
    fn: () => T | Promise<T>,
) {
    const throwError = (error: unknown): never => {
        throw new UnexpectedReturnTypeError(
            collectionName,
            providedFunction,
            "threw unexpectedly : " + error,
        )
    }

    try {
        const result = ctx.runWithContext(fn)
        return isPromiseLike(result) ? result.catch(throwError) : result
    } catch (e) {
        return throwError(e)
    }
}

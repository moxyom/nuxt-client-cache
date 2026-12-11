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
 * @param providedFunction the name of the provided function
 * @param fn a sync wrapper to execute the function
 * @returns what the provided funtion return
 */
export const safeExecuteProvidedFunction = async <T>(
    ctx: CacheContext,
    providedFunction: ProvidedFunction,
    fn: () => T | Promise<T>,
): Promise<T> => {
    try {
        return await ctx.runWithContext(fn)
    } catch (error) {
        throw new UnexpectedReturnTypeError(
            providedFunction,
            "threw unexpectedly : " + error,
        )
    }
}

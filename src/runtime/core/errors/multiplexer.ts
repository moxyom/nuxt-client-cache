import { shallowRef, type ShallowRef } from "vue"
import type { CacheError } from "./internal"
import { InternalError, isCacheError } from "./internal"

export interface ErrorMultiplexer {
    errorRef: ShallowRef<CacheError | null>
    register: (e: CacheError) => void
    unregister: (e: CacheError) => void
}

export const anyToCacheError = (e: unknown) => {
    return isCacheError(e) ? e : new InternalError(`${e}`)
}

/**
 * use to create an error multiplexer object, which is
 * convenient way of storing multiple errors and having
 * one ref that represent the **most important** one from the list
 * @returns an ErrorMultiplexer object
 */
export const createErrorMultiplexer = (): ErrorMultiplexer => {
    const errorRef = shallowRef<CacheError | null>(null)
    const errors: CacheError[] = []

    const updateErrorRef = () => {
        errorRef.value = errors.length > 0 ? errors[0]! : null
    }

    return {
        errorRef,
        register(newError: CacheError) {
            // insert newError at an index that keep the array sorted
            let index = errors.findIndex((e) => e.priority < newError.priority)
            if (index == -1) index = errors.length - 1
            errors.splice(index, 0, newError)

            updateErrorRef()
        },
        unregister(error: CacheError) {
            const errorIndex = errors.indexOf(error)
            if (errorIndex != -1) errors.splice(errorIndex, 1)

            updateErrorRef()
        },
    }
}

import { triggerRef, unref } from "vue"
import { isCacheError, ValidationError } from "../errors/internal"
import { createErrorMultiplexer } from "../errors/multiplexer"
import { getCache } from "../helpers/cache-provider"
import { createCacheContext, type CacheContext } from "../helpers/context"
import { safeExecuteProvidedFunction } from "../errors/safe-execution"
import { stableParse, stableStringify, type ProvidesRecord } from "../helpers"

export const createStoreFunction = <Schema>(collectionName: string) => {
    return (record: Schema) => {
        try {
            const cache = getCache()
            const errorMultiplexer = createErrorMultiplexer()
            const ctx = createCacheContext(cache, errorMultiplexer)
            store(ctx, collectionName, record)
        } catch (e) {
            if (isCacheError(e)) return e
            throw e
        }
    }
}

export const store = <Schema>(
    ctx: CacheContext,
    collectionName: string,
    recordUnchecked: unknown,
) => {
    // unref recordUnchecked just in case
    recordUnchecked = unref(recordUnchecked)

    const { collectionStore } = ctx.getCollectionStore<Schema>(collectionName)

    const errors = safeExecuteProvidedFunction(
        ctx,
        collectionName,
        "validate",
        () => collectionStore.validationFunction(recordUnchecked),
    )

    if (errors !== null) throw new ValidationError(collectionName, errors)
    const record = recordUnchecked as Schema

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recordId = (record as any)[collectionStore.idField] as string

    // store record in index
    const recordRef = collectionStore.index.setValue(recordId, record)

    // store params to id in searches store
    for (const searchStore of Object.values(collectionStore.searches)) {
        const params = searchStore.toParams(record)
        if (params !== null)
            searchStore.index.setValue(stableStringify(params), recordId)
    }

    // store scopes
    for (const scopeStore of Object.values(collectionStore.scopes)) {
        // for each dynamic params
        for (const [paramsStr, scopeData] of scopeStore.perParams.entries()) {
            // get an exemple params from string representation
            const params = stableParse(paramsStr)
            if (scopeStore.isIncluded(record, params) !== true) continue

            // TODO: add possibility to have sorted scopes and do a binary search
            if (scopeData.ids.value.includes(recordId)) continue

            // add record and trigger shallowRef scope ref
            scopeData.ids.value.push(recordId)
            triggerRef(scopeData.ids)
        }
    }

    return recordRef
}

export const handleProvides = (ctx: CacheContext, provides: ProvidesRecord) => {
    for (const [collectionName, objects] of Object.entries(provides)) {
        for (const object of objects) {
            store(ctx, collectionName, object)
        }
    }
}

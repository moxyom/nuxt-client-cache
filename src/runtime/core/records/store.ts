import { shallowRef, unref } from "vue"
import { isCacheError, ValidationError } from "../errors/internal"
import { createErrorMultiplexer } from "../errors/multiplexer"
import { getCache } from "../helpers/cache-provider"
import { createCacheContext, type CacheContext } from "../helpers/context"
import { safeExecuteProvidedFunction } from "../errors/safe-execution"
import type { ProvidesRecord } from "../helpers"
import { storeRecordInScope } from "../scopes/store"
import { storeRecordInSearch } from "../searches/store"

export const createStoreFunction = <Schema>(collectionName: string) => {
    return async (record: Schema) => {
        try {
            const cache = getCache()
            const errorMultiplexer = createErrorMultiplexer()
            const ctx = createCacheContext(cache, errorMultiplexer)
            await store(ctx, collectionName, record)
        } catch (e) {
            if (isCacheError(e)) return e
            throw e
        }
    }
}

export const store = async <Schema>(
    ctx: CacheContext,
    collectionName: string,
    recordUnchecked: unknown,
) => {
    // unref recordUnchecked just in case
    recordUnchecked = unref(recordUnchecked)

    const { collectionStore } = ctx.getCollectionStore<Schema>(collectionName)

    // check record validity
    const errors = await safeExecuteProvidedFunction(ctx, "validate", () =>
        collectionStore.validationFunction(recordUnchecked),
    )

    if (errors !== null) throw new ValidationError(errors)
    const record = recordUnchecked as Schema

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recordId = (record as any)[collectionStore.idField] as string

    // store record in index
    let recordRef = collectionStore.index.get(recordId)!
    const oldRecord = recordRef?.value
    if (recordRef) recordRef.value = record
    else {
        recordRef = shallowRef(record)
        collectionStore.index.set(recordId, recordRef)
    }

    // store params to id in searches store
    for (const searchStore of Object.values(collectionStore.searches)) {
        storeRecordInSearch<Schema>(searchStore, recordId, record, oldRecord)
    }

    // store scopes
    for (const scopeStore of Object.values(collectionStore.scopes)) {
        storeRecordInScope(
            collectionStore,
            scopeStore,
            recordId,
            record,
            oldRecord,
        )
    }

    return recordRef
}

export const handleProvides = async (
    ctx: CacheContext,
    provides: ProvidesRecord,
) => {
    for (const [collectionName, objects] of Object.entries(provides)) {
        for (const object of objects) {
            await store(ctx, collectionName, object)
        }
    }
}

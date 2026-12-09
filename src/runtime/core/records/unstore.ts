import { triggerRef } from "vue"
import { createCacheContext, type CacheContext } from "../helpers/context"
import { createErrorMultiplexer } from "../errors/multiplexer"
import { getCache } from "../helpers/cache-provider"
import { isCacheError } from "../errors/internal"

export const unstore = (
    ctx: CacheContext,
    collectionName: string,
    recordId: string,
) => {
    const { collectionStore } = ctx.getCollectionStore(collectionName)

    // instore record in scopes
    for (const scopeStore of Object.values(collectionStore.scopes)) {
        // for each dynamic params
        for (const scopeData of scopeStore.perParams.values()) {
            const index = scopeData.ids.value.indexOf(recordId)
            if (index == -1) continue

            scopeData.ids.value.splice(index, 1)
            triggerRef(scopeData.ids)
        }
    }

    // unstore in search
    for (const searchStore of Object.values(collectionStore.searches)) {
        for (const [key, ref] of searchStore.index.entries()) {
            if (ref.value == recordId) searchStore.index.delete(key)
        }
    }

    // unstore in main data store
    collectionStore.index.delete(recordId)
}

export const createUnstoreFunction = (collectionName: string) => {
    return (recordId: string) => {
        try {
            const errorMultiplexer = createErrorMultiplexer()
            const cache = getCache()
            const ctx = createCacheContext(cache, errorMultiplexer)
            unstore(ctx, collectionName, recordId)
        } catch (e) {
            if (isCacheError(e)) return e
            throw e
        }
    }
}

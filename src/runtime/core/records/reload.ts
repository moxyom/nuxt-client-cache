import { NotFoundError } from "../errors/internal"
import { anyToCacheError, createErrorMultiplexer } from "../errors/multiplexer"
import { safeExecuteProvidedFunction } from "../errors/safe-execution"
import { getCache } from "../helpers/cache-provider"
import { createCacheContext } from "../helpers/context"
import { handleProvides, store } from "./store"
import { unstore } from "./unstore"

export const createReloadFunction = (collectionName: string, id: string) => {
    return async () => {
        const cache = getCache()
        const errorMultiplexer = createErrorMultiplexer()
        const ctx = createCacheContext(cache, errorMultiplexer)

        try {
            const { collectionStore } = ctx.getCollectionStore(collectionName)
            const ress = await safeExecuteProvidedFunction(
                ctx,
                collectionName,
                "search by id",
                () => collectionStore.fetch({ id }, {}),
            )

            if (!ress) {
                unstore(ctx, collectionName, id)
                return new NotFoundError("record not found when reloading")
            }

            if (ress.provides) handleProvides(ctx, ress.provides)
            store(ctx, collectionName, ress.record)

            return true
        } catch (e) {
            return anyToCacheError(e)
        }
    }
}

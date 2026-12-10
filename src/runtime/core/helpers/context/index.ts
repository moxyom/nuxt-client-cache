import type { MaybeRef } from "vue"
import { createWatchFunction } from "./watch"
import { createWatchListFunction, type WatchListParams } from "./watch-list"
import {
    createGetCollectionStoreFunction,
    createGetScopeStoreFunction,
    createGetSearchStoreFunction,
    createGetVFieldStoreFunction,
} from "./store-helpers"
import type { CacheCollectionStore } from "../../collections/store"
import type { CacheScopeStore } from "../../scopes/store"
import type { CacheSearchStore } from "../../searches/store"
import type { CacheVFieldStore } from "../../vfields/store"
import type { getCache } from "../cache-provider"
import type { ErrorMultiplexer } from "../../errors/multiplexer"
import { prefixPath } from "../../errors/internal"

export interface CacheContext {
    /**
     * watches the ref's value, run the `onchange` callback immediatly
     * and waits for it to finish his first run
     *
     * handles **throwed errors** and unwatched on tree node detached
     * @param ref the ref to watch (can be not a ref)
     * @param onchange a callback that will be run at each changes of the ref
     */
    watch<T>(
        ref: MaybeRef<T>,
        onchange: (value: T, subCacheContext: CacheContext) => Promise<void>,
    ): Promise<void>

    /**
     * watches the list ref value. Every item is passed to the `map`
     * function of the `WatchListParams`, cached for later list ref updates. And then call
     * the `onDone` function of the `WatchListParams` is called
     *
     * @param params a WatchListParams object
     * @returns a promise that resolve when the first transformation is done
     */
    watchList: <From, To>(params: WatchListParams<From, To>) => Promise<void>

    clean(): void

    prefixSubErrorsWith(
        prefix: string,
        subActions: (prefixedCacheContext: CacheContext) => Promise<void>,
    ): Promise<void>

    getCollectionStore: <Schema>(collectionName: string) => {
        collectionStore: CacheCollectionStore<Schema>
    }

    getScopeStore: <Schema>(
        collectionName: string,
        scopeName: string,
    ) => {
        collectionStore: CacheCollectionStore<Schema>
        scopeStore: CacheScopeStore<Schema>
    }

    getSearchStore: <Schema>(
        collectionName: string,
        searchName: string,
    ) => {
        collectionStore: CacheCollectionStore<Schema>
        searchStore: CacheSearchStore<Schema>
    }

    getVFieldStore: <Schema>(
        collectionName: string,
        vFieldName: string,
    ) => {
        collectionStore: CacheCollectionStore<Schema>
        vFieldStore: CacheVFieldStore<Schema>
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    runWithContext: <T extends () => any>(
        fn: T,
    ) => ReturnType<T> | Promise<Awaited<ReturnType<T>>>
}

/**
 * create a CacheContext
 * @param cache an optional cache object containing the store and a runWithContext function
 * @param multiplexer the error multiplexer used by the tree
 * @returns a Context
 */
export const createCacheContext = (
    cache: ReturnType<typeof getCache>,
    multiplexer: ErrorMultiplexer,
    prefix?: string,
): CacheContext => {
    const cleans: (() => void)[] = []

    return {
        watch: createWatchFunction(cache, multiplexer, cleans, prefix),
        watchList: createWatchListFunction(cache, multiplexer, cleans, prefix),
        clean: () => {
            cleans.forEach((fn) => fn())
            cleans.splice(0, cleans.length)
        },

        prefixSubErrorsWith: async (
            newPrefix: string,
            subActions: (prefixedCacheContext: CacheContext) => Promise<void>,
        ) => {
            await subActions(
                createCacheContext(
                    cache,
                    multiplexer,
                    prefixPath(prefix || "self", newPrefix),
                ),
            )
        },

        getCollectionStore: createGetCollectionStoreFunction(cache),
        getScopeStore: createGetScopeStoreFunction(cache),
        getSearchStore: createGetSearchStoreFunction(cache),
        getVFieldStore: createGetVFieldStoreFunction(cache),

        runWithContext: cache.runWithContext,
    }
}

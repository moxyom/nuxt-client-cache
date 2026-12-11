import type { CacheCollectionStore } from "../../collections/store"
import { ConfigurationError } from "../../errors/internal"
import type { CacheScopeStore } from "../../scopes/store"
import type { CacheSearchStore } from "../../searches/store"
import type { CacheVFieldStore } from "../../vfields/store"
import type { getCache } from "../cache-provider"

const getCollectionStore = <Schema>(
    cache: ReturnType<typeof getCache>,
    name: string,
) => {
    if (name in cache.store) {
        return {
            collectionStore: cache.store[name] as CacheCollectionStore<Schema>,
        }
    }

    throw new ConfigurationError(`'${name}'collection not found`)
}

export const createGetCollectionStoreFunction = (
    cache: ReturnType<typeof getCache>,
) => {
    return <Schema>(name: string) => getCollectionStore<Schema>(cache, name)
}

export const createGetScopeStoreFunction = (
    cache: ReturnType<typeof getCache>,
) => {
    return <Schema>(collectionName: string, scopeName: string) => {
        const ress = getCollectionStore<Schema>(cache, collectionName)
        if (scopeName in ress.collectionStore.scopes) {
            return {
                ...ress,
                scopeStore: ress.collectionStore.scopes[
                    scopeName
                ] as CacheScopeStore<Schema>,
            }
        }

        throw new ConfigurationError(
            `scope '${scopeName}' of collection'${collectionName}' not found`,
        )
    }
}

export const createGetSearchStoreFunction = (
    cache: ReturnType<typeof getCache>,
) => {
    return <Schema>(collectionName: string, searchName: string) => {
        const ress = getCollectionStore<Schema>(cache, collectionName)
        if (searchName in ress.collectionStore.searches) {
            return {
                ...ress,
                searchStore: ress.collectionStore.searches[
                    searchName
                ] as CacheSearchStore<Schema>,
            }
        }

        throw new ConfigurationError(
            `search '${searchName}' of collection'${collectionName}' not found`,
        )
    }
}

export const createGetVFieldStoreFunction = (
    cache: ReturnType<typeof getCache>,
) => {
    return <Schema>(collectionName: string, vFieldName: string) => {
        const ress = getCollectionStore<Schema>(cache, collectionName)
        const vFields = ress.collectionStore.vFields
        if (vFieldName in vFields) {
            return {
                ...ress,
                vFieldStore: vFields[vFieldName] as CacheVFieldStore<Schema>,
            }
        }

        throw new ConfigurationError(
            `virtual field '${vFieldName}' of collection'${collectionName}' not found`,
        )
    }
}

import { createScopeStoreFrom, type CacheScopeStore } from "../scopes/store"
import { createSearchStoreFrom, type CacheSearchStore } from "../searches/store"
import { DataStore } from "../helpers/data-store"
import { createVFieldStoreFrom, type CacheVFieldStore } from "../vfields/store"
import type { CacheCollectionDefinition } from "./definition"

export type CacheCollectionStore<Schema> = Omit<
    CacheCollectionDefinition<Schema>,
    "searches" | "vFields" | "scopes"
> & {
    index: DataStore<Schema>

    searches: Record<string, CacheSearchStore<Schema>>
    vFields: Record<string, CacheVFieldStore<Schema>>
    scopes: Record<string, CacheScopeStore<Schema>>
}

export const createCollectionStoreFrom = (
    definition: CacheCollectionDefinition<unknown>,
): CacheCollectionStore<unknown> => {
    const searches: Record<string, CacheSearchStore<unknown>> = {}
    for (const [name, searchDefinition] of Object.entries(
        definition.searches,
    )) {
        searches[name] = createSearchStoreFrom(searchDefinition)
    }

    const vFields: Record<string, CacheVFieldStore<unknown>> = {}
    for (const [name, vFieldDefinition] of Object.entries(definition.vFields)) {
        vFields[name] = createVFieldStoreFrom(vFieldDefinition)
    }

    const scopes: Record<string, CacheScopeStore<unknown>> = {}
    for (const [name, scopeDefinition] of Object.entries(definition.scopes)) {
        scopes[name] = createScopeStoreFrom(scopeDefinition)
    }

    return {
        ...definition,
        index: new DataStore(),
        searches,
        vFields,
        scopes,
    }
}

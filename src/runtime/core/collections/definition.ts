import type { ProvidesRecord } from "../helpers"
import type { CacheScopeDefinition } from "../scopes/store"
import type { CacheSearchDefinition } from "../searches/store"
import type { CacheVFieldDefinition } from "../vfields/store"

export interface CacheCollectionDefinition<Schema> {
    fetch: (
        query: { id: string },
        extra: object,
    ) => Promise<{
        record: Schema
        provides?: ProvidesRecord
    } | null>
    idField: string

    customFunctions: Record<string, () => unknown>
    validationFunction: (o: unknown) => unknown | null

    searches: Record<string, CacheSearchDefinition<Schema>>
    vFields: Record<string, CacheVFieldDefinition<Schema>>
    scopes: Record<string, CacheScopeDefinition<Schema>>
}

// collection definition is global on serveur
// and on the client. Before each new request,
// this object is cloned, only functions
// with no context like toParams are keeped
export const collectionDefinitions: Record<
    string,
    CacheCollectionDefinition<unknown>
> = {}

export const registerDefinition = <Schema>(
    name: string,
    definition: CacheCollectionDefinition<Schema>,
) => {
    collectionDefinitions[name] =
        definition as CacheCollectionDefinition<unknown>
}

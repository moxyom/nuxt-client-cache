import type { Reactive } from "vue"
import type { MoxCacheError } from "../errors/public"
import { createSearchFunction, type SearchFunction } from "../searches"
import {
    createCreateEditableFunction,
    type EditableFunctions,
} from "../records/editable"
import { createScopeAccessFunction, type ScopeAccessFunction } from "../scopes"
import type { CacheCollectionDefinition } from "./definition"
import { createStoreFunction } from "../records/store"
import { createUnstoreFunction } from "../records/unstore"

export type Collection<
    Schema,
    Searches,
    VFields,
    Scopes,
    IdField extends string,
    CustomMethodes,
    ValidationError,
> = {
    search: SearchFunction<Schema, Searches, VFields, IdField, ValidationError>
    store(object: Schema): Promise<MoxCacheError | undefined>
    unstore(id: string): Error | undefined
    createEditable(
        defaultObject: Schema,
    ): Reactive<Schema & EditableFunctions<ValidationError>>
} & {
    [K in keyof Scopes]: ScopeAccessFunction<
        Scopes[K],
        Schema,
        VFields,
        ValidationError
    >
} & CustomMethodes

/**
 * This function is called at the **build stage of the builder**
 *
 * Each collection is pretty much the same, javascriptly speaking.
 * At each functoin calls, information about the current a collection,
 * is directly retreived from the cache (with the [cache provider](../helpers/cache-provider.ts))
 *
 * the definition is passed in order to avoid asking for the
 * cache in those early stage of the application
 *
 * @param name the name of the collection
 * @param definition the collection's definition
 * @returns a cache collection
 */
export const createCollection = <Schema>(
    name: string,
    definition: CacheCollectionDefinition<Schema>,
) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const collection: any = {
        _name: name,
        _idField: definition.idField,
        search: createSearchFunction(name),
        store: createStoreFunction(name),
        unstore: createUnstoreFunction(name),
        createEditable: createCreateEditableFunction(name),
    }

    for (const scopeName of Object.keys(definition.scopes)) {
        collection[scopeName] = createScopeAccessFunction(name, scopeName)
    }

    Object.assign(collection, definition.customFunctions)

    return collection
}

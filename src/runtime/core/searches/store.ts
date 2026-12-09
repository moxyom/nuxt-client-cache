/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ProvidesRecord } from "../helpers"
import { DataStore } from "../helpers/data-store"

export interface CacheSearchDefinition<Schema> {
    search: (
        params: any,
        extra: object,
    ) => Promise<{
        record: Schema
        provides?: ProvidesRecord
    } | null>
    toParams: (o: Schema) => unknown
}

export type CacheSearchStore<Schema> = CacheSearchDefinition<Schema> & {
    index: DataStore<string>
}

export const createSearchStoreFrom = (
    definition: CacheSearchDefinition<unknown>,
): CacheSearchStore<unknown> => ({
    index: new DataStore(),
    search: definition.search,
    toParams: definition.toParams,
})

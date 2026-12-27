/* eslint-disable @typescript-eslint/no-explicit-any */
import { stableStringify, type ProvidesRecord } from "../helpers"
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
    // when a record gets updated, old search association may be invalid
    index: DataStore<string | null>
}

export const createSearchStoreFrom = (
    definition: CacheSearchDefinition<unknown>,
): CacheSearchStore<unknown> => ({
    index: new DataStore(),
    search: definition.search,
    toParams: definition.toParams,
})

export const storeRecordInSearch = <Schema>(
    searchStore: CacheSearchStore<Schema>,
    recordId: string,
    record: Schema,
    oldRecord: Schema | null,
) => {
    const recordParams = searchStore.toParams(record)

    // unstore old value
    if (oldRecord) {
        const oldRecordParams = searchStore.toParams(oldRecord)
        if (oldRecordParams !== null && oldRecordParams != recordParams) {
            searchStore.index.delete(stableStringify(oldRecordParams))
        }
    }

    // register new value
    if (recordParams !== null) {
        searchStore.index.setValue(stableStringify(recordParams), recordId)
    }
}

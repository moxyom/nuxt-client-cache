import { triggerRef, type Ref, type ShallowRef } from "vue"
import { stableParse, type ProvidesRecord } from "../helpers"
import type { CacheCollectionStore } from "../collections/store"
import { binarySearch } from "../helpers/binary-search"
import { InternalError } from "../errors/internal"

export interface CacheScopeDefinition<Schema> {
    insertIf: (object: Schema, params: unknown) => boolean
    orderedBy: (o1: Schema, o2: Schema) => number
    fetchRange?: (
        start: number,
        end: number,
        params: object,
        extra: object,
    ) => Promise<{
        ids: string[]
        provides?: ProvidesRecord
    } | null>
    fetchAll?: (
        params: object,
        extra: object,
    ) => Promise<{
        ids: string[]
        provides?: ProvidesRecord
    } | null>
}

type Status = "incomplete" | "loading" | "complete" | "not-found"
export interface CacheScopeStoreEntry {
    ids: ShallowRef<string[]>
    status: Ref<Status>
    nextStatusOnDone: Status
}

export type CacheScopeStore<Schema> = CacheScopeDefinition<Schema> & {
    perParams: Map<string, CacheScopeStoreEntry>
}

export const createScopeStoreFrom = (
    definition: CacheScopeDefinition<unknown>,
): CacheScopeStore<unknown> => ({
    ...definition,
    perParams: new Map(),
})

export const storeRecordInScope = <Schema>(
    collectionStore: CacheCollectionStore<Schema>,
    scopeStore: CacheScopeStore<Schema>,
    recordId: string,
    record: Schema,
    oldRecord: Schema | null,
) => {
    // for each dynamic params
    for (const [paramsStr, scopeData] of scopeStore.perParams.entries()) {
        // don't try including an id in a loading scope
        if (scopeData.status.value == "loading") continue

        // get an exemple params from string representation
        const params = stableParse(paramsStr)

        // unstore old record if it was present
        const oldRecordTriggerRef = unstoreOldRecord(
            collectionStore,
            scopeStore,
            scopeData.ids,
            params,
            recordId,
            oldRecord,
        )

        // store record at his right
        // place if it needs to be included
        const recordTriggerRef = storeNewRecord(
            collectionStore,
            scopeStore,
            scopeData.ids,
            params,
            recordId,
            record,
        )

        // only trigger ref once
        if (oldRecordTriggerRef || recordTriggerRef) triggerRef(scopeData.ids)
    }
}

/**
 * helper function used when storing a record in a scope
 *
 * will remove an old value of a record from the ids list
 * @returns a boolean representing whether the ids ref must be triggered
 */
const unstoreOldRecord = <Schema>(
    collectionStore: CacheCollectionStore<Schema>,
    scopeStore: CacheScopeStore<Schema>,
    idsRef: ShallowRef<string[]>,
    params: unknown,
    recordId: string,
    oldRecord: Schema | null,
) => {
    if (!oldRecord) return false

    const shouldInsert = scopeStore.insertIf(oldRecord, params)
    if (!shouldInsert) return false

    // coud use simple indexOf, but with large scopes binarySearch
    // is quicker even if records must be found through a Map
    const searchResult = binarySearch(
        idsRef.value,
        recordId,
        createCompareIdFunction(collectionStore, scopeStore, {
            id: recordId,
            record: oldRecord,
        }),
    )

    if (!searchResult.found) {
        throw new InternalError(
            `record with id '${recordId}' was not ` +
                "present in a scope which included it",
        )
    }

    idsRef.value.splice(searchResult.index, 1)
    return true
}

/**
 * helper function used when storing a record in a scope
 *
 * will add a record to the ids list at his right place
 * @returns a boolean representing whether the ids ref must be triggered
 */
const storeNewRecord = <Schema>(
    collectionStore: CacheCollectionStore<Schema>,
    scopeStore: CacheScopeStore<Schema>,
    idsRef: ShallowRef<string[]>,
    params: unknown,
    recordId: string,
    record: Schema,
) => {
    // check if new version of the record is meant to be in the scope
    const shouldInsert = scopeStore.insertIf(record, params)
    if (!shouldInsert) return false

    // record cannot be found, like old record has been removed
    const searchResult = binarySearch(
        idsRef.value,
        recordId,
        createCompareIdFunction(collectionStore, scopeStore),
    )

    // if the record is after all other, don't store it
    // in order not to disturbe next fetchNext calls
    if (searchResult.index >= idsRef.value.length) return false

    idsRef.value.splice(searchResult.index, 0, recordId)
    return true
}

const createCompareIdFunction = <Schema>(
    collectionStore: CacheCollectionStore<Schema>,
    scopeStore: CacheScopeStore<Schema>,
    exept?: {
        id: string
        record: Schema
    },
) => {
    const idToRecord = (id: string) => {
        if (exept && id == exept.id) return exept.record

        const record = collectionStore.index.get(id)?.value
        if (record) return record

        throw new InternalError(
            "scope comparaison impossible, " +
                `record with id ${id} isn't in cache`,
        )
    }

    return (id1: string, id2: string) => {
        return scopeStore.orderedBy(idToRecord(id1), idToRecord(id2))
    }
}

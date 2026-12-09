import { computed, ref, shallowRef, type Ref, type ShallowRef } from "vue"
import type { SearchParams } from "./inference"
import type { ReturnTypeFor } from "../collections/records"
import type { MoxCacheError } from "../errors/public"
import { getCache } from "../helpers/cache-provider"
import { anyToCacheError, createErrorMultiplexer } from "../errors/multiplexer"
import { createCacheContext, type CacheContext } from "../helpers/context"
import {
    paramsToSearchParamsAndExtras,
    stableStringify,
    withify,
} from "../helpers"
import { InternalError, NotFoundError } from "../errors/internal"
import { safeExecuteProvidedFunction } from "../errors/safe-execution"
import { handleProvides, store } from "../records/store"
import { decorateRecord } from "../records/decoration"
import { applyVField } from "../vfileds"

export type SearchFunction<
    Schema,
    Searches,
    VFields,
    IdField extends string,
    ValidationError,
> = <const Params extends SearchParams<Searches, VFields, IdField>>(
    p: Params,
) => Promise<
    Ref<ReturnTypeFor<Schema, VFields, Params, ValidationError> | MoxCacheError>
>

export const createSearchFunction = (collectionName: string) => {
    return async (params: Record<string, unknown>) => {
        const cache = getCache()
        const errorMultiplexer = createErrorMultiplexer()
        const ctx = createCacheContext(cache, errorMultiplexer)

        const finalObject: Ref<Record<string, unknown> | null> = ref(null)

        try {
            const { searchParams, extras } = paramsToSearchParamsAndExtras(
                ctx,
                collectionName,
                params,
            )

            await search(
                ctx,
                collectionName,
                searchParams,
                extras,
                (value) => (finalObject.value = value),
            )
        } catch (e: unknown) {
            errorMultiplexer.register(anyToCacheError(e))
        }

        return computed(() => {
            const error = errorMultiplexer.errorRef.value
            if (error) return error

            const finalObjectValue = finalObject.value
            if (finalObjectValue === null) {
                return new InternalError(
                    "final object must not be null when no error registered",
                )
            }

            return finalObjectValue
        })
    }
}

export const search = async (
    ctx: CacheContext,
    collectionName: string,
    searchParams: Record<string, unknown>,
    extras: Record<string, unknown>,
    onDone: (object: Record<string, unknown>) => void,
): Promise<void> => {
    const { collectionStore } = ctx.getCollectionStore(collectionName)

    const maybeRefId =
        "searchBy" in searchParams
            ? await getIdFor(
                  ctx,
                  collectionName,
                  searchParams.searchBy as string,
                  searchParams,
                  extras,
              )
            : (searchParams[collectionStore.idField] as string)

    // watch with error handling params to id association
    await ctx.watch(maybeRefId, async (id, idCtx) => {
        // if the id is null, it means that the record have been
        // search by a custom search and like the ref returned by
        // getIdFor is mandatory not null at first (NotFoundError throwned)
        // then the search params to id association have been
        // set to null, mandatory by a record unstored
        if (id === null) {
            throw new NotFoundError(
                `record from collection ${collectionName} searched with ` +
                    `by ${JSON.stringify(searchParams)} have been unstored`,
            )
        }

        // try get the record from the store
        let storedRecord = collectionStore.index.get(id)

        // fetch the actual record by id
        if (storedRecord === undefined) {
            // call provided search function
            const ress = await safeExecuteProvidedFunction(
                ctx,
                collectionName,
                "search by id",
                () => collectionStore.fetch({ id }, extras),
            )

            if (!ress)
                throw new NotFoundError(
                    `unable to find ${collectionName} record (searching by id)`,
                )

            // store returned records
            if (ress.provides) handleProvides(ctx, ress.provides)
            storedRecord = store(ctx, collectionName, ress.record)
        }

        // storedRecord can now not be undefined
        const recordRef = storedRecord as ShallowRef<Record<
            string,
            unknown
        > | null>

        // watch with error handling record changes
        await idCtx.watch(recordRef, async (recordValue, recordCtx) => {
            if (recordValue === null)
                throw new NotFoundError(
                    `record from collection ${collectionName} ` +
                        "searched by id have been unstored",
                )

            const decoratedRecord = decorateRecord(
                ctx,
                collectionName,
                recordValue,
            )

            const vFiledPromises: Promise<void>[] = []
            for (const vFieldName of Object.keys(collectionStore.vFields)) {
                const withifyKey = withify(vFieldName)
                const subExtra = extras[withifyKey]
                if (!subExtra) continue

                vFiledPromises.push(
                    applyVField(
                        recordCtx,
                        collectionName,
                        vFieldName,
                        decoratedRecord,
                        typeof subExtra == "boolean"
                            ? {}
                            : (subExtra as Record<string, unknown>),
                    ),
                )
            }

            await Promise.all(vFiledPromises)
            onDone(decoratedRecord)
        })
    })
}

/**
 * find the id of the record search by the *search method*
 * @param ctx cache context
 * @param collectionName the collection name
 * @param searchMethod the search method name
 * @param searchParams an object consisting of the search params
 * @param extras an object with *withified* vfields key representing the associations needed at the end
 * @returns the id of the record
 * @throws CacheError if something went wrong
 */
export const getIdFor = async (
    ctx: CacheContext,
    collectionName: string,
    searchMethod: string,
    searchParams: object,
    extras: object,
) => {
    const { collectionStore, searchStore } = ctx.getSearchStore(
        collectionName,
        searchMethod,
    )

    // get a string representation of the search
    // params, to be able to cache the result
    const paramsKey = stableStringify(searchParams)

    // if search params already exists
    // in cache, return the cached id
    const result = searchStore.index.get(paramsKey)
    if (result) {
        return result
    }

    // call provided search function
    const ress = await safeExecuteProvidedFunction(
        ctx,
        collectionName,
        `search by ${searchMethod}`,
        () => searchStore.search(searchParams, extras),
    )

    if (!ress)
        throw new NotFoundError(
            `unable to find ${collectionName} record (searching by ${searchMethod})`,
        )

    // store returned records
    if (ress.provides) handleProvides(ctx, ress.provides)
    store(ctx, collectionName, ress.record)

    // store params to id association
    const searchedRecordId = (ress.record as Record<string, string>)[
        collectionStore.idField
    ]!
    const idRef = shallowRef<string | null>(searchedRecordId)
    searchStore.index.set(paramsKey, idRef)
    return idRef
}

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
import { applyVField } from "../vfields"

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
                false,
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
    onDone: (object: Record<string, unknown> | null) => void,
    nullable: boolean,
): Promise<void> => {
    const { collectionStore } = ctx.getCollectionStore(collectionName)

    let maybeRefId
    if ("searchBy" in searchParams) {
        const params = { ...searchParams }
        delete params.searchBy
        maybeRefId = await getIdFor(
            ctx,
            collectionName,
            searchParams.searchBy as string,
            params,
            extras,
            nullable,
        )
    } else {
        maybeRefId = searchParams[collectionStore.idField] as string
    }

    // watch with error handling params to id association
    await ctx.watch(maybeRefId, async (id, idCtx) => {
        if (!id) {
            if (nullable) return onDone(null)
            // if the id is null, it means that the record have been
            // search by a custom search and like the ref returned by
            // getIdFor is mandatory not null at first if not nullable
            // (NotFoundError throwned) then the search params to
            // id association have been set to null,
            // mandatory by a record unstored
            throw new NotFoundError("record have been unstored")
        }

        // try get the record from the store
        let storedRecord = collectionStore.index.get(id)

        // fetch the actual record by id
        if (storedRecord === undefined) {
            // call provided search function
            const ress = await safeExecuteProvidedFunction(
                ctx,
                "search by id",
                () => collectionStore.fetch({ id }, extras),
            )

            if (!ress) {
                throw new NotFoundError("record not found (searching by 'id')")
            }

            // store returned records
            if (ress.provides) await handleProvides(ctx, ress.provides)
            storedRecord = await store(ctx, collectionName, ress.record)
        }

        // storedRecord can now not be undefined
        const recordRef = storedRecord as ShallowRef<Record<
            string,
            unknown
        > | null>

        // watch with error handling record changes
        await idCtx.watch(recordRef, async (recordValue, recordCtx) => {
            if (recordValue === null) {
                throw new NotFoundError("record have been unstored")
            }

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
    nullable: boolean,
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
        `search by ${searchMethod}`,
        () => searchStore.search(searchParams, extras),
    )

    let id: string | null
    if (!ress) {
        if (!nullable) {
            throw new NotFoundError(
                `record not found (searching by '${searchMethod}')`,
            )
        }

        // store null in order to reactivly
        // update null value on later fetch
        id = null
    } else {
        // store returned records
        if (ress.provides) await handleProvides(ctx, ress.provides)
        await store(ctx, collectionName, ress.record)

        // store params to id association
        id = (ress.record as Record<string, string>)[collectionStore.idField]!
    }

    const idRef = shallowRef<string | null>(id)
    searchStore.index.set(paramsKey, idRef)
    return idRef
}

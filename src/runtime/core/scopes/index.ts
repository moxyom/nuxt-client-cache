import { computed, ref, shallowRef, type Ref } from "vue"
import type { VFieldsParams } from "../vfields/inference"
import type { ReturnTypeFor } from "../collections/records"
import { decorateScope, type ScopeFunctions } from "./decoration"
import type { MoxCacheError } from "../errors/public"
import { getCache } from "../helpers/cache-provider"
import { anyToCacheError, createErrorMultiplexer } from "../errors/multiplexer"
import { createCacheContext, type CacheContext } from "../helpers/context"
import { paramsToSearchParamsAndExtras, stableStringify } from "../helpers"
import { InternalError, NotFoundError } from "../errors/internal"
import { safeExecuteProvidedFunction } from "../errors/safe-execution"
import { handleProvides } from "../records/store"
import { search } from "../searches"

export type ScopeAccessFunction<ScopeParams, Schema, VFields, ValidationError> =
    <Params extends ScopeParams & VFieldsParams<VFields>>(
        p: Params,
    ) => Promise<
        Ref<
            | (ReturnTypeFor<Schema, VFields, Params, ValidationError>[] &
                  ScopeFunctions)
            | MoxCacheError
        >
    >

export const createScopeAccessFunction = (
    collectionName: string,
    scopeName: string,
) => {
    return async (params: Record<string, unknown>) => {
        const cache = getCache()
        const errorMultiplexer = createErrorMultiplexer()
        const ctx = createCacheContext(cache, errorMultiplexer)

        const finalScope: Ref<Record<string, unknown>[] | null> = ref(null)

        try {
            const { searchParams, extras } = paramsToSearchParamsAndExtras(
                ctx,
                collectionName,
                params,
            )

            await scopeAccess(
                ctx,
                collectionName,
                scopeName,
                searchParams,
                extras,
                (value) => (finalScope.value = value),
                false,
            )
        } catch (e: unknown) {
            errorMultiplexer.register(anyToCacheError(e))
        }

        return computed(() => {
            const error = errorMultiplexer.errorRef.value
            if (error) return error

            const finalScopeValue = finalScope.value
            if (finalScopeValue === null) {
                return new InternalError(
                    "final object must not be null when no error registered",
                )
            }

            return finalScopeValue
        })
    }
}

export const scopeAccess = async (
    ctx: CacheContext,
    collectionName: string,
    scopeName: string,
    searchParams: Record<string, unknown>,
    extras: Record<string, unknown>,
    onDone: (object: Record<string, unknown>[] | null) => void,
    nullable: boolean,
) => {
    const prefetch = 12
    const { collectionStore, scopeStore } = ctx.getScopeStore(
        collectionName,
        scopeName,
    )

    const searchParamsStr = stableStringify(searchParams)
    let scopeEntry = scopeStore.perParams.get(searchParamsStr)

    let initNeeded: boolean
    if (!scopeEntry) {
        scopeEntry = {
            ids: shallowRef([]),
            status: ref("loading"),
            nextStatusOnDone: "incomplete",
        }

        scopeStore.perParams.set(searchParamsStr, scopeEntry)
        initNeeded = true
    } else {
        // if not found occurs with a nullable, to keep
        // reactivity entry is stored with status not found.
        // So when another scope access is asked, refetch
        if (scopeEntry.status.value == "not-found") {
            scopeEntry.status.value = "loading"
            initNeeded = true
        } else {
            initNeeded = false
        }
    }

    if (initNeeded) {
        const searchFn = scopeStore.fetchAll
            ? () => scopeStore.fetchAll!(searchParams, extras)
            : () => scopeStore.fetchRange!(0, prefetch, searchParams, extras)

        const ress = await safeExecuteProvidedFunction(
            ctx,
            `search ${scopeName} scope ids`,
            searchFn,
        )

        if (!ress) {
            if (!nullable) {
                // if init needed because of nullable, reset status to not-found
                if (scopeEntry) scopeEntry.status.value = "not-found"
                throw new NotFoundError(
                    `records from scope '${scopeName}' not found (searching with '${searchParamsStr}')`,
                )
            }

            // store the scope as not found in order to
            // reactivly update null value on later fetch
            scopeEntry.nextStatusOnDone = "not-found"
        } else {
            if (ress.provides) await handleProvides(ctx, ress.provides)

            const complete = scopeStore.fetchAll || ress.ids.length < prefetch
            scopeEntry.nextStatusOnDone = complete ? "complete" : "incomplete"
            scopeEntry.ids.value = ress.ids
        }
    }

    // watch status to catch errors when fetchNext is called
    await ctx.watch(scopeEntry!.status, async (status) => {
        if (status == "not-found" && !nullable) {
            throw new NotFoundError(
                `records from scope '${scopeName}' not found (searching with '${searchParamsStr}')`,
            )
        }
    })

    await ctx.watchList({
        from: scopeEntry!.ids,
        onDone: (buildedList) => {
            // update status only when every record is fetched
            // to know what status to set, nextStatusOnDone
            // can be set from fetchNext or scopeAccess
            scopeEntry.status.value = scopeEntry.nextStatusOnDone

            // if not nullable, error will be thrown in status watch
            // so if status is not found, return null
            if (scopeEntry.status.value == "not-found" && nullable) {
                return onDone(null)
            }

            const decoratedScope = decorateScope(
                ctx,
                collectionName,
                scopeName,
                searchParams,
                extras,
                buildedList,
            ) as Record<string, unknown>[]

            onDone(decoratedScope)
        },
        map: async (id: string, itemCtx) => {
            const itemRef = ref<unknown>(null)
            await search(
                itemCtx,
                collectionName,
                { [collectionStore.idField]: id },
                extras,
                (value) => (itemRef.value = value),
                false,
            )

            return itemRef
        },
    })
}

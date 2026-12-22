import type { Ref } from "vue"
import type { CacheContext } from "../helpers/context"
import { stableStringify } from "../helpers"
import { InternalError } from "../errors/internal"
import { safeExecuteProvidedFunction } from "../errors/safe-execution"
import { handleProvides } from "../records/store"

export interface ScopeFunctions {
    status(): Ref<"incomplete" | "loading" | "complete" | "not-found">
    fetchNext(n: number): Promise<void>
}

export const decorateScope = <Schema>(
    ctx: CacheContext,
    collectionName: string,
    scopeName: string,
    searchParams: Record<string, unknown>,
    extras: Record<string, unknown>,
    list: Schema[],
) => {
    const { scopeStore } = ctx.getScopeStore(collectionName, scopeName)
    const searchParamsStr = stableStringify(searchParams)
    const scopeEntry = scopeStore.perParams.get(searchParamsStr)
    if (!scopeEntry) {
        throw new InternalError(
            `unable to find scope entry for collection '"${collectionName}"' ` +
                `scope '${scopeName}' and params ${searchParamsStr} in decorateList`,
        )
    }

    Object.assign(list, {
        status: () => scopeEntry.status,
        fetchNext: async (n: number) => {
            if (scopeEntry.status.value != "incomplete") return
            if (!scopeStore.fetchRange) {
                throw new InternalError(
                    `no fetchRange function for collection '${collectionName}' ` +
                        `scope '${scopeName}' and search params ${searchParamsStr} ` +
                        "while status is incomplete",
                )
            }

            scopeEntry.status.value = "loading"
            const idNumber = scopeEntry.ids.value.length
            const ress = await safeExecuteProvidedFunction(
                ctx,
                `search ${scopeName} scope ids`,
                () => {
                    return scopeStore.fetchRange!(
                        idNumber,
                        idNumber + n,
                        searchParams,
                        extras,
                    )
                },
            )

            if (!ress) {
                scopeEntry.nextStatusOnDone = "not-found"
                return
            }

            if (ress.provides) await handleProvides(ctx, ress.provides)
            scopeEntry.ids.value = [...scopeEntry.ids.value, ...ress.ids]

            if (ress.ids.length < n) scopeEntry.nextStatusOnDone = "complete"
            else scopeEntry.nextStatusOnDone = "incomplete"
        },
    })

    return list
}

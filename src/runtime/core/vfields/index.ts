import { ConfigurationError } from "../errors/internal"
import type { CacheContext } from "../helpers/context"
import { scopeAccess } from "../scopes"
import { search } from "../searches"

export const applyVField = async <Schema>(
    ctx: CacheContext,
    collectionName: string,
    vFieldName: string,
    record: Schema,
    subExtra: Record<string, unknown>,
) => {
    const { vFieldStore } = ctx.getVFieldStore(collectionName, vFieldName)
    const vFieldCollectionName = vFieldStore.collection()

    const onDone = (vFieldValue: unknown) => {
        ;(record as Record<string, unknown>)[vFieldName] = vFieldValue
    }

    await ctx.sufixSubErrorsWith(vFieldName, async (sufixedCtx) => {
        const params = vFieldStore.toParams(record)
        if (!params) {
            if (vFieldStore.nullable) return onDone(null)
            throw new ConfigurationError(
                "toParams function returned null while field isn't nullable",
            )
        }

        if (typeof vFieldStore.scope == "string") {
            await scopeAccess(
                sufixedCtx,
                vFieldCollectionName,
                vFieldStore.scope,
                params as Record<string, unknown>,
                subExtra,
                onDone,
                vFieldStore.nullable,
            )
        } else {
            await search(
                sufixedCtx,
                vFieldCollectionName,
                params as Record<string, unknown>,
                subExtra,
                onDone,
                vFieldStore.nullable,
            )
        }
    })
}

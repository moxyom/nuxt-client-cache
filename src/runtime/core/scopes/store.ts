import type { Ref, ShallowRef } from "vue"
import type { ProvidesRecord } from "../helpers"

export interface CacheScopeDefinition<Schema> {
    isIncluded: (object: Schema, params: unknown) => boolean | null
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

export type CacheScopeStore<Schema> = CacheScopeDefinition<Schema> & {
    perParams: Map<
        string,
        {
            ids: ShallowRef<string[]>
            status: Ref<"incomplete" | "loading" | "complete" | "not-found">
        }
    >
}

export const createScopeStoreFrom = (
    definition: CacheScopeDefinition<unknown>,
): CacheScopeStore<unknown> => ({
    ...definition,
    perParams: new Map(),
})

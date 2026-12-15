import type { ProvidesRecord } from "../../helpers"

type FetchRangeFunction<ScopeParams> = {
    fetchRange: (
        start: number,
        end: number,
        params: ScopeParams,
        extra: object,
    ) => Promise<{
        ids: string[]
        provides?: ProvidesRecord
    } | null>
}

type FetchAllFunction<ScopeParams> = {
    fetchAll: (
        params: ScopeParams,
        extra: object,
    ) => Promise<{
        ids: string[]
        provides?: ProvidesRecord
    } | null>
}

export type ScopeOptions<Schema, ScopeParams> = {
    isIncluded: (object: Schema, params: ScopeParams) => boolean | null
} & (FetchRangeFunction<ScopeParams> | FetchAllFunction<ScopeParams>)

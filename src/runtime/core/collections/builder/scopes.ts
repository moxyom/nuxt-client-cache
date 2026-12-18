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

type FetchFunction<ScopeParams> =
    FetchRangeFunction<ScopeParams> | FetchAllFunction<ScopeParams>

type EmptyObjectOr<T> = T | { [K in keyof T]?: never }

export type ScopeOptions<Schema, ScopeParams> = FetchFunction<ScopeParams> &
    EmptyObjectOr<{
        insertIf: (object: Schema, params: ScopeParams) => boolean
        orderedBy: (o1: Schema, o2: Schema) => number
    }>

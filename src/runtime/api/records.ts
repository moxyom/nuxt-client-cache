/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ReturnTypeFor } from "../core/collections/records"
import type { ScopeFunctions } from "../core/scopes/decoration"
import type { SearchFunction } from "../core/searches"
import type { VFieldsParams } from "../core/vfileds/inference"

type UnwrapParamsForVField<Collection> = Collection extends {
    search: SearchFunction<any, infer _, infer VFields, infer _, any>
}
    ? VFieldsParams<VFields>
    : never

export type RecordFor<
    Collection,
    Params extends UnwrapParamsForVField<Collection> = never,
> = Collection extends {
    search: SearchFunction<
        infer Schema,
        infer _,
        infer VFields,
        infer _,
        infer ValidationError
    >
}
    ? ReturnTypeFor<Schema, VFields, Params, ValidationError>
    : never

export type AnyScope = ScopeFunctions

export type ScopeFor<
    Collection,
    Params extends UnwrapParamsForVField<Collection> = never,
> = RecordFor<Collection, Params>[] & ScopeFunctions

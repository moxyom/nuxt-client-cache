import type { Collection } from ".."
import type { NullableOr } from "../records"

type SearchOptions<Schema, FSearches, Nullable> = {
    [K in keyof FSearches]: {
        searchBy: K & string
        with: (o: Schema) => FSearches[K] | NullableOr<Nullable>
    }
}[keyof FSearches]

type ForeignOption<Schema, Nullable> = {
    foreign: (o: Schema) => string | NullableOr<Nullable>
}

type VirtualFieldFromOption<
    FSchema,
    FSearches,
    FVFields,
    FScopes,
    FValidationError,
    Nullable,
> = {
    from: Collection<
        FSchema,
        FSearches,
        FVFields,
        FScopes,
        string,
        unknown,
        FValidationError
    >
    nullable?: Nullable
}

export type VirtualFieldRecordOptions<
    Schema,
    FSchema,
    FSearches,
    FVFields,
    FScopes,
    FValidationError,
    Nullable,
> = VirtualFieldFromOption<
    FSchema,
    FSearches,
    FVFields,
    FScopes,
    FValidationError,
    Nullable
> &
    (
        | ForeignOption<Schema, Nullable>
        | SearchOptions<Schema, FSearches, Nullable>
    )

export type VirtualFieldScopeOptions<
    Schema,
    FSchema,
    FSearches,
    FVFields,
    FScopes,
    FValidationError,
    Nullable,
> = VirtualFieldFromOption<
    FSchema,
    FSearches,
    FVFields,
    FScopes,
    FValidationError,
    Nullable
> &
    {
        [S in keyof FScopes]: {
            scope: S & string
            with: (o: Schema) => FScopes[S]
        }
    }[keyof FScopes]

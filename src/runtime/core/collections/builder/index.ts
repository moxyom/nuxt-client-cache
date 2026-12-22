/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-object-type */

import { createCollection, type Collection } from ".."
import { ConfigurationError, InternalError } from "../../errors/internal"
import type { ProvidesRecord } from "../../helpers"
import {
    registerDefinition,
    type CacheCollectionDefinition,
} from "../definition"
import type { ScopeOptions } from "./scopes"
import type {
    VirtualFieldRecordOptions,
    VirtualFieldScopeOptions,
} from "./vfields"

class CollectionBuilder<
    Schema extends Record<string, unknown>,
    Searches = {},
    VFields = {},
    Scopes = {},
    IdField extends string = "id",
    CustomMethodes = {},
    ValidationError = never,
> {
    private definition: CacheCollectionDefinition<Schema>
    private collectionName: string

    constructor(
        name: string,
        fetch: (query: { id: string } & object) => Promise<{
            record: Schema
            provides?: ProvidesRecord
        } | null>,
    ) {
        this.collectionName = name
        this.definition = {
            fetch,
            validationFunction: () => null,
            idField: "id",
            customFunctions: {},
            searches: {},
            vFields: {},
            scopes: {},
        }
    }

    withIdField<NewIdField extends keyof Schema & string>(idField: NewIdField) {
        this.definition.idField = idField
        return this as CollectionBuilder<
            Schema,
            Searches,
            VFields,
            Scopes,
            NewIdField,
            CustomMethodes,
            ValidationError
        >
    }

    validateWith<NewValidationError>(
        validationFunction: (o: Schema) => NewValidationError | null,
    ) {
        this.definition.validationFunction = validationFunction as any
        return this as CollectionBuilder<
            Schema,
            Searches,
            VFields,
            Scopes,
            IdField,
            CustomMethodes,
            NewValidationError
        >
    }

    withSearch<const Name extends string, const Params>(
        name: Name,
        search: (
            query: Params,
            extra: object,
        ) => Promise<{
            record: Schema
            provides?: Record<string, object[]>
        } | null>,
        ...args: Params extends Pick<Schema, Name>
            ? [perParams?: (o: Schema) => Params | null]
            : [perParams: (o: Schema) => Params | null]
    ) {
        const toParams = args[0]
        this.definition.searches[name] = {
            search,
            toParams:
                toParams == undefined ? (o) => ({ [name]: o[name] }) : toParams,
        }

        return this as CollectionBuilder<
            Schema,
            Searches & { [k in Name]: Params },
            VFields,
            Scopes,
            IdField,
            CustomMethodes,
            ValidationError
        >
    }

    withVirtualField<
        const Name extends string,
        const FSchema,
        const FSearches,
        const FVFields extends Record<string, any>,
        const FScopes,
        const FValidationError,
        const Nullable extends boolean = false,
    >(
        name: Name,
        opt: VirtualFieldRecordOptions<
            Schema,
            FSchema,
            FSearches,
            FVFields,
            FScopes,
            FValidationError,
            Nullable
        >,
    ): CollectionBuilder<
        Schema,
        Searches,
        VFields & {
            [k in Name]: {
                fSchema: FSchema
                fVFields: FVFields
                fValidationError: FValidationError
                isScope: false
                nullable: Nullable
            }
        },
        Scopes,
        IdField,
        CustomMethodes,
        ValidationError
    >

    withVirtualField<
        const Name extends string,
        const FSchema,
        const FSearches,
        const FVFields,
        const FScopes,
        const FValidationError,
        const Nullable extends boolean = false,
    >(
        name: Name,
        opt: VirtualFieldScopeOptions<
            Schema,
            FSchema,
            FSearches,
            FVFields,
            FScopes,
            FValidationError,
            Nullable
        >,
    ): CollectionBuilder<
        Schema,
        Searches,
        VFields & {
            [k in Name]: {
                fSchema: FSchema
                fVFields: FVFields
                fValidationError: FValidationError
                isScope: true
                nullable: Nullable
            }
        },
        Scopes,
        IdField,
        CustomMethodes,
        ValidationError
    >

    withVirtualField<
        const Name extends string,
        const FSchema,
        const FSearches,
        const FVFields,
        const FScopes,
        const IsScope,
        const FValidationError,
        const Nullable extends boolean,
    >(
        name: Name,
        opt:
            | VirtualFieldRecordOptions<
                  Schema,
                  FSchema,
                  FSearches,
                  FVFields,
                  FScopes,
                  FValidationError,
                  Nullable
              >
            | VirtualFieldScopeOptions<
                  Schema,
                  FSchema,
                  FSearches,
                  FVFields,
                  FScopes,
                  FValidationError,
                  Nullable
              >,
    ) {
        // wrap foreign collection name access in a function to allow cyclic importation
        const collection = () => (opt.from as any)._name
        const nullable: boolean = opt.nullable || false

        let entry: {
            collection: () => string
            scope?: string
            toParams: (o: Schema) => object
            nullable: boolean
        }

        if ("scope" in opt) {
            entry = {
                collection,
                scope: opt.scope,
                toParams: opt.with as any,
                nullable,
            }
        } else if ("searchBy" in opt) {
            entry = {
                collection,
                toParams: (o) => ({ searchBy: opt.searchBy, ...opt.with(o) }),
                nullable,
            }
        } else if ("foreign" in opt) {
            const fIdField = (opt.from as any)._idField as string

            entry = {
                collection,
                toParams: (o) => ({ [fIdField]: opt.foreign(o) }),
                nullable,
            }
        } else {
            throw new ConfigurationError(
                `wrong configuration of virtualFields ${name}`,
            )
        }

        this.definition.vFields[name] = entry
        return this as CollectionBuilder<
            Schema,
            Searches,
            VFields & {
                [k in Name]: {
                    fSchema: FSchema
                    fVFields: FVFields
                    fValidationError: FValidationError
                    isScope: IsScope
                    nullable: Nullable
                }
            },
            Scopes,
            IdField,
            CustomMethodes,
            ValidationError
        >
    }

    withScope<const Name extends string, const ScopeParams>(
        name: Name,
        opt: ScopeOptions<Schema, ScopeParams>,
    ) {
        const optAny = opt as any
        if (!optAny.insertIf) optAny.insertIf = () => false
        if (!optAny.orderedBy) {
            optAny.orderedBy = () => {
                throw new InternalError("orderedBy should never be called")
            }
        }

        this.definition.scopes[name] = optAny
        return this as CollectionBuilder<
            Schema,
            Searches,
            VFields,
            Scopes & { [k in Name]: ScopeParams },
            IdField,
            CustomMethodes,
            ValidationError
        >
    }

    build() {
        // register a collection definition that will be
        // transform to actual cache at each request
        registerDefinition(this.collectionName, this.definition)

        return createCollection<Schema>(
            this.collectionName,
            this.definition,
        ) as Collection<
            Schema,
            Searches,
            VFields,
            Scopes,
            IdField,
            CustomMethodes,
            ValidationError
        >
    }
}

export const defineCollection = <Schema extends Record<string, any>>(
    name: string,
    fetch: (query: { id: string } & object) => Promise<{
        record: Schema
        provides?: ProvidesRecord
    } | null>,
) => new CollectionBuilder(name, fetch)

export const shallowCollection = <Schema, IdField extends string = "id">(
    name: string,
    opt?: { idField: IdField },
): Collection<Schema, Record<string, unknown>, {}, {}, IdField, {}, never> => {
    return {
        _name: name,
        _idField: opt ? opt.idField : "id",
    } as any as Collection<
        Schema,
        Record<string, unknown>,
        {},
        {},
        IdField,
        {},
        never
    >
}

import type { ObjectFunctions } from "../records/decoration"
import type { ScopeFunctions } from "../scopes/decoration"
import type { VFieldEntry } from "../vfields/inference"

/* eslint-disable @typescript-eslint/no-explicit-any */
type Overwrite<T, U> = Omit<T, keyof U> & U

export type NullableOr<Nullable> = Nullable extends true
    ? null | undefined
    : never

// transform with query to actual response
export type ReturnTypeFor<
    Schema,
    VFields,
    Params,
    ValidationError,
    Depth extends any[] = [],
> = Depth["length"] extends 6
    ? Schema & ObjectFunctions<Schema, ValidationError> // limit to 6 recurtion
    : Overwrite<
          Schema & ObjectFunctions<Schema, ValidationError>,
          {
              [
                  VFName in keyof VFields as `with${Capitalize<VFName & string>}` extends keyof Params
                      ? Params[`with${Capitalize<VFName & string>}` &
                            keyof Params] extends false
                          ? never
                          : VFName
                      : never // only keep VFields keys that are in Params (withified)
              ]: VFields[VFName] extends VFieldEntry<
                  infer FSchema,
                  infer FVFields,
                  infer FValidationError,
                  infer IsScope,
                  infer Nullable
              >
                  ? `with${Capitalize<VFName & string>}` extends keyof Params // for TS safety
                      ? | ((
                              Params[`with${Capitalize<VFName & string>}` &
                                  keyof Params] extends true
                                  ? // if only true, foreing with functions
                                    FSchema &
                                        ObjectFunctions<
                                            FSchema,
                                            FValidationError
                                        >
                                  : // otherwise schema recurcivlty in ReturnTypeFor
                                    ReturnTypeFor<
                                        FSchema,
                                        FVFields,
                                        Params[`with${Capitalize<VFName & string>}`],
                                        FValidationError,
                                        [...Depth, any]
                                    >
                          ) extends infer Result
                              ? IsScope extends true
                                  ? Result[] & ScopeFunctions
                                  : Result
                              : never)
                        | NullableOr<Nullable>
                      : never
                  : never
          }
      >

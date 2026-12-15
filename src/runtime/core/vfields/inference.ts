/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * This interface's only purpuse is to simplify **type inference**,
 * there will will be **no real js object implementing it**
 *
 * Generics names `VFields` are intended to extends `Record<string, VFieldEntry>`
 * but don't in order to **keep type details**
 */
export interface VFieldEntry<
    FSchema,
    FVFields,
    FValidationError,
    IsScope,
    Nulable,
> {
    fSchema: FSchema
    fVFields: FVFields
    fValidationError: FValidationError
    isScope: IsScope
    nullable: Nulable
}

/**
 * Part of the params that correspond to virtual fields
 *
 * Exemple :
 * ```ts
 * // with PostVFieldEntry a VFieldEntry
 * const params: VFieldsParams<{ posts: PostVFieldEntry }> = {
 *     withPosts: true
 * }
 * ```
 */
export type VFieldsParams<VFields> = {
    [K in keyof VFields as `with${Capitalize<K & string>}`]?:
        | boolean
        | (VFields[K] extends VFieldEntry<any, infer FVFields, any, any, any>
              ? VFieldsParams<FVFields>
              : VFields[K])
}

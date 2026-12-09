import type { VFieldsParams } from "../vfileds/inference"

/**
 * regroupe both **params for virtual fields** and
 * search **data needed to find a record**
 */
export type SearchParams<Searches, VFields, IdField extends string> = (
    | { [k in IdField]: string }
    | { [K in keyof Searches]: { searchBy: K } & Searches[K] }[keyof Searches]
) &
    VFieldsParams<VFields>

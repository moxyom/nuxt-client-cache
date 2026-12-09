import type { Ref } from "vue"

export interface EditableFunctions<ErrorType> {
    valid(): Ref<boolean>
    errors(): Ref<ErrorType | null>
    commit(): Promise<void>
}

export const createEditable = <Schema>(
    _collectionName: string,
    _record: Schema,
) => {
    throw "Not yet implemented"
}

export const createCreateEditableFunction = <Schema>(
    _collectionName: string,
) => {
    return (_defaultObject: Schema) => {
        throw "Not yet implemented"
    }
}

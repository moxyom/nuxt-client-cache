import { shallowReactive, type Reactive } from "vue"
import type { CacheError } from "../errors/internal"
import type { EditableFunctions } from "./editable"
import type { CacheContext } from "../helpers/context"
import { createReloadFunction } from "./reload"

export interface ObjectFunctions<Schema, ValidationError> {
    reload(): Promise<true | CacheError>
    createEditadble(): Reactive<Schema & EditableFunctions<ValidationError>>
}

export const decorateRecord = <Schema>(
    ctx: CacheContext,
    collectionName: string,
    record: Schema,
) => {
    const { collectionStore } = ctx.getCollectionStore(collectionName)

    const decoratedRecord = structuredClone(record) as Schema &
        ObjectFunctions<Schema, unknown>
    const id = (decoratedRecord as Record<string, string>)[
        collectionStore.idField
    ]!

    decoratedRecord.reload = createReloadFunction(collectionName, id)
    // decorateRecord.createEditadble = () => createEditable(collectionName, structuredClone(record))

    return shallowReactive(decoratedRecord)
}

export interface CacheVFieldDefinition<Schema> {
    collection: () => string
    scope?: string
    toParams: (o: Schema) => object | null
    nullable: boolean
}

export type CacheVFieldStore<Schema> = CacheVFieldDefinition<Schema>

export const createVFieldStoreFrom = (
    definition: CacheVFieldDefinition<unknown>,
): CacheVFieldStore<unknown> => {
    const collectionName = definition.collection()
    return {
        ...definition,
        collection: () => collectionName,
    }
}

import { mocked as userMocked, UserCache } from "./users"
import { mocked as noteMocked, NoteCache } from "./notes"
import { mocked as directoryMocked, DirectoryCache } from "./directories"
import {
    collectionDefinitions,
    type CacheCollectionDefinition,
} from "~/src/runtime/core/collections/definition"

// empty collectionDefinitions for other
const datasetDefinition: Record<string, CacheCollectionDefinition<unknown>> = {}
Object.keys(collectionDefinitions).forEach((key) => {
    datasetDefinition[key] = collectionDefinitions[key]!
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete collectionDefinitions[key]
})

export const notesDataset = {
    definitions: datasetDefinition,
    collections: {
        UserCache,
        NoteCache,
        DirectoryCache,
    },
    mocked: {
        ...userMocked,
        ...noteMocked,
        ...directoryMocked,
    },
}

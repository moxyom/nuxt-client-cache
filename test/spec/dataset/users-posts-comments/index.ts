import { mocked as userMocked, userCollection } from "./users"
import { mocked as postMocked, postCollection } from "./posts"
import { mocked as commentMocked, commentCollection } from "./comments"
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

export const usersPostsCommentsDataset = {
    definitions: datasetDefinition,
    collections: {
        userCollection,
        postCollection,
        commentCollection,
    },
    mocked: {
        ...userMocked,
        ...postMocked,
        ...commentMocked,
    },
}

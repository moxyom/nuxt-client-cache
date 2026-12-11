import { defineNuxtPlugin } from "#app"
import { collectionDefinitions } from "./core/collections/definition"
import {
    createCollectionStoreFrom,
    type CacheCollectionStore,
} from "./core/collections/store"

export default defineNuxtPlugin(() => {
    // create store from définission
    const store: Record<string, CacheCollectionStore<unknown>> = {}
    for (const [name, definition] of Object.entries(collectionDefinitions)) {
        store[name] = createCollectionStoreFrom(definition)
    }

    return {
        provide: {
            moxClientCache: store,
        },
    }
})

declare module "#app" {
    interface NuxtApp {
        $moxClientCache: Record<string, CacheCollectionStore<unknown>>
    }
}

declare module "vue" {
    interface ComponentCustomProperties {
        $moxClientCache: Record<string, CacheCollectionStore<unknown>>
    }
}

import { vi } from "vitest"
import { decodeIdNumber, idsMatching } from "./helpers"
import { defineCollection } from "~/src/runtime/core/collections/builder"
import { NoteCache } from "./notes"

export interface Directory {
    id: string
    name: string
}

export const findDirectoryById = vi.fn(async (query: { id: string }) => {
    const idNumber = decodeIdNumber(query.id, "directory")
    if (Number.isNaN(idNumber) || idNumber >= 10) return null

    return {
        record: { id: query.id, name: `name of ${idNumber}` } as Directory,
    }
})

export const directoryAll = vi.fn(async () => {
    return {
        ids: idsMatching(0, 10, {
            prefix: "user",
            max: 10,
            cond: () => true,
        }),
    }
})

export const DirectoryCache = defineCollection<Directory>(
    "directories",
    findDirectoryById,
)
    .withVirtualField("notes", {
        from: NoteCache,
        scope: "whereDirectory",
        with: (c) => ({ id: c.id }),
    })
    .withScope("all", { fetchAll: directoryAll })
    .build()

export const mocked = {
    findDirectoryById,
}

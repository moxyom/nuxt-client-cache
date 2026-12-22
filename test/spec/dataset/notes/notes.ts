import { vi } from "vitest"
import {
    decodeIdNumber,
    encodeIdNumber,
    idsMatching,
    orderById,
} from "./helpers"
import {
    defineCollection,
    shallowCollection,
} from "~/src/runtime/core/collections/builder"
import type { Directory } from "./directories"
import type { User } from "./users"

export interface Note {
    id: string
    userId: string
    directoryId: string
    content: string
}

const directoryNumberIdFor = (id: number) => id % 10
const directoryIdFor = (id: number) => {
    return encodeIdNumber(directoryNumberIdFor(id), "directory")
}

const userNumberIdFor = (id: number) => id % 5
const userIdFor = (id: number) => {
    return encodeIdNumber(userNumberIdFor(id), "user")
}

export const findNoteById = vi.fn(async (query: { id: string }) => {
    const idNumber = decodeIdNumber(query.id, "note")
    if (Number.isNaN(idNumber) || idNumber >= 1000) return null

    return {
        record: {
            id: query.id,
            userId: userIdFor(idNumber),
            directoryId: directoryIdFor(idNumber),
            content: `content of ${idNumber}`,
        } satisfies Note,
    }
})

export const notesAll = vi.fn(async (start: number, end: number) => {
    return {
        ids: idsMatching(start, end, {
            prefix: "note",
            max: 1000,
            cond: () => true,
        }),
    }
})

export const notesWhereDirectory = vi.fn(
    async (start: number, end: number, query: { id: string }) => {
        return {
            ids: idsMatching(start, end, {
                prefix: "note",
                max: 1000,
                cond: (id) => directoryIdFor(id) == query.id,
            }),
        }
    },
)

export const notesWhereUser = vi.fn(
    async (start: number, end: number, query: { id: string }) => {
        return {
            ids: idsMatching(start, end, {
                prefix: "note",
                max: 1000,
                cond: (id) => userIdFor(id) == query.id,
            }),
        }
    },
)

export const NoteCache = defineCollection<Note>("notes", findNoteById)
    .withVirtualField("directory", {
        from: shallowCollection<Directory>("directories"),
        foreign: (n) => n.directoryId,
    })
    .withVirtualField("user", {
        from: shallowCollection<User>("users"),
        foreign: (n) => n.userId,
    })
    .withScope("whereUser", {
        fetchRange: notesWhereUser,
        insertIf: (note, q) => note.userId == q.id,
        orderedBy: orderById,
    })
    .withScope("whereDirectory", { fetchRange: notesWhereDirectory })
    .withScope("all", { fetchRange: notesAll })
    .build()

export const mocked = {
    findNoteById,
    notesAll,
    notesWhereDirectory,
    notesWhereUser,
}

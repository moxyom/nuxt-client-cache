import { vi } from "vitest"
import { decodeIdNumber, idsMatching } from "./helpers"
import { defineCollection } from "~/src/runtime/core/collections/builder"
import { NoteCache } from "./notes"

export interface User {
    id: string
    name: string
}

export const findUserById = vi.fn(async (query: { id: string }) => {
    const idNumber = decodeIdNumber(query.id, "user")
    if (Number.isNaN(idNumber) || idNumber >= 5) return null

    return {
        record: {
            id: query.id,
            name: `name of ${idNumber}`,
        } satisfies User,
    }
})

export const userAll = vi.fn(async (start: number, end: number) => {
    return {
        ids: idsMatching(start, end, {
            prefix: "user",
            max: 5,
            cond: () => true,
        }),
    }
})
export const UserCache = defineCollection<User>("users", findUserById)
    .withVirtualField("notes", {
        from: NoteCache,
        scope: "whereUser",
        with: (u) => ({ id: u.id }),
    })
    .withScope("all", { fetchRange: userAll })
    .build()

export const mocked = {
    findUserById,
    userAll,
}

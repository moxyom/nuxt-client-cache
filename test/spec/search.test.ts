import { describe, expect } from "vitest"
import { useDataset } from "./dataset"
import { MoxCacheNotFoundError } from "~/src/runtime/api/errors"
import { notesDataset } from "./dataset/notes"
import { useSubject } from "./helpers/subject"

const { it, subject } = useSubject()

describe("search", () => {
    const { NoteCache } = useDataset(notesDataset)

    describe("searching by id", () => {
        describe("with existing id", () => {
            subject(() => NoteCache.search({ id: "note-5" }))

            it("when id exist", async ({ subject }) => {
                expect(subject.value).toMatchObject({
                    id: "note-5",
                    content: "content of 5",
                })
            })
        })

        describe("with non existing id", () => {
            subject(() => NoteCache.search({ id: "__INVALID__" }))

            it("return the right user", async ({ subject }) => {
                expect(subject.value).toBeInstanceOf(MoxCacheNotFoundError)
            })
        })
    })
})

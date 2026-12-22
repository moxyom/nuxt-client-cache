import { describe, expect } from "vitest"
import { useDataset } from "./dataset"
import { notesDataset } from "./dataset/notes"
import { useSubject } from "./helpers/subject"
import { flushPromises } from "./helpers/wait"
import { uniqueIds } from "./helpers"

const { it, subject } = useSubject()

describe("scopes", () => {
    const { NoteCache } = useDataset(notesDataset)

    describe("paginated", () => {
        describe("when no record found", () => {
            subject(() => NoteCache.whereDirectory({ id: "wrong-id" }))

            it("gives empty records", ({ subject }) => {
                expect(subject.value).toHaveLength(0)
            })

            it("have complete status", ({ subject }) => {
                const status = subject.value.status()
                expect(status.value).toBe("complete")
            })
        })

        describe("when record found", () => {
            subject(() => NoteCache.whereDirectory({ id: "directory-1" }))

            it("gives expected records", ({ subject }) => {
                expect(subject.value).toHaveLength(12)
                expect(subject.value[0]).toMatchObject({ id: "note-1" })
            })

            it("have incomplete status", ({ subject }) => {
                const status = subject.value.status()
                expect(status.value).toBe("incomplete")
            })
        })

        describe("calling fetchNext", () => {
            subject(() => NoteCache.whereDirectory({ id: "directory-1" }))

            it.beforeEach(async ({ subject }) => {
                await subject.value.fetchNext(12)
                await flushPromises()
            })

            it("update scope length", async ({ subject }) => {
                expect(subject.value).toHaveLength(24)
                expect(uniqueIds(subject.value)).toHaveLength(24)
                expect(subject.value[0]).toMatchObject({ id: "note-1" })
                expect(subject.value[23]).toMatchObject({ id: "note-231" })
            })

            it("doesn't update status on large scopes", ({ subject }) => {
                const status = subject.value.status()
                expect(status.value).toBe("incomplete")
            })
        })

        describe("calling fetchNext until scope end", () => {
            subject(() => NoteCache.whereDirectory({ id: "directory-1" }))

            it.beforeEach(async ({ subject }) => {
                await subject.value.fetchNext(110)
                await flushPromises()
            })

            it("update scope length", async ({ subject }) => {
                expect(subject.value).toHaveLength(100)
                expect(uniqueIds(subject.value)).toHaveLength(100)
                expect(subject.value[0]).toMatchObject({ id: "note-1" })
                expect(subject.value[99]).toMatchObject({ id: "note-991" })
            })

            it("updates status", ({ subject }) => {
                const status = subject.value.status()
                expect(status.value).toBe("complete")
            })
        })
    })

    describe.skip("non paginated", () => {})

    describe("that accept records insert", () => {
        subject(() => NoteCache.whereUser({ id: "user-0" }))

        describe("on new record is ordered after present ids", () => {
            it.beforeEach(async () => {
                const err = await NoteCache.store({
                    id: "note-2000",
                    content: "content of 2000",
                    directoryId: "directory-0",
                    userId: "user-0",
                })

                if (err) throw err
                await flushPromises()
            })

            it("doens't update", ({ subject }) => {
                expect(subject.value).toHaveLength(12)
            })
        })

        describe("on new record is ordered before last id", () => {
            it.beforeEach(async () => {
                const err = await NoteCache.store({
                    id: "note-1.5",
                    content: "content of 1.5",
                    directoryId: "directory-0",
                    userId: "user-0",
                })

                if (err) throw err
                await flushPromises()
            })

            it("update ids", ({ subject }) => {
                expect(subject.value).toHaveLength(13)
            })

            it("insert at right place", ({ subject }) => {
                expect(subject.value[1]).toMatchObject({ id: "note-1.5" })
            })
        })
    })

    describe.skip("that doesn't accept record", () => {})
})

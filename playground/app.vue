<template>
    <div>
        <pre>{{
            comment instanceof MoxCacheError
                ? comment
                : JSON.stringify(comment, null, 4)
        }}</pre>
        <hr />
        <pre>{{
            user instanceof MoxCacheError ? user : JSON.stringify(user, null, 4)
        }}</pre>
    </div>
</template>

<script setup>
import { MoxCacheError } from "../dist/runtime/api/errors"

const user = await userCollection.search({
    id: "u1",
    withPosts: {
        withComments: true,
    },
})

const comment = await commentCollection.search({
    id: "c2",
    withPost: true,
})

setTimeout(() => {
    postCollection
        .store({
            id: "new_id",
            slug: "none-existing-post",
            writer: "u1",
            title: "Le futur de React",
            tags: ["react", "web"],
            img: { alt: "React atom", filename: "react.png" },
        })
        .then()

    setTimeout(() => {
        postCollection.unstore("new_id")
    }, 2000)
}, 2000)
</script>

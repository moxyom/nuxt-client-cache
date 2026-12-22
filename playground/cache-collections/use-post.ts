import {
    findPostById,
    whereWriter,
    findPostBySlug,
    type Post,
} from "~/shared/post-factory"

export const postCollection = defineCollection<Post>("post", findPostById)
    .withSearch("slug", findPostBySlug)
    .withScope("whereWriter", {
        fetchAll: whereWriter,
    })
    .withVirtualField("comments", {
        from: commentCollection,
        scope: "wherePost",
        with: (p) => ({ postSlug: p.slug }),
    })
    .build()

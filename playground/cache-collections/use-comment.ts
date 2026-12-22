import {
    findCommentById,
    wherePost,
    whereWriter,
    type Comment,
} from "~/shared/comment-factory"
import type { Post } from "~/shared/post-factory"
import type { User } from "~/shared/user-factory"

export const commentCollection = defineCollection<Comment>(
    "comment",
    findCommentById,
)
    .withVirtualField("writer", {
        from: shallowCollection<User>("user"),
        searchBy: "slug",
        with: (c: Comment) => ({ slug: c.writerSlug }),
        nullable: false,
    })
    .withVirtualField("post", {
        from: shallowCollection<Post>("post"),
        searchBy: "slug",
        with: (c) => ({ slug: c.postSlug }),
        nullable: true,
    })
    .withScope("whereWriter", {
        fetchAll: whereWriter,
    })
    .withScope("wherePost", {
        fetchAll: wherePost,
    })
    .build()

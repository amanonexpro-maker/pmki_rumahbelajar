import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { newId } from "../_shared";
import { mediaAssets } from "../media/media-assets";
import { publications } from "./publications";

export const publicationMedia = pgTable(
  "publication_media",
  {
    id: uuid("id").primaryKey().$defaultFn(newId),
    publicationId: uuid("publication_id")
      .notNull()
      .references(() => publications.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    caption: text("caption"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("publication_media_pub_idx").on(t.publicationId, t.sortOrder),
    index("publication_media_media_idx").on(t.mediaId),
  ]
);


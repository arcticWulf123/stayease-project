-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "description" TEXT;

-- AlterTable
ALTER TABLE "room_types" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "room_type_images" (
    "id" UUID NOT NULL,
    "room_type_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "alt_text" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "room_type_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "room_type_images_room_type_id_sort_order_idx" ON "room_type_images"("room_type_id", "sort_order");

-- AddForeignKey
ALTER TABLE "room_type_images" ADD CONSTRAINT "room_type_images_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "room_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

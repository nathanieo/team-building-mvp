-- CreateTable
CREATE TABLE "class_list_entries" (
    "id" UUID NOT NULL,
    "cohortId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "addedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_list_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "class_list_entries_cohortId_email_key" ON "class_list_entries"("cohortId", "email");

-- AddForeignKey
ALTER TABLE "class_list_entries" ADD CONSTRAINT "class_list_entries_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "cohorts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

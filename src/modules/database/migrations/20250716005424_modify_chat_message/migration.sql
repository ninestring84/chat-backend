-- AlterTable
ALTER TABLE "ChatMessage" ALTER COLUMN "sequence" DROP DEFAULT;
DROP SEQUENCE "ChatMessage_sequence_seq";

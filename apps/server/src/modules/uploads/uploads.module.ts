import { Module } from "@nestjs/common";
import { StorageModule } from "../../infrastructure/storage/storage.module";
import { UploadsController } from "./uploads.controller";

/** Conversation file attachments. */
@Module({
	imports: [StorageModule],
	controllers: [UploadsController],
})
export class UploadsModule {}

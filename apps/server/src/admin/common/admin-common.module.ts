import { Module } from "@nestjs/common";
import { AdminAccessService } from "./admin-access.service";

@Module({
	providers: [AdminAccessService],
	exports: [AdminAccessService],
})
export class AdminCommonModule {}

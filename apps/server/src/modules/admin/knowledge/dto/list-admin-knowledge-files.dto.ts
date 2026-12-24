import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional } from "class-validator";
import { KnowledgeFileState } from "../../../../generated/prisma/client";
import { ListAdminQueryDto } from "../../dto/list-admin-query.dto";

export class ListAdminKnowledgeFilesDto extends ListAdminQueryDto {
	@ApiPropertyOptional({
		description: "Filter by file state",
		enum: KnowledgeFileState,
	})
	@IsOptional()
	@IsEnum(KnowledgeFileState)
	state?: KnowledgeFileState;
}

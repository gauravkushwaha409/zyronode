import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

const FILE_STATES = [
	"WAITING_TO_INDEX",
	"INDEXING",
	"INDEXED",
	"COULDNT_READ",
	"COULDNT_INDEX",
	"EXCLUDED",
] as const;

export class ListKnowledgeFilesDto {
	@ApiPropertyOptional({
		description: "Items per page (1-100)",
		example: 50,
		default: 50,
		minimum: 1,
		maximum: 100,
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number;

	@ApiPropertyOptional({
		description: "Page number (1-based)",
		example: 1,
		default: 1,
		minimum: 1,
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page?: number;

	@ApiPropertyOptional({
		description: "Free-text search against file name",
	})
	@IsOptional()
	@IsString()
	q?: string;

	@ApiPropertyOptional({
		description: "Filter by file state",
		enum: FILE_STATES,
	})
	@IsOptional()
	@IsEnum(FILE_STATES)
	state?: (typeof FILE_STATES)[number];
}

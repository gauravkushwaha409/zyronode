import { ApiProperty } from "@nestjs/swagger";
import { IsEnum } from "class-validator";

const VISIBILITIES = ["PUBLIC", "INTERNAL"] as const;

export class UpdateKnowledgeFileDto {
	@ApiProperty({
		description:
			"File visibility (PUBLIC = customers can be answered from it, INTERNAL = agents only)",
		enum: VISIBILITIES,
	})
	@IsEnum(VISIBILITIES)
	visibility!: (typeof VISIBILITIES)[number];
}

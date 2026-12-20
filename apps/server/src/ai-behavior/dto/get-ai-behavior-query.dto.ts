import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class GetAiBehaviorQueryDto {
	@ApiProperty({
		description: "Organization ID whose AI behavior settings to read",
		example: "f95d4ede-71a0-46c9-a3d2-d1f56609cd01",
	})
	@IsString()
	@IsNotEmpty()
	organizationId!: string;
}

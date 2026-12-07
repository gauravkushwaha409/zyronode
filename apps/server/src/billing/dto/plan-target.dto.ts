import { ApiProperty } from "@nestjs/swagger";
import { IsInt, Min } from "class-validator";

export class PlanTargetDto {
	@ApiProperty({
		description:
			"Numeric plan variant id (serialId * 2 - 1 monthly, serialId * 2 yearly)",
		minimum: 1,
	})
	@IsInt()
	@Min(1)
	plan_id!: number;
}

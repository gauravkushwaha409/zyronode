import { ApiProperty } from "@nestjs/swagger";
import { IsDefined } from "class-validator";

export class ChangePlanDto {
	@ApiProperty({
		description: "Plan to switch to: numeric billing id or uuid",
		oneOf: [{ type: "number" }, { type: "string" }],
	})
	@IsDefined()
	plan_id!: string | number;
}

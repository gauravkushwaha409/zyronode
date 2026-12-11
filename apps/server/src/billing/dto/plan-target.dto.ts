import { ApiProperty } from "@nestjs/swagger";
import { IsDefined } from "class-validator";

export class PlanTargetDto {
	@ApiProperty({
		description:
			"Plan to switch to: numeric billing id, uuid, or slug (slug may carry the -annually / -monthly interval suffix)",
		oneOf: [{ type: "number" }, { type: "string" }],
	})
	@IsDefined()
	plan_id!: string | number;
}

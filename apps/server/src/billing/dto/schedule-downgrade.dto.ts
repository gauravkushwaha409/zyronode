import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsOptional } from "class-validator";
import { PlanTargetDto } from "./plan-target.dto";

export class ScheduleDowngradeDto extends PlanTargetDto {
	@ApiPropertyOptional({
		description: "Confirms data deletion for a downgrade to Free",
	})
	@IsOptional()
	@IsBoolean()
	acknowledged_data_deletion?: boolean;
}

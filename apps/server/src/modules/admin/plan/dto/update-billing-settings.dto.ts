import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class UpdateBillingSettingsDto {
	@ApiPropertyOptional({
		description: "Plan ID to assign by default to new organizations",
	})
	@IsString()
	@IsNotEmpty()
	@IsOptional()
	defaultPlanId?: string;

	@ApiPropertyOptional({
		description: "Plan ID to make available for free trials",
	})
	@IsString()
	@IsNotEmpty()
	@IsOptional()
	trialPlanId?: string;
}

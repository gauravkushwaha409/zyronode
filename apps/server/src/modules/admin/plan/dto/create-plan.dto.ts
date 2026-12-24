import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export class CreatePlanDto {
	@ApiProperty({ example: "Pro" })
	@IsString()
	@IsNotEmpty()
	name!: string;

	@ApiPropertyOptional()
	@IsString()
	@IsOptional()
	description?: string;

	@ApiPropertyOptional({
		description: "Monthly price in minor currency units",
		default: 0,
	})
	@IsInt()
	@Min(0)
	@IsOptional()
	monthlyPrice?: number;

	@ApiPropertyOptional({
		description: "Annual price in minor currency units",
		default: 0,
	})
	@IsInt()
	@Min(0)
	@IsOptional()
	annualPrice?: number;

	@ApiPropertyOptional({
		description: "Stripe Product ID for this subscription plan",
	})
	@IsString()
	@IsOptional()
	stripeProductId?: string;

	@ApiPropertyOptional({
		description: "Stripe recurring Price ID for monthly billing",
	})
	@IsString()
	@IsOptional()
	stripeMonthlyPriceId?: string;

	@ApiPropertyOptional({
		description: "Stripe recurring Price ID for annual billing",
	})
	@IsString()
	@IsOptional()
	stripeAnnualPriceId?: string;

	@ApiPropertyOptional()
	@IsInt()
	@Min(0)
	@IsOptional()
	maxMembers?: number;

	@ApiPropertyOptional()
	@IsInt()
	@Min(0)
	@IsOptional()
	maxVisitors?: number;

	@ApiPropertyOptional({ default: true })
	@IsOptional()
	isActive?: boolean;

	@ApiPropertyOptional({
		description: "Set as default plan for new organizations",
		default: false,
	})
	@IsOptional()
	isDefault?: boolean;

	@ApiPropertyOptional({
		description: "Set as trial-eligible plan",
		default: false,
	})
	@IsOptional()
	isTrial?: boolean;
}

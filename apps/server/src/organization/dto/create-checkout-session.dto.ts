import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsOptional, IsUUID } from "class-validator";

export class CreateCheckoutSessionDto {
	@ApiProperty({ description: "Plan to subscribe to" })
	@IsUUID()
	planId!: string;

	@ApiPropertyOptional({ enum: ["month", "year"], default: "month" })
	@IsIn(["month", "year"])
	@IsOptional()
	interval: "month" | "year" = "month";
}

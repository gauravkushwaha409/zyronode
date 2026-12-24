import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
	ArrayMaxSize,
	IsArray,
	IsIn,
	IsOptional,
	IsString,
	MaxLength,
} from "class-validator";

export const CANCELLATION_REASONS = [
	"too_expensive_for_our_volume",
	"missing_a_feature_we_need",
	"moving_to_another_tool",
	"support_volume_dropped",
	"something_else",
	"unsatisfied",
] as const;

export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

export class CancelSubscriptionDto {
	@ApiProperty({ enum: CANCELLATION_REASONS, isArray: true, default: [] })
	@IsArray()
	@ArrayMaxSize(6)
	@IsIn(CANCELLATION_REASONS, { each: true })
	reasons: CancellationReason[] = [];

	@ApiPropertyOptional({ maxLength: 1000, nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(1000)
	other_text?: string | null;
}

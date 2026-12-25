import { ApiProperty } from "@nestjs/swagger";
import {
	IsBoolean,
	IsEnum,
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	Max,
	MaxLength,
	Min,
} from "class-validator";
import { AiParticipationMode } from "../../../../generated/prisma/client";

export class UpdateAiBehaviorDto {
	@ApiProperty({
		description: "Organization the AI behavior settings belong to",
		example: "f95d4ede-71a0-46c9-a3d2-d1f56609cd01",
	})
	@IsString()
	@IsNotEmpty()
	organizationId!: string;

	@ApiProperty({
		description: "Master switch for Zyronode AI",
		example: true,
	})
	@IsBoolean()
	masterEnabled!: boolean;

	@ApiProperty({
		description: "How Zyronode AI participates in conversations",
		enum: Object.values(AiParticipationMode),
		example: "HUMAN_FIRST",
	})
	@IsEnum(AiParticipationMode)
	participationMode!: AiParticipationMode;

	@ApiProperty({
		description:
			"Seconds to wait for a human agent before AI steps in (human_first mode)",
		example: 30,
	})
	@IsInt()
	@Min(1)
	@Max(3600)
	humanFirstWaitSeconds!: number;

	@ApiProperty({
		description: "Whether the AI greeting is enabled",
		example: true,
	})
	@IsBoolean()
	greetingEnabled!: boolean;

	@ApiProperty({
		description: "Greeting message shown when the conversation starts",
		example: "Hi there! {AI name} here. How can I help?",
		required: false,
	})
	@IsOptional()
	@IsString()
	@MaxLength(1000)
	greetingText?: string;
}

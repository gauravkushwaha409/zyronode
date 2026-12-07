import { ApiProperty } from "@nestjs/swagger";
import { IsUUID } from "class-validator";

export class UpdateSubscriptionDto {
	@ApiProperty({ description: "Plan ID to subscribe the organization to" })
	@IsUUID()
	planId!: string;
}

import { IsOptional, IsUUID } from "class-validator";

export class UpdateOrganizationPlanDto {
	@IsOptional()
	@IsUUID()
	planId?: string | null;
}

import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminAccessService } from "@/modules/admin/common/admin-access.service";
import { CreatePlanDto } from "./dto/create-plan.dto";
import { UpdateBillingSettingsDto } from "./dto/update-billing-settings.dto";
import { UpdatePlanDto } from "./dto/update-plan.dto";

@Injectable()
export class AdminPlanService {
	constructor(
		private prisma: PrismaService,
		private adminAccessService: AdminAccessService,
	) {}

	async listPlans() {
		return {
			message: "Plans fetched successfully",
			data: {
				items: await this.prisma.plan.findMany({
					orderBy: { monthlyPrice: "asc" },
				}),
			},
		};
	}

	async createPlan(dto: CreatePlanDto, callerId: string) {
		await this.adminAccessService.assertSuperadmin(callerId);
		this.validateStripePlanLinks(dto);
		const plan = await this.prisma.plan.create({ data: dto });
		return { message: "Plan created successfully", data: plan };
	}

	async updatePlan(planId: string, dto: UpdatePlanDto, callerId: string) {
		await this.adminAccessService.assertSuperadmin(callerId);
		const existing = await this.prisma.plan.findUnique({ where: { id: planId } });
		if (!existing) throw new NotFoundException("Plan not found");
		this.validateStripePlanLinks({ ...existing, ...dto });
		const plan = await this.prisma.plan.update({
			where: { id: planId },
			data: dto,
		});
		return { message: "Plan updated successfully", data: plan };
	}

	private validateStripePlanLinks(values: {
		stripeProductId?: string | null;
		stripeMonthlyPriceId?: string | null;
		stripeAnnualPriceId?: string | null;
	}) {
		const productId = values.stripeProductId?.trim();
		const monthlyPriceId = values.stripeMonthlyPriceId?.trim();
		const annualPriceId = values.stripeAnnualPriceId?.trim();
		const hasStripeLink = productId || monthlyPriceId || annualPriceId;
		if (hasStripeLink && (!productId || !monthlyPriceId || !annualPriceId)) {
			throw new BadRequestException(
				"Stripe product ID, monthly price ID, and annual price ID are required together",
			);
		}
	}

	/**
	 * Updates the platform billing settings (default and trial plans) in a
	 * single transaction. At least one of the ids must be provided, and a
	 * plan cannot be both the default and the trial plan at the same time.
	 */
	async updateBillingSettings(dto: UpdateBillingSettingsDto, callerId: string) {
		await this.adminAccessService.assertSuperadmin(callerId);

		if (!dto.defaultPlanId && !dto.trialPlanId) {
			throw new BadRequestException(
				"At least one of defaultPlanId or trialPlanId is required",
			);
		}

		if (dto.defaultPlanId && dto.defaultPlanId === dto.trialPlanId) {
			throw new BadRequestException("Default and trial plans cannot be the same");
		}

		await this.prisma.$transaction(async (tx) => {
			if (dto.defaultPlanId) {
				const plan = await tx.plan.findUnique({
					where: { id: dto.defaultPlanId },
				});
				if (!plan) throw new NotFoundException("Plan not found");

				await tx.plan.updateMany({
					where: { isDefault: true },
					data: { isDefault: false },
				});
				await tx.plan.update({
					where: { id: dto.defaultPlanId },
					data: { isDefault: true },
				});
			}

			if (dto.trialPlanId) {
				const plan = await tx.plan.findUnique({
					where: { id: dto.trialPlanId },
				});
				if (!plan) throw new NotFoundException("Plan not found");

				await tx.plan.updateMany({
					where: { isTrial: true },
					data: { isTrial: false },
				});
				await tx.plan.update({
					where: { id: dto.trialPlanId },
					data: { isTrial: true },
				});
			}
		});

		return { message: "Billing settings updated successfully" };
	}
}

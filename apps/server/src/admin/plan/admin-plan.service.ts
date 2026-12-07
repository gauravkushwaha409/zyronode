import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AdminAccessService } from "../common/admin-access.service";
import { CreatePlanDto } from "./dto/create-plan.dto";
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
}
